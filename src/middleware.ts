import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// Never fall back to the well-known dev secret in production: anyone could
// forge a session with it. Without AUTH_SECRET, admin routes are simply closed.
const RAW_SECRET =
  process.env.AUTH_SECRET ||
  (process.env.NODE_ENV === "production" ? "" : "insecure_dev_secret_change_me");
const AUTH_SECRET = RAW_SECRET ? new TextEncoder().encode(RAW_SECRET) : null;

const PUBLIC_PATHS = [
  "/admin/login",
  "/api/admin/login",
  "/api/setup",
  "/api/contact",
  "/api/careers/apply",
  "/api/newsletter",
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Resumes are personal data. Older versions wrote them to public/uploads/resumes,
  // which would be publicly downloadable; they are now served only through
  // /api/admin/applications/<id>/resume.
  if (pathname.startsWith("/uploads/resumes")) {
    return new NextResponse("Not found", { status: 404 });
  }

  // Only protect admin routes and admin API routes
  if (!pathname.startsWith("/admin") && !pathname.startsWith("/api/admin")) {
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get("av_session")?.value;
  if (!token || !AUTH_SECRET) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  try {
    const { payload } = await jwtVerify(token, AUTH_SECRET);
    const role = payload.role as string;
    if (!role || (!["admin", "editor", "author", "viewer"].includes(role))) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  } catch {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/uploads/resumes/:path*"],
};
