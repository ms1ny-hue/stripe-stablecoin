import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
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
      "Keep the launch-corridor outcome within five minutes.",
    ],
    [
      "Minimum reliability",
      `${(DEFAULT_ROUTING_POLICY.minReliabilityBps / 100).toFixed(2)}%`,
      "Exclude providers below the historical success threshold.",
    ],
    [
      "Buyer funding",
      "ACH · USDC",
      "Allow bank debit through Financial Connections or crypto funding.",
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
      <main id="main-content" className="shell page">
        <div className="page-heading">
          <p className="label">Operator control plane</p>
          <h1>Routing policy</h1>
          <p>
            Rules are evaluated before price. A route that violates cost, speed,
            reliability, funding, or delivery constraints never reaches the
            buyer.
          </p>
        </div>
        <div className="policy-grid">
          {policies.map(([name, value, detail]) => (
            <article className="card policy-card" key={name}>
              <p className="label">{name}</p>
              <strong className="num">{value}</strong>
              <p>{detail}</p>
            </article>
          ))}
        </div>
        <section className="card policy-note">
          <span className="status status-ok">Safety invariant</span>
          <h2>No silent reroute after funding</h2>
          <p>
            Provider choice is immutable once buyer funds are confirmed. A
            failed delivery becomes an explicit failure or refund path, never an
            undisclosed provider substitution.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
