import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, rejectCrossOriginMutation } from "@/lib/api-guard";
import { PROVIDERS } from "@/lib/marketplace/providers";
import { observeRequest } from "@/lib/observability";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

const Body = z.object({
  providerId: z.enum(["atlas", "norte", "quanta"]),
  contactEmail: z.email(),
  country: z.enum(["US", "MX"]),
});

export function POST(request: Request) {
  return observeRequest("/api/stripe/providers", request, () =>
    handlePost(request),
  );
}

async function handlePost(request: Request) {
  const rejected =
    rejectCrossOriginMutation(request) ??
    (await enforceRateLimit(request, "stripe-providers", 10));
  if (rejected) return rejected;
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid provider request", detail: messageOf(error) },
      { status: 422 },
    );
  }

  const provider = PROVIDERS.find((item) => item.id === body.providerId);
  if (!provider) {
    return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
  }

  try {
    const stripe = getStripe();
    const account = await stripe.v2.core.accounts.create(
      {
        display_name: provider.name,
        contact_email: body.contactEmail,
        dashboard: "none",
        identity: { country: body.country, entity_type: "company" },
        defaults: {
          currency: "usd",
          responsibilities: {
            fees_collector: "application",
            losses_collector: "application",
          },
        },
        configuration: {
          merchant: {
            capabilities: { ach_debit_payments: { requested: true } },
          },
        },
        metadata: { provider_id: provider.id, product: "route_usdc" },
      },
      { idempotencyKey: `provider:${provider.id}:1` },
    );
    const origin = new URL(request.url).origin;
    const accountLink = await stripe.v2.core.accountLinks.create({
      account: account.id,
      use_case: {
        type: "account_onboarding",
        account_onboarding: {
          configurations: ["merchant"],
          collection_options: {
            fields: "eventually_due",
            future_requirements: "include",
          },
          refresh_url: `${origin}/providers?refresh=${provider.id}`,
          return_url: `${origin}/providers?onboarded=${provider.id}`,
        },
      },
    });

    return NextResponse.json(
      {
        accountId: account.id,
        onboardingUrl: accountLink.url,
        expiresAt: accountLink.expires_at,
        livemode: account.livemode,
        api: "accounts_v2",
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Stripe provider onboarding failed", detail: messageOf(error) },
      { status: 502 },
    );
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}
