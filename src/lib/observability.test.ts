import { afterEach, expect, test, vi } from "vitest";
import { observeRequest } from "./observability";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test("emits structured lifecycle logs without request payloads", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
  const response = await observeRequest(
    "/api/test",
    new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "x-vercel-id": "iad1::request-demo" },
      body: JSON.stringify({ secret: "must-not-be-logged" }),
    }),
    async () => Response.json({ ok: true }, { status: 201 }),
  );

  expect(response.status).toBe(201);
  expect(response.headers.get("x-request-id")).toBe("iad1::request-demo");
  expect(info).toHaveBeenCalledTimes(2);
  const logs = info.mock.calls.map(([line]) => String(line));
  expect(logs.join(" ")).not.toContain("must-not-be-logged");
  expect(JSON.parse(logs[0])).toMatchObject({
    level: "info",
    message: "request_started",
    route: "/api/test",
    method: "POST",
  });
  expect(JSON.parse(logs[1])).toMatchObject({
    level: "info",
    message: "request_completed",
    status: 201,
  });
});

test("logs Error failures and preserves the thrown value", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const errorLog = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);
  const failure = new Error("provider unavailable");

  await expect(
    observeRequest(
      "/api/test",
      new Request("http://localhost/api/test"),
      async () => {
        throw failure;
      },
    ),
  ).rejects.toBe(failure);
  expect(JSON.parse(String(errorLog.mock.calls[0][0]))).toMatchObject({
    level: "error",
    message: "request_failed",
    error: "provider unavailable",
  });
});

test("normalizes non-Error failures", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const errorLog = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);
  await expect(
    observeRequest(
      "/api/test",
      new Request("http://localhost/api/test"),
      async () => Promise.reject("offline"),
    ),
  ).rejects.toBe("offline");
  expect(JSON.parse(String(errorLog.mock.calls[0][0])).error).toBe(
    "Unknown error",
  );
});
