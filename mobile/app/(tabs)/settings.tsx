import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

function SettingRow({ icon, title, detail }: { icon: keyof typeof Ionicons.glyphMap; title: string; detail: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.icon}><Ionicons name={icon} size={18} color="#B8C5F4" /></View>
      <View style={{ flex: 1 }}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.detail}>{detail}</Text></View>
    </View>
  );
}

export default function SettingsScreen() {
  return (
    <View style={styles.page}>
      <Text style={styles.eyebrow}>PREFERENCES</Text>
      <Text style={styles.title}>Settings</Text>
      <View style={styles.panel}>
        <SettingRow icon="server-outline" title="Backend" detail="Configure EXPO_PUBLIC_NOVA_API_URL in the mobile environment." />
        <View style={styles.divider} />
        <SettingRow icon="shield-checkmark-outline" title="Privacy & security" detail="Provider keys belong on the server, never in the mobile app." />
        <View style={styles.divider} />
        <SettingRow icon="information-circle-outline" title="Build" detail="NOVA AI Mobile · 0.1.0 · Development scaffold" />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#080A0F", padding: 24, paddingTop: 70 },
  eyebrow: { color: "#7E8BA8", fontSize: 10, letterSpacing: 2, fontWeight: "700" },
  title: { color: "#F5F7FB", fontSize: 30, fontWeight: "800", marginTop: 6, marginBottom: 26 },
  panel: { backgroundColor: "#111621", borderWidth: 1, borderColor: "#252E40", borderRadius: 16, paddingHorizontal: 15 },
  row: { flexDirection: "row", alignItems: "center", gap: 13, paddingVertical: 17 },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#202B49", alignItems: "center", justifyContent: "center" },
  rowTitle: { color: "#F1F3F8", fontSize: 13, fontWeight: "700" },
  detail: { color: "#929BAD", fontSize: 11, lineHeight: 17, marginTop: 4 },
  divider: { height: 1, backgroundColor: "#252E40" },
});
