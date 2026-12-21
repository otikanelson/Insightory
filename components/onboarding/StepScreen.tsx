import { Ionicons } from "@expo/vector-icons";
import { ReactNode, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
  useKeyboardState,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../context/ThemeContext";
import { ThemedText } from "../ThemedText";

type Action = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

type Props = {
  /** Changes whenever the question changes, so the new one slides in. */
  stepKey: string;
  /** Position in the flow, for the progress bar. Leave out to hide the bar. */
  progress?: { step: number; total: number };
  title: string;
  subtitle?: string;
  error?: string | null;
  onBack?: () => void;
  primary?: Action;
  secondary?: Action;
  /** Shown above the title, e.g. the logo. */
  lead?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
};

/** The one layout every onboarding and sign-in question uses. */
export function StepScreen({
  stepKey,
  progress,
  title,
  subtitle,
  error,
  onBack,
  primary,
  secondary,
  lead,
  children,
  footer,
}: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const enter = useRef(new Animated.Value(1)).current;
  const keyboardOpen = useKeyboardState((k) => k.isVisible);
  const [barHeight, setBarHeight] = useState(0);
  const bottomPad = Math.max(insets.bottom, 16);

  useEffect(() => {
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [stepKey]);

  const contentStyle = {
    opacity: enter,
    transform: [
      {
        translateX: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [24, 0],
        }),
      },
    ],
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.back}
          >
            <Ionicons name="chevron-back" size={24} color={theme.text} />
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
        {progress && (
          <View
            style={[styles.track, { backgroundColor: theme.border }]}
            accessibilityRole="progressbar"
            accessibilityValue={{
              now: progress.step,
              min: 0,
              max: progress.total,
            }}
          >
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: theme.primary,
                  width: `${(progress.step / progress.total) * 100}%`,
                },
              ]}
            />
          </View>
        )}
        <View style={styles.back} />
      </View>

      {/* Scrolls the box being typed in to just above the button, wherever it sits on the page. */}
      <KeyboardAwareScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        bottomOffset={barHeight + 12}
      >
        <Animated.View style={contentStyle}>
          {lead}
          <ThemedText
            style={[styles.title, { color: theme.text }]}
            accessibilityRole="header"
          >
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText style={[styles.subtitle, { color: theme.subtext }]}>
              {subtitle}
            </ThemedText>
          ) : null}
          <View style={styles.body}>{children}</View>
          {error ? (
            <View
              style={[styles.error, { backgroundColor: theme.danger + "14" }]}
              accessibilityLiveRegion="polite"
            >
              <Ionicons name="alert-circle" size={18} color={theme.danger} />
              <ThemedText style={[styles.errorText, { color: theme.danger }]}>
                {error}
              </ThemedText>
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAwareScrollView>

      {(primary || secondary || footer) && (
        // Rides on top of the keyboard. The links under the button are hidden while typing, so the
        // button stays close to the keyboard and the question keeps the room.
        <KeyboardStickyView offset={{ closed: 0, opened: bottomPad - 12 }}>
          <View
            style={[
              styles.bottom,
              { paddingBottom: bottomPad, backgroundColor: theme.background },
            ]}
            onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)}
          >
            {primary && (
              <Pressable
                onPress={primary.onPress}
                disabled={primary.disabled || primary.loading}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: !!(primary.disabled || primary.loading),
                  busy: !!primary.loading,
                }}
                style={({ pressed }) => [
                  styles.primary,
                  {
                    backgroundColor: theme.primary,
                    opacity: primary.disabled ? 0.4 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                {primary.loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <ThemedText style={styles.primaryText}>
                    {primary.label}
                  </ThemedText>
                )}
              </Pressable>
            )}
            {secondary && (
              <Pressable
                onPress={secondary.onPress}
                disabled={secondary.disabled}
                accessibilityRole="button"
                style={styles.secondary}
              >
                <ThemedText
                  style={[styles.secondaryText, { color: theme.primary }]}
                >
                  {secondary.label}
                </ThemedText>
              </Pressable>
            )}
            {keyboardOpen ? null : footer}
          </View>
        </KeyboardStickyView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 12,
  },
  back: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  track: { flex: 1, height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2 },
  scroll: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
    flexGrow: 1,
  },
  title: { fontSize: 30, lineHeight: 36, fontWeight: "700" },
  subtitle: { fontSize: 16, lineHeight: 23, marginTop: 10 },
  body: { marginTop: 28 },
  error: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    borderRadius: 10,
    padding: 12,
    marginTop: 20,
  },
  errorText: { flex: 1, fontSize: 14, lineHeight: 20 },
  bottom: { paddingHorizontal: 24, paddingTop: 8, gap: 4 },
  primary: {
    height: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#FFF", fontSize: 17, fontWeight: "600" },
  secondary: { height: 48, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontSize: 16, fontWeight: "600" },
});