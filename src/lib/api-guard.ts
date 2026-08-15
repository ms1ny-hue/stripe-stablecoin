import { NextResponse } from "next/server";
import {
  incrementRateLimit,
  StorageUnavailableError,
} from "@/lib/storage/durable-store";

export function rejectCrossOriginMutation(
  request: Request,
): NextResponse | undefined {
  const origin = request.headers.get("origin");
  if (!origin) return;
  if (origin === new URL(request.url).origin) return;
  return NextResponse.json(
    { error: "Cross-origin request rejected" },
    { status: 403 },
  );
}

export async function enforceRateLimit(
  request: Request,
  bucket: string,
  limit: number,
  windowSeconds = 60,
): Promise<NextResponse | undefined> {
  if (process.env.RATE_LIMIT_ENABLED !== "true" && process.env.VERCEL !== "1") {
    return;
  }

  const nowSeconds = Math.floor(Date.now() / 1_000);
  const windowStart = Math.floor(nowSeconds / windowSeconds) * windowSeconds;
  const client = clientIdentifier(request);
  try {
    const count = await incrementRateLimit(`${bucket}:${client}`, windowStart);
    if (count <= limit) return;
    const retryAfter = windowStart + windowSeconds - nowSeconds;
    return NextResponse.json(
      { error: "Rate limit exceeded", retryAfter },
      {
        status: 429,
        headers: {
          "retry-after": String(retryAfter),
          "x-ratelimit-limit": String(limit),
          "x-ratelimit-remaining": "0",
        },
      },
    );
  } catch (error) {
    if (error instanceof StorageUnavailableError) {
      return NextResponse.json(
        { error: "Durable rate limiting is unavailable" },
        { status: 503 },
      );
    }
    throw error;
  }
}

function clientIdentifier(request: Request): string {
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  return forwarded || request.headers.get("x-real-ip") || "local";
}
