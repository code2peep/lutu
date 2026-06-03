"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Wallet, MapPin, Sparkles, User } from "lucide-react";

const tabs = [
  { href: "/dashboard", icon: Wallet, label: "记账" },
  { href: "/dashboard/discover", icon: MapPin, label: "发现" },
  { href: "/dashboard/ai", icon: Sparkles, label: "AI" },
  { href: "/dashboard/profile", icon: User, label: "我的" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <main className="flex-1 pb-16">{children}</main>

      <nav className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-lg">
          {tabs.map((tab) => {
            const isActive =
              tab.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(tab.href);

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs transition-colors ${
                  isActive
                    ? "text-green-600"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                <tab.icon className={`h-5 w-5 ${isActive ? "text-green-600" : ""}`} />
                <span className={isActive ? "font-medium" : ""}>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
