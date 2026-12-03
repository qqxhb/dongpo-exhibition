/* Generate committed, crawlable reading pages from the existing exhibition texts.
   Run after editing 3d/data.js. No build or JavaScript is needed by visitors. */
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const base='https://qqxhb.github.io/dongpo-exhibition/';
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'3d/data.js'),'utf8'),context);
const {chapters,exhibits}=context.window.HALL_DATA;
const slugs=['mian-chi-huai-jiu','wang-hu-lou-zui-shu','yin-hu-shang-chu-qing-hou-yu','jiang-cheng-zi','shui-diao-ge-tou','bu-suan-zi','ding-feng-bo','han-shi-shi-tie','nian-nu-jiao-chi-bi-huai-gu','qian-chi-bi-fu','lin-jiang-xian','ji-cheng-tian-si-ye-you','ti-xi-lin-bi','zeng-liu-jing-wen','shi-li-zhi','ye-du-hai','zi-ti-jin-shan-hua-xiang'];
if(slugs.length!==exhibits.length)throw new Error('Every work needs a permanent reading URL.');
const slugById=new Map(slugs.map((slug,index)=>['e'+String(index+1).padStart(2,'0'),slug]));
const slugOf=item=>slugById.get(item.id);
if(exhibits.some(item=>!slugOf(item)))throw new Error('New exhibit IDs must be assigned permanent URL slugs.');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=value=>JSON.stringify(value,null,2).replace(/</g,'\\u003c');
const fullTitle=item=>item.subtitle?(/^词/.test(item.kind)?item.subtitle+'·'+item.title:item.title+'（'+item.subtitle+'）'):item.title;
const urlOf=item=>base+'poems/'+slugOf(item)+'/';
const write=(file,value)=>{const target=path.join(root,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,value);};
function metadata({title,description,url,prefix,schema,image='assets/images/dongpo-exhibition-cover.jpg'}){
  return `<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
<link rel="sitemap" type="application/xml" href="${prefix}sitemap.xml">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="东坡 · 苏轼诗词展">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${base+image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="${image.includes('3d-hall')?'675':'630'}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="${image.includes('3d-hall')?'东坡诗词 3D 展厅实景：环绕展墙、中央诗碑与月色':'东坡苏轼诗词线上展览，山水月色与一蓑烟雨任平生'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escape(title)}">
<meta name="twitter:description" content="${escape(description)}">
<meta name="twitter:image" content="${base+image}">
<meta name="twitter:image:alt" content="东坡 · 苏轼诗词线上展览">
<script type="application/ld+json">${json(schema)}</script>`;
}
const workList=exhibits.map((item,index)=>({'@type':'ListItem',position:index+1,url:urlOf(item),name:fullTitle(item)}));
const website={'@type':'WebSite','@id':base+'#website',url:base,name:'东坡 · 苏轼诗词展',inLanguage:'zh-CN'};
const collection=(url,name)=>({'@context':'https://schema.org','@type':'CollectionPage',url,name,inLanguage:'zh-CN',isPartOf:{'@id':base+'#website'},mainEntity:{'@type':'ItemList',numberOfItems:17,itemListElement:workList}});
function replaceHead(file,values){
  const target=path.join(root,file);
  let html=fs.readFileSync(target,'utf8');
  const block='<!-- discovery:start -->\n'+metadata(values)+'\n<!-- discovery:end -->';
  if(html.includes('<!-- discovery:start -->'))html=html.replace(/<!-- discovery:start -->[\s\S]*?<!-- discovery:end -->/,block);
  else html=html.replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/,block);
  fs.writeFileSync(target,html);
}
replaceHead('index.html',{
  title:'东坡 · 苏轼诗词展｜17 篇诗文与 3D 线上展厅',
  description:'从《定风波》《水调歌头》到《赤壁赋》，循着 17 篇诗文走近苏东坡的一生。读原文与创作背景，漫游 3D 展厅，再借四句东坡留给此刻的自己。',url:base,prefix:'',
  schema:{'@context':'https://schema.org','@graph':[website,{'@type':'CollectionPage','@id':base+'#exhibition',url:base,name:'东坡 · 苏轼诗词展',inLanguage:'zh-CN',isPartOf:{'@id':base+'#website'},primaryImageOfPage:{'@type':'ImageObject',url:base+'assets/images/dongpo-3d-hall.jpg',width:1200,height:675},mainEntity:{'@type':'ItemList',numberOfItems:17,itemListElement:workList}}]}
});
replaceHead('3d/index.html',{
  title:'东坡 3D 展厅｜走进苏轼的山水与月色',
  description:'走进可自由漫游的苏轼诗词 3D 展厅，靠近展品阅读 17 篇诗文与创作背景。支持键盘与触屏操作，也可一键切换纯文字阅读。',url:base+'3d/',prefix:'../',image:'assets/images/dongpo-3d-hall.jpg',
  schema:{'@context':'https://schema.org','@type':'WebPage',name:'东坡 3D 诗词展厅',url:base+'3d/',inLanguage:'zh-CN',isPartOf:{'@id':base+'#website'},image:base+'assets/images/dongpo-3d-hall.jpg'}
});
function page({title,description,url,prefix,schema,body}){
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${metadata({title,description,url,prefix,schema})}
<meta name="theme-color" content="#0b1411"><link rel="stylesheet" href="${prefix}assets/reading-page.css"></head>
<body><a class="skip" href="#reading">跳到正文</a><header class="reading-header"><a class="reading-brand" href="${prefix}"><span aria-hidden="true">東坡</span>苏轼诗词展</a><nav aria-label="主导航"><a href="${prefix}poems/">作品目录</a><a href="${prefix}3d/">3D 展厅</a></nav></header>
${body}
<footer><p>东坡 · 苏轼诗词展</p><p>诗文录自通行本，个别字句存在版本差异。</p><nav aria-label="页尾导航"><a href="${prefix}">完整观展</a><a href="${prefix}poems/">全部作品</a><a href="${prefix}sitemap.xml">站点地图</a></nav></footer></body></html>\n`;
}
for(const [index,item] of exhibits.entries()){
  const title=fullTitle(item);
  const chapter=chapters.find(c=>c.id===item.chapter);
  const description='苏轼《'+title+'》原文与创作背景。'+item.snippet.join('')+'写于'+item.year+'年，'+item.place+'。在东坡诗词展中继续了解这段人生。';
  const url=urlOf(item);
  const anchor=index===16?'coda':'work-'+String(index+1).padStart(2,'0');
  const siblings=[exhibits[index-1],exhibits[index+1]];
  const schema={'@context':'https://schema.org','@graph':[
    {'@type':'WebPage','@id':url,url,name:'苏轼《'+title+'》原文与创作背景',inLanguage:'zh-CN',isPartOf:{'@id':base+'#website'},mainEntity:{'@id':url+'#work'}},
    {'@type':'CreativeWork','@id':url+'#work',name:title,author:{'@type':'Person',name:'苏轼',alternateName:'苏东坡'},inLanguage:'zh-CN',genre:item.kind,temporalCoverage:item.year,text:item.lines.join('\n'),url},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'东坡诗词展',item:base},{'@type':'ListItem',position:2,name:'作品目录',item:base+'poems/'},{'@type':'ListItem',position:3,name:title,item:url}]}
  ]};
  const body=`<main id="reading"><nav class="breadcrumbs" aria-label="当前位置"><a href="../../">东坡诗词展</a><span>/</span><a href="../">作品目录</a><span>/</span><span>${escape(title)}</span></nav>
    <article class="single-work"><header class="work-heading"><p class="eyebrow">${escape(chapter.name)} · ${escape(item.kind)}</p><h1>${escape(title)}</h1><p class="byline">苏轼 · ${escape(item.era)}（${escape(item.year)}）· ${escape(item.place)}</p></header>
    <div class="work-text${/^文/.test(item.kind)?' prose':''}">${item.lines.map(line=>line?'<p>'+escape(line)+'</p>':'<div class="stanza-break" aria-hidden="true"></div>').join('\n')}</div>
    <aside class="work-context" aria-labelledby="context-title"><h2 id="context-title">写在怎样的人生里</h2><p>${escape(item.note)}</p><a href="../../#${anchor}">回到「${escape(chapter.name)}」这一幕</a></aside></article>
    <section class="reading-invitation" aria-labelledby="invitation-title"><p class="eyebrow">从一首诗，走进一个人</p><h2 id="invitation-title">他把人生的起落，写成了诗。</h2><p>还有 ${exhibits.length-1} 篇诗文，连起从眉山到儋州的路。留一点时间，慢慢看。</p><div class="actions"><a class="button solid" href="../../">进入完整诗词展</a><a class="button" href="../../3d/?view=text#${item.id}">在文字展厅读这一篇</a></div></section>
    <nav class="neighbor-works" aria-label="相邻作品">${siblings.map((neighbor,i)=>neighbor?`<a href="../${slugOf(neighbor)}/"><small>${i?'下一篇':'上一篇'}</small><span>${escape(fullTitle(neighbor))}</span></a>`:'<span></span>').join('')}</nav></main>`;
  write('poems/'+slugOf(item)+'/index.html',page({title:'苏轼《'+title+'》原文与创作背景｜东坡诗词展',description,url,prefix:'../../',schema,body}));
}
const catalogBody=`<main id="reading"><section class="catalog-intro"><p class="eyebrow">东坡 · 十七篇诗文</p><h1>从一句熟悉的诗，<br>走近苏东坡。</h1><p>读西湖的雨、密州的月、黄州的风。这里有原文，也有诗句背后的那段人生。</p><a class="button solid" href="../">沿着六幕人生完整观展</a></section>
  <nav class="chapter-links" aria-label="按章节选读">${chapters.map(ch=>'<a href="#'+ch.id+'">'+escape(ch.name)+'</a>').join('')}</nav>
  ${chapters.map(ch=>`<section class="catalog-chapter" id="${ch.id}"><header><h2>${escape(ch.name)}</h2><p>${escape(ch.years)}</p></header><div class="work-cards">${exhibits.filter(item=>item.chapter===ch.id).map(item=>`<a class="work-card" href="${slugOf(item)}/"><small>${escape(item.kind)} · ${escape(item.year)} · ${escape(item.place)}</small><h3>${escape(fullTitle(item))}</h3><p>${escape(item.snippet[0])}</p><span>读原文与创作背景</span></a>`).join('')}</div></section>`).join('')}</main>`;
write('poems/index.html',page({title:'苏轼诗词作品目录｜17 篇原文与创作背景 · 东坡诗词展',description:'按雪泥、湖山、赤壁、庐山、岭南与归六幕选读苏轼的 17 篇诗词文章。《定风波》《水调歌头》《前赤壁赋》等作品的原文与创作背景，可直接阅读和分享。',url:base+'poems/',prefix:'../',schema:collection(base+'poems/','苏轼诗词作品目录'),body:catalogBody}));
const pages=[{url:base,image:'assets/images/dongpo-exhibition-cover.jpg'},{url:base+'3d/',image:'assets/images/dongpo-3d-hall.jpg'},{url:base+'poems/'},...exhibits.map(item=>({url:urlOf(item)}))];
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+pages.map(({url,image})=>'  <url><loc>'+escape(url)+'</loc>'+(image?'<image:image><image:loc>'+base+image+'</image:loc></image:image>':'')+'</url>').join('\n')+'\n</urlset>\n');
console.log('Generated 17 reading pages, a catalog, metadata and a 20-URL sitemap.');
