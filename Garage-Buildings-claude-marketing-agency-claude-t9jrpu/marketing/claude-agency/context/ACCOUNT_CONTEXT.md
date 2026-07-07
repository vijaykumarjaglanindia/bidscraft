# Client Account Context — TEMPLATE (not configured)

```yaml
configured: false   # flip to true once every EDIT_ME below is filled in
```

Every marketing role skill loads this file first. **If `configured: false`,
skills must stop and report "no client configured" instead of running.**
This system is client-agnostic — fill this template to point it at any client.

## Business

- **Client**: EDIT_ME (company name — website URL)
- **Model**: EDIT_ME (lead generation / e-commerce / SaaS — defines what a "conversion" is)
- **Phone**: EDIT_ME (tracked number, if calls are a conversion)
- **Service area**: EDIT_ME
- **Products/services**: EDIT_ME (list the categories — this also defines what counts as ON-intent vs OFF-intent search traffic)
- **Primary conversion actions**: EDIT_ME (e.g. form submit, purchase, call ≥ 60s)
- **CRM / analytics stack**: EDIT_ME

## Targets & thresholds

| Metric | Target / alert threshold |
|---|---|
| Target CPL/CPA (blended) | $EDIT_ME |
| Max acceptable CPL/CPA before alert | $EDIT_ME |
| Monthly spend cap (all channels) | $EDIT_ME |
| Wasted-spend flag | ≥ $20 spend, 0 conversions in window (adjust to spend scale) |
| CTR decline alert | > 20% drop vs trailing 14-day average |
| CPM inflation alert | > 25% rise vs trailing 14-day average |
| Meta frequency alert | > 3.0 |
| Daily budget pacing alert | > 15% over/under monthly pace |

## Ad accounts & channels

| Channel | Account ID | Status |
|---|---|---|
| Google Ads | EDIT_ME | not connected |
| Meta Ads | EDIT_ME | not connected |
| TikTok Ads | EDIT_ME (optional) | not connected |
| LinkedIn Ads | EDIT_ME (optional) | not connected |
| GA4 | EDIT_ME | not connected |

## Competitors

- EDIT_ME (3–6 named competitors; used by competitor research and SEO gap analysis)

## Brand & creative guardrails

- Brand voice/colors/fonts: EDIT_ME
- **Verified claims safe to use in ads** (check the client's live site, list only what's provably true): EDIT_ME
- Forbidden claims/topics: EDIT_ME
- CTAs: EDIT_ME

## Seasonality notes

- EDIT_ME (fill as patterns emerge)
