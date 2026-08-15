import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import type { StripeSandboxSnapshot } from "@/lib/stripe-sandbox-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const fetchedAt = new Date().toISOString();

  try {
    const stripe = getStripe();
    const [
      account,
      balance,
      products,
      prices,
      customers,
      intents,
      sessions,
      subscriptions,
    ] = await Promise.all([
      stripe.account.retrieve(null),
      stripe.balance.retrieve(),
      stripe.products.list({ limit: 10, active: true }),
      stripe.prices.list({ limit: 10, active: true }),
      stripe.customers.list({ limit: 10 }),
      stripe.paymentIntents.list({ limit: 10 }),
      stripe.checkout.sessions.list({ limit: 10 }),
      stripe.subscriptions.list({ limit: 10, status: "all" }),
    ]);

    const routeProducts = products.data.filter(isRouteObject);
    const routeProductIds = new Set(routeProducts.map((product) => product.id));
    const routePrices = prices.data.filter(
      (price) =>
        isRouteObject(price) ||
        routeProductIds.has(
          typeof price.product === "string" ? price.product : price.product.id,
        ),
    );
    const routeCustomers = customers.data.filter(isRouteObject);
    const routeIntents = intents.data.filter(isRouteObject);
    const routeSessions = sessions.data.filter(isRouteObject);
    const routeSubscriptions = subscriptions.data.filter(isRouteObject);

    const snapshot: StripeSandboxSnapshot = {
      connected: true,
      mode: "test",
      fetchedAt,
      account: {
        id: account.id,
        country: account.country ?? null,
        defaultCurrency: account.default_currency ?? null,
        chargesEnabled: account.charges_enabled,
        payoutsEnabled: account.payouts_enabled,
        detailsSubmitted: account.details_submitted,
      },
      balance: {
        availableUsdCents: sumUsd(balance.available),
        pendingUsdCents: sumUsd(balance.pending),
      },
      catalog: {
        products: routeProducts.map((product) => ({
          id: product.id,
          name: product.name,
          description: product.description,
          active: product.active,
          created: product.created,
        })),
        prices: routePrices.map((price) => ({
          id: price.id,
          productId:
            typeof price.product === "string"
              ? price.product
              : price.product.id,
          nickname: price.nickname,
          active: price.active,
          currency: price.currency,
          unitAmount: price.unit_amount,
          interval: price.recurring?.interval ?? null,
          taxBehavior: price.tax_behavior ?? null,
        })),
      },
      customers: routeCustomers.map((customer) => ({
        id: customer.id,
        name: customer.name ?? null,
        email: customer.email,
        created: customer.created,
      })),
      paymentIntents: routeIntents.map((intent) => ({
        id: intent.id,
        amount: intent.amount,
        currency: intent.currency,
        status: intent.status,
        customerId:
          typeof intent.customer === "string"
            ? intent.customer
            : (intent.customer?.id ?? null),
        paymentMethodTypes: [...intent.payment_method_types],
        description: intent.description,
        created: intent.created,
      })),
      checkoutSessions: routeSessions.map((session) => ({
        id: session.id,
        mode: session.mode,
        status: session.status,
        paymentStatus: session.payment_status,
        customerId:
          typeof session.customer === "string"
            ? session.customer
            : (session.customer?.id ?? null),
        created: session.created,
      })),
      subscriptions: routeSubscriptions.map((subscription) => ({
        id: subscription.id,
        status: subscription.status,
        customerId:
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer.id,
        created: subscription.created,
      })),
    };

    return NextResponse.json(snapshot, {
      headers: { "cache-control": "private, no-store" },
    });
  } catch (error) {
    const snapshot: StripeSandboxSnapshot = {
      connected: false,
      mode: "test",
      fetchedAt,
      balance: { availableUsdCents: 0, pendingUsdCents: 0 },
      catalog: { products: [], prices: [] },
      customers: [],
      paymentIntents: [],
      checkoutSessions: [],
      subscriptions: [],
      error:
        error instanceof Error
          ? error.message
          : "Stripe sandbox data is unavailable.",
    };
    return NextResponse.json(snapshot, {
      status: 503,
      headers: { "cache-control": "private, no-store" },
    });
  }
}

function sumUsd(entries: Array<{ amount: number; currency: string }>): number {
  return entries
    .filter((entry) => entry.currency === "usd")
    .reduce((total, entry) => total + entry.amount, 0);
}

function isRouteObject(object: { metadata?: Record<string, string> | null }) {
  return object.metadata?.product === "route_usdc";
}
