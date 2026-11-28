import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { colors } from "@/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

function tabIcon(name: IconName) {
  return ({ color, size }: { color: string; size: number }) => (
    <Ionicons name={name} color={color} size={size} />
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.deep,
        tabBarInactiveTintColor: colors.muted,
        headerTitleStyle: { color: colors.ink, fontWeight: "700" },
        sceneStyle: { backgroundColor: colors.mist },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", headerShown: false, tabBarIcon: tabIcon("home-outline") }}
      />
      <Tabs.Screen
        name="services"
        options={{ title: "Services", tabBarIcon: tabIcon("grid-outline") }}
      />
      <Tabs.Screen name="blog" options={{ title: "Blog", tabBarIcon: tabIcon("newspaper-outline") }} />
      <Tabs.Screen
        name="contact"
        options={{ title: "Contact us", tabBarIcon: tabIcon("chatbubbles-outline") }}
      />
    </Tabs>
  );
}
