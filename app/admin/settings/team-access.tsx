import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { ChoiceCard } from '../../../components/onboarding/ChoiceCard';
import { ShopCodeCard } from '../../../components/onboarding/ShopCodeCard';
import { StepScreen } from '../../../components/onboarding/StepScreen';
import { ThemedText } from '../../../components/ThemedText';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import {
  approveJoinRequest,
  declineJoinRequest,
  describeError,
  getJoinRequests,
  getMyShopCode,
  resetMyShopCode,
  type JoinRequest,
} from '../../../utils/shopAccess';

function ago(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

/** Owner: the shop code to share, and the people waiting to be let in. */
export default function TeamAccess() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const storeName = user?.storeName || 'your shop';

  const [code, setCode] = useState('');
  const [requests, setRequests] = useState<JoinRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [c, r] = await Promise.all([getMyShopCode(), getJoinRequests()]);
      setCode(c);
      setRequests(r);
    } catch (e) {
      setError(describeError(e, 'Couldn’t load your shop code. Try again.'));
      setRequests((cur) => cur ?? []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const decide = async (r: JoinRequest, approve: boolean) => {
    setWorking(r.id);
    try {
      if (approve) await approveJoinRequest(r.id);
      else await declineJoinRequest(r.id);
      setRequests((cur) => (cur ?? []).filter((x) => x.id !== r.id));
      Toast.show({ type: 'success', text1: approve ? `${r.name} can sign in now` : `Declined ${r.name}` });
    } catch (e) {
      Toast.show({ type: 'error', text1: describeError(e, 'That didn’t work. Try again.') });
    } finally {
      setWorking(null);
    }
  };

  const confirmDecline = (r: JoinRequest) =>
    Alert.alert(`Decline ${r.name}?`, 'Their request is removed. They can ask again with the shop code.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Decline', style: 'destructive', onPress: () => decide(r, false) },
    ]);

  const confirmReset = () =>
    Alert.alert(
      'Get a new shop code?',
      'The current code and QR stop working straight away. People who already work here aren’t affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Get new code',
          style: 'destructive',
          onPress: async () => {
            try {
              setCode(await resetMyShopCode());
              Toast.show({ type: 'success', text1: 'New shop code ready' });
            } catch (e) {
              Toast.show({ type: 'error', text1: describeError(e, 'Couldn’t change the code.') });
            }
          },
        },
      ]
    );

  return (
    <StepScreen
      stepKey="team-access"
      title="Invite your staff"
      subtitle="New staff scan this code or type it in Rotara, then ask to join. You approve each person here."
      onBack={() => router.back()}
      error={error}
    >
      {code ? (
        <ShopCodeCard code={code} storeName={storeName} />
      ) : (
        <View style={styles.loading}>
          <ActivityIndicator color={theme.primary} />
        </View>
      )}
      {code ? (
        <Pressable onPress={confirmReset} style={styles.reset} accessibilityRole="button">
          <ThemedText style={[styles.resetText, { color: theme.subtext }]}>Code shared with the wrong person? <ThemedText style={{ color: theme.primary, fontWeight: '600' }}>Get a new one</ThemedText></ThemedText>
        </Pressable>
      ) : null}

      <ThemedText style={[styles.heading, { color: theme.text }]}>Waiting to join</ThemedText>
      {requests === null ? (
        <ActivityIndicator color={theme.primary} style={styles.loadingSmall} />
      ) : requests.length === 0 ? (
        <ThemedText style={[styles.empty, { color: theme.subtext }]}>
          No one is waiting. When someone asks to join with your code, they’ll show up here.
        </ThemedText>
      ) : (
        requests.map((r) => (
          <View key={r.id} style={[styles.request, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.requestText}>
              <ThemedText style={[styles.requestName, { color: theme.text }]}>{r.name}</ThemedText>
              <ThemedText style={[styles.requestWhen, { color: theme.subtext }]}>Asked {ago(r.requestedAt)}</ThemedText>
            </View>
            {working === r.id ? (
              <ActivityIndicator color={theme.primary} />
            ) : (
              <View style={styles.actions}>
                <Pressable onPress={() => confirmDecline(r)} style={[styles.btn, { borderColor: theme.border }]} accessibilityRole="button" accessibilityLabel={`Decline ${r.name}`}>
                  <ThemedText style={[styles.btnText, { color: theme.subtext }]}>Decline</ThemedText>
                </Pressable>
                <Pressable onPress={() => decide(r, true)} style={[styles.btn, { backgroundColor: theme.primary, borderColor: theme.primary }]} accessibilityRole="button" accessibilityLabel={`Approve ${r.name}`}>
                  <ThemedText style={[styles.btnText, { color: '#FFF' }]}>Approve</ThemedText>
                </Pressable>
              </View>
            )}
          </View>
        ))
      )}

      <ThemedText style={[styles.heading, { color: theme.text }]}>Or add someone yourself</ThemedText>
      <ChoiceCard
        icon="person-add-outline"
        title="Add a staff member"
        description="Type their name and choose their PIN on this phone."
        onPress={() => router.push('/onboarding/join' as any)}
      />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  loading: { height: 260, alignItems: 'center', justifyContent: 'center' },
  loadingSmall: { marginVertical: 16 },
  reset: { alignItems: 'center', paddingVertical: 14 },
  resetText: { fontSize: 14, textAlign: 'center' },
  heading: { fontSize: 18, fontWeight: '700', marginTop: 20, marginBottom: 12 },
  empty: { fontSize: 15, lineHeight: 22 },
  request: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 10 },
  requestText: { flex: 1 },
  requestName: { fontSize: 16, fontWeight: '600' },
  requestWhen: { fontSize: 13, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8 },
  btn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1.5 },
  btnText: { fontSize: 14, fontWeight: '600' },
});