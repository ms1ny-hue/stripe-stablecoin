import type { Metadata } from "next";
import { CommandCenter } from "@/components/CommandCenter";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = { title: "Settlements — ROUTE/USDC", description: "Buyer command center for US to Mexico supplier invoice settlements." };

export default function SettlementsPage() {
  return <><SiteHeader /><main className="shell page"><div className="page-heading"><p className="label">Buyer command center</p><h1>Settlement operations</h1><p>Route supplier invoices across ACH, USDC, MXN, and wallet delivery with one explicit outcome.</p></div><CommandCenter /></main><SiteFooter /></>;
}
