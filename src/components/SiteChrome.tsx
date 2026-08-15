import Link from "next/link";
import { SimBadge } from "./SimBadge";

export function SiteHeader() {
  return (
    <header
      style={{
        borderBottom: "1px solid var(--line)",
        background: "rgba(8,9,10,0.72)",
        backdropFilter: "saturate(140%) blur(10px)",
        position: "sticky",
        top: 0,
        zIndex: 20,
      }}
    >
      <div className="shell flex items-center justify-between" style={{ height: 56, gap: 16 }}>
        <Link href="/" className="flex items-center gap-2.5" style={{ textDecoration: "none" }}>
          <Mark />
          <span className="num" style={{ fontSize: "0.85rem", letterSpacing: "-0.01em", color: "var(--text-2)" }}>
            ROUTE<span className="gradient-text" style={{ fontWeight: 600, padding: "0 1px" }}>/</span>
            <span style={{ color: "var(--text)" }}>USDC</span>
          </span>
        </Link>
        <nav className="flex items-center gap-5" style={{ fontSize: "0.85rem", whiteSpace: "nowrap" }}>
          <Link href="/settlements" style={navLink}>Settlements</Link>
          <Link href="/policies" style={navLink} className="nav-operator">Policies</Link>
          <Link href="/providers" style={navLink} className="nav-operator">Providers</Link>
          <Link href="/developers" style={navLink} className="nav-extra">Developers</Link>
          <Link href="/brief" style={navLink} className="nav-extra">Brief</Link>
          <SimBadge />
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer style={{ borderTop: "1px solid var(--line)", marginTop: "5rem" }} className="mt-auto">
      <div
        className="shell"
        style={{ paddingBlock: "2.25rem", color: "var(--text-3)", fontSize: "0.78rem", lineHeight: 1.7 }}
      >
        <p style={{ maxWidth: "52rem" }}>
          Independent test-mode product concept by Michael Stanat. Providers,
          licenses, pricing, and execution are simulated. Public market feeds may
          be live or use labeled fallbacks. No live money moves; ROUTE/USDC is not
          a custodian, money transmitter, or regulated service. Stripe, USDC, and
          other marks belong to their respective owners.
        </p>
      </div>
    </footer>
  );
}

const navLink: React.CSSProperties = {
  textDecoration: "none",
  color: "var(--text-2)",
};

function Mark() {
  // Settlement node: a gradient diamond frame with a glowing center point.
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
      <defs>
        <linearGradient id="markg" x1="2" y1="2" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop stopColor="#939df2" />
          <stop offset="1" stopColor="#3fbbb0" />
        </linearGradient>
        <filter id="markglow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M11 1.5 L20.5 11 L11 20.5 L1.5 11 Z"
        stroke="url(#markg)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="11" r="2.7" fill="url(#markg)" filter="url(#markglow)" />
    </svg>
  );
}
