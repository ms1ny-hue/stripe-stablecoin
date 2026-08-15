import type { Metadata } from "next";
import { SettlementComposer } from "@/components/SettlementComposer";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "New settlement — ROUTE/USDC",
  description: "Route a US supplier invoice payment to Mexico.",
};

export default function NewSettlementPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page">
        <div className="page-heading nexus-page-heading">
          <div className="page-kicker">
            <span className="live-dot" aria-hidden="true" /> Corridor 01 · US →
            Mexico
          </div>
          <h1>
            Route the next <span className="gradient-text">settlement.</span>
          </h1>
          <p>
            Define the supplier outcome. The autonomous policy mesh competes
            every eligible rail and locks one compliant route.
          </p>
        </div>
        <SettlementComposer />
      </main>
      <SiteFooter />
    </>
  );
}
