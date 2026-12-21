import AsyncStorage from "@react-native-async-storage/async-storage";
import { usePathname, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import type { TourStep } from "./TourSpotlight";

// The one-time intros (FirstLaunchIntros) show first; the tour waits until they've been closed.
const INTRO_KEYS = ["ai_onboarding_seen", "help_tooltip_intro_seen"];

/**
 * The state behind a tour: whether it's running, which step, starting it once on first use,
 * and moving to each step's screen. Used by both the staff and the owner tour.
 */
export function useTourController(storageKey: string, home: string, steps: TourStep[]) {
  const router = useRouter();
  const pathname = usePathname();
  const [isTourActive, setIsTourActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [done, setDone] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(storageKey)
      .then((v) => setDone(v === "true"))
      .catch(() => setDone(false));
  }, [storageKey]);

  const startTour = useCallback(() => {
    setCurrentStep(0);
    setIsTourActive(true);
    if (pathname !== home) router.push(home as any);
  }, [pathname, home]);

  // Start by itself the first time someone reaches the home screen, once the intros are out of the way.
  useEffect(() => {
    if (done !== false || isTourActive || pathname !== home) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      const seen = await AsyncStorage.multiGet(INTRO_KEYS).catch(() => []);
      if (cancelled) return;
      if (seen.length && seen.every(([, v]) => v)) timer = setTimeout(() => !cancelled && startTour(), 1000);
      else timer = setTimeout(check, 1500);
    };
    timer = setTimeout(check, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [done, isTourActive, pathname, home]);

  // Go to the screen the step is about.
  useEffect(() => {
    if (!isTourActive) return;
    const screen = steps[currentStep]?.screen;
    if (screen && pathname !== screen) router.push(screen as any);
  }, [currentStep, isTourActive]);

  const completeTour = useCallback(async () => {
    setIsTourActive(false);
    setCurrentStep(0);
    setDone(true);
    await AsyncStorage.setItem(storageKey, "true").catch(() => {});
  }, [storageKey]);

  const nextStep = useCallback(() => {
    if (currentStep < steps.length - 1) setCurrentStep(currentStep + 1);
    else completeTour();
  }, [currentStep, steps.length, completeTour]);

  const previousStep = useCallback(() => setCurrentStep((s) => Math.max(0, s - 1)), []);

  const resetTour = useCallback(async () => {
    setIsTourActive(false);
    setCurrentStep(0);
    await AsyncStorage.removeItem(storageKey).catch(() => {});
    // Not marked as not-done here, so it doesn't start itself again; Settings calls startTour().
  }, [storageKey]);

  return {
    isTourActive,
    currentStep,
    startTour,
    nextStep,
    previousStep,
    skipTour: completeTour,
    completeTour,
    resetTour,
  };
}
