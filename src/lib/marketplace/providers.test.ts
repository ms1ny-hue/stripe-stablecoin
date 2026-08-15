import { describe, expect, test } from "vitest";
import { PROVIDERS, quoteProviders } from "./providers";

describe("quoteProviders", () => {
  test("returns eligible ACH to MXN quotes", () => {
    const quotes = quoteProviders({
      invoiceId: "inv_demo_25000",
      amountUsdCents: 2_500_000n,
      deliveryCurrency: "MXN",
      fundingRail: "ach",
      market: {
        usdcUsd: 1,
        usdMxn: 18.8,
        networkFeeUsdMicros: 20_000n,
      },
      now: new Date("2026-08-14T12:00:00Z"),
    });

    expect(PROVIDERS).toHaveLength(3);
    expect(quotes).toHaveLength(2);
    expect(
      quotes.every((quote) => quote.expiresAt === "2026-08-14T12:01:00.000Z"),
    ).toBe(true);
    expect(quotes.every((quote) => quote.deliveredAmountMinor > 0n)).toBe(true);
    expect(quotes.every((quote) => quote.totalCostBps < 100)).toBe(true);
  });

  test("returns USDC delivery in six-decimal base units", () => {
    const [quote] = quoteProviders({
      invoiceId: "inv_demo_usdc",
      amountUsdCents: 1_000_000n,
      deliveryCurrency: "USDC",
      fundingRail: "usdc",
      market: {
        usdcUsd: 1,
        usdMxn: 18.8,
        networkFeeUsdMicros: 20_000n,
      },
      now: new Date("2026-08-14T12:00:00Z"),
    });

    expect(quote.deliveryCurrency).toBe("USDC");
    expect(quote.deliveredAmountMinor).toBeGreaterThan(9_900_000_000n);
  });

  test("removes an offline provider during degradation", () => {
    const providers = PROVIDERS.map((provider) =>
      provider.id === "atlas"
        ? { ...provider, status: "offline" as const }
        : provider,
    );
    const quotes = quoteProviders(
      {
        invoiceId: "inv_degraded",
        amountUsdCents: 2_500_000n,
        deliveryCurrency: "MXN",
        fundingRail: "ach",
        market: {
          usdcUsd: 1,
          usdMxn: 18.8,
          networkFeeUsdMicros: 20_000n,
        },
        now: new Date("2026-08-14T12:00:00Z"),
      },
      providers,
    );

    expect(quotes.map((quote) => quote.providerId)).toEqual(["quanta"]);
  });
});
