import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, rejectCrossOriginMutation } from "@/lib/api-guard";
import { observeRequest } from "@/lib/observability";
import { buildSubscriptionSessionPlan } from "@/lib/stripe-execution/plan";
import { dashboardUrl, getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

const Body = z.object({
  buyerEmail: z.email(),
  buyerReference: z.string().trim().min(1).max(120),
});

export function POST(request: Request) {
  return observeRequest("/api/stripe/subscription", request, () =>
    handlePost(request),
  );
}

async function handlePost(request: Request) {
  const rejected =
    rejectCrossOriginMutation(request) ??
    (await enforceRateLimit(request, "stripe-subscription", 20));
  if (rejected) return rejected;
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid subscription request", detail: messageOf(error) },
      { status: 422 },
    );
  }

  const priceId = process.env.STRIPE_BUYER_PRICE_ID;
  if (!priceId) {
    return NextResponse.json(
      { error: "STRIPE_BUYER_PRICE_ID is not configured" },
      { status: 503 },
    );
  }

  try {
    const plan = buildSubscriptionSessionPlan({
      ...body,
      priceId,
      origin: new URL(request.url).origin,
      automaticTaxEnabled: process.env.STRIPE_AUTOMATIC_TAX_ENABLED === "true",
    });
    const session = await getStripe().checkout.sessions.create(
      plan.params,
      plan.options,
    );
    return NextResponse.json(
      {
        id: session.id,
        url: session.url,
        livemode: session.livemode,
        services: plan.services,
        taxMode:
          process.env.STRIPE_AUTOMATIC_TAX_ENABLED === "true"
            ? "automatic"
            : "disabled_until_configured",
        dashboardUrl: dashboardUrl(`subscriptions`),
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Stripe subscription session failed", detail: messageOf(error) },
      { status: 502 },
    );
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}
