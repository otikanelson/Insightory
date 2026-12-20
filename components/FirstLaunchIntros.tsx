import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AIOnboardingModal } from './AIOnboardingModal';
import { HelpTooltipIntroModal } from './HelpTooltipIntroModal';

const AI_SEEN = 'ai_onboarding_seen';
const HELP_SEEN = 'help_tooltip_intro_seen';

/**
 * The two one-time intros (what the AI does, how help tips work), shown once
 * after someone first gets into the app. These used to live on the old welcome page.
 */
export function FirstLaunchIntros() {
  const router = useRouter();
  const [showAI, setShowAI] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    AsyncStorage.multiGet([AI_SEEN, HELP_SEEN]).then(([[, ai], [, help]]) => {
      if (!ai) timer = setTimeout(() => setShowAI(true), 1200);
      else if (!help) timer = setTimeout(() => setShowHelp(true), 1200);
    });
    return () => timer && clearTimeout(timer);
  }, []);

  const closeAI = async (thenHelp = true) => {
    setShowAI(false);
    await AsyncStorage.setItem(AI_SEEN, 'true');
    if (thenHelp && !(await AsyncStorage.getItem(HELP_SEEN))) setTimeout(() => setShowHelp(true), 500);
  };

  const closeHelp = async () => {
    setShowHelp(false);
    await AsyncStorage.setItem(HELP_SEEN, 'true');
  };

  return (
    <>
      <AIOnboardingModal
        visible={showAI}
        onClose={() => closeAI()}
        onLearnMore={async () => {
          await closeAI(false);
          router.push('/ai-info' as any);
        }}
      />
      <HelpTooltipIntroModal visible={showHelp} onClose={closeHelp} />
    </>
  );
}