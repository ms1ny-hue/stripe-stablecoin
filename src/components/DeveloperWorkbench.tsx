"use client";

import {
  Braces,
  Check,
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  ["ACH → MXN", "Provider selected under cost and SLA policy"],
  ["USDC → USDC", "Crypto funding remains below Stripe limit"],
  ["Quote expiry", "Expired server snapshots are rejected"],
  ["Funding failure", "No delivery begins after failed funding"],
  ["Provider degradation", "Unhealthy providers leave eligibility set"],
  ["Webhook replay", "Duplicate event IDs cannot mutate twice"],
] as const;

export function DeveloperWorkbench() {
  return (
    <Tabs defaultValue="api" className="developer-workbench developer-system">
      <div className="developer-system-nav">
        <span className="label">Select a system view</span>
        <TabsList
          variant="line"
          className="developer-tabs"
          aria-label="Developer resources"
        >
          <TabsTrigger value="api">
            <Code2 aria-hidden="true" /> API
          </TabsTrigger>
          <TabsTrigger value="architecture">
            <Network aria-hidden="true" /> Architecture
          </TabsTrigger>
          <TabsTrigger value="verification">
            <FileCheck2 aria-hidden="true" /> Verification
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="api" className="developer-tab-panel">
        <div className="api-studio">
          <aside
            className="endpoint-manifest"
            aria-labelledby="endpoint-manifest-title"
          >
            <header>
              <p className="label accent-label">HTTP Surface</p>
              <h2 id="endpoint-manifest-title">The contract</h2>
              <span>7 routes · server-owned money</span>
            </header>
            <div>
              {endpoints.map(([method, endpoint, role, boundary], index) => (
                <article key={endpoint}>
                  <span className="num">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <Badge
                    variant="outline"
                    className={`method method-${method.toLowerCase()}`}
                  >
                    {method}
                  </Badge>
                  <div>
                    <code className="endpoint-code" translate="no">
                      {endpoint}
                    </code>
                    <p>{role}</p>
                  </div>
                  <small>{boundary}</small>
                </article>
              ))}
            </div>
          </aside>

          <section
            className="request-terminal"
            aria-labelledby="request-terminal-title"
          >
            <header>
              <div className="terminal-lights" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <span translate="no">route-usdc / local</span>
              <Badge variant="outline" className="stripe-badge">
                Test Mode
              </Badge>
            </header>
            <div className="terminal-body">
              <p className="label accent-label">Runnable Sequence</p>
              <h2 id="request-terminal-title">Start with a locked quote.</h2>
              <Tabs defaultValue="quote" className="request-tabs">
                <TabsList aria-label="API request examples">
                  <TabsTrigger value="quote">01 Quote</TabsTrigger>
                  <TabsTrigger value="settle">02 Settle</TabsTrigger>
                  <TabsTrigger value="fund">03 Fund</TabsTrigger>
                </TabsList>
                <CodeExample value="quote" code={quoteCurl} />
                <CodeExample value="settle" code={settlementCurl} />
                <CodeExample value="fund" code={fundingCurl} />
              </Tabs>
            </div>
          </section>
        </div>
      </TabsContent>

      <TabsContent value="architecture" className="developer-tab-panel">
        <section
          className="architecture-system"
          aria-labelledby="architecture-title"
        >
          <header>
            <p className="label accent-label">Execution Topology</p>
            <h2 id="architecture-title">Three domains. No ambiguous owner.</h2>
          </header>
          <div
            className="architecture-orbit"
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
          <div className="architecture-service-stream">
            {STRIPE_SERVICES.map((service, index) => (
              <div key={service.name}>
                <span className="num">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <strong>{service.name}</strong>
                <small>{service.status}</small>
              </div>
            ))}
          </div>
          <Button asChild variant="outline" className="architecture-cta">
            <Link href="/stripe">
              Inspect Stripe evidence <ExternalLink aria-hidden="true" />
            </Link>
          </Button>
        </section>

        <section className="state-system" aria-labelledby="state-title">
          <header>
            <div>
              <p className="label accent-label">State Machine</p>
              <h2 id="state-title">Replay-safe progression</h2>
            </div>
            <ShieldCheck aria-hidden="true" />
          </header>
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
            Failure branches stay explicit. A funded route never silently
            changes providers.
          </p>
        </section>
      </TabsContent>

      <TabsContent value="verification" className="developer-tab-panel">
        <section
          className="verification-system"
          aria-labelledby="verification-title"
        >
          <header>
            <div>
              <p className="label accent-label">Deterministic Matrix</p>
              <h2 id="verification-title">Critical branches carry proof.</h2>
            </div>
            <Badge variant="outline" className="selected-badge">
              <Check aria-hidden="true" /> 59 Tests Passing
            </Badge>
          </header>
          <div className="verification-ledger">
            {scenarios.map(([scenario, invariant], index) => (
              <article key={scenario}>
                <span className="num">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <strong>{scenario}</strong>
                <p>{invariant}</p>
                <span className="verification-pass">
                  <Check aria-hidden="true" /> Pass
                </span>
              </article>
            ))}
          </div>
          <div className="verification-boundaries">
            <div>
              <Webhook aria-hidden="true" />
              <span>
                <strong>Webhook Integrity</strong>
                <p>Raw-body signature verification with replay protection.</p>
              </span>
            </div>
            <div>
              <DatabaseZap aria-hidden="true" />
              <span>
                <strong>Production Gate</strong>
                <p>
                  Durable quote and replay stores before horizontal scaling.
                </p>
              </span>
            </div>
          </div>
        </section>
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
    <div className="architecture-orbit-node">
      <Icon aria-hidden="true" />
      <span>{eyebrow}</span>
      <strong>{title}</strong>
      <p>{detail}</p>
    </div>
  );
}
