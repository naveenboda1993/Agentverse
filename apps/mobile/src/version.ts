import Constants from "expo-constants";
import { Platform } from "react-native";

/** User-facing version from app.json ("1.2.0"). */
export const APP_VERSION = Constants.expoConfig?.version ?? "0.0.0";

export const PLATFORM: "android" | "ios" = Platform.OS === "ios" ? "ios" : "android";

/** "1.2.10" vs "1.2.9" → 1. Non-numeric parts count as 0. (Same as @agentverse/shared.) */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}
