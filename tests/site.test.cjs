const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const workPages=fs.readdirSync(path.join(root,'poems'),{withFileTypes:true}).filter(entry=>entry.isDirectory()).map(entry=>'poems/'+entry.name+'/index.html');
const pages=['index.html','3d/index.html','poems/index.html',...workPages];

test('every page script parses, and local assets and anchor destinations exist',()=>{
  for(const file of pages){
    const html = read(file);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length,new Set(ids).size,`duplicate IDs in ${file}`);
    for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
      if(m[1].includes('application/ld+json'))JSON.parse(m[2]);
      else new vm.Script(m[2]);
    }
    for(const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
      if(/^(?:https?:|data:|blob:)/.test(m[1]))continue;
      const target = path.resolve(root,path.dirname(file),m[1].split(/[?#]/)[0]);
      assert.ok(fs.existsSync(target),`missing ${m[1]} in ${file}`);
    }
    for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),`missing #${m[1]} in ${file}`);
  }
  for(const file of ['assets/exhibition.js','3d/text.js','3d/hall.js','3d/data.js'])new vm.Script(read(file));
});

test('all 20 discoverable pages have distinct titles, self canonicals, structured data and sharing images',()=>{
  assert.equal(pages.length,20);
  const titles=new Set(),urls=new Set();
  for(const file of pages){
    const html=read(file);
    const title=html.match(/<title>([^<]+)<\/title>/)[1];
    const canonical=html.match(/rel="canonical" href="([^"]+)"/)[1];
    const expected='https://qqxhb.github.io/dongpo-exhibition/'+file.replace(/index\.html$/,'');
    assert.equal(canonical,expected);
    assert.ok(!titles.has(title),`duplicate title in ${file}`);titles.add(title);
    urls.add(canonical);
    assert.match(html,/<meta name="description" content="[^"]+">/);
    assert.match(html,/max-image-preview:large/);
    assert.match(html,/<script type="application\/ld\+json">/);
    assert.match(html,/name="twitter:card" content="summary_large_image"/);
    const image=html.match(/property="og:image" content="([^"]+)"/)[1];
    assert.ok(fs.existsSync(path.join(root,image.replace('https://qqxhb.github.io/dongpo-exhibition/',''))));
  }
  const sitemap=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  assert.equal(sitemap.length,20);
  assert.deepEqual(new Set(sitemap),urls);
});

test('generated reading pages preserve every complete original and its author without client-side rendering',()=>{
  const context={window:{}};vm.runInNewContext(read('3d/data.js'),context);
  const exhibits=context.window.HALL_DATA.exhibits;
  assert.equal(workPages.length,exhibits.length);
  for(const item of exhibits){
    // Match by structured work text, avoiding ambiguity between titles and subtitles.
    const matched=workPages.map(file=>({file,html:read(file)})).find(({html})=>{
      const data=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
      return data['@graph'].some(entity=>entity['@type']==='CreativeWork' && entity.text===item.lines.join('\n'));
    });
    assert.ok(matched,`missing static text for ${item.title}`);
    const article=matched.html.match(/<div class="work-text[^"]*">([\s\S]*?)<aside/)[1];
    for(const line of item.lines.filter(Boolean))assert.ok(article.includes(line),`missing verse in ${matched.file}`);
    assert.ok(matched.html.includes(item.note),`missing context in ${matched.file}`);
    assert.match(matched.html,/<h1>[^<]+<\/h1>/);
  }
});

test('the reading and 3D exhibitions preserve the same 17 complete texts',()=>{
  const context={window:{}};vm.runInNewContext(read('3d/data.js'),context);
  const exhibits=context.window.HALL_DATA.exhibits;
  const html=read('index.html');
  assert.equal(exhibits.length,17);
  const withoutSpace=s=>s.replace(/\s|<[^>]*>/g,'');
  const content=withoutSpace(html);
  for(const item of exhibits){
    assert.ok(content.includes(withoutSpace(item.title)),`missing title ${item.title}`);
    for(const line of item.lines.filter(Boolean))assert.ok(content.includes(withoutSpace(line)),`missing verse in ${item.title}: ${line}`);
  }
});
