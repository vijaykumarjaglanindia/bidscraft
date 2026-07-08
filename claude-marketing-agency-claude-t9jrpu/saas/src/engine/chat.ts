import Anthropic from "@anthropic-ai/sdk";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { creditsForUsage, debitCredits } from "../billing/credits.js";
import { getClient, analysisModel } from "./provider.js";

// Claude client + model are resolved centrally (API key or subscription).

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface ClientRow {
  id: number;
  accountId: number | null;
  name: string;
  website: string;
  context: unknown;
}

// "Chat with your account" — a grounded assistant that answers questions about
// one client's marketing using its context and its recent reports. It never
// performs platform actions; it explains, summarizes, and advises.
export async function chatWithAccount(
  c: ClientRow,
  message: string,
  history: ChatTurn[] = [],
): Promise<{ reply: string; creditsSpent: number }> {
  const recent = await db
    .select({ role: schema.reports.role, createdAt: schema.reports.createdAt, content: schema.reports.content })
    .from(schema.reports)
    .where(eq(schema.reports.clientId, c.id))
    .orderBy(desc(schema.reports.createdAt))
    .limit(5);

  const reportsBlock = recent.length
    ? recent
        .map(
          (r) =>
            `## ${r.role} — ${r.createdAt.toISOString().slice(0, 10)}\n${r.content.slice(0, 6000)}`,
        )
        .join("\n\n")
    : "(no reports yet)";

  const system = `You are the marketing account assistant for ${c.name} (${c.website}). Answer the user's questions about this client's marketing clearly and concisely.

Rules:
- Ground answers in the CLIENT CONTEXT and RECENT REPORTS below. If the data needed isn't there, say so plainly — never fabricate metrics or results.
- You advise and explain only; you do not perform ad-platform changes. Point the user to the action queue for anything that changes an account.
- Prefer specifics from the reports over generic marketing advice.

# CLIENT CONTEXT
\`\`\`json
${JSON.stringify(c.context, null, 2)}
\`\`\`

# RECENT REPORTS
${reportsBlock}`;

  const messages: Anthropic.MessageParam[] = [
    ...history
      .filter((t) => t.content?.trim())
      .slice(-10)
      .map((t) => ({ role: t.role, content: t.content })),
    { role: "user" as const, content: message },
  ];

  const resp = await getClient().messages.create({
    model: analysisModel(),
    max_tokens: 2000,
    system,
    messages,
  });

  const reply = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

  let creditsSpent = 0;
  if (c.accountId) {
    creditsSpent = creditsForUsage(resp.usage);
    await debitCredits(c.accountId, creditsSpent, "chat", undefined, { clientId: c.id });
  }

  return { reply, creditsSpent };
}
