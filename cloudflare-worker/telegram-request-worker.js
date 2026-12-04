const ALLOWED_ORIGINS = new Set([
  "https://recovery.optimafide.md",
  "https://nikonplevschi-ai.github.io",
  "https://optimafide.pages.dev"
]);

function isAllowedOrigin(origin) {
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const { hostname, protocol } = new URL(origin);
    return protocol === "https:" && hostname.endsWith(".optimafide.pages.dev");
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  const headers = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin"
  };
  if (isAllowedOrigin(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(origin, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders(origin)
  });
}

async function readJson(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 20000) {
        await reader.cancel();
        throw new RangeError();
      }
      text += decoder.decode(chunk.value, {stream:true});
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "GET") {
      return json(origin, { ok: true, service: "optima-fide-telegram-requests" });
    }

    if (!isAllowedOrigin(origin)) {
      return json(origin, { ok: false, error: "Origin not allowed" }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== "POST") {
      return json(origin, { ok: false, error: "Method not allowed" }, 405);
    }

    if (env.FORMS_ENABLED !== "true" || !env.CONSENT_VERSION || !env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID)
      return json(origin,{ok:false,error:"Submissions closed"},503);
    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > 20_000) {
      return json(origin, { ok: false, error: "Request too large" }, 413);
    }

    // Preview pages never deliver to the staff chat, even if a legacy client submits.
    if (!ALLOWED_ORIGINS.has(origin)) return json(origin, {ok:false, error:"Preview only"}, 403);
    if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json")
      return json(origin, {ok:false, error:"JSON required"}, 415);
    if (!env.SUBMISSIONS_LIMITER) return json(origin, {ok:false, error:"Temporarily unavailable"}, 503);
    const limit = await env.SUBMISSIONS_LIMITER.limit({key:request.headers.get("CF-Connecting-IP") || "unknown"});
    if (!limit.success) return json(origin, {ok:false, error:"Please try later"}, 429);
    let data;
    try { data = await readJson(request); }
    catch (error) { return json(origin, {ok:false,error:"Invalid request"}, error instanceof RangeError ? 413 : 400); }
    if (!data || typeof data !== "object" || Array.isArray(data)) return json(origin,{ok:false,error:"Invalid request"},400);
    if (data.website) return json(origin,{ok:true});
    if (typeof data.contact !== "string" || !data.contact.trim() || data.contact.length > 160)
      return json(origin,{ok:false,error:"Contact required"},400);
    for (const [key,max] of Object.entries({name:120,message:1500})) {
      if (data[key] != null && (typeof data[key] !== "string" || data[key].length > max))
        return json(origin,{ok:false,error:"Check your request"},400);
    }
    if (data.consent !== true || data.consentVersion !== env.CONSENT_VERSION) return json(origin,{ok:false,error:"Permission to reply required"},400);
    if (!["ro","ru","en"].includes(data.lang)) return json(origin,{ok:false,error:"Invalid language"},400);
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID)
      return json(origin,{ok:false,error:"Temporarily unavailable"},503);
    const text = ["Optima Fide",data.name?.trim(),data.contact.trim(),data.lang,data.message?.trim(),"Consent: "+env.CONSENT_VERSION+" "+new Date().toISOString()].filter(Boolean).join("\n");
    const telegramUrl = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
    const telegramResponse = await fetch(telegramUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        disable_web_page_preview: true
      })
    });

    if (!telegramResponse.ok) {
      console.error(JSON.stringify({ event: "telegram_send_failed", status: telegramResponse.status }));
      return json(origin, { ok: false, error: "Telegram failed" }, 502);
    }

    return json(origin, { ok: true });
  }
};

// Configure secrets in Cloudflare; never commit their values:
// npx wrangler secret put TELEGRAM_BOT_TOKEN
// npx wrangler secret put TELEGRAM_CHAT_ID
