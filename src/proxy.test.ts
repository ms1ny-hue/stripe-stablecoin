import { afterEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

afterEach(() => vi.unstubAllEnvs());

test("allows local development without preview credentials", () => {
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("APP_ACCESS_PASSWORD", "");
  expect(proxy(new NextRequest("http://localhost/settlements")).status).toBe(
    200,
  );
});

test("fails closed on Vercel when the preview password is absent", () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("APP_ACCESS_PASSWORD", "");
  expect(proxy(new NextRequest("https://route.test/settlements")).status).toBe(
    503,
  );
});

test("requires valid Basic credentials while allowing Stripe webhooks", () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("APP_ACCESS_USERNAME", "operator");
  vi.stubEnv("APP_ACCESS_PASSWORD", "test-password");

  const unauthorized = proxy(new NextRequest("https://route.test/settlements"));
  expect(unauthorized.status).toBe(401);
  expect(unauthorized.headers.get("www-authenticate")).toContain("Basic");

  const authorized = proxy(
    new NextRequest("https://route.test/settlements", {
      headers: {
        authorization: `Basic ${btoa("operator:test-password")}`,
      },
    }),
  );
  expect(authorized.status).toBe(200);

  const webhook = proxy(
    new NextRequest("https://route.test/api/webhooks/stripe"),
  );
  expect(webhook.status).toBe(200);
});
