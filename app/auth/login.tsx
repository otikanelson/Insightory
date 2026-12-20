import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthorLogin } from '@/components/AuthorLogin';
import { DevResetButton } from '@/components/DevResetButton';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { ChoiceCard } from '../../components/onboarding/ChoiceCard';
import { StepScreen } from '../../components/onboarding/StepScreen';
import { PinInput } from '../../components/PinInput';
import { ThemedText } from '../../components/ThemedText';
import { firstName } from '../../constants/onboarding';
import { LAST_ACCOUNT_KEY, LastAccount, useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

type Mode = 'loading' | 'returning' | 'choose' | 'pin';
type Role = 'admin' | 'staff';

const ROLE_LABEL: Record<Role, string> = { admin: 'Owner', staff: 'Staff' };

/**
 * Sign in. If someone has signed in on this phone before, greet them by name and
 * go straight to their PIN. Otherwise ask who's signing in, then the PIN.
 */
export default function LoginScreen() {
  const { theme, isDark } = useTheme();
  const { login, isAuthenticated, role: userRole } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();

  const [mode, setMode] = useState<Mode>('loading');
  const [last, setLast] = useState<LastAccount | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [pinKey, setPinKey] = useState(0);
  const [showAuthorLogin, setShowAuthorLogin] = useState(false);

  // Already signed in (e.g. came back to this screen): go to the app.
  useEffect(() => {
    if (isAuthenticated && userRole) {
      router.replace(userRole === 'admin' ? ('/admin/sales' as any) : '/(tabs)');
    }
  }, [isAuthenticated, userRole]);

  // Decide what to show first.
  useEffect(() => {
    (async () => {
      if (params.role === 'admin' || params.role === 'staff') {
        setRole(params.role);
        setMode('pin');
        return;
      }
      try {
        const raw = await AsyncStorage.getItem(LAST_ACCOUNT_KEY);
        const saved: LastAccount | null = raw ? JSON.parse(raw) : null;
        if (saved?.name && (saved.role === 'admin' || saved.role === 'staff')) {
          setLast(saved);
          setRole(saved.role);
          setMode('returning');
          return;
        }
      } catch {}
      setMode('choose');
    })();
  }, [params.role]);

  const signIn = useCallback(
    async (pin: string) => {
      if (!role || busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      const storeName = mode === 'returning' && role === 'admin' ? last?.storeName : undefined;
      const ok = await login(pin, role, { storeName, quiet: true });
      busyRef.current = false;
      setBusy(false);
      if (ok) {
        router.replace(role === 'admin' ? ('/admin/sales' as any) : '/(tabs)');
      } else {
        setError('We couldn’t sign you in. Check your PIN and your internet connection, then try again.');
        setPinKey((k) => k + 1);
      }
    },
    [role, mode, last]
  );

  const useAnotherAccount = () => {
    setRole(null);
    setError(null);
    setMode('choose');
  };

  const pick = (r: Role) => {
    setRole(r);
    setError(null);
    setPinKey((k) => k + 1);
    setMode('pin');
  };

  const logo = (
    <Image
      source={isDark ? require('../../assets/images/mark_dark.png') : require('../../assets/images/mark.png')}
      style={styles.mark}
      contentFit="contain"
      accessibilityIgnoresInvertColors
    />
  );

  const newHere = (
    <View style={styles.newHere}>
      <ThemedText style={[styles.small, { color: theme.subtext }]}>New to Rotara?</ThemedText>
      <View style={styles.links}>
        <Pressable onPress={() => router.push('/onboarding/shop' as any)} hitSlop={8} accessibilityRole="button">
          <ThemedText style={[styles.link, { color: theme.primary }]}>Set up a shop</ThemedText>
        </Pressable>
        <Pressable onPress={() => router.push('/onboarding/join' as any)} hitSlop={8} accessibilityRole="button">
          <ThemedText style={[styles.link, { color: theme.primary }]}>Join a shop</ThemedText>
        </Pressable>
      </View>
      <View style={styles.extras}>
        <Pressable onPress={() => setShowAuthorLogin(true)} hitSlop={8} accessibilityRole="button">
          <ThemedText style={[styles.author, { color: theme.subtext }]}>Author</ThemedText>
        </Pressable>
      </View>
      <DevResetButton />
      <AuthorLogin visible={showAuthorLogin} onClose={() => setShowAuthorLogin(false)} />
    </View>
  );

  const pinBlock = (
    <>
      <PinInput key={`pin-${pinKey}`} onComplete={signIn} error={!!error} disabled={busy} />
      {busy && (
        <View style={styles.busy} accessibilityLiveRegion="polite">
          <ActivityIndicator color={theme.primary} />
          <ThemedText style={[styles.small, { color: theme.subtext }]}>Signing in…</ThemedText>
        </View>
      )}
    </>
  );

  if (mode === 'loading') {
    return <View style={[styles.fill, { backgroundColor: theme.background }]} />;
  }

  if (mode === 'returning' && last) {
    const first = firstName(last.name);
    return (
      <StepScreen
        stepKey="returning"
        lead={logo}
        title={`Welcome back, ${first}`}
        subtitle={`${ROLE_LABEL[last.role]} at ${last.storeName || 'your shop'}. Enter your PIN.`}
        error={error}
        footer={newHere}
      >
        {pinBlock}
        <Pressable onPress={useAnotherAccount} style={styles.switch} accessibilityRole="button">
          <ThemedText style={[styles.small, { color: theme.subtext }]}>
            Not {first}? <ThemedText style={[styles.small, { color: theme.primary, fontWeight: '600' }]}>Use another account</ThemedText>
          </ThemedText>
        </Pressable>
      </StepScreen>
    );
  }

  if (mode === 'pin' && role) {
    return (
      <StepScreen
        stepKey={`pin-${role}`}
        title="Enter your PIN"
        subtitle={role === 'admin' ? 'The 4-digit PIN you chose when you set up your shop.' : 'The 4-digit PIN you chose when you joined your shop.'}
        error={error}
        onBack={useAnotherAccount}
      >
        {pinBlock}
      </StepScreen>
    );
  }

  return (
    <StepScreen stepKey="choose" lead={logo} title="Sign in" subtitle="Who’s signing in on this phone?" footer={newHere}>
      <ChoiceCard icon="storefront-outline" title="I own or manage a shop" onPress={() => pick('admin')} />
      <ChoiceCard icon="people-outline" title="I work at a shop" onPress={() => pick('staff')} />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  mark: { width: 44, height: 44, marginBottom: 24 },
  busy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24 },
  switch: { alignItems: 'center', marginTop: 28, paddingVertical: 8 },
  newHere: { alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
  links: { flexDirection: 'row', gap: 24, marginTop: 6 },
  link: { fontSize: 15, fontWeight: '600' },
  extras: { marginTop: 14 },
  author: { fontSize: 13 },
  small: { fontSize: 14 },
});