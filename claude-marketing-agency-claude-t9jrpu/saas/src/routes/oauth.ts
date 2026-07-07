import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { and, eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { accountScope } from "../auth/authorize.js";
import { consentUrl, exchangeCode, googleOAuthConfigured } from "../integrations/googleOAuth.js";
import { encryptSecret, encryptionConfigured } from "../integrations/crypto.js";

// Google Ads account connection via OAuth. `start` (under the authed /api
// surface) returns the consent URL; the browser completes consent at Google
// and is redirected to the public `callback`, which stores the encrypted
// refresh token on a connection row for the client.

export const oauthConnect = Router();

const h =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

interface OAuthState {
  clientId: number;
  customerId: string;
  purpose: "google_oauth";
}

function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "/").replace(/\/$/, "") || "/";
}

// POST /api/connections/google/start  { clientId, customerId }
oauthConnect.post(
  "/connections/google/start",
  h(async (req, res) => {
    if (!googleOAuthConfigured() || !encryptionConfigured() || !process.env.JWT_SECRET) {
      res.status(501).json({
        error:
          "Google connection isn't configured on the server. Set GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET, GOOGLE_OAUTH_REDIRECT_URI, CONNECTION_ENC_KEY (and JWT_SECRET).",
      });
      return;
    }
    const clientId = Number(req.body?.clientId);
    const customerId = String(req.body?.customerId ?? "").replace(/\D/g, "");
    if (!Number.isInteger(clientId) || clientId <= 0) {
      res.status(400).json({ error: "valid clientId is required" });
      return;
    }
    if (!customerId) {
      res.status(400).json({ error: "customerId (your Google Ads account id, digits only) is required" });
      return;
    }
    const [c] = await db
      .select({ accountId: schema.clients.accountId })
      .from(schema.clients)
      .where(eq(schema.clients.id, clientId));
    if (!c) {
      res.status(404).json({ error: "client not found" });
      return;
    }
    const scope = accountScope(req);
    if (scope !== null && c.accountId !== scope) {
      res.status(404).json({ error: "client not found" });
      return;
    }
    const state = jwt.sign(
      { clientId, customerId, purpose: "google_oauth" } satisfies OAuthState,
      process.env.JWT_SECRET,
      { expiresIn: "10m" },
    );
    res.json({ url: consentUrl(state) });
  }),
);

// GET /oauth/google/callback?code=&state=  — public (Google redirects here).
export async function googleOAuthCallback(req: Request, res: Response) {
  const back = (params: string) => res.redirect(`${appUrl()}?${params}`);
  const { code, state, error } = req.query;
  if (error) return back(`connected=google&status=error&reason=${encodeURIComponent(String(error))}`);
  if (!code || !state || !process.env.JWT_SECRET) return back("connected=google&status=error&reason=missing_params");

  try {
    const claims = jwt.verify(String(state), process.env.JWT_SECRET) as OAuthState;
    if (claims.purpose !== "google_oauth") throw new Error("invalid state");

    const tokens = await exchangeCode(String(code));
    if (!tokens.refresh_token) {
      // Google only returns a refresh token on first consent; force reconsent.
      return back("connected=google&status=error&reason=no_refresh_token");
    }
    const enc = encryptSecret(tokens.refresh_token);

    const [existing] = await db
      .select({ id: schema.connections.id })
      .from(schema.connections)
      .where(
        and(
          eq(schema.connections.clientId, claims.clientId),
          eq(schema.connections.provider, "google_ads"),
        ),
      );
    if (existing) {
      await db
        .update(schema.connections)
        .set({
          externalAccountId: claims.customerId,
          status: "read_only",
          refreshTokenEnc: enc,
          scopes: "adwords",
          updatedAt: new Date(),
        })
        .where(eq(schema.connections.id, existing.id));
    } else {
      await db.insert(schema.connections).values({
        clientId: claims.clientId,
        provider: "google_ads",
        externalAccountId: claims.customerId,
        status: "read_only",
        refreshTokenEnc: enc,
        scopes: "adwords",
      });
    }
    return back("connected=google&status=success");
  } catch (err) {
    return back(`connected=google&status=error&reason=${encodeURIComponent(err instanceof Error ? err.message : "failed")}`);
  }
}
