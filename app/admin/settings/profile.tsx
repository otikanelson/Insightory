import { API_BASE } from '@/config/api';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { ModalToast, useModalToast } from '@/components/ModalToast';
import { PinResetModal } from '@/components/PinResetModal';
import { API_URL } from '@/config/api';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from '../../../components/ThemedText';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { showErrorToast, showSuccessToast } from '../../../utils/errorHandler';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { ScreenHeader } from "../../../components/ScreenHeader";
import { Group, Row, SettingsScroll } from "../../../components/settings/SettingsKit";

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

export default function AdminProfileScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user, role, logout } = useAuth();
  const insets = useSafeAreaInsets();

  const modalToast = useModalToast();
  const [showPinModal, setShowPinModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showPinResetModal, setShowPinResetModal] = useState(false);
  const [deleteSecurityPin, setDeleteSecurityPin] = useState('');
  const [storeNameConfirmation, setStoreNameConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  
  // Staff deletion state
  const [showDeleteStaffModal, setShowDeleteStaffModal] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<StaffMember | null>(null);
  const [deletingStaff, setDeletingStaff] = useState(false);
  
  // Staff monitoring state
  const [showStaffMonitoringModal, setShowStaffMonitoringModal] = useState(false);
  const [staffToMonitor, setStaffToMonitor] = useState<StaffMember | null>(null);

  useEffect(() => {
    if (role === 'admin') {
      fetchStaffMembers();
    }
  }, [role]);

  // Refresh staff list when screen comes into focus (e.g., after adding a new staff member)
  useFocusEffect(
    useCallback(() => {
      if (role === 'admin') {
        fetchStaffMembers();
      }
    }, [role])
  );

  const fetchStaffMembers = async () => {
    setLoadingStaff(true);
    try {
      const response = await axios.get(`${API_BASE}/auth/staff`);
      if (response.data.success) {
        setStaffMembers(response.data.data);
      }
    } catch (error: any) {
      console.error('Error fetching staff:', error);
      // Silently fail - staff list is optional
    } finally {
      setLoadingStaff(false);
    }
  };

  const handleDeleteStaff = (staff: StaffMember) => {
    setStaffToDelete(staff);
    setShowDeleteStaffModal(true);
  };

  const handleMonitorStaff = (staff: StaffMember) => {
    setStaffToMonitor(staff);
    setShowStaffMonitoringModal(true);
  };

  const confirmDeleteStaff = async () => {
    if (!staffToDelete) return;

    setDeletingStaff(true);
    try {
      const response = await axios.delete(
        `${API_BASE}/auth/staff/${staffToDelete._id}`
      );

      if (response.data.success) {
        showSuccessToast("Staff Deleted", `${staffToDelete.name} has been removed`);

        // Refresh staff list
        await fetchStaffMembers();
        
        setShowDeleteStaffModal(false);
        setStaffToDelete(null);
      } else {
        throw new Error(response.data.error || 'Failed to delete staff');
      }
    } catch (error: any) {
      console.error('Error deleting staff:', error);
      showErrorToast(error, "Delete Failed");
    } finally {
      setDeletingStaff(false);
    }
  };

  const handleUpdatePin = async () => {
    try {
      if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
        modalToast.show({ type: 'error', title: 'Invalid PIN', message: 'PIN must be exactly 4 digits' });
        return;
      }
      if (newPin !== confirmPin) {
        modalToast.show({ type: 'error', title: 'PIN Mismatch', message: 'New PIN and confirmation do not match' });
        return;
      }
      const storedPin = await AsyncStorage.getItem('admin_login_pin');
      if (!storedPin) {
        modalToast.show({ type: 'error', title: 'Session Expired', message: 'Log out and log back in, then try again' });
        return;
      }
      if (oldPin !== storedPin) {
        modalToast.show({ type: 'error', title: 'Incorrect PIN', message: 'Current PIN is incorrect' });
        return;
      }
      await AsyncStorage.setItem('admin_login_pin', newPin);
      await AsyncStorage.removeItem('admin_pin');
      modalToast.show({ type: 'success', title: 'Login PIN Updated', message: 'Your Login PIN has been changed' });
      setTimeout(() => {
        setShowPinModal(false);
        setOldPin(''); setNewPin(''); setConfirmPin('');
      }, 1200);
    } catch (error) {
      modalToast.show({ type: 'error', title: 'Update Failed', message: 'Could not update PIN' });
    }
  };

  const handleLogout = async () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    await logout();
    setShowLogoutModal(false);
    router.replace('/auth/login' as any);
  };

  const handleDeleteAccount = async () => {
    setShowDeleteModal(true);
  };

  const confirmDeleteAccount = async () => {
    try {
      setIsDeleting(true);
      if (!deleteSecurityPin || deleteSecurityPin.length !== 4) {
        modalToast.show({ type: 'error', title: 'Invalid PIN', message: 'Please enter your 4-digit Security PIN' });
        setIsDeleting(false); return;
      }
      const storedSecurityPin = await AsyncStorage.getItem('admin_security_pin');
      if (!storedSecurityPin) {
        modalToast.show({ type: 'error', title: 'No Security PIN', message: 'Please set up your Security PIN first' });
        setIsDeleting(false); return;
      }
      if (deleteSecurityPin !== storedSecurityPin) {
        modalToast.show({ type: 'error', title: 'Incorrect PIN', message: 'Incorrect Security PIN' });
        setIsDeleting(false); return;
      }
      const token = await AsyncStorage.getItem('auth_session_token');
      const response = await fetch(`${API_URL}/auth/admin/account`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ pin: deleteSecurityPin }),
      });
      const data = await response.json();
      if (data.success) {
        modalToast.show({ type: 'success', title: 'Account Deleted', message: 'Your account and store have been permanently deleted' });
        // Preserve onboarding completion status before clearing
        const onboardingComplete = await AsyncStorage.getItem('onboarding_complete');
        await AsyncStorage.clear();
        if (onboardingComplete) {
          await AsyncStorage.setItem('onboarding_complete', onboardingComplete);
        }
        setTimeout(() => router.replace('/auth/setup' as any), 2000);
      } else {
        modalToast.show({ type: 'error', title: 'Delete Failed', message: data.error || 'Could not delete account' });
      }
    } catch (error) {
      console.error('Delete account error:', error);
      modalToast.show({ type: 'error', title: 'Error', message: 'Could not delete account' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <View style={{ flex: 1, backgroundColor: theme.background }}>
        

        <ScreenHeader title="Profile" back={() => router.push("/admin/settings")} />

        <SettingsScroll>
          {/* Who you are */}
          <View style={styles.identity}>
            <View style={[styles.avatar, { backgroundColor: theme.primary + "1A" }]}>
              <ThemedText style={[styles.avatarText, { color: theme.primary }]}>
                {(user?.name || "?").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()}
              </ThemedText>
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText style={[styles.name, { color: theme.text }]} numberOfLines={1}>{user?.name || "Owner"}</ThemedText>
              <ThemedText style={[styles.identitySub, { color: theme.subtext }]} numberOfLines={1}>
                Owner{user?.storeName ? ` of ${user.storeName}` : ""}
              </ThemedText>
            </View>
          </View>

          <Group title="Account" footer="As the owner you can do everything in the app.">
            <Row icon="key-outline" title="Change sign-in PIN" onPress={() => setShowPinModal(true)} />
            <Row icon="shield-checkmark-outline" title="Security" subtitle="Security PIN and sign-out" onPress={() => router.push("/admin/settings/security")} />
          </Group>

          {role === "admin" && (
            <Group
              title="Staff"
              right={
                <Pressable onPress={() => router.push("/admin/settings/team-access")} hitSlop={8} accessibilityRole="button">
                  <ThemedText style={[styles.link, { color: theme.primary }]}>Invite</ThemedText>
                </Pressable>
              }
            >
              {loadingStaff ? (
                <Row icon="people-outline" title="Loading staff" loading />
              ) : staffMembers.length === 0 ? (
                <Row icon="people-outline" title="No staff yet" subtitle="Invite people with your shop code" onPress={() => router.push("/admin/settings/team-access")} />
              ) : (
                staffMembers.map((staff) => (
                  <Row
                    key={staff._id}
                    icon="person-outline"
                    tone={staff.isActive ? "primary" : "neutral"}
                    title={staff.name}
                    subtitle={[
                      staff.isActive ? "Active" : "Inactive",
                      staff.lastLogin
                        ? `last in ${new Date(staff.lastLogin).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}`
                        : null,
                    ].filter(Boolean).join(", ")}
                    onPress={() => router.push(`/admin/staff/${staff._id}/permissions` as any)}
                    right={
                      <View style={styles.staffIcons}>
                        <Pressable onPress={() => handleMonitorStaff(staff)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${staff.name}'s activity`} style={[styles.miniBtn, { borderColor: theme.border }]}>
                          <Ionicons name="analytics-outline" size={17} color={theme.text} />
                        </Pressable>
                        <Pressable onPress={() => handleDeleteStaff(staff)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${staff.name}`} style={[styles.miniBtn, { borderColor: theme.border }]}>
                          <Ionicons name="trash-outline" size={17} color={theme.danger} />
                        </Pressable>
                      </View>
                    }
                  />
                ))
              )}
            </Group>
          )}

          <Group>
            <Row icon="log-out-outline" title="Sign out" destructive onPress={handleLogout} />
            <Row icon="trash-outline" title="Delete shop and account" subtitle="Removes every product, sale and staff member" destructive onPress={handleDeleteAccount} />
          </Group>
        </SettingsScroll>

      {/* PIN Update Modal */}
      <Modal visible={showPinModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={[styles.modalIconBox, { backgroundColor: theme.primary + '15' }]}>
              <Ionicons name="key" size={32} color={theme.primary} />
            </View>

            <ThemedText style={[styles.modalTitle, { color: theme.text }]}>Update Login PIN</ThemedText>
            <ThemedText style={[styles.modalDesc, { color: theme.subtext }]}>
              Enter your current Login PIN and choose a new 4-digit code
            </ThemedText>

            <TextInput
              style={[
                styles.pinInput,
                { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
              ]}
              placeholder="Current Login PIN"
              placeholderTextColor={theme.subtext}
              secureTextEntry
              keyboardType="numeric"
              maxLength={4}
              value={oldPin}
              onChangeText={setOldPin}
            />

            <TextInput
              style={[
                styles.pinInput,
                { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
              ]}
              placeholder="New Login PIN"
              placeholderTextColor={theme.subtext}
              secureTextEntry
              keyboardType="numeric"
              maxLength={4}
              value={newPin}
              onChangeText={setNewPin}
            />

            <TextInput
              style={[
                styles.pinInput,
                { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
              ]}
              placeholder="Confirm New PIN"
              placeholderTextColor={theme.subtext}
              secureTextEntry
              keyboardType="numeric"
              maxLength={4}
              value={confirmPin}
              onChangeText={setConfirmPin}
            />

            <View style={styles.modalActions}>
              <Pressable
                style={[
                  styles.modalBtn,
                  { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border },
                ]}
                onPress={() => {
                  setShowPinModal(false);
                  setOldPin('');
                  setNewPin('');
                  setConfirmPin('');
                }}
              >
                <ThemedText style={{ color: theme.text, }}>Cancel</ThemedText>
              </Pressable>
              <Pressable style={[styles.modalBtn, { backgroundColor: theme.primary }]} onPress={handleUpdatePin}>
                <ThemedText style={{ color: '#FFF', }}>Update PIN</ThemedText>
              </Pressable>
            </View>
          </View>
          <ModalToast toast={modalToast} />
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Delete Staff Confirmation Modal */}
      <Modal visible={showDeleteStaffModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={[styles.modalIconBox, { backgroundColor: '#FF3B30' + '15' }]}>
              <Ionicons name="warning" size={32} color="#FF3B30" />
            </View>

            <ThemedText style={[styles.modalTitle, { color: theme.text }]}>
              Delete Staff Member?
            </ThemedText>
            <ThemedText style={[styles.modalDesc, { color: theme.subtext }]}>
              Are you sure you want to remove {staffToDelete?.name}? This action cannot be undone.
            </ThemedText>

            <View style={styles.modalActions}>
              <Pressable
                style={[
                  styles.modalBtn,
                  { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border },
                ]}
                onPress={() => {
                  setShowDeleteStaffModal(false);
                  setStaffToDelete(null);
                }}
                disabled={deletingStaff}
              >
                <ThemedText style={{ color: theme.text, }}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalBtn, { backgroundColor: '#FF3B30' }]}
                onPress={confirmDeleteStaff}
                disabled={deletingStaff}
              >
                {deletingStaff ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <ThemedText style={{ color: '#FFF', }}>Delete</ThemedText>
                )}
              </Pressable>
            </View>
          </View>
          <ModalToast toast={modalToast} />
        </View>
      </Modal>

      {/* Logout Confirmation Modal */}
      <ConfirmationModal
        visible={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={confirmLogout}
        title="Logout from Admin"
        message="Are you sure you want to logout? You'll need to enter your PIN again to access the admin panel."
        confirmText="Logout"
        type="warning"
      />

      {/* Delete Account Confirmation Modal */}
      <ConfirmationModal
        visible={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteSecurityPin('');
          setStoreNameConfirmation('');
        }}
        onConfirm={confirmDeleteAccount}
        title="Delete Account & Store"
        message="This will permanently delete your admin account, store, all staff members, and all inventory data. This action cannot be undone."
        confirmText="Delete Everything"
        type="danger"
        requireStoreNameConfirmation={true}
        storeName={user?.storeName || 'Store'}
        onStoreNameChange={setStoreNameConfirmation}
        storeNameValue={storeNameConfirmation}
        requirePinConfirmation={true}
        onPinChange={setDeleteSecurityPin}
        pinValue={deleteSecurityPin}
        pinPlaceholder="Security PIN"
        isLoading={isDeleting}
      />

      {/* PIN Reset Modal */}
      <PinResetModal
        visible={showPinResetModal}
        onClose={() => setShowPinResetModal(false)}
        onSuccess={() => {
          setShowPinResetModal(false);
        }}
      />

      {/* Staff Monitoring Modal - Inline Implementation */}
      <Modal visible={showStaffMonitoringModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHeader}>
              <ThemedText style={[styles.modalTitle, { color: theme.text }]}>
                Staff Monitoring
              </ThemedText>
              <Pressable onPress={() => {
                setShowStaffMonitoringModal(false);
                setStaffToMonitor(null);
              }} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.subtext} />
              </Pressable>
            </View>
            
            {staffToMonitor && (
              <View style={styles.staffInfo}>
                <ThemedText style={[styles.staffName, { color: theme.text }]}>
                  {staffToMonitor.name}
                </ThemedText>
                <ThemedText style={[styles.staffStatus, { color: staffToMonitor.isActive ? '#34C759' : '#FF3B30' }]}>
                  Status: {staffToMonitor.isActive ? 'Active' : 'Inactive'}
                </ThemedText>
                <ThemedText style={[styles.infoText, { color: theme.subtext }]}>
                  This feature allows you to monitor staff activity without accessing their account directly.
                </ThemedText>
              </View>
            )}
          </View>
          <ModalToast toast={modalToast} />
        </View>
      </Modal>
    </View>
    </View>
  );
}

interface PermissionItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  granted: boolean;
  theme: any;
}

const PermissionItem: React.FC<PermissionItemProps> = ({ icon, label, granted, theme }) => (
  <View style={styles.permissionItem}>
    <Ionicons name={icon} size={18} color={granted ? '#34C759' : '#FF3B30'} />
    <ThemedText style={[styles.permissionLabel, { color: granted ? theme.text : theme.subtext }]}>{label}</ThemedText>
  </View>
);

const styles = StyleSheet.create({
  identity: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 28, paddingHorizontal: 4 },
  avatar: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 22, fontWeight: "700" },
  name: { fontSize: 22, fontWeight: "700" },
  identitySub: { fontSize: 14, marginTop: 2 },
  link: { fontSize: 14, fontWeight: "600" },
  staffIcons: { flexDirection: "row", gap: 8 },
  miniBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    },
  profileCard: {
    padding: 30,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    marginBottom: 30,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  userName: {
    fontSize: 24,
    marginBottom: 10,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 10,
  },
  roleText: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  userId: {
    fontSize: 12,
    marginBottom: 10,
  },
  storeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  storeText: {
    fontSize: 12,
    },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 12,
    letterSpacing: 1.5,
  },
  addStaffBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addStaffBtnText: {
    color: '#FFF',
    fontSize: 13,
    },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  settingLabel: {
    fontSize: 16,
    marginBottom: 2,
  },
  settingDesc: {
    fontSize: 12,
    },
  permissionsCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  permissionLabel: {
    fontSize: 14,
    },
  staffCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  staffMainInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  staffAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  staffDetails: {
    flex: 1,
  },
  staffName: {
    fontSize: 18,
    marginBottom: 8,
  },
  staffMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  staffRoleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  staffRoleText: {
    fontSize: 11,
    textTransform: 'uppercase',
  },
  staffStatusBadge: {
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
  staffStatusText: {
    fontSize: 11,
    },
  staffLastLogin: {
    fontSize: 12,
    },
  staffActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  actionButtonText: {
    fontSize: 10,
    },
  permissionsBtn: {
    // Specific styles for permissions button if needed
  },
  monitorBtn: {
    // Specific styles for monitor button if needed
  },
  staffDeleteBtn: {
    // Specific styles for staff delete button if needed
  },
  emptyState: {
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 6,
  },
  emptyStateDesc: {
    fontSize: 12,
    textAlign: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 20,
    borderWidth: 2,
    marginTop: 10,
    marginBottom: 20,
  },
  logoutText: {
    color: '#FF4444',
    fontSize: 14,
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 20,
    borderWidth: 2,
    marginTop: 12,
  },
  deleteAccountText: {
    fontSize: 14,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    width: '100%',
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    padding: 30,
    borderRadius: 30,
    alignItems: 'center',
  },
  modalIconBox: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    marginBottom: 10,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 20,
  },
  pinInput: {
    width: '100%',
    height: 55,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 20,
    marginBottom: 15,
    textAlign: 'center',
    fontSize: 15,
    },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
    height: 50,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContentLarge: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    padding: 30,
    borderRadius: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  permissionsScroll: {
    maxHeight: 400,
    marginBottom: 20,
  },
  permissionEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  permIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permTextBox: {
    flex: 1,
  },
  permLabel: {
    fontSize: 14,
    marginBottom: 2,
  },
  permDesc: {
    fontSize: 11,
    lineHeight: 14,
  },
  // Staff Monitoring Modal Styles
  closeButton: {
    padding: 8,
  },
  staffInfo: {
    paddingVertical: 10,
  },
  staffStatus: {
    fontSize: 14,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

