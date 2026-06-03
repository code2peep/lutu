import React, { useState, useRef, useEffect } from "react";
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, StatusBar, Alert, Modal, Pressable, Share, ScrollView } from "react-native";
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
  const [selectedMessage, setSelectedMessage] = useState<{ message: Message; index: number } | null>(null);
  const [selectTextContent, setSelectTextContent] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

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

  useEffect(() => {
    scrollToLatest();
  }, [messages, loading]);

  const scrollToLatest = (animated = true) => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated });
    }, 80);
  };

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
    setSelectedMessage(null);
    Alert.alert("已复制", "消息已复制到剪贴板");
  };

  const editMessage = (content: string) => {
    setInput(content);
    setSelectedMessage(null);
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const followUpMessage = (content: string) => {
    setInput(`基于这段内容继续追问：\n${content}\n\n`);
    setSelectedMessage(null);
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const selectMessageText = (content: string) => {
    setSelectedMessage(null);
    setSelectTextContent(content);
  };

  const shareMessage = async (content: string) => {
    setSelectedMessage(null);
    try {
      await Share.share({ message: content });
    } catch {
      Alert.alert("分享失败", "请稍后重试");
    }
  };

  const deleteMessage = (index: number) => {
    Alert.alert("删除消息", "确定要删除这条消息吗？", [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: () => {
          setSelectedMessage(null);
          setMessages((prev) => {
            const next = prev.filter((_, i) => i !== index);
            if (next.length > 0) {
              AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            } else {
              AsyncStorage.removeItem(STORAGE_KEY);
            }
            return next;
          });
        },
      },
    ]);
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
        onContentSizeChange={() => scrollToLatest(false)}
        onLayout={() => scrollToLatest(false)}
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
        renderItem={({ item, index }) => (
          <TouchableOpacity
            activeOpacity={0.75}
            onLongPress={() => setSelectedMessage({ message: item, index })}
            style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.aiBubble]}
          >
            <Text selectable style={[styles.bubbleText, item.role === "user" && { color: "#fff" }]}>{item.content}</Text>
          </TouchableOpacity>
        )}
      />

      {loading && <View style={styles.loadingRow}><ActivityIndicator color={colors.primary} size="small" /><Text style={styles.loadingText}>思考中...</Text></View>}

      <View style={styles.inputBar}>
        {activeType && <View style={styles.typeTag}><Text style={styles.typeTagText}>{quickActions.find(a => a.type === activeType)?.label}</Text><TouchableOpacity onPress={() => setActiveType(null)}><Text style={styles.typeTagClose}>✕</Text></TouchableOpacity></View>}
        <View style={styles.inputRow}>
          <TextInput
            ref={inputRef}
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

      <Modal visible={!!selectedMessage} transparent animationType="fade" onRequestClose={() => setSelectedMessage(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSelectedMessage(null)}>
          <Pressable style={styles.actionMenu}>
            <View style={styles.actionTopRow}>
              <TouchableOpacity style={styles.actionTopItem} onPress={() => selectedMessage && copyMessage(selectedMessage.message.content)}>
                <Ionicons name="copy-outline" size={24} color={colors.text} />
                <Text style={styles.actionTopText}>复制</Text>
              </TouchableOpacity>
              <View style={styles.actionDivider} />
              <TouchableOpacity style={styles.actionTopItem} onPress={() => selectedMessage && editMessage(selectedMessage.message.content)}>
                <Ionicons name="create-outline" size={24} color={colors.text} />
                <Text style={styles.actionTopText}>修改</Text>
              </TouchableOpacity>
              <View style={styles.actionDivider} />
              <TouchableOpacity style={styles.actionTopItem} onPress={() => selectedMessage && followUpMessage(selectedMessage.message.content)}>
                <Ionicons name="chatbubble-ellipses-outline" size={24} color={colors.text} />
                <Text style={styles.actionTopText}>追问</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.actionRow} onPress={() => selectedMessage && selectMessageText(selectedMessage.message.content)}>
              <Ionicons name="text-outline" size={22} color={colors.text} />
              <Text style={styles.actionText}>选取文字</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionRow} onPress={() => selectedMessage && shareMessage(selectedMessage.message.content)}>
              <Ionicons name="share-social-outline" size={22} color={colors.text} />
              <Text style={styles.actionText}>分享</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionRow, styles.deleteAction]} onPress={() => selectedMessage && deleteMessage(selectedMessage.index)}>
              <Ionicons name="trash-outline" size={22} color={colors.danger} />
              <Text style={[styles.actionText, { color: colors.danger }]}>删除</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={!!selectTextContent} transparent animationType="slide" onRequestClose={() => setSelectTextContent(null)}>
        <View style={styles.textSelectOverlay}>
          <View style={styles.textSelectPanel}>
            <View style={styles.textSelectHeader}>
              <Text style={styles.textSelectTitle}>选取文字</Text>
              <TouchableOpacity onPress={() => setSelectTextContent(null)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <Text selectable style={styles.selectableText}>{selectTextContent}</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", alignItems: "center", padding: 24 },
  actionMenu: { width: "100%", maxWidth: 340, backgroundColor: colors.card, borderRadius: 18, overflow: "hidden" },
  actionTopRow: { flexDirection: "row", paddingVertical: 16 },
  actionTopItem: { flex: 1, alignItems: "center", gap: 6 },
  actionTopText: { fontSize: 15, fontWeight: "600", color: colors.text },
  actionDivider: { width: 1, backgroundColor: colors.border },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 22, paddingVertical: 16, borderTopWidth: 1, borderColor: colors.border },
  actionText: { fontSize: 16, color: colors.text, fontWeight: "500" },
  deleteAction: { backgroundColor: "#fff" },
  textSelectOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" },
  textSelectPanel: { maxHeight: "75%", backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  textSelectHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  textSelectTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  selectableText: { fontSize: 16, lineHeight: 24, color: colors.text },
});
