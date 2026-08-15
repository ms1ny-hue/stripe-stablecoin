"use client";

import {
  ArrowRight,
  Banknote,
  Boxes,
  Check,
  Clock3,
  ExternalLink,
  RefreshCw,
  ServerCog,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { StripeSandboxSnapshot } from "@/lib/stripe-sandbox-types";

export function StripeSandboxConsole({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [snapshot, setSnapshot] = useState<StripeSandboxSnapshot>();
  const [error, setError] = useState<string>();
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/stripe/sandbox", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json()) as StripeSandboxSnapshot;
        if (!response.ok || !data.connected) {
          throw new Error(data.error ?? "Stripe sandbox is unavailable.");
        }
        setSnapshot(data);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Stripe sandbox is unavailable.",
          );
        }
      });
    return () => controller.abort();
  }, [refreshKey]);

  if (error) {
    return (
      <Alert variant="destructive" className="sandbox-alert">
        <ServerCog aria-hidden="true" />
        <AlertTitle>Stripe Sandbox Disconnected</AlertTitle>
        <AlertDescription>
          {error} Add a test-mode key, then refresh this panel.
        </AlertDescription>
      </Alert>
    );
  }

  if (!snapshot) return <SandboxSkeleton compact={compact} />;
  if (compact) return <CompactSandbox snapshot={snapshot} />;

  const product = snapshot.catalog.products[0];
  const price = snapshot.catalog.prices[0];
  const intent = snapshot.paymentIntents[0];
  const checkout = snapshot.checkoutSessions[0];
  const customer = snapshot.customers[0];

  return (
    <div className="sandbox-console stripe-evidence-field">
      <div className="sandbox-statusbar">
        <div>
          <Badge variant="outline" className="stripe-badge">
            <span className="live-dot" aria-hidden="true" /> Authenticated
          </Badge>
          <span className="num" translate="no">
            {snapshot.account?.id ?? "account unavailable"}
          </span>
        </div>
        <div>
          <span>
            Read at{" "}
            <time dateTime={snapshot.fetchedAt}>
              {time(snapshot.fetchedAt)}
            </time>
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setError(undefined);
              setSnapshot(undefined);
              setRefreshKey((value) => value + 1);
            }}
          >
            <RefreshCw aria-hidden="true" /> Refresh Evidence
          </Button>
        </div>
      </div>

      <Tabs defaultValue="flow" className="sandbox-tabs evidence-tabs">
        <TabsList variant="line" aria-label="Stripe evidence views">
          <TabsTrigger value="flow">Route</TabsTrigger>
          <TabsTrigger value="objects">Stripe Objects</TabsTrigger>
          <TabsTrigger value="readiness">Capability Gates</TabsTrigger>
        </TabsList>

        <TabsContent value="flow" className="evidence-panel">
          <div className="settlement-corridor">
            <div className="corridor-legend">
              <span>Authenticated Stripe object</span>
              <span>Policy boundary</span>
              <span>Simulated execution</span>
            </div>
            <div className="corridor-route">
              <article className="corridor-node corridor-origin">
                <span className="corridor-node-index num">01</span>
                <p>Buyer Funding</p>
                <strong>{intent ? money(intent.amount) : "No intent"}</strong>
                <small>
                  {intent?.paymentMethodTypes.join(" + ") ?? "Awaiting rail"}
                </small>
                {intent ? (
                  <ObjectLink id={intent.id} path={`payments/${intent.id}`} />
                ) : (
                  <code>No PaymentIntent</code>
                )}
              </article>

              <div
                className="corridor-segment corridor-segment-in"
                aria-hidden="true"
              >
                <span />
                <i />
              </div>

              <article className="stripe-core-node">
                <span className="stripe-core-halo" aria-hidden="true" />
                <div className="stripe-core-symbol" aria-hidden="true">
                  S
                </div>
                <p>Stripe Control Plane</p>
                <strong>Fund · Risk · Monetize</strong>
                <code translate="no">{snapshot.account?.id ?? "—"}</code>
              </article>

              <div
                className="corridor-segment corridor-segment-out"
                aria-hidden="true"
              >
                <span />
                <i />
              </div>

              <article className="corridor-node corridor-destination">
                <span className="corridor-node-index num">03</span>
                <p>Supplier Delivery</p>
                <strong>MXN / USDC</strong>
                <small>Policy-selected provider</small>
                <Badge variant="outline" className="simulation-badge">
                  Simulation Boundary
                </Badge>
              </article>
            </div>

            <div className="corridor-policy">
              <span className="corridor-node-index num">02</span>
              <div>
                <p>ROUTE policy engine</p>
                <strong>Quote locked before funding</strong>
              </div>
              <span>Amount · fee · provider · expiry</span>
            </div>

            <div className="corridor-evidence">
              <EvidenceDatum
                label="Platform Balance"
                value={`${money(snapshot.balance.availableUsdCents)} available · ${money(snapshot.balance.pendingUsdCents)} pending`}
                id={snapshot.account?.id}
                path="balance/overview"
              />
              <EvidenceDatum
                label="Catalog"
                value={product?.name ?? "No product"}
                id={product?.id}
                path={product ? `products/${product.id}` : undefined}
              />
              <EvidenceDatum
                label="Recurring Revenue"
                value={
                  price?.unitAmount == null
                    ? "No price"
                    : `${money(price.unitAmount)} / ${price.interval ?? "period"}`
                }
                id={price?.id}
                path={price ? `prices/${price.id}` : undefined}
              />
              <EvidenceDatum
                label="Checkout"
                value={
                  checkout
                    ? `${titleCase(checkout.mode)} · ${titleCase(checkout.status ?? "unknown")}`
                    : "No session"
                }
                id={checkout?.id}
                path={checkout ? `checkout/sessions/${checkout.id}` : undefined}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="objects" className="evidence-panel">
          <div className="object-ledger">
            <header>
              <span className="label accent-label">
                Authenticated Object Index
              </span>
              <p>Open any identifier in Stripe Dashboard test mode.</p>
            </header>
            <LedgerRow
              index="01"
              type="PaymentIntent"
              value={intent ? money(intent.amount) : "—"}
              status={intent?.status ?? "Unavailable"}
              id={intent?.id}
              path={intent ? `payments/${intent.id}` : undefined}
            />
            <LedgerRow
              index="02"
              type="Product"
              value={product?.name ?? "—"}
              status={product?.active ? "Active" : "Unavailable"}
              id={product?.id}
              path={product ? `products/${product.id}` : undefined}
            />
            <LedgerRow
              index="03"
              type="Price"
              value={price?.unitAmount == null ? "—" : money(price.unitAmount)}
              status={price?.active ? "Active" : "Unavailable"}
              id={price?.id}
              path={price ? `prices/${price.id}` : undefined}
            />
            <LedgerRow
              index="04"
              type="Checkout Session"
              value={checkout ? titleCase(checkout.mode) : "—"}
              status={checkout?.status ?? "Unavailable"}
              id={checkout?.id}
              path={checkout ? `checkout/sessions/${checkout.id}` : undefined}
            />
            <LedgerRow
              index="05"
              type="Customer"
              value={customer?.name ?? customer?.email ?? "Test customer"}
              status="Test Mode"
              id={customer?.id}
              path={customer ? `customers/${customer.id}` : undefined}
            />
          </div>
        </TabsContent>

        <TabsContent value="readiness" className="evidence-panel">
          <div className="capability-gates">
            <Gate
              index="01"
              title="API Authentication"
              detail="Test-mode secret key accepted"
              ready={snapshot.connected}
            />
            <Gate
              index="02"
              title="Account Details"
              detail={`${snapshot.account?.country ?? "—"} · ${snapshot.account?.defaultCurrency?.toUpperCase() ?? "—"}`}
              ready={snapshot.account?.detailsSubmitted ?? false}
            />
            <Gate
              index="03"
              title="Platform Charges"
              detail="Required for marketplace payment execution"
              ready={snapshot.account?.chargesEnabled ?? false}
            />
            <Gate
              index="04"
              title="Platform Payouts"
              detail="Required for provider delivery execution"
              ready={snapshot.account?.payoutsEnabled ?? false}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EvidenceDatum({
  label,
  value,
  id,
  path,
}: {
  label: string;
  value: string;
  id?: string;
  path?: string;
}) {
  return (
    <article>
      <span>{label}</span>
      <strong>{value}</strong>
      {id && path ? (
        <ObjectLink id={id} path={path} />
      ) : (
        <code>Unavailable</code>
      )}
    </article>
  );
}

function LedgerRow({
  index,
  type,
  value,
  status,
  id,
  path,
}: {
  index: string;
  type: string;
  value: string;
  status: string;
  id?: string;
  path?: string;
}) {
  return (
    <article>
      <span className="num">{index}</span>
      <div>
        <small>{type}</small>
        <strong>{value}</strong>
      </div>
      <Badge variant="outline">{titleCase(status)}</Badge>
      {id && path ? (
        <ObjectLink id={id} path={path} />
      ) : (
        <code>Unavailable</code>
      )}
    </article>
  );
}

function Gate({
  index,
  title,
  detail,
  ready,
}: {
  index: string;
  title: string;
  detail: string;
  ready: boolean;
}) {
  return (
    <article className={ready ? "gate-ready" : "gate-blocked"}>
      <span className="num">{index}</span>
      <span className="gate-icon">
        {ready ? (
          <Check aria-hidden="true" />
        ) : (
          <ShieldAlert aria-hidden="true" />
        )}
      </span>
      <div>
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>
      <Badge variant="outline">{ready ? "Open" : "Action Required"}</Badge>
    </article>
  );
}

function CompactSandbox({ snapshot }: { snapshot: StripeSandboxSnapshot }) {
  const product = snapshot.catalog.products[0];
  const price = snapshot.catalog.prices[0];
  const intent = snapshot.paymentIntents[0];

  return (
    <Card className="nexus-card compact-sandbox-card">
      <CardHeader>
        <div>
          <p className="label accent-label">Stripe Sandbox</p>
          <CardTitle>
            <h2>Real Objects, Connected</h2>
          </CardTitle>
        </div>
        <Badge variant="outline" className="stripe-badge">
          <span className="live-dot" aria-hidden="true" /> Authenticated
        </Badge>
      </CardHeader>
      <CardContent>
        <div className="compact-object-row">
          <span>
            <Boxes aria-hidden="true" /> Catalog
          </span>
          <strong>{product?.name ?? "No product"}</strong>
          <code translate="no">{product?.id ?? "—"}</code>
        </div>
        <div className="compact-object-row">
          <span>
            <Banknote aria-hidden="true" /> Billing
          </span>
          <strong>
            {price?.unitAmount == null
              ? "No price"
              : `${money(price.unitAmount)}/month`}
          </strong>
          <code translate="no">{price?.id ?? "—"}</code>
        </div>
        <div className="compact-object-row">
          <span>
            <Clock3 aria-hidden="true" /> Latest Intent
          </span>
          <strong>{intent ? money(intent.amount) : "No intent"}</strong>
          <code translate="no">{intent?.id ?? "—"}</code>
        </div>
        <Button asChild variant="outline" className="sandbox-link">
          <Link href="/stripe">
            Enter the settlement layer <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function ObjectLink({ id, path }: { id: string; path: string }) {
  return (
    <a
      className="stripe-object-link num ring"
      href={`https://dashboard.stripe.com/test/${path}`}
      target="_blank"
      rel="noreferrer"
      translate="no"
    >
      {id} <ExternalLink aria-hidden="true" />
    </a>
  );
}

function SandboxSkeleton({ compact }: { compact: boolean }) {
  return (
    <Card className="nexus-card sandbox-loading" aria-live="polite">
      <CardContent>
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-10 w-full" />
        {!compact && <Skeleton className="h-56 w-full" />}
        <span className="sr-only">Loading Stripe sandbox data…</span>
      </CardContent>
    </Card>
  );
}

function money(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function time(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function titleCase(value: string): string {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
