import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  claimCacheRefresh,
  claimStripeEvent,
  clearLocalDurableState,
  deleteDurableJson,
  incrementRateLimit,
  readDurableCache,
  readDurableJson,
  writeDurableCache,
  writeDurableJson,
} from "./durable-store";

describe("local durable-store adapter", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("VERCEL", "");
    clearLocalDurableState();
  });

  afterEach(() => vi.unstubAllEnvs());

  test("round-trips JSON and bigint values and supports deletion", async () => {
    await writeDurableJson("quote:1", { amount: 25n, nested: [1, 2] });
    const stored = await readDurableJson<{ amount: bigint; nested: number[] }>(
      "quote:1",
    );

    expect(stored).toEqual({ amount: 25n, nested: [1, 2] });
    stored?.nested.push(3);
    expect(await readDurableJson("quote:1")).toEqual({
      amount: 25n,
      nested: [1, 2],
    });

    await deleteDurableJson("quote:1");
    expect(await readDurableJson("quote:1")).toBeUndefined();
  });

  test("claims Stripe events and increments windowed limits atomically", async () => {
    expect(await claimStripeEvent("evt_1", "checkout.completed")).toBe(true);
    expect(await claimStripeEvent("evt_1", "checkout.completed")).toBe(false);
    expect(await incrementRateLimit("quotes:client", 100)).toBe(1);
    expect(await incrementRateLimit("quotes:client", 100)).toBe(2);
    expect(await incrementRateLimit("quotes:client", 200)).toBe(1);
  });

  test("leases cache refreshes and serves fresh or explicitly stale data", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-15T12:00:00Z"));
    try {
      expect(await claimCacheRefresh("sandbox", 10)).toBe(true);
      expect(await claimCacheRefresh("sandbox", 10)).toBe(false);

      await writeDurableCache("sandbox", { connected: true }, 30);
      expect(await readDurableCache("sandbox")).toEqual({ connected: true });

      vi.advanceTimersByTime(31_000);
      expect(await readDurableCache("sandbox")).toBeUndefined();
      expect(await readDurableCache("sandbox", true)).toEqual({
        connected: true,
      });
      expect(await readDurableCache("missing", true)).toBeUndefined();
      expect(await claimCacheRefresh("another", 10)).toBe(true);
      vi.advanceTimersByTime(11_000);
      expect(await claimCacheRefresh("another", 10)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
