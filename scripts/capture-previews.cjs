/* Regenerate real page previews and the sharing card. Requires Playwright and Chrome. */
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'assets','images');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end();return;}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(data);});
});
let browser;
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+server.address().port;
  const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  browser=await chromium.launch({headless:true,...(fs.existsSync(chrome)?{executablePath:chrome}:{}),args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await page.goto(base);await page.screenshot({path:path.join(output,'dongpo-exhibition-home.jpg'),type:'jpeg',quality:88});
  await page.setViewportSize({width:1200,height:675});await page.goto(base+'/3d/');await page.locator('#btnEnter').click();
  await page.waitForFunction(()=>window.HALL && !HALL.state().flat);
  await page.waitForTimeout(1400);
  await page.screenshot({path:path.join(output,'dongpo-3d-hall.jpg'),type:'jpeg',quality:90});
  const landscape=fs.readFileSync(path.join(root,'assets','landscape.svg')).toString('base64');
  const cover=await browser.newPage({viewport:{width:1200,height:630}});
  await cover.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0b1512;color:#eee8da;font-family:"Songti SC",STSong,serif}
    .art{position:absolute;right:-20px;top:0;width:780px;height:710px;background:url(data:image/svg+xml;base64,${landscape}) center/cover;mask-image:linear-gradient(90deg,transparent,#000 30%)}
    main{position:relative;padding:62px 70px}.label{font:15px "PingFang SC",sans-serif;letter-spacing:5px;color:#c7ac7c}.title{font-size:140px;letter-spacing:14px;line-height:1;margin:34px 0 22px}.seal{display:inline-block;vertical-align:middle;background:#a83a2c;color:#f5e9d0;font-size:24px;letter-spacing:1px;padding:12px 8px;writing-mode:vertical-rl;transform:rotate(-4deg)}
    h2{font-size:29px;font-weight:400;letter-spacing:8px;margin:0 0 24px}p{font-size:21px;line-height:1.8;letter-spacing:2px;color:#cfc8b8;margin:0}.foot{position:absolute;left:70px;bottom:42px;width:1060px;border-top:1px solid #c7ac7c40;padding-top:20px;font:15px "PingFang SC",sans-serif;letter-spacing:3px;color:#c7ac7c}.foot span{float:right;color:#bfc2b9;letter-spacing:1px}
    </style><div class="art"></div><main><div class="label">苏轼诗词线上展览 · 1037—1101</div><div class="title">东坡 <b class="seal">東坡</b></div><h2>一蓑烟雨任平生</h2><p>十七篇诗文，六幕人生。<br>读他的诗，也在诗里遇见自己。</p></main><div class="foot">诗词阅读 · 3D 漫游 · 东坡四问<span>qqxhb.github.io/dongpo-exhibition</span></div></html>`);
  await cover.screenshot({path:path.join(output,'dongpo-exhibition-cover.jpg'),type:'jpeg',quality:90});
  console.log('Saved homepage, real 3D hall and 1200 × 630 sharing card to assets/images/');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
