"use client";

import { useEffect, useState } from "react";

export interface ReceiptData {
  id: string;
  invoiceReference: string;
  supplierName: string;
  state: string;
  mode: string;
  amountUsdCents: string;
  deliveredAmountMinor: string;
  deliveryCurrency: "MXN" | "USDC";
  fundingRail: string;
  providerName: string;
  totalCostUsdCents: string;
  totalCostBps: number;
  settlementSeconds: number;
  quoteId: string;
  auditReferences: string[];
  timeline: Array<{ state: string; occurredAt: string; label: string }>;
}

export function SettlementReceipt({ settlementId, initial }: { settlementId: string; initial?: ReceiptData }) {
  const [receipt, setReceipt] = useState<ReceiptData | undefined>(initial);

  useEffect(() => {
    if (receipt) return;
    const frame = requestAnimationFrame(() => {
      const stored = sessionStorage.getItem(`route-receipt:${settlementId}`);
      if (stored) setReceipt(JSON.parse(stored) as ReceiptData);
    });
    return () => cancelAnimationFrame(frame);
  }, [receipt, settlementId]);

  if (!receipt) {
    return <div className="card empty-state"><p>Receipt not found in this browser session.</p></div>;
  }

  return (
    <div className="receipt-grid">
      <section className="card receipt-hero">
        <div className="route-badges"><span className="status status-ok">Reconciled</span><span className="status">Stripe test mode</span><span className="status">simulated provider</span></div>
        <p className="label">Supplier received</p>
        <h1 className="num receipt-amount">{minorAmount(receipt.deliveredAmountMinor, receipt.deliveryCurrency)}</h1>
        <p>{receipt.supplierName} · {receipt.invoiceReference}</p>
        <div className="receipt-facts">
          <div><span>Invoice</span><strong className="num">{money(receipt.amountUsdCents)}</strong></div>
          <div><span>Provider</span><strong>{receipt.providerName}</strong></div>
          <div><span>All-in cost</span><strong className="num">{money(receipt.totalCostUsdCents)} · {receipt.totalCostBps} bps</strong></div>
          <div><span>Route SLA</span><strong className="num">{receipt.settlementSeconds}s</strong></div>
        </div>
      </section>

      <section className="card timeline-card">
        <p className="label">Immutable timeline</p><h2>Settlement evidence</h2>
        <ol className="timeline">
          {receipt.timeline.map((entry) => (
            <li key={`${entry.state}-${entry.occurredAt}`}><span aria-hidden /><div><strong>{entry.label}</strong><time dateTime={entry.occurredAt}>{new Date(entry.occurredAt).toLocaleTimeString()}</time></div></li>
          ))}
        </ol>
      </section>

      <section className="card audit-card">
        <p className="label">Audit references</p><h2>Server-owned snapshot</h2>
        <dl><div><dt>Settlement</dt><dd className="num">{receipt.id}</dd></div><div><dt>Quote</dt><dd className="num">{receipt.quoteId}</dd></div>{receipt.auditReferences.map((reference, index) => <div key={`${reference}-${index}`}><dt>Reference {index + 1}</dt><dd className="num">{reference}</dd></div>)}</dl>
        <p className="fine-print">No live funds moved and no blockchain transaction hash is represented. This receipt proves application behavior only.</p>
      </section>
    </div>
  );
}

function money(cents: string): string { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(cents) / 100); }
function minorAmount(amount: string, currency: "MXN" | "USDC"): string {
  const value = Number(amount) / (currency === "MXN" ? 100 : 1_000_000);
  return currency === "MXN" ? `MX$${value.toLocaleString("en-US", { minimumFractionDigits: 2 })}` : `USDC ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
}
