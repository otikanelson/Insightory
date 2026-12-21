import { useEffect, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../context/ThemeContext";
import { ThemedText } from "../ThemedText";
import { measureTarget, Rect, tabRect } from "./tourTargets";

export type TourStep = {
  id: string;
  /** The route the step is on, as usePathname() reports it. */
  screen: string;
  /** What to point at: a useTourTarget id, or "tab:<index>" for a tab bar button. Leave out for a card in the middle. */
  target?: string;
  title: string;
  body: string;
};

type Props = {
  steps: TourStep[];
  index: number;
  active: boolean;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
};

const PAD = 6; // space between the target and its outline
const GAP = 14; // space between the outline and the card
const RADIUS = 18; // corner radius of the gap
const SHADE = 2400; // thick enough to cover any screen around the gap

/**
 * The tour's look: the screen dimmed except for the thing being explained, with an outline round it
 * and a card next to it. Shared by the staff and owner tours.
 */
export function TourSpotlight({ steps, index, active, onNext, onBack, onSkip }: Props) {
  const { theme, isDark } = useTheme();
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [rect, setRect] = useState<Rect | null>(null);
  const [measured, setMeasured] = useState(false);
  const [cardHeight, setCardHeight] = useState(180);

  const step = steps[index];

  // Find the target. Measured twice, because the screen may still be settling after moving to it.
  useEffect(() => {
    if (!active || !step) return;
    let cancelled = false;
    setMeasured(false);
    const find = async () => {
      let r: Rect | null = null;
      if (step.target?.startsWith("tab:")) r = tabRect(Number(step.target.slice(4)), screen, insets.bottom);
      else if (step.target) r = await measureTarget(step.target, screen);
      // Ignore anything off screen: better a card in the middle than an outline nobody can see.
      if (r && (r.y < insets.top - 4 || r.y + r.height > screen.height + 4)) r = null;
      if (!cancelled) {
        setRect(r);
        setMeasured(true);
      }
    };
    const t1 = setTimeout(find, 250);
    const t2 = setTimeout(find, 1100);
    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [active, index, step?.target, screen.width, screen.height, insets.bottom, insets.top]);

  if (!active || !step || !measured) return null;

  const last = index === steps.length - 1;
  const cardWidth = Math.min(screen.width - 32, 340);
  const hole = rect && {
    x: rect.x - PAD,
    y: rect.y - PAD,
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };

  // Put the card below the target if it fits, otherwise above, otherwise in the middle.
  let top = (screen.height - cardHeight) / 2;
  let left = (screen.width - cardWidth) / 2;
  let arrow: "up" | "down" | null = null;
  let arrowX = 0;
  if (hole) {
    const below = hole.y + hole.height + GAP;
    const above = hole.y - GAP - cardHeight;
    if (below + cardHeight <= screen.height - insets.bottom - 12) {
      top = below;
      arrow = "up";
    } else if (above >= insets.top + 8) {
      top = above;
      arrow = "down";
    }
    const centre = hole.x + hole.width / 2;
    left = Math.max(16, Math.min(centre - cardWidth / 2, screen.width - cardWidth - 16));
    arrowX = Math.max(20, Math.min(centre - left - 8, cardWidth - 36));
  }

  const dim = isDark ? "rgba(0,0,0,0.72)" : "rgba(12,10,40,0.62)";

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal pointerEvents="box-none">
      {/* Catches taps, so the screen can't change under the tour. */}
      <View style={StyleSheet.absoluteFill} />
      {hole ? (
        <>
          {/* The dimmed screen with a rounded gap where the target is: one view with a very thick
              border, whose inner corners are rounded (inner radius = radius − border width). */}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: hole.x - SHADE,
              top: hole.y - SHADE,
              width: hole.width + SHADE * 2,
              height: hole.height + SHADE * 2,
              borderWidth: SHADE,
              borderRadius: SHADE + RADIUS,
              borderColor: dim,
            }}
          />
          <View
            pointerEvents="none"
            style={[styles.ring, { left: hole.x, top: hole.y, width: hole.width, height: hole.height, borderColor: theme.primary }]}
          />
        </>
      ) : (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: dim }]} />
      )}

      <Animated.View
        key={step.id}
        entering={FadeIn.duration(180)}
        onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}
        style={[styles.card, { top, left, width: cardWidth, backgroundColor: theme.surface, borderColor: theme.border }]}
        accessibilityLiveRegion="polite"
      >
        {arrow ? (
          <View
            style={[
              styles.arrow,
              { left: arrowX, backgroundColor: theme.surface, borderColor: theme.border },
              arrow === "up" ? styles.arrowUp : styles.arrowDown,
            ]}
          />
        ) : null}
        <ThemedText style={[styles.count, { color: theme.primary }]}>
          {index + 1} of {steps.length}
        </ThemedText>
        <ThemedText style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {step.title}
        </ThemedText>
        <ThemedText style={[styles.body, { color: theme.subtext }]}>{step.body}</ThemedText>

        <View style={styles.footer}>
          {!last ? (
            <Pressable onPress={onSkip} hitSlop={10} accessibilityRole="button">
              <ThemedText style={[styles.skip, { color: theme.subtext }]}>Skip tour</ThemedText>
            </Pressable>
          ) : (
            <View />
          )}
          <View style={styles.buttons}>
            {index > 0 ? (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                style={({ pressed }) => [styles.btn, { borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}
              >
                <ThemedText style={[styles.btnText, { color: theme.text }]}>Back</ThemedText>
              </Pressable>
            ) : null}
            <Pressable
              onPress={onNext}
              accessibilityRole="button"
              style={({ pressed }) => [styles.btn, styles.primary, { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 }]}
            >
              <ThemedText style={[styles.btnText, { color: "#FFF" }]}>{last ? "Done" : "Next"}</ThemedText>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: "absolute", borderWidth: 2, borderRadius: RADIUS },
  card: {
    position: "absolute",
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  arrow: { position: "absolute", width: 16, height: 16, borderWidth: 1, transform: [{ rotate: "45deg" }] },
  arrowUp: { top: -8.5, borderRightWidth: 0, borderBottomWidth: 0 },
  arrowDown: { bottom: -8.5, borderLeftWidth: 0, borderTopWidth: 0 },
  count: { fontSize: 13, fontWeight: "600" },
  title: { fontSize: 19, lineHeight: 25, fontWeight: "700", marginTop: 4 },
  body: { fontSize: 15, lineHeight: 21, marginTop: 6 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16 },
  skip: { fontSize: 14 },
  buttons: { flexDirection: "row", gap: 8 },
  btn: { height: 40, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  primary: { borderWidth: 0, minWidth: 76 },
  btnText: { fontSize: 15, fontWeight: "600" },
});
