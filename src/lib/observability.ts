interface RequestLog {
  readonly level: "info" | "error";
  readonly message: string;
  readonly route: string;
  readonly method: string;
  readonly requestId: string;
  readonly status?: number;
  readonly durationMs?: number;
  readonly error?: string;
}

export async function observeRequest(
  route: string,
  request: Request,
  operation: () => Promise<Response>,
): Promise<Response> {
  const startedAt = performance.now();
  const requestId = request.headers.get("x-vercel-id") ?? crypto.randomUUID();
  writeLog({
    level: "info",
    message: "request_started",
    route,
    method: request.method,
    requestId,
  });

  try {
    const response = await operation();
    response.headers.set("x-request-id", requestId);
    writeLog({
      level: "info",
      message: "request_completed",
      route,
      method: request.method,
      requestId,
      status: response.status,
      durationMs: Math.round((performance.now() - startedAt) * 100) / 100,
    });
    return response;
  } catch (error) {
    writeLog({
      level: "error",
      message: "request_failed",
      route,
      method: request.method,
      requestId,
      durationMs: Math.round((performance.now() - startedAt) * 100) / 100,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    throw error;
  }
}

function writeLog(entry: RequestLog): void {
  if (process.env.NODE_ENV === "test") return;
  const line = JSON.stringify(entry);
  if (entry.level === "error") console.error(line);
  else console.info(line);
}
