---
meta:
  contentType: Conceptual
  status: approved
  audience:
    - prospective business buyers
    - product judges and investors
    - developers
---

# How ROUTE/USDC settles supplier invoices

ROUTE/USDC is a test-mode marketplace that routes United States business payments to Mexican suppliers. Buyers submit invoices and receive one guaranteed outcome. A policy engine evaluates competing licensed settlement providers, selects the best executable route, funds it through Stripe, and records delivery evidence.

## Plan

- **Goal**: demonstrate a $25,000 United States to Mexico supplier settlement in under 60 seconds with total cost below 1%
- **Primary audience**: treasury teams that pay cross-border supplier invoices
- **Secondary audiences**: product judges, investors, and developers evaluating the implementation
- **Content plan**: product boundary, architecture, Stripe service map, transaction lifecycle, data model, interfaces, failure handling, testing, and rollout
- **Open questions**: none for the test-mode minimum viable product (MVP)

## Define the product boundary

ROUTE/USDC is an invisible treasury router. Buyers provide an invoice, funding rail, delivery preference, and policy constraints. The product returns one selected route with a guaranteed delivered amount, total cost, provider, and service-level agreement (SLA).

The selected licensed payment or foreign exchange provider acts as the regulated settlement principal. ROUTE/USDC supplies discovery, quote normalization, routing, policy controls, billing, audit records, and operational visibility. The product does not claim custody, escrow, or money-transmitter status.

The MVP uses three simulated providers. Each provider has supported rails, limits, fees, settlement times, and reliability scores. Live foreign exchange, USD Coin (USDC) peg, and network-cost feeds affect every quote. Stripe creates real test-mode objects where the account supports the required product.

## Meet the success criteria

The primary scenario settles a $25,000 supplier invoice from the United States to Mexico. The route must satisfy these conditions:

- Deliver Mexican pesos (MXN) or USDC at the supplier's choice
- Quote total cost below 1%
- Reach a terminal receipt within 60 seconds in the deterministic demo
- Display the delivered amount before funding
- Identify the selected provider and routing rationale
- Link every real Stripe test object to the Dashboard
- Label every value as live, test-mode, simulated, or preview-gated

Operational controls form the secondary success layer. Treasury teams can inspect provider health, routing policies, quote alternatives, webhooks, and reconciliation records. Developer evidence forms the third layer through typed examples, architecture documentation, and deterministic test scenarios.

## Route settlements through isolated components

The system extends the existing Next.js App Router application. Each unit owns one responsibility:

- **Invoice intake**: validates invoice amount, supplier, currency, funding rail, due date, and buyer reference
- **Market feeds**: retrieves the USDC peg, USD/MXN reference rate, and network cost with timeouts and typed fallbacks
- **Provider adapters**: return normalized quotes from deterministic provider fixtures
- **Eligibility engine**: rejects providers that fail currency, rail, amount, availability, or policy constraints
- **Routing engine**: ranks eligible quotes by total cost, SLA, and reliability with deterministic tie-breaking
- **Quote service**: stores immutable quote snapshots with 60-second expiration
- **Stripe adapters**: isolate Connect, Checkout, Billing, Tax, and webhook operations
- **Settlement service**: enforces valid state transitions and idempotency
- **Audit service**: appends provider decisions, Stripe references, webhook receipts, and state transitions
- **Presentation layer**: separates buyer outcomes from operator and developer evidence

Postgres stores durable product state. Drizzle supplies typed schema access and migrations. Tests use an isolated database or repository fakes at unit boundaries.

## Use Stripe services for defined responsibilities

Every Stripe service must own a product responsibility. The MVP does not add products for decorative breadth.

### Onboard settlement providers with Connect

Use Connect Accounts v2 for new provider accounts. Provider configuration records responsibility settings, dashboard access, and requested capabilities. Do not use legacy Standard, Express, or Custom account types as the data model.

The selected provider acts as settlement principal. Create a direct charge on its connected account when test capabilities permit. Attach an application fee for ROUTE/USDC. Use one charge model throughout the integration.

When the Stripe account lacks the required Connect capability, retain the provider simulation and create a platform test object with explicit metadata. The interface must label this fallback and never claim a connected-account fund flow occurred.

### Fund settlements with Checkout

Use Stripe-hosted Checkout Sessions for buyer funding. Support two rails:

- **Bank funding**: Automated Clearing House (ACH) payment through Financial Connections
- **Stablecoin funding**: Stripe's Crypto payment method for supported test accounts

Use Payment Method Configurations or dynamic payment methods where available. Do not collect raw bank or wallet credentials. Store Stripe identifiers, not sensitive payment data.

Route creation chooses the provider before funding. A failure after funding must not silently switch the regulated principal.

### Monetize with Billing and application fees

Use Stripe Billing for the buyer subscription and metered routing usage. Use Prices instead of deprecated Plans. Create subscriptions through Checkout and expose the Customer Portal for payment-method updates and cancellation.

Apply Stripe Tax to ROUTE/USDC subscription and platform-service charges where required. Do not apply tax to the supplier invoice principal without a documented tax obligation.

Application fees monetize each executed settlement. Store gross amount, provider amount, platform fee, Stripe fee references, and delivered amount as separate ledger fields.

### Control risk and operations

Radar evaluates eligible buyer funding payments. Webhooks drive asynchronous payment and subscription state. Verify every webhook signature, store each event identifier, and process each event once.

The operator view links Stripe payment, Checkout, connected-account, invoice, subscription, and refund objects. Reports expose volume, effective cost, delivery time, provider reliability, and platform revenue.

### Isolate preview-gated stablecoin products

Stablecoin Financial Accounts, Outbound Payments v2, Outbound Transfers v2, and stablecoin-backed Issuing remain behind capability flags. Each adapter implements the same interface as its simulator.

The MVP models these paths:

- Hold provider settlement capacity in a USDC balance
- Convert between fiat and USDC balances
- Deliver MXN to a verified bank account
- Deliver USDC to a verified wallet
- Issue an optional provider operating card backed by USDC

Preview adapters use the version header required by their Stripe documentation. Standard APIs use the current stable version. The interface labels each preview path and displays whether the response came from Stripe or the simulator.

## Execute an explicit transaction lifecycle

Each settlement follows an ordered state machine:

1. `draft`: capture invoice and supplier details
2. `quoting`: request normalized provider quotes
3. `route_locked`: store the selected immutable quote and expiration
4. `funding_pending`: create the Checkout Session or funding object
5. `funded`: confirm the payment through a verified webhook
6. `delivery_pending`: send the provider instruction
7. `delivered`: record the supplier delivery reference
8. `reconciled`: match funding, application fee, provider amount, and delivery evidence

Terminal failure states include `funding_failed`, `delivery_failed`, `refunded`, and `cancelled`. The state service rejects transitions outside the defined graph.

Every mutation uses a deterministic idempotency key. The key combines the settlement identifier, operation, and attempt number. Replayed requests return the existing result.

## Preserve financial invariants

Money uses integer minor or base units. The application never performs business math with floating-point values.

The following invariants apply:

- Client input cannot choose provider fees, platform fees, exchange rates, or delivered amounts
- Quote snapshots never change after creation
- Expired quotes require a new snapshot before funding
- Funding confirmation requires a verified Stripe webhook
- A provider change after funding requires an explicit policy decision and audit event
- Duplicate webhooks cannot change balances or settlement state twice
- Refunds reference the original payment and preserve the settlement history
- Live Stripe secret keys remain blocked throughout the MVP

## Store the minimum durable data

The relational model contains these core records:

- **BuyerOrganization**: name, Stripe customer, subscription status, default policy
- **Supplier**: legal name, country, delivery currency, masked payout-method reference
- **Provider**: display name, connected-account reference, capabilities, status, reliability score
- **RoutingPolicy**: maximum cost, maximum delivery time, allowed rails, minimum provider score
- **Invoice**: buyer reference, supplier, amount, currency, due date, document metadata
- **ProviderQuote**: provider, fees, rate, delivered amount, SLA, expiration, input snapshot
- **Settlement**: selected quote, current state, funding rail, delivery rail, timestamps
- **FundingAttempt**: Stripe object references, attempt number, status, failure code
- **DeliveryInstruction**: provider instruction, payout reference, status, delivered amount
- **WebhookReceipt**: Stripe event identifier, type, payload hash, processing status
- **AuditEvent**: actor, action, prior state, next state, structured reason, timestamp

Sensitive payment credentials remain in Stripe. The database stores only masked display values and provider identifiers.

## Design the product experience in three layers

The buyer layer answers one question: what outcome did the settlement produce? The command center displays volume, median cost, delivery time, success rate, recent settlements, and market health. The new-settlement flow captures an invoice, presents one selected route, funds it, and displays a live receipt.

The operator layer explains each decision. It displays routing policies, provider health, normalized alternatives, webhook receipts, exceptions, and reconciliation status.

The developer layer proves the implementation. It contains typed API examples, event schemas, Stripe object links, architecture notes, and copyable test commands.

The route map is:

- `/`: product narrative and live market evidence
- `/settlements`: buyer command center
- `/settlements/new`: invoice and funding workflow
- `/settlements/[id]`: live state timeline and receipt
- `/policies`: treasury routing controls
- `/providers`: provider health and market depth
- `/developers`: API, event, and Stripe integration evidence
- `/brief`: business case, economics, and product limitations

Preserve the existing dark visual system, market ticker, integer-money library, and motion primitives. Replace the current payout calculator as the primary interaction, but retain its quote engine concepts and live feeds.

## Recover from failures without hiding decisions

Failure behavior depends on timing:

- **Quote expires before funding**: request new quotes and charge nothing
- **Funding fails**: preserve the invoice and offer another eligible funding rail
- **Provider degrades before funding**: select a new route and show the changed outcome
- **Provider degrades after funding**: require a policy-approved equivalent route or refund the original payment
- **Delivery times out**: keep the settlement pending, surface the SLA breach, and prevent duplicate payout instructions
- **Webhook arrives twice**: return the stored processing result
- **Market feed fails**: use a timestamped fallback, add a risk penalty, and label the degraded quote
- **Stripe preview capability is absent**: execute the simulator adapter and label the result as simulated

Error responses expose stable application codes. Logs and audit records contain Stripe request identifiers but never secret keys or full webhook payloads with sensitive fields.

## Verify the buyer outcome and failure paths

Testing follows red, green, refactor development. Each production behavior starts with a failing test.

The release gate includes:

- Unit tests for integer money, quote normalization, eligibility, policy scoring, expiration, and tie-breaking
- Integration tests for repositories, Stripe adapters, webhook verification, idempotency, and error translation
- End-to-end tests for the buyer workflow and settlement receipt
- Accessibility checks for keyboard navigation, focus states, semantic labels, and reduced motion
- Repository checks through `pnpm test`, `pnpm typecheck`, `pnpm lint`, and `pnpm build`

Six deterministic scenarios define product completeness:

1. ACH funding to MXN delivery selects the best eligible route and records an application fee
2. USDC funding to USDC delivery avoids an exchange-rate spread
3. Quote expiration triggers a new quote before any Stripe mutation
4. Funding failure preserves the invoice and offers another rail
5. Provider degradation never causes an unapproved principal switch
6. Webhook replay changes no state twice

## Roll out in bounded phases

Phase 1 builds the durable router: Postgres schema, provider fixtures, policy engine, quote snapshots, settlement state, and buyer command center.

Phase 2 adds generally available Stripe execution: Connect, Checkout, Financial Connections, Crypto payments where enabled, Billing, Tax, Radar, webhooks, and reports.

Phase 3 adds preview adapters behind capability flags: Stablecoin Financial Accounts, fiat and USDC conversion, outbound bank and wallet delivery, and optional stablecoin-backed Issuing.

The MVP never implies that a simulated or unavailable preview path moved money. Every receipt identifies which parts used live data, Stripe test mode, provider simulation, or preview adapters.
