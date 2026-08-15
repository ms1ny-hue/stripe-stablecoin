import { describe, expect, test } from "vitest";
import {
  advanceSettlement,
  buildDemoSettlement,
  idempotencyKey,
} from "./settlement";

describe("settlement lifecycle", () => {
  test("allows the defined happy path", () => {
    expect(advanceSettlement("draft", "quoting")).toBe("quoting");
    expect(advanceSettlement("route_locked", "funding_pending")).toBe(
      "funding_pending",
    );
    expect(advanceSettlement("delivered", "reconciled")).toBe("reconciled");
  });

  test("rejects a silent provider reroute after funding", () => {
    expect(() => advanceSettlement("funded", "route_locked")).toThrow(
      "Invalid settlement transition",
    );
  });

  test("builds deterministic mutation keys", () => {
    expect(idempotencyKey("set_demo", "fund", 1)).toBe(
      "set_demo:fund:1",
    );
  });

  test("builds a reconciled demo receipt with an immutable timeline", () => {
    const settlement = buildDemoSettlement({
      quoteId: "quote_inv_demo_atlas",
      invoiceReference: "INV-2048",
      supplierName: "Luma Components SA de CV",
      createdAt: new Date("2026-08-14T12:00:00Z"),
    });

    expect(settlement.state).toBe("reconciled");
    expect(settlement.timeline).toHaveLength(7);
    expect(settlement.timeline.at(-1)?.state).toBe("reconciled");
    expect(settlement.mode).toBe("simulated_provider");
  });
});
