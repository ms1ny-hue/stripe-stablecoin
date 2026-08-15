export type SettlementState =
  | "draft"
  | "quoting"
  | "route_locked"
  | "funding_pending"
  | "funded"
  | "delivery_pending"
  | "delivered"
  | "reconciled"
  | "funding_failed"
  | "delivery_failed"
  | "refunded"
  | "cancelled";

const transitions: Readonly<
  Record<SettlementState, readonly SettlementState[]>
> = {
  draft: ["quoting", "cancelled"],
  quoting: ["route_locked", "cancelled"],
  route_locked: ["funding_pending", "quoting", "cancelled"],
  funding_pending: ["funded", "funding_failed", "cancelled"],
  funded: ["delivery_pending", "refunded"],
  delivery_pending: ["delivered", "delivery_failed", "refunded"],
  delivered: ["reconciled"],
  reconciled: [],
  funding_failed: ["funding_pending", "cancelled"],
  delivery_failed: ["delivery_pending", "refunded"],
  refunded: [],
  cancelled: [],
};

export function advanceSettlement(
  current: SettlementState,
  next: SettlementState,
): SettlementState {
  if (!transitions[current].includes(next)) {
    throw new Error(`Invalid settlement transition: ${current} -> ${next}`);
  }

  return next;
}

export function idempotencyKey(
  settlementId: string,
  operation: string,
  attempt: number,
): string {
  if (
    !settlementId ||
    !operation ||
    !Number.isSafeInteger(attempt) ||
    attempt < 1
  ) {
    throw new Error(
      "Idempotency keys require an ID, operation, and positive attempt",
    );
  }

  return `${settlementId}:${operation}:${attempt}`;
}

export interface SettlementTimelineEntry {
  readonly state: SettlementState;
  readonly occurredAt: string;
  readonly label: string;
}

export interface DemoSettlement {
  readonly id: string;
  readonly quoteId: string;
  readonly invoiceReference: string;
  readonly supplierName: string;
  readonly state: SettlementState;
  readonly mode: "simulated_provider";
  readonly timeline: readonly SettlementTimelineEntry[];
}

export interface DemoSettlementInput {
  readonly quoteId: string;
  readonly invoiceReference: string;
  readonly supplierName: string;
  readonly createdAt: Date;
}

const demoSteps: readonly Pick<SettlementTimelineEntry, "state" | "label">[] = [
  { state: "draft", label: "Invoice received" },
  { state: "quoting", label: "Providers quoted" },
  { state: "route_locked", label: "Best route locked" },
  { state: "funded", label: "Buyer funds confirmed" },
  { state: "delivery_pending", label: "Provider delivery initiated" },
  { state: "delivered", label: "Supplier funds delivered" },
  { state: "reconciled", label: "Settlement reconciled" },
];

export function buildDemoSettlement(
  input: DemoSettlementInput,
): DemoSettlement {
  const timeline = Object.freeze(
    demoSteps.map((step, index) =>
      Object.freeze({
        ...step,
        occurredAt: new Date(
          input.createdAt.getTime() + index * 7_000,
        ).toISOString(),
      }),
    ),
  );

  return Object.freeze({
    id: settlementId(input.invoiceReference, input.quoteId),
    quoteId: input.quoteId,
    invoiceReference: input.invoiceReference,
    supplierName: input.supplierName,
    state: "reconciled",
    mode: "simulated_provider",
    timeline,
  });
}

function settlementId(invoiceReference: string, quoteId: string): string {
  const reference = invoiceReference
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const uniqueQuotePart = quoteId.match(
    /_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})_[^_]+$/i,
  )?.[1];

  return `set_${reference || "demo"}${uniqueQuotePart ? `_${uniqueQuotePart}` : ""}`;
}
