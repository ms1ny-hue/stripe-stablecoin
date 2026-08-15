import { afterEach, expect, test, vi } from "vitest";
import { getCrypto, getFx, getGas, getMarketSnapshot } from "./feeds";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("assembles successful FX, crypto, and Base gas feeds", async () => {
  const fetchMock = vi.fn(async (url: string | URL | Request) => {
    const href = String(url);
    if (href.includes("open.er-api.com")) {
      return Response.json({
        result: "success",
        rates: { MXN: 18.5 },
        time_last_update_utc: "today",
      });
    }
    if (href.includes("coingecko")) {
      return Response.json({
        "usd-coin": { usd: 1.0002, usd_24h_change: 0.01 },
        ethereum: { usd: 2_000, usd_24h_change: 1.5 },
      });
    }
    return Response.json({
      coin_price: "2100",
      gas_prices: { average: 0.02, fast: 0.03, slow: 0.01 },
    });
  });
  vi.stubGlobal("fetch", fetchMock);

  const snapshot = await getMarketSnapshot();
  expect(snapshot.fx).toMatchObject({ live: true, rates: { MXN: 18.5 } });
  expect(snapshot.crypto).toMatchObject({
    live: true,
    ethUsd: 2_000,
    pegDeviationBps: 2,
  });
  expect(snapshot.gas).toMatchObject({ live: true, ethUsd: 2_100 });
  expect(snapshot.gas.transferUsd).toBeGreaterThan(0);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("returns typed fallbacks when upstreams fail", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("unavailable", { status: 503 })),
  );

  expect(await getFx()).toMatchObject({ live: false, source: "fallback" });
  expect(await getCrypto()).toMatchObject({
    live: false,
    usdcUsd: 1,
    ethUsd: 1700,
  });
  expect(await getGas(1_900)).toMatchObject({
    live: false,
    ethUsd: 1_900,
  });
});

test("uses the crypto ETH fallback when Blockscout omits a price", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        coin_price: "",
        gas_prices: { average: 0.05, fast: 0.08, slow: 0.03 },
      }),
    ),
  );
  expect(await getGas(2_200)).toMatchObject({ live: true, ethUsd: 2_200 });
});

test("falls back when an FX response is syntactically valid but unsuccessful", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ result: "error", rates: {} })),
  );
  expect(await getFx()).toMatchObject({ live: false, source: "fallback" });
});
