import { beforeEach, expect, test, vi } from "vitest";

const createPaymentIntent = vi.fn(async () => ({
  id: "pi_route",
  status: "requires_payment_method",
  amount: 10_000,
  currency: "usd",
  livemode: false,
}));

vi.mock("@/lib/stripe", () => ({
  dashboardUrl: (path: string) => `https://dashboard.stripe.test/${path}`,
  getStripe: () => ({
    paymentIntents: { create: createPaymentIntent },
  }),
  isLiveKey: () => false,
}));

vi.mock("@/lib/feeds", () => ({
  getMarketSnapshot: vi.fn(async () => ({
    fx: { rates: { MXN: 18.5 }, asOf: "now", source: "test" },
    crypto: { usdcUsd: 1, ethUsd: 2_000, source: "test" },
    gas: { gasGwei: 0.02, transferUsd: 0.01, source: "test" },
  })),
}));

import { POST } from "./route";

beforeEach(() => createPaymentIntent.mockClear());

const body = JSON.stringify({
  amountUsd: "100.00",
  platformFeeBps: 25,
  fxSpreadBps: 20,
  instant: true,
  destinationCurrency: "MXN",
  baseline: "intlWire",
});

test("requires a caller-owned idempotency key", async () => {
  const response = await POST(
    new Request("http://localhost/api/payout", { method: "POST", body }),
  );
  expect(response.status).toBe(400);
  expect(createPaymentIntent).not.toHaveBeenCalled();
});

test("passes the validated idempotency key to Stripe", async () => {
  const response = await POST(
    new Request("http://localhost/api/payout", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": "payout:release-check",
      },
      body,
    }),
  );
  expect(response.status).toBe(200);
  expect(createPaymentIntent).toHaveBeenCalledWith(
    expect.objectContaining({
      amount: 10_000,
      payment_method_types: ["crypto"],
    }),
    { idempotencyKey: "payout:release-check" },
  );
});
