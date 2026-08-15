import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Product brief — ROUTE/USDC",
  description:
    "Market wedge, commercial model, regulatory posture, and rollout plan.",
};

export default function BriefPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page">
        <article className="brief">
          <p className="label" style={{ color: "var(--iris-bright)" }}>
            Product brief
          </p>
          <h1>ROUTE/USDC: invisible treasury routing for supplier invoices</h1>
          <p className="lead">
            The launch wedge is US businesses paying Mexican suppliers:
            high-frequency operational pain, material FX leakage, slow wires,
            and a clear buyer willing to pay for certainty.
          </p>
          <H2>The product</H2>
          <P>
            A buyer states an invoice outcome. ROUTE/USDC compares eligible
            provider routes and returns one guarantee: amount delivered, total
            cost, provider, and SLA. The first test-mode target is a $25,000
            invoice settled in under 60 seconds at less than 1% total cost.
          </P>
          <H2>Why this wedge</H2>
          <P>
            Cross-border supplier payments combine urgent cash-flow needs with
            fragmented bank, FX, and crypto infrastructure. Starting with one
            corridor produces enough repetition to tune policy, reconciliation,
            and exception handling before adding countries.
          </P>
          <H2>Commercial model</H2>
          <ul>
            <li>
              <B>Buyer subscription.</B> Recurring access to routing policy,
              approval controls, reconciliation, and reporting.
            </li>
            <li>
              <B>Per-settlement fee.</B> A 15-basis-point platform fee aligned
              with routed volume.
            </li>
            <li>
              <B>No hidden spread.</B> Provider, platform, and network costs
              remain separate in the quote snapshot.
            </li>
          </ul>
          <H2>Regulatory posture</H2>
          <P>
            The selected licensed provider is settlement principal. It accepts
            buyer funds and delivers to the supplier. ROUTE/USDC is a software
            orchestration layer and does not claim custody, money transmission,
            or preview product access.
          </P>
          <H2>Stripe strategy</H2>
          <P>
            The executable layer is designed around Connect Accounts v2,
            Checkout, Financial Connections, Crypto, direct charges and
            application fees, Radar, Billing, Tax, verified webhooks, and
            reports. Stablecoin Financial Accounts, Outbound Payments/Transfers
            v2, and stablecoin-backed Issuing remain preview-gated adapters.
          </P>
          <H2>What is working now</H2>
          <P>
            Provider quotes, integer-money fees, policy selection, immutable
            quote snapshots, the settlement state graph, replay-safe
            identifiers, APIs, operator views, and buyer receipts are working
            deterministically. Public feeds can supply FX, USDC, and Base gas;
            provider execution is explicitly simulated.
          </P>
          <H2>Rollout</H2>
          <ol>
            <li>
              Prove the six deterministic test scenarios and operator evidence.
            </li>
            <li>
              Connect Stripe sandbox funding, marketplace revenue,
              subscriptions, risk, and webhooks.
            </li>
            <li>
              Replace simulated provider adapters only after contracts,
              licensing scope, and preview access are confirmed.
            </li>
          </ol>
          <div className="hero-actions">
            <Link className="button button-primary" href="/settlements/new">
              Run the scenario
            </Link>
            <Link className="button" href="/developers">
              Developer evidence
            </Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
function H2({ children }: { children: React.ReactNode }) {
  return <h2>{children}</h2>;
}
function P({ children }: { children: React.ReactNode }) {
  return <p>{children}</p>;
}
function B({ children }: { children: React.ReactNode }) {
  return <strong>{children}</strong>;
}
