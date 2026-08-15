# ROUTE/USDC

An invisible treasury router for US businesses paying Mexican suppliers. A buyer states the invoice outcome; the policy engine chooses one eligible simulated provider across ACH or USDC funding and MXN or USDC delivery.

The primary test scenario routes a $25,000 invoice in under 60 seconds at less than 1% total cost. No live money moves.

## Product routes

- `/settlements` — buyer command center
- `/settlements/new` — quote and test settlement flow
- `/settlements/[id]` — immutable receipt and audit timeline
- `/policies` — routing controls and safety invariants
- `/providers` — simulated provider network
- `/stripe` — authenticated sandbox objects, account readiness, and Stripe service map
- `/developers` — tabbed API reference, architecture graph, and verification matrix
- `/brief` — market wedge, commercial model, and rollout

## Architecture

| Path                                  | Purpose                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------ |
| `src/lib/marketplace/providers.ts`    | Provider capabilities and integer-money quote generation                       |
| `src/lib/marketplace/routing.ts`      | Eligibility filtering and deterministic route scoring                          |
| `src/lib/marketplace/settlement.ts`   | Explicit state graph, idempotency, and receipt construction                    |
| `src/lib/marketplace/demo.ts`         | Stable US→Mexico scenarios and dashboard evidence                              |
| `src/components/ui`                   | Shadcn-owned Radix primitives customized for the NEXUS interface               |
| `src/app/api/quotes`                  | Validated, live-market-informed route selection                                |
| `src/app/api/settlements`             | Server-owned quote execution with tamper resistance                            |
| `src/lib/stripe-execution/plan.ts`    | Checkout, Connect fee, Crypto, Billing, Tax, and Radar request builders        |
| `src/lib/stripe-execution/events.ts`  | Verified webhook-to-state mapping                                              |
| `src/lib/stripe-execution/preview.ts` | Explicitly gated Financial Accounts, money movement, payout, and Issuing plans |
| `src/app/api/stripe/providers`        | Accounts v2 connected-provider onboarding                                      |
| `src/app/api/stripe/funding-session`  | Direct-charge ACH or eligible USDC Checkout                                    |
| `src/app/api/stripe/subscription`     | Billing Checkout with automatic Tax                                            |
| `src/app/api/stripe/sandbox`          | Safe read-only snapshot of authenticated test-mode objects                     |
| `src/app/api/webhooks/stripe`         | Raw-body signature verification and replay protection                          |
| `src/lib/feeds.ts`                    | Public FX, USDC, and Base gas feeds with typed fallbacks                       |
| `src/lib/observability.ts`            | Correlated structured request logs without payload or secret logging           |
| `scripts/pressure-test.mjs`           | Concurrent quote and idempotent-settlement pressure harness                    |

Quote snapshots are held in process for this test-mode prototype. Production requires durable storage before horizontal scaling.

## Stripe boundary

Implemented adapters use Connect Accounts v2, Checkout, Financial Connections, Crypto, direct charges and application fees, Radar, Billing, Tax, and verified webhooks. The authenticated sandbox contains product `prod_V4g4wUE2zGKhIa`, monthly price `price_1U4WhzCqiWTNZEWabzzrtzIk`, a test buyer, an ACH PaymentIntent, and an open subscription Checkout Session. The `/stripe` control plane reads these objects directly without exposing credentials.

Stablecoin Financial Accounts v2, Outbound Payments/Transfers v2, stablecoin Connect payouts, and stablecoin-backed Issuing remain preview-gated and are not claimed as active. Stripe stablecoin payments currently cap a transaction at $10,000; the primary $25,000 path therefore uses ACH. Stablecoin Connect payouts are also currently unsuitable for the company supplier use case because the private preview supports individuals and sole proprietors, not companies.

Accounts v2 creation was tested against the authenticated sandbox and correctly returned `non_connect_platform_accounts_v2_access_blocked`: Connect is not yet enabled on that account. Enable Connect before configuring provider account IDs; do not fall back to legacy account-type APIs.

The selected licensed provider is settlement principal. ROUTE/USDC is an orchestration layer, not a custodian or money transmitter.

## Run

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Use only Stripe test-mode credentials.

Forward signed sandbox webhooks during local development:

```bash
stripe listen --forward-connect-to localhost:3000/api/webhooks/stripe
```

Copy the emitted `whsec_...` value into `STRIPE_WEBHOOK_SECRET`. Quote storage and webhook replay storage are process-local in this prototype; replace both with durable storage before scaling beyond one instance.

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

With the development server running, reproduce the concurrency gate:

```bash
pnpm pressure -- --requests=500 --concurrency=50
```

The harness fails on any non-success response, route above 100 bps, route above the 60-second SLA, or divergent concurrent receipt.

## Deterministic scenarios

1. ACH → MXN success
2. USDC → USDC success
3. Quote expiry
4. Funding failure
5. Provider degradation
6. Webhook replay

Independent concept by Michael Stanat. Simulated providers, licenses, pricing, and execution. Public feeds may be live or use labeled fallbacks. Not financial advice or a regulated service.
