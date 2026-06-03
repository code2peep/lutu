"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Loader2, Check } from "lucide-react";
import Link from "next/link";
import type { ExpenseCategory } from "@/lib/types";
import { categoryConfig } from "@/lib/types";

// 常用金额快捷按钮
const QUICK_AMOUNTS = [50, 100, 200, 500];

function AddExpenseForm() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const isEdit = !!editId;

  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("fuel");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEdit);
  const [error, setError] = useState<string | null>(null);
  const [continuousMode, setContinuousMode] = useState(false);

  const router = useRouter();

  // 加载编辑数据
  useEffect(() => {
    if (isEdit && editId) {
      setLoadingData(true);
      fetch(`/api/expenses/${editId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.error) throw new Error(data.error);
          setAmount(data.amount.toString());
          setCategory(data.category);
          setNote(data.note || "");
          setDate(data.expense_date);
        })
        .catch((err) => setError(err.message || "加载失败"))
        .finally(() => setLoadingData(false));
    }
  }, [isEdit, editId]);

  // 从localStorage读取上次使用的分类
  useEffect(() => {
    if (!isEdit) {
      const lastCategory = localStorage.getItem("lastExpenseCategory");
      if (lastCategory) {
        setCategory(lastCategory as ExpenseCategory);
      }
    }
  }, [isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) {
      setError("请输入有效金额");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const url = isEdit ? `/api/expenses/${editId}` : "/api/expenses";
      const method = isEdit ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, category, note: note.trim(), expense_date: date }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          router.push("/auth");
          return;
        }
        throw new Error(data.error || "保存失败");
      }

      // 保存最后使用的分类
      localStorage.setItem("lastExpenseCategory", category);

      if (continuousMode && !isEdit) {
        // 连续记账模式：清空金额和备注，保持分类
        setAmount("");
        setNote("");
        setError(null);
        // 显示成功提示
        const successMsg = document.createElement("div");
        successMsg.className = "fixed top-20 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-full shadow-lg z-50 animate-bounce";
        successMsg.textContent = "✓ 已保存";
        document.body.appendChild(successMsg);
        setTimeout(() => successMsg.remove(), 1500);
      } else {
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAmount = (quickAmount: number) => {
    setAmount(quickAmount.toString());
  };

  if (loadingData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 pb-28">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full">
            <ArrowLeft className="h-6 w-6 text-gray-600" />
          </Button>
        </Link>
        <h1 className="text-xl font-bold text-gray-900">{isEdit ? "编辑记录" : "记一笔"}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 金额输入 */}
        <Card className="border-gray-100 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-r from-green-500 to-emerald-400 p-8 text-center text-white">
              <p className="text-sm opacity-80 mb-3">金额（元）</p>
              <div className="flex items-center justify-center gap-1">
                <span className="text-3xl opacity-80">¥</span>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-48 border-none bg-transparent text-center text-5xl font-bold text-white shadow-none placeholder:text-white/50 focus-visible:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  autoFocus
                  required
                />
              </div>
              {/* 快捷金额按钮 */}
              {!isEdit && (
                <div className="flex gap-2 justify-center mt-4">
                  {QUICK_AMOUNTS.map((qa) => (
                    <button
                      key={qa}
                      type="button"
                      onClick={() => handleQuickAmount(qa)}
                      className="px-4 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-sm font-medium transition-all"
                    >
                      {qa}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 分类选择 */}
        <div>
          <p className="mb-3 text-base font-semibold text-gray-700">选择分类</p>
          <div className="grid grid-cols-4 gap-3">
            {(Object.entries(categoryConfig) as [ExpenseCategory, typeof categoryConfig.fuel][]).map(
              ([key, config]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategory(key)}
                  className={`flex flex-col items-center gap-2 rounded-2xl p-4 text-sm transition-all border ${
                    category === key
                      ? "bg-green-50 border-green-300 ring-2 ring-green-200"
                      : "bg-white border-gray-100 hover:bg-gray-50"
                  }`}
                >
                  <span className="text-3xl">{config.emoji}</span>
                  <span className={category === key ? "text-green-700 font-semibold" : "text-gray-500"}>
                    {config.label}
                  </span>
                </button>
              )
            )}
          </div>
        </div>

        {/* 备注 */}
        <div>
          <p className="mb-2 text-base font-semibold text-gray-700">备注</p>
          <Input
            placeholder="可选，如：中国石化加油站"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="border-gray-200 h-12 text-base"
          />
        </div>

        {/* 日期 */}
        <div>
          <p className="mb-2 text-base font-semibold text-gray-700">日期</p>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="border-gray-200 h-12 text-base"
          />
        </div>

        {/* 连续记账模式 */}
        {!isEdit && (
          <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl">
            <input
              type="checkbox"
              id="continuousMode"
              checked={continuousMode}
              onChange={(e) => setContinuousMode(e.target.checked)}
              className="w-5 h-5 text-green-600 rounded focus:ring-green-500"
            />
            <label htmlFor="continuousMode" className="text-sm text-gray-700 cursor-pointer">
              连续记账模式（保存后继续记录）
            </label>
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-base text-red-600">{error}</div>
        )}
      </form>

      {/* 固定底部大保存按钮 */}
      <div className="fixed bottom-20 left-0 right-0 px-4 z-10">
        <button
          onClick={handleSubmit}
          disabled={loading || !amount}
          className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-lg font-semibold text-white shadow-lg transition-all ${
            loading || !amount
              ? "bg-gray-300 shadow-none"
              : "bg-green-600 shadow-green-500/30 hover:bg-green-700 active:scale-[0.98]"
          }`}
        >
          {loading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <Check className="h-6 w-6" />
          )}
          {isEdit ? "更新" : "保存"}
        </button>
      </div>
    </div>
  );
}

export default function AddExpensePage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-green-600" /></div>}>
      <AddExpenseForm />
    </Suspense>
  );
}
