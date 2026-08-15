import type { Metadata } from "next";
import { SettlementComposer } from "@/components/SettlementComposer";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = { title: "New settlement — ROUTE/USDC", description: "Route a US supplier invoice payment to Mexico." };

export default function NewSettlementPage() {
  return <><SiteHeader /><main className="shell page"><div className="page-heading"><p className="label">US → Mexico</p><h1>Route a supplier invoice</h1><p>State the outcome. The router filters simulated regulated providers and locks one policy-compliant route.</p></div><SettlementComposer /></main><SiteFooter /></>;
}
