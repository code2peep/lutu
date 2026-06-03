import { NextResponse } from "next/server";
import { getCurrentUser, clearTokenCookie } from "@/lib/auth";

// GET /api/auth/me - 获取当前用户
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ user: null }, { status: 401 });
  }
}

// DELETE /api/auth/me - 登出（清除 cookie）
export async function DELETE() {
  await clearTokenCookie();
  return NextResponse.json({ success: true });
}
