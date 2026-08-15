import { describe, expect, test } from "vitest";
import { selectRoute } from "./routing";
import type { ProviderQuote, RoutingPolicy } from "./types";

const policy: RoutingPolicy = {
  maxTotalCostBps: 100,
  maxSettlementSeconds: 300,
  minReliabilityBps: 9950,
  allowedFundingRails: ["ach", "usdc"],
  allowedDeliveryCurrencies: ["MXN", "USDC"],
};

describe("selectRoute", () => {
  test("selects the lowest policy-adjusted eligible route", () => {
    const quotes = [quote("fast", 72, 28, 9970), quote("best", 68, 42, 9985)];
    const decision = selectRoute(
      quotes,
      policy,
      new Date("2026-08-14T12:00:30Z"),
    );

    expect(decision.selected.id).toBe("best");
    expect(decision.alternatives.map((item) => item.id)).toEqual(["fast"]);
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

  test("rejects rails and delivery currencies outside policy", () => {
    const achOnly: RoutingPolicy = {
      ...policy,
      allowedFundingRails: ["ach"],
      allowedDeliveryCurrencies: ["MXN"],
    };

    expect(() =>
      selectRoute(
        [{ ...quote("usdc", 60, 30, 9990), fundingRail: "usdc" }],
        achOnly,
        new Date("2026-08-14T12:00:30Z"),
      ),
    ).toThrow("No eligible route");
  });
});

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
    fundingRail: "ach",
    amountUsdCents: 2_500_000n,
    platformFeeUsdCents: 3_750n,
    providerFeeUsdCents: 13_250n,
    networkFeeUsdCents: 2n,
    totalCostUsdCents: 17_002n,
    totalCostBps,
    deliveredAmountMinor: 46_900_000n,
    deliveryCurrency: "MXN",
    settlementSeconds,
    reliabilityBps,
    expiresAt,
  };
}
