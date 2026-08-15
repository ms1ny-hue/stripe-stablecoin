import "server-only";

import { neon } from "@neondatabase/serverless";

export class StorageUnavailableError extends Error {
  constructor(message = "Durable storage is not configured") {
    super(message);
    this.name = "StorageUnavailableError";
  }
}

interface CacheEntry<T> {
  readonly value: T;
  readonly expiresAt: number;
}

const localJson = new Map<string, unknown>();
const localEvents = new Set<string>();
const localLimits = new Map<string, number>();
const localCache = new Map<string, CacheEntry<unknown>>();
const localRefreshClaims = new Map<string, number>();

let client: ReturnType<typeof neon> | undefined;
let schemaPromise: Promise<void> | undefined;

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (process.env.VERCEL === "1") {
      throw new StorageUnavailableError(
        "DATABASE_URL is required for durable Vercel execution",
      );
    }
    return;
  }
  client ??= neon(url);
  return client;
}

async function ensureSchema(): Promise<ReturnType<typeof neon> | undefined> {
  const sql = database();
  if (!sql) return;
  schemaPromise ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS route_json_store (
        store_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        expires_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE INDEX IF NOT EXISTS route_json_store_expiry_idx
      ON route_json_store (expires_at)
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS route_stripe_events (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS route_rate_limits (
        bucket_key TEXT NOT NULL,
        window_start BIGINT NOT NULL,
        request_count INTEGER NOT NULL,
        PRIMARY KEY (bucket_key, window_start)
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS route_cache (
        cache_key TEXT PRIMARY KEY,
        payload JSONB,
        expires_at TIMESTAMPTZ NOT NULL DEFAULT TO_TIMESTAMP(0),
        refreshing_until TIMESTAMPTZ NOT NULL DEFAULT TO_TIMESTAMP(0),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  })();
  await schemaPromise;
  return sql;
}

export async function writeDurableJson(
  key: string,
  value: unknown,
  expiresAt?: string,
): Promise<void> {
  const sql = await ensureSchema();
  localJson.set(key, clone(value));
  if (!sql) return;
  const payload = encode(value);
  await sql`
    INSERT INTO route_json_store (store_key, payload, expires_at, updated_at)
    VALUES (${key}, ${payload}::jsonb, ${expiresAt ?? null}, NOW())
    ON CONFLICT (store_key) DO UPDATE SET
      payload = EXCLUDED.payload,
      expires_at = EXCLUDED.expires_at,
      updated_at = NOW()
  `;
}

export async function readDurableJson<T>(key: string): Promise<T | undefined> {
  const sql = await ensureSchema();
  if (!sql) return clone(localJson.get(key)) as T | undefined;
  const rows = (await sql`
    SELECT payload
    FROM route_json_store
    WHERE store_key = ${key}
      AND (expires_at IS NULL OR expires_at > NOW())
    LIMIT 1
  `) as Array<{ payload: unknown }>;
  return rows[0] ? decode<T>(rows[0].payload) : undefined;
}

export async function deleteDurableJson(key: string): Promise<void> {
  localJson.delete(key);
  const sql = await ensureSchema();
  if (!sql) return;
  await sql`DELETE FROM route_json_store WHERE store_key = ${key}`;
}

export async function claimStripeEvent(
  eventId: string,
  eventType: string,
): Promise<boolean> {
  const sql = await ensureSchema();
  if (!sql) {
    if (localEvents.has(eventId)) return false;
    localEvents.add(eventId);
    return true;
  }
  const rows = (await sql`
    INSERT INTO route_stripe_events (event_id, event_type)
    VALUES (${eventId}, ${eventType})
    ON CONFLICT (event_id) DO NOTHING
    RETURNING event_id
  `) as Array<{ event_id: string }>;
  return rows.length === 1;
}

export async function incrementRateLimit(
  bucketKey: string,
  windowStart: number,
): Promise<number> {
  const sql = await ensureSchema();
  const localKey = `${bucketKey}:${windowStart}`;
  if (!sql) {
    const next = (localLimits.get(localKey) ?? 0) + 1;
    localLimits.set(localKey, next);
    return next;
  }
  const rows = (await sql`
    INSERT INTO route_rate_limits (bucket_key, window_start, request_count)
    VALUES (${bucketKey}, ${windowStart}, 1)
    ON CONFLICT (bucket_key, window_start) DO UPDATE SET
      request_count = route_rate_limits.request_count + 1
    RETURNING request_count
  `) as Array<{ request_count: number | string }>;
  return Number(rows[0]?.request_count ?? 1);
}

export async function readDurableCache<T>(
  key: string,
  allowStale = false,
): Promise<T | undefined> {
  const sql = await ensureSchema();
  if (!sql) {
    const entry = localCache.get(key);
    if (!entry || (!allowStale && entry.expiresAt <= Date.now())) return;
    return clone(entry.value) as T;
  }
  const rows = (await sql`
    SELECT payload
    FROM route_cache
    WHERE cache_key = ${key}
      AND payload IS NOT NULL
      AND (${allowStale} OR expires_at > NOW())
    LIMIT 1
  `) as Array<{ payload: unknown }>;
  return rows[0] ? decode<T>(rows[0].payload) : undefined;
}

export async function claimCacheRefresh(
  key: string,
  leaseSeconds = 10,
): Promise<boolean> {
  const sql = await ensureSchema();
  if (!sql) {
    const claimedUntil = localRefreshClaims.get(key) ?? 0;
    if (claimedUntil > Date.now()) return false;
    localRefreshClaims.set(key, Date.now() + leaseSeconds * 1_000);
    return true;
  }
  const rows = (await sql`
    INSERT INTO route_cache (cache_key, refreshing_until)
    VALUES (${key}, NOW() + (${leaseSeconds} * INTERVAL '1 second'))
    ON CONFLICT (cache_key) DO UPDATE SET
      refreshing_until = EXCLUDED.refreshing_until
    WHERE route_cache.refreshing_until <= NOW()
    RETURNING cache_key
  `) as Array<{ cache_key: string }>;
  return rows.length === 1;
}

export async function writeDurableCache(
  key: string,
  value: unknown,
  ttlSeconds: number,
): Promise<void> {
  const sql = await ensureSchema();
  localCache.set(key, {
    value: clone(value),
    expiresAt: Date.now() + ttlSeconds * 1_000,
  });
  localRefreshClaims.delete(key);
  if (!sql) return;
  const payload = encode(value);
  await sql`
    INSERT INTO route_cache (
      cache_key,
      payload,
      expires_at,
      refreshing_until,
      updated_at
    ) VALUES (
      ${key},
      ${payload}::jsonb,
      NOW() + (${ttlSeconds} * INTERVAL '1 second'),
      TO_TIMESTAMP(0),
      NOW()
    )
    ON CONFLICT (cache_key) DO UPDATE SET
      payload = EXCLUDED.payload,
      expires_at = EXCLUDED.expires_at,
      refreshing_until = TO_TIMESTAMP(0),
      updated_at = NOW()
  `;
}

export function clearLocalDurableState(): void {
  localJson.clear();
  localEvents.clear();
  localLimits.clear();
  localCache.clear();
  localRefreshClaims.clear();
}

function encode(value: unknown): string {
  return JSON.stringify(value, (_key, item) =>
    typeof item === "bigint" ? { $routeBigInt: item.toString() } : item,
  );
}

function decode<T>(value: unknown): T {
  return JSON.parse(
    typeof value === "string" ? value : JSON.stringify(value),
    (_key, item) =>
      item &&
      typeof item === "object" &&
      "$routeBigInt" in item &&
      typeof item.$routeBigInt === "string"
        ? BigInt(item.$routeBigInt)
        : item,
  ) as T;
}

function clone<T>(value: T): T {
  if (value === undefined) return value;
  return decode<T>(encode(value));
}
