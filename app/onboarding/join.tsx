import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { StepScreen } from '../../components/onboarding/StepScreen';
import { TextField } from '../../components/onboarding/TextField';
import { PinInput } from '../../components/PinInput';
import { ThemedText } from '../../components/ThemedText';
import { API_BASE } from '../../config/api';
import { firstName } from '../../constants/onboarding';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

type Step = 'shop' | 'manager' | 'name' | 'pin' | 'pinConfirm' | 'done';

/**
 * Staff path. Two ways in:
 * - A new staff member on their own phone: find the shop, the manager confirms with their PIN, then name and PIN.
 * - An admin adding someone from their own phone (from "Add your staff" or Settings): just name and PIN.
 */
export default function JoinShop() {
  const { theme } = useTheme();
  const router = useRouter();
  const { login, isAuthenticated, role } = useAuth();
  const adminAdding = isAuthenticated && role === 'admin';

  const flow: Step[] = adminAdding ? ['name', 'pin', 'pinConfirm', 'manager'] : ['shop', 'manager', 'name', 'pin', 'pinConfirm'];
  const [step, setStep] = useState<Step>(flow[0]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const [shopName, setShopName] = useState('');
  const [verifiedShop, setVerifiedShop] = useState('');
  const [managerPin, setManagerPin] = useState(''); // kept in memory only, never saved
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [pinKey, setPinKey] = useState(0);
  const [signedIn, setSignedIn] = useState(false);

  // An admin adding staff already has their shop and PIN on this phone.
  useEffect(() => {
    if (!adminAdding) return;
    AsyncStorage.multiGet(['auth_store_name', 'admin_login_pin']).then(([[, store], [, adminPin]]) => {
      if (store) setVerifiedShop(store);
      if (adminPin) setManagerPin(adminPin);
    });
  }, [adminAdding]);

  const shop = verifiedShop || shopName.trim();
  const first = firstName(name);

  const go = (next: Step, message: string | null = null) => {
    setError(message);
    setPinKey((k) => k + 1);
    setStep(next);
  };

  const back = useCallback(() => {
    if (busyRef.current || step === 'done') return true;
    const order: Step[] = adminAdding ? ['name', 'pin', 'pinConfirm', 'manager'] : ['shop', 'manager', 'name', 'pin', 'pinConfirm'];
    const i = order.indexOf(step);
    if (i > 0) {
      const prev = step === 'pinConfirm' ? 'pin' : order[i - 1];
      if (prev === 'pin') setPin('');
      go(prev);
    } else router.back();
    return true;
  }, [step, adminAdding]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', back);
      return () => sub.remove();
    }, [back])
  );

  const run = async (task: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const offline = 'Couldn’t reach Rotara. Check your internet connection and try again.';

  // New staff: the manager's PIN proves they're allowed to join this shop.
  const verify = (adminPin: string) =>
    run(async () => {
      try {
        const res = await axios.post(`${API_BASE}/auth/staff/verify-store`, { storeName: shopName.trim(), adminLoginPin: adminPin }, { timeout: 30000 });
        setVerifiedShop(res.data?.data?.storeName || shopName.trim());
        setManagerPin(adminPin);
        go('name');
      } catch (e: any) {
        const status = e?.response?.status;
        if (status === 404) go('shop', `We couldn’t find a shop called “${shopName.trim()}”. Check the spelling with your manager.`);
        else if (status === 401) go('manager', `That isn’t the manager’s PIN for ${shopName.trim()}. Try again.`);
        else go('manager', e?.response?.data?.error || offline);
      }
    });

  const join = (staffPin: string, adminPin: string) =>
    run(async () => {
      try {
        await axios.post(
          `${API_BASE}/auth/staff/join`,
          { name: name.trim(), pin: staffPin, storeName: shop, adminLoginPin: adminPin },
          { timeout: 30000 }
        );
        if (!adminAdding) {
          setSignedIn(await login(staffPin, 'staff', { quiet: true }));
        }
        go('done');
      } catch (e: any) {
        const status = e?.response?.status;
        const msg: string = e?.response?.data?.error || '';
        if (status === 400 && /pin/i.test(msg) && /use/i.test(msg)) {
          setPin('');
          go('pin', `Someone at ${shop} already uses that PIN. Choose a different one.`);
        } else if (status === 401) {
          setManagerPin('');
          go('manager', adminAdding ? 'That PIN didn’t match. Enter your sign-in PIN again.' : 'The manager’s PIN has changed. Ask them to type it again.');
        } else {
          go('pinConfirm', msg || offline);
        }
      }
    });

  const onPin = (entered: string) => {
    if (busyRef.current) return;
    if (step === 'manager') {
      if (adminAdding) join(pin, entered);
      else verify(entered);
    } else if (step === 'pin') {
      setPin(entered);
      go('pinConfirm');
    } else if (step === 'pinConfirm') {
      if (entered !== pin) {
        setPin('');
        go('pin', 'Those PINs didn’t match. Let’s try that again.');
      } else if (adminAdding && !managerPin) go('manager');
      else join(entered, managerPin);
    }
  };

  const visible: Step[] = adminAdding ? ['name', 'pin'] : ['shop', 'manager', 'name', 'pin'];
  const slot = visible.indexOf(step === 'pinConfirm' ? 'pin' : step === 'manager' && adminAdding ? 'pin' : step);
  const progress = step === 'done' || slot < 0 ? undefined : { step: slot + 1, total: visible.length };
  const common = { stepKey: step, progress, error, onBack: step === 'done' ? undefined : back };
  const spinner = (label: string) =>
    busy ? (
      <View style={styles.busy} accessibilityLiveRegion="polite">
        <ActivityIndicator color={theme.primary} />
        <ThemedText style={[styles.busyText, { color: theme.subtext }]}>{label}</ThemedText>
      </View>
    ) : null;

  if (step === 'shop') {
    return (
      <StepScreen
        {...common}
        title="Which shop do you work at?"
        subtitle="Type the name exactly as your manager set it up."
        primary={{ label: 'Next', disabled: shopName.trim().length < 2, onPress: () => go('manager') }}
      >
        <TextField
          value={shopName}
          onChangeText={(t) => {
            setShopName(t);
            if (error) setError(null);
          }}
          placeholder="Shop name"
          autoCapitalize="words"
          maxLength={60}
          onSubmitEditing={() => shopName.trim().length >= 2 && go('manager')}
        />
      </StepScreen>
    );
  }

  if (step === 'manager') {
    return (
      <StepScreen
        {...common}
        title={adminAdding ? 'Enter your sign-in PIN' : 'Hand your phone to your manager'}
        subtitle={
          adminAdding
            ? `This confirms you’re adding ${first} to ${shop}.`
            : `They type their sign-in PIN for ${shopName.trim()} to let you join. It isn’t saved on this phone.`
        }
      >
        <PinInput key={`${step}-${pinKey}`} onComplete={onPin} error={!!error} disabled={busy} />
        {spinner(adminAdding ? `Adding ${first}…` : 'Checking…')}
      </StepScreen>
    );
  }

  if (step === 'name') {
    return (
      <StepScreen
        {...common}
        title={adminAdding ? 'Who are you adding?' : 'What’s your name?'}
        subtitle={adminAdding ? 'Their name, as the team knows them.' : `Your manager and the rest of the team at ${shop} will see it.`}
        primary={{ label: 'Next', disabled: name.trim().length < 2, onPress: () => go('pin') }}
      >
        <TextField
          value={name}
          onChangeText={setName}
          placeholder={adminAdding ? 'Their name' : 'Your name'}
          autoCapitalize="words"
          maxLength={40}
          onSubmitEditing={() => name.trim().length >= 2 && go('pin')}
        />
      </StepScreen>
    );
  }

  if (step === 'pin' || step === 'pinConfirm') {
    const choosing = step === 'pin';
    return (
      <StepScreen
        {...common}
        title={choosing ? (adminAdding ? `Choose a PIN for ${first}` : `Choose your PIN, ${first}`) : 'Type it once more'}
        subtitle={
          choosing
            ? adminAdding
              ? `4 digits. ${first} will use it to sign in. Tell it to them privately.`
              : '4 digits. You’ll use it to sign in every time you open Rotara.'
            : 'Just to make sure it’s right.'
        }
      >
        <PinInput key={`${step}-${pinKey}`} onComplete={onPin} error={!!error} disabled={busy} />
        {spinner(adminAdding ? `Adding ${first}…` : `Joining ${shop}…`)}
      </StepScreen>
    );
  }

  // Done
  if (adminAdding) {
    return (
      <StepScreen
        stepKey="done"
        title={`${first} can sign in now`}
        subtitle={`On their phone, they open Rotara, choose “I work at a shop” and enter their PIN.`}
        primary={{ label: 'Done', onPress: () => router.back() }}
        secondary={{
          label: 'Add someone else',
          onPress: () => {
            setName('');
            setPin('');
            go('name');
          },
        }}
      />
    );
  }

  return (
    <StepScreen
      stepKey="done"
      title={`Welcome to ${shop}, ${first}.`}
      subtitle={
        signedIn
          ? 'You’re signed in. Next time, just open Rotara and enter your PIN.'
          : 'Your account is ready. Sign in with your PIN to start.'
      }
      primary={
        signedIn
          ? { label: 'Start', onPress: () => router.replace('/(tabs)') }
          : { label: 'Sign in', onPress: () => router.replace('/auth/login' as any) }
      }
    />
  );
}

const styles = StyleSheet.create({
  busy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24 },
  busyText: { fontSize: 15 },
});