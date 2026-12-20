import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemedText } from '../ThemedText';

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description?: string;
  onPress: () => void;
  /** Leave out for a card that just navigates (shows an arrow instead of a tick). */
  selected?: boolean;
  multiple?: boolean;
};

/** A tappable answer. Used for "Who's signing in?", "What do you sell?" and the checklist. */
export function ChoiceCard({ icon, title, description, onPress, selected, multiple }: Props) {
  const { theme } = useTheme();
  const selectable = selected !== undefined;
  const on = !!selected;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={selectable ? (multiple ? 'checkbox' : 'radio') : 'button'}
      accessibilityState={selectable ? { checked: on } : undefined}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: on ? theme.primaryLight : theme.surface,
          borderColor: on ? theme.primary : theme.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: on ? theme.primary : theme.primaryLight }]}>
        <Ionicons name={icon} size={22} color={on ? '#FFF' : theme.primary} />
      </View>
      <View style={styles.text}>
        <ThemedText style={[styles.title, { color: theme.text }]}>{title}</ThemedText>
        {description ? <ThemedText style={[styles.description, { color: theme.subtext }]}>{description}</ThemedText> : null}
      </View>
      {selectable ? (
        <Ionicons
          name={on ? (multiple ? 'checkbox' : 'radio-button-on') : multiple ? 'square-outline' : 'radio-button-off'}
          size={22}
          color={on ? theme.primary : theme.subtext}
        />
      ) : (
        <Ionicons name="chevron-forward" size={20} color={theme.subtext} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, borderWidth: 1.5, marginBottom: 12 },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600' },
  description: { fontSize: 14, lineHeight: 19, marginTop: 2 },
});