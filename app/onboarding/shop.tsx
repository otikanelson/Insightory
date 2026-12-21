import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { ChoiceCard } from '../../components/onboarding/ChoiceCard';
import { ShopCodeCard } from '../../components/onboarding/ShopCodeCard';
import { DemoShelf } from '../../components/onboarding/DemoShelf';
import { StepScreen } from '../../components/onboarding/StepScreen';
import { TextField } from '../../components/onboarding/TextField';
import { PinInput } from '../../components/PinInput';
import { ThemedText } from '../../components/ThemedText';
import { API_BASE } from '../../config/api';
import { SHOP_KINDS, ShopKind, demoItemsFor, firstName, thresholdsFor } from '../../constants/onboarding';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getMyShopCode } from '../../utils/shopAccess';

type Step = 'shop' | 'sells' | 'how' | 'name' | 'pin' | 'pinConfirm' | 'security' | 'securityConfirm' | 'done';

// Where each step sits on the progress bar (the confirm steps share their PIN's slot).
const PROGRESS: Record<Exclude<Step, 'done'>, number> = {
  shop: 1, sells: 2, how: 3, name: 4, pin: 5, pinConfirm: 5, security: 6, securityConfirm: 6,
};
const TOTAL = 6;

const BACK: Partial<Record<Step, Step>> = {
  sells: 'shop', how: 'sells', name: 'how', pin: 'name', pinConfirm: 'pin', security: 'pin', securityConfirm: 'security',
};

/** Owner path: set up a shop in one short conversation, then sign straight in. */
export default function SetUpShop() {
  const { theme } = useTheme();
  const router = useRouter();
  const { login } = useAuth();

  const [step, setStep] = useState<Step>('shop');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const [shopName, setShopName] = useState('');
  const [kinds, setKinds] = useState<ShopKind[]>([]);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [firstEntry, setFirstEntry] = useState('');
  const [pinKey, setPinKey] = useState(0);
  const [createdStore, setCreatedStore] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [shopCode, setShopCode] = useState('');
  const [codeFailed, setCodeFailed] = useState(false);

  const shop = shopName.trim();
  const first = firstName(name);
  const thresholds = useMemo(() => thresholdsFor(kinds), [kinds]);

  const go = (next: Step, message: string | null = null) => {
    setError(message);
    setFirstEntry('');
    setPinKey((k) => k + 1);
    setStep(next);
  };

  const back = useCallback(() => {
    if (busyRef.current || step === 'done') return true;
    const prev = BACK[step];
    if (prev) {
      if (prev === 'pin') setPin('');
      go(prev);
    } else router.back();
    return true;
  }, [step]);

  // Android back button steps back through the questions instead of leaving.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', back);
      return () => sub.remove();
    }, [back])
  );

  const toggleKind = (k: ShopKind) =>
    setKinds((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  const createShop = async (securityPin: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const res = await axios.post(
        `${API_BASE}/auth/setup`,
        { name: name.trim(), loginPin: pin, securityPin, storeName: shop },
        { timeout: 30000 }
      );
      if (!res.data?.success) throw Object.assign(new Error(res.data?.error), { handled: true });

      const storeName: string = res.data.data?.user?.storeName || shop;
      // The backend sends the new shop's code with the reply (older backends don't).
      const codeFromSetup: string = res.data.data?.store?.shopCode || res.data.data?.user?.shopCode || '';
      await AsyncStorage.multiSet([
        ['admin_first_setup', 'completed'],
        ['onboarding_complete', 'true'],
        ['admin_login_pin', pin],
        ['admin_security_pin', securityPin],
        ['shop_kinds', JSON.stringify(kinds)],
      ]);

      const ok = await login(pin, 'admin', { storeName, quiet: true });
      if (ok) {
        // Alert timing based on what they sell. Not essential, so a failure here is ignored.
        axios.put(`${API_BASE}/alerts/settings`, { thresholds }).catch(() => {});
        // The code staff use to find this shop.
        if (codeFromSetup) setShopCode(codeFromSetup);
        else getMyShopCode().then(setShopCode).catch(() => setCodeFailed(true));
      }
      setCreatedStore(storeName);
      setSignedIn(ok);
      go('done');
    } catch (e: any) {
      const status = e?.response?.status;
      const msg: string = e?.response?.data?.error || e?.message || '';
      if (status === 400 && /store name/i.test(msg)) {
        go('shop', `There’s already a shop called “${shop}”. Try adding your area to the name.`);
      } else if (status === 400 && /login pin/i.test(msg)) {
        setPin('');
        go('pin', 'That PIN is already taken. Choose a different one.');
      } else if (e?.response || e?.handled) {
        go('securityConfirm', msg || 'Something went wrong setting up your shop. Try again.');
      } else {
        go('securityConfirm', 'Couldn’t reach Rotara. Check your internet connection, then type your PIN again.');
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const onPin = (entered: string) => {
    if (busyRef.current) return;
    if (step === 'pin') {
      setPin(entered);
      go('pinConfirm');
    } else if (step === 'pinConfirm') {
      if (entered === pin) go('security');
      else {
        setPin('');
        go('pin', 'Those PINs didn’t match. Let’s try that again.');
      }
    } else if (step === 'security') {
      if (entered === pin) {
        go('security', 'Use a different PIN from the one you sign in with.');
        return;
      }
      setFirstEntry(entered);
      setError(null);
      setPinKey((k) => k + 1);
      setStep('securityConfirm');
    } else if (step === 'securityConfirm') {
      if (entered !== firstEntry) go('security', 'Those PINs didn’t match. Let’s try that again.');
      else createShop(entered);
    }
  };

  const progress = step === 'done' ? undefined : { step: PROGRESS[step], total: TOTAL };
  const common = { stepKey: step, progress, error, onBack: step === 'done' ? undefined : back };

  if (step === 'shop') {
    return (
      <StepScreen
        {...common}
        title="What’s your shop called?"
        subtitle="Your staff will use this name to find your shop when they join."
        primary={{ label: 'Next', disabled: shop.length < 2, onPress: () => go('sells') }}
      >
        <TextField
          value={shopName}
          onChangeText={(t) => {
            setShopName(t);
            if (error) setError(null);
          }}
          placeholder="e.g. Globus Supermarket"
          autoCapitalize="words"
          maxLength={60}
          onSubmitEditing={() => shop.length >= 2 && go('sells')}
        />
      </StepScreen>
    );
  }

  if (step === 'sells') {
    return (
      <StepScreen
        {...common}
        title="What do you mostly sell?"
        subtitle={
          kinds.length
            ? `We’ll start warning you ${thresholds.earlyWarning} days before something expires. You can change this any time in Settings.`
            : 'Pick as many as fit. We use this to decide when to warn you about expiring stock.'
        }
        primary={{ label: 'Next', disabled: kinds.length === 0, onPress: () => go('how') }}
      >
        {SHOP_KINDS.map((k) => (
          <ChoiceCard key={k.id} icon={k.icon} title={k.label} selected={kinds.includes(k.id)} multiple onPress={() => toggleKind(k.id)} />
        ))}
      </StepScreen>
    );
  }

  if (step === 'how') {
    return (
      <StepScreen
        {...common}
        title={`Here’s how Rotara works in ${shop}`}
        subtitle="Scan stock when it arrives, with its expiry date. Rotara keeps the batch that expires first at the front and warns you before anything goes off."
        primary={{ label: 'Got it', onPress: () => go('name') }}
      >
        <DemoShelf items={demoItemsFor(kinds)} soonDays={thresholds.critical} />
      </StepScreen>
    );
  }

  if (step === 'name') {
    return (
      <StepScreen
        {...common}
        title="What should we call you?"
        subtitle="Your staff will see this name."
        primary={{ label: 'Next', disabled: name.trim().length < 2, onPress: () => go('pin') }}
      >
        <TextField
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          autoCapitalize="words"
          textContentType="name"
          maxLength={40}
          onSubmitEditing={() => name.trim().length >= 2 && go('pin')}
        />
      </StepScreen>
    );
  }

  if (step === 'pin' || step === 'pinConfirm') {
    return (
      <StepScreen
        {...common}
        title={step === 'pin' ? `Choose a PIN, ${first}` : 'Type it once more'}
        subtitle={step === 'pin' ? '4 digits. You’ll use it to sign in every time you open Rotara.' : 'Just to make sure it’s right.'}
      >
        <PinInput key={`${step}-${pinKey}`} onComplete={onPin} error={!!error} />
      </StepScreen>
    );
  }

  if (step === 'security' || step === 'securityConfirm') {
    return (
      <StepScreen
        {...common}
        title={step === 'security' ? 'Now a second PIN, for important changes' : 'Type it once more'}
        subtitle={
          step === 'security'
            ? 'Deleting products or managing staff asks for this one, so someone using your phone can’t do it. Make it different from your sign-in PIN.'
            : 'Then we’ll set up your shop.'
        }
      >
        <PinInput key={`${step}-${pinKey}`} onComplete={onPin} error={!!error} disabled={busy} />
        {busy && (
          <View style={styles.busy} accessibilityLiveRegion="polite">
            <ActivityIndicator color={theme.primary} />
            <ThemedText style={[styles.busyText, { color: theme.subtext }]}>Setting up {shop}…</ThemedText>
          </View>
        )}
      </StepScreen>
    );
  }

  // Done
  return (
    <StepScreen
      stepKey="done"
      title={`You’re all set, ${first}.`}
      subtitle={
        signedIn
          ? `${createdStore} is ready. Staff find it with this code:`
          : `${createdStore} is ready. Sign in with your PIN to start using it.`
      }
      primary={
        signedIn
          ? { label: 'Go to my shop', onPress: () => router.replace('/admin/sales' as any) }
          : { label: 'Sign in', onPress: () => router.replace('/auth/login' as any) }
      }
    >
      {signedIn && (
        <>
          {shopCode ? (
            <ShopCodeCard code={shopCode} storeName={createdStore} />
          ) : codeFailed ? (
            <ThemedText style={[styles.codeNote, { color: theme.subtext }]}>
              Couldn’t load it just now. You’ll find it any time in Settings, under Team.
            </ThemedText>
          ) : (
            // Same size as the code card, so nothing jumps when the code arrives.
            <View
              style={[styles.codeLoading, { backgroundColor: theme.surface, borderColor: theme.border }]}
              accessibilityLabel="Loading your shop code"
            >
              <ActivityIndicator color={theme.primary} />
            </View>
          )}
          <ThemedText style={[styles.next, { color: theme.subtext }]}>A good place to start:</ThemedText>
          <ChoiceCard
            icon="scan-outline"
            title="Scan your first product"
            description="Add a batch with its expiry date."
            onPress={() => router.replace('/admin/scan' as any)}
          />
          <ChoiceCard
            icon="person-add-outline"
            title="Invite your staff"
            description="Share the code, or add people yourself."
            onPress={() => router.push('/admin/settings/team-access' as any)}
          />
          <ChoiceCard
            icon="notifications-outline"
            title="Check when alerts start"
            description={`Set to ${thresholds.earlyWarning} days before expiry.`}
            onPress={() => router.push('/admin/settings/alerts' as any)}
          />
        </>
      )}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  busy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24 },
  busyText: { fontSize: 15 },
  next: { fontSize: 14, marginTop: 24, marginBottom: 12 },
  codeLoading: { borderWidth: 1, borderRadius: 16, height: 340, alignItems: 'center', justifyContent: 'center' },
  codeNote: { fontSize: 15, lineHeight: 22 },
});