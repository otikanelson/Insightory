import { API_BASE } from '@/config/api';
import { API_URL } from '@/config/api';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    View
} from "react-native";
import { useTheme } from '../../../../context/ThemeContext';
import { showErrorToast, showSuccessToast } from '../../../../utils/errorHandler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenHeader } from "../../../../components/ScreenHeader";
import { Group, PrimaryButton, SettingsScroll, ToggleRow } from "../../../../components/settings/SettingsKit";
import { ThemedText } from "../../../../components/ThemedText";

interface StaffMember {
  _id: string;
  name: string;
  role: string;
  lastLogin: string | null;
  isActive: boolean;
  createdAt: string;
  permissions?: {
    viewProducts?: boolean;      // Default: true, compulsory
    scanProducts?: boolean;      // Default: true
    registerProducts?: boolean;  // Default: true
    addProducts?: boolean;       // Default: true
    processSales?: boolean;      // Default: true
  };
}

export default function StaffPermissionsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  
  const [staff, setStaff] = useState<StaffMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [permissions, setPermissions] = useState({
    viewProducts: true,      // Always true, compulsory
    scanProducts: true,
    registerProducts: true,
    addProducts: true,
    processSales: true,
  });

  useEffect(() => {
    fetchStaffDetails();
  }, [id]);

  const fetchStaffDetails = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/auth/staff/${id}`);
      if (response.data.success) {
        const staffData = response.data.data;
        setStaff(staffData);
        setPermissions(staffData.permissions || {
          viewProducts: true,
          scanProducts: true,
          registerProducts: true,
          addProducts: true,
          processSales: true,
        });
      }
    } catch (error: any) {
      console.error('Error fetching staff details:', error);
      showErrorToast(error, "Failed to load staff details");
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const togglePermission = (key: keyof typeof permissions) => {
    // Prevent disabling viewProducts as it's compulsory
    if (key === 'viewProducts') return;
    
    // If disabling addProducts, also disable registerProducts
    if (key === 'addProducts' && permissions.addProducts) {
      setPermissions(prev => ({ 
        ...prev, 
        [key]: false,
        registerProducts: false 
      }));
      return;
    }
    
    // If enabling registerProducts, also enable addProducts
    if (key === 'registerProducts' && !permissions.registerProducts && !permissions.addProducts) {
      setPermissions(prev => ({ 
        ...prev, 
        [key]: true,
        addProducts: true 
      }));
      return;
    }
    
    setPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const savePermissions = async () => {
    if (!staff) return;

    setSaving(true);
    try {
      const response = await axios.patch(
        `${API_BASE}/auth/staff/${staff._id}/permissions`,
        { permissions }
      );

      if (response.data.success) {
        showSuccessToast("Permissions Updated", `${staff.name}'s permissions have been updated`);
        router.back();
      } else {
        throw new Error(response.data.error || 'Failed to update permissions');
      }
    } catch (error: any) {
      console.error('Error updating permissions:', error);
      showErrorToast(error, "Update Failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !staff) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <ScreenHeader title="Permissions" back />
        <View style={styles.center}>
          {loading ? (
            <ActivityIndicator size="large" color={theme.primary} />
          ) : (
            <>
              <ThemedText style={[styles.missing, { color: theme.text }]}>This staff member wasn't found.</ThemedText>
              <PrimaryButton title="Go back" onPress={() => router.back()} />
            </>
          )}
        </View>
      </View>
    );
  }

  const items: {
    key: keyof typeof permissions;
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    required?: boolean;
  }[] = [
    { key: "viewProducts", title: "See products", subtitle: "Products and stock levels. Everyone has this.", icon: "eye-outline", required: true },
    { key: "processSales", title: "Sell", subtitle: "Ring up sales. Off hides selling from their home screen.", icon: "cart-outline" },
    { key: "scanProducts", title: "Use the scanner", subtitle: "Off locks the Scan tab.", icon: "scan-outline" },
    { key: "addProducts", title: "Add stock", subtitle: "Add batches to products. Off also turns off registering.", icon: "cube-outline" },
    { key: "registerProducts", title: "Register new products", subtitle: "Create products from a scan.", icon: "add-circle-outline" },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader title={staff.name || "Staff member"} subtitle={staff.isActive ? "Active" : "Inactive"} back />
      <SettingsScroll>
        <Group title="What they can do" footer="Changes apply the next time they open the app.">
          {items.map((item) => (
            <ToggleRow
              key={item.key}
              icon={item.icon}
              title={item.title}
              subtitle={item.subtitle}
              value={permissions[item.key]}
              onValueChange={() => togglePermission(item.key)}
              disabled={item.required}
            />
          ))}
        </Group>
        <PrimaryButton title="Save" onPress={savePermissions} loading={saving} />
      </SettingsScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "stretch", justifyContent: "center", padding: 20, gap: 16 },
  missing: { fontSize: 16, textAlign: "center" },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 40,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerBackButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  staffInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 30,
  },
  staffAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  staffInfo: {
    flex: 1,
  },
  staffName: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  staffMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  permissionsSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  permissionCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  permissionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
  },
  permissionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  permissionContent: {
    flex: 1,
    marginRight: 12,
  },
  permissionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  permissionLabel: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  compulsoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 8,
  },
  compulsoryText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  permissionDescription: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 4,
  },
  permissionNote: {
    fontSize: 12,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  saveSection: {
    marginTop: 20,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
});