import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import type { PostSummary } from "@agentverse/shared";
import { api, errorMessage } from "@/api";
import { colors, MAX_CONTENT_WIDTH, spacing, TWO_COLUMN_WIDTH } from "@/theme";
import { Card, ErrorView, LoadingView, Pill } from "@/components/ui";
import { formatDate } from "@/format";

const PAGE_SIZE = 10;

export default function BlogScreen() {
  const { width } = useWindowDimensions();
  const columns = width >= TWO_COLUMN_WIDTH ? 2 : 1;

  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const loadPage = useCallback(async (next: number, mode: "initial" | "refresh" | "more") => {
    if (busy.current) return;
    busy.current = true;
    if (mode === "refresh") setRefreshing(true);
    if (mode === "more") setLoadingMore(true);
    setError(null);
    try {
      const res = await api.posts(next, PAGE_SIZE);
      setPosts((prev) => (next === 1 ? res.posts : [...prev, ...res.posts]));
      setPage(res.page);
      setHasMore(res.hasMore);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      busy.current = false;
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void loadPage(1, "initial");
  }, [loadPage]);

  if (loading) return <LoadingView />;
  if (error && posts.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadPage(1, "initial")} />;
  }

  return (
    <FlatList
      key={`cols-${columns}`}
      data={posts}
      numColumns={columns}
      keyExtractor={(p) => p.slug}
      style={{ backgroundColor: colors.mist }}
      contentContainerStyle={styles.list}
      columnWrapperStyle={columns > 1 ? { gap: spacing.md } : undefined}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadPage(1, "refresh")}
          tintColor={colors.deep}
        />
      }
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (hasMore && !loadingMore) void loadPage(page + 1, "more");
      }}
      ListEmptyComponent={<Text style={styles.empty}>No articles yet.</Text>}
      ListFooterComponent={
        loadingMore ? (
          <ActivityIndicator color={colors.deep} style={{ marginVertical: spacing.lg }} />
        ) : error ? (
          <Text style={styles.footerError}>{error}</Text>
        ) : null
      }
      renderItem={({ item }) => (
        <Card
          onPress={() => router.push(`/blog/${item.slug}`)}
          accessibilityLabel={item.title}
          style={[styles.card, columns > 1 && { flex: 1 }]}
        >
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.image}
              contentFit="cover"
              transition={150}
              accessibilityIgnoresInvertColors
            />
          ) : null}
          <View style={styles.body}>
            {item.category ? <Pill label={item.category} /> : null}
            <Text style={styles.title}>{item.title}</Text>
            {item.excerpt ? (
              <Text style={styles.excerpt} numberOfLines={3}>
                {item.excerpt}
              </Text>
            ) : null}
            <Text style={styles.meta}>
              {[item.author, formatDate(item.publishedAt), `${item.readingMinutes} min read`]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: spacing.lg,
    gap: spacing.md,
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: "center",
  },
  card: { padding: 0, overflow: "hidden" },
  image: { width: "100%", aspectRatio: 16 / 9, backgroundColor: colors.line },
  body: { padding: spacing.lg, gap: spacing.sm },
  title: { color: colors.ink, fontSize: 17, fontWeight: "700", lineHeight: 23 },
  excerpt: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  meta: { color: colors.muted, fontSize: 12 },
  empty: { color: colors.muted, textAlign: "center", marginTop: spacing.xxl },
  footerError: { color: colors.danger, textAlign: "center", marginVertical: spacing.lg },
});
