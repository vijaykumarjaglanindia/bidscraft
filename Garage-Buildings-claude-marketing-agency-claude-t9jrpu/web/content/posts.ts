/**
 * Local blog content source. Each post carries frontmatter-style metadata plus
 * a body rendered as an ordered list of blocks (kept dependency-free — no MDX
 * runtime needed, still fully static).
 */

export type PostBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] };

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string; // ISO date
  author: string;
  readingMinutes: number;
  body: PostBlock[];
};

export const POSTS: Post[] = [
  {
    slug: "how-ai-is-changing-paid-ads-management",
    title: "How AI Is Changing Paid Ads Management",
    description:
      "AI media buyers now audit accounts, mine search terms and draft creative daily. Here is what changes for advertisers — and what stays human.",
    date: "2026-05-12",
    author: "Marketing Autopilot Team",
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: "For two decades, paid ads management has been a game of attention. A good media buyer wins by looking at the right report at the right time — catching a spend spike before it burns the budget, spotting a wasteful search term before it drains a campaign, or refreshing a fatigued creative before performance craters. The problem was never a lack of levers; it was that no human can watch every lever, on every channel, every day.",
      },
      {
        type: "p",
        text: "That is the constraint AI is dismantling. An AI media buyer does not get tired, does not skip the Monday audit, and does not forget to check the account it inherited last quarter. It reads the same dashboards a human would, but it reads all of them, continuously, and it explains what it finds in plain language. The result is not a robot that replaces the marketer — it is a tireless analyst that hands the marketer a prioritized list of decisions worth making.",
      },
      { type: "h2", text: "From reports to recommendations" },
      {
        type: "p",
        text: "The old workflow was report-first: pull the data, stare at it, form a hypothesis, act. The AI-assisted workflow is recommendation-first. The autopilot has already pulled the data, formed the hypotheses, and ranked them by impact. The media buyer's job shifts from finding problems to judging proposed solutions.",
      },
      {
        type: "p",
        text: "In practice, that looks like a daily queue of concrete actions, each with the reasoning attached:",
      },
      {
        type: "ul",
        items: [
          "A daily media-buyer audit that surfaces wasted spend and pacing problems across Google Ads and Meta.",
          "A daily early-warning scan that only speaks up when something needs a human today — a spend spike, a conversion drop, a disapproval, a broken tracking tag.",
          "Weekly search-terms mining that separates converting intent from off-intent traffic and proposes negatives and exact-match promotions.",
          "Weekly Performance Max reviews that check asset-group strength and search-theme leakage.",
        ],
      },
      { type: "h2", text: "Creative stops being the bottleneck" },
      {
        type: "p",
        text: "Ad creative has always been the slowest part of the loop. Testing requires volume, and volume requires writing — headlines, descriptions, primary text, hooks. An AI copywriter grounded in your verified claims and brand voice can draft a full round of responsive search ads or Meta variations in the time it takes to read this paragraph. The marketer curates instead of composes, which means more tests, faster learning, and less staring at a blank text field.",
      },
      { type: "h2", text: "What stays human" },
      {
        type: "p",
        text: "The important design decision is not how much the AI can do — it is how much it should do without asking. At Marketing Autopilot, the answer is: nothing goes live without you. The autopilot audits, drafts and proposes, but every change lands in an approval queue. You approve with one tap, and every action is logged and reversible.",
      },
      {
        type: "p",
        text: "That boundary matters because paid media is spend. A confident-but-wrong autonomous system can lose real money in an afternoon. Keeping a human on the approval step turns the AI from a liability into leverage: you get the throughput of automation with the judgment of a person who understands the business behind the numbers.",
      },
      { type: "h2", text: "The net effect" },
      {
        type: "p",
        text: "AI is not making media buyers obsolete; it is making the boring, high-frequency parts of the job disappear. The audit still happens — you just review it instead of running it. The search-terms report still gets mined — you just approve the negatives instead of building the list by hand. The marketers who win with this shift are the ones who move up the stack: from operating the account to directing the autopilot that operates it.",
      },
    ],
  },
  {
    slug: "what-is-an-ai-seo-autopilot",
    title: "What Is an AI SEO Autopilot?",
    description:
      "An AI SEO autopilot runs technical audits, drafts content and prospects backlinks continuously — with a human approving every change. Here is how it works.",
    date: "2026-05-26",
    author: "Marketing Autopilot Team",
    readingMinutes: 7,
    body: [
      {
        type: "p",
        text: "SEO has always suffered from a cadence problem. The work that moves rankings — technical fixes, fresh content, quality backlinks — is continuous, but the people doing it are not. A crawl finds forty issues; you fix six and the rest rot in a spreadsheet. A content calendar promises eight posts a month and delivers three. An AI SEO autopilot exists to close that gap: it runs the recurring work on a schedule and queues the output for your approval, so the backlog stops growing.",
      },
      { type: "h2", text: "The four jobs it runs" },
      {
        type: "p",
        text: "A capable SEO autopilot is not one model doing everything — it is a set of specialized roles, each with a clear job:",
      },
      {
        type: "ul",
        items: [
          "Technical and on-page audits that crawl your key pages and flag indexation, speed, meta and schema issues, prioritized by impact and effort.",
          "Blog draft generation that researches a target topic live and produces a full, SEO-structured draft — title, meta, outline, body and internal-link suggestions.",
          "Backlink prospecting that finds relevant, reachable link opportunities and drafts tailored outreach.",
          "AI-visibility tracking that measures how your brand appears inside AI answer engines and recommends the changes that make you more citable.",
        ],
      },
      { type: "h2", text: "Why 'autopilot' is the right metaphor" },
      {
        type: "p",
        text: "An aircraft autopilot does not remove the pilot. It flies the routine legs so the pilot can focus on judgment, and it hands control back the instant a decision matters. An SEO autopilot works the same way. It handles the routine — the monthly crawl, the draft, the prospecting list — and surfaces the decisions that need a person: which fixes to ship, which draft to publish, which prospect to email.",
      },
      {
        type: "p",
        text: "That framing also sets the safety model. Nothing publishes autonomously. Every generated page, every proposed meta change and every outreach email is a queued action you approve. Because each action is logged and reversible, an SEO autopilot can operate at high volume without ever putting your site on autopilot in the reckless sense.",
      },
      { type: "h2", text: "What high volume actually buys you" },
      {
        type: "p",
        text: "The Marketing Autopilot SEO tier commits to concrete throughput: 100+ pages generated per month and 100+ backlink outreaches per month, with DA 40+ and 30%+ traffic growth guaranteed or your money back. Those numbers matter because SEO rewards consistency compounded over time. A site that ships a hundred well-structured pages and earns a steady stream of quality links every month will, given a year, look nothing like a site that ships in bursts.",
      },
      {
        type: "p",
        text: "The autopilot makes that consistency achievable without a large in-house team. Instead of hiring a technical SEO, a content writer, and an outreach specialist, you direct a system that performs all three roles and asks for approval before anything ships.",
      },
      { type: "h2", text: "The human is the editor-in-chief" },
      {
        type: "p",
        text: "The best way to think about an AI SEO autopilot is as a newsroom where the AI is the staff and you are the editor-in-chief. The staff never stops working — auditing, drafting, prospecting — but you decide what runs. Your leverage comes from judgment applied to a firehose of good raw material, rather than from personally producing every piece.",
      },
      {
        type: "p",
        text: "That is the shift SEO has needed. The work was always too continuous for humans and too consequential for full automation. An autopilot with a human approval step resolves the tension: continuous production, human control.",
      },
    ],
  },
  {
    slug: "ai-visibility-getting-cited-by-chatgpt-and-perplexity",
    title: "AI Visibility: Getting Cited by ChatGPT & Perplexity",
    description:
      "AI answer engines are the new front page. Learn what AI visibility means and the content and schema moves that make your brand more likely to be cited.",
    date: "2026-06-09",
    author: "Marketing Autopilot Team",
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: "For twenty years, the goal of search marketing was a blue link near the top of a results page. That goal is quietly being replaced. When a buyer asks ChatGPT for the best tool in your category, or asks Perplexity to compare three vendors, the answer is a synthesized paragraph — and your brand is either cited in it or invisible. AI visibility is the discipline of making sure you are cited.",
      },
      { type: "h2", text: "Why this is different from classic SEO" },
      {
        type: "p",
        text: "Traditional SEO optimizes for a ranking algorithm that returns a list. AI visibility optimizes for a language model that returns a recommendation. The mechanics overlap — good content and clean structure help both — but the winning move is different. Ranking is about relevance and authority for a query. Citation is about being the clearest, most quotable, most trustworthy source the model can lean on when it composes an answer.",
      },
      {
        type: "p",
        text: "That means the questions you optimize for change. Instead of 'what keyword ranks,' you ask 'what buying-intent question would a person ask an assistant, and is my content the obvious source for the answer?'",
      },
      { type: "h2", text: "What actually moves AI visibility" },
      {
        type: "ul",
        items: [
          "Answer the real questions directly. Publish clear, self-contained answers to the questions buyers ask assistants — comparisons, definitions, pricing explanations, use-case fit.",
          "Structure for extraction. Use semantic HTML, descriptive headings and FAQ or article schema so a model can lift a clean, attributable passage.",
          "Be consistent and factual. Models favor sources whose claims are stable and corroborated. Contradictory or hype-heavy copy gets skipped.",
          "Earn third-party mentions. Being referenced across reputable sites raises the odds a model treats you as an authority worth naming.",
        ],
      },
      { type: "h2", text: "Measuring something that feels unmeasurable" },
      {
        type: "p",
        text: "The natural objection is that you cannot see inside an AI's answer the way you can see a rankings report. But you can measure it by asking. A monthly AI-visibility check runs the buying-intent queries a real prospect would type into assistants, records whether and how your brand appears, and compares that to competitors. Over time you get a trend line: are you being cited more, for more queries, with better framing?",
      },
      {
        type: "p",
        text: "That measurement then drives the work. If the check finds you are absent from a high-intent comparison query, the fix is usually a specific, publishable piece of content plus the schema to make it extractable. Marketing Autopilot runs that loop — measure, recommend, draft, and queue for your approval — as part of the SEO autopilot.",
      },
      { type: "h2", text: "Start before your competitors do" },
      {
        type: "p",
        text: "AI answer engines are still early, which is exactly why they are worth attention now. The brands establishing themselves as the sources models cite are building an advantage that is hard to dislodge — the same way early domain authority was hard to unseat a decade ago. AI visibility is not a replacement for SEO; it is the next surface SEO has to win. The sooner you treat being cited as a goal, the sooner you show up in the answers your buyers actually read.",
      },
    ],
  },
];

export function getAllPosts(): Post[] {
  return [...POSTS].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostBySlug(slug: string): Post | undefined {
  return POSTS.find((p) => p.slug === slug);
}
