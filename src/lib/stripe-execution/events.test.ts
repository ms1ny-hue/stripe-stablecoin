import { describe, expect, test } from "vitest";
import { EventReplayGuard, mapStripeEvent } from "./events";

describe("Stripe webhook event mapping", () => {
  test("maps asynchronous ACH funding outcomes", () => {
    expect(
      mapStripeEvent(event("checkout.session.async_payment_succeeded")),
    ).toMatchObject({ nextState: "funded" });
    expect(
      mapStripeEvent(event("checkout.session.async_payment_failed")),
    ).toMatchObject({ nextState: "funding_failed" });
  });

  test("maps provider delivery outcomes", () => {
    expect(mapStripeEvent(event("payout.paid"))).toMatchObject({
      nextState: "delivered",
    });
    expect(mapStripeEvent(event("payout.failed"))).toMatchObject({
      nextState: "delivery_failed",
    });
  });

  test("ignores unrelated events", () => {
    expect(mapStripeEvent(event("customer.created"))).toBeNull();
  });

  test("rejects a replayed webhook event", () => {
    const guard = new EventReplayGuard();

    expect(guard.accept("evt_demo")).toBe(true);
    expect(guard.accept("evt_demo")).toBe(false);
  });

  test("bounds replay memory under sustained event volume", () => {
    const guard = new EventReplayGuard(2);

    expect(guard.accept("evt_1")).toBe(true);
    expect(guard.accept("evt_2")).toBe(true);
    expect(guard.accept("evt_3")).toBe(true);
    expect(guard.size).toBe(2);
    expect(guard.accept("evt_1")).toBe(true);
  });
});

function event(type: string) {
  return {
    id: "evt_demo",
    type,
    account: "acct_provider",
    data: { object: { metadata: { settlement_id: "set_inv_2048" } } },
  };
}
