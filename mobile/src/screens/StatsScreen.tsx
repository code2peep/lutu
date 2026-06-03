import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Platform, Share, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiGetExpenses } from "../lib/api";
import { colors } from "../lib/colors";
import { categoryConfig } from "../lib/types";
import type { Expense, ExpenseCategory } from "../lib/types";

export default function StatsScreen({ navigation }: any) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const data = await apiGetExpenses();
      setExpenses(data);
    } catch {
      // ignore
    }
    setLoading(false);
  };

  // 按分类汇总
  const categoryData = Object.entries(
    expenses.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
      return acc;
    }, {})
  ).map(([key, value]) => ({
    key,
    name: categoryConfig[key as ExpenseCategory]?.label || key,
    value: Math.round(value * 100) / 100,
    emoji: categoryConfig[key as ExpenseCategory]?.emoji || "📦",
    percentage: 0,
  }));

  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  
  // 计算百分比
  categoryData.forEach(item => {
    item.percentage = total > 0 ? (item.value / total) * 100 : 0;
  });

  // 按金额排序
  categoryData.sort((a, b) => b.value - a.value);

  const handleShare = async () => {
    if (expenses.length === 0) {
      Alert.alert("提示", "没有数据可分享");
      return;
    }

    const text = `旅途记账统计\n\n总花费：¥${total.toFixed(2)}\n记录数：${expenses.length}笔\n\n分类明细：\n${categoryData.map(item => `${item.emoji} ${item.name}：¥${item.value.toFixed(2)} (${item.percentage.toFixed(1)}%)`).join("\n")}`;

    try {
      await Share.share({
        message: text,
      });
    } catch (error) {
      console.error(error);
    }
  };

  const COLORS = ["#34D399", "#60A5FA", "#A78BFA", "#F87171", "#22D3EE", "#EC4899", "#FBBF24", "#9CA3AF"];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      
      {/* 顶部 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>费用统计</Text>
        <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
          <Ionicons name="share-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {expenses.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="bar-chart-outline" size={64} color={colors.border} />
          <Text style={styles.emptyTitle}>暂无数据</Text>
          <Text style={styles.emptySubtitle}>记录一些开销后再来看统计</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
          {/* 总额卡片 */}
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>总花费</Text>
            <Text style={styles.totalAmount}>¥ {total.toFixed(2)}</Text>
            <Text style={styles.totalSubtext}>{expenses.length} 笔记录</Text>
          </View>

          {/* 分类统计 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>分类占比</Text>
            
            {/* 简化的条形图 */}
            <View style={styles.chartContainer}>
              {categoryData.map((item, index) => (
                <View key={item.key} style={styles.chartRow}>
                  <View style={styles.chartLabel}>
                    <Text style={styles.chartEmoji}>{item.emoji}</Text>
                    <Text style={styles.chartName}>{item.name}</Text>
                  </View>
                  <View style={styles.chartBarContainer}>
                    <View 
                      style={[
                        styles.chartBar, 
                        { 
                          width: `${item.percentage}%`,
                          backgroundColor: COLORS[index % COLORS.length]
                        }
                      ]} 
                    />
                  </View>
                  <View style={styles.chartValue}>
                    <Text style={styles.chartAmount}>¥{item.value.toFixed(0)}</Text>
                    <Text style={styles.chartPercentage}>{item.percentage.toFixed(1)}%</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* 统计信息 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>统计信息</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Ionicons name="calendar-outline" size={24} color={colors.primary} />
                <Text style={styles.statValue}>{new Set(expenses.map(e => e.expense_date)).size}</Text>
                <Text style={styles.statLabel}>记账天数</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="trending-up-outline" size={24} color="#F97316" />
                <Text style={styles.statValue}>¥{(total / (new Set(expenses.map(e => e.expense_date)).size || 1)).toFixed(0)}</Text>
                <Text style={styles.statLabel}>日均花费</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="receipt-outline" size={24} color="#8B5CF6" />
                <Text style={styles.statValue}>{expenses.length}</Text>
                <Text style={styles.statLabel}>总记录数</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="pricetag-outline" size={24} color="#EC4899" />
                <Text style={styles.statValue}>{categoryData.length}</Text>
                <Text style={styles.statLabel}>使用分类</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  loadingText: { color: colors.textMuted, fontSize: 14 },
  header: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "space-between",
    paddingHorizontal: 16, 
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 40) + 8 : 16, 
    paddingBottom: 12 
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "700", color: colors.text, flex: 1, textAlign: "center" },
  shareBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.primaryBg },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 80 },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: colors.textSecondary, marginTop: 16 },
  emptySubtitle: { fontSize: 14, color: colors.textMuted, marginTop: 8 },
  totalCard: { 
    marginHorizontal: 16, 
    marginTop: 8,
    marginBottom: 20,
    padding: 24, 
    borderRadius: 20, 
    backgroundColor: colors.primary, 
    alignItems: "center" 
  },
  totalLabel: { fontSize: 14, color: "rgba(255,255,255,0.8)" },
  totalAmount: { fontSize: 40, fontWeight: "800", color: "#fff", marginTop: 8 },
  totalSubtext: { fontSize: 13, color: "rgba(255,255,255,0.7)", marginTop: 4 },
  section: { marginHorizontal: 16, marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 16 },
  chartContainer: { gap: 12 },
  chartRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  chartLabel: { width: 70, flexDirection: "row", alignItems: "center", gap: 4 },
  chartEmoji: { fontSize: 18 },
  chartName: { fontSize: 13, color: colors.textSecondary, flex: 1 },
  chartBarContainer: { flex: 1, height: 24, backgroundColor: colors.card, borderRadius: 12, overflow: "hidden" },
  chartBar: { height: "100%", borderRadius: 12 },
  chartValue: { width: 80, alignItems: "flex-end" },
  chartAmount: { fontSize: 14, fontWeight: "600", color: colors.text },
  chartPercentage: { fontSize: 11, color: colors.textMuted },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statItem: { 
    width: "48%", 
    backgroundColor: colors.card, 
    padding: 16, 
    borderRadius: 16, 
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  statValue: { fontSize: 20, fontWeight: "700", color: colors.text, marginTop: 8 },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
});
