import { Ionicons } from "@expo/vector-icons";
import { Children, Fragment, ReactNode, isValidElement } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  Switch,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";
import { ThemedText } from "../ThemedText";
import { useTourTarget } from "../tour/tourTargets";

/*
 * The parts every settings-style page is built from, so they all share one look:
 *
 *   <SettingsScroll>
 *     <Group title="Appearance" footer="Applies on this phone only.">
 *       <ToggleRow icon="moon-outline" title="Dark mode" value={isDark} onValueChange={toggle} />
 *       <Row icon="person-outline" title="Profile" onPress={...} />
 *     </Group>
 *   </SettingsScroll>
 *
 * Type scale: section titles 14 semibold (muted), row titles 16 medium, row subtitles 13 regular,
 * values 15 regular. Spacing: 20 at the screen edges, 28 between groups, rows at least 56 tall.
 */

type IconName = keyof typeof Ionicons.glyphMap;
type Tone = "primary" | "success" | "warning" | "danger" | "neutral";

function useTone(tone: Tone = "primary") {
  const { theme } = useTheme();
  const map: Record<Tone, string> = {
    primary: theme.primary,
    success: theme.success,
    warning: theme.warning,
    danger: theme.danger,
    neutral: theme.subtext,
  };
  return map[tone];
}

/** Scroll container with the standard page padding. */
export function SettingsScroll({ children, contentContainerStyle, ...rest }: ScrollViewProps & { children: ReactNode }) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.scroll, contentContainerStyle]}
      {...rest}
    >
      {children}
    </ScrollView>
  );
}

/** A titled card of rows. Dividers between rows are added automatically. */
export function Group({
  title,
  footer,
  right,
  children,
  style,
  plain,
  tourId,
  tourScroller,
}: {
  title?: string;
  /** A short note under the card. */
  footer?: string;
  /** Small element at the end of the title line, e.g. a <Badge>. */
  right?: ReactNode;
  children: ReactNode;
  style?: ViewStyle;
  /** No card around the content (for custom blocks). */
  plain?: boolean;
  /** Lets the app tour point at this group's card (see components/tour). */
  tourId?: string;
  /** The useTourScroll id of the list this group is in. */
  tourScroller?: string;
}) {
  const { theme } = useTheme();
  const tour = useTourTarget(tourId, tourScroller);
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, style]}>
      {title || right ? (
        <View style={styles.groupHead}>
          {title ? (
            <ThemedText style={[styles.groupTitle, { color: theme.subtext }]} accessibilityRole="header">
              {title}
            </ThemedText>
          ) : (
            <View />
          )}
          {right}
        </View>
      ) : null}
      {plain ? (
        children
      ) : (
        <View {...tour} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {items.map((child, i) => (
            <Fragment key={isValidElement(child) && child.key != null ? child.key : i}>
              {i > 0 ? <View style={[styles.divider, { backgroundColor: theme.border }]} /> : null}
              {child}
            </Fragment>
          ))}
        </View>
      )}
      {footer ? <ThemedText style={[styles.groupFooter, { color: theme.subtext }]}>{footer}</ThemedText> : null}
    </View>
  );
}

type RowProps = {
  icon?: IconName;
  tone?: Tone;
  title: string;
  subtitle?: string;
  /** Short text on the right, e.g. the current setting. */
  value?: string;
  onPress?: () => void;
  /** Custom right side (replaces value and chevron). */
  right?: ReactNode;
  /** Red title, for things like "Sign out" or "Delete". */
  destructive?: boolean;
  disabled?: boolean;
  loading?: boolean;
};

/** One line in a group: icon, title, optional subtitle, and a value or chevron. */
export function Row({ icon, tone = "primary", title, subtitle, value, onPress, right, destructive, disabled, loading }: RowProps) {
  const { theme } = useTheme();
  const color = useTone(destructive ? "danger" : tone);
  const body = (
    <View style={[styles.row, disabled && { opacity: 0.45 }]}>
      {icon ? (
        <View style={[styles.iconTile, { backgroundColor: color + "1A" }]}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
      ) : null}
      <View style={styles.rowText}>
        <ThemedText style={[styles.rowTitle, { color: destructive ? theme.danger : theme.text }]} numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText style={[styles.rowSubtitle, { color: theme.subtext }]} numberOfLines={2}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {loading ? (
        <ActivityIndicator size="small" color={theme.subtext} />
      ) : right !== undefined ? (
        right
      ) : (
        <>
          {value ? (
            <ThemedText style={[styles.rowValue, { color: theme.subtext }]} numberOfLines={1}>
              {value}
            </ThemedText>
          ) : null}
          {onPress ? <Ionicons name="chevron-forward" size={18} color={theme.subtext} /> : null}
        </>
      )}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      style={({ pressed }) => (pressed ? { backgroundColor: theme.background } : undefined)}
    >
      {body}
    </Pressable>
  );
}

/** A row with an on/off switch. */
export function ToggleRow({
  value,
  onValueChange,
  ...row
}: Omit<RowProps, "onPress" | "right" | "value"> & { value: boolean; onValueChange: (v: boolean) => void }) {
  const { theme } = useTheme();
  return (
    <Row
      {...row}
      right={
        <Switch
          value={value}
          onValueChange={onValueChange}
          disabled={row.disabled}
          trackColor={{ true: theme.primary, false: theme.border }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={theme.border}
          accessibilityLabel={row.title}
        />
      }
    />
  );
}

/** Small status pill, e.g. "Set" or "Off". Sentence case, not shouting. */
export function Badge({ text, tone = "neutral", icon }: { text: string; tone?: Tone; icon?: IconName }) {
  const color = useTone(tone);
  return (
    <View style={[styles.badge, { backgroundColor: color + "1A" }]}>
      {icon ? <Ionicons name={icon} size={12} color={color} /> : null}
      <ThemedText style={[styles.badgeText, { color }]}>{text}</ThemedText>
    </View>
  );
}

/** Labelled text input for settings forms. */
export function Field({ label, hint, error, style, ...input }: TextInputProps & { label: string; hint?: string; error?: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.field}>
      <ThemedText style={[styles.fieldLabel, { color: theme.text }]}>{label}</ThemedText>
      <TextInput
        placeholderTextColor={theme.subtext}
        style={[
          styles.input,
          input.multiline && styles.inputMulti,
          {
            color: theme.text,
            backgroundColor: theme.background,
            borderColor: error ? theme.danger : theme.border,
            opacity: input.editable === false ? 0.6 : 1,
          },
          style,
        ]}
        accessibilityLabel={label}
        {...input}
      />
      {error ? (
        <ThemedText style={[styles.fieldHint, { color: theme.danger }]}>{error}</ThemedText>
      ) : hint ? (
        <ThemedText style={[styles.fieldHint, { color: theme.subtext }]}>{hint}</ThemedText>
      ) : null}
    </View>
  );
}

/** A tinted note, for explanations that matter more than a footer. */
export function Notice({ text, tone = "primary", icon = "information-circle-outline" }: { text: string; tone?: Tone; icon?: IconName }) {
  const { theme } = useTheme();
  const color = useTone(tone);
  return (
    <View style={[styles.notice, { backgroundColor: color + "12", borderColor: color + "33" }]}>
      <Ionicons name={icon} size={18} color={color} style={{ marginTop: 1 }} />
      <ThemedText style={[styles.noticeText, { color: theme.text }]}>{text}</ThemedText>
    </View>
  );
}

/** Full-width button for the end of a form. */
export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  destructive,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  destructive?: boolean;
}) {
  const { theme } = useTheme();
  const bg = destructive ? theme.danger : theme.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }]}
    >
      {loading ? (
        <ActivityIndicator color="#FFF" />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color="#FFF" /> : null}
          <ThemedText style={styles.buttonText}>{title}</ThemedText>
        </>
      )}
    </Pressable>
  );
}

export const settingsStyles = StyleSheet.create({
  /** Padding inside a card for custom (non-row) content. */
  cardBody: { padding: 16 },
});

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 48 },

  group: { marginBottom: 28 },
  groupHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8, paddingHorizontal: 4 },
  groupTitle: { fontSize: 14, fontWeight: "600" },
  groupFooter: { fontSize: 13, lineHeight: 18, marginTop: 8, paddingHorizontal: 4 },
  card: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 62 },

  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 11 },
  iconTile: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 16, fontWeight: "500" },
  rowSubtitle: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  rowValue: { fontSize: 15, maxWidth: 140 },

  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: "600" },

  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 14, fontWeight: "500", marginBottom: 6 },
  input: { height: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 16, fontFamily: "qurova-regular" },
  inputMulti: { height: 96, paddingTop: 12, textAlignVertical: "top" },
  fieldHint: { fontSize: 13, marginTop: 6 },

  notice: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 28 },
  noticeText: { flex: 1, fontSize: 14, lineHeight: 20 },

  button: { height: 54, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  buttonText: { color: "#FFF", fontSize: 17, fontWeight: "600" },
});
