import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState, type ReactNode } from "react";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import type { PlatformRelease } from "@agentverse/shared";
import { api } from "@/api";
import { APP_VERSION, compareVersions, PLATFORM } from "@/version";
import { colors, spacing } from "@/theme";
import { Button } from "@/components/ui";

/**
 * Checks GET /api/v1/config on launch (set in Admin → Apps):
 * - below the minimum version → blocking "Update required" screen
 * - below the latest version  → one dismissible "Update available" prompt
 * Small fixes ship without a store release through EAS Update (expo-updates).
 * If the check fails (offline), the app simply opens.
 */
export function UpdateGate({ children }: { children: ReactNode }) {
  const [required, setRequired] = useState<PlatformRelease | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .config()
      .then((config) => {
        if (cancelled) return;
        const release = config[PLATFORM];
        if (!release) return;
        if (compareVersions(APP_VERSION, release.minVersion) < 0) {
          setRequired(release);
        } else if (compareVersions(APP_VERSION, release.latestVersion) < 0) {
          Alert.alert(
            "Update available",
            `AgentVerse ${release.latestVersion} is available. Update now for the latest features and fixes.`,
            [
              { text: "Later", style: "cancel" },
              { text: "Update", onPress: () => void Linking.openURL(release.updateUrl) },
            ]
          );
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // The navigator always stays mounted (expo-router needs it); the update
  // screen covers it when the version is no longer supported.
  return (
    <>
      {children}
      {required ? (
        <View style={styles.screen}>
          <Ionicons name="cloud-download-outline" size={64} color={colors.deep} />
          <Text style={styles.title}>Update required</Text>
          <Text style={styles.text}>
            This version of AgentVerse ({APP_VERSION}) is no longer supported. Please update to
            version {required.minVersion} or later to continue.
          </Text>
          <Button label="Update now" onPress={() => void Linking.openURL(required.updateUrl)} />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.mist,
  },
  title: { color: colors.ink, fontSize: 24, fontWeight: "800" },
  text: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
    marginBottom: spacing.md,
    maxWidth: 420,
  },
});
