import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="shop" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="join" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="pitch" />
    </Stack>
  );
}