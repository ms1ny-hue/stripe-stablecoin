import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Developers — ROUTE/USDC",
  description:
    "Settlement router API, state graph, scenarios, and Stripe architecture.",
};

const quoteCurl = `curl -X POST http://localhost:3000/api/quotes \\
  -H 'content-type: application/json' \\
  -d '{"invoiceReference":"INV-2048","supplierName":"Luma Components SA de CV","amountUsd":"25000.00","fundingRail":"ach","deliveryCurrency":"MXN"}'`;
const settlementCurl = `curl -X POST http://localhost:3000/api/settlements \\
  -H 'content-type: application/json' \\
  -d '{"quoteId":"<selected.id>"}'`;

export default function DevelopersPage() {
  const services = [
    [
      "Connect Accounts v2",
      "Provider onboarding, capabilities, and provider-of-record identity",
      "adapter implemented",
    ],
    [
      "Checkout + Financial Connections",
      "On-session ACH funding and verified bank ownership",
      "adapter implemented",
    ],
    [
      "Crypto payment method",
      "USDC buyer funding up to Stripe's current $10,000 transaction limit",
      "adapter implemented",
    ],
    [
      "Connect direct charges + application fees",
      "Provider principal with transparent marketplace revenue",
      "adapter implemented",
    ],
    [
      "Radar",
      "Risk evaluation for eligible Checkout and Billing payments",
      "adapter implemented",
    ],
    [
      "Billing + Tax",
      "$499/month buyer subscription with automatic tax",
      "sandbox configured",
    ],
    [
      "Verified webhooks + Reports",
      "Async ACH state, replay protection, reconciliation evidence",
      "adapter implemented",
    ],
    [
      "Stablecoin Financial Accounts v2",
      "Embedded balances and outbound settlement",
      "preview-gated",
    ],
    [
      "Outbound Payments / Transfers v2",
      "Provider payout execution",
      "preview-gated",
    ],
    [
      "Stablecoin-backed Issuing",
      "Working-capital cards for eligible businesses",
      "preview-gated",
    ],
  ];
  const scenarios = [
    "ACH → MXN happy path",
    "USDC → USDC happy path",
    "Quote expiry",
    "Funding failure",
    "Provider degradation",
    "Webhook replay",
  ];
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page">
        <div className="page-heading">
          <p className="label">Developer evidence</p>
          <h1>Deterministic core, Stripe-ready boundary</h1>
          <p>
            The application owns quoting, policy, state, and reconciliation.
            Stripe adapters execute eligible funding and platform commerce
            without leaking provider-specific behavior into the domain.
          </p>
        </div>
        <div className="developer-grid">
          <section className="card code-card">
            <p className="label">POST /api/quotes</p>
            <h2>Request a server-owned quote</h2>
            <pre>
              <code>{quoteCurl}</code>
            </pre>
          </section>
          <section className="card code-card">
            <p className="label">POST /api/settlements</p>
            <h2>Execute the locked route</h2>
            <pre>
              <code>{settlementCurl}</code>
            </pre>
          </section>
        </div>
        <section className="card state-card">
          <p className="label">Stripe endpoints</p>
          <h2>Test-mode execution boundary</h2>
          <p className="num state-line">
            POST /api/stripe/providers · /api/stripe/funding-session ·
            /api/stripe/subscription · /api/webhooks/stripe
          </p>
          <p>
            All amounts and fees originate from server-owned quote snapshots.
            Live keys are rejected. Provider onboarding uses Accounts v2;
            Connect activation is required on the Stripe account before it can
            run.
          </p>
        </section>
        <section className="card state-card">
          <p className="label">State machine</p>
          <h2>Explicit, replay-safe progression</h2>
          <p className="num state-line">
            draft → quoting → route_locked → funding_pending → funded →
            delivery_pending → delivered → reconciled
          </p>
          <p>
            Failure branches are explicit: funding_failed, delivery_failed,
            refunded, and cancelled. Deterministic idempotency keys protect
            every mutation.
          </p>
        </section>
        <section className="card service-card">
          <p className="label">Stripe service map</p>
          <h2>Broad surface, disciplined roles</h2>
          <div className="service-table">
            {services.map(([service, role, phase]) => (
              <div key={service}>
                <strong>{service}</strong>
                <span>{role}</span>
                <em className="status">{phase}</em>
              </div>
            ))}
          </div>
          <p className="fine-print">
            Stripe stablecoin Connect payouts are private preview and currently
            exclude company recipients, so B2B supplier delivery remains a
            simulated provider adapter.
          </p>
        </section>
        <section className="card scenario-card">
          <p className="label">Verification matrix</p>
          <h2>Six deterministic scenarios</h2>
          <ol>
            {scenarios.map((scenario, index) => (
              <li key={scenario}>
                <span className="num">0{index + 1}</span>
                {scenario}
              </li>
            ))}
          </ol>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
