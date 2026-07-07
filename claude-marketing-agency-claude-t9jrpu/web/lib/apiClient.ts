/**
 * Client-side helper for the backend customer API (auth + billing).
 *
 * This module is intended for use inside `'use client'` components — it reads
 * `NEXT_PUBLIC_API_BASE` and talks to the backend's customer surface (which is
 * NOT under `/api`). All calls throw the server-provided `{ error }` message on
 * a non-2xx response; a `501` from checkout is surfaced as the dedicated
 * `BillingNotConfiguredError` so callers can show a "billing coming soon" state.
 */

/** Base URL of the backend API, without a trailing slash. */
export function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}

/** localStorage key under which the customer JWT is stored. */
export const TOKEN_KEY = "ma_token";

/** Persist the customer JWT so the app can pick up the session. */
export function storeToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* private mode / storage disabled — non-fatal */
  }
}

/** Read the stored customer JWT, if any. */
export function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Error carrying the backend's HTTP status and `{ error }` message. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Raised when checkout returns 501 — billing isn't configured yet. */
export class BillingNotConfiguredError extends ApiError {
  constructor(message: string) {
    super(message, 501);
    this.name = "BillingNotConfiguredError";
  }
}

export type AuthUser = {
  id?: string;
  email: string;
  name?: string;
};

export type Account = {
  id?: string;
  name?: string;
};

export type SignupInput = {
  email: string;
  password: string;
  name?: string;
  accountName?: string;
};

export type SignupResult = {
  token: string;
  user: AuthUser;
  account?: Account;
};

export type LoginResult = {
  token: string;
  user: AuthUser;
};

export type BillingPlan = {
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
};

export type BillingPlans = {
  plans: BillingPlan[];
  billingEnabled: boolean;
};

export type CheckoutResult = {
  url: string;
};

/** Best-effort extraction of the server's `{ error }` message. */
async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: unknown };
    if (data && typeof data.error === "string" && data.error.trim()) {
      return data.error;
    }
  } catch {
    /* body wasn't JSON */
  }
  return fallback;
}

/** The user-facing message when the API host can't be reached at all. */
const UNREACHABLE = `Can't reach the server at ${apiBase()}. Check that the API is running and that NEXT_PUBLIC_API_BASE points to it (this is baked in at build time, so rebuild the site after changing it).`;

// fetch() rejects with a TypeError on DNS/connection/CORS failures — before any
// HTTP status exists. Convert those into an ApiError(0) with an actionable
// message so users don't just see a raw "Failed to fetch".
async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new ApiError(UNREACHABLE, 0);
  }
}

async function postJson(
  path: string,
  body: unknown,
  headers?: Record<string, string>
): Promise<Response> {
  return safeFetch(`${apiBase()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

/** POST /auth/signup — creates a customer + account and returns a JWT. */
export async function signup(input: SignupInput): Promise<SignupResult> {
  const res = await postJson("/auth/signup", input);
  if (!res.ok) {
    throw new ApiError(
      await errorMessage(res, "Could not create your account."),
      res.status
    );
  }
  return (await res.json()) as SignupResult;
}

/** POST /auth/login — returns a JWT for an existing customer. */
export async function login(input: {
  email: string;
  password: string;
}): Promise<LoginResult> {
  const res = await postJson("/auth/login", input);
  if (!res.ok) {
    throw new ApiError(
      await errorMessage(res, "Could not sign you in."),
      res.status
    );
  }
  return (await res.json()) as LoginResult;
}

/** GET /billing/plans — the purchasable plan catalog. */
export async function fetchPlans(): Promise<BillingPlans> {
  const res = await safeFetch(`${apiBase()}/billing/plans`);
  if (!res.ok) {
    throw new ApiError(
      await errorMessage(res, "Could not load plans."),
      res.status
    );
  }
  return (await res.json()) as BillingPlans;
}

/**
 * POST /billing/checkout — starts a Stripe Checkout session for `planKey`.
 * Throws `BillingNotConfiguredError` on 501 so callers can show a friendly
 * "billing opens soon" state instead of a hard error.
 */
export async function checkout(
  planKey: string,
  token: string
): Promise<CheckoutResult> {
  const res = await postJson(
    "/billing/checkout",
    { planKey },
    { Authorization: `Bearer ${token}` }
  );
  if (res.status === 501) {
    throw new BillingNotConfiguredError(
      await errorMessage(res, "Billing isn't available yet.")
    );
  }
  if (!res.ok) {
    throw new ApiError(
      await errorMessage(res, "Could not start checkout."),
      res.status
    );
  }
  return (await res.json()) as CheckoutResult;
}
