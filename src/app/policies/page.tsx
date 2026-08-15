import type { Metadata } from "next";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEFAULT_ROUTING_POLICY } from "@/lib/marketplace/demo";

export const metadata: Metadata = {
  title: "Routing policies — ROUTE/USDC",
  description: "Explicit settlement routing constraints and controls.",
};

export default function PoliciesPage() {
  const policies = [
    [
      "Maximum all-in cost",
      `${DEFAULT_ROUTING_POLICY.maxTotalCostBps} bps`,
      "Reject routes at or above 1% of invoice value.",
    ],
    [
      "Maximum settlement SLA",
      `${DEFAULT_ROUTING_POLICY.maxSettlementSeconds}s`,
      "Only routes inside the guaranteed delivery window qualify.",
    ],
    [
      "Minimum reliability",
      `${(DEFAULT_ROUTING_POLICY.minReliabilityBps / 100).toFixed(2)}%`,
      "Exclude providers below the historical success threshold.",
    ],
    [
      "Buyer funding",
      "ACH · USDC",
      "Use verified bank funding or eligible stablecoin Checkout.",
    ],
    [
      "Supplier delivery",
      "MXN · USDC",
      "Deliver to a Mexican bank account or verified wallet.",
    ],
  ];

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page connected-page policy-page">
        <header className="connected-heading">
          <div>
            <Badge variant="outline" className="page-eyebrow">
              <ShieldCheck aria-hidden="true" /> Lifecycle 04 · Govern
            </Badge>
            <h1>
              Rules eliminate bad routes{" "}
              <span className="gradient-text">before price wins.</span>
            </h1>
            <p>
              Cost, speed, reliability, funding, and delivery constraints form
              one deterministic eligibility gate. Stripe execution can only
              begin from a server-owned quote that passes every rule.
            </p>
          </div>
          <dl className="heading-proof-grid">
            <div>
              <dt>Cost Ceiling</dt>
              <dd className="num">100 bps</dd>
            </div>
            <div>
              <dt>SLA Ceiling</dt>
              <dd className="num">60s</dd>
            </div>
            <div>
              <dt>Silent Reroutes</dt>
              <dd className="num">0</dd>
            </div>
          </dl>
        </header>

        <section aria-labelledby="policy-controls-title">
          <div className="section-title-row">
            <div>
              <p className="label accent-label">Eligibility Engine</p>
              <h2 id="policy-controls-title">Routing Controls</h2>
            </div>
            <Badge variant="outline">Server enforced</Badge>
          </div>
          <div className="policy-grid connected-card-grid">
            {policies.map(([name, value, detail], index) => (
              <Card
                className="nexus-card policy-card connected-policy"
                key={name}
              >
                <CardHeader>
                  <span className="policy-index num">0{index + 1}</span>
                  <p className="label">{name}</p>
                  <CardTitle>
                    <h2 className="num">{value}</h2>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p>{detail}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <Card className="nexus-card policy-invariant-card">
          <CardContent>
            <LockKeyhole aria-hidden="true" />
            <div>
              <Badge variant="outline" className="selected-badge">
                Safety Invariant
              </Badge>
              <h2>No silent reroute after funding.</h2>
              <p>
                Provider choice becomes immutable when buyer funds are
                confirmed. A failed delivery becomes an explicit failure or
                refund path—never an undisclosed substitution.
              </p>
            </div>
            <Button asChild className="nexus-button">
              <Link href="/settlements/new">
                Route a Policy-Protected Invoice{" "}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
