import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from "react-native";
import { api, ApiRequestError, errorMessage } from "@/api";
import { useApi } from "@/useApi";
import { API_URL } from "@/config";
import { colors, radius, spacing } from "@/theme";
import { Button, Container } from "@/components/ui";

type Form = {
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  message: string;
};

const EMPTY: Form = { name: "", email: "", phone: "", company: "", service: "", message: "" };

function validate(form: Form, consent: boolean): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.name.trim().length < 2) errors.name = "Please enter your name";
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = "Please enter a valid email";
  if (form.message.trim().length < 10) {
    errors.message = "Please write a short message (at least 10 characters)";
  }
  if (!consent) errors.consent = "Please accept the privacy policy";
  return errors;
}

export default function ContactScreen() {
  const params = useLocalSearchParams<{ service?: string }>();
  const [form, setForm] = useState<Form>(EMPTY);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const services = useApi(api.services);

  // "Enquire about this service" pre-selects the service.
  useEffect(() => {
    if (params.service) {
      setForm((f) => ({ ...f, service: String(params.service) }));
      setSent(false);
    }
  }, [params.service]);

  const set = (key: keyof Form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  };

  async function submit() {
    const found = validate(form, consent);
    setErrors(found);
    setFormError(null);
    if (Object.values(found).some(Boolean)) return;

    setSubmitting(true);
    try {
      await api.contact({ ...form, consent: true });
      setSent(true);
      setForm(EMPTY);
      setConsent(false);
    } catch (e) {
      if (e instanceof ApiRequestError && e.fieldErrors) setErrors(e.fieldErrors);
      setFormError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <View style={styles.sent}>
        <Ionicons name="checkmark-circle" size={64} color={colors.success} />
        <Text style={styles.sentTitle}>Thank you!</Text>
        <Text style={styles.sentText}>
          We&apos;ve received your message and will reply within one business day.
        </Text>
        <Button label="Send another message" variant="outline" onPress={() => setSent(false)} />
      </View>
    );
  }

  const serviceOptions = services.data?.services.map((s) => s.heading) ?? [];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <ScrollView
        style={{ backgroundColor: colors.mist }}
        contentContainerStyle={{ paddingVertical: spacing.xl }}
        keyboardShouldPersistTaps="handled"
      >
        <Container style={{ gap: spacing.lg }}>
          <View>
            <Text style={styles.heading}>Let&apos;s talk about your project</Text>
            <Text style={styles.sub}>
              Tell us what you want to automate or build. We reply within one business day.
            </Text>
          </View>

          <Field label="Name *" value={form.name} onChangeText={set("name")} error={errors.name}
            autoComplete="name" textContentType="name" />
          <Field label="Email *" value={form.email} onChangeText={set("email")} error={errors.email}
            keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
          <Field label="Phone" value={form.phone} onChangeText={set("phone")} error={errors.phone}
            keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
          <Field label="Company" value={form.company} onChangeText={set("company")} error={errors.company}
            autoComplete="organization" textContentType="organizationName" />

          {serviceOptions.length > 0 ? (
            <View>
              <Text style={styles.label}>Interested in</Text>
              <View style={styles.chips}>
                {serviceOptions.map((name) => {
                  const active = form.service === name;
                  return (
                    <Pressable
                      key={name}
                      onPress={() => set("service")(active ? "" : name)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{name}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <Field label="Message *" value={form.message} onChangeText={set("message")} error={errors.message}
            multiline numberOfLines={5} style={styles.textarea} textAlignVertical="top" />

          <View>
            <View style={styles.consentRow}>
              <Switch
                value={consent}
                onValueChange={(v) => {
                  setConsent(v);
                  if (v) setErrors((e) => ({ ...e, consent: "" }));
                }}
                trackColor={{ true: colors.deep, false: colors.line }}
                accessibilityLabel="I agree to the privacy policy"
              />
              <Text style={styles.consentText}>
                I agree to the{" "}
                <Text style={styles.link} onPress={() => void Linking.openURL(`${API_URL}/privacy-policy`)}>
                  privacy policy
                </Text>
                .
              </Text>
            </View>
            {errors.consent ? <Text style={styles.error}>{errors.consent}</Text> : null}
          </View>

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          <Button label="Send message" onPress={() => void submit()} loading={submitting} />
        </Container>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  error,
  style,
  keyboardType,
  ...props
}: TextInputProps & { label: string; error?: string; keyboardType?: KeyboardTypeOptions }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        keyboardType={keyboardType}
        placeholderTextColor={colors.muted}
        accessibilityLabel={label.replace(" *", "")}
        style={[styles.input, !!error && styles.inputError, style]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontSize: 24, fontWeight: "800" },
  sub: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: spacing.xs },
  label: { color: colors.ink, fontSize: 14, fontWeight: "600", marginBottom: 6 },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  inputError: { borderColor: colors.danger },
  textarea: { minHeight: 120 },
  error: { color: colors.danger, fontSize: 13, marginTop: 4 },
  formError: { color: colors.danger, fontSize: 14, textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: colors.deep, borderColor: colors.deep },
  chipText: { color: colors.ink, fontSize: 13 },
  chipTextActive: { color: colors.white, fontWeight: "600" },
  consentRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  consentText: { flex: 1, color: colors.ink, fontSize: 14 },
  link: { color: colors.deep, textDecorationLine: "underline" },
  sent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
    backgroundColor: colors.mist,
  },
  sentTitle: { color: colors.ink, fontSize: 24, fontWeight: "800" },
  sentText: { color: colors.muted, fontSize: 16, textAlign: "center", marginBottom: spacing.md },
});
