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
  expect(body.id).toBe("set_inv_2048");
  expect(body.state).toBe("reconciled");
  expect(body.timeline).toHaveLength(7);
  expect(body.totalCostBps).toBe(quoteBody.selected.totalCostBps);
  expect(body.deliveredAmountMinor).toBe(
    quoteBody.selected.deliveredAmountMinor,
  );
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
