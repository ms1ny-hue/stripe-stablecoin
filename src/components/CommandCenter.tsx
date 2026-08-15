import Link from "next/link";
import {
  DASHBOARD_SUMMARY,
  DEMO_SETTLEMENTS,
} from "@/lib/marketplace/demo";

export function CommandCenter() {
  const metrics = [
    ["Routed volume", usd(DASHBOARD_SUMMARY.routedVolumeUsdCents)],
    ["Settlements", String(DASHBOARD_SUMMARY.settlements)],
    ["Average all-in cost", `${DASHBOARD_SUMMARY.averageCostBps} bps`],
    ["Median settlement", `${DASHBOARD_SUMMARY.medianSettlementSeconds}s`],
  ];

  return (
    <div className="stack-lg">
      <div className="metric-grid">
        {metrics.map(([label, value]) => (
          <article className="card metric-card" key={label}>
            <p className="label">{label}</p>
            <p className="num metric-value">{value}</p>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="card table-card" aria-labelledby="recent-title">
          <div className="section-heading">
            <div>
              <p className="label">Recent activity</p>
              <h2 id="recent-title">Settlements</h2>
            </div>
            <Link className="button button-primary ring" href="/settlements/new">
              New settlement
            </Link>
          </div>
          <div className="table-scroll">
            <table>
              <caption className="sr-only">Recent test-mode settlements</caption>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Supplier</th>
                  <th>Amount</th>
                  <th>Route</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_SETTLEMENTS.map((settlement) => (
                  <tr key={settlement.id}>
                    <td>
                      <Link className="table-link ring" href={`/settlements/${settlement.id}`}>
                        {settlement.invoiceReference}
                      </Link>
                    </td>
                    <td>{settlement.supplierName}</td>
                    <td className="num">{usd(settlement.amountUsdCents)}</td>
                    <td>{settlement.providerName}</td>
                    <td><span className="status status-ok">Reconciled</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="card health-card">
          <p className="label">Market health</p>
          <h2>Router ready</h2>
          <div className="health-row">
            <span><span className="live-dot" /> Providers</span>
            <strong>3 / 3</strong>
          </div>
          <div className="health-row"><span>Launch corridor</span><strong>US → MX</strong></div>
          <div className="health-row"><span>Cost policy</span><strong>&lt; 1.00%</strong></div>
          <div className="health-row"><span>Execution</span><strong>Simulated</strong></div>
          <p className="fine-print">
            Live FX, USDC, and Base gas can inform quotes. Provider execution remains deterministic and test-only.
          </p>
        </aside>
      </div>
    </div>
  );
}

function usd(cents: bigint): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(cents) / 100);
}
