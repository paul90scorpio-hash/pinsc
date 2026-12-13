import { NextResponse, type NextRequest } from "next/server";
import { getDemoExpiresAt, isDemoExpired, offlineHtml } from "@/lib/demo-expiry";

/** Edge guards: demo expiry, oversized API posts, baseline headers. */
export function middleware(request: NextRequest) {
  const expiresAt = getDemoExpiresAt();
  if (expiresAt && isDemoExpired()) {
    return new NextResponse(offlineHtml(expiresAt), {
      status: 410,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
      },
    });
  }

  if (
    request.nextUrl.pathname.startsWith("/api/") &&
    request.method === "POST"
  ) {
    const length = Number(request.headers.get("content-length") || "0");
    if (length > 750_000) {
      return NextResponse.json(
        { error: "Payload too large" },
        { status: 413 },
      );
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(self)",
  );
  if (expiresAt) {
    response.headers.set("X-PinSC-Demo-Expires", expiresAt);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
