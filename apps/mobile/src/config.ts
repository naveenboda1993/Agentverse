import Constants from "expo-constants";

const fromAppConfig = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl;

/**
 * Base URL of the AgentVerse website/API. Override per build with
 * EXPO_PUBLIC_API_URL (e.g. a staging server), otherwise app.json → extra.apiUrl.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  fromAppConfig ||
  "https://agentverseai.in"
).replace(/\/$/, "");
