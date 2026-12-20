import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import type { DemoItem } from '../../constants/onboarding';
import { useTheme } from '../../context/ThemeContext';
import { ThemedText } from '../ThemedText';

const ROW = 70; // label height + gap
const AMBER = '#E8A200';

function daysText(d: number) {
  if (d <= 21) return `${d} day${d === 1 ? '' : 's'} left`;
  if (d <= 60) return `${Math.round(d / 7)} weeks left`;
  return `${Math.round(d / 30)} months left`;
}

/**
 * A small shelf that shows what Rotara does: three batches arrive in any order,
 * then sort themselves so the one expiring first is at the front.
 */
export function DemoShelf({ items, soonDays }: { items: DemoItem[]; soonDays: number }) {
  const { theme } = useTheme();
  const sorted = useMemo(() => [...items].sort((a, b) => a.days - b.days), [items]);
  const ys = useRef(items.map((_, i) => new Animated.Value(i * ROW))).current;
  const stamp = useRef(new Animated.Value(0)).current;
  const [isSorted, setIsSorted] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    let cancelled = false;
    items.forEach((_, i) => ys[i].setValue(i * ROW));
    stamp.setValue(0);
    setIsSorted(false);

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      const moves = items.map((it, i) =>
        Animated.timing(ys[i], {
          toValue: sorted.findIndex((s) => s.id === it.id) * ROW,
          duration: reduce ? 0 : 700,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        })
      );
      Animated.sequence([
        Animated.delay(reduce ? 0 : 900),
        Animated.parallel(moves),
        Animated.spring(stamp, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
      ]).start(() => !cancelled && setIsSorted(true));
    });
    return () => {
      cancelled = true;
    };
  }, [run, items]);

  const front = sorted[0];

  return (
    <View>
      <View style={styles.head}>
        <ThemedText style={[styles.headText, { color: theme.subtext }]}>Front of the shelf</ThemedText>
        <Pressable onPress={() => setRun((r) => r + 1)} hitSlop={10} accessibilityRole="button">
          <ThemedText style={[styles.replay, { color: theme.primary }]}>Show me again</ThemedText>
        </Pressable>
      </View>

      <View style={{ height: items.length * ROW }}>
        {items.map((it, i) => {
          const soon = it.days <= soonDays;
          return (
            <Animated.View
              key={it.id}
              style={[styles.label, { backgroundColor: theme.surface, borderColor: theme.border, transform: [{ translateY: ys[i] }] }]}
            >
              <View style={[styles.bar, { backgroundColor: soon ? AMBER : theme.border }]} />
              <View style={styles.main}>
                <ThemedText style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                  {it.name}
                </ThemedText>
                <ThemedText style={[styles.meta, { color: theme.subtext }]}>Batch {it.batch}</ThemedText>
              </View>
              <ThemedText style={[styles.days, { color: soon ? '#B07A00' : theme.subtext }, soon && styles.bold]}>
                {daysText(it.days)}
              </ThemedText>
              {it.id === front.id && (
                <Animated.View
                  style={[styles.stamp, { opacity: stamp, transform: [{ rotate: '-5deg' }, { scale: stamp.interpolate({ inputRange: [0, 1], outputRange: [1.6, 1] }) }] }]}
                >
                  <ThemedText style={styles.stampText}>Sell first</ThemedText>
                </Animated.View>
              )}
            </Animated.View>
          );
        })}
      </View>
      <View style={[styles.edge, { backgroundColor: theme.text }]} />
      <ThemedText style={[styles.caption, { color: theme.subtext }]} accessibilityLiveRegion="polite">
        {isSorted
          ? `${front.name} expires first, so it moves to the front.`
          : 'This is the order the stock arrived in.'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  headText: { fontSize: 13 },
  replay: { fontSize: 13, fontWeight: '600' },
  label: {
    position: 'absolute', left: 0, right: 0, top: 0, height: ROW - 10,
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingRight: 14, overflow: 'visible',
  },
  bar: { width: 6, alignSelf: 'stretch', borderTopLeftRadius: 10, borderBottomLeftRadius: 10, marginRight: 12 },
  main: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12, marginTop: 2 },
  days: { fontSize: 13 },
  bold: { fontWeight: '700' },
  stamp: { position: 'absolute', top: -11, right: 12, borderWidth: 2, borderColor: '#E028D8', borderRadius: 6, backgroundColor: '#FFF', paddingHorizontal: 8, paddingVertical: 3 },
  stampText: { color: '#E028D8', fontSize: 13, fontWeight: '700' },
  edge: { height: 8, borderRadius: 2, marginHorizontal: -8, marginTop: 2 },
  caption: { fontSize: 14, marginTop: 14, lineHeight: 20 },
});