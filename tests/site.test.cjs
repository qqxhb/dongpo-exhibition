const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');

test('every page script parses, and local assets and anchor destinations exist',()=>{
  for(const file of ['index.html','3d/index.html']){
    const html = read(file);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length,new Set(ids).size,`duplicate IDs in ${file}`);
    for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
    for(const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
      if(/^(?:https?:|data:|blob:)/.test(m[1]))continue;
      const target = path.resolve(root,path.dirname(file),m[1]);
      assert.ok(fs.existsSync(target),`missing ${m[1]} in ${file}`);
    }
    for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),`missing #${m[1]} in ${file}`);
  }
  for(const file of ['assets/exhibition.js','3d/text.js','3d/hall.js','3d/data.js'])new vm.Script(read(file));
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
