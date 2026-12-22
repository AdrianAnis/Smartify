import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { AUTH_COOKIE, getJwtSecret } from "@/lib/auth/auth-service";
import { homePathForRole, isApiAllowedForRole, isStudentPath, roleFromClaim } from "@/lib/auth/roles";

async function readRole(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return roleFromClaim(payload.role);
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  const role = await readRole(token);
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    if (role && !isApiAllowedForRole(pathname, role)) {
      return NextResponse.json({ error: "Akun Anda tidak punya akses ke fitur ini." }, { status: 403 });
    }
    return NextResponse.next();
  }

  if (role) {
    if (isStudentPath(pathname) !== (role === "siswa")) {
      return NextResponse.redirect(new URL(homePathForRole(role), request.url));
    }
    return NextResponse.next();
  }

  const loginUrl = new URL("/auth/login", request.url);
  loginUrl.searchParams.set("redirect", pathname + request.nextUrl.search);

  const response = NextResponse.redirect(loginUrl);
  if (token) {
    response.cookies.delete(AUTH_COOKIE);
  }
  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/generate/:path*",
    "/quiz/:path*",
    "/payment/:path*",
    "/siswa/:path*",
    "/api/:path*",
  ],
};
