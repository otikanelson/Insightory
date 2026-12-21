import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Toast from "react-native-toast-message";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { Field, Group, PrimaryButton, settingsStyles } from "../../../components/settings/SettingsKit";
import { useTheme } from "../../../context/ThemeContext";

export default function StoreSettingsScreen() {
  const { theme } = useTheme();
  const router = useRouter();

  const [storeName, setStoreName] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [storeEmail, setStoreEmail] = useState("");
  const [businessHours, setBusinessHours] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadStoreSettings();
  }, []);

  const loadStoreSettings = async () => {
    try {
      setLoading(true);
      const [[, name], [, address], [, phone], [, email], [, hours]] = await AsyncStorage.multiGet([
        "auth_store_name",
        "store_address",
        "store_phone",
        "store_email",
        "store_business_hours",
      ]);
      if (name) setStoreName(name);
      if (address) setStoreAddress(address);
      if (phone) setStorePhone(phone);
      if (email) setStoreEmail(email);
      if (hours) setBusinessHours(hours);
    } catch (error) {
      console.error("Error loading store settings:", error);
      Toast.show({ type: "error", text1: "Couldn't load your store details", text2: "Try again" });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStoreInfo = async () => {
    try {
      setSaving(true);
      await AsyncStorage.multiSet([
        ["store_address", storeAddress],
        ["store_phone", storePhone],
        ["store_email", storeEmail],
        ["store_business_hours", businessHours],
      ]);
      if (storeName) await AsyncStorage.setItem("auth_store_name", storeName);
      Toast.show({ type: "success", text1: "Store details saved" });
    } catch {
      Toast.show({ type: "error", text1: "Couldn't save", text2: "Try again" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader title="Store details" back={() => router.push("/admin/settings")} />
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <KeyboardAwareScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          bottomOffset={24}
          showsVerticalScrollIndicator={false}
        >
          <Group title="Shop">
            <View style={settingsStyles.cardBody}>
              <Field label="Name" value={storeName} editable={false} hint="Set when the shop was created." />
              <Field
                label="Address"
                placeholder="Street, area, city"
                value={storeAddress}
                onChangeText={setStoreAddress}
                multiline
              />
              <Field
                label="Opening hours"
                placeholder="e.g. Mon–Sat, 8am–8pm"
                value={businessHours}
                onChangeText={setBusinessHours}
                style={{ marginBottom: 0 }}
              />
            </View>
          </Group>

          <Group title="Contact" footer="These details are saved on this phone.">
            <View style={settingsStyles.cardBody}>
              <Field
                label="Phone"
                placeholder="080..."
                value={storePhone}
                onChangeText={setStorePhone}
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
              />
              <Field
                label="Email"
                placeholder="shop@example.com"
                value={storeEmail}
                onChangeText={setStoreEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                textContentType="emailAddress"
              />
            </View>
          </Group>

          <PrimaryButton title="Save" onPress={handleSaveStoreInfo} loading={saving} />
        </KeyboardAwareScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 48 },
});
