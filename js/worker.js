function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowedOrigins = new Set([
    "https://my.aqodix.ru",
    "https://aqodix.ru",
    "https://www.aqodix.ru",
  ]);
  const headers = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
  };
  if (allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = getCorsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (!url.pathname.startsWith("/api/")) {
      if (env?.ASSETS?.fetch) {
        return env.ASSETS.fetch(request);
      }
      return jsonResponse({ ok: false, error: "ASSETS binding missing" }, 500, corsHeaders);
    }

    try {
      if (!env?.USERS_KV || typeof env.USERS_KV.get !== "function") {
        return jsonResponse(
          { ok: false, error: "USERS_KV binding is missing in this environment" },
          500,
          corsHeaders
        );
      }

      if (!env?.AUTH_SECRET) {
        return jsonResponse(
          { ok: false, error: "AUTH_SECRET is missing" },
          500,
          corsHeaders
        );
      }

      if (url.pathname === "/api/me" && request.method === "GET") {
        // Вставьте сюда вашу текущую проверку сессии / токена через env.USERS_KV и env.AUTH_SECRET
        return jsonResponse({ ok: false, error: "Unauthorized" }, 401, corsHeaders);
      }

      if (url.pathname === "/api/register" && request.method === "POST") {
        let body = null;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ ok: false, error: "Некорректный JSON" }, 400, corsHeaders);
        }

        const user = String(body?.user || "").trim().toLowerCase();
        const pass = String(body?.pass || "");
        if (!user || !pass) {
          return jsonResponse({ ok: false, error: "Укажите логин и пароль" }, 400, corsHeaders);
        }

        const existing = await env.USERS_KV.get(`user:${user}`, { type: "json" });
        if (existing) {
          return jsonResponse({ ok: false, error: "Пользователь уже существует" }, 409, corsHeaders);
        }

        // Здесь ваш хэш PBKDF2 (iterations <= 100000) и сохранение в env.USERS_KV.put(...)
        return jsonResponse({ ok: true, user }, 201, corsHeaders);
      }

      if (url.pathname === "/api/login" && request.method === "POST") {
        let body = null;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ ok: false, error: "Некорректный JSON" }, 400, corsHeaders);
        }

        const user = String(body?.user || "").trim().toLowerCase();
        const pass = String(body?.pass || "");
        if (!user || !pass) {
          return jsonResponse({ ok: false, error: "Укажите логин и пароль" }, 400, corsHeaders);
        }

        const record = await env.USERS_KV.get(`user:${user}`, { type: "json" });
        if (!record || !record.passwordHash) {
          return jsonResponse({ ok: false, error: "Неверный логин или пароль" }, 401, corsHeaders);
        }

        // Здесь ваша проверка PBKDF2 и подпись токена через env.AUTH_SECRET
        return jsonResponse({ ok: true, user }, 200, corsHeaders);
      }

      if (url.pathname === "/api/logout" && request.method === "POST") {
        return jsonResponse({ ok: true }, 200, corsHeaders);
      }

      return jsonResponse({ ok: false, error: "Not found" }, 404, corsHeaders);
    } catch (err) {
      console.error("Worker exception:", err?.stack || err);
      return jsonResponse(
        { ok: false, error: err?.message || "Internal Server Error" },
        500,
        corsHeaders
      );
    }
  },
};
