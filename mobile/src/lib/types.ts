export type ExpenseCategory =
  | "fuel"
  | "toll"
  | "hotel"
  | "food"
  | "parking"
  | "ticket"
  | "repair"
  | "other";

export interface Trip {
  id: string;
  user_id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Expense {
  id: string;
  user_id: string;
  trip_id: string | null;
  amount: number;
  category: ExpenseCategory;
  note: string;
  expense_date: string;
  created_at: string;
}

export const categoryConfig: Record<
  ExpenseCategory,
  { label: string; emoji: string; color: string }
> = {
  fuel: { label: "油费", emoji: "⛽", color: "text-orange-400" },
  toll: { label: "过路费", emoji: "🛣️", color: "text-blue-400" },
  hotel: { label: "住宿", emoji: "🏨", color: "text-purple-400" },
  food: { label: "餐饮", emoji: "🍜", color: "text-red-400" },
  parking: { label: "停车", emoji: "🅿️", color: "text-cyan-400" },
  ticket: { label: "门票", emoji: "🎫", color: "text-pink-400" },
  repair: { label: "维修", emoji: "🔧", color: "text-yellow-400" },
  other: { label: "其他", emoji: "📦", color: "text-gray-400" },
};

export type SpotType = "campsite" | "scenic" | "rest" | "gas";

export interface Spot {
  id: string;
  name: string;
  type: SpotType;
  description: string;
  latitude: number | null;
  longitude: number | null;
  province: string;
  city: string;
  address: string;
  has_water: boolean;
  has_electricity: boolean;
  has_toilet: boolean;
  has_signal: boolean;
  is_free: boolean;
  price_note: string;
  rating: number;
  review_count: number;
  image_url: string;
  created_at: string;
}

export const spotTypeConfig: Record<SpotType, { label: string; emoji: string; color: string }> = {
  campsite: { label: "营地", emoji: "⛺", color: "text-emerald-400" },
  scenic: { label: "景点", emoji: "🏔️", color: "text-blue-400" },
  rest: { label: "服务区", emoji: "🅿️", color: "text-amber-400" },
  gas: { label: "加油站", emoji: "⛽", color: "text-orange-400" },
};
