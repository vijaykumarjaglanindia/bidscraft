// Google OAuth 2.0 for the Google Ads API. Uses the installed/web OAuth client
// (GOOGLE_ADS_CLIENT_ID / _SECRET) to obtain a long-lived refresh token per
// connected ad account, which we then exchange for short-lived access tokens
// on each API call.

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ADWORDS_SCOPE = "https://www.googleapis.com/auth/adwords";

export function googleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_ADS_CLIENT_ID &&
      process.env.GOOGLE_ADS_CLIENT_SECRET &&
      process.env.GOOGLE_OAUTH_REDIRECT_URI,
  );
}

function requireConfig() {
  if (!googleOAuthConfigured()) {
    throw new Error(
      "Google OAuth is not configured — set GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET, and GOOGLE_OAUTH_REDIRECT_URI",
    );
  }
}

// The consent-screen URL. `state` is our signed CSRF/identity token.
export function consentUrl(state: string): string {
  requireConfig();
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_ADS_CLIENT_ID!,
    redirect_uri: process.env.GOOGLE_OAUTH_REDIRECT_URI!,
    response_type: "code",
    scope: ADWORDS_SCOPE,
    access_type: "offline", // ask for a refresh token
    prompt: "consent", // force refresh-token issuance on reconnect
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
}

// Exchange an authorization code (from the callback) for tokens.
export async function exchangeCode(code: string): Promise<TokenResponse> {
  requireConfig();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_ADS_CLIENT_ID!,
      client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET!,
      redirect_uri: process.env.GOOGLE_OAUTH_REDIRECT_URI!,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as TokenResponse;
}

// Trade a stored refresh token for a fresh access token (per API call).
export async function accessTokenFromRefresh(refreshToken: string): Promise<string> {
  requireConfig();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: process.env.GOOGLE_ADS_CLIENT_ID!,
      client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET!,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Google token refresh failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as TokenResponse;
  return data.access_token;
}
