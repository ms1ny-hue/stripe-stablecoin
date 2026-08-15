"use client";

import {
  Activity,
  Braces,
  ChevronRight,
  CircleDollarSign,
  FileCheck2,
  Orbit,
  Plus,
  Route,
  ShieldCheck,
  Target,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/settlements", label: "Command", icon: Activity, exact: true },
  { href: "/settlements/new", label: "New Route", icon: Plus, exact: false },
  { href: "/stripe", label: "Stripe", icon: CircleDollarSign, exact: false },
  {
    href: "/developers",
    label: "Developers",
    icon: Braces,
    exact: false,
    extra: true,
  },
];

const journey = [
  { href: "/settlements/new", step: "01", label: "Define", icon: Target },
  { href: "/stripe", step: "02", label: "Fund", icon: CircleDollarSign },
  { href: "/providers", step: "03", label: "Route", icon: Route },
  { href: "/policies", step: "04", label: "Govern", icon: ShieldCheck },
  { href: "/settlements", step: "05", label: "Prove", icon: FileCheck2 },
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
          {navigation.map(({ href, label, icon: Icon, exact, extra }) => {
            const active = exact
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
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
      <nav className="journey-nav" aria-label="Settlement lifecycle">
        <div className="shell journey-inner">
          <span className="journey-label">Settlement Lifecycle</span>
          <ol>
            {journey.map(({ href, step, label, icon: Icon }) => {
              const active =
                pathname === href ||
                (href !== "/settlements" && pathname.startsWith(`${href}/`));
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={cn("journey-link ring", active && "is-active")}
                    aria-current={active ? "step" : undefined}
                  >
                    <span className="num">{step}</span>
                    <Icon aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </nav>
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
        <div className="footer-links">
          <Link className="footer-link ring" href="/stripe">
            Stripe sandbox <ChevronRight aria-hidden="true" />
          </Link>
          <Link className="footer-link ring" href="/brief">
            Product brief <ChevronRight aria-hidden="true" />
          </Link>
        </div>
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
