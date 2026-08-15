import type { Metadata } from "next";
import { CommandCenter } from "@/components/CommandCenter";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Settlements — ROUTE/USDC",
  description:
    "Buyer command center for US to Mexico supplier invoice settlements.",
};

export default function SettlementsPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page">
        <div className="page-heading nexus-page-heading">
          <div className="page-kicker">
            <span className="live-dot" aria-hidden="true" /> Buyer Command Nexus
          </div>
          <h1>
            Settlement <span className="gradient-text">operations.</span>
          </h1>
          <p>
            Monitor corridor health, route supplier invoices, and inspect
            reconciled evidence across ACH, USDC, and MXN.
          </p>
        </div>
        <CommandCenter />
      </main>
      <SiteFooter />
    </>
  );
}
