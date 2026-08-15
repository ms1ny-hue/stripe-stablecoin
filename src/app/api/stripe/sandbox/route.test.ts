import { beforeEach, expect, test, vi } from "vitest";

const stripe = {
  account: {
    retrieve: vi.fn(async () => ({
      id: "acct_test",
      country: "US",
      default_currency: "usd",
      charges_enabled: false,
      payouts_enabled: false,
      details_submitted: false,
    })),
  },
  balance: {
    retrieve: vi.fn(async () => ({
      available: [{ amount: 1_250, currency: "usd" }],
      pending: [{ amount: 500, currency: "usd" }],
    })),
  },
  products: {
    list: vi.fn(async () => ({
      data: [
        {
          id: "prod_route",
          name: "ROUTE/USDC Buyer Plan",
          description: "Treasury routing controls",
          active: true,
          created: 1,
          metadata: { product: "route_usdc" },
        },
      ],
    })),
  },
  prices: {
    list: vi.fn(async () => ({
      data: [
        {
          id: "price_route",
          product: "prod_route",
          nickname: "Growth monthly",
          active: true,
          currency: "usd",
          unit_amount: 49_900,
          recurring: { interval: "month" },
          tax_behavior: "exclusive",
          metadata: { product: "route_usdc" },
        },
      ],
    })),
  },
  customers: {
    list: vi.fn(async () => ({
      data: [
        {
          id: "cus_route",
          name: "Treasury Demo",
          email: "test@example.com",
          created: 2,
          metadata: { product: "route_usdc" },
        },
      ],
    })),
  },
  paymentIntents: {
    list: vi.fn(async () => ({
      data: [
        {
          id: "pi_route",
          amount: 2_500_000,
          currency: "usd",
          status: "requires_payment_method",
          customer: "cus_route",
          payment_method_types: ["us_bank_account"],
          description: "Supplier settlement funding",
          created: 3,
          metadata: { product: "route_usdc" },
        },
      ],
    })),
  },
  checkout: {
    sessions: {
      list: vi.fn(async () => ({
        data: [
          {
            id: "cs_test_route",
            mode: "subscription",
            status: "open",
            payment_status: "unpaid",
            customer: "cus_route",
            created: 4,
            metadata: { product: "route_usdc" },
          },
        ],
      })),
    },
  },
  subscriptions: { list: vi.fn(async () => ({ data: [] })) },
};

vi.mock("@/lib/stripe", () => ({ getStripe: () => stripe }));

import { GET } from "./route";
import { clearLocalDurableState } from "@/lib/storage/durable-store";

beforeEach(() => {
  clearLocalDurableState();
  for (const service of [
    stripe.account.retrieve,
    stripe.balance.retrieve,
    stripe.products.list,
    stripe.prices.list,
    stripe.customers.list,
    stripe.paymentIntents.list,
    stripe.checkout.sessions.list,
    stripe.subscriptions.list,
  ]) {
    service.mockClear();
  }
});

test("returns only safe authenticated sandbox evidence", async () => {
  const response = await GET();
  const body = await response.json();

  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(body).toMatchObject({
    connected: true,
    mode: "test",
    account: { id: "acct_test", chargesEnabled: false },
    balance: { availableUsdCents: 1_250, pendingUsdCents: 500 },
    catalog: {
      products: [{ id: "prod_route", active: true }],
      prices: [{ id: "price_route", unitAmount: 49_900 }],
    },
    customers: [{ id: "cus_route" }],
    paymentIntents: [
      { id: "pi_route", paymentMethodTypes: ["us_bank_account"] },
    ],
    checkoutSessions: [{ id: "cs_test_route", mode: "subscription" }],
  });
  expect(JSON.stringify(body)).not.toContain("secret");
  expect(JSON.stringify(body)).not.toContain("sk_test");
});

test("coalesces concurrent evidence requests into one Stripe fan-out", async () => {
  const responses = await Promise.all(Array.from({ length: 20 }, () => GET()));

  expect(responses.every((response) => response.status === 200)).toBe(true);
  expect(stripe.account.retrieve).toHaveBeenCalledTimes(1);
  expect(stripe.balance.retrieve).toHaveBeenCalledTimes(1);
  expect(stripe.products.list).toHaveBeenCalledTimes(1);
  expect(stripe.prices.list).toHaveBeenCalledTimes(1);
  expect(stripe.customers.list).toHaveBeenCalledTimes(1);
  expect(stripe.paymentIntents.list).toHaveBeenCalledTimes(1);
  expect(stripe.checkout.sessions.list).toHaveBeenCalledTimes(1);
  expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
});
