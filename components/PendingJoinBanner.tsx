import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { getJoinRequests, type JoinRequest } from '../utils/shopAccess';
import { ThemedText } from './ThemedText';

/** On the owner's dashboard: "Ada wants to join", with a link to approve. Hidden when no one is waiting. */
export function PendingJoinBanner() {
  const { theme } = useTheme();
  const router = useRouter();
  const [requests, setRequests] = useState<JoinRequest[]>([]);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      getJoinRequests()
        .then((r) => live && setRequests(r))
        .catch(() => {});
      return () => {
        live = false;
      };
    }, [])
  );

  if (!requests.length) return null;

  const text =
    requests.length === 1 ? `${requests[0].name} wants to join your shop` : `${requests.length} people want to join your shop`;

  return (
    <Pressable
      onPress={() => router.push('/admin/settings/team-access' as any)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.banner, { backgroundColor: theme.primaryLight, borderColor: theme.primary, opacity: pressed ? 0.85 : 1 }]}
    >
      <Ionicons name="person-add-outline" size={20} color={theme.primary} />
      <ThemedText style={[styles.text, { color: theme.text }]}>{text}</ThemedText>
      <ThemedText style={[styles.review, { color: theme.primary }]}>Review</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 12, padding: 14, borderRadius: 12, borderWidth: 1 },
  text: { flex: 1, fontSize: 15, fontWeight: '600' },
  review: { fontSize: 15, fontWeight: '700' },
});