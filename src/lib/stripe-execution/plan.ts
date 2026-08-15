import type Stripe from "stripe";
import type { ProviderQuote } from "@/lib/marketplace/types";

const STRIPE_STABLECOIN_PAYMENT_LIMIT_USD_CENTS = 1_000_000n;

export interface FundingSessionPlan {
  readonly params: Stripe.Checkout.SessionCreateParams;
  readonly options: Stripe.RequestOptions;
  readonly services: readonly string[];
}

export interface FundingSessionPlanInput {
  readonly quote: ProviderQuote;
  readonly buyerEmail: string;
  readonly connectedAccountId?: string;
  readonly origin: string;
}

export function buildFundingSessionPlan(
  input: FundingSessionPlanInput,
): FundingSessionPlan {
  const origin = safeOrigin(input.origin);
  if (
    input.connectedAccountId &&
    !input.connectedAccountId.startsWith("acct_")
  ) {
    throw new Error("A connected provider Account is required");
  }
  if (
    input.quote.fundingRail === "usdc" &&
    input.quote.amountUsdCents > STRIPE_STABLECOIN_PAYMENT_LIMIT_USD_CENTS
  ) {
    throw new RangeError(
      "Stripe stablecoin payments are limited to 10,000 USD per transaction",
    );
  }

  const isAch = input.quote.fundingRail === "ach";
  const paymentMethodOptions: Stripe.Checkout.SessionCreateParams.PaymentMethodOptions =
    isAch
      ? {
          us_bank_account: {
            verification_method: "instant",
            financial_connections: { permissions: ["payment_method"] },
          },
        }
      : {};

  return Object.freeze({
    params: {
      mode: "payment",
      customer_email: input.buyerEmail,
      client_reference_id: input.quote.id,
      payment_method_types: [isAch ? "us_bank_account" : "crypto"],
      payment_method_options: paymentMethodOptions,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: safeNumber(input.quote.amountUsdCents),
            product_data: {
              name: `Supplier invoice ${input.quote.invoiceId}`,
              description: `${input.quote.providerName} · ${input.quote.deliveryCurrency} delivery`,
            },
          },
        },
      ],
      payment_intent_data: {
        application_fee_amount: input.connectedAccountId
          ? safeNumber(input.quote.platformFeeUsdCents)
          : undefined,
        setup_future_usage: isAch ? "off_session" : undefined,
        metadata: metadata(input.quote),
      },
      metadata: metadata(input.quote),
      success_url: `${origin}/settlements/new?funding=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/settlements/new?funding=cancelled`,
    } satisfies Stripe.Checkout.SessionCreateParams,
    options: {
      ...(input.connectedAccountId
        ? { stripeAccount: input.connectedAccountId }
        : {}),
      idempotencyKey: `fund:${input.quote.id}:1`,
    } satisfies Stripe.RequestOptions,
    services: input.connectedAccountId
      ? isAch
        ? ["connect", "checkout", "financial_connections", "radar"]
        : ["connect", "checkout", "crypto", "radar"]
      : isAch
        ? ["platform_payments", "checkout", "financial_connections", "radar"]
        : ["platform_payments", "checkout", "crypto", "radar"],
  });
}

export interface SubscriptionSessionPlanInput {
  readonly buyerEmail: string;
  readonly buyerReference: string;
  readonly priceId: string;
  readonly origin: string;
  readonly automaticTaxEnabled?: boolean;
}

export function buildSubscriptionSessionPlan(
  input: SubscriptionSessionPlanInput,
) {
  if (!input.priceId.startsWith("price_")) {
    throw new Error("A Stripe Billing Price is required");
  }
  const origin = safeOrigin(input.origin);
  return Object.freeze({
    params: {
      mode: "subscription" as const,
      customer_email: input.buyerEmail,
      client_reference_id: input.buyerReference,
      billing_address_collection: "required" as const,
      automatic_tax: { enabled: input.automaticTaxEnabled ?? true },
      allow_promotion_codes: true,
      line_items: [{ price: input.priceId, quantity: 1 }],
      subscription_data: {
        metadata: {
          buyer_reference: input.buyerReference,
          product: "route_usdc_buyer_plan",
        },
      },
      success_url: `${origin}/settlements?subscription=active&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/brief?subscription=cancelled`,
    } satisfies Stripe.Checkout.SessionCreateParams,
    options: {
      idempotencyKey: `subscribe:${input.buyerReference}:1`,
    } satisfies Stripe.RequestOptions,
    services:
      input.automaticTaxEnabled === false
        ? (["billing", "checkout", "radar"] as const)
        : (["billing", "checkout", "tax", "radar"] as const),
  });
}

function metadata(quote: ProviderQuote): Stripe.MetadataParam {
  return {
    quote_id: quote.id,
    invoice_id: quote.invoiceId,
    provider_id: quote.providerId,
    funding_rail: quote.fundingRail,
    delivery_currency: quote.deliveryCurrency,
    platform_fee_usd_cents: quote.platformFeeUsdCents.toString(),
    total_cost_bps: String(quote.totalCostBps),
    product: "route_usdc",
  };
}

function safeNumber(value: bigint): number {
  const result = Number(value);
  if (!Number.isSafeInteger(result) || result < 0) {
    throw new RangeError("Stripe amount is outside the safe integer range");
  }
  return result;
}

function safeOrigin(value: string): string {
  const url = new URL(value);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Application origin must use HTTP or HTTPS");
  }
  return url.origin;
}
