# ETHSKILLS PASS / FAIL — Second Pass

**Repo:** `BAiSEDagent/baised-dev`  
**Commit baseline:** `9efc75d0083b445e1c59887bc3197e61b7620fb5`  
**Patch branch:** `audit/hardening-pass`

This checklist applies the relevant ethskills review surfaces to the repo as it exists after the hardening patch.

## Route-by-route

### `src/app/api/analytics/route.ts`
- **Payment proof required** — PASS
- **Payment proof verified server-side** — PASS
- **Free unlock via arbitrary header** — FAIL before patch / PASS after patch
- **Rate limited** — PASS
- **Failure path returns challenge details** — PASS
- **Replay-safe one-time accounting** — FAIL / not implemented in this pass

### `src/app/api/intel/route.ts`
- **Public write endpoint authenticated** — PASS
- **Payload validation enforced** — PASS
- **Unknown fields rejected** — PASS
- **Size limit enforced** — PASS
- **Rate limited** — PASS
- **Trusted header preferred for IP extraction** — PASS

### `src/app/api/agents/route.ts`
- **GET limited to approved records** — PASS
- **POST validated** — PASS
- **POST rate limited** — PASS
- **Submission moderation state defaults to pending** — PASS
- **Request identity extraction uses trusted header first** — PASS (indirectly improved via shared helper only on routes using it; this route still has inline logic and should be normalized later)

### `src/app/api/faucet/route.ts`
- **Rate limited** — PASS
- **Cooldown enforced** — PASS
- **Cooldown memory bounded** — PASS after patch
- **Address validated** — PASS
- **Secrets read from env** — PASS

### `src/app/api/search/route.ts`
- **Rate limited** — PASS
- **Query sanitized** — PASS
- **Limit parsing hardened** — PASS after patch
- **Returns controlled failures for bad input** — PASS

## File-level

### `src/lib/dune.ts`
- **No hardcoded secret in repo** — PASS after patch
- **Fails closed when env missing** — PASS
- **Public leak risk remains until key rotated** — FAIL operationally until rotation happens

### `src/lib/x402.ts`
- **Onchain payment verification exists** — PASS
- **Header parsing restricted to accepted tx-hash proof format** — PASS
- **Challenge headers emitted** — PASS

### `src/lib/rate-limit.ts`
- **Trusted request identity extraction** — PASS after patch
- **Limiter has cleanup** — PASS
- **Helper coverage for input clamping / cooldown** — PASS after patch

### `next.config.mjs`
- **Baseline security headers** — PASS
- **CSP present** — PASS after patch
- **Legacy X-XSS-Protection removed** — PASS after patch

### `src/app/layout.tsx`
- **Absolute metadata base** — PASS
- **Production domain used in metadata** — PASS

### `src/app/page.tsx`
- **Semantic theme tokens instead of hardcoded dark roots** — FAIL
- **Unsafe cast removed** — FAIL
- **Error observability for feed path** — FAIL

### `src/app/analytics/page.tsx`
- **Semantic theme tokens instead of hardcoded dark roots** — FAIL
- **Developer-facing content quality** — PASS
- **Absolute metadata / strong page identity** — PASS

### `src/app/miniapp/providers.tsx`
- **Wallet/provider config present** — PASS
- **Lean dependency surface / clean build output** — FAIL (build warnings still present)
- **Production RPC explicitness** — FAIL / weak due to default transports

## Ethskills summary

### Security
- PASS on the critical patch targets.
- FAIL remains on replay/accounting depth for paid analytics.

### Frontend UX
- PASS on metadata quality and general structure.
- FAIL on semantic theming discipline.
- FAIL on wallet/dependency cleanliness.

### QA
- PASS on basic test/lint gates.
- FAIL on breadth of route-level tests.
- FAIL on clean build story due to wallet stack warnings and long static generation behavior.

## Bottom line

This branch fixes the issues that would most obviously make the repo look careless in front of developers:
- fake payment enforcement
- committed secret
- weak request identity extraction
- missing CSP

It does **not** yet make the repo perfect. The next tier is polish, testing depth, and frontend discipline.
