import React, { useState, useRef, useEffect } from "react";
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, StatusBar, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { colors } from "../lib/colors";
import { API_BASE, getToken } from "../lib/api";

interface Message { role: "user" | "assistant"; content: string; }

const STORAGE_KEY = "xinlutu_ai_messages";

const quickActions = [
  { icon: "navigate" as const, label: "路线规划", type: "route", placeholder: "如：从成都到拉萨" },
  { icon: "create" as const, label: "旅途文案", type: "copywriting", placeholder: "如：青海湖露营看日落" },
  { icon: "location" as const, label: "推荐", type: "recommend", placeholder: "如：甘南地区" },
];

export default function AIScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeType, setActiveType] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  // 加载历史消息
  useEffect(() => {
    loadMessages();
  }, []);

  // 保存消息
  useEffect(() => {
    if (messages.length > 0) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  const loadMessages = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved));
    } catch (e) {
      console.error("Failed to load messages:", e);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const msg = input;
    setMessages((p) => [...p, { role: "user", content: msg }]);
    setInput("");
    setLoading(true);
    try {
      const token = await getToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/api/ai`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: msg,
          type: activeType || "chat",
          history: messages // 发送对话历史
        }),
      });
      const data = await res.json();
      setMessages((p) => [...p, { role: "assistant", content: data.reply || data.error || "请求失败" }]);
    } catch { setMessages((p) => [...p, { role: "assistant", content: "网络错误" }]); }
    finally { setLoading(false); setActiveType(null); }
  };

  const copyMessage = async (content: string) => {
    await Clipboard.setStringAsync(content);
    Alert.alert("已复制", "消息已复制到剪贴板");
  };

  const clearMessages = () => {
    Alert.alert("清空对话", "确定要清空所有对话吗？", [
      { text: "取消", style: "cancel" },
      {
        text: "确定",
        style: "destructive",
        onPress: async () => {
          setMessages([]);
          await AsyncStorage.removeItem(STORAGE_KEY);
        }
      }
    ]);
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
          <Ionicons name="sparkles" size={20} color={colors.primary} />
          <Text style={styles.title}>AI 助手</Text>
        </View>
        {messages.length > 0 && (
          <TouchableOpacity onPress={clearMessages} style={styles.clearBtn}>
            <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ padding: 16, paddingBottom: 8, flexGrow: 1 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd()}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="sparkles" size={40} color={colors.primaryBorder} />
            <Text style={styles.emptyTitle}>你好！我是路途AI助手</Text>
            <Text style={styles.emptySubtitle}>试试下面的快捷功能</Text>
            <View style={styles.quickRow}>
              {quickActions.map((a) => (
                <TouchableOpacity key={a.type} style={styles.quickBtn} onPress={() => { setActiveType(a.type); }}>
                  <Ionicons name={a.icon} size={22} color={colors.primary} />
                  <Text style={styles.quickLabel}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={item.role === "assistant" ? 0.7 : 1}
            onLongPress={item.role === "assistant" ? () => copyMessage(item.content) : undefined}
            style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.aiBubble]}
          >
            <Text style={[styles.bubbleText, item.role === "user" && { color: "#fff" }]}>{item.content}</Text>
          </TouchableOpacity>
        )}
      />

      {loading && <View style={styles.loadingRow}><ActivityIndicator color={colors.primary} size="small" /><Text style={styles.loadingText}>思考中...</Text></View>}

      <View style={styles.inputBar}>
        {activeType && <View style={styles.typeTag}><Text style={styles.typeTagText}>{quickActions.find(a => a.type === activeType)?.label}</Text><TouchableOpacity onPress={() => setActiveType(null)}><Text style={styles.typeTagClose}>✕</Text></TouchableOpacity></View>}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder={activeType ? quickActions.find(a => a.type === activeType)?.placeholder : "问我自驾游问题..."}
            placeholderTextColor={colors.textMuted}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
          />
          <TouchableOpacity style={[styles.sendBtn, (!input.trim() || loading) && { opacity: 0.4 }]} onPress={sendMessage} disabled={!input.trim() || loading}>
            <Ionicons name="send" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 20, fontWeight: "700", color: colors.text },
  clearBtn: { padding: 8 },
  empty: { alignItems: "center", paddingTop: 40, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: "600", color: colors.text, marginTop: 8 },
  emptySubtitle: { fontSize: 14, color: colors.textMuted },
  quickRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  quickBtn: { alignItems: "center", gap: 6, backgroundColor: colors.card, borderRadius: 16, padding: 16, width: 90, borderWidth: 1, borderColor: colors.border },
  quickLabel: { fontSize: 13, fontWeight: "500", color: colors.text },
  bubble: { maxWidth: "85%", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 8 },
  userBubble: { alignSelf: "flex-end", backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  aiBubble: { alignSelf: "flex-start", backgroundColor: colors.card, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
  bubbleText: { fontSize: 15, lineHeight: 22, color: colors.text },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingBottom: 8 },
  loadingText: { fontSize: 13, color: colors.textMuted },
  inputBar: { borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 12, paddingTop: 8, paddingBottom: Platform.OS === "ios" ? 34 : 16 },
  typeTag: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6, marginLeft: 4 },
  typeTagText: { fontSize: 12, color: colors.primary, fontWeight: "600", backgroundColor: colors.primaryBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  typeTagClose: { fontSize: 12, color: colors.textMuted, marginLeft: 2 },
  inputRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, fontSize: 16, color: colors.text, backgroundColor: colors.background },
  sendBtn: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
});
