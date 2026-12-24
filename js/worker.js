const LOGIN_REGEX = /^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/;
const SESSION_TTL_SEC = 60 * 60 * 24 * 7;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

function normalizeLogin(raw) {
  const login = String(raw || "").trim().toLowerCase();
  if (!login) return { ok: false, error: "Введите логин" };
  if (!LOGIN_REGEX.test(login)) {
    return {
      ok: false,
      error: "Логин: 3–20 символов, только латиница, цифры, '_' или '-', первый символ — буква",
    };
  }
  return { ok: true, value: login };
}

function toHex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, saltHex = null) {
  const salt = saltHex
    ? Uint8Array.from(saltHex.match(/.{2}/g).map(h => parseInt(h, 16)))
    : crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );

  return `${saltHex || toHex(salt)}:${toHex(bits)}`;
}

async function signToken(payloadB64, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toHex(sig)}`;
}

async function verifyToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sigHex] = token.split(".");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const sigBytes = Uint8Array.from(sigHex.match(/.{2}/g).map(h => parseInt(h, 16)));
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    new TextEncoder().encode(payloadB64)
  );
  if (!valid) return null;

  const payload = JSON.parse(atob(payloadB64));
  if (!payload.exp || Date.now() > payload.exp) return null;
  return payload.sub;
}

function getBearerToken(request) {
  const auth = request.headers.get("Authorization") || "";
  if (auth.startsWith("Bearer ")) return auth.slice(7).trim();
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)ex8_session=([^;]+)/);
  return match ? match[1] : null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowedOrigins = new Set(["https://aqodix.ru", "https://www.aqodix.ru"]);
    const corsHeaders = allowedOrigins.has(origin)
      ? {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
          "Access-Control-Allow-Credentials": "true",
        }
      : {};

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === "/api/register" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const check = normalizeLogin(body.user);
      if (!check.ok) return json({ ok: false, error: check.error }, 400, corsHeaders);

      const pass = String(body.pass || "");
      if (pass.length < 4) {
        return json({ ok: false, error: "Пароль минимум 4 символа" }, 400, corsHeaders);
      }

      const key = `user:${check.value}`;
      const existing = await env.USERS_KV.get(key);
      if (existing) {
        return json({ ok: false, error: "Пользователь уже существует" }, 409, corsHeaders);
      }

      const passwordHash = await hashPassword(pass);
      await env.USERS_KV.put(
        key,
        JSON.stringify({ user: check.value, passwordHash, createdAt: Date.now() })
      );
      return json({ ok: true }, 201, corsHeaders);
    }

    if (url.pathname === "/api/login" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const check = normalizeLogin(body.user);
      if (!check.ok) return json({ ok: false, error: check.error }, 400, corsHeaders);

      const pass = String(body.pass || "");
      const recordRaw = await env.USERS_KV.get(`user:${check.value}`);
      if (!recordRaw) {
        return json({ ok: false, error: "Неверный логин или пароль" }, 401, corsHeaders);
      }

      const record = JSON.parse(recordRaw);
      const [saltHex] = record.passwordHash.split(":");
      const computedHash = await hashPassword(pass, saltHex);
      if (computedHash !== record.passwordHash) {
        return json({ ok: false, error: "Неверный логин или пароль" }, 401, corsHeaders);
      }

      const payloadB64 = btoa(
        JSON.stringify({ sub: check.value, exp: Date.now() + SESSION_TTL_SEC * 1000 })
      );
      const token = await signToken(payloadB64, env.AUTH_SECRET);

      return json(
        { ok: true, user: check.value, token },
        200,
        {
          ...corsHeaders,
          "Set-Cookie": `ex8_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SEC}`,
        }
      );
    }

    if (url.pathname === "/api/me" && request.method === "GET") {
      const token = getBearerToken(request);
      const user = await verifyToken(token, env.AUTH_SECRET);
      if (!user) return json({ ok: false, user: null }, 401, corsHeaders);
      return json({ ok: true, user }, 200, corsHeaders);
    }

    if (url.pathname === "/api/logout" && request.method === "POST") {
      return json(
        { ok: true },
        200,
        {
          ...corsHeaders,
          "Set-Cookie": "ex8_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
        }
      );
    }

    return json({ ok: false, error: "Not found" }, 404, corsHeaders);
  },
};
