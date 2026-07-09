// Typed API client for the Marketing Autopilot (saas) Express API.
//
// - Reads the base URL from import.meta.env.VITE_API_BASE
//   (default http://localhost:3000/api).
// - Injects the `Authorization: Bearer <token>` header on every request.
// - Parses JSON responses and throws an ApiError carrying the server's
//   `{ error }` message on any non-2xx status.

import type {
  Action,
  ChatMessage,
  ChatResponse,
  Client,
  Connection,
  ConnectionProvider,
  ConnectionStatus,
  DatasetKind,
  Dataset,
  Report,
  ReportSummary,
  Role,
  RunResult,
  Schedule,
} from "./types";

// Analysis-provider status (operator only). Mirrors the backend
// providerStatus() / testProvider() shapes — secret-free.
export interface ProviderStatus {
  provider: "api" | "subscription" | "replit" | "none";
  configured: boolean;
  model: string;
  source: string;
  forced: boolean;
}

export interface ProviderTest {
  ok: boolean;
  provider: string;
  model: string;
  error?: string;
}

// Handlers for a real-time (SSE) role run.
export interface RunStreamHandlers {
  onStatus?: (label: string) => void;
  onDelta?: (text: string, full: string) => void;
  signal?: AbortSignal;
}

// Stream a role run over Server-Sent Events. Parses the event framing from the
// fetch body reader and dispatches to handlers; resolves with the final
// RunResult or throws ApiError.
async function runRoleStream(
  clientId: number,
  role: string,
  handlers: RunStreamHandlers,
): Promise<RunResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/clients/${clientId}/run/${role}/stream`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      signal: handlers.signal,
    });
  } catch (err) {
    if (handlers.signal?.aborted || (err instanceof Error && err.name === "AbortError")) {
      throw new AbortedError();
    }
    throw err;
  }
  if (!res.ok || !res.body) {
    let msg = `HTTP ${res.status}`;
    try {
      const j = await res.json();
      if (j?.error) msg = j.error;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(msg, res.status);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let full = "";
  let result: RunResult | null = null;
  let failure: ApiError | null = null;

  const handleEvent = (event: string, data: string) => {
    if (!data) return;
    let payload: unknown;
    try {
      payload = JSON.parse(data);
    } catch {
      return;
    }
    const p = payload as Record<string, unknown>;
    if (event === "status") handlers.onStatus?.(String(p.label ?? ""));
    else if (event === "delta") {
      const t = String(p.text ?? "");
      full += t;
      handlers.onDelta?.(t, full);
    } else if (event === "done") result = payload as RunResult;
    else if (event === "error") {
      failure = new ApiError(String(p.error ?? "run failed"), Number(p.status ?? 500));
    }
  };

  // SSE frames are separated by a blank line; each frame has `event:` and
  // `data:` lines (comments beginning ':' are heartbeats — ignored).
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let sep: number;
      while ((sep = buf.indexOf("\n\n")) !== -1) {
        const frame = buf.slice(0, sep);
        buf = buf.slice(sep + 2);
        let event = "message";
        let data = "";
        for (const line of frame.split("\n")) {
          if (line.startsWith("event:")) event = line.slice(6).trim();
          else if (line.startsWith("data:")) data += line.slice(5).trim();
        }
        handleEvent(event, data);
      }
    }
  } catch (err) {
    // The user cancelled (or navigated away): the reader read is aborted.
    if (handlers.signal?.aborted || (err instanceof Error && err.name === "AbortError")) {
      throw new AbortedError();
    }
    throw err;
  }

  if (failure) throw failure;
  if (!result) throw new ApiError("stream ended before completion", 500);
  return result;
}

export const API_BASE: string =
  import.meta.env.VITE_API_BASE ?? "http://localhost:3000/api";

// Auth endpoints live at the API *root* (not under /api). Derive the root by
// stripping a trailing `/api` (with optional trailing slash) from the base.
export const AUTH_BASE: string = (
  import.meta.env.VITE_API_BASE ?? "http://localhost:3000/api"
).replace(/\/api\/?$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const TOKEN_KEY = "marketing-autopilot-token";

export function getStoredToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setStoredToken(token: string): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore storage failures (private mode etc.) */
  }
}

// Module-level token, kept in sync with localStorage by the app shell.
let authToken = getStoredToken();

export function setAuthToken(token: string): void {
  authToken = token;
  setStoredToken(token);
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  // When true, `body` is sent as-is (e.g. FormData) and Content-Type is not
  // forced, so the browser can set the multipart boundary itself.
  raw?: boolean;
  // Cancels the request (e.g. the user switched clients, so a stale response
  // must not overwrite the new client's data).
  signal?: AbortSignal;
}

// Thrown when a request is aborted via its AbortSignal. Callers can ignore it —
// an aborted request was superseded on purpose, not a real failure.
export class AbortedError extends Error {
  constructor() {
    super("aborted");
    this.name = "AbortedError";
  }
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${authToken}`,
  };

  let body: BodyInit | undefined;
  if (opts.raw) {
    body = opts.body as BodyInit;
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body,
      signal: opts.signal,
    });
  } catch (err) {
    // An abort is intentional (superseded request), not a failure.
    if (opts.signal?.aborted || (err instanceof Error && err.name === "AbortError")) {
      throw new AbortedError();
    }
    // Network / CORS failure never reaches the server.
    throw new ApiError(
      err instanceof Error && err.message
        ? `Network error: ${err.message}`
        : "Network error — is the API running and CORS enabled?",
      0,
    );
  }

  // 204 / empty body handling.
  const text = await res.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

export const api = {
  // ---- Roles ----
  roles: () => request<Role[]>("/roles"),

  // ---- Clients ----
  clients: () => request<Client[]>("/clients"),
  createClient: (input: {
    name: string;
    website: string;
    context: unknown;
    configured: boolean;
  }) => request<Client>("/clients", { method: "POST", body: input }),
  updateClient: (
    id: number,
    input: Partial<{
      name: string;
      website: string;
      context: unknown;
      configured: boolean;
    }>,
  ) => request<Client>(`/clients/${id}`, { method: "PATCH", body: input }),

  // ---- Run a role ----
  runRole: (clientId: number, role: string) =>
    request<RunResult>(`/clients/${clientId}/run/${role}`, { method: "POST" }),

  // Real-time run: streams status phases + report text over SSE. Read with
  // fetch (not EventSource) so the Authorization header applies. Returns the
  // final RunResult; calls handlers as events arrive.
  runStream: (
    clientId: number,
    role: string,
    handlers: RunStreamHandlers = {},
  ): Promise<RunResult> => runRoleStream(clientId, role, handlers),

  // ---- Datasets (multipart) ----
  uploadDataset: (clientId: number, file: File, kind: DatasetKind) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    return request<Dataset>(`/clients/${clientId}/datasets`, {
      method: "POST",
      body: fd,
      raw: true,
    });
  },

  // ---- Reports ----
  reports: (clientId: number, signal?: AbortSignal) =>
    request<ReportSummary[]>(`/clients/${clientId}/reports`, { signal }),
  report: (id: number) => request<Report>(`/reports/${id}`),

  // ---- Actions ----
  actions: (clientId: number, signal?: AbortSignal) =>
    request<Action[]>(`/clients/${clientId}/actions`, { signal }),
  approveAction: (id: number, approvedBy: string) =>
    request<Action>(`/actions/${id}/approve`, {
      method: "POST",
      body: { approvedBy },
    }),
  rejectAction: (id: number) =>
    request<Action>(`/actions/${id}/reject`, { method: "POST" }),
  executeAction: (id: number) =>
    request<Action>(`/actions/${id}/execute`, { method: "POST" }),

  // ---- Schedules ----
  schedules: (clientId: number, signal?: AbortSignal) =>
    request<Schedule[]>(`/clients/${clientId}/schedules`, { signal }),
  createSchedule: (
    clientId: number,
    input: { role: string; cron?: string; enabled?: boolean },
  ) =>
    request<Schedule>(`/clients/${clientId}/schedules`, {
      method: "POST",
      body: input,
    }),
  updateSchedule: (
    id: number,
    input: Partial<{ cron: string; enabled: boolean }>,
  ) => request<Schedule>(`/schedules/${id}`, { method: "PATCH", body: input }),

  // ---- Connections ----
  connections: (clientId: number) =>
    request<Connection[]>(`/clients/${clientId}/connections`),
  createConnection: (
    clientId: number,
    input: {
      provider: ConnectionProvider;
      externalAccountId?: string;
      status?: ConnectionStatus;
    },
  ) =>
    request<Connection>(`/clients/${clientId}/connections`, {
      method: "POST",
      body: input,
    }),
  updateConnection: (
    id: number,
    input: Partial<{
      status: ConnectionStatus;
      externalAccountId: string;
      scopes: string[];
    }>,
  ) => request<Connection>(`/connections/${id}`, { method: "PATCH", body: input }),
  deleteConnection: (id: number) =>
    request<{ deleted: unknown }>(`/connections/${id}`, { method: "DELETE" }),
  // Start the live Google Ads OAuth flow. Returns the Google consent URL to
  // redirect the browser to. Throws the server `{ error }` message on non-2xx
  // (e.g. 501 when Google OAuth isn't configured on the server).
  connectGoogle: (clientId: number, customerId: string) =>
    request<{ url: string }>("/connections/google/start", {
      method: "POST",
      body: { clientId, customerId },
    }),

  // ---- Chat ----
  chat: (clientId: number, message: string, history?: ChatMessage[]) =>
    request<ChatResponse>(`/clients/${clientId}/chat`, {
      method: "POST",
      body: { message, history },
    }),

  // ---- Analysis provider (operator only) ----
  provider: () => request<ProviderStatus>("/provider"),
  testProvider: () =>
    request<ProviderTest>("/provider/test", { method: "POST" }),
};

// ---------------------------------------------------------------------------
// Customer auth (marketing-site session). These endpoints are at AUTH_BASE,
// i.e. the API root — NOT under /api. Login returns a JWT that is used as the
// bearer token for the regular /api client, exactly like the admin token.
// ---------------------------------------------------------------------------

export interface AuthUser {
  id: number | string;
  email: string;
  name: string;
  role: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface MeResponse {
  user: AuthUser;
  account?: unknown;
}

interface AuthRequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

async function authRequest<T>(
  path: string,
  opts: AuthRequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.token) headers["Authorization"] = `Bearer ${opts.token}`;

  let res: Response;
  try {
    res = await fetch(`${AUTH_BASE}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (err) {
    throw new ApiError(
      err instanceof Error && err.message
        ? `Network error: ${err.message}`
        : "Network error — is the API running and CORS enabled?",
      0,
    );
  }

  const text = await res.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

export const auth = {
  // Exchange email + password for a session JWT.
  login: (email: string, password: string) =>
    authRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
    }),
  // Best-effort "who am I" for the current bearer token (customer JWTs only;
  // admin tokens will 401 here — callers should swallow that).
  me: () => authRequest<MeResponse>("/auth/me", { token: authToken }),
};

// ---------------------------------------------------------------------------
// Billing & credits (customer surface). Like auth, these live at AUTH_BASE —
// the API *root*, NOT under /api. All except `plans` require a customer JWT as
// the bearer token; an admin token yields 401 (the Billing UI shows a notice).
// Errors reuse the shared handling: the server's `{ error }` message is thrown
// as an ApiError whose `.status` lets the UI branch on 401 (operator/admin
// token) and 501 (Stripe not configured).
// ---------------------------------------------------------------------------

export interface BillingAccount {
  id: number | string;
  name: string;
  planKey: string;
  subscriptionStatus: string;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
}

export interface BillingAccountResponse {
  account: BillingAccount;
  creditBalance: number;
}

export interface LedgerEntry {
  id: number | string;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface LedgerResponse {
  entries: LedgerEntry[];
}

export interface BillingPlan {
  key: string;
  name: string;
  product: string;
  priceLabel: string;
  amountUsd: number;
  interval: string;
  credits: number;
  trialDays: number;
  features: string[];
  purchasable: boolean;
}

export interface PlansResponse {
  plans: BillingPlan[];
  billingEnabled: boolean;
}

export interface RedirectResponse {
  url: string;
}

export const billing = {
  // Current account, plan, subscription status, and credit balance.
  account: () =>
    authRequest<BillingAccountResponse>("/billing/account", {
      token: authToken,
    }),
  // Credit ledger, most recent first.
  ledger: () =>
    authRequest<LedgerResponse>("/billing/ledger", { token: authToken }),
  // Available plans + whether Stripe billing is switched on. Public (no auth).
  plans: () => authRequest<PlansResponse>("/billing/plans"),
  // Start a Stripe Checkout session for a plan → redirect to `url`. Throws a
  // 501 ApiError when Stripe isn't configured (UI shows the free-plan note).
  checkout: (planKey: string) =>
    authRequest<RedirectResponse>("/billing/checkout", {
      method: "POST",
      body: { planKey },
      token: authToken,
    }),
  // Open the Stripe billing portal → redirect to `url`. May 400/501.
  portal: () =>
    authRequest<RedirectResponse>("/billing/portal", {
      method: "POST",
      token: authToken,
    }),
};
