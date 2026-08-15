"use client";

import {
  Activity,
  Braces,
  ChevronRight,
  Network,
  Orbit,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/settlements", label: "Settlements", icon: Activity },
  { href: "/policies", label: "Policies", icon: ShieldCheck },
  { href: "/providers", label: "Providers", icon: Network },
  { href: "/developers", label: "Developers", icon: Braces, extra: true },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link
          href="/"
          className="brand-lockup ring"
          aria-label="ROUTE/USDC home"
        >
          <Mark />
          <span className="brand-wordmark" translate="no">
            ROUTE<span>/</span>USDC
          </span>
          <span className="brand-edition">NEXUS</span>
        </Link>

        <nav className="site-nav" aria-label="Primary navigation">
          {navigation.map(({ href, label, icon: Icon, extra }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "nav-link ring",
                  active && "is-active",
                  extra && "nav-extra",
                )}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <Badge variant="outline" className="network-badge">
          <span className="live-dot" aria-hidden="true" />
          Test Network
        </Badge>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer mt-auto">
      <div className="shell footer-grid">
        <div>
          <Link href="/" className="footer-brand ring">
            <Orbit aria-hidden="true" />
            <span translate="no">ROUTE/USDC</span>
          </Link>
          <p>
            Autonomous settlement intelligence for programmable treasury teams.
          </p>
        </div>
        <div className="footer-network">
          <span className="label">Network State</span>
          <strong>
            <span className="live-dot" aria-hidden="true" /> Operational · Test
            Mode
          </strong>
        </div>
        <Link className="footer-link ring" href="/brief">
          Read the product brief <ChevronRight aria-hidden="true" />
        </Link>
        <p className="footer-disclaimer">
          Independent test-mode concept by Michael Stanat. Providers, licenses,
          pricing, and execution are simulated. No live money moves; ROUTE/USDC
          is not a custodian, money transmitter, or regulated service.
        </p>
      </div>
    </footer>
  );
}

function Mark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}
