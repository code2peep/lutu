"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  MapPin, Search, Droplets, Zap, Star, Wifi, 
  SlidersHorizontal, X, ArrowUpDown, Heart
} from "lucide-react";
import Link from "next/link";
import type { Spot, SpotType } from "@/lib/types";
import { spotTypeConfig } from "@/lib/types";

type FilterType = "all" | SpotType;
type SortType = "rating" | "price" | "name";

export default function DiscoverPage() {
  const [spots, setSpots] = useState<Spot[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortType>("rating");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  
  // 高级筛选状态
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    hasWater: false,
    hasElectricity: false,
    hasSignal: false,
    isFree: false,
  });

  // 加载收藏列表
  const loadFavorites = useCallback(async () => {
    try {
      const res = await fetch("/api/favorites");
      if (res.ok) {
        const data = await res.json();
        setFavorites(new Set(data.map((f: any) => f.spot_id)));
      }
    } catch (error) {
      console.error("Failed to load favorites:", error);
    }
  }, []);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const fetchSpots = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filter !== "all") params.set("type", filter);
    if (search) params.set("search", search);

    const res = await fetch(`/api/spots?${params}`);
    if (res.ok) {
      let data = await res.json() as Spot[];
      
      // 应用高级筛选
      if (advancedFilters.hasWater) data = data.filter(s => s.has_water);
      if (advancedFilters.hasElectricity) data = data.filter(s => s.has_electricity);
      if (advancedFilters.hasSignal) data = data.filter(s => s.has_signal);
      if (advancedFilters.isFree) data = data.filter(s => s.is_free);
      
      // 应用排序
      if (sortBy === "rating") {
        data.sort((a, b) => b.rating - a.rating);
      } else if (sortBy === "name") {
        data.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
      } else if (sortBy === "price") {
        data.sort((a, b) => {
          if (a.is_free && !b.is_free) return -1;
          if (!a.is_free && b.is_free) return 1;
          return 0;
        });
      }
      
      setSpots(data);
    }
    setLoading(false);
  }, [filter, search, sortBy, advancedFilters]);

  useEffect(() => {
    const timer = setTimeout(() => fetchSpots(), 300);
    return () => clearTimeout(timer);
  }, [fetchSpots]);

  const toggleFavorite = async (spotId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const isFavorited = favorites.has(spotId);
    
    try {
      if (isFavorited) {
        const res = await fetch(`/api/favorites?spot_id=${spotId}`, { method: "DELETE" });
        if (res.ok) {
          setFavorites(prev => {
            const next = new Set(prev);
            next.delete(spotId);
            return next;
          });
        }
      } else {
        const res = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ spot_id: spotId }),
        });
        if (res.ok) {
          setFavorites(prev => new Set(prev).add(spotId));
        }
      }
    } catch (error) {
      console.error("Failed to toggle favorite:", error);
    }
  };

  const activeFilterCount = Object.values(advancedFilters).filter(Boolean).length;

  return (
    <div className="px-4 pt-6 pb-20">
      <div className="mb-4">
        <h1 className="text-xl font-bold">发现</h1>
        <p className="text-xs text-gray-500">探索自驾游营地和景点</p>
      </div>

      {/* 搜索框 */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
        <Input
          placeholder="搜索营地、景点、城市..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 pr-10"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 类型筛选 */}
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {(["all", "campsite", "scenic", "rest", "gas"] as FilterType[]).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            className="shrink-0 rounded-full text-xs h-7"
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "🗺️ 全部" : `${spotTypeConfig[f].emoji} ${spotTypeConfig[f].label}`}
          </Button>
        ))}
      </div>

      {/* 高级筛选和排序 */}
      <div className="mb-4 flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs h-8 gap-1.5"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          高级筛选
          {activeFilterCount > 0 && (
            <Badge variant="default" className="ml-1 h-4 px-1 text-[10px]">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs h-8 gap-1.5"
          onClick={() => {
            const sorts: SortType[] = ["rating", "price", "name"];
            const idx = sorts.indexOf(sortBy);
            setSortBy(sorts[(idx + 1) % sorts.length]);
          }}
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
          {sortBy === "rating" ? "评分" : sortBy === "price" ? "价格" : "名称"}
        </Button>
      </div>

      {/* 高级筛选面板 */}
      {showAdvanced && (
        <Card className="mb-4 border-gray-200">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-700">设施条件</span>
              <button
                onClick={() => setAdvancedFilters({ hasWater: false, hasElectricity: false, hasSignal: false, isFree: false })}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                清空
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={advancedFilters.hasWater ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs gap-1.5"
                onClick={() => setAdvancedFilters(prev => ({ ...prev, hasWater: !prev.hasWater }))}
              >
                <Droplets className="h-3.5 w-3.5" />
                有水源
              </Button>
              <Button
                variant={advancedFilters.hasElectricity ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs gap-1.5"
                onClick={() => setAdvancedFilters(prev => ({ ...prev, hasElectricity: !prev.hasElectricity }))}
              >
                <Zap className="h-3.5 w-3.5" />
                有电源
              </Button>
              <Button
                variant={advancedFilters.hasSignal ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs gap-1.5"
                onClick={() => setAdvancedFilters(prev => ({ ...prev, hasSignal: !prev.hasSignal }))}
              >
                <Wifi className="h-3.5 w-3.5" />
                有信号
              </Button>
              <Button
                variant={advancedFilters.isFree ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs gap-1.5"
                onClick={() => setAdvancedFilters(prev => ({ ...prev, isFree: !prev.isFree }))}
              >
                <Star className="h-3.5 w-3.5" />
                免费
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 列表 */}
      {loading ? (
        <div className="py-12 text-center text-sm text-gray-500 animate-pulse">
          加载中...
        </div>
      ) : spots.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <MapPin className="mb-4 h-12 w-12 text-gray-300" />
          <p className="text-sm font-medium text-gray-600 mb-1">没有找到相关内容</p>
          <p className="text-xs text-gray-400">试试调整搜索或筛选条件</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-gray-500">找到 {spots.length} 个结果</p>
          {spots.map((spot) => {
            const typeInfo = spotTypeConfig[spot.type] || spotTypeConfig.campsite;
            const isFavorited = favorites.has(spot.id);
            
            return (
              <Link key={spot.id} href={`/dashboard/spot/${spot.id}`}>
                <Card className="border-gray-100 transition-all hover:border-gray-200 hover:shadow-md relative">
                  <CardContent className="p-4">
                    {/* 收藏按钮 */}
                    <button
                      onClick={(e) => toggleFavorite(spot.id, e)}
                      className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-gray-100 transition-colors z-10"
                    >
                      <Heart 
                        className={`h-4 w-4 ${isFavorited ? "fill-red-500 text-red-500" : "text-gray-400"}`}
                      />
                    </button>
                    
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-xl">
                        {typeInfo.emoji}
                      </div>
                      <div className="flex-1 min-w-0 pr-8">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-sm truncate">{spot.name}</h3>
                          {spot.is_free && (
                            <Badge variant="outline" className="text-green-600 border-green-200 text-[10px] px-1.5 py-0">
                              免费
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mb-2 line-clamp-1">
                          {spot.description}
                        </p>
                        <div className="flex items-center gap-3 text-xs text-gray-500">
                          <span className="flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" />
                            {spot.province} · {spot.city}
                          </span>
                          {spot.rating > 0 && (
                            <span className="flex items-center gap-0.5 text-amber-400">
                              <Star className="h-3 w-3 fill-current" />
                              {spot.rating}
                            </span>
                          )}
                        </div>
                        {/* 设施标签 */}
                        <div className="mt-2 flex gap-2">
                          {spot.has_water && (
                            <span className="flex items-center gap-0.5 text-[10px] text-blue-400">
                              <Droplets className="h-3 w-3" /> 有水
                            </span>
                          )}
                          {spot.has_electricity && (
                            <span className="flex items-center gap-0.5 text-[10px] text-yellow-400">
                              <Zap className="h-3 w-3" /> 有电
                            </span>
                          )}
                          {spot.has_signal && (
                            <span className="flex items-center gap-0.5 text-[10px] text-green-400">
                              <Wifi className="h-3 w-3" /> 有信号
                            </span>
                          )}
                        </div>
                      </div>
                      {spot.price_note && (
                        <div className="shrink-0 text-right">
                          <p className="text-xs font-medium text-green-600">{spot.price_note}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
