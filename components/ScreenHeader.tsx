import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";
import { useTourTarget } from "./tour/tourTargets";
import { ThemedText } from "./ThemedText";

type IconName = keyof typeof Ionicons.glyphMap;

export type HeaderAction = {
  icon: IconName;
  /** Read out by screen readers. */
  label: string;
  onPress: () => void;
  /** Small red dot, e.g. for urgent alerts. */
  dot?: boolean;
  disabled?: boolean;
  /** Lets the app tour point at this button (see components/tour). */
  tourId?: string;
};

type Props = {
  title: string;
  /** One short line under the title. */
  subtitle?: string;
  /** Show a back arrow. `true` goes back; pass a function to go somewhere specific. */
  back?: boolean | (() => void);
  /** Up to three round icon buttons on the right. */
  actions?: HeaderAction[];
  /** Small element right after the title, e.g. a help icon. */
  titleAccessory?: ReactNode;
  /** Custom content for the right side, when round buttons aren't enough. Replaces `actions`. */
  right?: ReactNode;
  /** Anything that belongs to the header, e.g. a search box or tabs, shown under the title. */
  children?: ReactNode;
  style?: ViewStyle;
};

/**
 * The one header every screen uses: the screen's name on the normal background, a back arrow when
 * there's somewhere to go back to, and small round buttons for actions. Colour is kept for the
 * content, not the chrome.
 */
export function ScreenHeader({ title, subtitle, back, actions, titleAccessory, right, children, style }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const goBack = () => {
    if (typeof back === "function") return back();
    if (router.canGoBack()) router.back();
  };

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 10, backgroundColor: theme.background }, style]}>
      <View style={styles.row}>
        {back ? (
          <RoundButton icon="chevron-back" label="Back" onPress={goBack} />
        ) : null}
        <View style={styles.titles}>
          <View style={styles.titleRow}>
            <ThemedText
              style={[back ? styles.titleSub : styles.titleRoot, { color: theme.text, flexShrink: 1 }]}
              numberOfLines={1}
              accessibilityRole="header"
            >
              {title}
            </ThemedText>
            {titleAccessory}
          </View>
          {subtitle ? (
            <ThemedText style={[styles.subtitle, { color: theme.subtext }]} numberOfLines={1}>
              {subtitle}
            </ThemedText>
          ) : null}
        </View>
        {right ? (
          <View style={styles.actions}>{right}</View>
        ) : actions && actions.length > 0 ? (
          <View style={styles.actions}>
            {actions.map((a) => (
              <RoundButton key={a.label} {...a} />
            ))}
          </View>
        ) : null}
      </View>
      {children ? <View style={styles.extra}>{children}</View> : null}
    </View>
  );
}

/** The round icon button used in headers (and on the home screen). */
export function RoundButton({ icon, label, onPress, dot, disabled, tourId }: HeaderAction) {
  const { theme } = useTheme();
  const tour = useTourTarget(tourId);
  return (
    <Pressable
      {...tour}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.round,
        { backgroundColor: theme.surface, borderColor: theme.border, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons name={icon} size={20} color={theme.text} />
      {dot ? <View style={[styles.dot, { backgroundColor: theme.danger, borderColor: theme.surface }]} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  titles: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  titleRoot: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  titleSub: { fontSize: 22, lineHeight: 28, fontWeight: "700" },
  subtitle: { fontSize: 14, marginTop: 1 },
  actions: { flexDirection: "row", gap: 8 },
  extra: { marginTop: 14 },
  round: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", top: 8, right: 9, width: 9, height: 9, borderRadius: 5, borderWidth: 2 },
});
