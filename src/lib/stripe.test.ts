import { afterEach, expect, test, vi } from "vitest";

const stripeConstructor = vi.fn(function MockStripe(this: object, key: string) {
  Object.assign(this, { key });
});

vi.mock("stripe", () => ({ default: stripeConstructor }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  stripeConstructor.mockClear();
});

test("fails closed without a key and rejects live mode", async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "");
  let stripe = await import("./stripe");
  expect(() => stripe.getStripe()).toThrow("STRIPE_SECRET_KEY is not set");

  vi.resetModules();
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_forbidden");
  stripe = await import("./stripe");
  expect(() => stripe.getStripe()).toThrow("Live Stripe keys are disabled");
  expect(stripe.isLiveKey()).toBe(true);
});

test("constructs and reuses a test-mode client", async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_example");
  const stripe = await import("./stripe");

  expect(stripe.getStripe()).toBe(stripe.getStripe());
  expect(stripeConstructor).toHaveBeenCalledTimes(1);
  expect(stripe.isLiveKey()).toBe(false);
  expect(stripe.dashboardUrl("payments/pi_1")).toBe(
    "https://dashboard.stripe.com/test/payments/pi_1",
  );
});

test("maps configured provider accounts", async () => {
  vi.stubEnv("STRIPE_PROVIDER_ATLAS_ACCOUNT_ID", "acct_atlas");
  vi.stubEnv("STRIPE_PROVIDER_NORTE_ACCOUNT_ID", "acct_norte");
  const stripe = await import("./stripe");

  expect(stripe.providerAccountId("atlas")).toBe("acct_atlas");
  expect(stripe.providerAccountId("norte")).toBe("acct_norte");
  expect(stripe.providerAccountId("quanta")).toBeUndefined();
  expect(stripe.providerAccountId("unknown")).toBeUndefined();
});
