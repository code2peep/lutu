import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, StatusBar, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../lib/colors";
import { spotTypeConfig } from "../lib/types";
import type { Spot } from "../lib/types";

export default function SpotDetailScreen({ route, navigation }: any) {
  const spot: Spot = route.params.spot;
  const typeInfo = spotTypeConfig[spot.type] || spotTypeConfig.campsite;

  const facilities = [
    { label: "有水源", icon: "water" as const, active: spot.has_water },
    { label: "有电源", icon: "flash" as const, active: spot.has_electricity },
    { label: "有信号", icon: "wifi" as const, active: spot.has_signal },
    { label: "有厕所", icon: "business" as const, active: spot.has_toilet },
  ];

  const openMap = () => {
    if (spot.latitude && spot.longitude) {
      // 使用高德地图App的URL Scheme，如果没有安装则降级到网页版
      const amapAppUrl = `iosamap://path?sourceApplication=路途&sid=&slat=&slon=&sname=&did=&dlat=${spot.latitude}&dlon=${spot.longitude}&dname=${encodeURIComponent(spot.name)}&dev=0&t=0`;
      const amapWebUrl = `https://uri.amap.com/navigation?to=${spot.longitude},${spot.latitude},${encodeURIComponent(spot.name)}&mode=car&policy=1&src=路途`;
      
      // 尝试打开App，如果失败则打开网页
      Linking.canOpenURL(amapAppUrl).then(supported => {
        if (supported) {
          Linking.openURL(amapAppUrl);
        } else {
          Linking.openURL(amapWebUrl);
        }
      }).catch(() => {
        Linking.openURL(amapWebUrl);
      });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.backBtn}>
          <Ionicons name="share-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <View style={styles.titleRow}>
          <Text style={{ fontSize: 28 }}>{typeInfo.emoji}</Text>
          <Text style={styles.name}>{spot.name}</Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>{spot.province} · {spot.city}</Text>
          {spot.rating > 0 && <Text style={styles.rating}>⭐ {spot.rating}</Text>}
          {spot.is_free && <View style={styles.freeBadge}><Text style={styles.freeBadgeText}>免费</Text></View>}
        </View>

        {spot.description ? <View style={styles.card}><Text style={styles.desc}>{spot.description}</Text></View> : null}

        {spot.price_note ? (
          <View style={[styles.card, { flexDirection: "row", justifyContent: "space-between" }]}>
            <Text style={styles.cardLabel}>费用</Text>
            <Text style={styles.priceValue}>{spot.price_note}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>设施条件</Text>
          <View style={styles.facilityGrid}>
            {facilities.map((f) => (
              <View key={f.label} style={[styles.facilityItem, !f.active && { opacity: 0.3 }]}>
                <Ionicons name={f.icon} size={20} color={f.active ? colors.primary : colors.textMuted} />
                <Text style={styles.facilityText}>{f.label}</Text>
                <Text style={{ fontSize: 12, color: f.active ? colors.primary : colors.textMuted }}>{f.active ? "✓" : "✗"}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {spot.latitude && spot.longitude && (
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.navBtn} onPress={openMap} activeOpacity={0.85}>
            <Ionicons name="navigate" size={20} color="#fff" />
            <Text style={styles.navBtnText}>打开高德导航</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 12, paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 40) + 4 : 8, paddingBottom: 4 },
  backBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  name: { fontSize: 26, fontWeight: "800", color: colors.text, flex: 1 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16 },
  meta: { fontSize: 14, color: colors.textSecondary },
  rating: { fontSize: 14, color: "#F59E0B" },
  freeBadge: { backgroundColor: colors.primaryBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  freeBadgeText: { fontSize: 12, color: colors.primary, fontWeight: "600" },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 8, elevation: 1 },
  cardLabel: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 10 },
  desc: { fontSize: 15, color: colors.textSecondary, lineHeight: 22 },
  priceValue: { fontSize: 16, fontWeight: "700", color: colors.primary },
  facilityGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  facilityItem: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.background, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, width: "48%" },
  facilityText: { flex: 1, fontSize: 14, color: colors.text },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 32, backgroundColor: colors.background },
  navBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 16 },
  navBtnText: { color: "#fff", fontSize: 17, fontWeight: "600" },
});
