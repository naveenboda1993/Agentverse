import { router, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "@/theme";
import { Button } from "@/components/ui";

export default function NotFoundScreen() {
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Not found" }} />
      <Text style={styles.title}>This page doesn&apos;t exist.</Text>
      <Button label="Go to home" onPress={() => router.replace("/")} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.mist,
  },
  title: { color: colors.ink, fontSize: 18, fontWeight: "700" },
});
