import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Pressable, Share, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/api";
import { useApi } from "@/useApi";
import { articleHtml } from "@/html";
import { colors, spacing } from "@/theme";
import { ArticleView } from "@/components/ArticleView";
import { Button, ErrorView, LoadingView } from "@/components/ui";

export default function ServiceDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload } = useApi(() => api.service(String(slug)), String(slug));
  const service = data?.service;

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: service?.title ?? "Service",
          headerRight: service
            ? () => (
                <Pressable
                  onPress={() => void Share.share({ message: `${service.heading}\n${service.url}` })}
                  accessibilityRole="button"
                  accessibilityLabel="Share"
                  hitSlop={10}
                >
                  <Ionicons name="share-outline" size={22} color={colors.deep} />
                </Pressable>
              )
            : undefined,
        }}
      />
      {loading ? (
        <LoadingView />
      ) : error || !service ? (
        <ErrorView message={error ?? "Service not found."} onRetry={reload} />
      ) : (
        <>
          <ArticleView
            html={articleHtml({
              title: service.heading,
              meta: service.summary,
              content: service.content,
              format: service.contentFormat,
            })}
          />
          <View style={[styles.cta, { paddingBottom: insets.bottom + spacing.md }]}>
            <Button
              label="Enquire about this service"
              onPress={() =>
                router.navigate({ pathname: "/contact", params: { service: service.heading } })
              }
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  cta: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.white,
  },
});
