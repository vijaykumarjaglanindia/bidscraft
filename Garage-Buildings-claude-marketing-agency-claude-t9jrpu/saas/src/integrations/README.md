# Ad-platform write integrations (Phase: not yet connected)

The action executor endpoint returns 501 until these land. Each integration
must enforce the ACTION_POLICY tiers server-side (never trust the queue row
alone) and verify the connected account ID matches the client's context.

Planned:

- `googleAds.ts` — Google Ads API v17+ (needs developer token, OAuth client,
  per-client refresh token). Implements: add_negative_keyword, pause_keyword,
  pause_ad, upload_rsa (paused), add_exact_keyword, adjust_budget (bounded).
- `meta.ts` — Marketing API (system-user token per client). Implements:
  pause_ad, upload_ad_variant (paused), duplicate_winning_ad (paused),
  create_audience, adjust_budget (bounded).

Until connected, approved actions are applied manually in the ad platforms —
the queue still gives you the audit trail.
