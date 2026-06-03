"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Send, Loader2, Route, PenLine, MapPin, Sparkles, Copy, Trash2, Check } from "lucide-react";
import Link from "next/link";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const quickActions = [
  { icon: Route, label: "路线规划", type: "route", placeholder: "如：从成都到拉萨，5天行程" },
  { icon: PenLine, label: "旅途文案", type: "copywriting", placeholder: "如：在青海湖边露营看日落" },
  { icon: MapPin, label: "目的地推荐", type: "recommend", placeholder: "如：甘南地区" },
];

const STORAGE_KEY = "xinlutu_ai_messages";

export default function AIPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 加载历史消息
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load messages:", e);
      }
    }
  }, []);

  // 保存消息到本地存储
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text?: string, type?: string) => {
    const message = text || input;
    if (!message.trim()) return;

    const newUserMsg: Message = { role: "user", content: message };
    setMessages((prev) => [...prev, newUserMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          type: type || activeType || "chat",
          history: messages // 发送对话历史
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply || data.error || "请求失败" },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "网络错误，请稍后重试" },
      ]);
    } finally {
      setLoading(false);
      setActiveType(null);
    }
  };

  const handleQuickAction = (type: string, placeholder: string) => {
    setActiveType(type);
    setInput("");
    const inputEl = document.querySelector<HTMLInputElement>("input[type=text]");
    inputEl?.setAttribute("placeholder", placeholder);
    inputEl?.focus();
  };

  const copyMessage = async (content: string, index: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (e) {
      console.error("Failed to copy:", e);
    }
  };

  const clearMessages = () => {
    if (confirm("确定要清空所有对话吗？")) {
      setMessages([]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* 顶部 */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3 bg-white border-b border-gray-100">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full">
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-green-600" />
            AI 助手
          </h1>
          <p className="text-xs text-gray-400">路线规划 · 旅途文案 · 目的地推荐</p>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full text-gray-400 hover:text-red-500"
            onClick={clearMessages}
            title="清空对话"
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        )}
      </div>

      {/* 消息区域 */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
              <Sparkles className="h-8 w-8 text-green-400" />
            </div>
            <p className="text-lg font-semibold text-gray-700 mb-2">你好！我是路途AI助手</p>
            <p className="text-sm text-gray-400 mb-6">试试下面的快捷功能，或直接问我任何自驾游问题</p>

            {/* 快捷功能 */}
            <div className="grid grid-cols-3 gap-3 w-full max-w-sm">
              {quickActions.map((action) => (
                <button
                  key={action.type}
                  onClick={() => handleQuickAction(action.type, action.placeholder)}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm hover:shadow-md hover:border-green-200 transition-all"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
                    <action.icon className="h-5 w-5 text-green-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{action.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} group`}>
              <div className="relative">
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-green-600 text-white rounded-br-sm"
                      : "bg-white text-gray-800 border border-gray-100 shadow-sm rounded-bl-sm"
                  }`}
                >
                  {msg.content}
                </div>
                {msg.role === "assistant" && (
                  <button
                    onClick={() => copyMessage(msg.content, i)}
                    className="absolute -bottom-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white border border-gray-200 rounded-full p-1.5 shadow-sm hover:bg-gray-50"
                    title="复制"
                  >
                    {copiedIndex === i ? (
                      <Check className="h-3.5 w-3.5 text-green-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-gray-600" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
              <Loader2 className="h-5 w-5 animate-spin text-green-500" />
            </div>
          </div>
        )}
      </div>

      {/* 输入区 */}
      <div className="border-t border-gray-100 bg-white px-4 py-3 pb-20">
        {activeType && (
          <div className="mb-2 flex items-center gap-2">
            <span className="text-xs text-green-600 font-medium bg-green-50 px-2 py-1 rounded-full">
              {quickActions.find((a) => a.type === activeType)?.label}
            </span>
            <button onClick={() => setActiveType(null)} className="text-xs text-gray-400">✕ 取消</button>
          </div>
        )}
        <div className="flex gap-2">
          <Input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !loading && sendMessage()}
            placeholder={activeType ? quickActions.find((a) => a.type === activeType)?.placeholder : "问我任何自驾游问题..."}
            className="flex-1 h-12 text-base border-gray-200 rounded-xl"
            disabled={loading}
          />
          <Button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            className="h-12 w-12 rounded-xl bg-green-600 hover:bg-green-700 shrink-0"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
