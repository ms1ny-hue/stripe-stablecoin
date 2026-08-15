import type { Metadata } from "next";
import { Boxes, CircleDollarSign, ShieldCheck, Webhook } from "lucide-react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { StripeSandboxConsole } from "@/components/StripeSandboxConsole";
import { StripeServiceMap } from "@/components/StripeServiceMap";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Stripe sandbox — ROUTE/USDC",
  description:
    "Authenticated Stripe test data, service architecture, and capability readiness.",
};

export default function StripePage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page connected-page stripe-page">
        <header className="connected-heading">
          <div>
            <Badge variant="outline" className="page-eyebrow stripe-badge">
              <span className="live-dot" aria-hidden="true" /> Stripe Test Mode
            </Badge>
            <h1>
              The Stripe layer is{" "}
              <span className="gradient-text">visible and inspectable.</span>
            </h1>
            <p>
              This control plane reads safe data directly from the authenticated
              sandbox. It separates real Stripe objects from implemented
              adapters, Connect blockers, and preview-gated capabilities.
            </p>
          </div>
          <div className="stripe-hero-orbit" aria-hidden="true">
            <span />
            <span />
            <span />
            <strong>S</strong>
          </div>
        </header>

        <section aria-labelledby="sandbox-data-title">
          <div className="section-title-row">
            <div>
              <p className="label accent-label">Authenticated Evidence</p>
              <h2 id="sandbox-data-title">Sandbox Objects</h2>
            </div>
            <Badge variant="outline">No live money</Badge>
          </div>
          <StripeSandboxConsole />
        </section>

        <section
          className="stripe-service-section"
          aria-labelledby="service-map-title"
        >
          <div className="section-title-row">
            <div>
              <p className="label accent-label">Integration Architecture</p>
              <h2 id="service-map-title">Stripe Service Map</h2>
              <p>
                Every service has one job in the settlement lifecycle and an
                explicit readiness state.
              </p>
            </div>
            <div className="service-map-legend" aria-label="Service statuses">
              <span>
                <i className="connected" /> Sandbox Connected
              </span>
              <span>
                <i className="ready" /> Adapter Ready
              </span>
              <span>
                <i className="blocked" /> Blocked
              </span>
              <span>
                <i className="preview" /> Preview
              </span>
            </div>
          </div>
          <StripeServiceMap />
        </section>

        <Card className="nexus-card stripe-boundary-card">
          <CardContent>
            <div>
              <ShieldCheck aria-hidden="true" />
              <span>
                <strong>Server-Owned Money</strong>
                <p>
                  Amounts, application fees, and idempotency keys originate from
                  locked quotes.
                </p>
              </span>
            </div>
            <div>
              <Webhook aria-hidden="true" />
              <span>
                <strong>Verified Async State</strong>
                <p>
                  Stripe webhooks map into explicit funding and payout
                  transitions.
                </p>
              </span>
            </div>
            <div>
              <CircleDollarSign aria-hidden="true" />
              <span>
                <strong>Test Mode Only</strong>
                <p>Live keys are rejected at the server boundary.</p>
              </span>
            </div>
            <Button asChild variant="outline">
              <Link href="/developers">
                Open API Workbench <Boxes aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
