interface Env {
  DB: D1Database;
  AI: Ai;
  AI_MODEL?: string;
  ALLOWED_ORIGIN?: string;
}

type User = { id: string; email: string };
type Message = { role: "user" | "assistant"; content: string };

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });

function cors(request: Request, env: Env): Headers {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = env.ALLOWED_ORIGIN ?? "";
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Vary": "Origin",
  });
  if (origin && (allowed === "*" || origin === allowed)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function response(request: Request, env: Env, data: unknown, status = 200): Response {
  return json(data, status, cors(request, env));
}

function bytesToHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(length = 32): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: string): Promise<string> {
  return bytesToHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

async function passwordHash(password: string, saltHex: string): Promise<string> {
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((x) => parseInt(x, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 120000 }, key, 256);
  return bytesToHex(bits);
}

async function body(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value: unknown = await request.json();
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch { return null; }
}

async function authenticate(request: Request, env: Env): Promise<User | null> {
  const header = request.headers.get("Authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (token.length < 32 || token.length > 256) return null;
  const row = await env.DB.prepare(
    "SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ?"
  ).bind(await sha256(token), new Date().toISOString()).first<User>();
  return row ?? null;
}

async function authRoute(request: Request, env: Env, path: string): Promise<Response> {
  const input = await body(request);
  if (!input) return response(request, env, { error: "Invalid JSON body." }, 400);
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 10 || password.length > 128) {
    return response(request, env, { error: "Enter a valid email and a password between 10 and 128 characters." }, 400);
  }

  if (path === "/api/v1/auth/register") {
    const id = crypto.randomUUID();
    const salt = randomHex(16);
    const hash = await passwordHash(password, salt);
    try {
      await env.DB.prepare("INSERT INTO users (id,email,password_salt,password_hash) VALUES (?,?,?,?)")
        .bind(id, email, salt, hash).run();
    } catch {
      return response(request, env, { error: "An account with this email may already exist." }, 409);
    }
    const token = randomHex(32);
    await env.DB.prepare("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)")
      .bind(await sha256(token), id, new Date(Date.now() + 30 * 86400000).toISOString()).run();
    return response(request, env, { token, user: { id, email } }, 201);
  }

  const user = await env.DB.prepare("SELECT id,email,password_salt,password_hash FROM users WHERE email = ?")
    .bind(email).first<{id:string;email:string;password_salt:string;password_hash:string}>();
  if (!user || await passwordHash(password, user.password_salt) !== user.password_hash) {
    return response(request, env, { error: "Email or password is incorrect." }, 401);
  }
  const token = randomHex(32);
  await env.DB.prepare("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)")
    .bind(await sha256(token), user.id, new Date(Date.now() + 30 * 86400000).toISOString()).run();
  return response(request, env, { token, user: { id: user.id, email: user.email } });
}

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request, env) });
  if (request.method === "GET" && path === "/health") return response(request, env, { status: "ok", service: "nova-ai-api" });

  if (request.method === "POST" && ["/api/v1/auth/register", "/api/v1/auth/login"].includes(path)) {
    return authRoute(request, env, path);
  }

  if (request.method === "GET" && path === "/api/v1/auth/me") {
    const user = await authenticate(request, env);
    return user ? response(request, env, { user }) : response(request, env, { error: "Unauthorized." }, 401);
  }

  const user = await authenticate(request, env);
  if (!user) return response(request, env, { error: "Unauthorized. Sign in to NOVA first." }, 401);

  if (request.method === "POST" && path === "/api/v1/conversations") {
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO conversations (id,user_id) VALUES (?,?)").bind(id, user.id).run();
    return response(request, env, { id }, 201);
  }

  const match = path.match(/^\/api\/v1\/conversations\/([0-9a-f-]+)\/messages$/i);
  if (request.method === "POST" && match) {
    const conversationId = match[1];
    const conversation = await env.DB.prepare("SELECT id FROM conversations WHERE id = ? AND user_id = ?")
      .bind(conversationId, user.id).first<{id:string}>();
    if (!conversation) return response(request, env, { error: "Conversation not found." }, 404);

    const input = await body(request);
    const content = typeof input?.content === "string" ? input.content.trim() : "";
    if (!content || content.length > 12000) return response(request, env, { error: "Message must contain 1–12000 characters." }, 400);

    await env.DB.prepare("INSERT INTO messages (id,conversation_id,user_id,role,content) VALUES (?,?,?,?,?)")
      .bind(crypto.randomUUID(), conversationId, user.id, "user", content).run();

    const history = await env.DB.prepare(
      "SELECT role,content FROM messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 12"
    ).bind(conversationId, user.id).all<Message>();
    const messages = (history.results ?? []).reverse().map((m) => ({ role: m.role, content: m.content }));
    let answer = "";
    try {
      const result = await env.AI.run(env.AI_MODEL || "@cf/meta/llama-3.1-8b-instruct", {
        messages: [
          { role: "system", content: "You are NOVA, a helpful personal AI agent. Be honest about your capabilities. Do not claim to have performed external actions unless a connected tool actually performed them. Ask for approval before consequential actions." },
          ...messages,
        ],
        max_tokens: 900,
      }) as { response?: string };
      answer = typeof result.response === "string" ? result.response.trim() : "";
      if (!answer) throw new Error("The AI model returned an empty response.");
    } catch {
      return response(request, env, { error: "NOVA's AI service is temporarily unavailable. Check the Cloudflare Workers AI binding and model availability, then try again." }, 503);
    }

    const assistantMessage = { role: "assistant" as const, content: answer };
    await env.DB.prepare("INSERT INTO messages (id,conversation_id,user_id,role,content) VALUES (?,?,?,?,?)")
      .bind(crypto.randomUUID(), conversationId, user.id, "assistant", answer).run();
    await env.DB.prepare("UPDATE conversations SET updated_at = ? WHERE id = ? AND user_id = ?")
      .bind(new Date().toISOString(), conversationId, user.id).run();
    return response(request, env, { message: assistantMessage });
  }

  return response(request, env, { error: "Not found." }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try { return await handle(request, env); }
    catch (error) {
      console.error("NOVA API request failed", error);
      return response(request, env, { error: "Internal server error." }, 500);
    }
  },
};
