import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

const PUBLIC_PATHS = ["/login"];
const PUBLIC_BRAND_ASSETS = new Set(["/images/login-roast-duck.jpg", "/minduck.svg", "/mascots/godzilla.svg", "/icon.svg", ...["duck", "chicken"].flatMap((animal) => ["manage", "input", "delete"].map((action) => `/mascots/${animal}-${action}.svg`))]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_BRAND_ASSETS.has(pathname) || PUBLIC_PATHS.some((path) => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (session.role === "viewer" && pathname.startsWith("/api/")) {
    const readable = ["/api/content", "/api/content/images", "/api/kol"];
    if (!["GET", "HEAD"].includes(request.method) || !readable.includes(pathname)) {
      return NextResponse.json({ error: "Akun ini hanya bisa melihat konten dan KOL." }, { status: 403 });
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Run on every route except static assets and Next internals.
     * API auth routes are excluded so /api/auth/login itself stays reachable.
     */
    "/((?!_next/static|_next/image|favicon.ico|api/auth).*)",
  ],
};
