/** Contact details and the release, then the upload. */

import type { NarrationProject, NarrationSection } from "@plain-dharma/content/narration";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { Linked } from "@/components/Linked";
import { useStrings } from "@/i18n/strings";
import { logEvent } from "@/lib/analytics";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

import { SendError, sendNarration, type Contact, type SendFailure } from "./submit";
import { Body, Button, KeepAwake } from "./ui";

const CONTACT_KEY = "pd-narrator-contact";

export function SendForm({
  project,
  script,
  onChange,
  onClose,
}: {
  project: NarrationProject;
  script: NarrationSection[];
  onChange: (update: (p: NarrationProject) => NarrationProject) => void;
  onClose: () => void;
}) {
  const s = useStrings().narrate;
  const [contact, setContact] = useState<Contact>({ name: "", email: "", phone: "", credit: "" });
  const [voice, setVoice] = useState(false);
  const [release, setRelease] = useState(false);
  const [sending, setSending] = useState<number | null>(null);
  const [failure, setFailure] = useState<SendFailure | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(CONTACT_KEY)
      .then((v) => v && setContact((c) => ({ ...c, ...(JSON.parse(v) as Contact) })))
      .catch(() => {});
  }, []);

  if (project.sentAt) {
    return (
      <View style={styles.wrap}>
        <Body>{s.sent}</Body>
        <Body>{s.sentBody}</Body>
        <Button label={s.done} kind="solid" onPress={onClose} />
      </View>
    );
  }

  const field = (key: keyof Contact, label: string, props: TextInputProps = {}) => (
    <Field
      label={label}
      value={contact[key]}
      onChangeText={(t) => setContact((c) => ({ ...c, [key]: t }))}
      editable={sending === null}
      {...props}
    />
  );
  const valid = contact.name.trim() !== "" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim());

  const send = async () => {
    setFailure(null);
    setSending(0);
    const clean: Contact = {
      name: contact.name.trim(),
      email: contact.email.trim(),
      phone: contact.phone.trim(),
      credit: contact.credit.trim(),
    };
    AsyncStorage.setItem(CONTACT_KEY, JSON.stringify(clean)).catch(() => {});
    try {
      await sendNarration(
        project,
        script,
        clean,
        (submission) => onChange((p) => ({ ...p, submission })),
        setSending,
      );
      onChange((p) => ({ ...p, sentAt: new Date().toISOString() }));
      void logEvent("narration_sent", { slug: project.slug, locale: project.locale });
    } catch (err) {
      setFailure(err instanceof SendError ? err.reason : "offline");
    } finally {
      setSending(null);
    }
  };

  const problem = {
    offline: s.sendOffline,
    full: s.sendFull,
    limit: s.sendLimit,
    invalid: s.sendInvalid,
  };

  return (
    <View style={styles.wrap}>
      {sending !== null ? <KeepAwake /> : null}
      <Body>{s.sendIntro}</Body>
      {field("name", s.name, { textContentType: "name", autoComplete: "name", maxLength: 200 })}
      {field("email", s.email, {
        textContentType: "emailAddress",
        autoComplete: "email",
        keyboardType: "email-address",
        autoCapitalize: "none",
        autoCorrect: false,
        maxLength: 254,
      })}
      {field("phone", s.phone, {
        textContentType: "telephoneNumber",
        autoComplete: "tel",
        keyboardType: "phone-pad",
        maxLength: 40,
      })}
      {field("credit", s.credit, { placeholder: s.creditHint, maxLength: 200 })}

      <Body dim>
        <Linked>{s.releaseNote}</Linked>
      </Body>
      <Check label={s.agreeVoice} on={voice} onToggle={() => setVoice((v) => !v)} />
      <Check label={s.agreeRelease} on={release} onToggle={() => setRelease((v) => !v)} />

      {failure ? <Body>{problem[failure]}</Body> : null}
      {sending !== null ? (
        <>
          <Body>{s.sending.replace("{n}", String(Math.floor(sending * 100)))}</Body>
          <Body dim>{s.keepOpen}</Body>
        </>
      ) : (
        <>
          <Button
            label={s.send}
            kind="solid"
            disabled={!valid || !voice || !release}
            onPress={() => void send()}
          />
          <Button label={s.cancel} kind="quiet" onPress={onClose} />
        </>
      )}
    </View>
  );
}

function Field({ label, ...props }: { label: string } & TextInputProps) {
  const { palette } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: palette.ink, fontFamily: FONTS.serif, fontSize: 15 }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={`${palette.ink}80`}
        style={[styles.input, { color: palette.ink, borderColor: palette.divider }]}
        {...props}
      />
    </View>
  );
}

function Check({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      style={styles.check}
    >
      <Ionicons name={on ? "checkbox" : "square-outline"} size={24} color={palette.accent} />
      <View style={{ flex: 1 }}>
        <Body>{label}</Body>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16, marginTop: 14 },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  check: { flexDirection: "row", gap: 12, alignItems: "flex-start", minHeight: 44 },
});
