"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BarChart3 } from "lucide-react";
import Link from "next/link";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { Expense, ExpenseCategory } from "@/lib/types";
import { categoryConfig } from "@/lib/types";

const COLORS = ["#34D399", "#60A5FA", "#A78BFA", "#F87171", "#22D3EE", "#EC4899", "#FBBF24", "#9CA3AF"];

export default function StatsPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchExpenses = async () => {
    const res = await fetch("/api/expenses");
    if (res.ok) {
      const data = await res.json();
      setExpenses(data as Expense[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  // 按分类汇总
  const categoryData = Object.entries(
    expenses.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
      return acc;
    }, {})
  ).map(([key, value]) => ({
    name: categoryConfig[key as ExpenseCategory]?.label || key,
    value: Math.round(value * 100) / 100,
    emoji: categoryConfig[key as ExpenseCategory]?.emoji || "📦",
  }));

  // 按日期汇总
  const dailyData = Object.entries(
    expenses.reduce<Record<string, number>>((acc, e) => {
      const day = e.expense_date.slice(5);
      acc[day] = (acc[day] || 0) + Number(e.amount);
      return acc;
    }, {})
  ).map(([date, amount]) => ({
    date,
    amount: Math.round(amount * 100) / 100,
  }));

  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="text-sm text-gray-500 animate-pulse">加载中...</span>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 pb-8">
      {/* 顶部 */}
      <div className="mb-6 flex items-center gap-3">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-lg font-bold">费用统计</h1>
      </div>

      {expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <BarChart3 className="mb-4 h-12 w-12 text-gray-500/30" />
          <p className="text-sm text-gray-500">暂无数据</p>
          <p className="text-xs text-gray-500/60">记录一些开销后再来看统计</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 总额 */}
          <Card className="border-gray-100">
            <CardContent className="p-5 text-center">
              <p className="text-xs text-gray-500 mb-1">总花费</p>
              <p className="text-3xl font-bold">¥ {total.toFixed(2)}</p>
              <p className="text-xs text-gray-500 mt-1">
                {expenses.length} 笔记录
              </p>
            </CardContent>
          </Card>

          {/* 分类饼图 */}
          <Card className="border-gray-100">
            <CardContent className="p-5">
              <h3 className="mb-4 text-sm font-semibold">分类占比</h3>
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={160}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={65}
                      innerRadius={35}
                      strokeWidth={0}
                    >
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => `¥${Number(value).toFixed(2)}`}
                      contentStyle={{
                        backgroundColor: "#F9FAFB",
                        border: "1px solid rgba(0,0,0,0.06)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {categoryData.map((item, i) => (
                    <div key={item.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="text-gray-500">
                          {item.emoji} {item.name}
                        </span>
                      </div>
                      <span className="font-medium">¥{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 每日趋势 */}
          {dailyData.length > 1 && (
            <Card className="border-gray-100">
              <CardContent className="p-5">
                <h3 className="mb-4 text-sm font-semibold">每日趋势</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={dailyData}>
                    <XAxis
                      dataKey="date"
                      tick={{ fill: "#9CA3AF", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#9CA3AF", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={45}
                    />
                    <Tooltip
                      formatter={(value) => [`¥${Number(value).toFixed(2)}`, "金额"]}
                      contentStyle={{
                        backgroundColor: "#F9FAFB",
                        border: "1px solid rgba(0,0,0,0.06)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="amount" fill="#34D399" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
