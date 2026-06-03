"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Car,
  Wallet,
  MapPin,
  Sparkles,
} from "lucide-react";

const features = [
  {
    icon: Wallet,
    title: "旅途记账",
    desc: "一键记录油费、过路费、住宿等开销，AI自动分类",
    color: "text-green-600",
    bg: "bg-green-50",
  },
  {
    icon: MapPin,
    title: "营地发现",
    desc: "附近营地/景点推荐，水电、信号一目了然",
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    icon: Car,
    title: "路线规划",
    desc: "AI智能规划多日行程，含景点和休息站",
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  {
    icon: Sparkles,
    title: "AI助手",
    desc: "旅途问答、文案生成、小票识别，全程智能陪伴",
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
];

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col bg-gradient-to-b from-green-50/50 to-white">
      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100">
          <Car className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="mb-2 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
          路途
        </h1>
        <p className="mb-1 text-lg text-gray-600">
          自驾游AI助手
        </p>
        <p className="mb-8 max-w-md text-sm text-gray-500">
          AI驱动的自驾游全程助手，让每一次出发都更从容。
          <br />
          记账 · 营地 · 路线 · 日记，一站搞定。
        </p>
        <div className="flex gap-3">
          <Link href="/auth?mode=register">
            <Button size="lg" className="rounded-full px-8 bg-green-600 hover:bg-green-700">
              开始使用
            </Button>
          </Link>
          <Link href="/auth?mode=login">
            <Button size="lg" variant="outline" className="rounded-full px-8 border-green-200 text-green-700 hover:bg-green-50">
              登录
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto w-full max-w-4xl px-4 pb-20">
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((f) => (
            <Card key={f.title} className="border-gray-100 shadow-sm transition-all hover:shadow-md">
              <CardContent className="flex items-start gap-4 p-6">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${f.bg}`}>
                  <f.icon className={`h-5 w-5 ${f.color}`} />
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-gray-900">{f.title}</h3>
                  <p className="text-sm text-gray-500">{f.desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-6 text-center text-xs text-gray-400">
        路途 © 2026 · 用 AI + ❤️ 构建
      </footer>
    </main>
  );
}
