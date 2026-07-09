import { useEffect, useState } from "react";
import { Field } from "./ui";

// A friendly, no-JSON context editor. Presents plain fields a marketer
// understands and assembles the context object the roles consume. Unknown keys
// already on the client are preserved untouched, so power users lose nothing.

const CHANNEL_OPTIONS = [
  "Google Ads",
  "Meta",
  "Microsoft Ads",
  "TikTok",
  "LinkedIn",
];

// Keys this form manages; everything else on the object is preserved as-is.
const MANAGED = new Set([
  "industry",
  "primaryGoal",
  "monthlyBudget",
  "markets",
  "channels",
  "offerings",
  "competitors",
  "brandTerms",
  "notes",
]);

type Ctx = Record<string, unknown>;

function asObject(v: unknown): Ctx {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Ctx) : {};
}
function asString(v: unknown): string {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}
function asList(v: unknown): string {
  return Array.isArray(v) ? v.map(String).join(", ") : asString(v);
}
function splitList(s: string): string[] {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

export function ClientContextFields({
  initial,
  disabled,
  onChange,
}: {
  initial?: unknown;
  disabled?: boolean;
  // Called with the assembled context object whenever a field changes.
  onChange: (ctx: Ctx) => void;
}) {
  const src = asObject(initial);
  const [industry, setIndustry] = useState(asString(src.industry));
  const [primaryGoal, setPrimaryGoal] = useState(asString(src.primaryGoal));
  const [monthlyBudget, setMonthlyBudget] = useState(
    src.monthlyBudget == null ? "" : String(src.monthlyBudget),
  );
  const [markets, setMarkets] = useState(asList(src.markets));
  const [channels, setChannels] = useState<string[]>(
    Array.isArray(src.channels) ? src.channels.map(String) : [],
  );
  const [offerings, setOfferings] = useState(asList(src.offerings));
  const [competitors, setCompetitors] = useState(asList(src.competitors));
  const [brandTerms, setBrandTerms] = useState(asList(src.brandTerms));
  const [notes, setNotes] = useState(asString(src.notes));

  // Reassemble and emit on any change. Preserve unmanaged keys from `initial`.
  useEffect(() => {
    const preserved: Ctx = {};
    for (const k of Object.keys(src)) if (!MANAGED.has(k)) preserved[k] = src[k];
    const ctx: Ctx = { ...preserved };
    if (industry.trim()) ctx.industry = industry.trim();
    if (primaryGoal.trim()) ctx.primaryGoal = primaryGoal.trim();
    const b = Number(monthlyBudget);
    if (monthlyBudget.trim() && Number.isFinite(b)) ctx.monthlyBudget = b;
    if (splitList(markets).length) ctx.markets = splitList(markets);
    if (channels.length) ctx.channels = channels;
    if (splitList(offerings).length) ctx.offerings = splitList(offerings);
    if (splitList(competitors).length) ctx.competitors = splitList(competitors);
    if (splitList(brandTerms).length) ctx.brandTerms = splitList(brandTerms);
    if (notes.trim()) ctx.notes = notes.trim();
    onChange(ctx);
    // src is derived from the `initial` prop; intentionally not a dep.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    industry,
    primaryGoal,
    monthlyBudget,
    markets,
    channels,
    offerings,
    competitors,
    brandTerms,
    notes,
    onChange,
  ]);

  function toggleChannel(c: string) {
    setChannels((cur) =>
      cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c],
    );
  }

  const hint = { fontSize: 11, color: "var(--ink-faint)", marginTop: 2 } as const;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Field label="What does this business do?" htmlFor="cx-industry">
        <input
          id="cx-industry"
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          placeholder="e.g. Metal buildings & steel garages (direct-to-consumer)"
          disabled={disabled}
        />
      </Field>

      <Field label="Primary goal" htmlFor="cx-goal">
        <input
          id="cx-goal"
          value={primaryGoal}
          onChange={(e) => setPrimaryGoal(e.target.value)}
          placeholder="e.g. More quote requests at a cost per lead under $28"
          disabled={disabled}
        />
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Monthly ad budget ($)" htmlFor="cx-budget">
          <input
            id="cx-budget"
            inputMode="numeric"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value.replace(/[^\d.]/g, ""))}
            placeholder="e.g. 42000"
            disabled={disabled}
          />
        </Field>
        <Field label="Markets / locations" htmlFor="cx-markets">
          <input
            id="cx-markets"
            value={markets}
            onChange={(e) => setMarkets(e.target.value)}
            placeholder="e.g. United States, Canada"
            disabled={disabled}
          />
          <div style={hint}>Separate multiple with commas.</div>
        </Field>
      </div>

      <div>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
          Advertising channels
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {CHANNEL_OPTIONS.map((c) => {
            const on = channels.includes(c);
            return (
              <button
                key={c}
                type="button"
                className={on ? "sm" : "sm ghost"}
                aria-pressed={on}
                onClick={() => toggleChannel(c)}
                disabled={disabled}
              >
                {on ? "✓ " : ""}
                {c}
              </button>
            );
          })}
        </div>
      </div>

      <Field label="Top products / services" htmlFor="cx-offerings">
        <input
          id="cx-offerings"
          value={offerings}
          onChange={(e) => setOfferings(e.target.value)}
          placeholder="e.g. Metal garages, Carports, RV covers"
          disabled={disabled}
        />
        <div style={hint}>Separate multiple with commas.</div>
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Main competitors" htmlFor="cx-competitors">
          <input
            id="cx-competitors"
            value={competitors}
            onChange={(e) => setCompetitors(e.target.value)}
            placeholder="e.g. Carport Central, Eagle Carports"
            disabled={disabled}
          />
        </Field>
        <Field label="Brand terms to protect" htmlFor="cx-brand">
          <input
            id="cx-brand"
            value={brandTerms}
            onChange={(e) => setBrandTerms(e.target.value)}
            placeholder="e.g. your brand name"
            disabled={disabled}
          />
        </Field>
      </div>

      <Field label="Anything else the AI should know?" htmlFor="cx-notes">
        <textarea
          id="cx-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Seasonality, offers, financing, audience, constraints…"
          disabled={disabled}
        />
      </Field>
    </div>
  );
}
