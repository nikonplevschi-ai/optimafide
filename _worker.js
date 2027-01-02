// Runs only for the addresses listed in _routes.json: old language links and the personal account API.
// The account database is a D1 database bound to the Pages project as ACCOUNTS. It is never in this repository.

const DAY = 86400;
const SESSION_DAYS = 7;
const IDLE_DAYS = 730;
const COOKIE = "__Host-of_session";
// Letters and digits that are not mistaken for one another when written down by hand.
const CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const RECOVERY = /^[0-9A-HJKMNP-TV-Z]{20}$/;
const SECRET = /^[A-Za-z0-9_-]{43}$/;

const TABLES = [
  `CREATE TABLE IF NOT EXISTS accounts (
    code TEXT PRIMARY KEY, name TEXT NOT NULL, salt TEXT NOT NULL, secret TEXT NOT NULL,
    recovery TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, code TEXT NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_code ON sessions (code)`,
  `CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY, n INTEGER NOT NULL, expires INTEGER NOT NULL)`
];
const ready = new WeakSet();

class Refusal extends Error {
  constructor(status, reason) { super(reason); this.status = status; }
}

const now = () => Math.floor(Date.now() / 1000);

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

async function digest(...parts) {
  const data = new TextEncoder().encode(parts.join("\n"));
  return base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", data)));
}

function same(a, b) {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length);
  return difference === 0;
}

function reply(data, status = 200, cookie) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  };
  if (cookie !== undefined) {
    headers["Set-Cookie"] = `${COOKIE}=${cookie}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${cookie ? SESSION_DAYS * DAY : 0}`;
  }
  return new Response(JSON.stringify(data), {status, headers});
}

async function body(request) {
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") throw new Refusal(415, "json");
  if (Number(request.headers.get("Content-Length") || 0) > 4000) throw new Refusal(413, "size");
  const text = await request.text();
  if (text.length > 4000) throw new Refusal(413, "size");
  let data;
  try { data = JSON.parse(text); } catch { throw new Refusal(400, "invalid"); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Refusal(400, "invalid");
  return data;
}

function field(data, key, pattern) {
  if (typeof data[key] !== "string" || !pattern.test(data[key])) throw new Refusal(400, "invalid");
  return data[key];
}

function displayName(data) {
  if (typeof data.name !== "string") throw new Refusal(400, "invalid");
  const name = data.name.replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
  if (name.length > 60) throw new Refusal(400, "invalid");
  return name;
}

// Counts tries in a time window in one statement, so parallel requests can't slip past the limit.
async function limit(db, id, max, seconds) {
  const time = now();
  const row = await db.prepare(
    `INSERT INTO attempts (id, n, expires) VALUES (?1, 1, ?2)
     ON CONFLICT (id) DO UPDATE SET
       n = CASE WHEN expires <= ?3 THEN 1 ELSE n + 1 END,
       expires = CASE WHEN expires <= ?3 THEN ?2 ELSE expires END
     RETURNING n`).bind(id, time + seconds, time).first();
  if (row.n > max) throw new Refusal(429, "later");
}

const visitor = (request, action) => digest(action, request.headers.get("CF-Connecting-IP") || "unknown");

async function cleanUp(db) {
  const time = now();
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires <= ?1").bind(time),
    db.prepare("DELETE FROM attempts WHERE expires <= ?1").bind(time),
    db.prepare("DELETE FROM accounts WHERE seen <= ?1").bind(time - IDLE_DAYS * DAY)
  ]);
}

async function openSession(db, code) {
  const token = random();
  await db.prepare("INSERT INTO sessions (token, code, expires) VALUES (?1, ?2, ?3)")
    .bind(await digest(token), code, now() + SESSION_DAYS * DAY).run();
  return token;
}

function cookieToken(request) {
  const match = new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]{43})(?:;|$)`).exec(request.headers.get("Cookie") || "");
  return match ? match[1] : null;
}

async function current(request, db) {
  const token = cookieToken(request);
  if (!token) return null;
  return db.prepare(
    `SELECT a.* FROM sessions s JOIN accounts a ON a.code = s.code WHERE s.token = ?1 AND s.expires > ?2`
  ).bind(await digest(token), now()).first();
}

const shown = account => ({code: account.code, name: account.name, created: account.created});

const matches = async (account, secret) => same(await digest(account.salt, secret), account.secret);

const actions = {
  async register(request, db) {
    const data = await body(request);
    const code = field(data, "code", CODE);
    const secret = field(data, "secret", SECRET);
    const recovery = field(data, "recovery", RECOVERY);
    const name = displayName(data);
    if (data.agreed !== true) throw new Refusal(400, "invalid");
    await limit(db, await visitor(request, "register"), 10, 3600);
    const salt = random(), time = now();
    const made = await db.prepare(
      `INSERT INTO accounts (code, name, salt, secret, recovery, created, seen) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)
       ON CONFLICT (code) DO NOTHING RETURNING code`
    ).bind(code, name, salt, await digest(salt, secret), await digest(salt, recovery), time).first();
    if (!made) throw new Refusal(409, "taken");
    return reply({account: {code, name, created: time}}, 201, await openSession(db, code));
  },

  async login(request, db) {
    const data = await body(request);
    const code = field(data, "code", CODE);
    const secret = field(data, "secret", SECRET);
    await limit(db, await visitor(request, "login"), 60, 900);
    await limit(db, await digest("code", code), 10, 900);
    const account = await db.prepare("SELECT * FROM accounts WHERE code = ?1").bind(code).first();
    if (!account || !await matches(account, secret)) throw new Refusal(401, "wrong");
    await db.batch([
      db.prepare("UPDATE accounts SET seen = ?2 WHERE code = ?1").bind(code, now()),
      db.prepare("DELETE FROM attempts WHERE id = ?1").bind(await digest("code", code))
    ]);
    return reply({account: shown(account)}, 200, await openSession(db, code));
  },

  // The recovery key works once: a new one replaces it, and every open session is closed.
  async recover(request, db) {
    const data = await body(request);
    const code = field(data, "code", CODE);
    const secret = field(data, "secret", SECRET);
    const recovery = field(data, "recovery", RECOVERY);
    const nextRecovery = field(data, "nextRecovery", RECOVERY);
    await limit(db, await visitor(request, "login"), 60, 900);
    await limit(db, await digest("code", code), 10, 900);
    const account = await db.prepare("SELECT * FROM accounts WHERE code = ?1").bind(code).first();
    if (!account || !same(await digest(account.salt, recovery), account.recovery)) throw new Refusal(401, "wrong");
    const salt = random();
    const changed = await db.prepare(
      "UPDATE accounts SET salt = ?2, secret = ?3, recovery = ?4, seen = ?5 WHERE code = ?1 AND recovery = ?6 RETURNING code"
    ).bind(code, salt, await digest(salt, secret), await digest(salt, nextRecovery), now(), account.recovery).first();
    if (!changed) throw new Refusal(401, "wrong");
    await db.prepare("DELETE FROM sessions WHERE code = ?1").bind(code).run();
    return reply({account: shown(account)}, 200, await openSession(db, code));
  },

  async logout(request, db) {
    const token = cookieToken(request);
    if (token) await db.prepare("DELETE FROM sessions WHERE token = ?1").bind(await digest(token)).run();
    return reply({account: null}, 200, "");
  },

  async name(request, db, account) {
    const name = displayName(await body(request));
    await db.prepare("UPDATE accounts SET name = ?2 WHERE code = ?1").bind(account.code, name).run();
    return reply({account: shown({...account, name})});
  },

  async password(request, db, account) {
    const data = await body(request);
    const secret = field(data, "secret", SECRET);
    const next = field(data, "nextSecret", SECRET);
    await limit(db, await digest("code", account.code), 10, 900);
    if (!await matches(account, secret)) throw new Refusal(401, "wrong");
    // The salt stays, because the recovery key is stored with it too.
    await db.batch([
      db.prepare("UPDATE accounts SET secret = ?2 WHERE code = ?1").bind(account.code, await digest(account.salt, next)),
      db.prepare("DELETE FROM sessions WHERE code = ?1").bind(account.code)
    ]);
    return reply({account: shown(account)}, 200, await openSession(db, account.code));
  },

  async delete(request, db, account) {
    const secret = field(await body(request), "secret", SECRET);
    await limit(db, await digest("code", account.code), 10, 900);
    if (!await matches(account, secret)) throw new Refusal(401, "wrong");
    await db.batch([
      db.prepare("DELETE FROM sessions WHERE code = ?1").bind(account.code),
      db.prepare("DELETE FROM accounts WHERE code = ?1").bind(account.code)
    ]);
    return reply({account: null}, 200, "");
  }
};
const SIGNED_IN = new Set(["name", "password", "delete"]);

async function accountApi(request, env, url) {
  try {
    const db = env.ACCOUNTS;
    if (!db) throw new Refusal(503, "closed");
    if (!ready.has(db)) {
      await db.batch(TABLES.map(sql => db.prepare(sql)));
      ready.add(db);
    }
    const name = url.pathname.slice("/api/account/".length);
    if (name === "me" && request.method === "GET") {
      await cleanUp(db);
      const account = await current(request, db);
      return reply({account: account && shown(account)});
    }
    if (!Object.hasOwn(actions, name)) throw new Refusal(404, "unknown");
    if (request.method !== "POST") throw new Refusal(405, "method");
    if (request.headers.get("Origin") !== url.origin) throw new Refusal(403, "origin");
    const account = SIGNED_IN.has(name) ? await current(request, db) : null;
    if (SIGNED_IN.has(name) && !account) throw new Refusal(401, "signedOut");
    return await actions[name](request, db, account);
  } catch (error) {
    if (error instanceof Refusal) return reply({error: error.message}, error.status);
    // Only the kind of failure is logged, never what the visitor sent.
    console.error(JSON.stringify({event: "account_failed", path: url.pathname, kind: error?.name}));
    return reply({error: "failed"}, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/account/")) return accountApi(request, env, url);
    const legacy = /^\/(?:(ru|en)\/)?center\.html$/.exec(url.pathname);
    const lang = url.searchParams.get("lang");
    const validLang = ["ro", "ru", "en"].includes(lang);
    if (legacy || (validLang && ["/", "/center", "/center/"].includes(url.pathname))) {
      const target = validLang ? lang : legacy[1] || "ro";
      const center = Boolean(legacy) || url.pathname !== "/";
      url.pathname = "/" + (target === "ro" ? "" : target + "/") + (center ? "center/" : "");
      if (validLang) url.searchParams.delete("lang");
      return Response.redirect(url.href, 301);
    }
    return env.ASSETS.fetch(request);
  }
};
