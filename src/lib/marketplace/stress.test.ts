import { describe, expect, test } from "vitest";
import { DEFAULT_ROUTING_POLICY } from "./demo";
import { quoteProviders } from "./providers";
import { selectRoute } from "./routing";
import type { DeliveryCurrency, FundingRail } from "./types";

const NOW = new Date("2026-08-14T12:00:00.000Z");
const MARKET = {
  usdcUsd: 0.9987,
  usdMxn: 18.7432,
  networkFeeUsdMicros: 123_456n,
} as const;

describe("marketplace pressure properties", () => {
  test("preserves integer-money invariants across 1,000 deterministic inputs", () => {
    const rails: readonly FundingRail[] = ["ach", "usdc"];
    const currencies: readonly DeliveryCurrency[] = ["MXN", "USDC"];
    let seed = 0x5eed1234;

    for (let index = 0; index < 1_000; index += 1) {
      seed = next(seed);
      const amountUsdCents = 25_000n + BigInt(seed % 49_975_001) * 100n;
      const fundingRail = rails[index % rails.length];
      const deliveryCurrency =
        currencies[Math.floor(index / 2) % currencies.length];
      const request = {
        invoiceId: `inv_stress_${index}`,
        amountUsdCents,
        deliveryCurrency,
        fundingRail,
        market: MARKET,
        now: NOW,
      } as const;
      const first = quoteProviders(request);
      const second = quoteProviders(request);

      expect(first).toEqual(second);
      for (const quote of first) {
        expect(quote.amountUsdCents).toBe(amountUsdCents);
        expect(quote.platformFeeUsdCents).toBeGreaterThanOrEqual(0n);
        expect(quote.providerFeeUsdCents).toBeGreaterThanOrEqual(0n);
        expect(quote.networkFeeUsdCents).toBeGreaterThanOrEqual(0n);
        expect(quote.totalCostUsdCents).toBe(
          quote.platformFeeUsdCents +
            quote.providerFeeUsdCents +
            quote.networkFeeUsdCents,
        );
        expect(quote.totalCostUsdCents).toBeLessThan(amountUsdCents);
        expect(quote.totalCostBps).toBe(
          Number((quote.totalCostUsdCents * 10_000n) / amountUsdCents),
        );
        expect(quote.deliveredAmountMinor).toBeGreaterThan(0n);
        expect(quote.expiresAt).toBe("2026-08-14T12:01:00.000Z");
      }
    }
  });

  test("always keeps the approved $25,000 ACH to MXN route under policy", () => {
    for (const networkFeeUsdMicros of [0n, 1n, 20_000n, 1_000_000n]) {
      for (const usdMxn of [15, 18.8, 25]) {
        const quotes = quoteProviders({
          invoiceId: `inv_primary_${networkFeeUsdMicros}_${usdMxn}`,
          amountUsdCents: 2_500_000n,
          deliveryCurrency: "MXN",
          fundingRail: "ach",
          market: { usdcUsd: 1, usdMxn, networkFeeUsdMicros },
          now: NOW,
        });
        const decision = selectRoute(
          quotes,
          DEFAULT_ROUTING_POLICY,
          new Date("2026-08-14T12:00:30.000Z"),
        );

        expect(decision.selected.totalCostBps).toBeLessThan(100);
        expect(decision.selected.settlementSeconds).toBeLessThan(60);
        expect(decision.selected.providerId).toBe("atlas");
      }
    }
  });
});

function next(seed: number): number {
  return (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
}
