"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Wallet, Plus, TrendingUp, TrendingDown, Trash2, BarChart3, Edit2, Search, Filter, X, Download } from "lucide-react";
import type { Expense, ExpenseCategory } from "@/lib/types";
import { categoryConfig } from "@/lib/types";

export default function DashboardPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  
  // 搜索筛选状态
  const [showFilters, setShowFilters] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  const fetchExpenses = useCallback(async () => {
    const res = await fetch("/api/expenses");
    if (res.ok) {
      const data = await res.json();
      setExpenses(data as Expense[]);
      setFilteredExpenses(data as Expense[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  // 应用筛选
  useEffect(() => {
    let result = [...expenses];
    
    // 搜索备注
    if (searchText) {
      result = result.filter(e => 
        e.note.toLowerCase().includes(searchText.toLowerCase())
      );
    }
    
    // 按分类筛选
    if (filterCategory) {
      result = result.filter(e => e.category === filterCategory);
    }
    
    // 按日期范围筛选
    if (filterStartDate) {
      result = result.filter(e => e.expense_date >= filterStartDate);
    }
    if (filterEndDate) {
      result = result.filter(e => e.expense_date <= filterEndDate);
    }
    
    setFilteredExpenses(result);
  }, [expenses, searchText, filterCategory, filterStartDate, filterEndDate]);

  const handleDelete = async (id: string) => {
    if (!confirm("确定要删除这条记录吗？")) return;
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    await fetch(`/api/expenses/${id}`, { method: "DELETE" });
  };

  const clearFilters = () => {
    setSearchText("");
    setFilterCategory("");
    setFilterStartDate("");
    setFilterEndDate("");
  };

  const exportToCSV = () => {
    if (filteredExpenses.length === 0) {
      alert("没有数据可导出");
      return;
    }

    // CSV 表头
    const headers = ["日期", "分类", "金额", "备注"];
    
    // CSV 数据行
    const rows = filteredExpenses.map(e => {
      const cat = categoryConfig[e.category as ExpenseCategory] || categoryConfig.other;
      return [
        e.expense_date,
        cat.label,
        e.amount,
        e.note || ""
      ];
    });

    // 组合CSV内容
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    // 创建下载
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `旅途记账_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hasActiveFilters = searchText || filterCategory || filterStartDate || filterEndDate;

  const total = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const todayStr = new Date().toISOString().split("T")[0];
  const todayTotal = filteredExpenses
    .filter((e) => e.expense_date === todayStr)
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const days = new Set(filteredExpenses.map((e) => e.expense_date)).size || 1;
  const dailyAvg = total / days;

  // 按分类统计
  const categoryStats = filteredExpenses.reduce((acc, e) => {
    const cat = e.category;
    acc[cat] = (acc[cat] || 0) + Number(e.amount);
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="px-4 pt-6 pb-28">
      {/* 顶部标题 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">旅途记账</h1>
        <p className="text-sm text-gray-500 mt-1">记录每一笔旅途开销</p>
      </div>

      {/* 汇总卡片 */}
      <Card className="mb-5 border-gray-100 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="bg-gradient-to-r from-green-500 to-emerald-400 p-6 text-white">
            <p className="text-sm opacity-80 mb-1">
              {hasActiveFilters ? "筛选结果" : "总花费"}
            </p>
            <p className="text-4xl font-bold">¥ {total.toFixed(2)}</p>
            {hasActiveFilters && (
              <p className="text-xs opacity-70 mt-1">共 {filteredExpenses.length} 笔记录</p>
            )}
          </div>
          <div className="grid grid-cols-2 divide-x divide-gray-100 p-5">
            <div className="flex items-center gap-3 pr-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50">
                <TrendingDown className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500">今日</p>
                <p className="text-lg font-bold text-gray-900">¥ {todayTotal.toFixed(0)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 pl-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-50">
                <TrendingUp className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500">日均</p>
                <p className="text-lg font-bold text-gray-900">¥ {dailyAvg.toFixed(0)}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 搜索和筛选栏 */}
      <div className="mb-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="搜索备注..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10 border-gray-200"
            />
          </div>
          <Button
            variant={showFilters ? "default" : "outline"}
            onClick={() => setShowFilters(!showFilters)}
            className="gap-2"
          >
            <Filter className="h-4 w-4" />
            筛选
          </Button>
        </div>

        {/* 筛选面板 */}
        {showFilters && (
          <Card className="border-gray-200">
            <CardContent className="p-4 space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">分类</label>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    onClick={() => setFilterCategory("")}
                    className={`px-3 py-2 rounded-lg text-sm transition-all ${
                      !filterCategory
                        ? "bg-green-100 text-green-700 font-medium"
                        : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    全部
                  </button>
                  {(Object.entries(categoryConfig) as [ExpenseCategory, typeof categoryConfig.fuel][]).map(
                    ([key, config]) => (
                      <button
                        key={key}
                        onClick={() => setFilterCategory(key)}
                        className={`px-3 py-2 rounded-lg text-sm transition-all ${
                          filterCategory === key
                            ? "bg-green-100 text-green-700 font-medium"
                            : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {config.emoji} {config.label}
                      </button>
                    )
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">开始日期</label>
                  <Input
                    type="date"
                    value={filterStartDate}
                    onChange={(e) => setFilterStartDate(e.target.value)}
                    className="border-gray-200"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">结束日期</label>
                  <Input
                    type="date"
                    value={filterEndDate}
                    onChange={(e) => setFilterEndDate(e.target.value)}
                    className="border-gray-200"
                  />
                </div>
              </div>

              {hasActiveFilters && (
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="w-full gap-2 text-gray-600"
                >
                  <X className="h-4 w-4" />
                  清除筛选
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* 统计和导出按钮 */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <Link href="/dashboard/stats">
          <Button variant="outline" className="w-full gap-2 border-gray-200 text-gray-600 hover:bg-green-50 hover:text-green-700 h-12 text-base">
            <BarChart3 className="h-5 w-5" />
            统计
          </Button>
        </Link>
        <Button
          variant="outline"
          onClick={exportToCSV}
          className="w-full gap-2 border-gray-200 text-gray-600 hover:bg-blue-50 hover:text-blue-700 h-12 text-base"
        >
          <Download className="h-5 w-5" />
          导出
        </Button>
      </div>

      {/* 开销列表 */}
      {loading ? (
        <div className="py-16 text-center text-base text-gray-400 animate-pulse">加载中...</div>
      ) : filteredExpenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-50">
            <Wallet className="h-10 w-10 text-green-300" />
          </div>
          <p className="text-base font-medium text-gray-500">
            {hasActiveFilters ? "没有符合条件的记录" : "还没有记录"}
          </p>
          <p className="mt-2 text-sm text-gray-400">
            {hasActiveFilters ? "试试调整筛选条件" : "点击下方「记一笔」开始记录旅途开销"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium text-gray-500 mb-3">
            {hasActiveFilters ? `筛选结果：${filteredExpenses.length} 笔` : `共 ${filteredExpenses.length} 笔记录`}
          </p>
          {filteredExpenses.map((expense) => {
            const cat = categoryConfig[expense.category as ExpenseCategory] || categoryConfig.other;
            return (
              <div
                key={expense.id}
                className="group flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-50 text-2xl">
                  {cat.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-medium text-gray-900">{cat.label}</span>
                    {expense.note && (
                      <span className="truncate text-sm text-gray-400">{expense.note}</span>
                    )}
                  </div>
                  <span className="text-sm text-gray-400">{expense.expense_date}</span>
                </div>
                <span className="font-bold text-lg text-gray-900">¥{Number(expense.amount).toFixed(0)}</span>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link href={`/dashboard/add?id=${expense.id}`}>
                    <button className="p-2 hover:bg-blue-50 rounded-lg transition-colors">
                      <Edit2 className="h-4 w-4 text-blue-500" />
                    </button>
                  </Link>
                  <button 
                    onClick={() => handleDelete(expense.id)} 
                    className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4 text-red-400" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 底部浮动「记一笔」大按钮 */}
      <div className="fixed bottom-20 left-0 right-0 flex justify-center z-10">
        <Link href="/dashboard/add">
          <button className="flex items-center gap-2 rounded-full bg-green-600 px-8 py-4 text-white text-lg font-semibold shadow-lg shadow-green-500/30 hover:bg-green-700 active:scale-95 transition-all">
            <Plus className="h-6 w-6" />
            记一笔
          </button>
        </Link>
      </div>
    </div>
  );
}
