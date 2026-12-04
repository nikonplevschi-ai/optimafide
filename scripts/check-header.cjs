const assert=require("node:assert/strict");
const { chromium }=require("playwright");
(async()=>{
  const browser=await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {});
  try {
    for(const locale of ["","ru/","en/"]) for(const section of ["","center/"]){
      const page=await browser.newPage();
      await page.goto((process.env.SITE_URL || "http://127.0.0.1:8080")+"/"+locale+section);
      await page.evaluate(()=>document.fonts.ready);
      for(const width of [1440,1600,1760,1920,2560,3440,3840]){
        await page.setViewportSize({width,height:900});
        await page.waitForFunction(()=>matchMedia("(min-width:90em)").matches);
        const boxes=await page.locator(".nav>.brand,.nav-links a,.header-phone,.lang-switch,.nav-actions>.btn").evaluateAll(items=>items.filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect().toJSON()));
        assert.ok(boxes.length>=8);
        if(section) assert.equal(await page.locator(".nav-links a[aria-current=page]").getAttribute("href"),"/"+locale+"center/");
        for(const [i,box] of boxes.entries()){
          assert.ok(Math.abs(box.y+box.height/2-boxes[0].y-boxes[0].height/2)<=3,"header row "+locale+width);
          assert.ok(box.left>=0 && box.right<=width && (!i || box.left>=boxes[i-1].right-1),"header overlap "+locale+width);
        }
      }
      await page.close();
    }
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
