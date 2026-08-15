import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteStoredQuote,
  getStoredQuote,
} from "@/lib/marketplace/quote-store";
import { buildDemoSettlement } from "@/lib/marketplace/settlement";
import { observeRequest } from "@/lib/observability";

export const runtime = "nodejs";

const Body = z.object({
  quoteId: z.string().trim().min(1).max(160),
});

export function POST(request: Request) {
  return observeRequest("/api/settlements", request, () => handlePost(request));
}

async function handlePost(request: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      {
        error: "Invalid settlement request",
        detail: error instanceof Error ? error.message : "Malformed body",
      },
      { status: 422 },
    );
  }

  const stored = getStoredQuote(body.quoteId);
  if (!stored) {
    return NextResponse.json({ error: "Unknown quote" }, { status: 404 });
  }
  if (Date.parse(stored.quote.expiresAt) <= Date.now()) {
    deleteStoredQuote(body.quoteId);
    return NextResponse.json({ error: "Quote expired" }, { status: 410 });
  }

  const receipt = buildDemoSettlement({
    quoteId: stored.quote.id,
    invoiceReference: stored.invoiceReference,
    supplierName: stored.supplierName,
    createdAt: new Date(stored.createdAt),
  });

  return NextResponse.json(
    {
      ...receipt,
      amountUsdCents: stored.quote.amountUsdCents.toString(),
      deliveredAmountMinor: stored.quote.deliveredAmountMinor.toString(),
      deliveryCurrency: stored.quote.deliveryCurrency,
      fundingRail: stored.quote.fundingRail,
      providerId: stored.quote.providerId,
      providerName: stored.quote.providerName,
      totalCostUsdCents: stored.quote.totalCostUsdCents.toString(),
      totalCostBps: stored.quote.totalCostBps,
      settlementSeconds: stored.quote.settlementSeconds,
      quoteExpiresAt: stored.quote.expiresAt,
      providerMode: "simulated",
      stripeMode: "test",
      auditReferences: [
        stored.quote.id,
        `${receipt.id}:fund:1`,
        `${receipt.id}:deliver:1`,
      ],
    },
    { status: 201 },
  );
}
