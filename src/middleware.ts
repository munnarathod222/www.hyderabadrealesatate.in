import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, getSessionCookieName } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/crm") || pathname.startsWith("/admin")) {
    const token = request.cookies.get(getSessionCookieName())?.value;
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const user = await verifySessionToken(token);
    if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/crm/:path*", "/admin/:path*"],
};
