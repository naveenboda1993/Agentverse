import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { router, useRootNavigationState } from "expo-router";
import { useEffect, useRef } from "react";
import { Linking, Platform } from "react-native";
import { api } from "./api";
import { API_URL } from "./config";
import { APP_VERSION, PLATFORM } from "./version";

/**
 * Push notifications (Expo push service → FCM on Android, APNs on iOS).
 * No sign-in: the device registers its push token anonymously with
 * POST /api/v1/devices. Admin → Apps sends the notifications.
 */

// Show notifications as banners even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/**
 * Expo Go can't receive remote push on Android (removed in SDK 53) and uses
 * Expo's own project on iOS, so push only runs in real builds (EAS / dev builds).
 */
const PUSH_SUPPORTED = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

async function registerForPush(): Promise<void> {
  // Simulators and emulators can't receive push notifications.
  if (!PUSH_SUPPORTED || !Device.isDevice) return;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "AgentVerse updates",
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: "#0a3d91",
    });
  }

  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted;
  if (!granted && current.canAskAgain) {
    granted = (await Notifications.requestPermissionsAsync()).granted;
  }
  if (!granted) return;

  const id = projectId();
  if (!id) {
    if (__DEV__) console.warn("Push disabled: run `eas init` to add extra.eas.projectId to app.json.");
    return;
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
  await api.registerDevice({
    token,
    platform: PLATFORM,
    appVersion: APP_VERSION,
    deviceName: Device.modelName ?? undefined,
  });
}

/** Website paths that have a screen in the app. Everything else opens in the browser. */
function openTarget(data: Record<string, unknown> | undefined): void {
  const path = typeof data?.path === "string" ? data.path : "";
  const url = typeof data?.url === "string" ? data.url : "";

  const inApp = /^\/(blog|services)\/[^/?#]+$/.test(path) || ["/", "/blog", "/services", "/contact"].includes(path);
  if (inApp) {
    router.push(path);
    return;
  }
  const target = url || (path ? `${API_URL}${path}` : "");
  if (target.startsWith("https://") || target.startsWith("http://")) void Linking.openURL(target);
}

/** Call once from the root layout. */
export function usePushNotifications(): void {
  const handled = useRef<string | null>(null);
  const lastResponse = Notifications.useLastNotificationResponse();

  // The navigator must be mounted before router.push (cold start from a tap).
  const navigationReady = !!useRootNavigationState()?.key;

  useEffect(() => {
    if (!PUSH_SUPPORTED) return;
    registerForPush().catch(() => {
      // Registration is retried on the next launch.
    });
    // A token can change (reinstall, OS refresh): register the new one.
    const sub = Notifications.addPushTokenListener(() => {
      registerForPush().catch(() => undefined);
    });
    return () => sub.remove();
  }, []);

  // Tapping a notification (also when it launched the app).
  useEffect(() => {
    if (!lastResponse || !navigationReady) return;
    if (lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const key = lastResponse.notification.request.identifier;
    if (handled.current === key) return;
    handled.current = key;
    openTarget(lastResponse.notification.request.content.data);
  }, [lastResponse, navigationReady]);
}
