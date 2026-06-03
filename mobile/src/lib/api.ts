import AsyncStorage from "@react-native-async-storage/async-storage";

// API 基础地址 - 开发环境使用本地地址，生产环境使用HTTPS域名
export const API_BASE = __DEV__ ? "http://172.20.10.3:3000" : "https://xinlutu.make.net.cn";

const TOKEN_KEY = "xinlutu_token";

// Token 管理
export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// 通用 API 请求
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }
  return data as T;
}

// 认证 API
export interface AuthUser {
  id: string;
  email: string;
}

interface AuthResponse {
  user: AuthUser;
  token: string;
}

export async function apiLogin(email: string, password: string): Promise<AuthResponse> {
  const data = await request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  await setToken(data.token);
  return data;
}

export async function apiRegister(email: string, password: string): Promise<AuthResponse> {
  const data = await request<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  await setToken(data.token);
  return data;
}

export async function apiGetMe(): Promise<{ user: AuthUser | null }> {
  try {
    return await request<{ user: AuthUser }>("/api/auth/me");
  } catch {
    return { user: null };
  }
}

export async function apiLogout(): Promise<void> {
  try {
    await request("/api/auth/me", { method: "DELETE" });
  } catch {
    // ignore
  }
  await clearToken();
}

// 开销 API
import type { Expense } from "./types";

export interface ExpenseFilters {
  category?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: string;
  maxAmount?: string;
  search?: string;
}

export async function apiGetExpenses(filters?: ExpenseFilters): Promise<Expense[]> {
  const searchParams = new URLSearchParams();
  if (filters?.category) searchParams.set("category", filters.category);
  if (filters?.startDate) searchParams.set("startDate", filters.startDate);
  if (filters?.endDate) searchParams.set("endDate", filters.endDate);
  if (filters?.minAmount) searchParams.set("minAmount", filters.minAmount);
  if (filters?.maxAmount) searchParams.set("maxAmount", filters.maxAmount);
  if (filters?.search) searchParams.set("search", filters.search);
  const qs = searchParams.toString();
  return request<Expense[]>(`/api/expenses${qs ? `?${qs}` : ""}`);
}

export async function apiGetExpense(id: string): Promise<Expense> {
  return request<Expense>(`/api/expenses/${id}`);
}

export async function apiCreateExpense(data: {
  amount: number;
  category: string;
  note: string;
  expense_date: string;
}): Promise<Expense> {
  return request<Expense>("/api/expenses", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function apiUpdateExpense(id: string, data: {
  amount: number;
  category: string;
  note: string;
  expense_date: string;
}): Promise<Expense> {
  return request<Expense>(`/api/expenses/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function apiDeleteExpense(id: string): Promise<void> {
  await request(`/api/expenses/${id}`, { method: "DELETE" });
}

// 营地/景点 API
import type { Spot } from "./types";

export async function apiGetSpots(params?: {
  type?: string;
  search?: string;
}): Promise<Spot[]> {
  const searchParams = new URLSearchParams();
  if (params?.type && params.type !== "all") searchParams.set("type", params.type);
  if (params?.search) searchParams.set("search", params.search);
  const qs = searchParams.toString();
  return request<Spot[]>(`/api/spots${qs ? `?${qs}` : ""}`);
}

// 收藏 API
export interface FavoriteSpot {
  id: string;
  spot_id: string;
  note: string;
  created_at: string;
  spot: Spot;
}

export async function apiGetFavorites(): Promise<FavoriteSpot[]> {
  return request<FavoriteSpot[]>("/api/favorites");
}

export async function apiAddFavorite(spotId: string, note?: string): Promise<FavoriteSpot> {
  return request<FavoriteSpot>("/api/favorites", {
    method: "POST",
    body: JSON.stringify({ spot_id: spotId, note: note || "" }),
  });
}

export async function apiRemoveFavorite(spotId: string): Promise<void> {
  await request(`/api/favorites?spot_id=${spotId}`, { method: "DELETE" });
}

export async function apiCheckFavorite(spotId: string): Promise<boolean> {
  try {
    const favorites = await apiGetFavorites();
    return favorites.some(f => f.spot_id === spotId);
  } catch {
    return false;
  }
}
