import type { SettlementState } from "@/lib/marketplace/settlement";

interface StripeEventLike {
  readonly id: string;
  readonly type: string;
  readonly account?: string;
  readonly data: { readonly object: unknown };
}

export interface StripeSettlementAction {
  readonly eventId: string;
  readonly eventType: string;
  readonly settlementId?: string;
  readonly connectedAccountId?: string;
  readonly nextState: SettlementState;
}

const stateByEvent: Readonly<Record<string, SettlementState>> = {
  "payment_intent.processing": "funding_pending",
  "payment_intent.succeeded": "funded",
  "payment_intent.payment_failed": "funding_failed",
  "checkout.session.async_payment_succeeded": "funded",
  "checkout.session.async_payment_failed": "funding_failed",
  "payout.paid": "delivered",
  "payout.failed": "delivery_failed",
  "treasury.outbound_payment.posted": "delivered",
  "treasury.outbound_payment.failed": "delivery_failed",
};

export class EventReplayGuard {
  readonly #processed = new Set<string>();
  readonly #maxEntries: number;

  constructor(maxEntries = 20_000) {
    if (!Number.isSafeInteger(maxEntries) || maxEntries < 1) {
      throw new RangeError("Replay guard capacity must be a positive integer");
    }
    this.#maxEntries = maxEntries;
  }

  accept(eventId: string): boolean {
    if (this.#processed.has(eventId)) return false;
    this.#processed.add(eventId);
    while (this.#processed.size > this.#maxEntries) {
      const oldestEventId = this.#processed.values().next().value as
        | string
        | undefined;
      if (!oldestEventId) break;
      this.#processed.delete(oldestEventId);
    }
    return true;
  }

  get size(): number {
    return this.#processed.size;
  }
}

export function mapStripeEvent(
  event: StripeEventLike,
): StripeSettlementAction | null {
  const nextState = stateByEvent[event.type];
  if (!nextState) return null;
  const metadata = metadataOf(event.data.object);
  return Object.freeze({
    eventId: event.id,
    eventType: event.type,
    settlementId: metadata?.settlement_id ?? metadata?.quote_id,
    connectedAccountId: event.account,
    nextState,
  });
}

function metadataOf(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== "object" || !("metadata" in value)) return;
  const metadata = value.metadata;
  if (!metadata || typeof metadata !== "object") return;
  return metadata as Record<string, string>;
}
