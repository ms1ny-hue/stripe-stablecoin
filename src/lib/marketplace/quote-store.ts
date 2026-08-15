import type { ProviderQuote } from "./types";
import {
  clearLocalDurableState,
  deleteDurableJson,
  readDurableJson,
  writeDurableJson,
} from "@/lib/storage/durable-store";

export interface StoredQuote {
  readonly quote: ProviderQuote;
  readonly invoiceReference: string;
  readonly supplierName: string;
  readonly createdAt: string;
  readonly marketMode: "live" | "fallback";
}

const quotes = new Map<string, StoredQuote>();
export const MAX_STORED_QUOTES = 2_000;

export function storeQuote(snapshot: StoredQuote): void {
  pruneExpiredQuotes(new Date(snapshot.createdAt));
  quotes.delete(snapshot.quote.id);
  quotes.set(snapshot.quote.id, Object.freeze(snapshot));
  while (quotes.size > MAX_STORED_QUOTES) {
    const oldestQuoteId = quotes.keys().next().value as string | undefined;
    if (!oldestQuoteId) break;
    quotes.delete(oldestQuoteId);
  }
}

export function getStoredQuote(quoteId: string): StoredQuote | undefined {
  return quotes.get(quoteId);
}

export async function persistQuote(snapshot: StoredQuote): Promise<void> {
  storeQuote(snapshot);
  await writeDurableJson(
    quoteKey(snapshot.quote.id),
    snapshot,
    snapshot.quote.expiresAt,
  );
}

export async function loadQuote(
  quoteId: string,
): Promise<StoredQuote | undefined> {
  const durable = await readDurableJson<StoredQuote>(quoteKey(quoteId));
  if (durable) {
    storeQuote(durable);
    return durable;
  }
  return getStoredQuote(quoteId);
}

export function deleteStoredQuote(quoteId: string): void {
  quotes.delete(quoteId);
}

export async function removeQuote(quoteId: string): Promise<void> {
  deleteStoredQuote(quoteId);
  await deleteDurableJson(quoteKey(quoteId));
}

export function clearStoredQuotes(): void {
  quotes.clear();
  clearLocalDurableState();
}

export function storedQuoteCount(): number {
  return quotes.size;
}

function pruneExpiredQuotes(now: Date): void {
  for (const [quoteId, snapshot] of quotes) {
    if (Date.parse(snapshot.quote.expiresAt) <= now.getTime()) {
      quotes.delete(quoteId);
    }
  }
}

function quoteKey(quoteId: string): string {
  return `quote:${quoteId}`;
}
