import {
  ArrowRight,
  Braces,
  CircleDollarSign,
  Fingerprint,
  Network,
  Route,
  ShieldCheck,
  Sparkles,
  TimerReset,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MarketTicker } from "@/components/MarketTicker";
import { Reveal } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { StripeSandboxConsole } from "@/components/StripeSandboxConsole";

const valueProps = [
  {
    icon: Sparkles,
    number: "01",
    title: "State the outcome",
    body: "Choose buyer funding and supplier delivery. The routing mesh absorbs every intermediary decision.",
  },
  {
    icon: Network,
    number: "02",
    title: "Compete every route",
    body: "Policy scores eligible providers across total cost, delivery SLA, reliability, and supported rails.",
  },
  {
    icon: Fingerprint,
    number: "03",
    title: "Prove every state",
    body: "Immutable snapshots, explicit transitions, and replay-safe references create an audit-grade receipt.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main-content">
        <section className="shell router-hero nexus-hero">
          <div>
            <Reveal>
              <div className="hero-kicker">
                <span className="live-dot" aria-hidden="true" />{" "}
                Stripe-connected settlement operating system · US → Mexico
              </div>
            </Reveal>
            <Reveal delay={60}>
              <h1 className="display">
                One outcome.
                <br />
                <span className="gradient-text">Every viable rail.</span>
              </h1>
            </Reveal>
            <Reveal delay={120}>
              <p className="lead">
                Turn a cross-border supplier invoice into one guaranteed
                outcome—automatically optimized across ACH, USDC, MXN, cost, and
                settlement speed.
              </p>
            </Reveal>
            <Reveal delay={180}>
              <div className="hero-actions">
                <Button asChild className="nexus-button hero-primary" size="lg">
                  <Link href="/settlements/new">
                    <Route aria-hidden="true" /> Route an invoice{" "}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="hero-secondary"
                  size="lg"
                >
                  <Link href="/developers">
                    <Braces aria-hidden="true" /> Inspect architecture
                  </Link>
                </Button>
              </div>
            </Reveal>
            <Reveal delay={220}>
              <div className="hero-proof">
                <span>
                  <strong className="num">&lt; 100</strong>
                  <small>basis points</small>
                </span>
                <i />
                <span>
                  <strong className="num">&lt; 60s</strong>
                  <small>target SLA</small>
                </span>
                <i />
                <span>
                  <strong className="num">99.5%+</strong>
                  <small>route reliability</small>
                </span>
              </div>
            </Reveal>
          </div>
          <Reveal delay={160}>
            <NexusMap />
          </Reveal>
        </section>

        <section className="shell ticker-band">
          <MarketTicker />
        </section>

        <section className="shell home-stripe-section">
          <div className="home-stripe-copy">
            <div className="principal-icon">
              <CircleDollarSign aria-hidden="true" />
            </div>
            <div>
              <p className="label accent-label">Stripe Control Plane</p>
              <h2>Sandbox evidence—not architecture theater.</h2>
              <p>
                Inspect the authenticated product, recurring price, buyer,
                PaymentIntent, Checkout Session, balance, and readiness state
                behind the integration.
              </p>
            </div>
          </div>
          <StripeSandboxConsole compact />
        </section>

        <section className="shell value-grid nexus-value-grid">
          {valueProps.map(({ icon: Icon, number, title, body }, index) => (
            <Reveal delay={index * 70} key={title}>
              <article className="card nexus-card value-card card-hover">
                <div className="value-icon">
                  <Icon aria-hidden="true" />
                </div>
                <span className="num">{number}</span>
                <h2>{title}</h2>
                <p>{body}</p>
                <span className="value-line" aria-hidden="true" />
              </article>
            </Reveal>
          ))}
        </section>

        <section className="shell principal-section">
          <Reveal>
            <div className="card nexus-card principal-card-new">
              <div className="principal-icon">
                <ShieldCheck aria-hidden="true" />
              </div>
              <div>
                <p className="label accent-label">Regulatory Architecture</p>
                <h2>
                  The provider is principal.
                  <br />
                  <span className="gradient-text">
                    The platform is intelligence.
                  </span>
                </h2>
              </div>
              <p>
                A selected licensed payment or FX provider receives funds,
                executes delivery, and owns regulated settlement obligations.
                ROUTE/USDC selects, records, monetizes, and reconciles the route
                without presenting itself as custodian or money transmitter.
              </p>
              <Button asChild variant="outline" className="hero-secondary">
                <Link href="/providers">
                  Explore provider mesh <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function NexusMap() {
  return (
    <div className="nexus-map card nexus-card">
      <div className="map-header">
        <span>
          <i className="live-dot" /> ROUTING MESH
        </span>
        <strong className="num">ONLINE</strong>
      </div>
      <div className="map-stage">
        <div className="map-orbit orbit-one" aria-hidden="true" />
        <div className="map-orbit orbit-two" aria-hidden="true" />
        <div className="map-core">
          <Route aria-hidden="true" />
          <span>ROUTE/USDC</span>
          <small>POLICY ENGINE</small>
        </div>
        <MapNode
          className="node-ach"
          icon={WalletCards}
          label="ACH"
          sub="USD in"
        />
        <MapNode
          className="node-usdc"
          icon={Sparkles}
          label="USDC"
          sub="wallet in"
        />
        <MapNode
          className="node-mxn"
          icon={TimerReset}
          label="MXN"
          sub="bank out"
        />
        <MapNode
          className="node-provider"
          icon={Network}
          label="ATLAS"
          sub="selected"
          active
        />
      </div>
      <div className="map-footer">
        <span>Cost</span>
        <i />
        <span>SLA</span>
        <i />
        <span>Reliability</span>
        <strong>73 bps · 42s</strong>
      </div>
    </div>
  );
}

function MapNode({
  icon: Icon,
  label,
  sub,
  className,
  active = false,
}: {
  icon: typeof Network;
  label: string;
  sub: string;
  className: string;
  active?: boolean;
}) {
  return (
    <div className={`map-node ${className}${active ? " is-active" : ""}`}>
      <Icon aria-hidden="true" />
      <span>
        <strong>{label}</strong>
        <small>{sub}</small>
      </span>
    </div>
  );
}
