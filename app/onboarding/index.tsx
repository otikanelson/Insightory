import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChoiceCard } from '../../components/onboarding/ChoiceCard';
import { StepScreen } from '../../components/onboarding/StepScreen';
import { ThemedText } from '../../components/ThemedText';
import { useAppReady } from '../../context/AppReadyContext';
import { useTheme } from '../../context/ThemeContext';

/**
 * The first screen after the splash. It opens as a short introduction to Rotara
 * (logo, name and what it does, fading in one after another), then "Get started"
 * turns the same screen into the first question: owner or staff?
 */
export default function OnboardingWelcome() {
  const { theme, isDark } = useTheme();
  const { splashDone } = useAppReady();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<'intro' | 'choose'>('intro');

  const logo = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const body = useRef(new Animated.Value(0)).current;
  const button = useRef(new Animated.Value(0)).current;
  const leave = useRef(new Animated.Value(0)).current;

  // Play the introduction once the splash screen has gone.
  useEffect(() => {
    if (!splashDone || phase !== 'intro') return;
    let anim: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) {
        [logo, title, body, button].forEach((v) => v.setValue(1));
        return;
      }
      const fade = (v: Animated.Value, duration = 700) =>
        Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true });
      anim = Animated.sequence([
        fade(logo, 650),
        Animated.delay(150),
        fade(title),
        Animated.delay(250),
        fade(body, 800),
        Animated.delay(250),
        fade(button, 500),
      ]);
      anim.start();
    });
    return () => anim?.stop();
  }, [splashDone, phase]);

  const getStarted = () => {
    Animated.timing(leave, { toValue: 1, duration: 280, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() =>
      setPhase('choose')
    );
  };

  const backToIntro = () => {
    leave.setValue(0);
    [logo, title, body, button].forEach((v) => v.setValue(1));
    setPhase('intro');
  };

  if (phase === 'choose') {
    return (
      <StepScreen
        stepKey="welcome"
        onBack={backToIntro}
        title="Let’s get you set up."
        subtitle="It takes about two minutes. First, which of these is you?"
        footer={
          <Pressable onPress={() => router.push('/auth/login' as any)} style={styles.signIn} accessibilityRole="button">
            <ThemedText style={[styles.signInText, { color: theme.subtext }]}>
              Already use Rotara? <ThemedText style={{ color: theme.primary, fontWeight: '600' }}>Sign in</ThemedText>
            </ThemedText>
          </Pressable>
        }
      >
        <ChoiceCard
          icon="storefront-outline"
          title="I own or manage a shop"
          description="Set up your shop and invite your staff."
          onPress={() => router.push('/onboarding/shop' as any)}
        />
        <ChoiceCard
          icon="people-outline"
          title="I work at a shop that uses Rotara"
          description="Find your shop with its code, then sign in or ask to join."
          onPress={() => router.push('/auth/login?start=code' as any)}
        />
      </StepScreen>
    );
  }

  // Each piece rises a little as it fades in; everything lifts away together on "Get started".
  const rise = (v: Animated.Value, from = 14) => ({
    opacity: Animated.multiply(v, leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })),
    transform: [
      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) },
      { translateY: leave.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) },
    ],
  });

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={styles.center}>
        <Animated.View style={rise(logo, 24)}>
          <Image
            source={isDark ? require('../../assets/images/mark_dark.png') : require('../../assets/images/mark.png')}
            style={styles.logo}
            contentFit="contain"
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
        <Animated.View style={rise(title)}>
          <ThemedText style={[styles.title, { color: theme.text }]} accessibilityRole="header">
            Welcome to Rotara
          </ThemedText>
        </Animated.View>
        <Animated.View style={rise(body)}>
          <ThemedText style={[styles.body, { color: theme.subtext }]}>
            Rotara keeps track of every batch on your shelves, puts the one that expires first at the front, and warns
            you before anything goes off.
          </ThemedText>
        </Animated.View>
      </View>

      <Animated.View style={[styles.bottom, rise(button, 10)]}>
        <Pressable
          onPress={getStarted}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 }]}
        >
          <ThemedText style={styles.buttonText}>Get started</ThemedText>
        </Pressable>
        <Pressable onPress={() => router.push('/auth/login' as any)} style={styles.signIn} accessibilityRole="button">
          <ThemedText style={[styles.signInText, { color: theme.subtext }]}>
            Already use Rotara? <ThemedText style={{ color: theme.primary, fontWeight: '600' }}>Sign in</ThemedText>
          </ThemedText>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, gap: 18 },
  logo: { width: 88, height: 88, marginBottom: 12 },
  title: { fontSize: 32, lineHeight: 40, fontWeight: '700', textAlign: 'center' },
  body: { fontSize: 17, lineHeight: 26, textAlign: 'center', maxWidth: 340 },
  bottom: { paddingHorizontal: 24 },
  button: { height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFF', fontSize: 17, fontWeight: '600' },
  signIn: { height: 52, alignItems: 'center', justifyContent: 'center' },
  signInText: { fontSize: 15 },
});