"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

interface Quote {
  id: string;
  providerName: string;
  amountUsdCents: string;
  deliveredAmountMinor: string;
  deliveryCurrency: "MXN" | "USDC";
  totalCostUsdCents: string;
  totalCostBps: number;
  settlementSeconds: number;
  expiresAt: string;
}

interface QuoteResponse {
  selected: Quote;
  reason: string;
  market: { mode: "live" | "fallback" };
  providerMode: "simulated";
  error?: string;
}

export function SettlementComposer() {
  const router = useRouter();
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState<"quote" | "settle" | null>(null);
  const [error, setError] = useState("");

  async function requestQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading("quote");
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as QuoteResponse;
      if (!response.ok) throw new Error(body.error || "Quote request failed");
      setQuote(body);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Quote request failed");
    } finally {
      setLoading(null);
    }
  }

  async function settle() {
    if (!quote) return;
    setLoading("settle");
    setError("");
    try {
      const response = await fetch("/api/settlements", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ quoteId: quote.selected.id }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Settlement failed");
      sessionStorage.setItem(`route-receipt:${body.id}`, JSON.stringify(body));
      router.push(`/settlements/${body.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Settlement failed");
      setLoading(null);
    }
  }

  return (
    <div className="composer-grid">
      <form className="card form-card" onSubmit={requestQuote}>
        <div className="step-heading"><span>1</span><div><p className="label">Invoice</p><h2>Define the outcome</h2></div></div>
        <div className="form-grid">
          <label>Invoice reference<input className="ring" name="invoiceReference" defaultValue="INV-2048" maxLength={80} required /></label>
          <label>Supplier<input className="ring" name="supplierName" defaultValue="Luma Components SA de CV" maxLength={160} required /></label>
          <label>Invoice amount (USD)<input className="ring num" name="amountUsd" defaultValue="25000.00" inputMode="decimal" pattern="\d+(\.\d{1,2})?" required /></label>
          <label>Buyer funding<select className="ring" name="fundingRail" defaultValue="ach"><option value="ach">ACH bank debit</option><option value="usdc">USDC</option></select></label>
          <label>Supplier receives<select className="ring" name="deliveryCurrency" defaultValue="MXN"><option value="MXN">MXN bank deposit</option><option value="USDC">USDC wallet</option></select></label>
        </div>
        <button className="button button-primary ring" disabled={loading !== null} type="submit">
          {loading === "quote" ? "Routing…" : "Find guaranteed route"}
        </button>
        <p className="fine-print">Providers are simulated. Market inputs are labeled live or fallback in the result.</p>
      </form>

      <section className="card route-card" aria-live="polite">
        <div className="step-heading"><span>2</span><div><p className="label">Guaranteed route</p><h2>One outcome</h2></div></div>
        {!quote ? (
          <div className="empty-state"><p>Enter an invoice to let the policy engine choose the best eligible route.</p><span>Cost · speed · reliability</span></div>
        ) : (
          <>
            <div className="route-badges"><span className="status status-ok">Selected</span><span className="status">{quote.market.mode} market data</span><span className="status">simulated provider</span></div>
            <p className="route-provider">{quote.selected.providerName}</p>
            <div className="route-outcome">
              <div><span>Supplier receives</span><strong className="num">{minorAmount(quote.selected.deliveredAmountMinor, quote.selected.deliveryCurrency)}</strong></div>
              <div><span>All-in cost</span><strong className="num">{money(quote.selected.totalCostUsdCents)} · {quote.selected.totalCostBps} bps</strong></div>
              <div><span>Settlement SLA</span><strong className="num">{quote.selected.settlementSeconds}s</strong></div>
            </div>
            <p className="fine-print">Locked until {new Date(quote.selected.expiresAt).toLocaleTimeString()} · {quote.reason}</p>
            <button className="button button-primary ring" disabled={loading !== null} onClick={settle} type="button">
              {loading === "settle" ? "Settling…" : "Run test settlement"}
            </button>
          </>
        )}
        {error && <p className="error-box" role="alert">{error}</p>}
      </section>
    </div>
  );
}

function money(cents: string): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(cents) / 100);
}

function minorAmount(amount: string, currency: "MXN" | "USDC"): string {
  const divisor = currency === "MXN" ? 100 : 1_000_000;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency === "MXN" ? "MXN" : "USD",
    minimumFractionDigits: currency === "USDC" ? 2 : 2,
    maximumFractionDigits: currency === "USDC" ? 6 : 2,
  }).format(Number(amount) / divisor).replace("$", currency === "USDC" ? "USDC " : "MX$");
}
