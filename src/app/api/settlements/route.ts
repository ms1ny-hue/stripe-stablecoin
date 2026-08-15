import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, rejectCrossOriginMutation } from "@/lib/api-guard";
import { loadQuote, removeQuote } from "@/lib/marketplace/quote-store";
import { persistReceipt } from "@/lib/marketplace/receipt-store";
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
  const rejected =
    rejectCrossOriginMutation(request) ??
    (await enforceRateLimit(request, "settlements", 60));
  if (rejected) return rejected;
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

  const stored = await loadQuote(body.quoteId);
  if (!stored) {
    return NextResponse.json({ error: "Unknown quote" }, { status: 404 });
  }
  if (Date.parse(stored.quote.expiresAt) <= Date.now()) {
    await removeQuote(body.quoteId);
    return NextResponse.json({ error: "Quote expired" }, { status: 410 });
  }

  const receipt = buildDemoSettlement({
    quoteId: stored.quote.id,
    invoiceReference: stored.invoiceReference,
    supplierName: stored.supplierName,
    createdAt: new Date(stored.createdAt),
  });

  const responseBody = {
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
  };
  await persistReceipt(receipt.id, responseBody);
  return NextResponse.json(responseBody, { status: 201 });
}
