/* Run with Playwright available: node tests/browser-smoke.cjs
   Uses installed Google Chrome on macOS, or Playwright's Chromium elsewhere. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const out = process.env.DONGPO_ARTIFACTS || path.join(os.tmpdir(), 'dongpo-review');
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.xml':'application/xml'};
const server = http.createServer((req,res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(root + path.sep)) {res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream');res.end(data);});
});
let browser;
const pause = page => page.waitForTimeout(260);
async function check(name, fn) {await fn();console.log('PASS ' + name);}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  const installedChrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  browser=await chromium.launch({headless:true,...(fs.existsSync(installedChrome)?{executablePath:installedChrome}:{}),args:['--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await check('real preview image loads and leads to the 3D hall',async()=>{
    const preview=page.locator('.hall-preview img');
    await preview.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>{const img=document.querySelector('.hall-preview img');return img.complete&&img.naturalWidth===1200;});
    assert.match(await preview.getAttribute('alt'),/3D/);
    assert.equal(await page.locator('.hall-preview a').getAttribute('href'),'3d/');
    await page.goto(url);
  });
  await check('desktop entrance, 17 works and complete search',async()=>{
    assert.equal(await page.locator('.hero-title span').first().evaluate(el=>getComputedStyle(el).opacity),'1');
    await page.screenshot({path:path.join(out,'desktop.png'),fullPage:false});
    await page.locator('#menuBtn').click();
    assert.equal(await page.locator('.work-result').count(),17);
    await page.locator('#workSearch').fill('一蓑烟雨');
    assert.equal(await page.locator('.work-result').count(),1);
    assert.match(await page.locator('.work-result').innerText(),/莫听穿林打叶声/);
    await page.locator('#workSearch').fill('水调歌头');
    assert.equal(await page.locator('.work-result').count(),1);
    await page.locator('#workSearch').fill('不存在的诗句');
    assert.equal(await page.locator('#searchEmpty').isVisible(),true);
    await page.locator('#showAllWorks').click();
    assert.equal(await page.locator('.work-result').count(),17);
    await page.locator('#workSearch').fill('记承天寺');
    await page.locator('.work-result').click();await pause(page);
    assert.equal(await page.locator('#menu').getAttribute('aria-hidden'),'true');
    assert.match(page.url(),/#work-12$/);
    assert.equal(await page.locator('#readingBar').evaluate(el=>el.classList.contains('visible')),true);
  });
  await check('keyboard focus and modal dismissal',async()=>{
    await page.locator('#readingCatalog').click();
    assert.equal(await page.locator('#workSearch').evaluate(el=>el===document.activeElement),true);
    assert.equal(await page.locator('main').evaluate(el=>el.inert),true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#menu').getAttribute('aria-hidden'),'true');
    assert.equal(await page.locator('main').evaluate(el=>el.inert),false);
  });
  await check('font, layout and explicit resume survive reload',async()=>{
    await page.locator('#fontLarger').click();
    assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('read-horizontal')),true);
    await page.waitForTimeout(450);
    await page.goto(url);
    assert.equal(await page.locator('#resumeLink').isVisible(),true);
    assert.equal(await page.evaluate(()=>scrollY),0);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--read-size')),'22px');
    await page.locator('#resumeLink').click();await pause(page);
    assert.ok(await page.evaluate(()=>scrollY)>1000);
  });
  await check('quiz results, nested poster and one Escape per layer',async()=>{
    await page.locator('#askStart').click();
    await page.locator('[data-act=start]').click();
    for(let i=0;i<4;i++)await page.locator('.quiz-opt').first().click();
    assert.equal(await page.locator('.quiz-picks li').count(),4);
    await page.locator('[data-act=poster]').click();
    await page.waitForFunction(()=>!document.getElementById('shareImg').hidden);
    assert.equal(await page.locator('#quiz').evaluate(el=>el.inert),true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#share').getAttribute('aria-hidden'),'true');
    assert.equal(await page.locator('#quiz').getAttribute('aria-hidden'),'false');
    assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('lock')),true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#quiz').getAttribute('aria-hidden'),'true');
  });
  await check('mobile widths, search, font controls and readable prose',async()=>{
    for(const width of [375,390,768]){
      await page.setViewportSize({width,height:844});await page.goto(url);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow at ${width}`);
      await page.screenshot({path:path.join(out,`mobile-${width}.png`)});
      await page.locator('#menuBtn').click();
      await page.locator('#workSearch').fill('清风徐来');
      assert.equal(await page.locator('.work-result').count(),1);
      await page.locator('.work-result').click();await pause(page);
      assert.equal(await page.locator('.fu-text').evaluate(el=>getComputedStyle(el).writingMode),'horizontal-tb');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`reading overflow at ${width}`);
      assert.equal(await page.locator('#fontLarger').isVisible(),true);
    }
  });
  await check('storage denial does not break navigation',async()=>{
    const locked=await context.newPage();
    await locked.addInitScript(()=>{Storage.prototype.getItem=()=>{throw new Error('denied');};Storage.prototype.setItem=()=>{throw new Error('denied');};});
    await locked.goto(url);await locked.locator('#menuBtn').click();
    assert.equal(await locked.locator('.work-result').count(),17);await locked.close();
  });
  await check('single prose and complete 17-work exhibition export',async()=>{
    await page.locator('[data-poster=prose]').first().click();
    await page.waitForFunction(()=>!document.getElementById('shareImg').hidden);
    assert.equal(await page.locator('#shareSave').isDisabled(),false);
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{
      window.exportedText=[];
      const original=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(t,...args){window.exportedText.push(t);return original.call(this,t,...args);};
    });
    await page.locator('#shareAll').click();
    await page.waitForFunction(()=>!document.getElementById('shareImg').hidden);
    assert.match(await page.locator('#shareScope').textContent(),/17 篇/);
    const exported=await page.evaluate(()=>exportedText.join(''));
    assert.match(exported,/前赤壁赋/);assert.match(exported,/记承天寺夜游/);
    await page.keyboard.press('Escape');
  });
  await check('text-only route never requests Three.js or hall engine; all 17 works navigable',async()=>{
    const requests=[];const flat=await context.newPage();flat.on('request',r=>requests.push(r.url()));
    await flat.goto(url+'/3d/?view=text#e07');
    assert.match(await flat.locator('.fa-title').innerText(),/莫听穿林打叶声/);
    assert.equal(await flat.locator('.flat-link').count(),17);
    assert.equal(requests.some(r=>/three\.min\.js|hall\.js/.test(r)),false);
    await flat.locator('[data-flat-step="1"]').click();
    assert.match(await flat.locator('.fa-title').innerText(),/黄州寒食/);
    await flat.locator('.flat-link').last().click();
    assert.equal(await flat.locator('[data-flat-step="1"]').isDisabled(),true);
    await flat.screenshot({path:path.join(out,'text-reading.png')});await flat.close();
  });
  await check('failed WebGL falls back to working text, including pagination',async()=>{
    const flat=await context.newPage();
    await flat.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(/webgl/.test(type))return null;return original.call(this,type,...args);};});
    await flat.goto(url+'/3d/');await flat.locator('#btnEnter').click();
    await flat.waitForFunction(()=>document.body.classList.contains('is-flat'));
    assert.equal(await flat.locator('#fallbackTip').isVisible(),true);
    await flat.locator('[data-flat-step="1"]').click();
    assert.match(await flat.locator('.fa-title').innerText(),/六月二十七日/);await flat.close();
  });
  await check('3D lazy entry, switching to text and back',async()=>{
    const hall=await context.newPage();const hallErrors=[];hall.on('pageerror',e=>hallErrors.push(e.message));
    await hall.goto(url+'/3d/');
    assert.equal(await hall.evaluate(()=>typeof THREE),'undefined');
    await hall.locator('#btnEnter').click();
    await hall.waitForFunction(()=>window.HALL && document.getElementById('start').classList.contains('gone'));
    assert.equal(await hall.evaluate(()=>HALL.state().flat),false);
    await hall.locator('#btnText').click();
    assert.equal(await hall.evaluate(()=>HALL.state().flat),true);
    assert.equal(new URL(hall.url()).searchParams.get('view'),'text');
    await hall.locator('[data-flat-step="1"]').click();
    assert.equal(new URL(hall.url()).hash,'#e02');
    await hall.locator('#btnEnter3D').click();
    assert.equal(await hall.evaluate(()=>HALL.state().flat),false);
    assert.equal(new URL(hall.url()).searchParams.has('view'),false);
    await hall.locator('#btnText').click();
    await hall.reload();
    assert.match(await hall.locator('.fa-title').innerText(),/六月二十七日/);
    await hall.locator('#btnEnter3D').click();
    await hall.waitForFunction(()=>window.HALL && !HALL.state().flat);
    await hall.locator('#btnText').click();
    assert.match(await hall.locator('.fa-title').innerText(),/六月二十七日/);
    assert.deepEqual(hallErrors,[]);await hall.close();
  });
  await check('choosing text while 3D is loading preserves the visitor choice',async()=>{
    const slow=await context.newPage();
    await slow.route('**/vendor/three.min.js',async route=>{await new Promise(r=>setTimeout(r,600));await route.continue();});
    await slow.goto(url+'/3d/');await slow.locator('#btnEnter').click();await slow.locator('#btnFlat').click();
    await slow.waitForFunction(()=>window.HALL);
    await slow.waitForTimeout(100);
    assert.equal(await slow.evaluate(()=>HALL.state().flat),true);await slow.close();
  });
  await check('animated quiz ignores rapid repeated input',async()=>{
    const animated=await browser.newContext({reducedMotion:'no-preference'});
    const quiz=await animated.newPage();await quiz.goto(url);await quiz.locator('#askStart').click();
    await quiz.locator('[data-act=start]').click();await quiz.waitForTimeout(220);
    await quiz.locator('.quiz-opt').first().evaluate(el=>{el.click();el.click();el.click();});
    await quiz.waitForTimeout(220);
    assert.match(await quiz.locator('.quiz-bar').innerText(),/二/);
    await animated.close();
  });
  await check('all 17 reading pages are usable without JavaScript',async()=>{
    const staticContext=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
    const reader=await staticContext.newPage();
    await reader.goto(url+'/poems/');
    const links=await reader.locator('.work-card').evaluateAll(items=>items.map(a=>a.getAttribute('href')));
    assert.equal(links.length,17);
    for(const link of links){
      const response=await reader.goto(url+'/poems/'+link);
      assert.equal(response.status(),200);
      assert.equal(await reader.locator('h1').count(),1);
      assert.ok((await reader.locator('.work-text').innerText()).length>20);
      assert.ok(await reader.locator('.work-context').isVisible());
      assert.equal(await reader.locator('meta[property="og:image"]').count(),1);
      assert.ok(await reader.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile reading overflow: '+link);
    }
    await reader.goto(url+'/poems/ding-feng-bo/');
    await reader.screenshot({path:path.join(out,'poem-mobile.png')});
    await reader.setViewportSize({width:1440,height:1000});
    await reader.reload();
    await reader.waitForTimeout(100);
    await reader.screenshot({path:path.join(out,'poem-desktop.png')});
    await staticContext.close();
  });
  assert.deepEqual(errors,[]);
  console.log('Screenshots: '+out);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
