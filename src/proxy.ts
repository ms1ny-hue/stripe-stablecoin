import { type NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/webhooks/stripe") {
    return NextResponse.next();
  }

  const password = process.env.APP_ACCESS_PASSWORD;
  if (!password) {
    if (process.env.VERCEL === "1") {
      return new NextResponse("APP_ACCESS_PASSWORD is not configured", {
        status: 503,
      });
    }
    return NextResponse.next();
  }

  const username = process.env.APP_ACCESS_USERNAME || "route";
  const expected = `Basic ${btoa(`${username}:${password}`)}`;
  const received = request.headers.get("authorization") || "";
  if (constantTimeEqual(received, expected)) return NextResponse.next();

  return new NextResponse("Authentication required", {
    status: 401,
    headers: {
      "cache-control": "private, no-store",
      "www-authenticate": 'Basic realm="ROUTE/USDC Preview", charset="UTF-8"',
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico).*)"],
};

function constantTimeEqual(left: string, right: string): boolean {
  let mismatch = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    mismatch |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return mismatch === 0;
}
