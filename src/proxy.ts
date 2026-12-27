import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { dashboardPathForRole } from "./lib/api";
import { auth } from "./lib/auth";
import { ensureMongoConnected } from "./lib/mongo";

// Proxy gate: unauthenticated users go to Sign In; authenticated users are
// bounced to their own role dashboard when they enter another role's area.
// Blocked users cannot reach app routes (they are also rejected by Express
// on every API call and cannot create sessions via Better Auth).
// Express re-verifies role + ownership on every API call regardless.
export const proxy = async (request: NextRequest) => {
  await ensureMongoConnected().catch(() => undefined);
  // `headers()` from next/headers does not reliably carry the incoming
  // request cookies in production — always pass the actual request headers
  // so the session cookie is seen. Cookie cache is disabled so role changes
  // (e.g. promotion to admin in MongoDB) take effect immediately.
  const session = await auth.api
    .getSession({
      headers: request.headers,
      query: { disableCookieCache: true },
    })
    .catch(() => null);
  const user = session?.user as
    | { role?: string; isBlocked?: boolean }
    | undefined;

  if (!user) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  if (user.isBlocked) {
    return NextResponse.redirect(new URL("/login?blocked=1", request.url));
  }

  const role =
    user.role === "vendor"
      ? "seller"
      : user.role === "customer"
        ? "user"
        : user.role || "user";
  const { pathname } = request.nextUrl;

  const legacyCustomer = pathname === "/dashboard"; // convenience redirect
  if (legacyCustomer)
    return NextResponse.redirect(
      new URL(dashboardPathForRole(role), request.url),
    );

  const required = pathname.startsWith("/dashboard/admin")
    ? "admin"
    : pathname.startsWith("/dashboard/seller")
      ? "seller"
      : pathname.startsWith("/dashboard/user")
        ? "user"
        : pathname.startsWith("/dashboard/vendor")
          ? "seller"
          : pathname.startsWith("/dashboard/customer")
            ? "user"
            : null;

  // Sellers can also use the buyer area (they can buy) — only bounce mismatches otherwise.
  const sellerInUserArea = role === "seller" && required === "user";
  if (required && required !== role && !sellerInUserArea) {
    return NextResponse.redirect(
      new URL(dashboardPathForRole(role), request.url),
    );
  }
};

export const config = {
  matcher: [
    "/profile",
    "/dashboard",
    "/dashboard/:path*",
    // Payment pages only — listing detail stays public for browsing.
    "/become-seller",
    "/payment/:path*",
  ],
};
