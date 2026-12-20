import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { StepScreen } from '../../components/onboarding/StepScreen';
import { TextField } from '../../components/onboarding/TextField';
import { PinInput } from '../../components/PinInput';
import { ThemedText } from '../../components/ThemedText';
import { API_BASE } from '../../config/api';
import { firstName } from '../../constants/onboarding';
import { LAST_ACCOUNT_KEY, LastAccount, useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { askToJoin, cleanCode, describeError, isCompleteCode } from '../../utils/shopAccess';

type Step = 'name' | 'pin' | 'pinConfirm' | 'adminPin' | 'waiting' | 'added';

/**
 * Adding a person to a shop. Two ways in:
 * - Someone new, after finding their shop by its code and tapping "I'm new here":
 *   name, PIN, then they wait for the owner to approve them.
 * - The owner adding someone from their own phone (Settings or "Invite your staff"):
 *   name and PIN, and they can sign in straight away.
 */
export default function JoinShop() {
  const { theme } = useTheme();
  const router = useRouter();
  const { login, isAuthenticated, role } = useAuth();
  const params = useLocalSearchParams<{ code?: string; shop?: string; owner?: string }>();

  const adminAdding = isAuthenticated && role === 'admin';
  const code = cleanCode(params.code || '');
  const shopName = params.shop || 'your shop';
  const ownerName = params.owner || 'the owner';

  const [step, setStep] = useState<Step>('name');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [pinKey, setPinKey] = useState(0);
  const [requestId, setRequestId] = useState('');

  // Owner adding staff: their shop and PIN are already on this phone.
  const [ownerShop, setOwnerShop] = useState('');
  const [ownerPin, setOwnerPin] = useState('');
  useEffect(() => {
    if (!adminAdding) return;
    AsyncStorage.multiGet(['auth_store_name', 'admin_login_pin']).then(([[, store], [, p]]) => {
      if (store) setOwnerShop(store);
      if (p) setOwnerPin(p);
    });
  }, [adminAdding]);

  const first = firstName(name);

  const go = (next: Step, message: string | null = null) => {
    setError(message);
    setPinKey((k) => k + 1);
    setStep(next);
  };

  const back = useCallback(() => {
    if (busyRef.current) return true;
    if (step === 'pin') go('name');
    else if (step === 'pinConfirm' || step === 'adminPin') {
      setPin('');
      go('pin');
    } else router.back();
    return true;
  }, [step]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', back);
      return () => sub.remove();
    }, [back])
  );

  const run = async (fn: () => Promise<void>) => {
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

  // Someone new asks to join; the owner approves them later.
  const request = (staffPin: string) =>
    run(async () => {
      try {
        const res = await askToJoin(code, name.trim(), staffPin);
        setRequestId(res.id);
        // Remember them on this phone, so next time it's "Welcome back" and their PIN.
        const account: LastAccount = { name: res.name, role: 'staff', storeName: res.storeName, userId: res.id, shopCode: code };
        await AsyncStorage.setItem(LAST_ACCOUNT_KEY, JSON.stringify(account));
        go('waiting');
      } catch (e: any) {
        const c = e?.response?.data?.code;
        if (c === 'PIN_IN_USE') {
          setPin('');
          go('pin', `Someone at ${shopName} already uses that PIN. Choose a different one.`);
        } else if (c === 'SHOP_NOT_FOUND') {
          go('pinConfirm', 'That shop code no longer works. Ask your manager for the new one.');
        } else go('pinConfirm', describeError(e, 'Couldn’t send your request. Try again.'));
      }
    });

  // The owner adds someone directly.
  const add = (staffPin: string, adminPin: string) =>
    run(async () => {
      try {
        await axios.post(
          `${API_BASE}/auth/staff/join`,
          { name: name.trim(), pin: staffPin, storeName: ownerShop, adminLoginPin: adminPin },
          { timeout: 30000 }
        );
        go('added');
      } catch (e: any) {
        const status = e?.response?.status;
        const msg: string = e?.response?.data?.error || '';
        if (status === 400 && /pin/i.test(msg) && /use/i.test(msg)) {
          setPin('');
          go('pin', `Someone at ${ownerShop} already uses that PIN. Choose a different one.`);
        } else if (status === 401) {
          setOwnerPin('');
          go('adminPin', 'That PIN didn’t match. Enter your sign-in PIN again.');
        } else go('pinConfirm', describeError(e, 'Couldn’t add them. Try again.'));
      }
    });

  const checkAgain = () =>
    run(async () => {
      let pending = false;
      const ok = await login(pin, 'staff', {
        userId: requestId,
        quiet: true,
        onFailure: (f) => {
          pending = f.code === 'PENDING_APPROVAL';
        },
      });
      if (ok) router.replace('/(tabs)');
      else setError(pending ? `Not approved yet. Ask ${ownerName} to open Rotara and approve you.` : 'Couldn’t check right now. Try again in a moment.');
    });

  const onPin = (entered: string) => {
    if (busyRef.current) return;
    if (step === 'pin') {
      setPin(entered);
      go('pinConfirm');
    } else if (step === 'pinConfirm') {
      if (entered !== pin) {
        setPin('');
        go('pin', 'Those PINs didn’t match. Let’s try that again.');
      } else if (!adminAdding) request(entered);
      else if (ownerPin) add(entered, ownerPin);
      else go('adminPin');
    } else if (step === 'adminPin') {
      add(pin, entered);
    }
  };

  // Someone new must come here from their shop's team list (which carries the code).
  if (!adminAdding && !isCompleteCode(code)) return <Redirect href={'/auth/login?start=code' as any} />;

  const total = 2;
  const slot = step === 'name' ? 1 : step === 'waiting' || step === 'added' ? 0 : 2;
  const common = {
    stepKey: step,
    progress: slot ? { step: slot, total } : undefined,
    error,
    onBack: step === 'waiting' || step === 'added' ? undefined : back,
  };
  const spinner = busy ? (
    <View style={styles.busy} accessibilityLiveRegion="polite">
      <ActivityIndicator color={theme.primary} />
      <ThemedText style={[styles.busyText, { color: theme.subtext }]}>{adminAdding ? `Adding ${first}…` : 'Sending your request…'}</ThemedText>
    </View>
  ) : null;

  if (step === 'name') {
    return (
      <StepScreen
        {...common}
        title={adminAdding ? 'Who are you adding?' : 'What’s your name?'}
        subtitle={adminAdding ? 'Their name, as the team knows them.' : `${ownerName} and the team at ${shopName} will see it.`}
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
              ? `4 digits. ${first} will use it to sign in, so tell it to them privately.`
              : '4 digits. You’ll use it to sign in every time you open Rotara.'
            : 'Just to make sure it’s right.'
        }
      >
        <PinInput key={`${step}-${pinKey}`} onComplete={onPin} error={!!error} disabled={busy} />
        {spinner}
      </StepScreen>
    );
  }

  if (step === 'adminPin') {
    return (
      <StepScreen {...common} title="Enter your sign-in PIN" subtitle={`This confirms you’re adding ${first} to ${ownerShop}.`}>
        <PinInput key={`${step}-${pinKey}`} onComplete={onPin} error={!!error} disabled={busy} />
        {spinner}
      </StepScreen>
    );
  }

  if (step === 'added') {
    return (
      <StepScreen
        stepKey="added"
        title={`${first} can sign in now`}
        subtitle={`On their phone, they open Rotara, find ${ownerShop} with the shop code, tap their name and enter their PIN.`}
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

  // Waiting for approval
  return (
    <StepScreen
      stepKey="waiting"
      title={`Ask ${ownerName} to approve you`}
      subtitle={`${ownerName} will see your request in Rotara. As soon as they approve it, you can sign in with your PIN.`}
      error={error}
      primary={{ label: 'Check again', loading: busy, onPress: checkAgain }}
      secondary={{ label: 'Done for now', onPress: () => router.replace('/auth/login' as any) }}
    />
  );
}

const styles = StyleSheet.create({
  busy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24 },
  busyText: { fontSize: 15 },
});