import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { TeamMember } from '../../utils/shopAccess';
import { ThemedText } from '../ThemedText';

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

/** The people at a shop, to tap yourself. Plus "I'm new here" at the end. */
export function TeamPicker({
  team,
  onPick,
  onNew,
}: {
  team: TeamMember[];
  onPick: (member: TeamMember) => void;
  onNew: () => void;
}) {
  const { theme } = useTheme();

  return (
    <View>
      {team.map((m) => (
        <Pressable
          key={m.id}
          onPress={() => onPick(m)}
          accessibilityRole="button"
          accessibilityLabel={`${m.name}, ${m.role === 'admin' ? 'owner' : 'staff'}${m.pending ? ', waiting for approval' : ''}`}
          style={({ pressed }) => [styles.row, { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 }]}
        >
          <View style={[styles.avatar, { backgroundColor: m.role === 'admin' ? theme.primary : theme.primaryLight }]}>
            <ThemedText style={[styles.initials, { color: m.role === 'admin' ? '#FFF' : theme.primary }]}>{initials(m.name)}</ThemedText>
          </View>
          <View style={styles.text}>
            <ThemedText style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {m.name}
            </ThemedText>
            <ThemedText style={[styles.role, { color: m.pending ? '#B07A00' : theme.subtext }]}>
              {m.pending ? 'Waiting for approval' : m.role === 'admin' ? 'Owner' : 'Staff'}
            </ThemedText>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.subtext} />
        </Pressable>
      ))}

      <Pressable
        onPress={onNew}
        accessibilityRole="button"
        style={({ pressed }) => [styles.row, styles.newRow, { borderColor: theme.primary, opacity: pressed ? 0.85 : 1 }]}
      >
        <View style={[styles.avatar, { backgroundColor: theme.primaryLight }]}>
          <Ionicons name="add" size={22} color={theme.primary} />
        </View>
        <View style={styles.text}>
          <ThemedText style={[styles.name, { color: theme.primary }]}>I’m new here</ThemedText>
          <ThemedText style={[styles.role, { color: theme.subtext }]}>Ask to join. The owner approves you.</ThemedText>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 14, borderWidth: 1.5, marginBottom: 10 },
  newRow: { borderStyle: 'dashed', marginTop: 6 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 16, fontWeight: '700' },
  text: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600' },
  role: { fontSize: 13, marginTop: 2 },
});