import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ComponentProps } from "react";
import { api } from "@/api";
import { useApi } from "@/useApi";
import { colors, radius, spacing, TWO_COLUMN_WIDTH } from "@/theme";
import { Button, Card, Container, ErrorView, LoadingView, Pill, SectionTitle } from "@/components/ui";
import { formatDate } from "@/format";
import {
  AgentComparison,
  CaseStudies,
  ContactBand,
  Faqs,
  Highlights,
  HowWeWork,
  Industries,
  WhatWeDo,
} from "@/components/home";

type IconName = ComponentProps<typeof Ionicons>["name"];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const twoColumns = width >= TWO_COLUMN_WIDTH;
  const { data, error, loading, refreshing, reload, refresh } = useApi(api.home);

  if (loading) return <LoadingView />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const { site, services, latestPosts, intro } = data;
  const quickActions: { icon: IconName; label: string; url: string }[] = [
    ...(site.phone ? [{ icon: "call-outline" as const, label: "Call", url: `tel:${site.phone.replace(/[^\d+]/g, "")}` }] : []),
    ...(site.whatsapp ? [{ icon: "logo-whatsapp" as const, label: "WhatsApp", url: `https://wa.me/${site.whatsapp}` }] : []),
    { icon: "mail-outline", label: "Email", url: `mailto:${site.email}` },
    { icon: "globe-outline", label: "Website", url: site.website },
  ];

  return (
    <ScrollView
      style={{ backgroundColor: colors.mist }}
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.deep} />}
    >
      {/* Hero */}
      <View style={[styles.hero, { paddingTop: insets.top + spacing.xl }]}>
        <Container>
          <View style={styles.brandRow}>
            <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
            <Text style={styles.brand}>{site.name}</Text>
          </View>
          {intro ? (
            <>
              <Text style={styles.heroEyebrow}>{intro.eyebrow}</Text>
              <Text style={styles.heroTitle}>
                {intro.headline.map((line, i) => (
                  <Text key={line} style={i === intro.headline.length - 1 ? styles.heroAccent : undefined}>
                    {line}
                    {i < intro.headline.length - 1 ? "\n" : ""}
                  </Text>
                ))}
              </Text>
              <Text style={styles.heroText}>{intro.text}</Text>
            </>
          ) : (
            <>
              <Text style={styles.heroTitle}>AI Agents &amp; Business Automation Company in {site.location.city}</Text>
              <Text style={styles.heroText}>{site.description}</Text>
            </>
          )}
          <View style={[styles.heroButtons, twoColumns && { flexDirection: "row" }]}>
            <Button label="Talk to us" onPress={() => router.navigate("/contact")} style={styles.heroButton} />
            <Button
              label="Explore services"
              variant="light"
              onPress={() => router.navigate("/services")}
              style={styles.heroButton}
            />
          </View>
          {data.highlights?.length ? <Highlights items={data.highlights} /> : null}
        </Container>
      </View>

      <Container>
        {/* Quick contact */}
        <View style={styles.quickRow}>
          {quickActions.map((a) => (
            <Pressable
              key={a.label}
              onPress={() => void Linking.openURL(a.url)}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              style={({ pressed }) => [styles.quick, pressed && { opacity: 0.7 }]}
            >
              <Ionicons name={a.icon} size={22} color={colors.deep} />
              <Text style={styles.quickLabel}>{a.label}</Text>
            </Pressable>
          ))}
        </View>

        {data.whatWeDo ? (
          <WhatWeDo intro={data.whatWeDo} items={data.whatWeDo.items} twoColumns={twoColumns} />
        ) : null}

        {data.agentComparison ? (
          <AgentComparison
            intro={data.agentComparison}
            chatbot={data.agentComparison.chatbot}
            agent={data.agentComparison.agent}
            twoColumns={twoColumns}
          />
        ) : null}

        {data.process ? <HowWeWork intro={data.process} steps={data.process.steps} /> : null}

        {/* Services */}
        <View style={styles.section}>
          <SectionTitle eyebrow="Services" title="Our services" />
          <View style={styles.grid}>
            {services.slice(0, 4).map((s) => (
              <Card
                key={s.slug}
                onPress={() => router.push(`/services/${s.slug}`)}
                accessibilityLabel={s.heading}
                style={[styles.gridItem, twoColumns && styles.gridItemHalf]}
              >
                <Text style={styles.cardTitle}>{s.heading}</Text>
                <Text style={styles.cardText} numberOfLines={3}>
                  {s.summary}
                </Text>
              </Card>
            ))}
          </View>
          {services.length > 4 ? (
            <Button label="All services" variant="outline" onPress={() => router.navigate("/services")} />
          ) : null}
        </View>

        {data.industries?.length ? <Industries items={data.industries} /> : null}

        {data.caseStudies?.length ? <CaseStudies items={data.caseStudies} /> : null}

        {/* Latest posts */}
        {latestPosts.length > 0 ? (
          <View style={styles.section}>
            <SectionTitle eyebrow="Insights" title="Latest from the blog" />
            {latestPosts.slice(0, 3).map((p) => (
              <Card
                key={p.slug}
                onPress={() => router.push(`/blog/${p.slug}`)}
                accessibilityLabel={p.title}
                style={styles.postCard}
              >
                {p.category ? <Pill label={p.category} /> : null}
                <Text style={[styles.cardTitle, { marginTop: spacing.sm }]}>{p.title}</Text>
                <Text style={styles.meta}>
                  {[formatDate(p.publishedAt), `${p.readingMinutes} min read`].filter(Boolean).join(" · ")}
                </Text>
              </Card>
            ))}
            <Button label="View all articles" variant="outline" onPress={() => router.navigate("/blog")} />
          </View>
        ) : null}

        {data.faqs?.length ? <Faqs items={data.faqs} /> : null}

        <ContactBand whatsapp={site.whatsapp} />

        {/* Location */}
        <View style={styles.section}>
          <Card>
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={22} color={colors.deep} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Based in {site.location.city}</Text>
                <Text style={styles.cardText}>
                  {site.location.city}, {site.location.region}, {site.location.country}. Serving clients
                  across {site.location.country} and worldwide.
                </Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Social */}
        <View style={styles.socialRow}>
          {(
            [
              { icon: "logo-linkedin", url: site.social.linkedin, label: "LinkedIn" },
              { icon: "logo-twitter", url: site.social.twitter, label: "X" },
              { icon: "logo-facebook", url: site.social.facebook, label: "Facebook" },
            ] as { icon: IconName; url: string; label: string }[]
          ).map((s) => (
            <Pressable
              key={s.label}
              onPress={() => void Linking.openURL(s.url)}
              accessibilityRole="link"
              accessibilityLabel={s.label}
              hitSlop={8}
            >
              <Ionicons name={s.icon} size={26} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      </Container>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.dark, paddingBottom: spacing.xxl },
  brandRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.xl },
  logo: { width: 36, height: 36, borderRadius: 8 },
  brand: { color: colors.white, fontSize: 17, fontWeight: "700" },
  heroEyebrow: {
    alignSelf: "flex-start",
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginBottom: spacing.lg,
    overflow: "hidden",
  },
  heroTitle: { color: colors.white, fontSize: 34, lineHeight: 40, fontWeight: "800" },
  heroAccent: { color: colors.azure },
  heroText: { color: "rgba(255,255,255,0.75)", fontSize: 16, lineHeight: 24, marginTop: spacing.md },
  heroButtons: { gap: spacing.md, marginTop: spacing.xl },
  heroButton: { flexGrow: 1 },
  quickRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: spacing.md,
    marginTop: -spacing.lg,
  },
  quick: { flex: 1, alignItems: "center", gap: 4, paddingVertical: spacing.xs },
  quickLabel: { color: colors.ink, fontSize: 12, fontWeight: "600" },
  section: { marginTop: spacing.xxl, gap: spacing.md },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  gridItem: { width: "100%" },
  gridItemHalf: { width: "48.5%" },
  cardTitle: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  cardText: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
  postCard: { marginBottom: 0 },
  meta: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  locationRow: { flexDirection: "row", gap: spacing.md },
  socialRow: { flexDirection: "row", justifyContent: "center", gap: spacing.xxl, marginTop: spacing.xxl },
});
