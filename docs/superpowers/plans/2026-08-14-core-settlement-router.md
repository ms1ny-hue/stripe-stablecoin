# Core settlement router implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the payout calculator with a working test-mode US to Mexico invoice router that selects one provider, records an explicit settlement state, and presents buyer, operator, and developer evidence.

**Architecture:** Pure domain modules own provider quoting, eligibility, route scoring, and settlement transitions. Next.js route handlers expose those modules, while focused React components render the command center, settlement form, receipt, policies, providers, and developer evidence. Provider data remains deterministic in this phase so every flow works before Stripe execution is added.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Zod, Vitest, existing integer-money and live-market modules

---

## File map

- Create `src/lib/marketplace/types.ts`: domain contracts for invoices, providers, quotes, policies, and settlements
- Create `src/lib/marketplace/providers.ts`: deterministic provider catalog and quote generation
- Create `src/lib/marketplace/routing.ts`: eligibility and route ranking
- Create `src/lib/marketplace/settlement.ts`: settlement state transitions and receipt construction
- Create `src/lib/marketplace/demo.ts`: seeded dashboard and settlement scenarios
- Create `src/lib/marketplace/*.test.ts`: focused domain tests
- Create `src/app/api/quotes/route.ts`: quote request endpoint
- Create `src/app/api/settlements/route.ts`: deterministic settlement endpoint
- Create `src/components/CommandCenter.tsx`: buyer overview
- Create `src/components/SettlementComposer.tsx`: invoice and route workflow
- Create `src/components/SettlementReceipt.tsx`: timeline and evidence
- Create `src/app/settlements/page.tsx`: command center page
- Create `src/app/settlements/new/page.tsx`: settlement workflow page
- Create `src/app/settlements/[id]/page.tsx`: receipt page
- Create `src/app/policies/page.tsx`: routing policy evidence
- Create `src/app/providers/page.tsx`: provider health evidence
- Create `src/app/developers/page.tsx`: API and architecture evidence
- Modify `src/components/SiteChrome.tsx`: ROUTE/USDC identity and navigation
- Modify `src/app/page.tsx`: invisible-router landing narrative
- Modify `src/app/layout.tsx`: metadata
- Modify `src/app/brief/page.tsx`: business model and limitations
- Modify `src/app/globals.css`: marketplace layout primitives
- Modify `README.md`: setup, routes, and test scenarios

### Task 1: Define the marketplace domain

**Files:**

- Create: `src/lib/marketplace/types.ts`
- Create: `src/lib/marketplace/providers.test.ts`
- Create: `src/lib/marketplace/providers.ts`

- [ ] **Step 1: Write the failing provider-catalog test**

```typescript
import { describe, expect, test } from "vitest";
import { PROVIDERS, quoteProviders } from "./providers";

describe("quoteProviders", () => {
  test("returns eligible MXN and USDC quotes", () => {
    const quotes = quoteProviders({
      invoiceId: "inv_demo_25000",
      amountUsdCents: 2_500_000n,
      deliveryCurrency: "MXN",
      fundingRail: "ach",
      market: { usdcUsd: 1, usdMxn: 18.8, networkFeeUsdMicros: 20_000n },
      now: new Date("2026-08-14T12:00:00Z"),
    });

    expect(PROVIDERS).toHaveLength(3);
    expect(quotes).toHaveLength(2);
    expect(
      quotes.every((quote) => quote.expiresAt === "2026-08-14T12:01:00.000Z"),
    ).toBe(true);
    expect(quotes.every((quote) => quote.deliveredAmountMinor > 0n)).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test and confirm the missing-module failure**

Run: `pnpm vitest run src/lib/marketplace/providers.test.ts`

Expected: FAIL because `./providers` does not exist.

- [ ] **Step 3: Define domain types**

```typescript
export type FundingRail = "ach" | "usdc";
export type DeliveryCurrency = "MXN" | "USDC";
export type ProviderStatus = "healthy" | "degraded" | "offline";

export interface MarketInput {
  readonly usdcUsd: number;
  readonly usdMxn: number;
  readonly networkFeeUsdMicros: bigint;
}

export interface QuoteRequest {
  readonly invoiceId: string;
  readonly amountUsdCents: bigint;
  readonly deliveryCurrency: DeliveryCurrency;
  readonly fundingRail: FundingRail;
  readonly market: MarketInput;
  readonly now: Date;
}

export interface Provider {
  readonly id: string;
  readonly name: string;
  readonly status: ProviderStatus;
  readonly supportedFundingRails: readonly FundingRail[];
  readonly supportedDeliveryCurrencies: readonly DeliveryCurrency[];
  readonly minUsdCents: bigint;
  readonly maxUsdCents: bigint;
  readonly feeBps: number;
  readonly fixedFeeUsdCents: bigint;
  readonly settlementSeconds: number;
  readonly reliabilityBps: number;
  readonly stripeAccountId?: string;
}

export interface ProviderQuote {
  readonly id: string;
  readonly invoiceId: string;
  readonly providerId: string;
  readonly providerName: string;
  readonly amountUsdCents: bigint;
  readonly platformFeeUsdCents: bigint;
  readonly providerFeeUsdCents: bigint;
  readonly totalCostBps: number;
  readonly deliveredAmountMinor: bigint;
  readonly deliveryCurrency: DeliveryCurrency;
  readonly settlementSeconds: number;
  readonly reliabilityBps: number;
  readonly expiresAt: string;
}
```

- [ ] **Step 4: Implement three deterministic providers and quote generation**

Create `PROVIDERS` with Atlas, Norte, and Quanta. Give each provider distinct fees, speed, and reliability. Calculate fees with integer cents, convert MXN to centavos, convert USDC to six-decimal base units, and set a 60-second expiration.

```typescript
import type { Provider, ProviderQuote, QuoteRequest } from "./types";

export const PROVIDERS: readonly Provider[] = [
  {
    id: "atlas",
    name: "Atlas Settlement",
    status: "healthy",
    supportedFundingRails: ["ach", "usdc"],
    supportedDeliveryCurrencies: ["MXN", "USDC"],
    minUsdCents: 50_000n,
    maxUsdCents: 10_000_000n,
    feeBps: 58,
    fixedFeeUsdCents: 150n,
    settlementSeconds: 42,
    reliabilityBps: 9985,
  },
  {
    id: "norte",
    name: "Norte Liquidity",
    status: "healthy",
    supportedFundingRails: ["usdc"],
    supportedDeliveryCurrencies: ["MXN", "USDC"],
    minUsdCents: 100_000n,
    maxUsdCents: 25_000_000n,
    feeBps: 66,
    fixedFeeUsdCents: 75n,
    settlementSeconds: 28,
    reliabilityBps: 9972,
  },
  {
    id: "quanta",
    name: "Quanta FX",
    status: "healthy",
    supportedFundingRails: ["ach"],
    supportedDeliveryCurrencies: ["MXN"],
    minUsdCents: 25_000n,
    maxUsdCents: 50_000_000n,
    feeBps: 51,
    fixedFeeUsdCents: 300n,
    settlementSeconds: 180,
    reliabilityBps: 9991,
  },
];

export function quoteProviders(
  request: QuoteRequest,
): readonly ProviderQuote[] {
  return PROVIDERS.filter((provider) => provider.status !== "offline")
    .filter((provider) =>
      provider.supportedFundingRails.includes(request.fundingRail),
    )
    .filter((provider) =>
      provider.supportedDeliveryCurrencies.includes(request.deliveryCurrency),
    )
    .filter(
      (provider) =>
        request.amountUsdCents >= provider.minUsdCents &&
        request.amountUsdCents <= provider.maxUsdCents,
    )
    .map((provider) => createQuote(provider, request));
}

function createQuote(provider: Provider, request: QuoteRequest): ProviderQuote {
  const variableFee =
    (request.amountUsdCents * BigInt(provider.feeBps)) / 10_000n;
  const providerFeeUsdCents = variableFee + provider.fixedFeeUsdCents;
  const platformFeeUsdCents = (request.amountUsdCents * 15n) / 10_000n;
  const netUsdCents =
    request.amountUsdCents - providerFeeUsdCents - platformFeeUsdCents;
  const deliveredAmountMinor =
    request.deliveryCurrency === "MXN"
      ? BigInt(Math.round(Number(netUsdCents) * request.market.usdMxn))
      : BigInt(
          Math.round(
            (Number(netUsdCents) / 100 / request.market.usdcUsd) * 1_000_000,
          ),
        );
  const totalCostBps = Number(
    ((providerFeeUsdCents + platformFeeUsdCents) * 10_000n) /
      request.amountUsdCents,
  );

  return {
    id: `quote_${request.invoiceId}_${provider.id}`,
    invoiceId: request.invoiceId,
    providerId: provider.id,
    providerName: provider.name,
    amountUsdCents: request.amountUsdCents,
    platformFeeUsdCents,
    providerFeeUsdCents,
    totalCostBps,
    deliveredAmountMinor,
    deliveryCurrency: request.deliveryCurrency,
    settlementSeconds: provider.settlementSeconds,
    reliabilityBps: provider.reliabilityBps,
    expiresAt: new Date(request.now.getTime() + 60_000).toISOString(),
  };
}
```

- [ ] **Step 5: Run the provider test**

Run: `pnpm vitest run src/lib/marketplace/providers.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit the domain foundation**

```bash
git add src/lib/marketplace/types.ts src/lib/marketplace/providers.ts src/lib/marketplace/providers.test.ts
git commit -m "feat: add settlement provider domain"
```

### Task 2: Select the best eligible route

**Files:**

- Create: `src/lib/marketplace/routing.test.ts`
- Create: `src/lib/marketplace/routing.ts`

- [ ] **Step 1: Write failing routing tests**

```typescript
import { describe, expect, test } from "vitest";
import { selectRoute } from "./routing";
import type { ProviderQuote, RoutingPolicy } from "./types";

function quote(
  id: string,
  totalCostBps: number,
  settlementSeconds: number,
  reliabilityBps: number,
  expiresAt = "2026-08-14T12:01:00Z",
): ProviderQuote {
  return {
    id,
    invoiceId: "inv_demo",
    providerId: id,
    providerName: id,
    amountUsdCents: 2_500_000n,
    platformFeeUsdCents: 3_750n,
    providerFeeUsdCents: 13_250n,
    totalCostBps,
    deliveredAmountMinor: 46_900_000n,
    deliveryCurrency: "MXN",
    settlementSeconds,
    reliabilityBps,
    expiresAt,
  };
}

const policy: RoutingPolicy = {
  maxTotalCostBps: 100,
  maxSettlementSeconds: 300,
  minReliabilityBps: 9950,
  allowedFundingRails: ["ach", "usdc"],
  allowedDeliveryCurrencies: ["MXN", "USDC"],
};

test("selects the lowest scored eligible route", () => {
  const quotes = [quote("fast", 72, 28, 9970), quote("best", 68, 42, 9985)];
  expect(
    selectRoute(quotes, policy, new Date("2026-08-14T12:00:30Z")).selected.id,
  ).toBe("best");
});

test("rejects expired and policy-ineligible quotes", () => {
  const quotes = [
    quote("expired", 40, 20, 9999, "2026-08-14T11:59:59Z"),
    quote("expensive", 120, 20, 9999),
  ];
  expect(() =>
    selectRoute(quotes, policy, new Date("2026-08-14T12:00:30Z")),
  ).toThrow("No eligible route");
});
```

- [ ] **Step 2: Run the tests and confirm failure**

Run: `pnpm vitest run src/lib/marketplace/routing.test.ts`

Expected: FAIL because `selectRoute` and `RoutingPolicy` do not exist.

- [ ] **Step 3: Add routing-policy and decision types**

```typescript
export interface RoutingPolicy {
  readonly maxTotalCostBps: number;
  readonly maxSettlementSeconds: number;
  readonly minReliabilityBps: number;
  readonly allowedFundingRails: readonly FundingRail[];
  readonly allowedDeliveryCurrencies: readonly DeliveryCurrency[];
}

export interface RouteDecision {
  readonly selected: ProviderQuote;
  readonly alternatives: readonly ProviderQuote[];
  readonly reason: string;
  readonly decidedAt: string;
}
```

- [ ] **Step 4: Implement deterministic eligibility and scoring**

```typescript
import type { ProviderQuote, RouteDecision, RoutingPolicy } from "./types";

export function selectRoute(
  quotes: readonly ProviderQuote[],
  policy: RoutingPolicy,
  now: Date,
): RouteDecision {
  const eligible = quotes
    .filter((quote) => Date.parse(quote.expiresAt) > now.getTime())
    .filter((quote) => quote.totalCostBps <= policy.maxTotalCostBps)
    .filter((quote) => quote.settlementSeconds <= policy.maxSettlementSeconds)
    .filter((quote) => quote.reliabilityBps >= policy.minReliabilityBps)
    .sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id));

  const [selected, ...alternatives] = eligible;
  if (!selected) throw new Error("No eligible route");
  return {
    selected,
    alternatives,
    reason: "Lowest policy-adjusted cost",
    decidedAt: now.toISOString(),
  };
}

function score(quote: ProviderQuote): number {
  const slaPenalty = Math.ceil(quote.settlementSeconds / 30);
  const reliabilityPenalty = Math.ceil((10_000 - quote.reliabilityBps) / 5);
  return quote.totalCostBps + slaPenalty + reliabilityPenalty;
}
```

- [ ] **Step 5: Run all marketplace tests**

Run: `pnpm vitest run src/lib/marketplace`

Expected: PASS.

- [ ] **Step 6: Commit routing**

```bash
git add src/lib/marketplace/types.ts src/lib/marketplace/routing.ts src/lib/marketplace/routing.test.ts
git commit -m "feat: add policy-based settlement routing"
```

### Task 3: Enforce settlement state and idempotency

**Files:**

- Create: `src/lib/marketplace/settlement.test.ts`
- Create: `src/lib/marketplace/settlement.ts`
- Create: `src/lib/marketplace/demo.ts`

- [ ] **Step 1: Write failing transition tests**

```typescript
import { describe, expect, test } from "vitest";
import { advanceSettlement, idempotencyKey } from "./settlement";

test("allows the defined happy path", () => {
  expect(advanceSettlement("draft", "quoting")).toBe("quoting");
  expect(advanceSettlement("route_locked", "funding_pending")).toBe(
    "funding_pending",
  );
  expect(advanceSettlement("delivered", "reconciled")).toBe("reconciled");
});

test("rejects a silent provider reroute after funding", () => {
  expect(() => advanceSettlement("funded", "route_locked")).toThrow(
    "Invalid settlement transition",
  );
});

test("builds deterministic mutation keys", () => {
  expect(idempotencyKey("set_demo", "fund", 1)).toBe("set_demo:fund:1");
});
```

- [ ] **Step 2: Run the tests and confirm failure**

Run: `pnpm vitest run src/lib/marketplace/settlement.test.ts`

Expected: FAIL because `settlement.ts` does not exist.

- [ ] **Step 3: Implement the state graph and demo records**

```typescript
export type SettlementState =
  | "draft"
  | "quoting"
  | "route_locked"
  | "funding_pending"
  | "funded"
  | "delivery_pending"
  | "delivered"
  | "reconciled"
  | "funding_failed"
  | "delivery_failed"
  | "refunded"
  | "cancelled";

const transitions: Record<SettlementState, readonly SettlementState[]> = {
  draft: ["quoting", "cancelled"],
  quoting: ["route_locked", "cancelled"],
  route_locked: ["funding_pending", "quoting", "cancelled"],
  funding_pending: ["funded", "funding_failed", "cancelled"],
  funded: ["delivery_pending", "refunded"],
  delivery_pending: ["delivered", "delivery_failed", "refunded"],
  delivered: ["reconciled"],
  reconciled: [],
  funding_failed: ["funding_pending", "cancelled"],
  delivery_failed: ["delivery_pending", "refunded"],
  refunded: [],
  cancelled: [],
};

export function advanceSettlement(
  current: SettlementState,
  next: SettlementState,
): SettlementState {
  if (!transitions[current].includes(next))
    throw new Error(`Invalid settlement transition: ${current} -> ${next}`);
  return next;
}

export function idempotencyKey(
  settlementId: string,
  operation: string,
  attempt: number,
): string {
  return `${settlementId}:${operation}:${attempt}`;
}
```

Create `demo.ts` with a $25,000 MXN settlement, a USDC settlement, dashboard summary metrics, and audit-timeline entries. Keep timestamps fixed so snapshots remain stable.

- [ ] **Step 4: Run domain tests**

Run: `pnpm vitest run src/lib/marketplace`

Expected: PASS.

- [ ] **Step 5: Commit settlement state**

```bash
git add src/lib/marketplace/settlement.ts src/lib/marketplace/settlement.test.ts src/lib/marketplace/demo.ts
git commit -m "feat: add settlement lifecycle"
```

### Task 4: Expose quote and settlement APIs

**Files:**

- Create: `src/app/api/quotes/route.test.ts`
- Create: `src/app/api/quotes/route.ts`
- Create: `src/app/api/settlements/route.test.ts`
- Create: `src/app/api/settlements/route.ts`

- [ ] **Step 1: Write failing route-handler tests**

```typescript
import { expect, test } from "vitest";
import { POST } from "./route";

test("returns one selected route and alternatives", async () => {
  const response = await POST(
    new Request("http://localhost/api/quotes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        amountUsd: "25000.00",
        deliveryCurrency: "MXN",
        fundingRail: "ach",
      }),
    }),
  );
  const body = await response.json();
  expect(response.status).toBe(200);
  expect(body.selected.providerName).toBeTruthy();
  expect(body.selected.totalCostBps).toBeLessThan(100);
});
```

Add a settlement test that posts the selected quote identifier and expects a deterministic `set_demo_*` receipt with state `reconciled` and six timeline entries.

- [ ] **Step 2: Run route tests and confirm missing handlers**

Run: `pnpm vitest run src/app/api/quotes/route.test.ts src/app/api/settlements/route.test.ts`

Expected: FAIL because the route files do not exist.

- [ ] **Step 3: Implement validated route handlers**

Use Zod to accept decimal-string amounts, `MXN | USDC` delivery, and `ach | usdc` funding. Convert dollars to cents with the existing integer-money parser. Read live feeds through `getMarketSnapshot()`, call `quoteProviders()`, call `selectRoute()`, and serialize bigint values as decimal strings.

The settlement handler must reconstruct the server-owned quote, reject expired or unknown quote identifiers, build the deterministic test receipt, and ignore client-supplied fees or delivered amounts.

- [ ] **Step 4: Run route and domain tests**

Run: `pnpm vitest run src/app/api src/lib/marketplace`

Expected: PASS.

- [ ] **Step 5: Commit APIs**

```bash
git add src/app/api/quotes src/app/api/settlements src/lib/marketplace
git commit -m "feat: add settlement routing APIs"
```

### Task 5: Build the buyer command center and settlement workflow

**Files:**

- Create: `src/components/CommandCenter.tsx`
- Create: `src/components/SettlementComposer.tsx`
- Create: `src/components/SettlementReceipt.tsx`
- Create: `src/app/settlements/page.tsx`
- Create: `src/app/settlements/new/page.tsx`
- Create: `src/app/settlements/[id]/page.tsx`
- Modify: `src/app/globals.css`

- [ ] **Step 1: Create the command-center component**

Render four summary cards, a recent-settlements table, and a live market-health panel from `demo.ts`. Link **New settlement** to `/settlements/new` and each row to `/settlements/[id]`. Use semantic headings, a table with captions, and visible focus states.

- [ ] **Step 2: Create the client settlement composer**

Implement a focused three-stage form:

1. Enter invoice reference, supplier, amount, funding rail, and delivery currency
2. POST to `/api/quotes` and show one guaranteed route with total cost, delivered amount, provider, and SLA
3. POST to `/api/settlements` and navigate to the receipt

The form must display quote expiration, loading states ending in `…`, API errors in `role="alert"`, and explicit labels for live data and simulated providers.

- [ ] **Step 3: Create the receipt component**

Render a terminal status, delivered amount, provider, total cost, Stripe-mode badge, six-step timeline, quote snapshot, and audit references. Do not display fake transaction hashes or claim live movement.

- [ ] **Step 4: Add the three pages**

Each page uses `SiteHeader`, `SiteFooter`, and focused metadata. `/settlements/[id]` reads the route parameter and returns the seeded receipt for known demo identifiers or `notFound()` otherwise.

- [ ] **Step 5: Run static checks**

Run: `pnpm typecheck && pnpm lint`

Expected: PASS.

- [ ] **Step 6: Commit buyer experience**

```bash
git add src/components/CommandCenter.tsx src/components/SettlementComposer.tsx src/components/SettlementReceipt.tsx src/app/settlements src/app/globals.css
git commit -m "feat: build settlement buyer experience"
```

### Task 6: Build operator and developer evidence

**Files:**

- Create: `src/app/policies/page.tsx`
- Create: `src/app/providers/page.tsx`
- Create: `src/app/developers/page.tsx`
- Modify: `src/components/SiteChrome.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/brief/page.tsx`
- Modify: `README.md`

- [ ] **Step 1: Add operator pages**

`/policies` displays the default cost, SLA, reliability, funding, and delivery constraints. `/providers` displays Atlas, Norte, and Quanta with health, cost, SLA, rails, and reliability. Label every provider as simulated.

- [ ] **Step 2: Add the developer page**

Document the quote and settlement endpoints, state graph, six deterministic scenarios, and Stripe phase boundary. Include copyable `curl` commands with language-tagged code blocks rendered through JSX `pre` and `code` elements.

- [ ] **Step 3: Reframe the landing page and brief**

Replace payout-copy with ROUTE/USDC positioning: one guaranteed outcome, invisible competitive routing, licensed-provider principal, US to Mexico launch corridor, and sub-1% target. Retain the live market ticker and existing motion.

- [ ] **Step 4: Update identity, metadata, navigation, and README**

Use ROUTE/USDC in the header. Add routes for Settlements, Policies, Providers, Developers, and Brief. Update the README architecture and commands without claiming preview access.

- [ ] **Step 5: Run all checks**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build`

Expected: all commands exit 0.

- [ ] **Step 6: Commit operator and developer evidence**

```bash
git add src/app src/components/SiteChrome.tsx README.md
git commit -m "feat: complete settlement marketplace experience"
```

### Task 7: Verify the core router story

**Files:**

- Modify only if verification finds an issue

- [ ] **Step 1: Run the complete automated gate**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build`

Expected: all commands exit 0 and all tests pass.

- [ ] **Step 2: Start the app and exercise the primary scenario**

Run: `pnpm dev`

Open `/settlements/new`, submit `$25,000`, `ACH`, and `MXN`, then verify:

- Total cost stays below 100 basis points
- One route appears as selected
- The receipt reaches `reconciled`
- The delivered amount and provider remain identical to the quote snapshot
- All simulated and test-mode labels remain visible

- [ ] **Step 3: Exercise failure and accessibility paths**

Verify keyboard navigation, reduced-motion behavior, mobile layout, validation errors, and API failures. Replay the deterministic quote-expiry and funding-failure fixtures from the developer page.

- [ ] **Step 4: Record verification**

Update `README.md` only if commands or routes changed during implementation. Commit any verified fixes with a narrow message.
