import type { Metadata } from "next";
import { ArrowRight, Network, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PROVIDERS } from "@/lib/marketplace/providers";

export const metadata: Metadata = {
  title: "Provider network — ROUTE/USDC",
  description: "Simulated provider capabilities and route health.",
};

export default function ProvidersPage() {
  return (
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="shell page connected-page network-page"
      >
        <header className="connected-heading">
          <div>
            <Badge variant="outline" className="page-eyebrow">
              <Network aria-hidden="true" /> Lifecycle 03 · Route
            </Badge>
            <h1>
              Competition happens{" "}
              <span className="gradient-text">behind one promise.</span>
            </h1>
            <p>
              Three simulated licensed-principal adapters compete on cost,
              speed, supported rails, and reliability. Buyers receive one
              policy-compliant outcome—not a provider marketplace to decipher.
            </p>
          </div>
          <dl className="heading-proof-grid">
            <div>
              <dt>Eligible Providers</dt>
              <dd className="num">3</dd>
            </div>
            <div>
              <dt>Funding Rails</dt>
              <dd className="num">2</dd>
            </div>
            <div>
              <dt>Delivery Assets</dt>
              <dd className="num">2</dd>
            </div>
          </dl>
        </header>

        <section aria-labelledby="provider-mesh-title">
          <div className="section-title-row">
            <div>
              <p className="label accent-label">Execution Mesh</p>
              <h2 id="provider-mesh-title">Provider Capabilities</h2>
            </div>
            <Badge variant="outline">Simulated execution</Badge>
          </div>
          <div className="provider-grid connected-card-grid">
            {PROVIDERS.map((provider, index) => (
              <Card
                className="nexus-card provider-card connected-provider"
                key={provider.id}
              >
                <CardHeader>
                  <div className="provider-index num">0{index + 1}</div>
                  <div>
                    <p className="label">Provider Adapter</p>
                    <CardTitle>
                      <h2>{provider.name}</h2>
                    </CardTitle>
                  </div>
                  <Badge variant="outline" className="selected-badge">
                    <span className="live-dot" aria-hidden="true" />{" "}
                    {provider.status}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <p className="provider-license">{provider.licenseLabel}</p>
                  <dl>
                    <div>
                      <dt>Variable fee</dt>
                      <dd className="num">{provider.feeBps} bps</dd>
                    </div>
                    <div>
                      <dt>Fixed fee</dt>
                      <dd className="num">
                        {money(provider.fixedFeeUsdCents)}
                      </dd>
                    </div>
                    <div>
                      <dt>Settlement SLA</dt>
                      <dd className="num">{provider.settlementSeconds}s</dd>
                    </div>
                    <div>
                      <dt>Reliability</dt>
                      <dd className="num">
                        {(provider.reliabilityBps / 100).toFixed(2)}%
                      </dd>
                    </div>
                    <div>
                      <dt>Funding</dt>
                      <dd>
                        {provider.supportedFundingRails
                          .join(" · ")
                          .toUpperCase()}
                      </dd>
                    </div>
                    <div>
                      <dt>Delivery</dt>
                      <dd>
                        {provider.supportedDeliveryCurrencies.join(" · ")}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <Card className="nexus-card page-bridge">
          <CardContent>
            <ShieldCheck aria-hidden="true" />
            <div>
              <p className="label accent-label">Next Lifecycle Gate</p>
              <h2>Govern the competition before any quote reaches a buyer.</h2>
            </div>
            <Button asChild variant="outline">
              <Link href="/policies">
                Review Routing Policy <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}

function money(cents: bigint): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(cents) / 100);
}
