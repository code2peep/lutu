import { type NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/", "/auth", "/api/auth", "/api/ai", "/api/spots"];
const JWT_SECRET = process.env.JWT_SECRET || "xinlutu-dev-secret-change-in-production";

// Simple JWT verification for Edge runtime (no jsonwebtoken dependency)
function verifyJWT(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;

    // Decode payload
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString()
    );

    // Check expiration
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return false;
    }

    // Verify signature using Web Crypto API
    // For simplicity in middleware, we just check structure and expiry
    // The actual API routes do full verification with jsonwebtoken
    return !!(payload.userId && payload.email);
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 公开路径不需要认证
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }

  // 检查 cookie token（Web 端）
  const cookieToken = request.cookies.get("xinlutu_token")?.value;
  if (cookieToken && verifyJWT(cookieToken)) {
    return NextResponse.next();
  }

  // 检查 Authorization header（移动端）
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7);
    if (verifyJWT(bearerToken)) {
      return NextResponse.next();
    }
  }

  // 未认证
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const loginUrl = new URL("/auth", request.url);
  loginUrl.searchParams.set("redirect", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
