"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Car, Mail, Lock, Loader2, CheckCircle2 } from "lucide-react";

type AuthMode = "login" | "register";

export function AuthForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(
    (searchParams.get("mode") as AuthMode) || "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    // 检查是否已登录
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) router.replace("/dashboard");
      })
      .catch(() => {});
  }, [router]);

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setMessage(null);
    window.history.replaceState(null, "", `/auth?mode=${newMode}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "操作失败" });
        return;
      }

      setMessage({ type: "success", text: mode === "register" ? "注册成功！正在跳转..." : "登录成功！正在跳转..." });
      setTimeout(() => router.replace("/dashboard"), 800);
    } catch {
      setMessage({ type: "error", text: "网络错误，请稍后重试" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 bg-gradient-to-b from-green-50/50 to-white">
      <div className="mb-8 flex flex-col items-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100">
          <Car className="h-7 w-7 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">路途</h1>
        <p className="text-sm text-gray-500">自驾游AI助手</p>
      </div>

      <Card className="w-full max-w-sm border-gray-100 shadow-lg">
        <CardContent className="p-6">
          <div className="mb-6 flex rounded-lg bg-gray-100 p-1">
            <button
              className={`flex-1 rounded-md py-2 text-sm font-medium transition-all ${
                mode === "login" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
              onClick={() => switchMode("login")}
            >
              登录
            </button>
            <button
              className={`flex-1 rounded-md py-2 text-sm font-medium transition-all ${
                mode === "register" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
              onClick={() => switchMode("register")}
            >
              注册
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input type="email" placeholder="邮箱地址" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" required />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input type="password" placeholder={mode === "register" ? "设置密码（至少6位）" : "密码"} value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" minLength={6} required />
            </div>

            {message && (
              <div className={`flex items-start gap-2 rounded-lg p-3 text-sm ${message.type === "error" ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"}`}>
                {message.type === "success" && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{message.text}</span>
              </div>
            )}

            <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" size="lg" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "login" ? "登录" : "注册"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="mt-8 text-xs text-gray-400">路途 © 2026</p>
    </main>
  );
}
