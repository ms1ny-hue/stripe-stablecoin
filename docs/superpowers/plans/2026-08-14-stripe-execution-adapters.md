# Stripe execution adapters implementation plan

**Goal:** Add test-mode Stripe execution boundaries for provider onboarding, buyer funding, marketplace revenue, subscriptions, tax, risk, webhooks, and preview-gated money movement without changing the deterministic settlement domain.

**Architecture:** Pure builders translate server-owned quote snapshots into Stripe requests. Route handlers enforce test mode, required configuration, connected-account context, and idempotency. Verified webhooks map asynchronous Stripe events to explicit settlement transitions. Preview products expose typed plans only and never call gated APIs without an explicit feature flag and account access.

## Tasks

1. Add pure execution-plan builders and tests for ACH, USDC, limits, application fees, and test-mode safety.
2. Add Checkout funding and Billing subscription routes using server-owned amounts, Connect direct-charge context, Financial Connections, Crypto, Radar, and Tax.
3. Add an Accounts v2 provider onboarding route and account-link response.
4. Add raw-body, signature-verified, replay-safe Stripe webhook handling with pure event mapping tests.
5. Add typed preview plans for Financial Accounts v2, Outbound Payments/Transfers v2, stablecoin payouts, and stablecoin-backed Issuing.
6. Document environment variables, product access boundaries, and local Stripe CLI webhook forwarding.
7. Run tests, typecheck, lint, production build, and browser regression.

## Guardrails

- Reject live secret keys.
- Never accept amounts, fees, provider IDs, or settlement states from the browser when a server-owned quote exists.
- Use Checkout Sessions for on-session funding and Billing Checkout for subscriptions.
- Use Accounts v2 for new connected providers.
- Use direct charges with application fees consistently where the provider is merchant/principal.
- Treat ACH as asynchronous and webhook-driven.
- Enforce Stripe stablecoin payment limits and account/region eligibility.
- Never claim preview access from the presence of request builders.
