import { describe, expect, test } from "vitest";
import { buildFundingSessionPlan, buildSubscriptionSessionPlan } from "./plan";
import type { ProviderQuote } from "@/lib/marketplace/types";

describe("Stripe execution plans", () => {
  test("builds an ACH direct-charge Checkout Session with Financial Connections", () => {
    const plan = buildFundingSessionPlan({
      quote: quote("ach", 2_500_000n),
      buyerEmail: "treasury@example.com",
      connectedAccountId: "acct_provider",
      origin: "https://route.example",
    });

    expect(plan.params.payment_method_types).toEqual(["us_bank_account"]);
    expect(plan.params.payment_intent_data?.application_fee_amount).toBe(3_750);
    expect(
      plan.params.payment_method_options?.us_bank_account?.financial_connections
        ?.permissions,
    ).toEqual(["payment_method"]);
    expect(plan.options.stripeAccount).toBe("acct_provider");
    expect(plan.services).toContain("radar");
  });

  test("builds eligible USDC funding and enforces Stripe's transaction limit", () => {
    const plan = buildFundingSessionPlan({
      quote: quote("usdc", 1_000_000n),
      buyerEmail: "treasury@example.com",
      connectedAccountId: "acct_provider",
      origin: "https://route.example",
    });

    expect(plan.params.payment_method_types).toEqual(["crypto"]);
    expect(() =>
      buildFundingSessionPlan({
        quote: quote("usdc", 1_000_001n),
        buyerEmail: "treasury@example.com",
        connectedAccountId: "acct_provider",
        origin: "https://route.example",
      }),
    ).toThrow("10,000 USD");
  });

  test("falls back to platform test-mode funding before Connect is enabled", () => {
    const plan = buildFundingSessionPlan({
      quote: quote("ach", 2_500_000n),
      buyerEmail: "treasury@example.com",
      origin: "https://route.example",
    });

    expect(plan.options.stripeAccount).toBeUndefined();
    expect(
      plan.params.payment_intent_data?.application_fee_amount,
    ).toBeUndefined();
    expect(plan.services).toContain("platform_payments");
  });

  test("can disable automatic Tax until the Stripe account is configured", () => {
    const plan = buildSubscriptionSessionPlan({
      buyerEmail: "treasury@example.com",
      buyerReference: "buyer_demo",
      priceId: "price_demo",
      origin: "https://route.example",
      automaticTaxEnabled: false,
    });

    expect(plan.params.automatic_tax).toEqual({ enabled: false });
    expect(plan.services).not.toContain("tax");
  });

  test("builds Billing Checkout with automatic Tax", () => {
    const plan = buildSubscriptionSessionPlan({
      buyerEmail: "treasury@example.com",
      buyerReference: "buyer_demo",
      priceId: "price_demo",
      origin: "https://route.example",
    });

    expect(plan.params.mode).toBe("subscription");
    expect(plan.params.automatic_tax).toEqual({ enabled: true });
    expect(plan.services).toEqual(["billing", "checkout", "tax", "radar"]);
  });
});

function quote(
  fundingRail: "ach" | "usdc",
  amountUsdCents: bigint,
): ProviderQuote {
  return {
    id: `quote_demo_${fundingRail}`,
    invoiceId: "inv_demo",
    providerId: "atlas",
    providerName: "Atlas Settlement",
    fundingRail,
    amountUsdCents,
    platformFeeUsdCents: (amountUsdCents * 15n) / 10_000n,
    providerFeeUsdCents: 14_650n,
    networkFeeUsdCents: 1n,
    totalCostUsdCents: 18_401n,
    totalCostBps: 73,
    deliveredAmountMinor: 42_234_907n,
    deliveryCurrency: "MXN",
    settlementSeconds: 42,
    reliabilityBps: 9_985,
    expiresAt: "2026-08-14T22:00:00.000Z",
  };
}
