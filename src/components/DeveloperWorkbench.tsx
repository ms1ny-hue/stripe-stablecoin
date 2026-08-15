"use client";

import {
  Braces,
  CheckCircle2,
  CircleDollarSign,
  Code2,
  DatabaseZap,
  ExternalLink,
  FileCheck2,
  Network,
  Route,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { STRIPE_SERVICES } from "@/lib/stripe-services";

const endpoints = [
  [
    "POST",
    "/api/quotes",
    "Score providers and lock a server-owned quote",
    "Core",
  ],
  [
    "POST",
    "/api/settlements",
    "Execute one immutable route idempotently",
    "Core",
  ],
  [
    "POST",
    "/api/stripe/funding-session",
    "Create ACH or eligible USDC Checkout",
    "Stripe",
  ],
  [
    "POST",
    "/api/stripe/subscription",
    "Create Billing + Tax Checkout",
    "Stripe",
  ],
  ["POST", "/api/stripe/providers", "Create Accounts v2 onboarding", "Stripe"],
  [
    "GET",
    "/api/stripe/sandbox",
    "Read safe sandbox account and object evidence",
    "Stripe",
  ],
  [
    "POST",
    "/api/webhooks/stripe",
    "Verify and map asynchronous Stripe events",
    "Stripe",
  ],
] as const;

const quoteCurl = `curl -X POST http://localhost:3000/api/quotes \\
  -H 'content-type: application/json' \\
  -H 'x-request-id: demo-inv-2048' \\
  -d '{
    "invoiceReference": "INV-2048",
    "supplierName": "Luma Components SA de CV",
    "amountUsd": "25000.00",
    "fundingRail": "ach",
    "deliveryCurrency": "MXN"
  }'`;

const settlementCurl = `curl -X POST http://localhost:3000/api/settlements \\
  -H 'content-type: application/json' \\
  -H 'idempotency-key: settle-inv-2048-v1' \\
  -d '{ "quoteId": "<selected_quote_id>" }'`;

const fundingCurl = `curl -X POST http://localhost:3000/api/stripe/funding-session \\
  -H 'content-type: application/json' \\
  -d '{ "quoteId": "<selected_quote_id>" }'`;

const stateSteps = [
  "draft",
  "quoting",
  "route_locked",
  "funding_pending",
  "funded",
  "delivery_pending",
  "delivered",
  "reconciled",
];

const scenarios = [
  ["ACH → MXN", "Provider selected under cost and SLA policy", "Passing"],
  ["USDC → USDC", "Crypto funding remains below Stripe limit", "Passing"],
  ["Quote expiry", "Expired server snapshots are rejected", "Passing"],
  ["Funding failure", "Explicit failed state; no delivery begins", "Passing"],
  [
    "Provider degradation",
    "Unhealthy providers leave eligibility set",
    "Passing",
  ],
  ["Webhook replay", "Duplicate event IDs cannot mutate twice", "Passing"],
] as const;

export function DeveloperWorkbench() {
  return (
    <Tabs defaultValue="api" className="developer-workbench">
      <TabsList
        variant="line"
        className="developer-tabs"
        aria-label="Developer resources"
      >
        <TabsTrigger value="api">
          <Code2 aria-hidden="true" /> API Reference
        </TabsTrigger>
        <TabsTrigger value="architecture">
          <Network aria-hidden="true" /> Architecture
        </TabsTrigger>
        <TabsTrigger value="verification">
          <FileCheck2 aria-hidden="true" /> Verification
        </TabsTrigger>
      </TabsList>

      <TabsContent value="api" className="developer-tab-panel">
        <Card className="nexus-card endpoint-directory">
          <CardHeader>
            <div>
              <p className="label accent-label">HTTP Surface</p>
              <CardTitle>
                <h2>One Contract From Quote to Evidence</h2>
              </CardTitle>
            </div>
            <Badge variant="outline">7 endpoints</Badge>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Method</TableHead>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>Responsibility</TableHead>
                  <TableHead>Boundary</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {endpoints.map(([method, endpoint, role, boundary]) => (
                  <TableRow key={endpoint}>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`method method-${method.toLowerCase()}`}
                      >
                        {method}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <code className="endpoint-code" translate="no">
                        {endpoint}
                      </code>
                    </TableCell>
                    <TableCell>{role}</TableCell>
                    <TableCell>{boundary}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="nexus-card code-workbench">
          <CardHeader>
            <div>
              <p className="label accent-label">Runnable Requests</p>
              <CardTitle>
                <h2>Start With a Server-Owned Quote</h2>
              </CardTitle>
            </div>
            <Badge variant="outline" className="stripe-badge">
              Local test mode
            </Badge>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="quote" className="request-tabs">
              <TabsList aria-label="API request examples">
                <TabsTrigger value="quote">1. Quote</TabsTrigger>
                <TabsTrigger value="settle">2. Settle</TabsTrigger>
                <TabsTrigger value="fund">3. Fund With Stripe</TabsTrigger>
              </TabsList>
              <CodeExample value="quote" code={quoteCurl} />
              <CodeExample value="settle" code={settlementCurl} />
              <CodeExample value="fund" code={fundingCurl} />
            </Tabs>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="architecture" className="developer-tab-panel">
        <Card className="nexus-card architecture-card">
          <CardHeader>
            <div>
              <p className="label accent-label">Execution Topology</p>
              <CardTitle>
                <h2>Clear Ownership at Every Boundary</h2>
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div
              className="architecture-flow"
              aria-label="Settlement architecture"
            >
              <ArchitectureNode
                icon={Braces}
                eyebrow="Domain Core"
                title="Quote + Policy"
                detail="Integer money, eligibility, score, immutable snapshot"
              />
              <span aria-hidden="true">→</span>
              <ArchitectureNode
                icon={CircleDollarSign}
                eyebrow="Stripe Boundary"
                title="Fund + Monetize"
                detail="Checkout, Connect, Billing, Tax, Radar, webhooks"
              />
              <span aria-hidden="true">→</span>
              <ArchitectureNode
                icon={Route}
                eyebrow="Provider Boundary"
                title="Deliver + Prove"
                detail="Licensed principal adapter and reconciliation evidence"
              />
            </div>
            <div className="service-chip-grid">
              {STRIPE_SERVICES.map((service) => (
                <div key={service.name}>
                  <span>{service.phase}</span>
                  <strong>{service.name}</strong>
                  <small>{service.status}</small>
                </div>
              ))}
            </div>
            <Button asChild className="nexus-button architecture-cta">
              <Link href="/stripe">
                Inspect Live Sandbox Evidence{" "}
                <ExternalLink aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="nexus-card state-machine-card">
          <CardHeader>
            <div>
              <p className="label accent-label">State Machine</p>
              <CardTitle>
                <h2>Replay-Safe Progression</h2>
              </CardTitle>
            </div>
            <ShieldCheck aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <ol className="state-machine-rail">
              {stateSteps.map((step, index) => (
                <li key={step}>
                  <span className="num">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <code>{step}</code>
                </li>
              ))}
            </ol>
            <p>
              Failure branches remain explicit: funding_failed, delivery_failed,
              refunded, and cancelled. A funded route never silently changes
              providers.
            </p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="verification" className="developer-tab-panel">
        <Card className="nexus-card verification-card">
          <CardHeader>
            <div>
              <p className="label accent-label">Deterministic Matrix</p>
              <CardTitle>
                <h2>Every Critical Branch Has Evidence</h2>
              </CardTitle>
            </div>
            <Badge variant="outline" className="selected-badge">
              <CheckCircle2 aria-hidden="true" /> 58 tests passing
            </Badge>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Scenario</TableHead>
                  <TableHead>Invariant</TableHead>
                  <TableHead>Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scenarios.map(([scenario, invariant, result]) => (
                  <TableRow key={scenario}>
                    <TableCell>{scenario}</TableCell>
                    <TableCell>{invariant}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="selected-badge">
                        {result}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card className="nexus-card webhook-card">
          <CardContent>
            <Webhook aria-hidden="true" />
            <div>
              <strong>Webhook Integrity</strong>
              <p>
                Raw-body signature verification and in-process replay protection
                are implemented.
              </p>
            </div>
            <DatabaseZap aria-hidden="true" />
            <div>
              <strong>Production Gate</strong>
              <p>
                Move quote and replay stores to durable infrastructure before
                horizontal scaling.
              </p>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

function CodeExample({ value, code }: { value: string; code: string }) {
  return (
    <TabsContent value={value} className="code-example">
      <ScrollArea className="code-scroll">
        <pre>
          <code>{code}</code>
        </pre>
      </ScrollArea>
    </TabsContent>
  );
}

function ArchitectureNode({
  icon: Icon,
  eyebrow,
  title,
  detail,
}: {
  icon: typeof Braces;
  eyebrow: string;
  title: string;
  detail: string;
}) {
  return (
    <div>
      <Icon aria-hidden="true" />
      <span>{eyebrow}</span>
      <strong>{title}</strong>
      <p>{detail}</p>
    </div>
  );
}
