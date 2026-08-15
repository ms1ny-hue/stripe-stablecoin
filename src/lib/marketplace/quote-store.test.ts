import { beforeEach, describe, expect, test } from "vitest";
import {
  clearStoredQuotes,
  getStoredQuote,
  MAX_STORED_QUOTES,
  storedQuoteCount,
  storeQuote,
} from "./quote-store";
import type { ProviderQuote } from "./types";

describe("ephemeral quote store", () => {
  beforeEach(clearStoredQuotes);

  test("bounds memory and evicts the oldest snapshots", () => {
    for (let index = 0; index < MAX_STORED_QUOTES + 25; index += 1) {
      storeQuote(snapshot(index));
    }

    expect(storedQuoteCount()).toBe(MAX_STORED_QUOTES);
    expect(getStoredQuote("quote_0")).toBeUndefined();
    expect(getStoredQuote(`quote_${MAX_STORED_QUOTES + 24}`)).toBeDefined();
  });

  test("refreshes insertion order when a quote is replaced", () => {
    storeQuote(snapshot(0));
    for (let index = 1; index < MAX_STORED_QUOTES; index += 1) {
      storeQuote(snapshot(index));
    }
    storeQuote(snapshot(0));
    storeQuote(snapshot(MAX_STORED_QUOTES));

    expect(getStoredQuote("quote_0")).toBeDefined();
    expect(getStoredQuote("quote_1")).toBeUndefined();
  });
});

function snapshot(index: number) {
  return {
    quote: quote(index),
    invoiceReference: `INV-${index}`,
    supplierName: "Stress Supplier",
    createdAt: "2026-08-14T12:00:00.000Z",
    marketMode: "fallback" as const,
  };
}

function quote(index: number): ProviderQuote {
  return {
    id: `quote_${index}`,
    invoiceId: `inv_${index}`,
    providerId: "atlas",
    providerName: "Atlas Settlement",
    fundingRail: "ach",
    amountUsdCents: 2_500_000n,
    platformFeeUsdCents: 3_750n,
    providerFeeUsdCents: 14_650n,
    networkFeeUsdCents: 1n,
    totalCostUsdCents: 18_401n,
    totalCostBps: 73,
    deliveredAmountMinor: 42_234_907n,
    deliveryCurrency: "MXN",
    settlementSeconds: 42,
    reliabilityBps: 9_985,
    expiresAt: "2026-08-14T12:01:00.000Z",
  };
}
