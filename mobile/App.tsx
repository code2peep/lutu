import React, { useState, useEffect, createContext, useContext, useCallback } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { View, Text, ActivityIndicator, StatusBar, Platform } from "react-native";
import { apiGetMe, apiLogout } from "./src/lib/api";
import type { AuthUser } from "./src/lib/api";
import { colors } from "./src/lib/colors";

import AuthScreen from "./src/screens/AuthScreen";
import HomeScreen from "./src/screens/HomeScreen";
import AddExpenseScreen from "./src/screens/AddExpenseScreen";
import StatsScreen from "./src/screens/StatsScreen";
import DiscoverScreen from "./src/screens/DiscoverScreen";
import SpotDetailScreen from "./src/screens/SpotDetailScreen";
import AIScreen from "./src/screens/AIScreen";
import ProfileScreen from "./src/screens/ProfileScreen";

// Auth Context
interface AuthContextType {
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  logout: async () => {},
});

export function useAuthContext() {
  return useContext(AuthContext);
}

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const STATUSBAR_HEIGHT = Platform.OS === "android" ? (StatusBar.currentHeight || 40) : 0;

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopColor: colors.border,
          height: Platform.OS === "ios" ? 85 : 70,
          paddingTop: 8,
          paddingBottom: Platform.OS === "ios" ? 25 : 12,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = "home";
          if (route.name === "Home") iconName = "wallet";
          else if (route.name === "Discover") iconName = "location";
          else if (route.name === "AI") iconName = "sparkles";
          else if (route.name === "Profile") iconName = "person";
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: "记账" }} />
      <Tab.Screen name="Discover" component={DiscoverScreen} options={{ tabBarLabel: "发现" }} />
      <Tab.Screen name="AI" component={AIScreen} options={{ tabBarLabel: "AI" }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: "我的" }} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGetMe().then(({ user }) => {
      setUser(user);
      setLoading(false);
    });
  }, []);

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", paddingTop: STATUSBAR_HEIGHT }}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} translucent />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.textMuted, fontSize: 14 }}>加载中...</Text>
      </View>
    );
  }

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      <NavigationContainer>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} translucent />
        <View style={{ flex: 1, paddingTop: STATUSBAR_HEIGHT, backgroundColor: colors.background }}>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {!user ? (
              <Stack.Screen name="Auth" component={AuthScreen} />
            ) : (
              <>
                <Stack.Screen name="Main" component={TabNavigator} />
                <Stack.Screen name="AddExpense" component={AddExpenseScreen} options={{ animation: "slide_from_bottom" }} />
                <Stack.Screen name="Stats" component={StatsScreen} />
                <Stack.Screen name="SpotDetail" component={SpotDetailScreen} />
              </>
            )}
          </Stack.Navigator>
        </View>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}
