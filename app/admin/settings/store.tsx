import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { ThemedText } from '../../../components/ThemedText';
import { useTheme } from "../../../context/ThemeContext";
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

export default function StoreSettingsScreen() {
  const { theme, isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Store Information State
  const [storeName, setStoreName] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [storeEmail, setStoreEmail] = useState("");
  const [businessHours, setBusinessHours] = useState("");
  const [loading, setLoading] = useState(true);

  // Load settings on mount
  useEffect(() => {
    loadStoreSettings();
  }, []);

  const loadStoreSettings = async () => {
    try {
      setLoading(true);
      
      // Load all data from local storage
      const localName = await AsyncStorage.getItem('auth_store_name');
      const address = await AsyncStorage.getItem('store_address');
      const phone = await AsyncStorage.getItem('store_phone');
      const email = await AsyncStorage.getItem('store_email');
      const hours = await AsyncStorage.getItem('store_business_hours');
      
      if (localName) setStoreName(localName);
      if (address) setStoreAddress(address);
      if (phone) setStorePhone(phone);
      if (email) setStoreEmail(email);
      if (hours) setBusinessHours(hours);
      
    } catch (error) {
      console.error('Error loading store settings:', error);
      Toast.show({
        type: 'error',
        text1: 'Load Failed',
        text2: 'Could not load store information'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStoreInfo = async () => {
    try {
      // Save to local storage
      await AsyncStorage.multiSet([
        ['store_address', storeAddress],
        ['store_phone', storePhone],
        ['store_email', storeEmail],
        ['store_business_hours', businessHours]
      ]);
      
      // Update store name in auth storage
      if (storeName) {
        await AsyncStorage.setItem('auth_store_name', storeName);
      }
      
      Toast.show({
        type: 'success',
        text1: 'Store Information Saved',
        text2: 'Business details updated successfully'
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Save Failed',
        text2: 'Please try again'
      });
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.primary} />
        <ThemedText style={{ color: theme.text, marginTop: 16, fontSize: 14 }}>Loading store information...</ThemedText>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
      

      <KeyboardAwareScrollView style={styles.container} showsVerticalScrollIndicator={false} bottomOffset={24} keyboardShouldPersistTaps="handled">
        {/* Header with Back Button */}
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <Pressable 
            onPress={() => router.push('/admin/settings')}
            style={[styles.backButton, { backgroundColor: theme.surface }]}
          >
            <Ionicons name="arrow-back" size={24} color={theme.primary} />
          </Pressable>
          <View>
            <ThemedText style={[styles.headerSub, { color: theme.primary }]}>
              ADMIN_SETTINGS
            </ThemedText>
            <ThemedText style={[styles.headerTitle, { color: theme.text }]}>
              STORE
            </ThemedText>
          </View>
        </View>

        {/* STORE INFORMATION SECTION */}
        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: theme.primary, marginBottom: 15 }]}>
            BUSINESS DETAILS
          </ThemedText>

          <View style={[styles.formCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <ThemedText style={[styles.cardTitle, { color: theme.text }]}>
              Store Information
            </ThemedText>
            <ThemedText style={[styles.cardDesc, { color: theme.subtext }]}>
              Manage business details and contact info
            </ThemedText>

            {/* Store Name */}
            <View style={styles.inputGroup}>
              <View style={styles.inputLabel}>
                <Ionicons name="storefront-outline" size={18} color={theme.primary} />
                <ThemedText style={[styles.labelText, { color: theme.text }]}>
                  Store Name
                </ThemedText>
              </View>
              <TextInput
                style={[
                  styles.textInput,
                  { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }
                ]}
                placeholder="Enter store name"
                placeholderTextColor={theme.subtext}
                value={storeName}
                onChangeText={setStoreName}
                editable={false}
              />
              <ThemedText style={[styles.helperText, { color: theme.subtext }]}>
                Store name is set during account creation
              </ThemedText>
            </View>

            {/* Store Address */}
            <View style={styles.inputGroup}>
              <View style={styles.inputLabel}>
                <Ionicons name="location-outline" size={18} color={theme.primary} />
                <ThemedText style={[styles.labelText, { color: theme.text }]}>
                  Address
                </ThemedText>
              </View>
              <TextInput
                style={[
                  styles.textInput,
                  styles.multilineInput,
                  { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }
                ]}
                placeholder="Enter store address"
                placeholderTextColor={theme.subtext}
                value={storeAddress}
                onChangeText={setStoreAddress}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Store Phone */}
            <View style={styles.inputGroup}>
              <View style={styles.inputLabel}>
                <Ionicons name="call-outline" size={18} color={theme.primary} />
                <ThemedText style={[styles.labelText, { color: theme.text }]}>
                  Phone Number
                </ThemedText>
              </View>
              <TextInput
                style={[
                  styles.textInput,
                  { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }
                ]}
                placeholder="Enter phone number"
                placeholderTextColor={theme.subtext}
                value={storePhone}
                onChangeText={setStorePhone}
                keyboardType="phone-pad"
              />
            </View>

            {/* Store Email */}
            <View style={styles.inputGroup}>
              <View style={styles.inputLabel}>
                <Ionicons name="mail-outline" size={18} color={theme.primary} />
                <ThemedText style={[styles.labelText, { color: theme.text }]}>
                  Email Address
                </ThemedText>
              </View>
              <TextInput
                style={[
                  styles.textInput,
                  { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }
                ]}
                placeholder="Enter email address"
                placeholderTextColor={theme.subtext}
                value={storeEmail}
                onChangeText={setStoreEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Business Hours */}
            <View style={styles.inputGroup}>
              <View style={styles.inputLabel}>
                <Ionicons name="time-outline" size={18} color={theme.primary} />
                <ThemedText style={[styles.labelText, { color: theme.text }]}>
                  Business Hours
                </ThemedText>
              </View>
              <TextInput
                style={[
                  styles.textInput,
                  styles.multilineInput,
                  { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }
                ]}
                placeholder="e.g., Mon-Fri: 9AM-6PM, Sat: 10AM-4PM"
                placeholderTextColor={theme.subtext}
                value={businessHours}
                onChangeText={setBusinessHours}
                multiline
                numberOfLines={2}
              />
            </View>

            <Pressable
              style={[styles.saveBtn, { backgroundColor: theme.primary }]}
              onPress={handleSaveStoreInfo}
            >
              <Ionicons name="checkmark-circle" size={20} color="#FFF" />
              <ThemedText style={styles.saveBtnText}>SAVE STORE INFORMATION</ThemedText>
            </Pressable>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </KeyboardAwareScrollView>
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20 },
  header: { 
    marginBottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerSub: { fontSize: 10, letterSpacing: 2 },
  headerTitle: { fontSize: 25, letterSpacing: -1 },
  section: { marginBottom: 50 },
  sectionTitle: {
    fontSize: 12,
    letterSpacing: 1.5,
  },
  formCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 5,
  },
  cardDesc: {
    fontSize: 13,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  labelText: {
    fontSize: 14,
    },
  helperText: {
    fontSize: 12,
    marginTop: 6,
    fontStyle: 'italic',
  },
  textInput: {
    width: "100%",
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    },
  multilineInput: {
    height: 80,
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: "top",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 10,
    height: 50,
    borderRadius: 15,
  },
  saveBtnText: {
    color: "#FFF",
    fontSize: 14,
    letterSpacing: 0.5,
  },
});

