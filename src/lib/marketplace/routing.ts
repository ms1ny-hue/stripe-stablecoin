import type { ProviderQuote, RouteDecision, RoutingPolicy } from "./types";

export function selectRoute(
  quotes: readonly ProviderQuote[],
  policy: RoutingPolicy,
  now: Date,
): RouteDecision {
  const eligible = quotes
    .filter((quote) => Date.parse(quote.expiresAt) > now.getTime())
    .filter((quote) => quote.totalCostBps <= policy.maxTotalCostBps)
    .filter(
      (quote) => quote.settlementSeconds <= policy.maxSettlementSeconds,
    )
    .filter((quote) => quote.reliabilityBps >= policy.minReliabilityBps)
    .filter((quote) =>
      policy.allowedFundingRails.includes(quote.fundingRail),
    )
    .filter((quote) =>
      policy.allowedDeliveryCurrencies.includes(quote.deliveryCurrency),
    )
    .sort(
      (left, right) =>
        score(left) - score(right) || left.id.localeCompare(right.id),
    );

  const [selected, ...alternatives] = eligible;
  if (!selected) throw new Error("No eligible route");

  return {
    selected,
    alternatives,
    reason:
      "Lowest policy-adjusted cost across price, delivery time, and reliability",
    decidedAt: now.toISOString(),
  };
}

export function routeScore(quote: ProviderQuote): number {
  return score(quote);
}

function score(quote: ProviderQuote): number {
  const slaPenalty = Math.ceil(quote.settlementSeconds / 30);
  const reliabilityPenalty = Math.ceil(
    (10_000 - quote.reliabilityBps) / 5,
  );
  return quote.totalCostBps + slaPenalty + reliabilityPenalty;
}
