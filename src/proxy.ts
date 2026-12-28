import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/account", "/admin", "/checkout", "/wishlist"];

const SCANNER_PATH_RE =
  /^\/(?:\.env|\.git|wp-|xmlrpc\.php$|phpmyadmin(?:\/|$))/i;

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (SCANNER_PATH_RE.test(pathname)) {
    return new NextResponse(null, { status: 404 });
  }

  const needsAuth = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!needsAuth) {
    return NextResponse.next();
  }

  const sessionCookie = getSessionCookie(request, {
    cookiePrefix: "tr_auth",
  });

  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    const nextPath = `${pathname}${search}`;
    if (nextPath.startsWith("/") && !nextPath.startsWith("//")) {
      loginUrl.searchParams.set("next", nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/account/:path*",
    "/admin/:path*",
    "/checkout/:path*",
    "/wishlist/:path*",
    "/.env(.*)",
    "/.git(.*)",
    "/wp-(.*)",
    "/xmlrpc.php",
    "/phpmyadmin/:path*",
  ],
};
