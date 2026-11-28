import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState, type ComponentProps } from "react";
import { LayoutAnimation, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type {
  CaseStudySummary,
  FaqItem,
  HomeFeature,
  HomeHighlight,
  HomeSectionIntro,
  HomeStep,
  IndustrySummary,
} from "@agentverse/shared";
import { colors, radius, spacing } from "@/theme";
import { Button, Card } from "@/components/ui";

/** Sections of the home screen that explain what AgentVerse does and how it helps clients. */

type IconName = ComponentProps<typeof Ionicons>["name"];

const FEATURE_ICONS: Record<string, IconName> = {
  "ai-agents": "hardware-chip-outline",
  "ai-assistants": "chatbubbles-outline",
  "business-automation": "git-network-outline",
  "software-development": "code-slash-outline",
};

const INDUSTRY_ICONS: Record<string, IconName> = {
  healthcare: "medkit-outline",
  finance: "stats-chart-outline",
  retail: "cart-outline",
  education: "school-outline",
  manufacturing: "construct-outline",
  startups: "rocket-outline",
};

function industryIcon(slug: string): IconName {
  const key = Object.keys(INDUSTRY_ICONS).find((k) => slug.includes(k));
  return key ? INDUSTRY_ICONS[key] : "business-outline";
}

/** Heading used by every section: small eyebrow, title, optional intro text. */
export function SectionHeader({ eyebrow, title, text, light }: { eyebrow: string; title: string; text?: string; light?: boolean }) {
  return (
    <View style={styles.header}>
      <Text style={[styles.eyebrow, light && { color: colors.azure }]}>{eyebrow.toUpperCase()}</Text>
      <Text style={[styles.title, light && { color: colors.white }]}>{title}</Text>
      {text ? <Text style={[styles.intro, light && { color: "rgba(255,255,255,0.72)" }]}>{text}</Text> : null}
    </View>
  );
}

export function Highlights({ items }: { items: HomeHighlight[] }) {
  return (
    <View style={styles.highlights}>
      {items.map((h, i) => (
        <View key={h.label} style={[styles.highlight, i > 0 && styles.highlightDivider]}>
          <Text style={styles.highlightValue}>{h.value}</Text>
          <Text style={styles.highlightLabel}>{h.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function WhatWeDo({ intro, items, twoColumns }: { intro: HomeSectionIntro; items: HomeFeature[]; twoColumns: boolean }) {
  return (
    <View style={styles.section}>
      <SectionHeader eyebrow="What we do" title={intro.title} text={intro.text} />
      <View style={styles.grid}>
        {items.map((item) => (
          <Card
            key={item.slug}
            onPress={() => router.push(`/services/${item.slug}`)}
            accessibilityLabel={item.title}
            style={[styles.gridItem, twoColumns && styles.gridItemHalf]}
          >
            <View style={styles.featureIcon}>
              <Ionicons name={FEATURE_ICONS[item.slug] ?? "sparkles-outline"} size={22} color={colors.deep} />
            </View>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardText}>{item.description}</Text>
            <View style={styles.linkRow}>
              <Text style={styles.link}>Learn more</Text>
              <Ionicons name="arrow-forward" size={14} color={colors.deep} />
            </View>
          </Card>
        ))}
      </View>
    </View>
  );
}

export function AgentComparison({
  intro,
  chatbot,
  agent,
  twoColumns,
}: {
  intro: HomeSectionIntro;
  chatbot: string[];
  agent: string[];
  twoColumns: boolean;
}) {
  return (
    <View style={[styles.section, styles.darkBand]}>
      <SectionHeader eyebrow="AI agents" title={intro.title} text={intro.text} light />
      <View style={[styles.compare, twoColumns && { flexDirection: "row" }]}>
        <View style={[styles.compareCol, styles.compareMuted]}>
          <Text style={styles.compareTitle}>Traditional chatbot</Text>
          {chatbot.map((item) => (
            <View key={item} style={styles.compareRow}>
              <Ionicons name="close-circle-outline" size={18} color="rgba(255,255,255,0.45)" />
              <Text style={styles.compareMutedText}>{item}</Text>
            </View>
          ))}
        </View>
        <View style={[styles.compareCol, styles.compareAgent]}>
          <Text style={styles.compareTitle}>AgentVerse AI agent</Text>
          {agent.map((item) => (
            <View key={item} style={styles.compareRow}>
              <Ionicons name="checkmark-circle" size={18} color={colors.azure} />
              <Text style={styles.compareText}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function HowWeWork({ intro, steps }: { intro: HomeSectionIntro; steps: HomeStep[] }) {
  return (
    <View style={styles.section}>
      <SectionHeader eyebrow="How we help you" title={intro.title} text={intro.text} />
      <View>
        {steps.map((step, i) => (
          <View key={step.number} style={styles.step}>
            <View style={styles.stepRail}>
              <View style={styles.stepDot}>
                <Text style={styles.stepNumber}>{step.number}</Text>
              </View>
              {i < steps.length - 1 ? <View style={styles.stepLine} /> : null}
            </View>
            <View style={styles.stepBody}>
              <Text style={styles.cardTitle}>{step.title}</Text>
              <Text style={styles.cardText}>{step.description}</Text>
            </View>
          </View>
        ))}
      </View>
      <Button label="Start with a free consultation" onPress={() => router.navigate("/contact")} />
    </View>
  );
}

export function Industries({ items }: { items: IndustrySummary[] }) {
  return (
    <View style={styles.section}>
      <SectionHeader
        eyebrow="Industries"
        title="AI solutions built for your industry"
        text="We adapt AI agents, assistants and automation to the workflows and compliance needs of each sector."
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hScroll}
        style={styles.hScrollOuter}
      >
        {items.map((item) => (
          <Card
            key={item.slug}
            onPress={() => void Linking.openURL(item.url)}
            accessibilityLabel={item.title}
            style={styles.industryCard}
          >
            <Ionicons name={industryIcon(item.slug)} size={26} color={colors.deep} />
            <Text style={[styles.cardTitle, { marginTop: spacing.sm }]}>{item.title}</Text>
            <Text style={styles.cardText} numberOfLines={4}>
              {item.summary}
            </Text>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

export function CaseStudies({ items }: { items: CaseStudySummary[] }) {
  return (
    <View style={styles.section}>
      <SectionHeader eyebrow="Results" title="Client success stories" />
      {items.map((cs) => (
        <Card key={cs.slug} onPress={() => void Linking.openURL(cs.url)} accessibilityLabel={cs.title}>
          <Text style={styles.caseMeta}>{[cs.client, cs.industry].filter(Boolean).join(" · ")}</Text>
          <Text style={[styles.cardTitle, { marginTop: 4 }]}>{cs.title}</Text>
          <Text style={styles.cardText} numberOfLines={4}>
            {cs.summary}
          </Text>
        </Card>
      ))}
    </View>
  );
}

export function Faqs({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <View style={styles.section}>
      <SectionHeader eyebrow="FAQ" title="Questions clients ask" />
      <View style={styles.faqList}>
        {items.map((faq, i) => {
          const expanded = open === i;
          return (
            <View key={faq.question} style={[styles.faq, i > 0 && styles.faqDivider]}>
              <Pressable
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setOpen(expanded ? null : i);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                style={styles.faqQuestionRow}
              >
                <Text style={styles.faqQuestion}>{faq.question}</Text>
                <Ionicons name={expanded ? "remove" : "add"} size={20} color={colors.deep} />
              </Pressable>
              {expanded ? <Text style={styles.faqAnswer}>{faq.answer}</Text> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function ContactBand({ whatsapp }: { whatsapp: string | null }) {
  return (
    <View style={[styles.section, styles.cta]}>
      <Ionicons name="sparkles" size={28} color={colors.azure} />
      <Text style={styles.ctaTitle}>Have a process you want to automate?</Text>
      <Text style={styles.ctaText}>
        Tell us what slows your team down. We&apos;ll reply within one business day with ideas and a
        clear plan.
      </Text>
      <View style={styles.ctaButtons}>
        <Button label="Send us a message" variant="outline" onPress={() => router.navigate("/contact")} />
        {whatsapp ? (
          <Button
            label="Chat on WhatsApp"
            variant="light"
            onPress={() => void Linking.openURL(`https://wa.me/${whatsapp}`)}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.xxl, gap: spacing.md },
  header: { gap: 6, marginBottom: spacing.xs },
  eyebrow: { color: colors.deep, fontSize: 12, fontWeight: "700", letterSpacing: 1.2 },
  title: { color: colors.ink, fontSize: 22, lineHeight: 28, fontWeight: "800" },
  intro: { color: colors.muted, fontSize: 15, lineHeight: 22 },

  highlights: {
    flexDirection: "row",
    marginTop: spacing.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.2)",
    paddingTop: spacing.lg,
  },
  highlight: { flex: 1, alignItems: "center" },
  highlightDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: "rgba(255,255,255,0.2)" },
  highlightValue: { color: colors.white, fontSize: 20, fontWeight: "800" },
  highlightLabel: { color: "rgba(255,255,255,0.65)", fontSize: 12, marginTop: 2, textAlign: "center" },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  gridItem: { width: "100%" },
  gridItemHalf: { width: "48.5%" },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: "rgba(10,61,145,0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  cardTitle: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  cardText: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: spacing.md },
  link: { color: colors.deep, fontSize: 14, fontWeight: "600" },

  darkBand: {
    backgroundColor: colors.dark,
    borderRadius: radius.lg,
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  compare: { gap: spacing.md },
  compareCol: { flex: 1, borderRadius: radius.md, padding: spacing.lg, gap: spacing.sm },
  compareMuted: { backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  compareAgent: { backgroundColor: "rgba(74,144,226,0.14)", borderWidth: 1, borderColor: "rgba(74,144,226,0.5)" },
  compareTitle: { color: colors.white, fontSize: 16, fontWeight: "700", marginBottom: spacing.xs },
  compareRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  compareText: { color: colors.white, fontSize: 14 },
  compareMutedText: { color: "rgba(255,255,255,0.6)", fontSize: 14 },

  step: { flexDirection: "row", gap: spacing.md },
  stepRail: { alignItems: "center", width: 40 },
  stepDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.deep,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumber: { color: colors.white, fontSize: 14, fontWeight: "800" },
  stepLine: { flex: 1, width: 2, backgroundColor: colors.line, marginVertical: 4 },
  stepBody: { flex: 1, paddingBottom: spacing.xl, paddingTop: 8 },

  hScrollOuter: { marginHorizontal: -spacing.lg },
  hScroll: { paddingHorizontal: spacing.lg, gap: spacing.md },
  industryCard: { width: 230 },

  caseMeta: { color: colors.deep, fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6 },

  faqList: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.lg,
  },
  faq: { paddingVertical: spacing.md },
  faqDivider: { borderTopWidth: 1, borderTopColor: colors.line },
  faqQuestionRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  faqQuestion: { flex: 1, color: colors.ink, fontSize: 15, fontWeight: "600", lineHeight: 21 },
  faqAnswer: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: spacing.sm },

  cta: {
    backgroundColor: colors.deep,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: "flex-start",
  },
  ctaTitle: { color: colors.white, fontSize: 22, lineHeight: 28, fontWeight: "800" },
  ctaText: { color: "rgba(255,255,255,0.8)", fontSize: 15, lineHeight: 22 },
  ctaButtons: { alignSelf: "stretch", gap: spacing.md, marginTop: spacing.sm },
});
