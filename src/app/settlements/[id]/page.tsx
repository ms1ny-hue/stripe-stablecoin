import type { Metadata } from "next";
import {
  SettlementReceipt,
  type ReceiptData,
} from "@/components/SettlementReceipt";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { DEMO_SETTLEMENT_BY_ID } from "@/lib/marketplace/demo";
import { loadReceipt } from "@/lib/marketplace/receipt-store";

export const metadata: Metadata = {
  title: "Settlement receipt — ROUTE/USDC",
  description: "Test-mode settlement evidence and audit timeline.",
};

export default async function SettlementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const demo = DEMO_SETTLEMENT_BY_ID.get(id);
  const persisted = await loadReceipt<ReceiptData>(id);
  const initial: ReceiptData | undefined =
    persisted ??
    (demo
      ? {
          ...demo,
          amountUsdCents: demo.amountUsdCents.toString(),
          deliveredAmountMinor: demo.deliveredAmountMinor.toString(),
          totalCostUsdCents: demo.totalCostUsdCents.toString(),
          auditReferences: [...demo.auditReferences],
          timeline: [...demo.timeline],
        }
      : undefined);
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page">
        <SettlementReceipt settlementId={id} initial={initial} />
      </main>
      <SiteFooter />
    </>
  );
}
