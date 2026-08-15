import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, rejectCrossOriginMutation } from "@/lib/api-guard";
import { getMarketSnapshot } from "@/lib/feeds";
import { DEFAULT_ROUTING_POLICY } from "@/lib/marketplace/demo";
import { quoteProviders } from "@/lib/marketplace/providers";
import { persistQuote } from "@/lib/marketplace/quote-store";
import { selectRoute } from "@/lib/marketplace/routing";
import type { ProviderQuote } from "@/lib/marketplace/types";
import { observeRequest } from "@/lib/observability";
import { usd } from "@/lib/stablecoin";

export const runtime = "nodejs";

const Body = z.object({
  invoiceReference: z.string().trim().min(1).max(80).default("INV-DEMO"),
  supplierName: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .default("Demo supplier SA de CV"),
  amountUsd: z.string().regex(/^\d+(\.\d{1,2})?$/),
  deliveryCurrency: z.enum(["MXN", "USDC"]),
  fundingRail: z.enum(["ach", "usdc"]),
});

export function POST(request: Request) {
  return observeRequest("/api/quotes", request, () => handlePost(request));
}

async function handlePost(request: Request) {
  const rejected =
    rejectCrossOriginMutation(request) ??
    (await enforceRateLimit(request, "quotes", 120));
  if (rejected) return rejected;
  const parsed = await parseRequest(request);
  if (!parsed.success) return parsed.response;

  try {
    const amountUsdCents = usd(parsed.data.amountUsd).baseUnits;
    const market = await getMarketSnapshot();
    const now = new Date();
    const invoiceId = invoiceIdFrom(parsed.data.invoiceReference);
    const quotes = quoteProviders({
      invoiceId,
      amountUsdCents,
      deliveryCurrency: parsed.data.deliveryCurrency,
      fundingRail: parsed.data.fundingRail,
      market: {
        usdcUsd: market.crypto.usdcUsd,
        usdMxn: market.fx.rates.MXN ?? 17.2,
        networkFeeUsdMicros: BigInt(
          Math.max(0, Math.round(market.gas.transferUsd * 1_000_000)),
        ),
        live: market.fx.live && market.crypto.live && market.gas.live,
        fetchedAt: market.fetchedAt,
      },
      now,
    });
    const decision = selectRoute(quotes, DEFAULT_ROUTING_POLICY, now);
    const marketMode =
      market.fx.live && market.crypto.live && market.gas.live
        ? "live"
        : "fallback";

    await persistQuote({
      quote: decision.selected,
      invoiceReference: parsed.data.invoiceReference,
      supplierName: parsed.data.supplierName,
      createdAt: now.toISOString(),
      marketMode,
    });

    return NextResponse.json({
      selected: serializeQuote(decision.selected),
      alternatives: decision.alternatives.map(serializeQuote),
      reason: decision.reason,
      decidedAt: decision.decidedAt,
      market: {
        mode: marketMode,
        usdcUsd: market.crypto.usdcUsd,
        usdMxn: market.fx.rates.MXN ?? 17.2,
        networkFeeUsd: market.gas.transferUsd,
        fetchedAt: market.fetchedAt,
        sources: {
          fx: market.fx.source,
          crypto: market.crypto.source,
          gas: market.gas.source,
        },
      },
      providerMode: "simulated",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to quote";
    const status = message === "No eligible route" ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

async function parseRequest(request: Request) {
  try {
    const data = Body.parse(await request.json());
    return { success: true as const, data };
  } catch (error) {
    return {
      success: false as const,
      response: NextResponse.json(
        {
          error: "Invalid quote request",
          detail: error instanceof Error ? error.message : "Malformed body",
        },
        { status: 422 },
      ),
    };
  }
}

function invoiceIdFrom(reference: string): string {
  const slug = reference.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  return `${slug.replace(/^_+|_+$/g, "") || "demo"}_${crypto.randomUUID()}`;
}

function serializeQuote(quote: ProviderQuote) {
  return {
    ...quote,
    amountUsdCents: quote.amountUsdCents.toString(),
    platformFeeUsdCents: quote.platformFeeUsdCents.toString(),
    providerFeeUsdCents: quote.providerFeeUsdCents.toString(),
    networkFeeUsdCents: quote.networkFeeUsdCents.toString(),
    totalCostUsdCents: quote.totalCostUsdCents.toString(),
    deliveredAmountMinor: quote.deliveredAmountMinor.toString(),
  };
}
