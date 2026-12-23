import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function TasksScreen() {
  return (
    <View style={styles.page}>
      <Text style={styles.eyebrow}>WORKSPACE</Text>
      <Text style={styles.title}>Tasks</Text>
      <View style={styles.emptyIcon}><Ionicons name="layers-outline" size={26} color="#AAB8E8" /></View>
      <Text style={styles.emptyTitle}>Your task space</Text>
      <Text style={styles.copy}>Tasks will appear here when the NOVA task service is connected. No sample tasks are shown as real work.</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#080A0F", padding: 24, paddingTop: 70 },
  eyebrow: { color: "#7E8BA8", fontSize: 10, letterSpacing: 2, fontWeight: "700" },
  title: { color: "#F5F7FB", fontSize: 30, fontWeight: "800", marginTop: 6 },
  emptyIcon: { width: 58, height: 58, borderRadius: 18, backgroundColor: "#202B49", alignItems: "center", justifyContent: "center", marginTop: 90, alignSelf: "center" },
  emptyTitle: { color: "#F4F6FA", fontSize: 18, fontWeight: "700", textAlign: "center", marginTop: 18 },
  copy: { color: "#929BAD", fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 8, alignSelf: "center", maxWidth: 290 },
});
