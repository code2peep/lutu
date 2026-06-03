import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuthContext } from "../../App";
import { colors } from "../lib/colors";

export default function ProfileScreen() {
  const { user, logout } = useAuthContext();

  const handleLogout = () => {
    Alert.alert("退出登录", "确定要退出吗？", [
      { text: "取消", style: "cancel" },
      { text: "退出", style: "destructive", onPress: logout },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.title}>我的</Text>
      </View>

      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={28} color={colors.primary} />
        </View>
        <View>
          <Text style={styles.email}>{user?.email || "未登录"}</Text>
          <Text style={styles.plan}>免费版用户</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.menuItem}>
        <Ionicons name="help-circle-outline" size={22} color={colors.textSecondary} />
        <Text style={styles.menuText}>帮助与反馈</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuItem}>
        <Ionicons name="information-circle-outline" size={22} color={colors.textSecondary} />
        <Text style={styles.menuText}>关于路途</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </TouchableOpacity>

      <TouchableOpacity style={[styles.menuItem, { marginTop: 20 }]} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={22} color={colors.danger} />
        <Text style={[styles.menuText, { color: colors.danger }]}>退出登录</Text>
      </TouchableOpacity>

      <Text style={styles.version}>路途 v1.0.0 · MVP</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text },
  userCard: { flexDirection: "row", alignItems: "center", gap: 14, margin: 16, backgroundColor: colors.card, borderRadius: 20, padding: 20, shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 8, elevation: 1 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primaryBg, alignItems: "center", justifyContent: "center" },
  email: { fontSize: 16, fontWeight: "600", color: colors.text },
  plan: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 16, marginBottom: 2 },
  menuText: { flex: 1, fontSize: 16, color: colors.text },
  version: { textAlign: "center", marginTop: 40, fontSize: 12, color: colors.textMuted },
});
