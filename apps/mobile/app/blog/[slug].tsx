import Ionicons from "@expo/vector-icons/Ionicons";
import { Stack, useLocalSearchParams } from "expo-router";
import { Pressable, Share, StyleSheet, View } from "react-native";
import { api } from "@/api";
import { useApi } from "@/useApi";
import { articleHtml } from "@/html";
import { formatDate } from "@/format";
import { colors } from "@/theme";
import { ArticleView } from "@/components/ArticleView";
import { ErrorView, LoadingView } from "@/components/ui";

export default function PostScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error, loading, reload } = useApi(() => api.post(String(slug)), String(slug));
  const post = data?.post;

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: post?.category || "Article",
          headerRight: post
            ? () => (
                <Pressable
                  onPress={() => void Share.share({ message: `${post.title}\n${post.url}` })}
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
      ) : error || !post ? (
        <ErrorView message={error ?? "Article not found."} onRetry={reload} />
      ) : (
        <ArticleView
          html={articleHtml({
            title: post.title,
            meta: [post.author, formatDate(post.publishedAt), `${post.readingMinutes} min read`]
              .filter(Boolean)
              .join(" · "),
            imageUrl: post.imageUrl,
            content: post.content,
            format: post.contentFormat,
          })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
});
