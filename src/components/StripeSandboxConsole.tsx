"use client";

import {
  ArrowRight,
  Banknote,
  Boxes,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  ExternalLink,
  RefreshCw,
  ServerCog,
  UserRound,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

  return (
    <div className="sandbox-console">
      <div className="sandbox-statusbar">
        <div>
          <Badge variant="outline" className="stripe-badge">
            <span className="live-dot" aria-hidden="true" /> Authenticated
            Sandbox
          </Badge>
          <span className="num" translate="no">
            {snapshot.account?.id ?? "account unavailable"}
          </span>
        </div>
        <div>
          <span>
            Synced{" "}
            <time dateTime={snapshot.fetchedAt}>
              {time(snapshot.fetchedAt)}
            </time>
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setError(undefined);
              setSnapshot(undefined);
              setRefreshKey((value) => value + 1);
            }}
          >
            <RefreshCw aria-hidden="true" /> Refresh Data
          </Button>
        </div>
      </div>

      <div className="sandbox-metrics">
        <SandboxMetric
          icon={CircleDollarSign}
          label="Available Balance"
          value={money(snapshot.balance.availableUsdCents)}
          detail={`${money(snapshot.balance.pendingUsdCents)} pending`}
        />
        <SandboxMetric
          icon={Boxes}
          label="Active Catalog"
          value={`${snapshot.catalog.products.length} product`}
          detail={`${snapshot.catalog.prices.length} recurring price`}
        />
        <SandboxMetric
          icon={WalletCards}
          label="Payment Evidence"
          value={`${snapshot.paymentIntents.length} intent`}
          detail={`${snapshot.checkoutSessions.length} Checkout session`}
        />
        <SandboxMetric
          icon={UserRound}
          label="Test Customers"
          value={String(snapshot.customers.length)}
          detail={`${snapshot.subscriptions.length} active subscriptions`}
        />
      </div>

      <Tabs defaultValue="catalog" className="sandbox-tabs">
        <TabsList variant="line" aria-label="Stripe sandbox data">
          <TabsTrigger value="catalog">Catalog</TabsTrigger>
          <TabsTrigger value="payments">Money Movement</TabsTrigger>
          <TabsTrigger value="account">Account Readiness</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog">
          <div className="sandbox-object-grid">
            <ObjectCard
              eyebrow="Stripe Product"
              title={product?.name ?? "No Product"}
              id={product?.id}
              rows={[
                ["Status", product?.active ? "Active" : "Unavailable"],
                ["Type", "Service"],
                ["Tax code", "Software as a service"],
              ]}
            />
            <ObjectCard
              eyebrow="Recurring Price"
              title={
                price?.unitAmount == null
                  ? "No Price"
                  : `${money(price.unitAmount)} / ${price.interval ?? "period"}`
              }
              id={price?.id}
              rows={[
                ["Nickname", price?.nickname ?? "—"],
                ["Currency", price?.currency.toUpperCase() ?? "—"],
                ["Tax", titleCase(price?.taxBehavior ?? "unspecified")],
              ]}
            />
          </div>
        </TabsContent>

        <TabsContent value="payments">
          <Card className="nexus-card sandbox-table-card">
            <CardHeader>
              <CardTitle>
                <h2>Latest Sandbox Objects</h2>
              </CardTitle>
              <p>Real Stripe test objects. No live money moved.</p>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Object</TableHead>
                    <TableHead>Identifier</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {snapshot.paymentIntents.map((intent) => (
                    <TableRow key={intent.id}>
                      <TableCell>PaymentIntent</TableCell>
                      <TableCell>
                        <ObjectLink
                          id={intent.id}
                          path={`payments/${intent.id}`}
                        />
                      </TableCell>
                      <TableCell>
                        {money(intent.amount)} ·{" "}
                        {intent.paymentMethodTypes.join(", ")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={intent.status} />
                      </TableCell>
                      <TableCell>{date(intent.created)}</TableCell>
                    </TableRow>
                  ))}
                  {snapshot.checkoutSessions.map((session) => (
                    <TableRow key={session.id}>
                      <TableCell>Checkout Session</TableCell>
                      <TableCell>
                        <ObjectLink
                          id={session.id}
                          path={`checkout/sessions/${session.id}`}
                        />
                      </TableCell>
                      <TableCell>{titleCase(session.mode)} commerce</TableCell>
                      <TableCell>
                        <StatusBadge status={session.status ?? "unknown"} />
                      </TableCell>
                      <TableCell>{date(session.created)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account">
          <div className="readiness-grid">
            <Readiness
              label="API Authentication"
              ready={snapshot.connected}
              detail="Test-mode secret key accepted"
            />
            <Readiness
              label="Account Details"
              ready={snapshot.account?.detailsSubmitted ?? false}
              detail={`${snapshot.account?.country ?? "—"} · ${snapshot.account?.defaultCurrency?.toUpperCase() ?? "—"}`}
            />
            <Readiness
              label="Charges"
              ready={snapshot.account?.chargesEnabled ?? false}
              detail="Platform payment capability"
            />
            <Readiness
              label="Payouts"
              ready={snapshot.account?.payoutsEnabled ?? false}
              detail="Platform payout capability"
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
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
            Open Stripe Control Plane <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function SandboxMetric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Boxes;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <Card className="nexus-card sandbox-metric">
      <CardContent>
        <Icon aria-hidden="true" />
        <span>{label}</span>
        <strong className="num">{value}</strong>
        <small>{detail}</small>
      </CardContent>
    </Card>
  );
}

function ObjectCard({
  eyebrow,
  title,
  id,
  rows,
}: {
  eyebrow: string;
  title: string;
  id?: string;
  rows: Array<[string, string]>;
}) {
  return (
    <Card className="nexus-card stripe-object-card">
      <CardHeader>
        <p className="label accent-label">{eyebrow}</p>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <code translate="no">{id ?? "No sandbox object"}</code>
      </CardHeader>
      <CardContent>
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function Readiness({
  label,
  ready,
  detail,
}: {
  label: string;
  ready: boolean;
  detail: string;
}) {
  return (
    <Card className="nexus-card readiness-card">
      <CardContent>
        <span
          className={ready ? "readiness-icon ready" : "readiness-icon blocked"}
        >
          {ready ? (
            <CheckCircle2 aria-hidden="true" />
          ) : (
            <ServerCog aria-hidden="true" />
          )}
        </span>
        <div>
          <strong>{label}</strong>
          <p>{detail}</p>
        </div>
        <Badge variant="outline">{ready ? "Ready" : "Action Required"}</Badge>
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

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className="object-status">
      {titleCase(status)}
    </Badge>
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
  }).format(cents / 100);
}

function time(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function date(unix: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(unix * 1000));
}

function titleCase(value: string): string {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
