const API_URL = process.env.EXPO_PUBLIC_NOVA_API_URL?.replace(/\/$/, "");

export type Conversation = { id: string };
export type ChatMessage = { role: "user" | "assistant"; content: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_URL) {
    throw new Error("Backend not configured. Set EXPO_PUBLIC_NOVA_API_URL in mobile/.env.");
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(detail || `NOVA API error (${response.status})`);
  }
  return response.json() as Promise<T>;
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
  await request<{ status: string }>("/health");
  return true;
}
