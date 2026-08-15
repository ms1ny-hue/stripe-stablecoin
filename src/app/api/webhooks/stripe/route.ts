import type Stripe from "stripe";
import { NextResponse } from "next/server";
import { mapStripeEvent } from "@/lib/stripe-execution/events";
import { observeRequest } from "@/lib/observability";
import { claimStripeEvent } from "@/lib/storage/durable-store";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

export function POST(request: Request) {
  return observeRequest("/api/webhooks/stripe", request, () =>
    handlePost(request),
  );
}

async function handlePost(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json(
      { error: "Stripe webhook signature configuration is missing" },
      { status: 503 },
    );
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      signature,
      secret,
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid Stripe signature" },
      { status: 400 },
    );
  }

  if (!(await claimStripeEvent(event.id, event.type))) {
    return NextResponse.json({ received: true, replayed: true });
  }
  const action = mapStripeEvent(event);

  return NextResponse.json({ received: true, replayed: false, action });
}
