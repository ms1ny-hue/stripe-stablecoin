"use client";

import {
  ArrowRight,
  Banknote,
  Check,
  CircleDollarSign,
  FileText,
  Landmark,
  Network,
  Orbit,
  Route,
  ShieldCheck,
  Sparkles,
  TimerReset,
  WalletCards,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState<"quote" | "settle" | null>(null);
  const [error, setError] = useState("");

  function reportError(message: string) {
    setError(message);
    requestAnimationFrame(() => errorRef.current?.focus());
  }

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
      reportError(
        cause instanceof Error
          ? `${cause.message}. Adjust the amount or settlement rails and try again.`
          : "Quote request failed. Check the route details and try again.",
      );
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
      reportError(
        cause instanceof Error
          ? `${cause.message}. Request a fresh guaranteed route and retry.`
          : "Settlement failed. Request a fresh route and retry.",
      );
      setLoading(null);
    }
  }

  return (
    <>
      <div className="settlement-flow" aria-label="Settlement route">
        <FlowNode icon={Landmark} label="Origin" value="USD Treasury" />
        <div className="flow-line">
          <span />
          <ArrowRight aria-hidden="true" />
        </div>
        <FlowNode
          icon={Network}
          label="Intelligence"
          value="Policy Mesh"
          active
        />
        <div className="flow-line">
          <span />
          <ArrowRight aria-hidden="true" />
        </div>
        <FlowNode icon={WalletCards} label="Destination" value="MXN or USDC" />
      </div>

      <div className="composer-grid">
        <Card className="nexus-card route-form-card">
          <CardHeader className="route-card-header">
            <div className="step-orb">
              <FileText aria-hidden="true" />
            </div>
            <div>
              <p className="label accent-label">01 · Route Parameters</p>
              <CardTitle>
                <h2>Define the Settlement Outcome</h2>
              </CardTitle>
              <CardDescription>
                State what should arrive. The policy mesh handles how it gets
                there.
              </CardDescription>
            </div>
            <Badge variant="outline" className="signal-badge">
              <span className="live-dot" aria-hidden="true" /> Live inputs
            </Badge>
          </CardHeader>

          <CardContent>
            <form onSubmit={requestQuote}>
              <div className="form-grid nexus-form-grid">
                <div className="field-group">
                  <Label htmlFor="invoice-reference">Invoice reference</Label>
                  <Input
                    id="invoice-reference"
                    className="nexus-input num"
                    name="invoiceReference"
                    defaultValue="INV-2048"
                    maxLength={80}
                    autoComplete="off"
                    spellCheck={false}
                    required
                  />
                </div>
                <div className="field-group field-wide">
                  <Label htmlFor="supplier-name">Supplier</Label>
                  <Input
                    id="supplier-name"
                    className="nexus-input"
                    name="supplierName"
                    defaultValue="Luma Components SA de CV"
                    maxLength={160}
                    autoComplete="organization"
                    required
                  />
                </div>
                <div className="field-group">
                  <Label htmlFor="invoice-amount">Invoice amount</Label>
                  <div className="money-input">
                    <span aria-hidden="true">$</span>
                    <Input
                      id="invoice-amount"
                      className="nexus-input num"
                      name="amountUsd"
                      defaultValue="25000.00"
                      inputMode="decimal"
                      pattern="\d+(\.\d{1,2})?"
                      autoComplete="off"
                      required
                    />
                    <span aria-hidden="true">USD</span>
                  </div>
                </div>
                <div className="field-group">
                  <Label htmlFor="funding-rail">Buyer funding</Label>
                  <Select name="fundingRail" defaultValue="ach">
                    <SelectTrigger id="funding-rail" className="nexus-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      <SelectItem value="ach">ACH bank debit</SelectItem>
                      <SelectItem value="usdc">USDC treasury wallet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="field-group">
                  <Label htmlFor="delivery-currency">Supplier receives</Label>
                  <Select name="deliveryCurrency" defaultValue="MXN">
                    <SelectTrigger
                      id="delivery-currency"
                      className="nexus-input"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      <SelectItem value="MXN">MXN bank deposit</SelectItem>
                      <SelectItem value="USDC">USDC wallet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="policy-strip">
                <span>
                  <ShieldCheck aria-hidden="true" /> Policy protected
                </span>
                <span>&lt; 100 bps</span>
                <span>&lt; 60 seconds</span>
                <span>99.5%+ reliability</span>
              </div>

              {error && (
                <p
                  className="error-box"
                  ref={errorRef}
                  role="alert"
                  tabIndex={-1}
                >
                  {error}
                </p>
              )}

              <Button
                className="nexus-button route-submit"
                disabled={loading !== null}
                size="lg"
                type="submit"
              >
                {loading === "quote" ? (
                  <>
                    <Orbit className="spin" aria-hidden="true" /> Scanning
                    provider mesh…
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden="true" /> Find Guaranteed Route{" "}
                    <ArrowRight aria-hidden="true" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="nexus-card route-result-card" aria-live="polite">
          <CardHeader className="route-card-header compact">
            <div className="step-orb violet">
              <Route aria-hidden="true" />
            </div>
            <div>
              <p className="label accent-label">02 · Guaranteed Outcome</p>
              <CardTitle>
                <h2>Policy-Selected Route</h2>
              </CardTitle>
            </div>
            <Badge
              variant="outline"
              className={quote ? "selected-badge" : "waiting-badge"}
            >
              {quote ? (
                <Check aria-hidden="true" />
              ) : (
                <Orbit aria-hidden="true" />
              )}
              {quote ? "Locked" : "Awaiting route"}
            </Badge>
          </CardHeader>

          <CardContent className="route-result-content">
            {!quote ? (
              <RouteEmptyState />
            ) : (
              <RouteOutcome quote={quote} settle={settle} loading={loading} />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function FlowNode({
  icon: Icon,
  label,
  value,
  active = false,
}: {
  icon: typeof Landmark;
  label: string;
  value: string;
  active?: boolean;
}) {
  return (
    <div className={active ? "flow-node is-active" : "flow-node"}>
      <Icon aria-hidden="true" />
      <span>
        <small>{label}</small>
        <strong>{value}</strong>
      </span>
    </div>
  );
}

function RouteEmptyState() {
  return (
    <div className="route-empty-state">
      <div className="router-orbit" aria-hidden="true">
        <span />
        <span />
        <span />
        <Network />
      </div>
      <div>
        <h3>Provider Mesh Standing By</h3>
        <p>
          Submit an invoice to score every eligible route across cost, speed,
          and reliability.
        </p>
      </div>
      <div className="empty-signals" aria-hidden="true">
        <span>FX</span>
        <span>USDC</span>
        <span>GAS</span>
        <span>SLA</span>
      </div>
    </div>
  );
}

function RouteOutcome({
  quote,
  settle,
  loading,
}: {
  quote: QuoteResponse;
  settle: () => void;
  loading: "quote" | "settle" | null;
}) {
  return (
    <div className="route-outcome-new">
      <div className="provider-lock">
        <div className="provider-glyph">
          <Orbit aria-hidden="true" />
        </div>
        <div>
          <span>Selected provider</span>
          <strong>{quote.selected.providerName}</strong>
        </div>
        <Badge variant="outline" className="market-badge">
          {quote.market.mode} market
        </Badge>
      </div>

      <div className="outcome-amount">
        <span>Supplier receives</span>
        <strong className="num">
          {minorAmount(
            quote.selected.deliveredAmountMinor,
            quote.selected.deliveryCurrency,
          )}
        </strong>
        <small>Guaranteed test-mode outcome</small>
      </div>

      <div className="outcome-metrics">
        <OutcomeMetric
          icon={CircleDollarSign}
          label="All-in cost"
          value={`${money(quote.selected.totalCostUsdCents)} · ${quote.selected.totalCostBps} bps`}
        />
        <OutcomeMetric
          icon={TimerReset}
          label="Settlement SLA"
          value={`${quote.selected.settlementSeconds} seconds`}
        />
        <OutcomeMetric
          icon={ShieldCheck}
          label="Route integrity"
          value="Policy compliant"
        />
      </div>

      <div className="route-rationale">
        <Banknote aria-hidden="true" />
        <p>
          <span>Route rationale</span>
          {quote.reason}
        </p>
      </div>

      <div className="lock-expiry">
        <span className="live-dot" aria-hidden="true" />
        Route locked until {formatTime(quote.selected.expiresAt)}
      </div>

      <Button
        className="nexus-button settle-button"
        disabled={loading !== null}
        size="lg"
        onClick={settle}
        type="button"
      >
        {loading === "settle" ? (
          <>
            <Orbit className="spin" aria-hidden="true" /> Reconciling
            settlement…
          </>
        ) : (
          <>
            <ShieldCheck aria-hidden="true" /> Run Test Settlement{" "}
            <ArrowRight aria-hidden="true" />
          </>
        )}
      </Button>
    </div>
  );
}

function OutcomeMetric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof TimerReset;
  label: string;
  value: string;
}) {
  return (
    <div>
      <Icon aria-hidden="true" />
      <span>
        {label}
        <strong className="num">{value}</strong>
      </span>
    </div>
  );
}

function money(cents: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(cents) / 100);
}

function minorAmount(amount: string, currency: "MXN" | "USDC"): string {
  const divisor = currency === "MXN" ? 100 : 1_000_000;
  const value = Number(amount) / divisor;
  return `${currency === "MXN" ? "MX$" : "USDC "}${new Intl.NumberFormat(
    "en-US",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: currency === "USDC" ? 6 : 2,
    },
  ).format(value)}`;
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}
