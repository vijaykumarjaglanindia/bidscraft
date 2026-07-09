import Anthropic from "@anthropic-ai/sdk";
import { desc, eq, and, gte } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { RoleDef, loadSkillPrompt, loadActionPolicy } from "./roles.js";
import { creditsForUsage, debitCredits, getBalance, InsufficientCreditsError } from "../billing/credits.js";
import { notifyReport } from "../notify/index.js";
import { getClient, analysisModel } from "./provider.js";
import { readSearchTermsCsv } from "../integrations/googleAds.js";
import { decryptSecret } from "../integrations/crypto.js";

// The Claude client (API key or Claude subscription OAuth token) and the model
// are resolved centrally in ./provider.ts so role runs and chat share one
// configuration. Read them per call so a config change takes effect without a
// module reload.

// The skills were written for a filesystem/Claude Code environment. This
// adapter tells the model how to behave inside the platform runner instead.
const RUNNER_SYSTEM = `You are a senior marketing-agency specialist producing a client-ready deliverable inside an automated platform (not a filesystem environment). The role instructions below were written for a file-based agent — adapt them as follows, and follow everything else exactly.

## Output contract
- The CLIENT CONTEXT section replaces ACCOUNT_CONTEXT.md. Do not try to read or write files, use MCP tools, ToolSearch, git, or slash commands.
- Your entire reply IS the report, rendered as clean GitHub-flavored Markdown. Write it as a polished, board-ready consulting deliverable — an executive would read this and know exactly what happened and what to decide.

## Required report structure (use these exact section headings, in order)
1. \`# <Role title> — <Client name>\` — a single H1 title line.
2. **Executive summary** — 2–4 sentences immediately under the title (no heading): the headline result, the single most important number, and the one decision or action you're recommending. Lead with the outcome.
3. \`## Key metrics\` — a Markdown table of the 3–6 numbers that matter most, with columns like Metric | Value | vs. target / prior | Read. Right-align numeric columns using \`---:\` in the separator row. Omit this section only if the role is not data/metrics oriented.
4. \`## Findings\` — the substantive analysis, grouped under \`###\` subheadings. Use tables for any list of ranked items (keywords, campaigns, pages, segments) — never a wall of text. Bold the specific numbers and terms that carry the point.
5. \`## Recommendations\` — a prioritized Markdown table: Priority (P1/P2/P3) | Recommendation | Expected impact | Effort. Order by leverage.
6. \`## Next steps\` — a short ordered list of what happens next (what the human approves, what runs automatically).

## Formatting rules
- Prefer Markdown tables over long bullet lists for anything tabular. Keep prose tight and skimmable; every claim ties to a number or a specific observation from the data.
- If the data a check needs is not present in the provided datasets, say exactly what is missing in one short paragraph under Findings — never fabricate metrics.
- Never claim you performed a platform write action; you only analyze and recommend.

## Action queue
Where the role says to append actions to a queue file, instead end your report (after all sections above) with a fenced block exactly like:

\`\`\`actions
- channel: google_ads
  action: add_negative_keyword
  params: { term: "example", match: phrase, level: shared_list }
  risk: low
\`\`\`

Only include actions whose type exists in the ACTION POLICY tiers. Omit the block entirely if there are none. The \`\`\`actions block is the only thing that may follow "Next steps".`;

interface ClientRow {
  id: number;
  name: string;
  website: string;
  context: unknown;
  configured: boolean;
}

function buildUserPrompt(
  role: RoleDef,
  c: ClientRow,
  datasets: { kind: string; filename: string; content: string }[],
  recentReports: { role: string; createdAt: Date; content: string }[],
): string {
  const parts: string[] = [];
  parts.push(`# ROLE INSTRUCTIONS (adapt per system prompt)\n\n${loadSkillPrompt(role)}`);
  const policy = loadActionPolicy();
  if (policy) parts.push(`# ACTION POLICY\n\n${policy}`);
  parts.push(
    `# CLIENT CONTEXT (replaces ACCOUNT_CONTEXT.md)\n\nClient: ${c.name} — ${c.website}\n\n\`\`\`json\n${JSON.stringify(c.context, null, 2)}\n\`\`\``,
  );
  if (datasets.length) {
    parts.push(
      `# UPLOADED DATASETS\n\n` +
        datasets
          .map(
            (d) =>
              `## ${d.kind} — ${d.filename}\n\n\`\`\`csv\n${d.content.slice(0, 200_000)}\n\`\`\``,
          )
          .join("\n\n"),
    );
  }
  if (recentReports.length) {
    parts.push(
      `# RECENT REPORTS (for synthesis/comparison)\n\n` +
        recentReports
          .map(
            (r) =>
              `## ${r.role} — ${r.createdAt.toISOString().slice(0, 10)}\n\n${r.content.slice(0, 30_000)}`,
          )
          .join("\n\n"),
    );
  }
  parts.push(`Run the role now for ${c.name}. Today's date: ${new Date().toISOString().slice(0, 10)}.`);
  return parts.join("\n\n---\n\n");
}

// Extract the `params:` object as a raw string, matching balanced braces so a
// nested object or a `}` inside a quoted value doesn't truncate the capture
// (a plain /\{[^}]*\}/ would). Returns undefined if there is no params object.
function extractParamsObject(entry: string): string | undefined {
  const start = entry.search(/params:\s*\{/);
  if (start === -1) return undefined;
  const open = entry.indexOf("{", start);
  let depth = 0;
  let inString: string | null = null;
  for (let i = open; i < entry.length; i++) {
    const ch = entry[i];
    if (inString) {
      if (ch === "\\") i++; // skip escaped char
      else if (ch === inString) inString = null;
      continue;
    }
    if (ch === '"' || ch === "'") inString = ch;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return entry.slice(open, i + 1);
  }
  return undefined; // unbalanced — treat as no params
}

// Exported for unit testing — this hand-rolled parser turns free-form LLM
// output into DB writes, so its edge cases (nested params, quoted braces,
// missing block) are covered directly in test/parse-actions.test.ts.
export function parseActions(report: string): Array<{
  channel: string;
  action: string;
  params: Record<string, unknown>;
  risk: string;
}> {
  const match = report.match(/```actions\n([\s\S]*?)```/);
  if (!match) return [];
  const out: Array<{ channel: string; action: string; params: Record<string, unknown>; risk: string }> = [];
  // Minimal YAML-ish parser for the constrained block format the prompt mandates.
  const entries = match[1].split(/\n(?=- )/);
  for (const entry of entries) {
    const channel = /channel:\s*(\S+)/.exec(entry)?.[1];
    const action = /action:\s*(\S+)/.exec(entry)?.[1];
    const risk = /risk:\s*(\S+)/.exec(entry)?.[1] ?? "low";
    const paramsRaw = extractParamsObject(entry);
    if (!channel || !action) continue;
    let params: Record<string, unknown> = {};
    if (paramsRaw) {
      try {
        params = JSON.parse(
          paramsRaw
            .replace(/(\w[\w-]*)\s*:/g, '"$1":')
            .replace(/:\s*([^",{}\[\]]+?)(\s*[,}])/g, (_m, v, tail) => {
              const t = String(v).trim();
              return /^-?\d+(\.\d+)?$/.test(t) || t === "true" || t === "false"
                ? `: ${t}${tail}`
                : `: "${t.replace(/"/g, '\\"')}"${tail}`;
            }),
        );
      } catch {
        params = { raw: paramsRaw };
      }
    }
    out.push({ channel, action, params, risk });
  }
  return out;
}

// Optional real-time hooks. When provided (the streaming run endpoint), the
// runner reports phase changes and streams the report text as Claude writes it.
export interface RunHooks {
  onStatus?: (label: string) => void;
  onDelta?: (text: string) => void;
  // Cancels the in-flight Claude request (e.g. the SSE client disconnected).
  signal?: AbortSignal;
}

export async function runRole(role: RoleDef, clientId: number, hooks: RunHooks = {}) {
  const status = (s: string) => hooks.onStatus?.(s);
  const [c] = await db
    .select()
    .from(schema.clients)
    .where(eq(schema.clients.id, clientId));
  if (!c) throw new Error(`client ${clientId} not found`);
  if (!c.configured)
    throw new Error(`client ${clientId} is not configured — finish onboarding first`);

  // Credit gate (multi-tenant only; the operator/free-of-account tier is
  // unmetered). Blocks the run before spending any tokens when out of credits.
  if (c.accountId) {
    const balance = await getBalance(c.accountId);
    if (balance < 1) throw new InsufficientCreditsError(balance);
  }

  status(role.needsAdData ? "Gathering datasets…" : "Preparing context…");

  const datasets = role.needsAdData
    ? await db
        .select()
        .from(schema.datasets)
        .where(eq(schema.datasets.clientId, clientId))
        .orderBy(desc(schema.datasets.uploadedAt))
        .limit(5)
    : [];

  // Pull live Google Ads data when the client has a connected account, so
  // data-driven roles don't depend on CSV uploads. Best-effort — on any failure
  // we fall back to whatever was uploaded.
  const liveDatasets: { kind: string; filename: string; content: string }[] = [];
  if (role.needsAdData) {
    const [gconn] = await db
      .select()
      .from(schema.connections)
      .where(
        and(
          eq(schema.connections.clientId, clientId),
          eq(schema.connections.provider, "google_ads"),
        ),
      );
    if (gconn?.refreshTokenEnc && (gconn.status === "read_only" || gconn.status === "write_enabled")) {
      try {
        status("Reading live Google Ads data…");
        const refresh = decryptSecret(gconn.refreshTokenEnc);
        const csv = await readSearchTermsCsv(
          {
            id: gconn.id,
            provider: gconn.provider,
            status: gconn.status,
            externalAccountId: gconn.externalAccountId,
          },
          refresh,
        );
        if (csv) {
          liveDatasets.push({
            kind: "search_terms",
            filename: `google-ads-live (customer ${gconn.externalAccountId})`,
            content: csv,
          });
        }
      } catch (err) {
        console.error(
          `[runner] live Google Ads read failed for client ${clientId}:`,
          err instanceof Error ? err.message : err,
        );
      }
    }
  }
  const allDatasets = [...liveDatasets, ...datasets];

  // Weekly summary synthesizes the last 7 days of other reports.
  const recentReports =
    role.key === "weekly-summary"
      ? await db
          .select()
          .from(schema.reports)
          .where(
            and(
              eq(schema.reports.clientId, clientId),
              gte(schema.reports.createdAt, new Date(Date.now() - 7 * 86_400_000)),
            ),
          )
          .orderBy(desc(schema.reports.createdAt))
          .limit(10)
      : [];

  const tools = role.web
    ? [
        { type: "web_search_20260209" as const, name: "web_search" as const, max_uses: 15 },
        { type: "web_fetch_20260209" as const, name: "web_fetch" as const, max_uses: 15 },
      ]
    : undefined;

  status(`Analyzing with ${analysisModel()}…`);
  const stream = getClient().messages.stream(
    {
      model: analysisModel(),
      max_tokens: 64000,
      thinking: { type: "adaptive" },
      system: RUNNER_SYSTEM,
      messages: [
        { role: "user", content: buildUserPrompt(role, c, allDatasets, recentReports) },
      ],
      ...(tools ? { tools } : {}),
    },
    // Abort the upstream request when the caller cancels (SSE disconnect), so
    // we stop generating — and stop being billed for — tokens no one will read.
    hooks.signal ? { signal: hooks.signal } : undefined,
  );

  // Stream the report text to the caller as it is generated. The `actions`
  // fence is stripped from what the UI shows (see the route) so only the
  // human-readable report streams live.
  if (hooks.onDelta) stream.on("text", (delta) => hooks.onDelta!(delta));
  if (role.web) status("Researching the web + analyzing…");

  const final = await stream.finalMessage();
  status("Saving report & queuing actions…");
  const text = final.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");

  const [report] = await db
    .insert(schema.reports)
    .values({
      clientId,
      role: role.key,
      content: text,
      usage: {
        input_tokens: final.usage.input_tokens,
        output_tokens: final.usage.output_tokens,
        cache_read_input_tokens: final.usage.cache_read_input_tokens,
      },
    })
    .returning();

  const proposed = parseActions(text);
  for (const a of proposed) {
    await db.insert(schema.actions).values({
      clientId,
      reportId: report.id,
      channel: a.channel,
      action: a.action,
      params: a.params,
      risk: a.risk,
      status: "pending",
    });
  }

  // Meter credits against the owning account (multi-tenant mode). The single
  // admin/free tier has no accountId, so this is a no-op there.
  let creditsSpent = 0;
  if (c.accountId) {
    creditsSpent = creditsForUsage(final.usage);
    await debitCredits(c.accountId, creditsSpent, "role_run", report.id, { role: role.key });
  }

  // Deliver the report (email / Slack) if configured — best-effort, never
  // blocks or fails the run.
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  await notifyReport({
    clientName: c.name,
    clientWebsite: c.website,
    role: role.title,
    reportId: report.id,
    actionsQueued: proposed.length,
    reportUrl: appUrl ? `${appUrl}` : undefined,
    excerpt: text.slice(0, 400),
  });

  return {
    reportId: report.id,
    actionsQueued: proposed.length,
    usage: final.usage,
    creditsSpent,
  };
}
