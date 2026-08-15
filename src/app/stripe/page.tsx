import type { Metadata } from "next";
import { ArrowDown, Braces, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { StripeSandboxConsole } from "@/components/StripeSandboxConsole";
import { StripeServiceMap } from "@/components/StripeServiceMap";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Stripe settlement layer — ROUTE/USDC",
  description:
    "A spatial view of authenticated Stripe sandbox objects and the stablecoin settlement architecture.",
};

export default function StripePage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="stripe-experience">
        <header className="stripe-manifesto shell">
          <div className="stripe-manifesto-copy">
            <Badge variant="outline" className="page-eyebrow stripe-badge">
              <span className="live-dot" aria-hidden="true" /> Stripe Test Mode
            </Badge>
            <p className="stripe-kicker">
              Programmable settlement infrastructure
            </p>
            <h1>
              Money should move like
              <span>information.</span>
            </h1>
            <p className="stripe-deck">
              A settlement operating system that turns buyer funding into a
              policy-locked stablecoin route—with every Stripe object exposed as
              evidence.
            </p>
          </div>
          <div className="stripe-manifesto-index" aria-label="Experience index">
            <span className="num">01 / 03</span>
            <strong>Observe the route</strong>
            <p>Authenticated sandbox data below</p>
            <ArrowDown aria-hidden="true" />
          </div>
        </header>

        <section
          className="stripe-live-stage"
          aria-labelledby="live-route-title"
        >
          <div className="shell">
            <div className="stripe-section-intro">
              <div>
                <p className="label accent-label">Live Sandbox Evidence</p>
                <h2 id="live-route-title">The Settlement Corridor</h2>
              </div>
              <p>
                Read from the authenticated Stripe test account. Simulation and
                blocked capabilities are labeled at the exact boundary.
              </p>
            </div>
            <StripeSandboxConsole />
          </div>
        </section>

        <section
          className="stripe-capability-stage shell"
          aria-labelledby="capability-title"
        >
          <div className="stripe-section-intro stripe-section-intro-wide">
            <div>
              <p className="label accent-label">13 Stripe Capabilities</p>
              <h2 id="capability-title">One system. Five layers.</h2>
            </div>
            <p>
              Funding, marketplace economics, recurring revenue, risk, and
              programmable treasury share one explicit settlement contract.
            </p>
          </div>
          <StripeServiceMap />
        </section>

        <section
          className="stripe-principles shell"
          aria-labelledby="principles-title"
        >
          <div className="stripe-principles-mark" aria-hidden="true">
            <ShieldCheck />
          </div>
          <div>
            <p className="label accent-label">The Non-Negotiables</p>
            <h2 id="principles-title">No invisible money movement.</h2>
          </div>
          <ol>
            <li>
              <span className="num">01</span> Server-owned amounts and fees
            </li>
            <li>
              <span className="num">02</span> Verified asynchronous state
            </li>
            <li>
              <span className="num">03</span> Test keys enforced at the boundary
            </li>
          </ol>
          <Button asChild variant="outline" className="stripe-code-link">
            <Link href="/developers">
              Enter the API system <Braces aria-hidden="true" />
            </Link>
          </Button>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
