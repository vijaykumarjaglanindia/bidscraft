// Shared API types, mirroring the saas Express API contract.

export interface Role {
  key: string;
  title: string;
  web: boolean;
  needsAdData: boolean;
  defaultCron: string | null;
}

export interface Client {
  id: number;
  name: string;
  website: string;
  context: unknown;
  configured: boolean;
  createdAt: string;
}

export interface RunResult {
  reportId: number;
  actionsQueued: number;
  usage?: unknown;
}

export interface Dataset {
  id: number;
  kind: string;
  filename: string;
}

export type DatasetKind =
  | "search_terms"
  | "campaigns"
  | "asset_groups"
  | "meta_ads"
  | "other";

export interface ReportSummary {
  id: number;
  role: string;
  createdAt: string;
}

export interface Report {
  id: number;
  clientId: number;
  role: string;
  content: string;
  usage?: unknown;
  createdAt: string;
}

export type ActionStatus =
  | "pending"
  | "approved"
  | "executed"
  | "rejected"
  | "failed"
  | string;

export interface Action {
  id: number;
  clientId: number;
  reportId?: number | null;
  channel: string;
  action: string;
  params: unknown;
  risk: string;
  status: ActionStatus;
  approvedBy?: string | null;
  result?: string | null;
  createdAt: string;
  executedAt?: string | null;
}

export interface Schedule {
  id: number;
  clientId: number;
  role: string;
  cron: string;
  enabled: boolean;
  lastRunAt?: string | null;
}

export type ConnectionProvider =
  | "google_ads"
  | "meta"
  | "tiktok"
  | "linkedin"
  | "ga4"
  | "shopify";

export type ConnectionStatus =
  | "disconnected"
  | "read_only"
  | "write_enabled"
  | "error";

export interface Connection {
  id: number;
  provider: ConnectionProvider | string;
  externalAccountId: string | null;
  status: ConnectionStatus | string;
  scopes: string[] | null;
  updatedAt: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResponse {
  reply: string;
}
