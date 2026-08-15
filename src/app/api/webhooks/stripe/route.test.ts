import { afterEach, expect, test, vi } from "vitest";

const constructEvent = vi.fn((body: string, signature: string) => {
  if (signature === "invalid") throw new Error("bad signature");
  return {
    id: `evt_${body}`,
    type: "checkout.session.async_payment_succeeded",
    account: "acct_provider",
    data: { object: { metadata: { settlement_id: "set_inv_2048" } } },
  };
});

vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({ webhooks: { constructEvent } }),
}));

import { POST } from "./route";
import { clearLocalDurableState } from "@/lib/storage/durable-store";

afterEach(() => {
  clearLocalDurableState();
  vi.unstubAllEnvs();
  constructEvent.mockClear();
});

test("verifies the raw body and rejects a replay", async () => {
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_test");
  const request = () =>
    new Request("http://localhost/api/webhooks/stripe", {
      method: "POST",
      headers: { "stripe-signature": "valid" },
      body: "raw-event-one",
    });

  const first = await POST(request());
  const second = await POST(request());

  expect(constructEvent).toHaveBeenCalledWith(
    "raw-event-one",
    "valid",
    "whsec_test",
  );
  expect(await first.json()).toMatchObject({
    received: true,
    replayed: false,
    action: { nextState: "funded", settlementId: "set_inv_2048" },
  });
  expect(await second.json()).toEqual({ received: true, replayed: true });
});

test("rejects an invalid Stripe signature", async () => {
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_test");
  const response = await POST(
    new Request("http://localhost/api/webhooks/stripe", {
      method: "POST",
      headers: { "stripe-signature": "invalid" },
      body: "raw-event-two",
    }),
  );

  expect(response.status).toBe(400);
});
