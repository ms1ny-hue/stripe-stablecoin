export type FundingRail = "ach" | "usdc";
export type DeliveryCurrency = "MXN" | "USDC";
export type ProviderStatus = "healthy" | "degraded" | "offline";

export interface MarketInput {
  readonly usdcUsd: number;
  readonly usdMxn: number;
  readonly networkFeeUsdMicros: bigint;
  readonly live?: boolean;
  readonly fetchedAt?: string;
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
  readonly licenseLabel: string;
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
  readonly fundingRail: FundingRail;
  readonly amountUsdCents: bigint;
  readonly platformFeeUsdCents: bigint;
  readonly providerFeeUsdCents: bigint;
  readonly networkFeeUsdCents: bigint;
  readonly totalCostUsdCents: bigint;
  readonly totalCostBps: number;
  readonly deliveredAmountMinor: bigint;
  readonly deliveryCurrency: DeliveryCurrency;
  readonly settlementSeconds: number;
  readonly reliabilityBps: number;
  readonly expiresAt: string;
}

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
