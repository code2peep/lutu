import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  TextInput,
  Modal,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiGetExpenses, apiDeleteExpense } from "../lib/api";
import { colors } from "../lib/colors";
import { categoryConfig } from "../lib/types";
import type { Expense, ExpenseCategory } from "../lib/types";

export default function HomeScreen({ navigation }: any) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // 搜索筛选状态
  const [showFilters, setShowFilters] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  const fetchExpenses = useCallback(async () => {
    try {
      const data = await apiGetExpenses();
      setExpenses(data);
      setFilteredExpenses(data);
    } catch {
      // ignore
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchExpenses();
    const unsubscribe = navigation.addListener("focus", fetchExpenses);
    return unsubscribe;
  }, [fetchExpenses, navigation]);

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
    Alert.alert("确认删除", "确定要删除这条记录吗？", [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: async () => {
          setExpenses((prev) => prev.filter((e) => e.id !== id));
          await apiDeleteExpense(id);
        },
      },
    ]);
  };

  const handleEdit = (id: string) => {
    navigation.navigate("AddExpense", { id });
  };

  const clearFilters = () => {
    setSearchText("");
    setFilterCategory("");
    setFilterStartDate("");
    setFilterEndDate("");
  };

  const hasActiveFilters = searchText || filterCategory || filterStartDate || filterEndDate;

  const total = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const todayStr = new Date().toISOString().split("T")[0];
  const todayTotal = filteredExpenses.filter((e) => e.expense_date === todayStr).reduce((sum, e) => sum + Number(e.amount), 0);
  const days = new Set(filteredExpenses.map((e) => e.expense_date)).size || 1;
  const dailyAvg = total / days;

  const renderItem = ({ item }: { item: Expense }) => {
    const cat = categoryConfig[item.category as ExpenseCategory] || categoryConfig.other;
    return (
      <View style={styles.item}>
        <View style={styles.itemIcon}>
          <Text style={{ fontSize: 24 }}>{cat.emoji}</Text>
        </View>
        <View style={styles.itemContent}>
          <Text style={styles.itemLabel}>{cat.label}</Text>
          {item.note ? <Text style={styles.itemNote} numberOfLines={1}>{item.note}</Text> : null}
          <Text style={styles.itemDate}>{item.expense_date}</Text>
        </View>
        <Text style={styles.itemAmount}>¥{Number(item.amount).toFixed(0)}</Text>
        <View style={styles.itemActions}>
          <TouchableOpacity onPress={() => handleEdit(item.id)} style={styles.actionBtn}>
            <Ionicons name="create-outline" size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionBtn}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* 标题 */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>旅途记账</Text>
          <Text style={styles.subtitle}>记录每一笔旅途开销</Text>
        </View>
        <TouchableOpacity onPress={() => setShowFilters(true)} style={styles.filterBtn}>
          <Ionicons name="filter" size={20} color={hasActiveFilters ? colors.primary : colors.text} />
          {hasActiveFilters && <View style={styles.filterDot} />}
        </TouchableOpacity>
      </View>

      {/* 搜索栏 */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.textMuted} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="搜索备注..."
          placeholderTextColor={colors.textMuted}
          value={searchText}
          onChangeText={setSearchText}
        />
        {searchText ? (
          <TouchableOpacity onPress={() => setSearchText("")}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 汇总卡片 */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryLabel}>{hasActiveFilters ? "筛选结果" : "总花费"}</Text>
          <Text style={styles.summaryAmount}>¥ {total.toFixed(2)}</Text>
          {hasActiveFilters && (
            <Text style={styles.summarySubtext}>共 {filteredExpenses.length} 笔记录</Text>
          )}
        </View>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Ionicons name="trending-down" size={20} color="#F97316" />
            <View>
              <Text style={styles.summaryItemLabel}>今日</Text>
              <Text style={styles.summaryItemValue}>¥ {todayTotal.toFixed(0)}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryItem}>
            <Ionicons name="trending-up" size={20} color={colors.primary} />
            <View>
              <Text style={styles.summaryItemLabel}>日均</Text>
              <Text style={styles.summaryItemValue}>¥ {dailyAvg.toFixed(0)}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 统计按钮 */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.statsBtn}
          onPress={() => navigation.navigate("Stats")}
          activeOpacity={0.7}
        >
          <Ionicons name="bar-chart-outline" size={20} color={colors.primary} />
          <Text style={styles.statsBtnText}>查看统计</Text>
        </TouchableOpacity>
      </View>

      {/* 列表 */}
      <FlatList
        data={filteredExpenses}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchExpenses(); }} tintColor={colors.primary} />}
        ListEmptyComponent={
          loading ? (
            <Text style={styles.emptyText}>加载中...</Text>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="wallet-outline" size={48} color={colors.primaryBorder} />
              <Text style={styles.emptyTitle}>{hasActiveFilters ? "没有符合条件的记录" : "还没有记录"}</Text>
              <Text style={styles.emptySubtitle}>{hasActiveFilters ? "试试调整筛选条件" : "点击下方「记一笔」开始"}</Text>
            </View>
          )
        }
      />

      {/* 浮动按钮 */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("AddExpense")}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={24} color="#fff" />
        <Text style={styles.fabText}>记一笔</Text>
      </TouchableOpacity>

      {/* 筛选弹窗 */}
      <Modal visible={showFilters} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>筛选条件</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* 分类筛选 */}
              <Text style={styles.filterLabel}>分类</Text>
              <View style={styles.categoryFilterGrid}>
                <TouchableOpacity
                  onPress={() => setFilterCategory("")}
                  style={[styles.categoryFilterItem, !filterCategory && styles.categoryFilterActive]}
                >
                  <Text style={[styles.categoryFilterText, !filterCategory && styles.categoryFilterTextActive]}>全部</Text>
                </TouchableOpacity>
                {(Object.entries(categoryConfig) as [ExpenseCategory, any][]).map(([key, config]) => (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setFilterCategory(key)}
                    style={[styles.categoryFilterItem, filterCategory === key && styles.categoryFilterActive]}
                  >
                    <Text style={{ fontSize: 18 }}>{config.emoji}</Text>
                    <Text style={[styles.categoryFilterText, filterCategory === key && styles.categoryFilterTextActive]}>
                      {config.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* 日期范围 */}
              <Text style={styles.filterLabel}>日期范围</Text>
              <View style={styles.dateRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dateLabel}>开始日期</Text>
                  <TextInput
                    style={styles.dateInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.textMuted}
                    value={filterStartDate}
                    onChangeText={setFilterStartDate}
                  />
                </View>
                <Text style={{ marginHorizontal: 8, marginTop: 24, color: colors.textMuted }}>至</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dateLabel}>结束日期</Text>
                  <TextInput
                    style={styles.dateInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.textMuted}
                    value={filterEndDate}
                    onChangeText={setFilterEndDate}
                  />
                </View>
              </View>

              {hasActiveFilters && (
                <TouchableOpacity onPress={clearFilters} style={styles.clearBtn}>
                  <Ionicons name="close-circle-outline" size={18} color={colors.textSecondary} />
                  <Text style={styles.clearBtnText}>清除筛选</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity onPress={() => setShowFilters(false)} style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>应用筛选</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  filterBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", position: "relative" },
  filterDot: { position: "absolute", top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  searchBar: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginBottom: 12, paddingHorizontal: 16, height: 48, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, fontSize: 16, color: colors.text },
  summaryCard: { marginHorizontal: 16, borderRadius: 20, overflow: "hidden", marginBottom: 12 },
  summaryTop: { backgroundColor: colors.primary, padding: 24 },
  summaryLabel: { fontSize: 14, color: "rgba(255,255,255,0.8)" },
  summaryAmount: { fontSize: 36, fontWeight: "800", color: "#fff", marginTop: 4 },
  summarySubtext: { fontSize: 12, color: "rgba(255,255,255,0.7)", marginTop: 4 },
  summaryRow: { flexDirection: "row", backgroundColor: colors.card, padding: 16, alignItems: "center" },
  summaryItem: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  summaryItemLabel: { fontSize: 13, color: colors.textSecondary },
  summaryItemValue: { fontSize: 18, fontWeight: "700", color: colors.text },
  divider: { width: 1, height: 32, backgroundColor: colors.border },
  actionButtons: { marginHorizontal: 16, marginBottom: 12 },
  statsBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  statsBtnText: { fontSize: 15, fontWeight: "600", color: colors.primary },
  list: { paddingHorizontal: 16, paddingBottom: 100 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  itemIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  itemContent: { flex: 1 },
  itemLabel: { fontSize: 16, fontWeight: "600", color: colors.text },
  itemNote: { fontSize: 13, color: colors.textMuted, marginTop: 1 },
  itemDate: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  itemAmount: { fontSize: 18, fontWeight: "700", color: colors.text },
  itemActions: { flexDirection: "row", gap: 4 },
  actionBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  empty: { alignItems: "center", paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: colors.textSecondary },
  emptySubtitle: { fontSize: 14, color: colors.textMuted },
  emptyText: { textAlign: "center", paddingVertical: 40, color: colors.textMuted },
  fab: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 50,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { color: "#fff", fontSize: 17, fontWeight: "600" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 32 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  modalBody: { padding: 20 },
  filterLabel: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 12 },
  categoryFilterGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 },
  categoryFilterItem: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: 6 },
  categoryFilterActive: { backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder },
  categoryFilterText: { fontSize: 14, color: colors.textSecondary },
  categoryFilterTextActive: { color: colors.primary, fontWeight: "600" },
  dateRow: { flexDirection: "row", alignItems: "flex-end", marginBottom: 24 },
  dateLabel: { fontSize: 13, color: colors.textSecondary, marginBottom: 6 },
  dateInput: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, fontSize: 14, color: colors.text, backgroundColor: colors.card },
  clearBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.card },
  clearBtnText: { fontSize: 14, color: colors.textSecondary },
  applyBtn: { marginHorizontal: 20, paddingVertical: 16, borderRadius: 16, backgroundColor: colors.primary, alignItems: "center" },
  applyBtnText: { fontSize: 16, fontWeight: "600", color: "#fff" },
});
