"use client";

import { Suspense } from "react";
import { AuthForm } from "./auth-form";

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <span className="text-sm text-muted-foreground animate-pulse">加载中...</span>
      </div>
    }>
      <AuthForm />
    </Suspense>
  );
}
