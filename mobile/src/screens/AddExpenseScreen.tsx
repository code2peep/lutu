import React, { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, StatusBar, Platform, Alert, Modal, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiCreateExpense, apiUpdateExpense, apiGetExpense } from "../lib/api";
import { colors } from "../lib/colors";
import { categoryConfig } from "../lib/types";
import type { ExpenseCategory } from "../lib/types";
import AsyncStorage from "@react-native-async-storage/async-storage";

// 常用金额快捷按钮
const QUICK_AMOUNTS = [50, 100, 200, 500];
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return new Date();
  return new Date(year, month - 1, day);
}

function formatDateLabel(value: string) {
  const [year, month, day] = value.split("-");
  return `${year}年${Number(month)}月${Number(day)}日`;
}

export default function AddExpenseScreen({ navigation, route }: any) {
  const editId = route.params?.id;
  const isEdit = !!editId;

  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("fuel");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(formatDate(new Date()));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const current = new Date();
    return new Date(current.getFullYear(), current.getMonth(), 1);
  });
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEdit);
  const [error, setError] = useState<string | null>(null);
  const [continuousMode, setContinuousMode] = useState(false);

  // 加载编辑数据
  useEffect(() => {
    if (isEdit && editId) {
      setLoadingData(true);
      apiGetExpense(editId)
        .then((data) => {
          setAmount(data.amount.toString());
          setCategory(data.category as ExpenseCategory);
          setNote(data.note || "");
          setDate(data.expense_date);
          const expenseDate = parseDate(data.expense_date);
          setCalendarMonth(new Date(expenseDate.getFullYear(), expenseDate.getMonth(), 1));
        })
        .catch((err) => setError(err.message || "加载失败"))
        .finally(() => setLoadingData(false));
    }
  }, [isEdit, editId]);

  // 从AsyncStorage读取上次使用的分类
  useEffect(() => {
    if (!isEdit) {
      AsyncStorage.getItem("lastExpenseCategory").then((lastCategory) => {
        if (lastCategory) {
          setCategory(lastCategory as ExpenseCategory);
        }
      });
    }
  }, [isEdit]);

  const handleSave = async () => {
    if (!amount || parseFloat(amount) <= 0) { 
      setError("请输入有效金额"); 
      return; 
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const expenseData = {
        amount: parseFloat(amount),
        category,
        note: note.trim(),
        expense_date: date,
      };

      if (isEdit) {
        await apiUpdateExpense(editId, expenseData);
      } else {
        await apiCreateExpense(expenseData);
      }

      // 保存最后使用的分类
      await AsyncStorage.setItem("lastExpenseCategory", category);

      if (continuousMode && !isEdit) {
        // 连续记账模式：清空金额和备注，保持分类
        setAmount("");
        setNote("");
        setError(null);
        Alert.alert("✓", "已保存", [{ text: "继续" }]);
      } else {
        navigation.goBack();
      }
    } catch (err: any) { 
      setError(err.message || "保存失败"); 
    } finally { 
      setLoading(false); 
    }
  };

  const handleQuickAmount = (quickAmount: number) => {
    setAmount(quickAmount.toString());
  };

  const openDatePicker = () => {
    const selectedDate = parseDate(date);
    setCalendarMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
    setShowDatePicker(true);
  };

  const changeCalendarMonth = (offset: number) => {
    setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  const handleSelectDate = (day: number) => {
    const nextDate = formatDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day));
    setDate(nextDate);
    setShowDatePicker(false);
  };

  const handleSelectToday = () => {
    const today = new Date();
    setDate(formatDate(today));
    setCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setShowDatePicker(false);
  };

  const firstWeekday = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay();
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const calendarDays = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const selectedDate = parseDate(date);
  const todayDate = new Date();

  if (loadingData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{isEdit ? "编辑记录" : "记一笔"}</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* 金额 */}
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>金额（元）</Text>
          <View style={styles.amountRow}>
            <Text style={styles.yen}>¥</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor="rgba(255,255,255,0.5)"
              autoFocus
            />
          </View>
          {/* 快捷金额按钮 */}
          {!isEdit && (
            <View style={styles.quickAmountRow}>
              {QUICK_AMOUNTS.map((qa) => (
                <TouchableOpacity
                  key={qa}
                  onPress={() => handleQuickAmount(qa)}
                  style={styles.quickAmountBtn}
                >
                  <Text style={styles.quickAmountText}>{qa}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* 日期 */}
        <Text style={styles.sectionTitle}>日期</Text>
        <TouchableOpacity style={styles.dateSelector} onPress={openDatePicker} activeOpacity={0.75}>
          <View style={styles.dateSelectorLeft}>
            <View style={styles.dateIcon}>
              <Ionicons name="calendar-outline" size={22} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.dateValue}>{formatDateLabel(date)}</Text>
              <Text style={styles.dateMeta}>{date === formatDate(new Date()) ? "今天" : date}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        {/* 分类 */}
        <Text style={styles.sectionTitle}>选择分类</Text>
        <View style={styles.categoryGrid}>
          {(Object.entries(categoryConfig) as [ExpenseCategory, any][]).map(([key, config]) => (
            <TouchableOpacity
              key={key}
              style={[styles.categoryItem, category === key && styles.categoryActive]}
              onPress={() => setCategory(key)}
            >
              <Text style={{ fontSize: 28 }}>{config.emoji}</Text>
              <Text style={[styles.categoryLabel, category === key && { color: colors.primary, fontWeight: "600" }]}>{config.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 备注 */}
        <Text style={styles.sectionTitle}>备注</Text>
        <TextInput
          style={styles.input}
          value={note}
          onChangeText={setNote}
          placeholder="可选，如：中国石化加油站"
          placeholderTextColor={colors.textMuted}
        />

        {/* 连续记账模式 */}
        {!isEdit && (
          <TouchableOpacity
            style={styles.continuousModeRow}
            onPress={() => setContinuousMode(!continuousMode)}
            activeOpacity={0.7}
          >
            <View style={[styles.checkbox, continuousMode && styles.checkboxActive]}>
              {continuousMode && <Ionicons name="checkmark" size={16} color="#fff" />}
            </View>
            <Text style={styles.continuousModeText}>连续记账模式（保存后继续记录）</Text>
          </TouchableOpacity>
        )}

        {error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}
      </ScrollView>

      {/* 固定底部按钮 */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.saveBtn, (loading || !amount) && { opacity: 0.4 }]}
          onPress={handleSave}
          disabled={loading || !amount}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark" size={22} color="#fff" />
              <Text style={styles.saveBtnText}>{isEdit ? "更新" : "保存"}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <Modal visible={showDatePicker} transparent animationType="fade" onRequestClose={() => setShowDatePicker(false)}>
        <Pressable style={styles.dateModalOverlay} onPress={() => setShowDatePicker(false)}>
          <Pressable style={styles.dateModal}>
            <View style={styles.dateModalHeader}>
              <TouchableOpacity style={styles.monthBtn} onPress={() => changeCalendarMonth(-1)}>
                <Ionicons name="chevron-back" size={22} color={colors.text} />
              </TouchableOpacity>
              <Text style={styles.dateModalTitle}>
                {calendarMonth.getFullYear()}年{calendarMonth.getMonth() + 1}月
              </Text>
              <TouchableOpacity style={styles.monthBtn} onPress={() => changeCalendarMonth(1)}>
                <Ionicons name="chevron-forward" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((weekday) => (
                <Text key={weekday} style={styles.weekday}>{weekday}</Text>
              ))}
            </View>

            <View style={styles.calendarGrid}>
              {calendarDays.map((day, index) => {
                const isSelected = !!day
                  && selectedDate.getFullYear() === calendarMonth.getFullYear()
                  && selectedDate.getMonth() === calendarMonth.getMonth()
                  && selectedDate.getDate() === day;
                const isToday = !!day
                  && todayDate.getFullYear() === calendarMonth.getFullYear()
                  && todayDate.getMonth() === calendarMonth.getMonth()
                  && todayDate.getDate() === day;

                return day ? (
                  <TouchableOpacity
                    key={`${calendarMonth.toISOString()}-${day}`}
                    style={[styles.dayCell, isSelected && styles.dayCellSelected, isToday && !isSelected && styles.dayCellToday]}
                    onPress={() => handleSelectDate(day)}
                  >
                    <Text style={[styles.dayText, isSelected && styles.dayTextSelected, isToday && !isSelected && styles.dayTextToday]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View key={`empty-${index}`} style={styles.dayCell} />
                );
              })}
            </View>

            <View style={styles.dateModalFooter}>
              <TouchableOpacity style={styles.todayBtn} onPress={handleSelectToday}>
                <Text style={styles.todayBtnText}>今天</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelDateBtn} onPress={() => setShowDatePicker(false)}>
                <Text style={styles.cancelDateText}>取消</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 40) + 8 : 16, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "700", color: colors.text },
  amountCard: { marginHorizontal: 16, borderRadius: 20, backgroundColor: colors.primary, padding: 28, alignItems: "center", marginBottom: 20 },
  amountLabel: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginBottom: 8 },
  amountRow: { flexDirection: "row", alignItems: "center" },
  yen: { fontSize: 28, color: "rgba(255,255,255,0.8)", marginRight: 4 },
  amountInput: { fontSize: 48, fontWeight: "800", color: "#fff", minWidth: 120, textAlign: "center" },
  quickAmountRow: { flexDirection: "row", gap: 8, marginTop: 16 },
  quickAmountBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)" },
  quickAmountText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginHorizontal: 16, marginBottom: 12 },
  dateSelector: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: 16, marginBottom: 20, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  dateSelectorLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  dateIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.primaryBg },
  dateValue: { fontSize: 16, fontWeight: "700", color: colors.text },
  dateMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 12, marginBottom: 20, gap: 8 },
  categoryItem: { width: "22%", alignItems: "center", paddingVertical: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  categoryActive: { backgroundColor: colors.primaryBg, borderColor: colors.primaryBorder },
  categoryLabel: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  input: { marginHorizontal: 16, height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, fontSize: 16, color: colors.text, backgroundColor: colors.card, marginBottom: 16 },
  continuousModeRow: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, padding: 16, backgroundColor: "#E0F2FE", borderRadius: 14, marginBottom: 16 },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  continuousModeText: { flex: 1, fontSize: 14, color: colors.text },
  errorBox: { marginHorizontal: 16, backgroundColor: colors.dangerBg, borderRadius: 12, padding: 12 },
  errorText: { color: colors.danger, fontSize: 14 },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 32, backgroundColor: colors.background },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 16 },
  saveBtnText: { color: "#fff", fontSize: 18, fontWeight: "600" },
  dateModalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  dateModal: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32 },
  dateModalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  monthBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.card },
  dateModalTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
  weekRow: { flexDirection: "row", marginBottom: 8 },
  weekday: { width: `${100 / 7}%`, textAlign: "center", fontSize: 13, color: colors.textSecondary, fontWeight: "600" },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  dayCellSelected: { backgroundColor: colors.primary, borderRadius: 18 },
  dayCellToday: { backgroundColor: colors.primaryBg, borderRadius: 18 },
  dayText: { fontSize: 16, color: colors.text },
  dayTextSelected: { color: "#fff", fontWeight: "700" },
  dayTextToday: { color: colors.primary, fontWeight: "700" },
  dateModalFooter: { flexDirection: "row", gap: 12, marginTop: 16 },
  todayBtn: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 14, backgroundColor: colors.primary },
  todayBtnText: { fontSize: 16, fontWeight: "700", color: "#fff" },
  cancelDateBtn: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  cancelDateText: { fontSize: 16, fontWeight: "700", color: colors.textSecondary },
});
