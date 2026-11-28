import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { FlatList, RefreshControl, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { api } from "@/api";
import { useApi } from "@/useApi";
import { colors, MAX_CONTENT_WIDTH, spacing, TWO_COLUMN_WIDTH } from "@/theme";
import { Card, ErrorView, LoadingView } from "@/components/ui";

export default function ServicesScreen() {
  const { width } = useWindowDimensions();
  const columns = width >= TWO_COLUMN_WIDTH ? 2 : 1;
  const { data, error, loading, refreshing, reload, refresh } = useApi(api.services);

  if (loading) return <LoadingView />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <FlatList
      key={`cols-${columns}`}
      data={data?.services ?? []}
      numColumns={columns}
      keyExtractor={(s) => s.slug}
      style={{ backgroundColor: colors.mist }}
      contentContainerStyle={styles.list}
      columnWrapperStyle={columns > 1 ? { gap: spacing.md } : undefined}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.deep} />}
      ListHeaderComponent={
        <Text style={styles.intro}>
          AI agents, chatbots, automation and custom software, built in Hyderabad for businesses across
          India and worldwide.
        </Text>
      }
      ListEmptyComponent={<Text style={styles.empty}>No services to show yet.</Text>}
      renderItem={({ item }) => (
        <Card
          onPress={() => router.push(`/services/${item.slug}`)}
          accessibilityLabel={item.heading}
          style={[styles.card, columns > 1 && { flex: 1 }]}
        >
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{item.heading}</Text>
              <Text style={styles.text}>{item.summary}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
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
  intro: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: spacing.sm },
  empty: { color: colors.muted, textAlign: "center", marginTop: spacing.xxl },
  card: {},
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  text: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
});
