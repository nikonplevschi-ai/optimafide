const assert = require("node:assert/strict");
const fs = require("node:fs");
const {chromium, firefox, webkit} = require("playwright");

async function checkPage(browser, lang, center) {
  const route = "/" + (lang === "ro" ? "" : lang + "/") + (center ? "center/" : "");
  const page = await browser.newPage({reducedMotion:"reduce"});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto("http://127.0.0.1:8080" + route);
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    for (const width of [320,360,375,390,412,430,768,1280,1440,1920]) {
      await page.setViewportSize({width,height:850});
      assert.ok(await page.locator("h1").isVisible());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.evaluate(fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"));
    const result = await page.evaluate(() => axe.run(document, {runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}}));
    const failures = result.violations.filter(v => ["critical","serious"].includes(v.impact));
    assert.deepEqual(failures.map(v => ({rule:v.id, elements:v.nodes.map(n=>n.target)})), [], route + " " + browser.browserType().name() + ": " + JSON.stringify(failures.map(v=>v.nodes.map(n=>[n.target,n.failureSummary]))));
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

async function main() {
  for (const engine of [chromium,firefox,webkit]) {
    const browser = await engine.launch();
    try {
      for (const lang of ["ro","ru","en"])
        for (const center of [false,true]) await checkPage(browser,lang,center);
    } finally { await browser.close(); }
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
