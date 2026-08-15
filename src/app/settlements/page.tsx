import type { Metadata } from "next";
import { Activity } from "lucide-react";
import { CommandCenter } from "@/components/CommandCenter";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Settlements — ROUTE/USDC",
  description:
    "Buyer command center for US to Mexico supplier invoice settlements.",
};

export default function SettlementsPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page connected-page">
        <header className="connected-heading">
          <div>
            <Badge variant="outline" className="page-eyebrow">
              <Activity aria-hidden="true" /> Operations Command
            </Badge>
            <h1>
              One view from{" "}
              <span className="gradient-text">funding to proof.</span>
            </h1>
            <p>
              Monitor simulated corridor performance beside authenticated Stripe
              sandbox data, then route invoices and inspect reconciled evidence.
            </p>
          </div>
          <dl className="heading-proof-grid">
            <div>
              <dt>Launch Corridor</dt>
              <dd className="num">US → MX</dd>
            </div>
            <div>
              <dt>Provider Adapters</dt>
              <dd className="num">3</dd>
            </div>
            <div>
              <dt>Stripe Mode</dt>
              <dd className="num">TEST</dd>
            </div>
          </dl>
        </header>
        <CommandCenter />
      </main>
      <SiteFooter />
    </>
  );
}
