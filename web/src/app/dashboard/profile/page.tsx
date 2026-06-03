"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LogOut, User } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) setUserEmail(data.user.email);
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    router.push("/");
  };

  return (
    <div className="px-4 pt-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold">我的</h1>
        <p className="text-xs text-gray-500">账号与设置</p>
      </div>

      {/* 用户信息卡片 */}
      <Card className="mb-6 border-gray-100">
        <CardContent className="flex items-center gap-4 p-5">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-green-50 text-green-600">
              <User className="h-6 w-6" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-semibold">{userEmail || "未登录"}</p>
            <p className="text-xs text-gray-500">免费版用户</p>
          </div>
        </CardContent>
      </Card>

      {/* 操作列表 */}
      <div className="space-y-2">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-red-400 hover:text-red-300 hover:bg-red-500/10"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          退出登录
        </Button>
      </div>

      <p className="mt-12 text-center text-xs text-gray-500/40">
        路途 v0.1.0 · MVP
      </p>
    </div>
  );
}
