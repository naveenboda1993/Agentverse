import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { colors } from "@/theme";
import { usePushNotifications } from "@/push";
import { UpdateGate } from "@/components/UpdateGate";

export default function RootLayout() {
  usePushNotifications();

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <UpdateGate>
        <Stack
          screenOptions={{
            headerTintColor: colors.deep,
            headerTitleStyle: { color: colors.ink, fontWeight: "700" },
            headerBackButtonDisplayMode: "minimal",
            contentStyle: { backgroundColor: colors.mist },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="services/[slug]" options={{ title: "Service" }} />
          <Stack.Screen name="blog/[slug]" options={{ title: "Article" }} />
        </Stack>
      </UpdateGate>
    </SafeAreaProvider>
  );
}
