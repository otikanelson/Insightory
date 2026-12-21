import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import Toast from "react-native-toast-message";
import { ScreenHeader } from "../../components/ScreenHeader";
import { Group, Row, SettingsScroll, ToggleRow } from "../../components/settings/SettingsKit";
import { ThemedText } from "../../components/ThemedText";
import { useTheme } from "../../context/ThemeContext";
import { useTour } from "../../context/TourContext";
import { useAIStatus } from "../../hooks/useAIStatus";

export default function SettingsScreen() {
  const { theme, isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const { resetTour, startTour } = useTour();
  const ai = useAIStatus();

  const restartTour = () => {
    try {
      resetTour();
      router.push("/");
      setTimeout(() => startTour(), 500);
      Toast.show({ type: "success", text1: "Tour restarted", text2: "It starts on the home screen" });
    } catch {
      Toast.show({ type: "error", text1: "Couldn't restart the tour", text2: "Try again" });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader title="Settings" back />
      <SettingsScroll>
        <Group title="Appearance">
          <ToggleRow icon="moon-outline" title="Dark mode" value={isDark} onValueChange={toggleTheme} />
        </Group>

        <Group title="Account">
          <Row icon="person-outline" title="Profile" subtitle="Your details and PIN" onPress={() => router.push("/profile")} />
        </Group>

        <Group title="Help">
          <Row
            icon="sparkles-outline"
            title="Predictions"
            subtitle={ai.detail}
            onPress={() => router.push("/ai-info")}
          />
          <Row icon="map-outline" title="Restart the app tour" onPress={restartTour} />
        </Group>

        <ThemedText style={[styles.version, { color: theme.subtext }]}>
          Rotara {Constants.expoConfig?.version ?? ""}
        </ThemedText>
      </SettingsScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  version: { textAlign: "center", fontSize: 13, marginTop: 4 },
});
