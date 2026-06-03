import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, StatusBar, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiGetSpots, apiGetFavorites, apiAddFavorite, apiRemoveFavorite } from "../lib/api";
import { colors } from "../lib/colors";
import { spotTypeConfig } from "../lib/types";
import type { Spot, SpotType } from "../lib/types";

type SortType = "rating" | "price" | "name";

export default function DiscoverScreen({ navigation }: any) {
  const [spots, setSpots] = useState<Spot[]>([]);
  const [allSpots, setAllSpots] = useState<Spot[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | SpotType>("all");
  const [sortBy, setSortBy] = useState<SortType>("rating");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  
  // 高级筛选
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
      const data = await apiGetFavorites();
      setFavorites(new Set(data.map(f => f.spot_id)));
    } catch (error) {
      console.log("Failed to load favorites:", error);
    }
  }, []);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const fetchSpots = useCallback(async () => {
    try {
      const data = await apiGetSpots({ type: filter, search });
      setAllSpots(data);
    } catch {
      // ignore
    }
    setLoading(false);
  }, [filter, search]);

  useEffect(() => { 
    const t = setTimeout(fetchSpots, 300); 
    return () => clearTimeout(t); 
  }, [fetchSpots]);

  // 应用高级筛选和排序
  useEffect(() => {
    let filtered = [...allSpots];
    
    // 高级筛选
    if (advancedFilters.hasWater) filtered = filtered.filter(s => s.has_water);
    if (advancedFilters.hasElectricity) filtered = filtered.filter(s => s.has_electricity);
    if (advancedFilters.hasSignal) filtered = filtered.filter(s => s.has_signal);
    if (advancedFilters.isFree) filtered = filtered.filter(s => s.is_free);
    
    // 排序
    if (sortBy === "rating") {
      filtered.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    } else if (sortBy === "price") {
      filtered.sort((a, b) => {
        if (a.is_free && !b.is_free) return -1;
        if (!a.is_free && b.is_free) return 1;
        return 0;
      });
    }
    
    setSpots(filtered);
  }, [allSpots, advancedFilters, sortBy]);

  const activeFilterCount = Object.values(advancedFilters).filter(Boolean).length;

  const clearSearch = () => setSearch("");
  
  const toggleSort = () => {
    const sorts: SortType[] = ["rating", "price", "name"];
    const idx = sorts.indexOf(sortBy);
    setSortBy(sorts[(idx + 1) % sorts.length]);
  };

  const clearAdvancedFilters = () => {
    setAdvancedFilters({ hasWater: false, hasElectricity: false, hasSignal: false, isFree: false });
  };

  const toggleFavorite = async (spotId: string) => {
    const isFavorited = favorites.has(spotId);
    
    try {
      if (isFavorited) {
        await apiRemoveFavorite(spotId);
        setFavorites(prev => {
          const next = new Set(prev);
          next.delete(spotId);
          return next;
        });
      } else {
        await apiAddFavorite(spotId);
        setFavorites(prev => new Set(prev).add(spotId));
      }
    } catch (error) {
      console.log("Failed to toggle favorite:", error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.title}>发现</Text>
        <Text style={styles.subtitle}>探索自驾游营地和景点</Text>
      </View>

      {/* 搜索框 */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput 
          style={styles.searchInput} 
          placeholder="搜索营地、景点、城市..." 
          placeholderTextColor={colors.textMuted} 
          value={search} 
          onChangeText={setSearch} 
        />
        {search ? (
          <TouchableOpacity onPress={clearSearch}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 类型筛选 */}
      <View style={{ marginBottom: 8 }}>
        <FlatList
          horizontal
          data={[
            { key: "all", label: "🗺️ 全部" },
            ...Object.entries(spotTypeConfig).map(([k, v]) => ({ key: k, label: `${v.emoji} ${v.label}` }))
          ] as { key: string; label: string }[]}
          keyExtractor={(i) => i.key}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.chip, filter === item.key && styles.chipActive]}
              onPress={() => setFilter(item.key as any)}
            >
              <Text style={[styles.chipText, filter === item.key && styles.chipTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          style={{ flexGrow: 0 }}
        />
      </View>

      {/* 高级筛选和排序按钮 */}
      <View style={styles.actionRow}>
        <TouchableOpacity 
          style={[styles.actionBtn, activeFilterCount > 0 && styles.actionBtnActive]} 
          onPress={() => setShowAdvanced(true)}
        >
          <Ionicons name="options-outline" size={16} color={activeFilterCount > 0 ? "#fff" : colors.text} />
          <Text style={[styles.actionBtnText, activeFilterCount > 0 && styles.actionBtnTextActive]}>
            高级筛选
          </Text>
          {activeFilterCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionBtn} onPress={toggleSort}>
          <Ionicons name="swap-vertical" size={16} color={colors.text} />
          <Text style={styles.actionBtnText}>
            {sortBy === "rating" ? "评分" : sortBy === "price" ? "价格" : "名称"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 列表 */}
      <FlatList
        data={spots}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
        ListHeaderComponent={
          spots.length > 0 ? (
            <Text style={styles.resultCount}>找到 {spots.length} 个结果</Text>
          ) : null
        }
        renderItem={({ item }) => {
          const t = spotTypeConfig[item.type] || spotTypeConfig.campsite;
          const isFavorited = favorites.has(item.id);
          
          return (
            <TouchableOpacity
              style={styles.spotCard}
              onPress={() => navigation.navigate("SpotDetail", { spot: item })}
              activeOpacity={0.7}
            >
              {/* 收藏按钮 */}
              <TouchableOpacity
                style={styles.favoriteBtn}
                onPress={(e) => {
                  e.stopPropagation();
                  toggleFavorite(item.id);
                }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={isFavorited ? "heart" : "heart-outline"}
                  size={20}
                  color={isFavorited ? "#EF4444" : colors.textMuted}
                />
              </TouchableOpacity>
              
              <View style={styles.spotIcon}><Text style={{ fontSize: 24 }}>{t.emoji}</Text></View>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={styles.spotName} numberOfLines={1}>{item.name}</Text>
                  {item.is_free && <View style={styles.freeBadge}><Text style={styles.freeBadgeText}>免费</Text></View>}
                </View>
                <Text style={styles.spotDesc} numberOfLines={1}>{item.description}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
                  <Text style={styles.spotMeta}>{item.province} · {item.city}</Text>
                  {item.rating > 0 && <Text style={styles.spotRating}>⭐ {item.rating}</Text>}
                </View>
                {/* 设施标签 */}
                <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
                  {item.has_water && (
                    <View style={styles.facilityTag}>
                      <Ionicons name="water" size={10} color="#3B82F6" />
                      <Text style={[styles.facilityTagText, { color: "#3B82F6" }]}>有水</Text>
                    </View>
                  )}
                  {item.has_electricity && (
                    <View style={styles.facilityTag}>
                      <Ionicons name="flash" size={10} color="#F59E0B" />
                      <Text style={[styles.facilityTagText, { color: "#F59E0B" }]}>有电</Text>
                    </View>
                  )}
                  {item.has_signal && (
                    <View style={styles.facilityTag}>
                      <Ionicons name="wifi" size={10} color="#10B981" />
                      <Text style={[styles.facilityTagText, { color: "#10B981" }]}>有信号</Text>
                    </View>
                  )}
                </View>
              </View>
              {item.price_note ? <Text style={styles.spotPrice}>{item.price_note}</Text> : null}
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <Text style={styles.emptyText}>加载中...</Text>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="location-outline" size={48} color={colors.primaryBorder} />
              <Text style={styles.emptyTitle}>没有找到相关内容</Text>
              <Text style={styles.emptySubtitle}>试试调整搜索或筛选条件</Text>
            </View>
          )
        }
      />

      {/* 高级筛选弹窗 */}
      <Modal
        visible={showAdvanced}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAdvanced(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>高级筛选</Text>
              <TouchableOpacity onPress={() => setShowAdvanced(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.filterSection}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
                  <Text style={styles.filterLabel}>设施条件</Text>
                  <TouchableOpacity onPress={clearAdvancedFilters}>
                    <Text style={styles.clearBtn}>清空</Text>
                  </TouchableOpacity>
                </View>
                
                <View style={styles.filterGrid}>
                  <TouchableOpacity
                    style={[styles.filterChip, advancedFilters.hasWater && styles.filterChipActive]}
                    onPress={() => setAdvancedFilters(p => ({ ...p, hasWater: !p.hasWater }))}
                  >
                    <Ionicons name="water" size={18} color={advancedFilters.hasWater ? "#fff" : colors.primary} />
                    <Text style={[styles.filterChipText, advancedFilters.hasWater && styles.filterChipTextActive]}>
                      有水源
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.filterChip, advancedFilters.hasElectricity && styles.filterChipActive]}
                    onPress={() => setAdvancedFilters(p => ({ ...p, hasElectricity: !p.hasElectricity }))}
                  >
                    <Ionicons name="flash" size={18} color={advancedFilters.hasElectricity ? "#fff" : colors.primary} />
                    <Text style={[styles.filterChipText, advancedFilters.hasElectricity && styles.filterChipTextActive]}>
                      有电源
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.filterChip, advancedFilters.hasSignal && styles.filterChipActive]}
                    onPress={() => setAdvancedFilters(p => ({ ...p, hasSignal: !p.hasSignal }))}
                  >
                    <Ionicons name="wifi" size={18} color={advancedFilters.hasSignal ? "#fff" : colors.primary} />
                    <Text style={[styles.filterChipText, advancedFilters.hasSignal && styles.filterChipTextActive]}>
                      有信号
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.filterChip, advancedFilters.isFree && styles.filterChipActive]}
                    onPress={() => setAdvancedFilters(p => ({ ...p, isFree: !p.isFree }))}
                  >
                    <Ionicons name="star" size={18} color={advancedFilters.isFree ? "#fff" : colors.primary} />
                    <Text style={[styles.filterChipText, advancedFilters.isFree && styles.filterChipTextActive]}>
                      免费
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.applyBtn} 
                onPress={() => setShowAdvanced(false)}
              >
                <Text style={styles.applyBtnText}>应用筛选</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  searchBox: { 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 8, 
    marginHorizontal: 16, 
    marginBottom: 12, 
    backgroundColor: colors.card, 
    borderRadius: 14, 
    paddingHorizontal: 14, 
    height: 48, 
    borderWidth: 1, 
    borderColor: colors.border 
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text },
  chip: { 
    paddingHorizontal: 14, 
    paddingVertical: 8, 
    borderRadius: 20, 
    backgroundColor: colors.card, 
    borderWidth: 1, 
    borderColor: colors.border 
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textSecondary, fontWeight: "500" },
  chipTextActive: { color: "#fff" },
  actionRow: { 
    flexDirection: "row", 
    gap: 8, 
    paddingHorizontal: 16, 
    marginBottom: 12 
  },
  actionBtn: { 
    flex: 1, 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "center", 
    gap: 6, 
    backgroundColor: colors.card, 
    borderRadius: 12, 
    paddingVertical: 10, 
    borderWidth: 1, 
    borderColor: colors.border 
  },
  actionBtnActive: { 
    backgroundColor: colors.primary, 
    borderColor: colors.primary 
  },
  actionBtnText: { fontSize: 13, color: colors.text, fontWeight: "500" },
  actionBtnTextActive: { color: "#fff" },
  badge: { 
    backgroundColor: "rgba(255,255,255,0.3)", 
    borderRadius: 10, 
    paddingHorizontal: 6, 
    paddingVertical: 2, 
    minWidth: 18, 
    alignItems: "center" 
  },
  badgeText: { fontSize: 10, color: "#fff", fontWeight: "700" },
  resultCount: { 
    fontSize: 12, 
    color: colors.textMuted, 
    marginBottom: 8 
  },
  spotCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
    position: "relative"
  },
  favoriteBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 10,
    padding: 4,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  spotIcon: { 
    width: 48, 
    height: 48, 
    borderRadius: 14, 
    backgroundColor: colors.primaryBg, 
    alignItems: "center", 
    justifyContent: "center" 
  },
  spotName: { fontSize: 15, fontWeight: "600", color: colors.text, flex: 1 },
  spotDesc: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  spotMeta: { fontSize: 12, color: colors.textMuted },
  spotRating: { fontSize: 12, color: "#F59E0B" },
  spotPrice: { fontSize: 12, color: colors.primary, fontWeight: "600" },
  freeBadge: { 
    backgroundColor: colors.primaryBg, 
    paddingHorizontal: 6, 
    paddingVertical: 2, 
    borderRadius: 4 
  },
  freeBadgeText: { fontSize: 10, color: colors.primary, fontWeight: "600" },
  facilityTag: { 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 3 
  },
  facilityTagText: { fontSize: 10, fontWeight: "500" },
  empty: { alignItems: "center", paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: colors.textSecondary },
  emptySubtitle: { fontSize: 13, color: colors.textMuted },
  emptyText: { textAlign: "center", paddingVertical: 40, color: colors.textMuted },
  
  // Modal styles
  modalOverlay: { 
    flex: 1, 
    backgroundColor: "rgba(0,0,0,0.5)", 
    justifyContent: "flex-end" 
  },
  modalContent: { 
    backgroundColor: colors.background, 
    borderTopLeftRadius: 24, 
    borderTopRightRadius: 24, 
    maxHeight: "80%" 
  },
  modalHeader: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    padding: 20, 
    borderBottomWidth: 1, 
    borderBottomColor: colors.border 
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  modalBody: { padding: 20 },
  filterSection: { marginBottom: 20 },
  filterLabel: { fontSize: 14, fontWeight: "600", color: colors.text },
  clearBtn: { fontSize: 13, color: colors.primary },
  filterGrid: { 
    flexDirection: "row", 
    flexWrap: "wrap", 
    gap: 10 
  },
  filterChip: { 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 6, 
    backgroundColor: colors.card, 
    borderRadius: 12, 
    paddingHorizontal: 14, 
    paddingVertical: 10, 
    borderWidth: 1, 
    borderColor: colors.border, 
    width: "48%" 
  },
  filterChipActive: { 
    backgroundColor: colors.primary, 
    borderColor: colors.primary 
  },
  filterChipText: { fontSize: 13, color: colors.text, fontWeight: "500" },
  filterChipTextActive: { color: "#fff" },
  modalFooter: { 
    padding: 20, 
    paddingBottom: 32, 
    borderTopWidth: 1, 
    borderTopColor: colors.border 
  },
  applyBtn: { 
    backgroundColor: colors.primary, 
    borderRadius: 14, 
    paddingVertical: 16, 
    alignItems: "center" 
  },
  applyBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
