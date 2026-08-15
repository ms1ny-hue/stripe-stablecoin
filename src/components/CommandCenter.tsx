import {
  Activity,
  ArrowRight,
  CircleDollarSign,
  Clock3,
  Gauge,
  Network,
  Plus,
  Radar,
  Route,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StripeSandboxConsole } from "@/components/StripeSandboxConsole";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DASHBOARD_SUMMARY, DEMO_SETTLEMENTS } from "@/lib/marketplace/demo";

const metricIcons = [CircleDollarSign, Activity, Gauge, Clock3];

export function CommandCenter() {
  const metrics = [
    ["Routed volume", usd(DASHBOARD_SUMMARY.routedVolumeUsdCents), "+24.8%"],
    ["Settlements", String(DASHBOARD_SUMMARY.settlements), "100% reconciled"],
    [
      "Average cost",
      `${DASHBOARD_SUMMARY.averageCostBps} bps`,
      "27 bps headroom",
    ],
    [
      "Median settlement",
      `${DASHBOARD_SUMMARY.medianSettlementSeconds}s`,
      "18s inside SLA",
    ],
  ];

  return (
    <div className="stack-lg">
      <div className="section-title-row command-section-title">
        <div>
          <p className="label accent-label">Scenario Telemetry</p>
          <h2>Settlement Operations</h2>
          <p>
            Deterministic launch-corridor data, clearly separated from Stripe
            sandbox objects.
          </p>
        </div>
        <Badge variant="outline">Simulated provider execution</Badge>
      </div>
      <div className="metric-grid">
        {metrics.map(([label, value, signal], index) => {
          const Icon = metricIcons[index];
          return (
            <Card
              className={`nexus-card metric-card metric-accent-${index + 1}`}
              key={label}
            >
              <CardContent className="metric-content">
                <div className="metric-icon">
                  <Icon aria-hidden="true" />
                </div>
                <div>
                  <p className="label">{label}</p>
                  <p className="num metric-value">{value}</p>
                </div>
                <span className="metric-signal">{signal}</span>
                <div className="metric-spark" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="control-plane-grid">
        <StripeSandboxConsole compact />
        <div className="network-overview nexus-card">
          <div>
            <Radar aria-hidden="true" />
            <span>
              <small>Simulated provider mesh</small>
              <strong>3 eligible execution routes</strong>
            </span>
          </div>
          <div className="overview-line" aria-hidden="true">
            <span />
            <i />
            <span />
          </div>
          <div className="overview-nodes">
            <span>
              <i className="live-dot" /> Atlas
            </span>
            <span>
              <i className="live-dot" /> Norte
            </span>
            <span>
              <i className="live-dot" /> Quanta
            </span>
          </div>
          <Badge variant="outline" className="selected-badge">
            <ShieldCheck aria-hidden="true" /> 3 / 3 healthy
          </Badge>
        </div>
      </div>

      <div className="dashboard-grid">
        <Card className="nexus-card table-card">
          <CardHeader className="dashboard-card-header">
            <div>
              <p className="label accent-label">Settlement Ledger</p>
              <CardTitle>
                <h2 id="recent-title">Recent Activity</h2>
              </CardTitle>
            </div>
            <Button asChild className="nexus-button" size="lg">
              <Link href="/settlements/new">
                <Plus aria-hidden="true" /> New Settlement
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="ledger-content">
            <Table aria-labelledby="recent-title">
              <TableCaption className="sr-only">
                Recent test-mode settlements
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Provider route</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {DEMO_SETTLEMENTS.map((settlement) => (
                  <TableRow key={settlement.id}>
                    <TableCell>
                      <Link
                        className="ledger-link ring"
                        href={`/settlements/${settlement.id}`}
                      >
                        <Route aria-hidden="true" />{" "}
                        {settlement.invoiceReference}
                      </Link>
                    </TableCell>
                    <TableCell>{settlement.supplierName}</TableCell>
                    <TableCell className="num">
                      {usd(settlement.amountUsdCents)}
                    </TableCell>
                    <TableCell>
                      <span className="provider-cell">
                        <Network aria-hidden="true" />
                        {settlement.providerName}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="selected-badge">
                        <span className="live-dot" aria-hidden="true" />{" "}
                        Reconciled
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="nexus-card health-card-new">
          <CardHeader>
            <div className="health-orbit">
              <Sparkles aria-hidden="true" />
            </div>
            <p className="label accent-label">Routing Intelligence</p>
            <CardTitle>
              <h2>Corridor Health</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <HealthRow label="Launch corridor" value="US → MX" />
            <HealthRow label="Cost policy" value="< 1.00%" />
            <HealthRow label="Target SLA" value="< 60s" />
            <HealthRow label="Execution" value="Simulated" />
            <div className="health-score">
              <div className="score-ring">
                <span className="num">98</span>
                <small>/ 100</small>
              </div>
              <p>
                <strong>Optimal corridor</strong>
                <span>
                  Live FX, USDC, and Base gas inputs are within policy bands.
                </span>
              </p>
            </div>
            <Button asChild variant="outline" className="health-link">
              <Link href="/providers">
                Inspect provider mesh <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function HealthRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="health-row-new">
      <span>{label}</span>
      <strong className="num">{value}</strong>
    </div>
  );
}

function usd(cents: bigint): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(cents) / 100);
}
