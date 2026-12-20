import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { ChoiceCard } from '../../components/onboarding/ChoiceCard';
import { StepScreen } from '../../components/onboarding/StepScreen';
import { ThemedText } from '../../components/ThemedText';
import { useTheme } from '../../context/ThemeContext';

/** First screen anyone sees: who are you, and where do you want to go? */
export default function OnboardingWelcome() {
  const { theme, isDark } = useTheme();
  const router = useRouter();

  return (
    <StepScreen
      stepKey="welcome"
      title="Hi. Let’s get your shop set up."
      subtitle="It takes about two minutes. First, which of these is you?"
      lead={
        <Image
          source={isDark ? require('../../assets/images/mark_dark.png') : require('../../assets/images/mark.png')}
          style={styles.mark}
          contentFit="contain"
          accessibilityIgnoresInvertColors
        />
      }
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
        description="Set up your shop and add your staff."
        onPress={() => router.push('/onboarding/shop' as any)}
      />
      <ChoiceCard
        icon="people-outline"
        title="I work at a shop that uses Rotara"
        description="Join your shop with help from your manager."
        onPress={() => router.push('/onboarding/join' as any)}
      />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  mark: { width: 44, height: 44, marginBottom: 24 },
  signIn: { height: 52, alignItems: 'center', justifyContent: 'center' },
  signInText: { fontSize: 15 },
});