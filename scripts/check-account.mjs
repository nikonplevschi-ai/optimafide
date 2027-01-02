// Runs the real _worker.js against an in-memory SQLite database and walks through the account in a browser.
// SCREENSHOTS=<directory> also saves pictures of each step.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {existsSync, readFileSync, statSync} from "node:fs";
import {dirname, extname, join, normalize} from "node:path";
import {fileURLToPath} from "node:url";
import {DatabaseSync} from "node:sqlite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const {chromium} = require("playwright");
const {default: worker} = await import("data:text/javascript;base64," + readFileSync(join(root, "_worker.js")).toString("base64"));

// The part of the D1 interface that the worker uses.
function d1() {
  const sqlite = new DatabaseSync(":memory:");
  const prepare = (sql, values = []) => ({
    bind: (...next) => prepare(sql, next),
    first: async () => sqlite.prepare(sql).get(...values) ?? null,
    run: async () => sqlite.prepare(sql).run(...values)
  });
  return {sqlite, prepare, batch: async list => { for (const item of list) await item.run(); }};
}

const types = {".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".woff2":"font/woff2",".webmanifest":"application/manifest+json"};
const ASSETS = {async fetch(request) {
  const path = normalize(decodeURIComponent(new URL(request.url).pathname));
  const file = [path, path + ".html", join(path, "index.html")].map(name => join(root, name)).find(name => existsSync(name) && statSync(name).isFile());
  return file ? new Response(readFileSync(file), {headers:{"Content-Type":types[extname(file)] || "application/octet-stream"}}) : new Response("", {status:404});
}};
const env = {ASSETS, ACCOUNTS: d1()};
const server = createServer(async (incoming, outgoing) => {
  const chunks = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const request = new Request("http://localhost:8099" + incoming.url, {method:incoming.method, headers:incoming.headers, body:chunks.length ? Buffer.concat(chunks) : undefined});
  const response = await worker.fetch(request, env);
  outgoing.writeHead(response.status, Object.fromEntries(response.headers));
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}).listen(8099);

const origin = "http://localhost:8099";
const call = (action, data, headers = {}) => worker.fetch(new Request(origin + "/api/account/" + action, {
  method:"POST", headers:{"Content-Type":"application/json", Origin:origin, ...headers}, body:JSON.stringify(data)}), env);
const count = table => env.ACCOUNTS.sqlite.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;
const secret = "s".repeat(43), other = "t".repeat(43), key = "0".repeat(20);

async function checkApi() {
  const person = {code:"AAAA1111", secret, recovery:key, name:"", agreed:true};
  assert.equal((await call("register", person, {Origin:"https://example.com"})).status, 403);
  assert.equal((await call("register", {...person, agreed:false})).status, 400);
  assert.equal((await call("register", {...person, name:"x".repeat(61)})).status, 400);
  const made = await call("register", person);
  assert.equal(made.status, 201);
  const cookie = made.headers.get("Set-Cookie");
  for (const part of ["__Host-", "Secure", "HttpOnly", "SameSite=Strict"]) assert.ok(cookie.includes(part), part);
  assert.equal((await call("register", person)).status, 409, "a code is never taken over");
  const row = JSON.stringify(env.ACCOUNTS.sqlite.prepare("SELECT * FROM accounts").all()) + JSON.stringify(env.ACCOUNTS.sqlite.prepare("SELECT * FROM sessions").all());
  for (const hidden of [secret, key, cookie.split(/[=;]/)[1]]) assert.ok(!row.includes(hidden), "stored in the open");
  assert.equal((await call("name", {name:"x"})).status, 401);
  assert.equal((await call("toString", {})).status, 404);
  assert.equal((await call("recover", {code:person.code, secret:other, recovery:"1".repeat(20), nextRecovery:key})).status, 401);
  const unknown = await call("login", {code:"BBBB2222", secret}), wrong = await call("login", {code:person.code, secret:other});
  assert.deepEqual([unknown.status, await unknown.text()], [wrong.status, await wrong.text()], "an unknown code looks like a wrong password");
  let last;
  for (let i = 0; i < 10; i++) last = await call("login", {code:person.code, secret:other});
  assert.equal(last.status, 429);
  assert.equal((await call("login", {code:person.code, secret})).status, 429, "the limit holds for the right password too");
  // Expired sessions and accounts unused for two years disappear.
  env.ACCOUNTS.sqlite.exec("UPDATE sessions SET expires = 1; UPDATE accounts SET seen = 1; UPDATE attempts SET expires = 1");
  const me = await worker.fetch(new Request(origin + "/api/account/me", {headers:{Cookie:cookie.split(";")[0]}}), env);
  assert.equal((await me.json()).account, null);
  assert.deepEqual([count("sessions"), count("accounts"), count("attempts")], [0, 0, 0]);
}

async function checkBrowser(browser, lang, width) {
  const context = await browser.newContext({viewport:{width,height:900}, reducedMotion:"reduce", acceptDownloads:true, deviceScaleFactor:process.env.SCREENSHOTS ? 2 : 1});
  const page = await context.newPage(), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const view = name => page.locator(`[data-view=${name}]`);
  const send = name => view(name).locator("[type=submit]");
  const check = async name => {
    await view(name).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang} ${width} ${name}: wider than the screen`);
    await page.evaluate(readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"));
    const found = await page.evaluate(() => axe.run("#account", {runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}}));
    assert.deepEqual(found.violations.map(v => [v.id, v.nodes.map(n => n.target + " " + n.failureSummary)]), [], `${lang} ${name}`);
    if (process.env.SCREENSHOTS) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path:join(process.env.SCREENSHOTS, `${lang}-${width}-${name}.png`), fullPage:name === "home"});
    }
  };
  await page.goto(origin + (lang === "ro" ? "" : "/" + lang) + "/account");
  await check("register");
  await page.fill("#reg-password", "short");
  await send("register").click();
  assert.equal(await page.locator("#reg-password").getAttribute("aria-invalid"), "true");
  await page.fill("#reg-name", "Ана <i>");
  await page.fill("#reg-password", "first password");
  await page.check("#reg-agree");
  await send("register").click();
  await check("saved");
  const code = await view("saved").locator("[data-out=code]").textContent();
  const recovery = await view("saved").locator("[data-out=recovery]").textContent();
  const [card] = await Promise.all([page.waitForEvent("download"), page.click("[data-do=card]")]);
  const text = readFileSync(await card.path(), "utf8");
  assert.ok(text.includes(code) && text.includes(recovery));
  await page.check("#saved-check");
  await view("saved").locator("[type=submit]").click();
  await check("home");
  assert.ok((await view("home").locator("h2").first().textContent()).includes("<i>"), "a name is shown as text");
  await page.reload();
  await view("home").waitFor();
  await page.locator("[data-form=name]").evaluate(form => { form.closest("details").open = true; });
  await page.fill("#set-name", "Ана");
  await page.click("[data-form=name] [type=submit]");
  await page.locator("[data-form=name] .is-good").waitFor();
  await page.locator("[data-form=password]").evaluate(form => { form.closest("details").open = true; });
  await page.fill("#set-password", "first password");
  await page.fill("#set-next", "second password");
  await page.click("[data-form=password] [type=submit]");
  await page.locator("[data-form=password] .is-good").waitFor();
  await page.click("[data-do=logout]");
  await check("login");
  await page.fill("#log-code", code);
  await page.fill("#log-password", "first password");
  await send("login").click();
  await view("login").locator(".ac-message:visible").waitFor();
  // Typed by hand: small letters, no dashes, Cyrillic look-alikes.
  await page.fill("#log-code", code.toLowerCase().replaceAll("-", " ").replaceAll("a", "а").replaceAll("0", "о"));
  await page.fill("#log-password", "second password");
  await send("login").click();
  await view("home").waitFor();
  await page.click("[data-do=logout]");
  await page.click("[data-go=recover] >> visible=true");
  await check("recover");
  const reset = async password => {
    await page.fill("#rec-code", code);
    await page.fill("#rec-key", recovery);
    await page.fill("#rec-password", password);
    await send("recover").click();
  };
  await reset("third password");
  await view("saved").waitFor();
  assert.notEqual(await view("saved").locator("[data-out=recovery]").textContent(), recovery, "the recovery key is replaced");
  await page.check("#saved-check");
  await view("saved").locator("[type=submit]").click();
  await view("home").waitFor();
  await page.click("[data-do=logout]");
  await page.click("[data-go=recover] >> visible=true");
  await reset("fourth password");
  await view("recover").locator(".ac-message:visible").waitFor();
  await page.click("[data-view=recover] [data-go=login]");
  await page.fill("#log-code", code);
  await page.fill("#log-password", "third password");
  await send("login").click();
  await view("home").waitFor();
  await page.locator("[data-form=delete]").evaluate(form => { form.closest("details").open = true; });
  await page.fill("#del-password", "third password");
  await page.click("[data-form=delete] [type=submit]");
  await view("register").waitFor();
  assert.deepEqual([count("accounts"), count("sessions")], [0, 0]);
  assert.deepEqual(errors, []);
  await context.close();
}

const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {});
try {
  await checkApi();
  for (const [lang, width] of [["ro", 320], ["ru", 390], ["ru", 1280], ["en", 768]]) await checkBrowser(browser, lang, width);
  // Without a database the page says so and still gives the phone number.
  delete env.ACCOUNTS;
  const page = await browser.newPage();
  await page.goto(origin + "/account");
  await page.locator("[data-view=closed]").waitFor();
  console.log("Account checks passed");
} finally {
  await browser.close();
  server.close();
}
