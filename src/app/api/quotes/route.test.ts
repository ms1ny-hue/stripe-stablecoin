import { beforeEach, expect, test, vi } from "vitest";

vi.mock("@/lib/feeds", () => ({
  getMarketSnapshot: vi.fn(async () => ({
    fx: { rates: { MXN: 18.8 }, live: false, source: "test", asOf: "test" },
    crypto: { usdcUsd: 1, live: false, source: "test" },
    gas: { transferUsd: 0.02, live: false, source: "test" },
    fetchedAt: "2026-08-14T12:00:00.000Z",
  })),
}));

import { clearStoredQuotes } from "@/lib/marketplace/quote-store";
import { POST } from "./route";

beforeEach(clearStoredQuotes);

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
  expect(body.selected.amountUsdCents).toBe("2500000");
  expect(body.market.mode).toBe("fallback");
});

test("rejects fractional cents", async () => {
  const response = await POST(
    new Request("http://localhost/api/quotes", {
      method: "POST",
      body: JSON.stringify({
        amountUsd: "25000.001",
        deliveryCurrency: "MXN",
        fundingRail: "ach",
      }),
    }),
  );

  expect(response.status).toBe(422);
});

test.each([
  [
    "zero amount",
    { amountUsd: "0", deliveryCurrency: "MXN", fundingRail: "ach" },
    409,
  ],
  [
    "negative amount",
    { amountUsd: "-1", deliveryCurrency: "MXN", fundingRail: "ach" },
    422,
  ],
  [
    "scientific notation",
    { amountUsd: "2.5e4", deliveryCurrency: "MXN", fundingRail: "ach" },
    422,
  ],
  [
    "unsupported currency",
    { amountUsd: "25000", deliveryCurrency: "EUR", fundingRail: "ach" },
    422,
  ],
  [
    "unsupported rail",
    { amountUsd: "25000", deliveryCurrency: "MXN", fundingRail: "card" },
    422,
  ],
  [
    "oversized reference",
    {
      invoiceReference: "x".repeat(81),
      amountUsd: "25000",
      deliveryCurrency: "MXN",
      fundingRail: "ach",
    },
    422,
  ],
])("handles the %s boundary", async (_name, body, expectedStatus) => {
  const response = await POST(
    new Request("http://localhost/api/quotes", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );

  expect(response.status).toBe(expectedStatus);
});

test("rejects malformed JSON", async () => {
  const response = await POST(
    new Request("http://localhost/api/quotes", {
      method: "POST",
      body: "{",
    }),
  );

  expect(response.status).toBe(422);
});
