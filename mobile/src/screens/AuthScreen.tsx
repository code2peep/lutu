import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiLogin, apiRegister } from "../lib/api";
import { useAuthContext } from "../../App";
import { colors } from "../lib/colors";

export default function AuthScreen({ navigation }: any) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const { setUser } = useAuthContext();

  const handleSubmit = async () => {
    if (!email || !password) {
      setMessage({ type: "error", text: "请填写邮箱和密码" });
      return;
    }
    setLoading(true);
    setMessage(null);

    try {
      if (mode === "register") {
        const data = await apiRegister(email, password);
        setUser(data.user);
        setMessage({ type: "success", text: "注册成功！" });
      } else {
        const data = await apiLogin(email, password);
        setUser(data.user);
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "操作失败" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.header}>
        <View style={styles.logo}>
          <Ionicons name="car-sport" size={32} color={colors.primary} />
        </View>
        <Text style={styles.title}>路途</Text>
        <Text style={styles.subtitle}>自驾游AI助手</Text>
      </View>

      <View style={styles.card}>
        {/* Tab 切换 */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, mode === "login" && styles.tabActive]}
            onPress={() => { setMode("login"); setMessage(null); }}
          >
            <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>登录</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, mode === "register" && styles.tabActive]}
            onPress={() => { setMode("register"); setMessage(null); }}
          >
            <Text style={[styles.tabText, mode === "register" && styles.tabTextActive]}>注册</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.input}
          placeholder="邮箱地址"
          placeholderTextColor={colors.textMuted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder={mode === "register" ? "设置密码（至少6位）" : "密码"}
          placeholderTextColor={colors.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {message && (
          <View style={[styles.msg, message.type === "error" ? styles.msgError : styles.msgSuccess]}>
            <Text style={[styles.msgText, message.type === "error" ? { color: colors.danger } : { color: colors.primary }]}>
              {message.text}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>{mode === "login" ? "登录" : "注册"}</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>路途 © 2026</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  header: { alignItems: "center", marginBottom: 32 },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primaryBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: { fontSize: 28, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.border,
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  tabActive: { backgroundColor: colors.card, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  tabText: { fontSize: 15, color: colors.textMuted, fontWeight: "500" },
  tabTextActive: { color: colors.text, fontWeight: "600" },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
    marginBottom: 12,
    backgroundColor: colors.background,
  },
  msg: { borderRadius: 12, padding: 12, marginBottom: 12 },
  msgError: { backgroundColor: colors.dangerBg },
  msgSuccess: { backgroundColor: colors.primaryBg },
  msgText: { fontSize: 14 },
  btn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: "#fff", fontSize: 17, fontWeight: "600" },
  footer: { marginTop: 32, fontSize: 12, color: colors.textMuted },
});
