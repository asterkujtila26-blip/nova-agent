import * as SecureStore from "expo-secure-store";

const API_URL = process.env.EXPO_PUBLIC_NOVA_API_URL?.replace(/\/$/, "");
const TOKEN_KEY = "nova_session_token";

export type Conversation = { id: string };
export type ChatMessage = { role: "user" | "assistant"; content: string };
export type AuthResult = { token: string; user: { id: string; email: string } };

async function request<T>(path: string, init?: RequestInit, authenticated = true): Promise<T> {
  if (!API_URL) throw new Error("Backend not configured. Set EXPO_PUBLIC_NOVA_API_URL in mobile/.env.");
  const token = authenticated ? await SecureStore.getItemAsync(TOKEN_KEY) : null;
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || `NOVA API error (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export async function authenticate(email: string, password: string, register: boolean): Promise<AuthResult> {
  const result = await request<AuthResult>(register ? "/api/v1/auth/register" : "/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }, false);
  await SecureStore.setItemAsync(TOKEN_KEY, result.token);
  return result;
}

export async function hasSession(): Promise<boolean> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (!token) return false;
  try {
    await request("/api/v1/auth/me");
    return true;
  } catch {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    return false;
  }
}

export async function signOut(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function createConversation(): Promise<Conversation> {
  return request<Conversation>("/api/v1/conversations", { method: "POST", body: JSON.stringify({}) });
}

export async function sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
  const result = await request<{ message: ChatMessage }>(
    `/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`,
    { method: "POST", body: JSON.stringify({ content }) },
  );
  return result.message;
}

export async function checkBackend(): Promise<boolean> {
  await request<{ status: string }>("/health", undefined, false);
  return true;
}
