import { API_BASE } from "@/config/api";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { Href, useFocusEffect, useRouter } from "expo-router";
import { ReactNode, useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "../../components/ThemedText";
import { useTourScroll, useTourTarget } from "../../components/tour/tourTargets";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useAIPredictions } from "../../hooks/useAIPredictions";
import { useAlerts } from "../../hooks/useAlerts";
import { useAnalytics } from "../../hooks/useAnalytics";
import { useProducts } from "../../hooks/useProducts";

interface SaleRecord {
  _id: string;
  productName: string;
  quantitySold: number;
  totalAmount: number;
  saleDate: string;
  soldBy?: {
    userId: string | { _id: string; name: string };
    role: "admin" | "staff";
  };
}

type IconName = keyof typeof Ionicons.glyphMap;
type Theme = ReturnType<typeof useTheme>["theme"];

const naira = (n: number) => `₦${Math.round(n || 0).toLocaleString("en-NG")}`;

const startOfToday = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

/** "10:32 am" for today, "Yesterday", or "12 Dec". */
function whenSold(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const today = startOfToday();
  if (d >= today) return d.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
  if (d >= new Date(today.getTime() - 86400000)) return "Yesterday";
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function sellerName(sale: SaleRecord) {
  const u = sale.soldBy?.userId;
  if (u && typeof u === "object" && u.name) return u.name.split(" ")[0];
  return sale.soldBy?.role === "admin" ? "Manager" : null;
}

/**
 * The staff home. It leads with what staff do most (selling), lists only what needs attention,
 * then gets out of the way.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { user, role, isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const salesAccess = useFeatureAccess("processSales");
  const canSell = salesAccess.isAllowed || role === "admin";

  const { inventoryStats, loading: productsLoading, refresh: refreshProducts } = useProducts();
  const { summary, loading: alertsLoading, refresh: refreshAlerts } = useAlerts();
  const { dashboardData, loading: analyticsLoading, refresh: refreshAnalytics } = useAnalytics();
  const { quickInsights } = useAIPredictions({ enableWebSocket: true, autoFetch: true });

  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [salesLoaded, setSalesLoaded] = useState(false);
  const [showPredictions, setShowPredictions] = useState(false);

  const fetchSales = useCallback(async () => {
    if (!canSell) return;
    try {
      const res = await axios.get(`${API_BASE}/analytics/all-sales?limit=100&days=7`);
      if (res.data.success) setSales(res.data.data?.sales || res.data.data || []);
    } catch (error) {
      console.error("Error fetching sales:", error);
    } finally {
      setSalesLoaded(true);
    }
  }, [canSell]);

  // Refresh whenever the home comes back into view, e.g. straight after a sale.
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) return;
      refreshProducts();
      refreshAlerts();
      refreshAnalytics();
      fetchSales();
    }, [isAuthenticated, refreshProducts, refreshAlerts, refreshAnalytics, fetchSales]),
  );

  const onRefresh = useCallback(async () => {
    if (!isAuthenticated) return;
    await Promise.all([refreshProducts(), refreshAlerts(), refreshAnalytics(), fetchSales()]);
  }, [isAuthenticated, refreshProducts, refreshAlerts, refreshAnalytics, fetchSales]);

  // ---- figures ----
  const today = startOfToday();
  const todaysSales = sales.filter((s) => new Date(s.saleDate) >= today);
  const todayTotal = todaysSales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
  const weekTotal = sales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
  const recent = sales.slice(0, 5);

  const expiring = inventoryStats?.expiringSoonCount ?? 0;
  const outOfStock = inventoryStats?.outOfStockCount ?? 0;
  const lowStock = inventoryStats?.lowStockCount ?? 0;
  const alertCount = summary?.total ?? 0;
  const urgentAlerts = (summary?.expired ?? 0) + (summary?.critical ?? 0);

  const attention: { key: string; icon: IconName; text: string; tone: string; href: Href }[] = [];
  if (expiring > 0)
    attention.push({
      key: "expiring",
      icon: "hourglass-outline",
      text: `${expiring} ${expiring === 1 ? "product expires" : "products expire"} soon. Sell these first.`,
      tone: theme.warning,
      href: "/(tabs)/FEFO",
    });
  if (outOfStock > 0)
    attention.push({
      key: "out",
      icon: "close-circle-outline",
      text: `${outOfStock} out of stock`,
      tone: theme.danger,
      href: "/(tabs)/inventory",
    });
  if (lowStock > 0)
    attention.push({
      key: "low",
      icon: "trending-down-outline",
      text: `${lowStock} running low`,
      tone: theme.warning,
      href: "/(tabs)/inventory",
    });
  if (alertCount > 0)
    attention.push({
      key: "alerts",
      icon: "notifications-outline",
      text: urgentAlerts > 0 ? `${alertCount} alerts, ${urgentAlerts} urgent` : `${alertCount} alerts`,
      tone: urgentAlerts > 0 ? theme.danger : theme.primary,
      href: "/alerts",
    });


  const risk = dashboardData?.summary;
  const urgentPredictions = quickInsights?.urgentCount ?? 0;
  const firstName = user?.name?.split(" ")[0] ?? "there";
  const loading = productsLoading || alertsLoading || analyticsLoading;
  const totalSkus = inventoryStats?.totalSkus ?? 0;

  const startSale = () => router.push({ pathname: "/(tabs)/scan", params: { initialTab: "sales" } });
  const lookUp = () => router.push({ pathname: "/(tabs)/scan", params: { initialTab: "lookup" } });

  // What the app tour points at (components/tour).
  const heroTarget = useTourTarget("home.hero", "home");
  const tourScroll = useTourScroll("home");
  const iconsTarget = useTourTarget("home.icons", "home");

  if (!isAuthenticated) return <View style={{ flex: 1, backgroundColor: theme.background }} />;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        {...tourScroll}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={theme.primary} />}
      >
        {/* Who and where */}
        <View style={styles.top}>
          <View style={{ flex: 1 }}>
            <ThemedText style={[styles.hello, { color: theme.subtext }]}>{greeting()},</ThemedText>
            <ThemedText style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {firstName}
            </ThemedText>
            {user?.storeName ? (
              <ThemedText style={[styles.shop, { color: theme.subtext }]} numberOfLines={1}>
                {user.storeName}
              </ThemedText>
            ) : null}
          </View>
          <View {...iconsTarget} style={styles.topIcons}>
            <IconButton theme={theme} icon="notifications-outline" label="Alerts" dot={urgentAlerts > 0} onPress={() => router.push("/alerts")} />
            <IconButton theme={theme} icon="settings-outline" label="Settings" onPress={() => router.push("/settings")} />
            <IconButton theme={theme} icon="person-outline" label="Profile" onPress={() => router.push("/profile")} />
          </View>
        </View>

        {/* The main job */}
        <View {...heroTarget} style={[styles.hero, { backgroundColor: theme.primary }]}>
          {canSell ? (
            <>
              <ThemedText style={styles.heroLabel}>Sold today</ThemedText>
              <ThemedText style={styles.heroValue} adjustsFontSizeToFit numberOfLines={1}>
                {naira(todayTotal)}
              </ThemedText>
              <ThemedText style={styles.heroMeta}>
                {todaysSales.length > 0
                  ? `${todaysSales.length} ${todaysSales.length === 1 ? "sale" : "sales"} today, ${naira(weekTotal)} this week`
                  : salesLoaded
                    ? "No sales yet today"
                    : " "}
              </ThemedText>
            </>
          ) : (
            <>
              <ThemedText style={styles.heroLabel}>In stock</ThemedText>
              <ThemedText style={styles.heroValue} adjustsFontSizeToFit numberOfLines={1}>
                {(inventoryStats?.totalUnits ?? 0).toLocaleString("en-NG")} units
              </ThemedText>
              <ThemedText style={styles.heroMeta}>
                across {totalSkus} {totalSkus === 1 ? "product" : "products"}
              </ThemedText>
            </>
          )}
          <Pressable
            onPress={canSell ? startSale : lookUp}
            accessibilityRole="button"
            style={({ pressed }) => [styles.heroButton, { opacity: pressed ? 0.9 : 1 }]}
          >
            <Ionicons name={canSell ? "cart" : "barcode-outline"} size={22} color={theme.primary} />
            <ThemedText style={[styles.heroButtonText, { color: theme.primary }]}>
              {canSell ? "Start a sale" : "Scan a product"}
            </ThemedText>
          </Pressable>
        </View>

        {/* Only what needs doing */}
        <Section theme={theme} title="Needs attention" tourId="home.attention" tourScroller="home">
          {attention.length === 0 ? (
            <View style={styles.allClear}>
              <Ionicons name="checkmark-circle" size={20} color={theme.success} />
              <ThemedText style={[styles.rowText, { color: theme.text }]}>Nothing needs attention right now.</ThemedText>
            </View>
          ) : (
            attention.map((item, i) => (
              <Row
                key={item.key}
                theme={theme}
                icon={item.icon}
                tone={item.tone}
                text={item.text}
                last={i === attention.length - 1}
                onPress={() => router.push(item.href)}
              />
            ))
          )}
        </Section>

        {/* Recent sales */}
        {canSell && (
          <Section theme={theme} title="Recent sales">
            {recent.length === 0 ? (
              <ThemedText style={[styles.empty, { color: theme.subtext }]}>
                {salesLoaded ? "Sales you make show up here." : "Loading sales…"}
              </ThemedText>
            ) : (
              recent.map((sale, i) => (
                <View
                  key={sale._id || i}
                  style={[styles.sale, i < recent.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <ThemedText style={[styles.saleName, { color: theme.text }]} numberOfLines={1}>
                      {sale.productName}
                    </ThemedText>
                    <ThemedText style={[styles.small, { color: theme.subtext }]} numberOfLines={1}>
                      {[`${sale.quantitySold} ${sale.quantitySold === 1 ? "unit" : "units"}`, whenSold(sale.saleDate), sellerName(sale)]
                        .filter(Boolean)
                        .join(", ")}
                    </ThemedText>
                  </View>
                  <ThemedText style={[styles.saleAmount, { color: theme.text }]}>{naira(sale.totalAmount)}</ThemedText>
                </View>
              ))
            )}
          </Section>
        )}

        {/* Predictions, folded away until wanted */}
        <View style={[styles.card, styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Pressable
            onPress={() => setShowPredictions((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showPredictions }}
            style={styles.foldHead}
          >
            <Ionicons name="sparkles-outline" size={20} color={theme.primary} />
            <View style={{ flex: 1 }}>
              <ThemedText style={[styles.rowText, { color: theme.text }]}>Predictions</ThemedText>
              <ThemedText style={[styles.small, { color: theme.subtext }]}>
                {risk
                  ? `${risk.highRiskProducts || 0} high risk, ${risk.mediumRiskProducts || 0} medium`
                  : "Expiry risk and how fast things sell"}
              </ThemedText>
            </View>
            <Ionicons name={showPredictions ? "chevron-up" : "chevron-down"} size={18} color={theme.subtext} />
          </Pressable>
          {showPredictions && (
            <View style={[styles.foldBody, { borderTopColor: theme.border }]}>
              <View style={styles.metrics}>
                <Metric theme={theme} label="High risk" value={risk?.highRiskProducts ?? 0} tone={theme.danger} />
                <Metric theme={theme} label="Medium" value={risk?.mediumRiskProducts ?? 0} tone={theme.warning} />
                <Metric theme={theme} label="Low" value={risk?.lowRiskProducts ?? 0} tone={theme.success} />
              </View>
              <View style={styles.metrics}>
                <Metric theme={theme} label="Total sales" value={naira(risk?.totalSales ?? 0)} />
                <Metric theme={theme} label="Units sold" value={risk?.totalUnitsSold ?? 0} />
                <Metric theme={theme} label="Sold per day" value={(risk?.averageVelocity ?? 0).toFixed(1)} />
              </View>
              {urgentPredictions > 0 && (
                <ThemedText style={[styles.small, { color: theme.text }]}>
                  {urgentPredictions} {urgentPredictions === 1 ? "product needs" : "products need"} attention soon.
                </ThemedText>
              )}
              <Pressable onPress={() => router.push("/ai-info" as Href)} accessibilityRole="link" style={{ marginTop: 12 }}>
                <ThemedText style={[styles.link, { color: theme.primary }]}>How predictions work</ThemedText>
              </Pressable>
            </View>
          )}
        </View>

        {/* Owners who switched to the staff view */}
        {role === "admin" && (
          <Section theme={theme} title="Manager">
            {(
              [
                { key: "home", icon: "home-outline", text: "Manager home", href: "/admin/sales" },
                { key: "stats", icon: "analytics-outline", text: "Insights", href: "/admin/stats" },
                { key: "settings", icon: "shield-checkmark-outline", text: "Admin settings", href: "/admin/settings" },
              ] as const
            ).map((row, i, arr) => (
              <Row
                key={row.key}
                theme={theme}
                icon={row.icon}
                tone={theme.primary}
                text={row.text}
                last={i === arr.length - 1}
                onPress={() => router.push(row.href as Href)}
              />
            ))}
          </Section>
        )}
      </ScrollView>
    </View>
  );
}

// ---- small pieces ----

function Section({ theme, title, children, tourId, tourScroller }: { theme: Theme; title: string; children: ReactNode; tourId?: string; tourScroller?: string }) {
  const tour = useTourTarget(tourId, tourScroller);
  return (
    <View style={styles.section}>
      <ThemedText style={[styles.sectionTitle, { color: theme.text }]} accessibilityRole="header">
        {title}
      </ThemedText>
      <View {...tour} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
    </View>
  );
}

function Row(props: { theme: Theme; icon: IconName; tone: string; text: string; last: boolean; onPress: () => void }) {
  const { theme, icon, tone, text, last, onPress } = props;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: 1, borderBottomColor: theme.border },
        pressed && { backgroundColor: theme.background },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: tone + "1A" }]}>
        <Ionicons name={icon} size={18} color={tone} />
      </View>
      <ThemedText style={[styles.rowText, { color: theme.text, flex: 1 }]}>{text}</ThemedText>
      <Ionicons name="chevron-forward" size={18} color={theme.subtext} />
    </Pressable>
  );
}

function Metric({ theme, label, value, tone }: { theme: Theme; label: string; value: string | number; tone?: string }) {
  return (
    <View style={styles.metric}>
      <ThemedText style={[styles.metricValue, { color: tone ?? theme.text }]}>{value}</ThemedText>
      <ThemedText style={[styles.metricLabel, { color: theme.subtext }]}>{label}</ThemedText>
    </View>
  );
}

function IconButton(props: { theme: Theme; icon: IconName; label: string; dot?: boolean; onPress: () => void }) {
  const { theme, icon, label, dot, onPress } = props;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.iconButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <Ionicons name={icon} size={20} color={theme.text} />
      {dot && <View style={[styles.dot, { backgroundColor: theme.danger, borderColor: theme.surface }]} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  top: { flexDirection: "row", alignItems: "flex-start", marginBottom: 20 },
  hello: { fontSize: 15 },
  name: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  shop: { fontSize: 14, marginTop: 2 },
  topIcons: { flexDirection: "row", gap: 8, marginTop: 4 },
  iconButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", top: 8, right: 9, width: 9, height: 9, borderRadius: 5, borderWidth: 2 },

  hero: { borderRadius: 22, padding: 20, marginBottom: 28 },
  heroLabel: { color: "rgba(255,255,255,0.8)", fontSize: 15 },
  heroValue: { color: "#FFF", fontSize: 40, lineHeight: 48, fontWeight: "700", marginTop: 2 },
  heroMeta: { color: "rgba(255,255,255,0.8)", fontSize: 14, marginTop: 2 },
  heroButton: {
    marginTop: 18,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#FFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  heroButtonText: { fontSize: 18, fontWeight: "700" },

  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontWeight: "700", marginBottom: 10 },
  card: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },

  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowText: { fontSize: 15 },
  allClear: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14 },

  empty: { fontSize: 14, padding: 14 },
  sale: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  saleName: { fontSize: 15 },
  small: { fontSize: 13, marginTop: 2 },
  saleAmount: { fontSize: 15, fontWeight: "700" },


  foldHead: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  foldBody: { borderTopWidth: 1, padding: 14 },
  metrics: { flexDirection: "row", marginBottom: 12 },
  metric: { flex: 1 },
  metricValue: { fontSize: 18, fontWeight: "700" },
  metricLabel: { fontSize: 12, marginTop: 2 },
  link: { fontSize: 14, fontWeight: "600" },
});