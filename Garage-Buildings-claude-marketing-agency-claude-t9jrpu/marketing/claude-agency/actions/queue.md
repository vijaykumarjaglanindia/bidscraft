# Action Queue

Proposed platform actions land here with `status: pending`. A human flips them
to `approved`; `/marketing-action-executor` runs approved entries and updates
their status. Format — one YAML block per action:

```yaml
- id: 2026-07-07-001            # date + counter, unique
  channel: google_ads           # google_ads | meta
  action: add_negative_keyword  # must match a tier row in ACTION_POLICY.md
  params:
    term: "wooden shed"
    match: phrase
    level: shared_list
  source_report: 2026-07-07-search-terms.md
  risk: low
  status: pending               # pending → approved → executed | failed | rejected
  approved_by:                  # human name/handle + how (file edit / chat)
  executed_at:
  result:
  rollback: remove the negative from the shared list
```

---

<!-- Roles append below this line. Nothing is pending yet — entries will appear
     once the data-connected roles start producing reports. -->
