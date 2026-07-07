#!/usr/bin/env bash
# Post-deploy smoke test for authentication + account scoping.
#
# Usage:  BASE_URL=https://your-api ADMIN_TOKEN=... ./scripts/smoke-auth.sh
#         (BASE_URL defaults to http://localhost:3000)
#
# It signs up two throwaway accounts and asserts that each sees only its own
# data, that cross-account access is blocked, that the operator sees all, and
# that a customer cannot run the cron tick. Exits non-zero on any failure.
set -euo pipefail

BASE="${BASE_URL:-http://localhost:3000}"
ADMIN="${ADMIN_TOKEN:-}"
STAMP="$(date +%s 2>/dev/null || echo x)"
fail() { echo "FAIL: $*" >&2; exit 1; }
jqget() { node -pe 'JSON.parse(require("fs").readFileSync(0)).'"$1" 2>/dev/null; }

echo "→ target: $BASE"

TA=$(curl -fsS -X POST -H "Content-Type: application/json" \
  -d "{\"email\":\"a_${STAMP}@smoke.test\",\"password\":\"password123\"}" \
  "$BASE/auth/signup" | jqget token) || fail "signup A (is JWT_SECRET set? DB migrated?)"
TB=$(curl -fsS -X POST -H "Content-Type: application/json" \
  -d "{\"email\":\"b_${STAMP}@smoke.test\",\"password\":\"password123\"}" \
  "$BASE/auth/signup" | jqget token) || fail "signup B"
[ -n "$TA" ] && [ -n "$TB" ] || fail "no tokens returned"
echo "✓ two accounts created"

CB=$(curl -fsS -X POST -H "Authorization: Bearer $TB" -H "Content-Type: application/json" \
  -d '{"name":"B client","website":"http://b.test","context":{}}' \
  "$BASE/api/clients" | jqget id) || fail "create client B"

# A must NOT be able to read or edit B's client.
code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $TA" "$BASE/api/clients/$CB/reports")
[ "$code" = "404" ] || fail "cross-account read returned $code (expected 404)"
code=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH -H "Authorization: Bearer $TA" \
  -H "Content-Type: application/json" -d '{"name":"hacked"}' "$BASE/api/clients/$CB")
[ "$code" = "404" ] || fail "cross-account edit returned $code (expected 404)"
echo "✓ cross-account access blocked"

# A must NOT reach the operator-only cron tick.
code=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Authorization: Bearer $TA" "$BASE/api/cron/tick")
[ "$code" = "403" ] || fail "customer cron tick returned $code (expected 403)"
echo "✓ operator-only routes protected"

# Wrong password must fail.
code=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Content-Type: application/json" \
  -d "{\"email\":\"a_${STAMP}@smoke.test\",\"password\":\"wrong\"}" "$BASE/auth/login")
[ "$code" = "401" ] || fail "bad-password login returned $code (expected 401)"
echo "✓ bad credentials rejected"

if [ -n "$ADMIN" ]; then
  n=$(curl -fsS -H "Authorization: Bearer $ADMIN" "$BASE/api/clients" | node -pe 'JSON.parse(require("fs").readFileSync(0)).length')
  [ "$n" -ge 1 ] || fail "operator client list looked empty"
  echo "✓ operator sees all accounts ($n clients)"
fi

echo "ALL CHECKS PASSED"
