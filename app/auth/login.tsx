import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthorLogin } from '@/components/AuthorLogin';
import { DevResetButton } from '@/components/DevResetButton';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { ChoiceCard } from '../../components/onboarding/ChoiceCard';
import { QrScanner } from '../../components/onboarding/QrScanner';
import { StepScreen } from '../../components/onboarding/StepScreen';
import { TeamPicker } from '../../components/onboarding/TeamPicker';
import { TextField } from '../../components/onboarding/TextField';
import { PinInput } from '../../components/PinInput';
import { ThemedText } from '../../components/ThemedText';
import { firstName } from '../../constants/onboarding';
import { LAST_ACCOUNT_KEY, LastAccount, useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  cleanCode,
  describeError,
  findShop,
  formatCode,
  isCompleteCode,
  ownerOf,
  type Shop,
  type TeamMember,
} from '../../utils/shopAccess';

type Mode = 'loading' | 'returning' | 'code' | 'team' | 'pin' | 'waiting' | 'ownerPin';

// Who's signing in: either someone picked from their shop's team, or the remembered person.
type Person = { id?: string; name: string; role: 'admin' | 'staff'; storeName: string; shopCode?: string };

/**
 * Sign in.
 * - Someone who's signed in on this phone before: "Welcome back" and their PIN.
 * - Otherwise: find the shop by its code (scan or type), tap your name, enter your PIN.
 * - New people tap "I'm new here" and ask to join; the owner approves them.
 */
export default function LoginScreen() {
  const { theme, isDark } = useTheme();
  const { login, isAuthenticated, role: userRole } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ start?: string; code?: string }>();

  const [mode, setMode] = useState<Mode>('loading');
  const [person, setPerson] = useState<Person | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [pinKey, setPinKey] = useState(0);
  const [lastPin, setLastPin] = useState(''); // only kept to "Check again" while waiting for approval
  const [showAuthorLogin, setShowAuthorLogin] = useState(false);

  // Already signed in: go to the app.
  useEffect(() => {
    if (isAuthenticated && userRole) router.replace(userRole === 'admin' ? ('/admin/sales' as any) : '/(tabs)');
  }, [isAuthenticated, userRole]);

  const task = async (fn: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await fn();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const lookUp = (code: string) =>
    task(async () => {
      setError(null);
      setScanning(false);
      try {
        const found = await findShop(code);
        setShop(found);
        setMode('team');
      } catch (e: any) {
        setMode('code');
        setError(
          e?.response?.status === 404
            ? `No shop has the code ${formatCode(code)}. Check it with your manager.`
            : describeError(e, 'Couldn’t look up that code. Try again.')
        );
      }
    });

  // What to show first.
  useEffect(() => {
    (async () => {
      if (params.code && isCompleteCode(cleanCode(params.code))) {
        lookUp(cleanCode(params.code));
        return;
      }
      if (params.start !== 'code') {
        try {
          const raw = await AsyncStorage.getItem(LAST_ACCOUNT_KEY);
          const saved: LastAccount | null = raw ? JSON.parse(raw) : null;
          if (saved?.name && (saved.role === 'admin' || saved.role === 'staff')) {
            setPerson({ id: saved.userId || undefined, name: saved.name, role: saved.role, storeName: saved.storeName, shopCode: saved.shopCode });
            setMode('returning');
            return;
          }
        } catch {}
      }
      setMode('code');
    })();
  }, []);

  const signIn = useCallback(
    (pin: string) =>
      task(async () => {
        if (!person) return;
        setError(null);
        let pending = false;
        const ok = await login(pin, person.role, {
          userId: person.id,
          storeName: !person.id && person.role === 'admin' ? person.storeName || undefined : undefined,
          quiet: true,
          onFailure: (f) => {
            pending = f.code === 'PENDING_APPROVAL';
          },
        });
        if (ok) {
          router.replace(person.role === 'admin' ? ('/admin/sales' as any) : '/(tabs)');
        } else if (pending) {
          setLastPin(pin);
          setMode('waiting');
        } else {
          setError('That PIN didn’t work. Check it and your internet connection, then try again.');
          setPinKey((k) => k + 1);
        }
      }),
    [person]
  );

  const checkAgain = () =>
    task(async () => {
      if (!person) return;
      if (!lastPin) {
        setMode('pin');
        return;
      }
      let pending = false;
      const ok = await login(lastPin, person.role, {
        userId: person.id,
        quiet: true,
        onFailure: (f) => {
          pending = f.code === 'PENDING_APPROVAL';
        },
      });
      if (ok) router.replace('/(tabs)');
      else setError(pending ? 'Not approved yet. Ask them to open Rotara and approve you.' : 'Couldn’t check right now. Try again in a moment.');
    });

  const pick = (m: TeamMember) => {
    if (!shop) return;
    setPerson({ id: m.id, name: m.name, role: m.role, storeName: shop.storeName, shopCode: shop.shopCode });
    setError(null);
    setPinKey((k) => k + 1);
    setMode('pin');
  };

  const notMe = () => {
    setError(null);
    if (person?.shopCode) lookUp(person.shopCode);
    else setMode('code');
  };

  const differentShop = () => {
    setShop(null);
    setCodeInput('');
    setError(null);
    setMode('code');
  };

  const ownerName = firstName(ownerOf(shop)?.name || '') || 'the owner';

  // ---------- pieces ----------
  const logo = (
    <Image
      source={isDark ? require('../../assets/images/mark_dark.png') : require('../../assets/images/mark.png')}
      style={styles.mark}
      contentFit="contain"
      accessibilityIgnoresInvertColors
    />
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

  const footer = (
    <View style={styles.footer}>
      <View style={styles.links}>
        <ThemedText style={[styles.small, { color: theme.subtext }]}>New to Rotara?</ThemedText>
        <Pressable onPress={() => router.push('/onboarding/shop' as any)} hitSlop={8} accessibilityRole="button">
          <ThemedText style={[styles.link, { color: theme.primary }]}>Set up a shop</ThemedText>
        </Pressable>
      </View>
      <Pressable onPress={() => setShowAuthorLogin(true)} hitSlop={8} accessibilityRole="button" style={styles.author}>
        <ThemedText style={[styles.tiny, { color: theme.subtext }]}>Author</ThemedText>
      </Pressable>
      <DevResetButton />
      <AuthorLogin visible={showAuthorLogin} onClose={() => setShowAuthorLogin(false)} />
    </View>
  );

  // ---------- screens ----------
  if (mode === 'loading') return <View style={[styles.fill, { backgroundColor: theme.background }]} />;

  if (mode === 'returning' && person) {
    const first = firstName(person.name);
    return (
      <StepScreen
        stepKey="returning"
        lead={logo}
        title={`Welcome back, ${first}`}
        subtitle={`${person.role === 'admin' ? 'Owner' : 'Staff'} at ${person.storeName || 'your shop'}. Enter your PIN.`}
        error={error}
        footer={footer}
      >
        {pinBlock}
        <Pressable onPress={notMe} style={styles.switch} accessibilityRole="button">
          <ThemedText style={[styles.small, { color: theme.subtext }]}>
            Not {first}? <ThemedText style={[styles.small, styles.strong, { color: theme.primary }]}>Choose someone else</ThemedText>
          </ThemedText>
        </Pressable>
      </StepScreen>
    );
  }

  if (mode === 'team' && shop) {
    return (
      <StepScreen
        stepKey="team"
        title="Who are you?"
        subtitle={`Everyone at ${shop.storeName}. Tap your name.`}
        error={error}
        onBack={differentShop}
        secondary={{ label: 'Not this shop', onPress: differentShop }}
      >
        <TeamPicker
          team={shop.team}
          onPick={pick}
          onNew={() =>
            router.push({ pathname: '/onboarding/join', params: { code: shop.shopCode, shop: shop.storeName, owner: ownerName } } as any)
          }
        />
      </StepScreen>
    );
  }

  if (mode === 'pin' && person) {
    const first = firstName(person.name);
    return (
      <StepScreen
        stepKey={`pin-${person.id}`}
        title={`Enter your PIN, ${first}`}
        subtitle={`${person.role === 'admin' ? 'Owner' : 'Staff'} at ${person.storeName}.`}
        error={error}
        onBack={() => (shop ? setMode('team') : notMe())}
      >
        {pinBlock}
      </StepScreen>
    );
  }

  if (mode === 'waiting' && person) {
    return (
      <StepScreen
        stepKey="waiting"
        title={`Waiting for ${ownerName} to approve you`}
        subtitle={`You asked to join ${person.storeName}. As soon as you’re approved, you can sign in with your PIN.`}
        error={error}
        primary={{ label: 'Check again', loading: busy, onPress: checkAgain }}
        secondary={{ label: 'Choose someone else', onPress: notMe }}
      />
    );
  }

  if (mode === 'ownerPin') {
    return (
      <StepScreen
        stepKey="ownerPin"
        title="Enter your owner PIN"
        subtitle="The 4-digit PIN you chose when you set up your shop. Once you’re in, your shop code is under Settings."
        error={error}
        onBack={() => setMode('code')}
      >
        {pinBlock}
      </StepScreen>
    );
  }

  // Find your shop
  const typed = cleanCode(codeInput);
  return (
    <StepScreen
      stepKey="code"
      lead={logo}
      title="Find your shop"
      subtitle="Scan the QR code on your manager’s phone, or type your shop’s code."
      error={error}
      primary={scanning ? undefined : { label: 'Find my shop', disabled: !isCompleteCode(typed), loading: busy, onPress: () => lookUp(typed) }}
      footer={footer}
    >
      {scanning ? (
        <QrScanner onCode={lookUp} onCancel={() => setScanning(false)} />
      ) : (
        <>
          <ChoiceCard icon="qr-code-outline" title="Scan the QR code" description="Your manager can show it from Settings." onPress={() => setScanning(true)} />
          <ThemedText style={[styles.or, { color: theme.subtext }]}>or type the code</ThemedText>
          <TextField
            value={formatCode(typed)}
            onChangeText={(t) => {
              const c = cleanCode(t);
              setCodeInput(c);
              if (error) setError(null);
              if (isCompleteCode(c)) lookUp(c);
            }}
            placeholder="6 characters"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={7}
            style={styles.codeInput}
            returnKeyType="go"
            onSubmitEditing={() => isCompleteCode(typed) && lookUp(typed)}
          />
          <Pressable
            onPress={() => {
              setPerson({ name: 'Owner', role: 'admin', storeName: '' });
              setError(null);
              setPinKey((k) => k + 1);
              setMode('ownerPin');
            }}
            style={styles.switch}
            accessibilityRole="button"
          >
            <ThemedText style={[styles.small, styles.center, { color: theme.subtext }]}>
              Own the shop but don’t have the code?{'\n'}
              <ThemedText style={[styles.small, styles.strong, { color: theme.primary }]}>Sign in with your PIN</ThemedText>
            </ThemedText>
          </Pressable>
        </>
      )}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  mark: { width: 44, height: 44, marginBottom: 24 },
  busy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24 },
  switch: { alignItems: 'center', marginTop: 24, paddingVertical: 8 },
  or: { textAlign: 'center', fontSize: 14, marginTop: 8, marginBottom: 14 },
  codeInput: { fontSize: 24, letterSpacing: 4, textAlign: 'center', fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
  footer: { alignItems: 'center', paddingTop: 4 },
  links: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  link: { fontSize: 15, fontWeight: '600' },
  author: { marginTop: 12 },
  small: { fontSize: 14 },
  center: { textAlign: 'center', lineHeight: 22 },
  tiny: { fontSize: 13 },
  strong: { fontWeight: '600' },
});