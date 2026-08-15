import { quoteProviders } from "./providers";
import { selectRoute } from "./routing";
import { buildDemoSettlement, type DemoSettlement } from "./settlement";
import type {
  DeliveryCurrency,
  FundingRail,
  MarketInput,
  ProviderQuote,
  RoutingPolicy,
} from "./types";

export const DEMO_NOW = new Date("2026-08-14T12:00:00Z");

export const DEMO_MARKET: MarketInput = Object.freeze({
  usdcUsd: 1,
  usdMxn: 18.8,
  networkFeeUsdMicros: 20_000n,
  live: false,
  fetchedAt: DEMO_NOW.toISOString(),
});

export const DEFAULT_ROUTING_POLICY: RoutingPolicy = Object.freeze({
  maxTotalCostBps: 100,
  maxSettlementSeconds: 60,
  minReliabilityBps: 9_950,
  allowedFundingRails: ["ach", "usdc"] as const,
  allowedDeliveryCurrencies: ["MXN", "USDC"] as const,
});

export interface DemoSettlementRecord extends DemoSettlement {
  readonly amountUsdCents: bigint;
  readonly deliveredAmountMinor: bigint;
  readonly deliveryCurrency: DeliveryCurrency;
  readonly fundingRail: FundingRail;
  readonly providerId: string;
  readonly providerName: string;
  readonly totalCostUsdCents: bigint;
  readonly totalCostBps: number;
  readonly settlementSeconds: number;
  readonly quoteExpiresAt: string;
  readonly auditReferences: readonly string[];
}

function demoRecord(input: {
  readonly invoiceId: string;
  readonly invoiceReference: string;
  readonly supplierName: string;
  readonly amountUsdCents: bigint;
  readonly fundingRail: FundingRail;
  readonly deliveryCurrency: DeliveryCurrency;
}): DemoSettlementRecord {
  const quotes = quoteProviders({
    invoiceId: input.invoiceId,
    amountUsdCents: input.amountUsdCents,
    deliveryCurrency: input.deliveryCurrency,
    fundingRail: input.fundingRail,
    market: DEMO_MARKET,
    now: DEMO_NOW,
  });
  const route = selectRoute(quotes, DEFAULT_ROUTING_POLICY, DEMO_NOW);
  const settlement = buildDemoSettlement({
    quoteId: route.selected.id,
    invoiceReference: input.invoiceReference,
    supplierName: input.supplierName,
    createdAt: DEMO_NOW,
  });

  return Object.freeze({
    ...settlement,
    amountUsdCents: route.selected.amountUsdCents,
    deliveredAmountMinor: route.selected.deliveredAmountMinor,
    deliveryCurrency: route.selected.deliveryCurrency,
    fundingRail: route.selected.fundingRail,
    providerId: route.selected.providerId,
    providerName: route.selected.providerName,
    totalCostUsdCents: route.selected.totalCostUsdCents,
    totalCostBps: route.selected.totalCostBps,
    settlementSeconds: route.selected.settlementSeconds,
    quoteExpiresAt: route.selected.expiresAt,
    auditReferences: Object.freeze([
      route.selected.id,
      `${settlement.id}:fund:1`,
      `${settlement.id}:deliver:1`,
    ]),
  });
}

export const DEMO_SETTLEMENTS: readonly DemoSettlementRecord[] = Object.freeze([
  demoRecord({
    invoiceId: "inv_demo_25000",
    invoiceReference: "INV-2048",
    supplierName: "Luma Components SA de CV",
    amountUsdCents: 2_500_000n,
    fundingRail: "ach",
    deliveryCurrency: "MXN",
  }),
  demoRecord({
    invoiceId: "inv_demo_usdc",
    invoiceReference: "INV-2049",
    supplierName: "Nexo Logistics SA de CV",
    amountUsdCents: 1_000_000n,
    fundingRail: "usdc",
    deliveryCurrency: "USDC",
  }),
]);

export const DEMO_SETTLEMENT_BY_ID = new Map(
  DEMO_SETTLEMENTS.map((settlement) => [settlement.id, settlement]),
);

export const DASHBOARD_SUMMARY = Object.freeze({
  routedVolumeUsdCents: DEMO_SETTLEMENTS.reduce(
    (total, settlement) => total + settlement.amountUsdCents,
    0n,
  ),
  settlements: DEMO_SETTLEMENTS.length,
  averageCostBps: Math.round(
    DEMO_SETTLEMENTS.reduce(
      (total, settlement) => total + settlement.totalCostBps,
      0,
    ) / DEMO_SETTLEMENTS.length,
  ),
  medianSettlementSeconds: 42,
  providerHealth: "3 simulated providers available",
});

export function findDemoQuote(quoteId: string): ProviderQuote | undefined {
  return DEMO_SETTLEMENTS.map((settlement) =>
    quoteProviders({
      invoiceId: quoteId
        .replace(/^quote_/, "")
        .replace(/_(atlas|norte|quanta)$/, ""),
      amountUsdCents: settlement.amountUsdCents,
      deliveryCurrency: settlement.deliveryCurrency,
      fundingRail: settlement.fundingRail,
      market: DEMO_MARKET,
      now: DEMO_NOW,
    }),
  )
    .flat()
    .find((quote) => quote.id === quoteId);
}
