import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, DevSettings, Pressable, StyleSheet, Text } from 'react-native';

/**
 * Development only: wipes everything the app has saved on this phone and reloads,
 * so onboarding and first-time setup run again. Useful in Expo Go on iPhone,
 * which has no "clear app data" option. Never shows in a release build.
 */
export function DevResetButton() {
  if (!__DEV__) return null;

  const reset = () =>
    Alert.alert(
      'Reset app data?',
      'Signs you out and clears everything this app saved on this phone, so onboarding starts again. Your store data on the server is not touched.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            DevSettings.reload('Dev reset of app data');
          },
        },
      ]
    );

  return (
    <Pressable onPress={reset} style={styles.button} accessibilityRole="button" hitSlop={8}>
      <Text style={styles.text}>Reset app data (dev only)</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: 'center', marginTop: 16, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#E11D48' },
  text: { color: '#E11D48', fontSize: 13, fontWeight: '600' },
});