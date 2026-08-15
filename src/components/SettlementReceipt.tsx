"use client";

import {
  Activity,
  ArrowRight,
  Banknote,
  Check,
  CircleDollarSign,
  Clock3,
  FileCheck2,
  Fingerprint,
  Landmark,
  Network,
  Orbit,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

export function SettlementReceipt({
  settlementId,
  initial,
}: {
  settlementId: string;
  initial?: ReceiptData;
}) {
  const [receipt, setReceipt] = useState<ReceiptData | undefined>(initial);
  const [resolved, setResolved] = useState(Boolean(initial));

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const stored = sessionStorage.getItem(`route-receipt:${settlementId}`);
      if (stored) setReceipt(JSON.parse(stored) as ReceiptData);
      setResolved(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [settlementId]);

  if (!resolved) {
    return (
      <Card className="nexus-card receipt-missing" aria-live="polite">
        <CardContent>
          <Orbit aria-hidden="true" />
          <h1>Verifying settlement receipt</h1>
          <p>Loading the server-owned snapshot from this browser session.</p>
        </CardContent>
      </Card>
    );
  }

  if (!receipt) {
    return (
      <Card className="nexus-card receipt-missing">
        <CardContent>
          <Orbit aria-hidden="true" />
          <h1>Receipt unavailable</h1>
          <p>
            This test receipt is not in the current browser session. Create a
            new settlement to generate fresh evidence.
          </p>
          <Button asChild className="nexus-button">
            <Link href="/settlements/new">
              Route an invoice <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="receipt-grid receipt-nexus">
      <Card className="nexus-card receipt-hero-new">
        <CardContent>
          <div className="receipt-status-row">
            <Badge variant="outline" className="selected-badge">
              <Check aria-hidden="true" /> Reconciled
            </Badge>
            <Badge variant="outline" className="market-badge">
              <ShieldCheck aria-hidden="true" /> Stripe test mode
            </Badge>
            <span className="receipt-id num" translate="no">
              {receipt.id}
            </span>
          </div>

          <div className="receipt-hero-grid">
            <div>
              <p className="label accent-label">Settlement Complete</p>
              <h1 className="num receipt-amount-new">
                {minorAmount(
                  receipt.deliveredAmountMinor,
                  receipt.deliveryCurrency,
                )}
              </h1>
              <p>
                Delivered to <strong>{receipt.supplierName}</strong> for invoice{" "}
                <span className="num">{receipt.invoiceReference}</span>.
              </p>
            </div>
            <div className="receipt-seal" aria-label="Settlement verified">
              <span />
              <span />
              <FileCheck2 aria-hidden="true" />
              <small>VERIFIED</small>
            </div>
          </div>

          <div className="receipt-facts-new">
            <ReceiptFact
              icon={CircleDollarSign}
              label="Invoice"
              value={money(receipt.amountUsdCents)}
            />
            <ReceiptFact
              icon={Network}
              label="Provider"
              value={receipt.providerName}
            />
            <ReceiptFact
              icon={Banknote}
              label="All-in cost"
              value={`${money(receipt.totalCostUsdCents)} · ${receipt.totalCostBps} bps`}
            />
            <ReceiptFact
              icon={Clock3}
              label="Route SLA"
              value={`${receipt.settlementSeconds} seconds`}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="nexus-card timeline-card-new">
        <CardHeader>
          <div className="receipt-card-icon">
            <Activity aria-hidden="true" />
          </div>
          <div>
            <p className="label accent-label">Immutable Timeline</p>
            <CardTitle>
              <h2>Settlement Evidence</h2>
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <ol className="timeline-new">
            {receipt.timeline.map((entry, index) => (
              <li key={`${entry.state}-${entry.occurredAt}`}>
                <span className="timeline-index num">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <i aria-hidden="true">
                  <Check />
                </i>
                <div>
                  <strong>{entry.label}</strong>
                  <time dateTime={entry.occurredAt}>
                    {formatTime(entry.occurredAt)}
                  </time>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card className="nexus-card audit-card-new">
        <CardHeader>
          <div className="receipt-card-icon violet">
            <Fingerprint aria-hidden="true" />
          </div>
          <div>
            <p className="label accent-label">Audit Graph</p>
            <CardTitle>
              <h2>Server-Owned Snapshot</h2>
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="audit-route" aria-hidden="true">
            <span>
              <Landmark /> Funded
            </span>
            <i />
            <span>
              <Orbit /> Routed
            </span>
            <i />
            <span>
              <ReceiptText /> Proven
            </span>
          </div>
          <dl className="audit-list">
            <AuditRow label="Settlement" value={receipt.id} />
            <AuditRow label="Quote" value={receipt.quoteId} />
            {receipt.auditReferences.map((reference, index) => (
              <AuditRow
                key={`${reference}-${index}`}
                label={`Reference ${index + 1}`}
                value={reference}
              />
            ))}
          </dl>
          <p className="receipt-disclaimer">
            No live funds moved and no blockchain transaction hash is
            represented. This receipt proves application behavior only.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function ReceiptFact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock3;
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

function AuditRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="num" translate="no">
        {value}
      </dd>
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
  const value = Number(amount) / (currency === "MXN" ? 100 : 1_000_000);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: currency === "USDC" ? 6 : 2,
  }).format(value);
  return currency === "MXN" ? `MX$${formatted}` : `USDC ${formatted}`;
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}
