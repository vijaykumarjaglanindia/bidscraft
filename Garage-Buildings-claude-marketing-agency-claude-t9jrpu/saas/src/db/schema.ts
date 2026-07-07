import {
  pgTable,
  serial,
  text,
  jsonb,
  boolean,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";

// A client = one business the agency runs marketing for.
// `context` holds the same facts as the repo's ACCOUNT_CONTEXT template:
// { business, model, phone, serviceArea, products[], conversions[], targets{},
//   adAccounts{}, competitors[], brand{ voice, verifiedClaims[], forbidden[] , ctas[] } }
export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  website: text("website").notNull(),
  context: jsonb("context").notNull(),
  configured: boolean("configured").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id),
  role: text("role").notNull(),
  content: text("content").notNull(),
  usage: jsonb("usage"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Proposed platform actions, mirroring the repo's actions/queue.md workflow:
// pending → approved (human) → executed | failed | rejected
export const actions = pgTable("actions", {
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
});

// Uploaded ad-platform exports (CSV fallback path) fed to data-driven roles.
export const datasets = pgTable("datasets", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id),
  kind: text("kind").notNull(), // search_terms | campaigns | asset_groups | meta_ads | other
  filename: text("filename").notNull(),
  content: text("content").notNull(),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export const schedules = pgTable("schedules", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id),
  role: text("role").notNull(),
  cron: text("cron").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  lastRunAt: timestamp("last_run_at"),
});
