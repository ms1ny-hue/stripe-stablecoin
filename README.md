# ROUTE/USDC

An invisible treasury router for US businesses paying Mexican suppliers. A buyer states the invoice outcome; the policy engine chooses one eligible simulated provider across ACH or USDC funding and MXN or USDC delivery.

The primary test scenario routes a $25,000 invoice in under 60 seconds at less than 1% total cost. No live money moves.

## Product routes

- `/settlements` — buyer command center
- `/settlements/new` — quote and test settlement flow
- `/settlements/[id]` — immutable receipt and audit timeline
- `/policies` — routing controls and safety invariants
- `/providers` — simulated provider network
- `/developers` — APIs, state graph, test scenarios, and Stripe service map
- `/brief` — market wedge, commercial model, and rollout

## Architecture

| Path | Purpose |
| --- | --- |
| `src/lib/marketplace/providers.ts` | Provider capabilities and integer-money quote generation |
| `src/lib/marketplace/routing.ts` | Eligibility filtering and deterministic route scoring |
| `src/lib/marketplace/settlement.ts` | Explicit state graph, idempotency, and receipt construction |
| `src/lib/marketplace/demo.ts` | Stable US→Mexico scenarios and dashboard evidence |
| `src/app/api/quotes` | Validated, live-market-informed route selection |
| `src/app/api/settlements` | Server-owned quote execution with tamper resistance |
| `src/lib/feeds.ts` | Public FX, USDC, and Base gas feeds with typed fallbacks |

Quote snapshots are held in process for this test-mode prototype. Production requires durable storage before horizontal scaling.

## Stripe boundary

The execution plan uses Connect Accounts v2, Checkout, Financial Connections, Crypto, direct charges and application fees, Radar, Billing, Tax, webhooks, and reports. Stablecoin Financial Accounts v2, Outbound Payments/Transfers v2, and stablecoin-backed Issuing remain preview-gated and are not claimed as active.

The selected licensed provider is settlement principal. ROUTE/USDC is an orchestration layer, not a custodian or money transmitter.

## Run

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Use only Stripe test-mode credentials.

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Deterministic scenarios

1. ACH → MXN success
2. USDC → USDC success
3. Quote expiry
4. Funding failure
5. Provider degradation
6. Webhook replay

Independent concept by Michael Stanat. Simulated providers, licenses, pricing, and execution. Public feeds may be live or use labeled fallbacks. Not financial advice or a regulated service.
