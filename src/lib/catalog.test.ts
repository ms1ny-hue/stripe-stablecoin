import { expect, test } from "vitest";
import { DEMO_SETTLEMENTS, findDemoQuote } from "./marketplace/demo";
import { loadReceipt, persistReceipt } from "./marketplace/receipt-store";
import { clearLocalDurableState } from "./storage/durable-store";
import { PREVIEW_ADAPTERS } from "./stripe-execution/preview";
import { STRIPE_SERVICES } from "./stripe-services";
import { cn } from "./utils";

test("exposes coherent service and preview catalogs", () => {
  expect(STRIPE_SERVICES).toHaveLength(13);
  expect(STRIPE_SERVICES.some((service) => service.name === "Billing")).toBe(
    true,
  );
  expect(PREVIEW_ADAPTERS).toHaveLength(5);
  expect(
    PREVIEW_ADAPTERS.every((item) => item.status.includes("preview")),
  ).toBe(true);
});

test("resolves known demo quotes and misses unknown ones", () => {
  const settlement = DEMO_SETTLEMENTS[0];
  expect(findDemoQuote(settlement.auditReferences[0])?.id).toBe(
    settlement.auditReferences[0],
  );
  expect(findDemoQuote("not-a-provider-quote")).toBeUndefined();
});

test("persists receipts and merges Tailwind class conflicts", async () => {
  clearLocalDurableState();
  const receipt = { id: "set_1", amountUsdCents: 1_000n };
  await persistReceipt(receipt.id, receipt);
  expect(await loadReceipt<typeof receipt>("set_1")).toEqual(receipt);
  expect(cn("px-2", false && "hidden", "px-4")).toBe("px-4");
});
