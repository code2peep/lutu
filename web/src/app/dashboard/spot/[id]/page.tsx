"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  MapPin,
  Star,
  Droplets,
  Zap,
  Wifi,
  Navigation,
  Share2,
} from "lucide-react";
import Link from "next/link";
import type { Spot } from "@/lib/types";
import { spotTypeConfig } from "@/lib/types";

export default function SpotDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [spot, setSpot] = useState<Spot | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSpot() {
      const res = await fetch(`/api/spots?id=${id}`);
      if (res.ok) {
        const data = await res.json();
        setSpot(data as Spot);
      }
      setLoading(false);
    }
    if (id) fetchSpot();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="text-sm text-gray-500 animate-pulse">加载中...</span>
      </div>
    );
  }

  if (!spot) {
    return (
      <div className="px-4 pt-4">
        <Link href="/dashboard/discover">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full mb-4">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <p className="text-center text-gray-500">未找到该营地</p>
      </div>
    );
  }

  const typeInfo = spotTypeConfig[spot.type] || spotTypeConfig.campsite;

  const facilities = [
    { key: "has_water", label: "有水源", icon: Droplets, color: "text-blue-400", active: spot.has_water },
    { key: "has_electricity", label: "有电源", icon: Zap, color: "text-yellow-400", active: spot.has_electricity },
    { key: "has_signal", label: "有信号", icon: Wifi, color: "text-green-400", active: spot.has_signal },
    { key: "has_toilet", label: "有厕所", icon: MapPin, color: "text-purple-400", active: spot.has_toilet },
  ];

  const handleNavigate = () => {
    if (spot.latitude && spot.longitude) {
      // Web端直接打开高德地图导航页面
      window.open(
        `https://uri.amap.com/navigation?to=${spot.longitude},${spot.latitude},${encodeURIComponent(spot.name)}&mode=car&policy=1&src=路途`,
        "_blank"
      );
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: `${spot.name} - 路途`,
        text: spot.description,
        url: window.location.href,
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      alert("链接已复制到剪贴板");
    }
  };

  return (
    <div className="px-4 pt-4 pb-8">
      {/* 顶部导航 */}
      <div className="mb-4 flex items-center justify-between">
        <Link href="/dashboard/discover">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={handleShare}>
          <Share2 className="h-5 w-5" />
        </Button>
      </div>

      {/* 标题区 */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-2xl">{typeInfo.emoji}</span>
          <h1 className="text-2xl font-bold">{spot.name}</h1>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" />
            {spot.province} · {spot.city}
          </span>
          {spot.rating > 0 && (
            <span className="flex items-center gap-1 text-amber-400">
              <Star className="h-4 w-4 fill-current" />
              {spot.rating}
            </span>
          )}
          <Badge variant="outline" className={`${typeInfo.color} text-xs`}>
            {typeInfo.label}
          </Badge>
          {spot.is_free && (
            <Badge variant="outline" className="text-green-600 border-green-200 text-xs">
              免费
            </Badge>
          )}
        </div>
      </div>

      {/* 描述 */}
      {spot.description && (
        <Card className="mb-4 border-gray-100">
          <CardContent className="p-4">
            <p className="text-sm leading-relaxed text-gray-500">{spot.description}</p>
          </CardContent>
        </Card>
      )}

      {/* 费用 */}
      {spot.price_note && (
        <Card className="mb-4 border-gray-100">
          <CardContent className="p-4 flex items-center justify-between">
            <span className="text-sm text-gray-500">费用</span>
            <span className="font-semibold text-green-600">{spot.price_note}</span>
          </CardContent>
        </Card>
      )}

      {/* 设施 */}
      <Card className="mb-4 border-gray-100">
        <CardContent className="p-4">
          <h3 className="text-sm font-semibold mb-3">设施条件</h3>
          <div className="grid grid-cols-2 gap-3">
            {facilities.map((f) => (
              <div
                key={f.key}
                className={`flex items-center gap-2 rounded-lg p-2.5 text-xs ${
                  f.active ? "bg-white border border-gray-100" : "bg-gray-50 opacity-40"
                }`}
              >
                <f.icon className={`h-4 w-4 ${f.active ? f.color : "text-gray-500"}`} />
                <span>{f.label}</span>
                <span className="ml-auto text-gray-500">
                  {f.active ? "✓" : "✗"}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 导航按钮 */}
      {spot.latitude && spot.longitude && (
        <Button className="w-full gap-2" size="lg" onClick={handleNavigate}>
          <Navigation className="h-4 w-4" />
          打开高德导航
        </Button>
      )}
    </div>
  );
}
