import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { codeFromScan } from '../../utils/shopAccess';
import { ThemedText } from '../ThemedText';

/** A camera window that reads a Rotara shop QR code. Anything else it sees is ignored. */
export function QrScanner({ onCode, onCancel }: { onCode: (code: string) => void; onCancel: () => void }) {
  const { theme } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const done = useRef(false);

  if (!permission) {
    return (
      <View style={[styles.box, styles.center, { backgroundColor: theme.surface }]}>
        <ActivityIndicator color={theme.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.box, styles.center, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <ThemedText style={[styles.ask, { color: theme.text }]}>Rotara needs your camera to scan the code.</ThemedText>
        <Pressable
          onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
          style={[styles.allow, { backgroundColor: theme.primary }]}
          accessibilityRole="button"
        >
          <ThemedText style={styles.allowText}>{permission.canAskAgain ? 'Allow camera' : 'Open Settings'}</ThemedText>
        </Pressable>
        <Pressable onPress={onCancel} style={styles.cancel} accessibilityRole="button">
          <ThemedText style={{ color: theme.subtext }}>Type the code instead</ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.box}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => {
            if (done.current) return;
            const code = codeFromScan(data);
            if (code) {
              done.current = true;
              onCode(code);
            }
          }}
        />
        <View style={styles.frame} pointerEvents="none" />
      </View>
      <ThemedText style={[styles.hint, { color: theme.subtext }]}>Point your camera at the QR code on your manager’s phone.</ThemedText>
      <Pressable onPress={onCancel} style={styles.cancel} accessibilityRole="button">
        <ThemedText style={{ color: theme.primary, fontWeight: '600' }}>Type the code instead</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: 280, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'transparent' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  frame: { position: 'absolute', top: 50, bottom: 50, left: '20%', right: '20%', borderWidth: 3, borderColor: '#FFF', borderRadius: 18, opacity: 0.9 },
  ask: { fontSize: 15, textAlign: 'center' },
  allow: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  allowText: { color: '#FFF', fontWeight: '600' },
  hint: { fontSize: 14, marginTop: 12, textAlign: 'center' },
  cancel: { alignItems: 'center', paddingVertical: 12 },
});