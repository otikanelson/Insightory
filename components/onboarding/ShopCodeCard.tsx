import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '../../context/ThemeContext';
import { formatCode, shopQrValue } from '../../utils/shopAccess';
import { ThemedText } from '../ThemedText';

/** The owner's shop code: QR to scan, the code to read out, and a Share button. */
export function ShopCodeCard({ code, storeName }: { code: string; storeName: string }) {
  const { theme } = useTheme();

  const share = () =>
    Share.share({
      message: `Join ${storeName} on Rotara: open the app, choose “I work at a shop” and enter the code ${formatCode(code)}.`,
    });

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.qr} accessibilityLabel={`QR code for shop code ${code.split('').join(' ')}`}>
        <QRCode value={shopQrValue(code)} size={168} color="#18194C" backgroundColor="#FFFFFF" />
      </View>
      <View style={styles.right}>
        <ThemedText style={[styles.label, { color: theme.subtext }]}>Shop code</ThemedText>
        <ThemedText style={[styles.code, { color: theme.text }]} selectable accessibilityLabel={code.split('').join(' ')}>
          {formatCode(code)}
        </ThemedText>
        <Pressable onPress={share} style={[styles.share, { backgroundColor: theme.primaryLight }]} accessibilityRole="button">
          <Ionicons name="share-social-outline" size={18} color={theme.primary} />
          <ThemedText style={[styles.shareText, { color: theme.primary }]}>Share code</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16, alignItems: 'center', gap: 14 },
  qr: { padding: 10, backgroundColor: '#FFF', borderRadius: 12 },
  right: { alignItems: 'center' },
  label: { fontSize: 13 },
  // A monospace font, so B and 8 or S and 5 can't be confused when someone reads the code out.
  code: { fontSize: 32, lineHeight: 40, fontWeight: '700', letterSpacing: 3, marginTop: 2, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
  share: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, marginTop: 10 },
  shareText: { fontSize: 15, fontWeight: '600' },
});