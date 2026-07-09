import {
  pgTable,
  serial,
  text,
  jsonb,
  boolean,
  timestamp,
  integer,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Multi-tenancy & billing
// ---------------------------------------------------------------------------

// An account = one paying tenant (a customer of the platform). It owns clients,
// carries the subscription/plan, and holds the credit balance. The single-admin
// free tier can run with a single implicit account (clients.accountId nullable).
export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  planKey: text("plan_key").notNull().default("free"), // matches billing/plans.ts
  // Stripe linkage (null until billing is connected):
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status").notNull().default("inactive"),
  // inactive | trialing | active | past_due | canceled
  trialEndsAt: timestamp("trial_ends_at"),
  currentPeriodEnd: timestamp("current_period_end"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// A user = a human who signs in. Belongs to one account. Auth is email+password
// (bcrypt hash) with JWT sessions; see src/auth/. `role` gates account admin.
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id),
    email: text("email").notNull().unique(),
    name: text("name"),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("owner"), // owner | member
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    accountIdx: index("users_account_idx").on(t.accountId),
  }),
);

// Credit ledger — append-only. Balance = SUM(delta). Positive = grant (plan
// allotment, top-up), negative = spend (a role run, generated page, etc.).
export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: serial("id").primaryKey(),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id),
    delta: integer("delta").notNull(),
    reason: text("reason").notNull(), // plan_grant | topup | role_run | adjustment
    reportId: integer("report_id").references(() => reports.id),
    meta: jsonb("meta"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  // Balance = SUM(delta) WHERE account_id = ? runs on the critical path of every
  // credit check; without this index it's a sequential scan of the whole ledger.
  (t) => ({
    accountIdx: index("credit_ledger_account_idx").on(t.accountId),
  }),
);

// Per-client ad-platform / site connection. Tokens are stored encrypted at the
// application layer (see src/integrations/) — never plaintext. Until an OAuth
// flow is wired for a provider, status stays "disconnected".
export const connections = pgTable(
  "connections",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id")
      .notNull()
      .references(() => clients.id),
    provider: text("provider").notNull(), // google_ads | meta | tiktok | linkedin | ga4
    externalAccountId: text("external_account_id"),
    status: text("status").notNull().default("disconnected"),
    // disconnected | read_only | write_enabled | error
    accessTokenEnc: text("access_token_enc"),
    refreshTokenEnc: text("refresh_token_enc"),
    scopes: text("scopes"),
    meta: jsonb("meta"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  // One connection per provider per client — the OAuth callback and the runner
  // both assume a single row; a duplicate would silently shadow the real one.
  // (Apply requires de-duping any existing duplicates first — see delivery notes.)
  (t) => ({
    clientProviderUnique: uniqueIndex("connections_client_provider_unique").on(
      t.clientId,
      t.provider,
    ),
  }),
);

// ---------------------------------------------------------------------------
// Core marketing domain
// ---------------------------------------------------------------------------

// A client = one business the agency runs marketing for.
// `context` holds the same facts as the repo's ACCOUNT_CONTEXT template:
// { business, model, phone, serviceArea, products[], conversions[], targets{},
//   adAccounts{}, competitors[], brand{ voice, verifiedClaims[], forbidden[] , ctas[] } }
export const clients = pgTable(
  "clients",
  {
    id: serial("id").primaryKey(),
    // Nullable so the existing single-admin tier keeps working; set once an
    // account owns the client in multi-tenant mode.
    accountId: integer("account_id").references(() => accounts.id),
    name: text("name").notNull(),
    website: text("website").notNull(),
    context: jsonb("context").notNull(),
    configured: boolean("configured").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    // Customers list their clients scoped to their account on every load.
    accountIdx: index("clients_account_idx").on(t.accountId),
  }),
);

export const reports = pgTable(
  "reports",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id")
      .notNull()
      .references(() => clients.id),
    role: text("role").notNull(),
    content: text("content").notNull(),
    usage: jsonb("usage"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  // Reports are always listed newest-first for one client; a composite index
  // serves both the filter and the ORDER BY in a single scan.
  (t) => ({
    clientCreatedIdx: index("reports_client_created_idx").on(
      t.clientId,
      t.createdAt,
    ),
  }),
);

// Proposed platform actions, mirroring the repo's actions/queue.md workflow:
// pending → approved (human) → executed | failed | rejected
export const actions = pgTable(
  "actions",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id")
      .notNull()
      .references(() => clients.id),
    reportId: integer("report_id").references(() => reports.id),
    channel: text("channel").notNull(), // google_ads | meta | tiktok | linkedin
    action: text("action").notNull(), // must match an ACTION_POLICY tier row
    params: jsonb("params").notNull(),
    risk: text("risk").notNull().default("low"),
    status: text("status").notNull().default("pending"),
    approvedBy: text("approved_by"),
    result: text("result"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    executedAt: timestamp("executed_at"),
  },
  (t) => ({
    // The action queue is listed per client; decisions are surfaced per report.
    clientCreatedIdx: index("actions_client_created_idx").on(
      t.clientId,
      t.createdAt,
    ),
    reportIdx: index("actions_report_idx").on(t.reportId),
  }),
);

// Uploaded ad-platform exports (CSV fallback path) fed to data-driven roles.
export const datasets = pgTable(
  "datasets",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id")
      .notNull()
      .references(() => clients.id),
    kind: text("kind").notNull(), // search_terms | campaigns | asset_groups | meta_ads | other
    filename: text("filename").notNull(),
    content: text("content").notNull(),
    uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  },
  (t) => ({
    clientIdx: index("datasets_client_idx").on(t.clientId),
  }),
);

export const schedules = pgTable(
  "schedules",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id")
      .notNull()
      .references(() => clients.id),
    role: text("role").notNull(),
    cron: text("cron").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    lastRunAt: timestamp("last_run_at"),
  },
  (t) => ({
    // The scheduler tick scans enabled schedules every run.
    clientIdx: index("schedules_client_idx").on(t.clientId),
    enabledIdx: index("schedules_enabled_idx").on(t.enabled),
  }),
);
