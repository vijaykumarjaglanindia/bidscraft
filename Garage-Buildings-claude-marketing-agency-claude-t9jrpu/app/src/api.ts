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

export const API_BASE: string =
  import.meta.env.VITE_API_BASE ?? "http://localhost:3000/api";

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
    });
  } catch (err) {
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
  reports: (clientId: number) =>
    request<ReportSummary[]>(`/clients/${clientId}/reports`),
  report: (id: number) => request<Report>(`/reports/${id}`),

  // ---- Actions ----
  actions: (clientId: number) =>
    request<Action[]>(`/clients/${clientId}/actions`),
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
  schedules: (clientId: number) =>
    request<Schedule[]>(`/clients/${clientId}/schedules`),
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

  // ---- Chat ----
  chat: (clientId: number, message: string, history?: ChatMessage[]) =>
    request<ChatResponse>(`/clients/${clientId}/chat`, {
      method: "POST",
      body: { message, history },
    }),
};
