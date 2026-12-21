import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import Toast from "react-native-toast-message";
import { HelpTooltip } from "../../components/HelpTooltip";
import { ScreenHeader } from "../../components/ScreenHeader";
import { Group, Row, SettingsScroll, ToggleRow } from "../../components/settings/SettingsKit";
import { ThemedText } from "../../components/ThemedText";
import { useAdminTour } from "../../context/AdminTourContext";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useAIStatus } from "../../hooks/useAIStatus";

export default function AdminSettingsScreen() {
  const { theme, isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { resetTour, startTour } = useAdminTour();
  const ai = useAIStatus();

  const restartTour = () => {
    try {
      resetTour();
      router.push("/admin/sales");
      setTimeout(() => startTour(), 500);
      Toast.show({ type: "success", text1: "Tour restarted", text2: "It starts on your home screen" });
    } catch {
      Toast.show({ type: "error", text1: "Couldn't restart the tour", text2: "Try again" });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader
        title="Settings"
        subtitle={user?.storeName}
        back={() => (router.canGoBack() ? router.back() : router.replace("/admin/sales"))}
        titleAccessory={
          <HelpTooltip
            title="Settings"
            content={[
              "Everything about your shop is set up from here.",
              "Team: invite staff with your shop code and decide what each person can do.",
              "Security: your sign-in PIN and the security PIN that protects deleting and editing.",
              "Alerts and categories: when products count as expiring, per category if you like.",
              "Store and Data: your shop's details, exports and clean-up.",
            ]}
            icon="help-circle-outline"
            iconSize={18}
            iconColor={theme.subtext}
          />
        }
      />
      <SettingsScroll>
        <Group title="Your shop">
          <Row
            icon="people-outline"
            title="Team"
            subtitle="Invite staff and approve requests"
            onPress={() => router.push("/admin/settings/team-access")}
          />
          <Row
            icon="storefront-outline"
            title="Store details"
            subtitle="Name, address and opening hours"
            onPress={() => router.push("/admin/settings/store")}
          />
          <Row
            icon="notifications-outline"
            title="Alerts and categories"
            subtitle="When products count as expiring"
            onPress={() => router.push("/admin/settings/alerts")}
          />
        </Group>

        <Group title="Account">
          <Row icon="person-outline" title="Profile" subtitle={user?.name} onPress={() => router.push("/admin/settings/profile")} />
          <Row icon="shield-checkmark-outline" title="Security" subtitle="PINs and sign-out" onPress={() => router.push("/admin/settings/security")} />
          <Row icon="cloud-download-outline" title="Data" subtitle="Exports and clean-up" onPress={() => router.push("/admin/settings/data")} />
        </Group>

        <Group title="Appearance">
          <ToggleRow icon="moon-outline" title="Dark mode" value={isDark} onValueChange={toggleTheme} />
        </Group>

        <Group title="Help">
          <Row icon="sparkles-outline" title="Predictions" subtitle={ai.detail} onPress={() => router.push("/ai-info")} />
          <Row icon="map-outline" title="Restart the app tour" onPress={restartTour} />
        </Group>

        <ThemedText style={[styles.version, { color: theme.subtext }]}>Rotara {Constants.expoConfig?.version ?? ""}</ThemedText>
      </SettingsScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  version: { textAlign: "center", fontSize: 13, marginTop: 4 },
});
