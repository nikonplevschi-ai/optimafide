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

// The golden ray crosses the main heading, moves, and leaves nothing behind.
async function checkRay(browser, route) {
  const page = await browser.newPage({viewport:{width:1280,height:850}});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const name = route + " " + browser.browserType().name();
  try {
    await page.goto("http://127.0.0.1:8080" + route);
    await page.waitForSelector("h1 of-ray", {state:"attached",timeout:15000});
    // Positions are sampled frame by frame inside the page until the ray is gone.
    const first = await page.evaluate(async () => {
      const el = document.querySelector("h1 of-ray"), style = getComputedStyle(el), seen = new Set();
      const result = {clip:style.backgroundClip || style.webkitBackgroundClip,image:style.backgroundImage,fill:style.webkitTextFillColor};
      const end = performance.now() + 10000;
      while (el.isConnected && performance.now() < end) {
        seen.add(style.backgroundPositionX);
        await new Promise(next => requestAnimationFrame(next));
      }
      return {...result,positions:seen.size,sample:[...seen].slice(0,5)};
    });
    assert.equal(first.clip, "text", name);
    assert.match(first.image, /linear-gradient/, name);
    assert.match(first.fill, /^(transparent|rgba\(0, 0, 0, 0\))$/, name);
    assert.ok(first.positions > 5, name + ": the ray does not move " + JSON.stringify(first.sample));
    // The ray comes back after its pause. Compared at the same moment, so a web font that arrives late is not mistaken for the ray.
    await page.waitForSelector("h1 of-ray", {state:"attached",timeout:15000});
    const sizes = await page.evaluate(() => {
      const h = document.querySelector("h1"), copy = h.querySelector("of-ray");
      const size = () => [h.offsetWidth,h.offsetHeight];
      const during = size();
      copy.style.setProperty("display", "none", "important");
      const without = size();
      copy.style.removeProperty("display");
      return {during,without};
    });
    assert.deepEqual(sizes.during, sizes.without, name + ": the heading changed size");
    await page.waitForFunction(() => !document.querySelector("h1 of-ray"), null, {timeout:15000});
    assert.deepEqual(errors, [], name);
  } finally { await page.close(); }
}

async function main() {
  for (const engine of [chromium,firefox,webkit]) {
    const browser = await engine.launch();
    try {
      for (const lang of ["ro","ru","en"])
        for (const center of [false,true]) await checkPage(browser,lang,center);
      for (const route of ["/","/ru/center/"]) await checkRay(browser,route);
    } finally { await browser.close(); }
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
