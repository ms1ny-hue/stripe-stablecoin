import { beforeEach, expect, test, vi } from "vitest";

vi.mock("@/lib/feeds", () => ({
  getMarketSnapshot: vi.fn(async () => ({
    fx: { rates: { MXN: 18.8 }, live: false, source: "test", asOf: "test" },
    crypto: { usdcUsd: 1, live: false, source: "test" },
    gas: { transferUsd: 0.02, live: false, source: "test" },
    fetchedAt: "2026-08-14T12:00:00.000Z",
  })),
}));

import { clearStoredQuotes, storeQuote } from "@/lib/marketplace/quote-store";
import { quoteProviders } from "@/lib/marketplace/providers";
import { POST as quote } from "../quotes/route";
import { POST } from "./route";

beforeEach(clearStoredQuotes);

test("settles only a server-owned quote snapshot", async () => {
  const quoteResponse = await quote(
    new Request("http://localhost/api/quotes", {
      method: "POST",
      body: JSON.stringify({
        invoiceReference: "INV-2048",
        supplierName: "Luma Components SA de CV",
        amountUsd: "25000.00",
        deliveryCurrency: "MXN",
        fundingRail: "ach",
      }),
    }),
  );
  const quoteBody = await quoteResponse.json();
  const response = await POST(
    new Request("http://localhost/api/settlements", {
      method: "POST",
      body: JSON.stringify({
        quoteId: quoteBody.selected.id,
        totalCostBps: 0,
        deliveredAmountMinor: "999999999999",
      }),
    }),
  );
  const body = await response.json();

  expect(response.status).toBe(201);
  expect(body.id).toMatch(/^set_inv_2048_[0-9a-f-]{36}$/);
  expect(body.state).toBe("reconciled");
  expect(body.timeline).toHaveLength(7);
  expect(body.totalCostBps).toBe(quoteBody.selected.totalCostBps);
  expect(body.deliveredAmountMinor).toBe(
    quoteBody.selected.deliveredAmountMinor,
  );
});

test("keeps normalized invoice-reference collisions isolated", async () => {
  const firstQuoteResponse = await quote(
    new Request("http://localhost/api/quotes", {
      method: "POST",
      body: JSON.stringify({
        invoiceReference: "INV A",
        supplierName: "First Supplier",
        amountUsd: "25000.00",
        deliveryCurrency: "MXN",
        fundingRail: "ach",
      }),
    }),
  );
  const secondQuoteResponse = await quote(
    new Request("http://localhost/api/quotes", {
      method: "POST",
      body: JSON.stringify({
        invoiceReference: "INV-A",
        supplierName: "Second Supplier",
        amountUsd: "26000.00",
        deliveryCurrency: "MXN",
        fundingRail: "ach",
      }),
    }),
  );
  const firstQuote = await firstQuoteResponse.json();
  const secondQuote = await secondQuoteResponse.json();

  expect(firstQuote.selected.id).not.toBe(secondQuote.selected.id);

  const [firstSettlement, secondSettlement] = await Promise.all(
    [firstQuote.selected.id, secondQuote.selected.id].map(async (quoteId) => {
      const response = await POST(
        new Request("http://localhost/api/settlements", {
          method: "POST",
          body: JSON.stringify({ quoteId }),
        }),
      );
      return response.json();
    }),
  );

  expect(firstSettlement.supplierName).toBe("First Supplier");
  expect(secondSettlement.supplierName).toBe("Second Supplier");
  expect(firstSettlement.id).not.toBe(secondSettlement.id);
});

test("rejects unknown quote identifiers", async () => {
  const response = await POST(
    new Request("http://localhost/api/settlements", {
      method: "POST",
      body: JSON.stringify({ quoteId: "quote_unknown_atlas" }),
    }),
  );

  expect(response.status).toBe(404);
});

test("rejects an alternative route that the policy engine did not select", async () => {
  const quoteResponse = await quote(
    new Request("http://localhost/api/quotes", {
      method: "POST",
      body: JSON.stringify({
        invoiceReference: "INV-ALT",
        supplierName: "Luma Components SA de CV",
        amountUsd: "25000.00",
        deliveryCurrency: "MXN",
        fundingRail: "usdc",
      }),
    }),
  );
  const quoteBody = await quoteResponse.json();
  const response = await POST(
    new Request("http://localhost/api/settlements", {
      method: "POST",
      body: JSON.stringify({ quoteId: quoteBody.alternatives[0].id }),
    }),
  );

  expect(response.status).toBe(404);
});

test("rejects and removes an expired selected quote", async () => {
  const [expiredQuote] = quoteProviders({
    invoiceId: "inv_expired",
    amountUsdCents: 2_500_000n,
    deliveryCurrency: "MXN",
    fundingRail: "ach",
    market: {
      usdcUsd: 1,
      usdMxn: 18.8,
      networkFeeUsdMicros: 20_000n,
    },
    now: new Date("2000-01-01T00:00:00.000Z"),
  });
  storeQuote({
    quote: expiredQuote,
    invoiceReference: "INV-EXPIRED",
    supplierName: "Luma Components SA de CV",
    createdAt: "2000-01-01T00:00:00.000Z",
    marketMode: "fallback",
  });

  const response = await POST(
    new Request("http://localhost/api/settlements", {
      method: "POST",
      body: JSON.stringify({ quoteId: expiredQuote.id }),
    }),
  );

  expect(response.status).toBe(410);
});
