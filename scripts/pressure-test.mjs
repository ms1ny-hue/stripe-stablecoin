import { performance } from "node:perf_hooks";

const options = Object.fromEntries(
  process.argv.slice(2).map((argument) => {
    const [key, value] = argument.replace(/^--/, "").split("=");
    return [key, value];
  }),
);

const baseUrl = options.url ?? "http://localhost:3000";
const requestCount = positiveInteger(options.requests ?? "100", "requests");
const concurrency = positiveInteger(options.concurrency ?? "20", "concurrency");

const runId = `pressure-${Date.now()}`;
const quoteResults = await runPool(requestCount, concurrency, async (index) => {
  const startedAt = performance.now();
  const response = await fetch(`${baseUrl}/api/quotes`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-vercel-id": `${runId}:quote:${index}`,
    },
    body: JSON.stringify({
      invoiceReference: `${runId}-${index}`,
      supplierName: "Pressure Test Supplier",
      amountUsd: "25000.00",
      deliveryCurrency: "MXN",
      fundingRail: "ach",
    }),
  });
  const body = await response.json();
  assert(response.status === 200, `quote ${index} returned ${response.status}`);
  assert(body.selected.totalCostBps < 100, `quote ${index} exceeded 100 bps`);
  assert(
    body.selected.settlementSeconds < 60,
    `quote ${index} exceeded 60 seconds`,
  );
  return performance.now() - startedAt;
});

const settlementQuoteResponse = await fetch(`${baseUrl}/api/quotes`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    invoiceReference: `${runId}-settlement`,
    supplierName: "Pressure Test Supplier",
    amountUsd: "25000.00",
    deliveryCurrency: "MXN",
    fundingRail: "ach",
  }),
});
const settlementQuote = await settlementQuoteResponse.json();
assert(settlementQuoteResponse.status === 200, "settlement quote failed");

const settlementResults = await runPool(
  requestCount,
  concurrency,
  async (index) => {
    const response = await fetch(`${baseUrl}/api/settlements`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-vercel-id": `${runId}:settlement:${index}`,
      },
      body: JSON.stringify({ quoteId: settlementQuote.selected.id }),
    });
    const body = await response.json();
    assert(
      response.status === 201,
      `settlement ${index} returned ${response.status}`,
    );
    return JSON.stringify({
      id: body.id,
      state: body.state,
      totalCostBps: body.totalCostBps,
      deliveredAmountMinor: body.deliveredAmountMinor,
    });
  },
);

assert(
  new Set(settlementResults).size === 1,
  "concurrent settlement receipts diverged",
);

const sortedLatency = [...quoteResults].sort((left, right) => left - right);
const percentile = (value) =>
  sortedLatency[
    Math.min(
      sortedLatency.length - 1,
      Math.ceil(value * sortedLatency.length) - 1,
    )
  ];

console.log(
  JSON.stringify(
    {
      baseUrl,
      requestsPerPhase: requestCount,
      concurrency,
      quotes: {
        passed: quoteResults.length,
        latencyMs: {
          average: round(
            quoteResults.reduce((sum, value) => sum + value, 0) /
              quoteResults.length,
          ),
          p50: round(percentile(0.5)),
          p95: round(percentile(0.95)),
          max: round(sortedLatency.at(-1)),
        },
      },
      settlements: {
        passed: settlementResults.length,
        identicalReceipts: true,
      },
    },
    null,
    2,
  ),
);

async function runPool(count, width, operation) {
  const results = new Array(count);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(count, width) }, async () => {
    while (nextIndex < count) {
      const index = nextIndex++;
      results[index] = await operation(index);
    }
  });
  await Promise.all(workers);
  return results;
}

function positiveInteger(value, name) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function round(value) {
  return Math.round(value * 100) / 100;
}
