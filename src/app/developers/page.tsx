import type { Metadata } from "next";
import { ArrowDown, Braces } from "lucide-react";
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
      <main id="main-content" className="developer-experience">
        <header className="developer-manifesto shell">
          <div>
            <Badge variant="outline" className="page-eyebrow">
              <Braces aria-hidden="true" /> Developer System
            </Badge>
            <h1>
              One contract.
              <span>Every money state.</span>
            </h1>
          </div>
          <div className="developer-manifesto-side">
            <p>
              Quote, lock, fund, route, and prove settlement through a narrow
              API with explicit Stripe boundaries.
            </p>
            <dl>
              <div>
                <dt>Routes</dt>
                <dd className="num">07</dd>
              </div>
              <div>
                <dt>Stripe capabilities</dt>
                <dd className="num">13</dd>
              </div>
              <div>
                <dt>Passing tests</dt>
                <dd className="num">59</dd>
              </div>
            </dl>
            <ArrowDown aria-hidden="true" />
          </div>
        </header>

        <section className="developer-system-stage">
          <div className="shell">
            <DeveloperWorkbench />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
