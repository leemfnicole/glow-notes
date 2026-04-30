import { Tabs } from "expo-router";
import { Home, Calendar, User, Package } from "lucide-react-native";
import { Platform } from "react-native";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "rgba(58, 17, 28, 0.95)",
          borderTopWidth: 1,
          borderTopColor: "rgba(255,255,255,0.1)",
          paddingTop: 8,
          paddingBottom: Platform.OS === "ios" ? 28 : 12,
        },
        tabBarActiveTintColor: "#F7D1D7",
        tabBarInactiveTintColor: "rgba(255,255,255,0.4)",
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "500",
          textTransform: "uppercase",
          letterSpacing: 1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Home color={color} size={22} strokeWidth={2.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="routines"
        options={{
          title: "Routines",
          tabBarIcon: ({ color, size }) => (
            <Calendar color={color} size={22} strokeWidth={2.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: "Stash",
          tabBarIcon: ({ color, size }) => (
            <Package color={color} size={22} strokeWidth={2.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <User color={color} size={22} strokeWidth={2.5} />
          ),
        }}
      />
    </Tabs>
  );
}
