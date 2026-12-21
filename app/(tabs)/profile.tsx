import { ConfirmationModal } from '@/components/ConfirmationModal';
import { ModalToast, useModalToast } from '@/components/ModalToast';
import { API_URL } from '@/config/api';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View
} from "react-native";
import { ThemedText } from '../../components/ThemedText';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { ScreenHeader } from "../../components/ScreenHeader";
import { Group, Row, SettingsScroll } from "../../components/settings/SettingsKit";

export default function ProfileScreen() {
  const { theme, isDark } = useTheme();
  const router = useRouter();
  const { user, role, logout } = useAuth();

  const modalToast = useModalToast();
  const [showPinModal, setShowPinModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [deletePin, setDeletePin] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const handleDeleteAccount = async () => {
    setShowDeleteModal(true);
  };

  const confirmDeleteAccount = async () => {
    try {
      setIsDeleting(true);
      
      if (!deletePin || deletePin.length !== 4) {
        modalToast.show({ type: 'error', title: 'Invalid PIN', message: 'Please enter your 4-digit PIN' });
        setIsDeleting(false);
        return;
      }

      const storedPin = await AsyncStorage.getItem('staff_login_pin');
      
      if (deletePin !== storedPin) {
        modalToast.show({ type: 'error', title: 'Incorrect PIN', message: 'The PIN you entered is wrong' });
        setIsDeleting(false);
        return;
      }

      const token = await AsyncStorage.getItem('auth_session_token');
      
      const response = await fetch(`${API_URL}/auth/staff/account`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ pin: deletePin }),
      });

      const data = await response.json();

      if (data.success) {
        modalToast.show({ type: 'success', title: 'Account Deleted', message: 'Your account has been permanently deleted' });
        // Preserve onboarding completion status before clearing
        const onboardingComplete = await AsyncStorage.getItem('onboarding_complete');
        await AsyncStorage.clear();
        if (onboardingComplete) {
          await AsyncStorage.setItem('onboarding_complete', onboardingComplete);
        }
        setTimeout(() => router.replace('/auth/setup' as any), 1500);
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

      const cachedKey = role === 'admin' ? 'admin_login_pin' : 'staff_login_pin';
      const storedPin = await AsyncStorage.getItem(cachedKey);

      if (oldPin !== storedPin) {
        modalToast.show({ type: 'error', title: 'Incorrect PIN', message: 'Current PIN is incorrect' });
        return;
      }

      const token = await AsyncStorage.getItem('auth_session_token');

      if (role === 'admin') {
        // Admin: use dedicated PIN update endpoint
        await axios.put(`${API_URL}/auth/admin/pin`, {
          oldPin,
          newPin,
          pinType: 'login',
        }, { headers: { Authorization: `Bearer ${token}` } });
      } else {
        // Staff: use updateStaff endpoint with their own ID
        const userId = await AsyncStorage.getItem('auth_user_id');
        await axios.put(`${API_URL}/auth/staff/${userId}`, {
          pin: newPin,
        }, { headers: { Authorization: `Bearer ${token}` } });
      }

      // Update local cache
      await AsyncStorage.setItem(cachedKey, newPin);

      modalToast.show({ type: 'success', title: 'PIN Updated', message: 'Your PIN has been changed successfully' });
      setShowPinModal(false);
      setOldPin(''); setNewPin(''); setConfirmPin('');
    } catch (error: any) {
      const msg = error?.response?.data?.error || 'Could not update PIN. Try again.';
      modalToast.show({ type: 'error', title: 'Update Failed', message: msg });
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

  const getRoleDisplay = () => {
    switch (role) {
      case 'admin':
        return 'Administrator';
      case 'staff':
        return 'Staff Member';
      default:
        return 'User';
    }
  };

  const getRoleColor = () => {
    switch (role) {
      case 'admin':
        return '#FF3B30';
      case 'staff':
        return '#007AFF';
      default:
        return theme.primary;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
      

      <ScreenHeader title="Profile" back />

      <SettingsScroll>
        <View style={styles.identity}>
          <View style={[styles.avatar, { backgroundColor: theme.primary + "1A" }]}>
            <ThemedText style={[styles.avatarText, { color: theme.primary }]}>
              {(user?.name || "?").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()}
            </ThemedText>
          </View>
          <View style={{ flex: 1 }}>
            <ThemedText style={[styles.name, { color: theme.text }]} numberOfLines={1}>{user?.name || "You"}</ThemedText>
            <ThemedText style={[styles.identitySub, { color: theme.subtext }]} numberOfLines={1}>
              {role === "admin" ? "Owner" : "Staff"}{user?.storeName ? ` at ${user.storeName}` : ""}
            </ThemedText>
          </View>
        </View>

        <Group title="Account">
          <Row icon="key-outline" title="Change PIN" subtitle="Your 4-digit sign-in code" onPress={() => setShowPinModal(true)} />
          {role === "admin" ? (
            <Row icon="settings-outline" title="Owner settings" onPress={() => router.push("/admin/settings")} />
          ) : null}
        </Group>

        <Group
          title="What you can do"
          footer={role === "admin" ? "As the owner you can do everything." : "Your manager decides these. Ask them if you need more."}
        >
          {(role === "admin"
            ? [
                { label: "See products", ok: true },
                { label: "Sell", ok: true },
                { label: "Use the scanner", ok: true },
                { label: "Add stock", ok: true },
                { label: "Register new products", ok: true },
                { label: "Manage staff and settings", ok: true },
              ]
            : [
                { label: "See products", ok: user?.permissions?.viewProducts ?? true },
                { label: "Sell", ok: user?.permissions?.processSales ?? true },
                { label: "Use the scanner", ok: user?.permissions?.scanProducts ?? true },
                { label: "Add stock", ok: user?.permissions?.addProducts ?? true },
                { label: "Register new products", ok: user?.permissions?.registerProducts ?? true },
              ]
          ).map((p) => (
            <Row
              key={p.label}
              icon={p.ok ? "checkmark-circle" : "close-circle"}
              tone={p.ok ? "success" : "neutral"}
              title={p.label}
              value={p.ok ? undefined : "Not allowed"}
            />
          ))}
        </Group>

        <Group>
          <Row icon="log-out-outline" title="Sign out" destructive onPress={handleLogout} />
          {role === "staff" ? (
            <Row icon="trash-outline" title="Delete my account" subtitle="Removes you from this shop" destructive onPress={handleDeleteAccount} />
          ) : null}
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

            <ThemedText style={[styles.modalTitle, { color: theme.text }]}>Update PIN</ThemedText>
            <ThemedText style={[styles.modalDesc, { color: theme.subtext }]}>
              Enter your current PIN and choose a new 4-digit code
            </ThemedText>

            <TextInput
              style={[
                styles.pinInput,
                { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
              ]}
              placeholder="Current PIN"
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
              placeholder="New PIN"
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
      <ConfirmationModal
        visible={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={confirmLogout}
        title="Logout from Store"
        message="Are you sure you want to logout? You'll need to enter your PIN again to access your account."
        confirmText="Logout"
        type="warning"
      />

      {/* Delete Account Confirmation Modal */}
      {role === 'staff' && (
        <ConfirmationModal
          visible={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setDeletePin('');
          }}
          onConfirm={confirmDeleteAccount}
          title="Delete Account"
          message="This will permanently delete your staff account and all associated data. This action cannot be undone."
          confirmText="Delete Forever"
          type="danger"
          requirePinConfirmation={true}
          onPinChange={setDeletePin}
          pinValue={deletePin}
          pinPlaceholder="Staff PIN"
          isLoading={isDeleting}
        />
      )}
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
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 60,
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
    },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 12,
    letterSpacing: 1.5,
    marginBottom: 15,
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
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 20,
    borderWidth: 2,
    marginTop: 10,
  },
  logoutText: {
    color: '#FF4444',
    fontSize: 14,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 20,
    borderWidth: 2,
    marginTop: 12,
  },
  deleteText: {
    fontSize: 14,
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
    fontSize: 18,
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
});

