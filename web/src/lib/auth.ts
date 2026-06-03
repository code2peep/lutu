import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { headers } from "next/headers";

const JWT_SECRET = process.env.JWT_SECRET || "xinlutu-dev-secret-change-in-production";
const TOKEN_EXPIRY = "7d";
const COOKIE_NAME = "xinlutu_token";

export interface JWTPayload {
  userId: string;
  email: string;
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

export async function getTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value || null;
}

export async function getTokenFromHeaders(): Promise<string | null> {
  const headerStore = await headers();
  const auth = headerStore.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    return auth.slice(7);
  }
  return null;
}

export async function getUserFromRequest(request: Request): Promise<{ id: string; email: string } | null> {
  // 从 Authorization header 获取 token
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const payload = verifyToken(token);
    if (payload) {
      return { id: payload.userId, email: payload.email };
    }
  }
  
  // 从 cookie 获取 token
  const cookieHeader = request.headers.get("cookie");
  if (cookieHeader) {
    const cookies = cookieHeader.split(";").map(c => c.trim());
    const tokenCookie = cookies.find(c => c.startsWith(`${COOKIE_NAME}=`));
    if (tokenCookie) {
      const token = tokenCookie.split("=")[1];
      const payload = verifyToken(token);
      if (payload) {
        return { id: payload.userId, email: payload.email };
      }
    }
  }
  
  return null;
}

export async function setTokenCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: "/",
  });
}

export async function clearTokenCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<JWTPayload | null> {
  // 优先从 Authorization header 获取（移动端）
  const headerToken = await getTokenFromHeaders();
  if (headerToken) {
    const user = verifyToken(headerToken);
    if (user) return user;
  }
  // 其次从 cookie 获取（Web 端）
  const cookieToken = await getTokenFromCookies();
  if (cookieToken) {
    return verifyToken(cookieToken);
  }
  return null;
}
