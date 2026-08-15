import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { PROVIDERS } from "@/lib/marketplace/providers";

export const metadata: Metadata = {
  title: "Provider network — ROUTE/USDC",
  description: "Simulated provider capabilities and route health.",
};

export default function ProvidersPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell page">
        <div className="page-heading">
          <p className="label">Provider network</p>
          <h1>Competitive execution, invisible to buyers</h1>
          <p>
            Each provider is simulated and represents a licensed settlement
            principal. ROUTE/USDC orchestrates quotes and evidence; it does not
            custody customer funds.
          </p>
        </div>
        <div className="provider-grid">
          {PROVIDERS.map((provider) => (
            <article className="card provider-card" key={provider.id}>
              <div className="section-heading">
                <div>
                  <p className="label">Simulated provider</p>
                  <h2>{provider.name}</h2>
                </div>
                <span className="status status-ok">{provider.status}</span>
              </div>
              <p>{provider.licenseLabel}</p>
              <dl>
                <div>
                  <dt>Variable fee</dt>
                  <dd className="num">{provider.feeBps} bps</dd>
                </div>
                <div>
                  <dt>Fixed fee</dt>
                  <dd className="num">
                    ${(Number(provider.fixedFeeUsdCents) / 100).toFixed(2)}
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
                    {provider.supportedFundingRails.join(" · ").toUpperCase()}
                  </dd>
                </div>
                <div>
                  <dt>Delivery</dt>
                  <dd>{provider.supportedDeliveryCurrencies.join(" · ")}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
