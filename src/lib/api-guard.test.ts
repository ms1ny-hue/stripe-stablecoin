import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { clearLocalDurableState } from "./storage/durable-store";
import { enforceRateLimit, rejectCrossOriginMutation } from "./api-guard";

beforeEach(() => {
  clearLocalDurableState();
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("RATE_LIMIT_ENABLED", "");
});

afterEach(() => vi.unstubAllEnvs());

test("rejects cross-origin browser mutations", async () => {
  const sameOrigin = new Request("https://route.test/api/quotes", {
    headers: { origin: "https://route.test" },
  });
  const crossOrigin = new Request("https://route.test/api/quotes", {
    headers: { origin: "https://attacker.test" },
  });

  expect(
    rejectCrossOriginMutation(new Request(sameOrigin.url)),
  ).toBeUndefined();
  expect(rejectCrossOriginMutation(sameOrigin)).toBeUndefined();
  const rejected = rejectCrossOriginMutation(crossOrigin);
  expect(rejected?.status).toBe(403);
  expect(await rejected?.json()).toEqual({
    error: "Cross-origin request rejected",
  });
});

test("allows requests below the limit and returns retry metadata above it", async () => {
  vi.stubEnv("RATE_LIMIT_ENABLED", "true");
  const request = new Request("https://route.test/api/quotes", {
    headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" },
  });

  expect(await enforceRateLimit(request, "quotes", 1)).toBeUndefined();
  const rejected = await enforceRateLimit(request, "quotes", 1);
  expect(rejected?.status).toBe(429);
  expect(rejected?.headers.get("x-ratelimit-limit")).toBe("1");
  expect(Number(rejected?.headers.get("retry-after"))).toBeGreaterThan(0);
});

test("skips limiting locally unless enabled", async () => {
  const request = new Request("https://route.test/api/quotes", {
    headers: { "x-real-ip": "203.0.113.2" },
  });
  expect(await enforceRateLimit(request, "quotes", 0)).toBeUndefined();
});

test("fails closed on Vercel when durable limiting is unavailable", async () => {
  vi.stubEnv("VERCEL", "1");
  const response = await enforceRateLimit(
    new Request("https://route.test/api/quotes"),
    "quotes",
    10,
  );
  expect(response?.status).toBe(503);
  expect(await response?.json()).toEqual({
    error: "Durable rate limiting is unavailable",
  });
});

test("supports direct and proxy client identifiers", async () => {
  vi.stubEnv("RATE_LIMIT_ENABLED", "true");
  const direct = new Request("https://route.test/api/quotes");
  const realIp = new Request("https://route.test/api/quotes", {
    headers: { "x-real-ip": "203.0.113.3" },
  });
  expect(await enforceRateLimit(direct, "direct", 1)).toBeUndefined();
  expect(await enforceRateLimit(realIp, "real", 1)).toBeUndefined();
});
