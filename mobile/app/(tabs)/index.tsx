import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { authenticate, ChatMessage, checkBackend, createConversation, hasSession, sendMessage } from "../../src/api";

export default function HomeScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    checkBackend().then(() => setBackendOnline(true)).catch(() => setBackendOnline(false));
    hasSession().then(setSignedIn);
  }, []);

  async function submitAuth() {
    setBusy(true); setError(null);
    try {
      await authenticate(email.trim(), password, authMode === "register");
      setSignedIn(true); setPassword("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
    } finally { setBusy(false); }
  }

  async function submit() {
    const content = draft.trim();
    if (!content || busy) return;
    setDraft(""); setError(null);
    setMessages((current) => [...current, { role: "user", content }]);
    setBusy(true);
    try {
      let id = conversationId;
      if (!id) {
        const conversation = await createConversation();
        id = conversation.id; setConversationId(id);
      }
      const reply = await sendMessage(id, content);
      setMessages((current) => [...current, reply]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not reach NOVA backend.");
    } finally { setBusy(false); }
  }

  if (!signedIn) return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.authWrap}>
        <View style={styles.orb}><Ionicons name="sparkles" size={30} color="#DDE5FF" /></View>
        <Text style={styles.eyebrow}>YOUR PERSONAL AI AGENT</Text>
        <Text style={styles.title}>NOVA <Text style={styles.titleAccent}>AI</Text></Text>
        <Text style={styles.heroCopy}>Create your account or sign in to access your private AI workspace.</Text>
        <View style={styles.authCard}>
          <Text style={styles.fieldLabel}>EMAIL</Text>
          <TextInput autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#70798B" style={styles.authInput} />
          <Text style={styles.fieldLabel}>PASSWORD</Text>
          <TextInput secureTextEntry value={password} onChangeText={setPassword} placeholder="At least 10 characters" placeholderTextColor="#70798B" style={styles.authInput} />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <Pressable style={[styles.authButton, busy && styles.sendDisabled]} onPress={submitAuth} disabled={busy || !email.trim() || password.length < 10}>
            {busy ? <ActivityIndicator color="#080A0F" /> : <Text style={styles.authButtonText}>{authMode === "register" ? "Create account" : "Sign in"}</Text>}
          </Pressable>
          <Pressable onPress={() => { setAuthMode(authMode === "register" ? "login" : "register"); setError(null); }}>
            <Text style={styles.switchText}>{authMode === "register" ? "Already have an account? Sign in" : "New to NOVA? Create account"}</Text>
          </Pressable>
        </View>
        <Text style={styles.note}>Backend: {backendOnline ? "online" : "not connected"}</Text>
      </View>
    </KeyboardAvoidingView>
  );

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.header}>
        <View><Text style={styles.eyebrow}>YOUR PERSONAL AI AGENT</Text><Text style={styles.title}>NOVA <Text style={styles.titleAccent}>AI</Text></Text></View>
        <View style={styles.status}><View style={[styles.dot, { backgroundColor: backendOnline ? "#5BD6A0" : "#E4A85D" }]} /><Text style={styles.statusText}>{backendOnline ? "Connected" : "Not connected"}</Text></View>
      </View>
      {messages.length === 0 ? (
        <View style={styles.hero}>
          <View style={styles.orb}><Ionicons name="sparkles" size={30} color="#DDE5FF" /></View>
          <Text style={styles.heroTitle}>What can I help you do?</Text>
          <Text style={styles.heroCopy}>Ask NOVA to think, plan, research, or help you get work done.</Text>
          <View style={styles.suggestions}>
            {["Help me plan my day", "Research a business idea", "Break a goal into tasks"].map((item) => (
              <Pressable key={item} style={styles.suggestion} onPress={() => setDraft(item)}><Text style={styles.suggestionText}>{item}</Text><Ionicons name="arrow-up-right" size={16} color="#9CA8C4" /></Pressable>
            ))}
          </View>
        </View>
      ) : (
        <FlatList ref={listRef} style={styles.messages} contentContainerStyle={{ paddingVertical: 20, gap: 14 }} data={messages} keyExtractor={(_, index) => String(index)} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })} renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.agentBubble]}><Text style={styles.bubbleRole}>{item.role === "user" ? "YOU" : "NOVA"}</Text><Text style={styles.bubbleText}>{item.content}</Text></View>
        )} />
      )}
      {error ? <View style={styles.error}><Ionicons name="alert-circle-outline" size={16} color="#FF9A9A" /><Text style={styles.errorText}>{error}</Text></View> : null}
      <View style={styles.composer}>
        <TextInput value={draft} onChangeText={setDraft} placeholder="Message NOVA..." placeholderTextColor="#70798B" multiline style={styles.input} editable={!busy} onSubmitEditing={submit} returnKeyType="send" />
        <Pressable style={[styles.send, (!draft.trim() || busy) && styles.sendDisabled]} onPress={submit} disabled={!draft.trim() || busy}>{busy ? <ActivityIndicator color="#080A0F" /> : <Ionicons name="arrow-up" size={21} color="#080A0F" />}</Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#080A0F", paddingHorizontal: 20, paddingTop: 64 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  eyebrow: { color: "#7E8BA8", fontSize: 9, letterSpacing: 2.2, fontWeight: "700" },
  title: { color: "#F5F7FB", fontSize: 29, fontWeight: "800", letterSpacing: -1.2, marginTop: 4 },
  titleAccent: { color: "#9AAEFF" },
  status: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#141A25", borderColor: "#252E40", borderWidth: 1, borderRadius: 30, paddingHorizontal: 10, paddingVertical: 7 },
  dot: { width: 7, height: 7, borderRadius: 5 },
  statusText: { color: "#B7C0D1", fontSize: 10, fontWeight: "600" },
  authWrap: { flex: 1, justifyContent: "center", alignItems: "center", paddingBottom: 30 },
  authCard: { width: "100%", backgroundColor: "#111621", borderWidth: 1, borderColor: "#252E40", borderRadius: 18, padding: 18, marginTop: 28, gap: 10 },
  fieldLabel: { color: "#9AA8C4", fontSize: 10, fontWeight: "800", letterSpacing: 1.4, marginTop: 5 },
  authInput: { color: "#F4F6FA", backgroundColor: "#090D15", borderWidth: 1, borderColor: "#293246", borderRadius: 11, padding: 13, fontSize: 14 },
  authButton: { backgroundColor: "#B9C7FF", borderRadius: 12, padding: 14, alignItems: "center", marginTop: 7 },
  authButtonText: { color: "#080A0F", fontSize: 14, fontWeight: "800" },
  switchText: { color: "#AAB8E8", textAlign: "center", fontSize: 12, padding: 8 },
  hero: { flex: 1, justifyContent: "center", alignItems: "center", paddingBottom: 40 },
  orb: { width: 66, height: 66, borderRadius: 22, backgroundColor: "#202B49", borderWidth: 1, borderColor: "#3D4C73", alignItems: "center", justifyContent: "center", marginBottom: 24 },
  heroTitle: { color: "#F4F6FA", fontSize: 23, fontWeight: "700", letterSpacing: -0.6, textAlign: "center" },
  heroCopy: { color: "#929BAD", fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 10, maxWidth: 290 },
  suggestions: { width: "100%", gap: 9, marginTop: 30 },
  suggestion: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: "#242C3B", backgroundColor: "#10141E", borderRadius: 13, paddingHorizontal: 15, paddingVertical: 14 },
  suggestionText: { color: "#C9D0DE", fontSize: 13 },
  note: { color: "#687387", fontSize: 10, marginTop: 20, textAlign: "center" },
  messages: { flex: 1 },
  bubble: { maxWidth: "88%", padding: 14, borderRadius: 16, gap: 7 },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#202B49", borderBottomRightRadius: 5 },
  agentBubble: { alignSelf: "flex-start", backgroundColor: "#141A25", borderColor: "#252E40", borderWidth: 1, borderBottomLeftRadius: 5 },
  bubbleRole: { color: "#9BAAD0", fontSize: 9, fontWeight: "800", letterSpacing: 1.4 },
  bubbleText: { color: "#F1F3F8", fontSize: 14, lineHeight: 21 },
  error: { flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: "#2A171B", borderColor: "#5B2C34", borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 10 },
  errorText: { color: "#FFB5B5", fontSize: 11, flex: 1 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 10, backgroundColor: "#121722", borderColor: "#293246", borderWidth: 1, borderRadius: 18, padding: 8, marginBottom: 14 },
  input: { color: "#F4F6FA", flex: 1, minHeight: 42, maxHeight: 120, paddingHorizontal: 9, paddingTop: 11, fontSize: 14 },
  send: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#B9C7FF", alignItems: "center", justifyContent: "center" },
  sendDisabled: { opacity: 0.45 },
});
