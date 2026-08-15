import type { ProviderQuote } from "./types";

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

export function deleteStoredQuote(quoteId: string): void {
  quotes.delete(quoteId);
}

export function clearStoredQuotes(): void {
  quotes.clear();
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
