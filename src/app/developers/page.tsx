import type { Metadata } from "next";
import { Boxes, Braces, FileCheck2, GitBranch } from "lucide-react";
import { DeveloperWorkbench } from "@/components/DeveloperWorkbench";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Developers — ROUTE/USDC",
  description:
    "Settlement API contracts, Stripe execution architecture, and verification evidence.",
};

export default function DevelopersPage() {
  return (
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="shell page connected-page developers-page"
      >
        <header className="connected-heading">
          <div>
            <Badge variant="outline" className="page-eyebrow">
              <Braces aria-hidden="true" /> Developer Control Plane
            </Badge>
            <h1>
              Build against one{" "}
              <span className="gradient-text">settlement contract.</span>
            </h1>
            <p>
              Start with deterministic quote and settlement APIs, then cross a
              narrow Stripe boundary for funding, marketplace commerce, risk,
              subscriptions, and asynchronous state.
            </p>
          </div>
          <dl className="heading-proof-grid">
            <div>
              <dt>
                <GitBranch aria-hidden="true" /> API Routes
              </dt>
              <dd className="num">7</dd>
            </div>
            <div>
              <dt>
                <Boxes aria-hidden="true" /> Stripe Services
              </dt>
              <dd className="num">13</dd>
            </div>
            <div>
              <dt>
                <FileCheck2 aria-hidden="true" /> Tests
              </dt>
              <dd className="num">58</dd>
            </div>
          </dl>
        </header>

        <DeveloperWorkbench />
      </main>
      <SiteFooter />
    </>
  );
}
