import { NextResponse } from "next/server";
import { z } from "zod";
import { getStoredQuote } from "@/lib/marketplace/quote-store";
import { observeRequest } from "@/lib/observability";
import { buildFundingSessionPlan } from "@/lib/stripe-execution/plan";
import { dashboardUrl, getStripe, providerAccountId } from "@/lib/stripe";

export const runtime = "nodejs";

const Body = z.object({
  quoteId: z.string().trim().min(1).max(160),
  buyerEmail: z.email(),
});

export function POST(request: Request) {
  return observeRequest("/api/stripe/funding-session", request, () =>
    handlePost(request),
  );
}

async function handlePost(request: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid funding request", detail: messageOf(error) },
      { status: 422 },
    );
  }

  const stored = getStoredQuote(body.quoteId);
  if (!stored) {
    return NextResponse.json({ error: "Unknown quote" }, { status: 404 });
  }
  if (Date.parse(stored.quote.expiresAt) <= Date.now()) {
    return NextResponse.json({ error: "Quote expired" }, { status: 410 });
  }
  const connectedAccountId = providerAccountId(stored.quote.providerId);
  if (!connectedAccountId) {
    return NextResponse.json(
      {
        error: "Provider Stripe account is not configured",
        providerId: stored.quote.providerId,
        providerMode: "simulated",
      },
      { status: 503 },
    );
  }

  try {
    const plan = buildFundingSessionPlan({
      quote: stored.quote,
      buyerEmail: body.buyerEmail,
      connectedAccountId,
      origin: new URL(request.url).origin,
    });
    const session = await getStripe().checkout.sessions.create(
      plan.params,
      plan.options,
    );

    return NextResponse.json(
      {
        id: session.id,
        url: session.url,
        status: session.status,
        livemode: session.livemode,
        services: plan.services,
        dashboardUrl: dashboardUrl(`connect/accounts/${connectedAccountId}`),
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Stripe funding session failed", detail: messageOf(error) },
      { status: 502 },
    );
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}
