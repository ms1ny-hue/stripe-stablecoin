import type { Provider, ProviderQuote, QuoteRequest } from "./types";

const PLATFORM_FEE_BPS = 15;

export const PROVIDERS: readonly Provider[] = [
  {
    id: "atlas",
    name: "Atlas Settlement",
    status: "healthy",
    licenseLabel: "US MSB · Mexico partner network",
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
    licenseLabel: "Mexico IFPE · USDC specialist",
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
    licenseLabel: "US MSB · MXN settlement desk",
    supportedFundingRails: ["ach"],
    supportedDeliveryCurrencies: ["MXN"],
    minUsdCents: 25_000n,
    maxUsdCents: 50_000_000n,
    feeBps: 51,
    fixedFeeUsdCents: 300n,
    settlementSeconds: 180,
    reliabilityBps: 9991,
  },
] as const;

export function quoteProviders(
  request: QuoteRequest,
  providers: readonly Provider[] = PROVIDERS,
): readonly ProviderQuote[] {
  return providers
    .filter((provider) => provider.status !== "offline")
    .filter((provider) =>
      provider.supportedFundingRails.includes(request.fundingRail),
    )
    .filter((provider) =>
      provider.supportedDeliveryCurrencies.includes(
        request.deliveryCurrency,
      ),
    )
    .filter(
      (provider) =>
        request.amountUsdCents >= provider.minUsdCents &&
        request.amountUsdCents <= provider.maxUsdCents,
    )
    .map((provider) => createQuote(provider, request));
}

function createQuote(
  provider: Provider,
  request: QuoteRequest,
): ProviderQuote {
  const variableFee =
    (request.amountUsdCents * BigInt(provider.feeBps)) / 10_000n;
  const providerFeeUsdCents = variableFee + provider.fixedFeeUsdCents;
  const platformFeeUsdCents =
    (request.amountUsdCents * BigInt(PLATFORM_FEE_BPS)) / 10_000n;
  const networkFeeUsdCents =
    (request.market.networkFeeUsdMicros + 9_999n) / 10_000n;
  const totalCostUsdCents =
    providerFeeUsdCents + platformFeeUsdCents + networkFeeUsdCents;
  const netUsdCents = request.amountUsdCents - totalCostUsdCents;

  if (netUsdCents <= 0n) {
    throw new RangeError("Settlement fees exceed the invoice amount");
  }

  const deliveredAmountMinor =
    request.deliveryCurrency === "MXN"
      ? BigInt(Math.round(Number(netUsdCents) * request.market.usdMxn))
      : BigInt(
          Math.round(
            (Number(netUsdCents) * 10_000) / request.market.usdcUsd,
          ),
        );
  const totalCostBps = Number(
    (totalCostUsdCents * 10_000n) / request.amountUsdCents,
  );

  return {
    id: `quote_${request.invoiceId}_${provider.id}`,
    invoiceId: request.invoiceId,
    providerId: provider.id,
    providerName: provider.name,
    fundingRail: request.fundingRail,
    amountUsdCents: request.amountUsdCents,
    platformFeeUsdCents,
    providerFeeUsdCents,
    networkFeeUsdCents,
    totalCostUsdCents,
    totalCostBps,
    deliveredAmountMinor,
    deliveryCurrency: request.deliveryCurrency,
    settlementSeconds: provider.settlementSeconds,
    reliabilityBps: provider.reliabilityBps,
    expiresAt: new Date(request.now.getTime() + 60_000).toISOString(),
  };
}
