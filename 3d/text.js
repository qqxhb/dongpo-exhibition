/* The text exhibition works before, and independently of, WebGL. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const data = window.HALL_DATA;
  if (!data) return;
  let ready = false, loading = false, failed = false, wants3D = false;
  let selected = data.exhibits.find(e => '#' + e.id === location.hash) || data.exhibits[0];
  const groups = new Map(data.chapters.map(c => [c.id, c]));
  const nav = $('flatNav');
  const article = $('flatArticle');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paragraph(className, value) {
    const p = document.createElement('p'); p.className = className; p.textContent = value; return p;
  }
  function select(item, focus = false) {
    selected = item;
    const chapter = groups.get(item.chapter);
    article.replaceChildren();
    const title = document.createElement('h2'); title.className = 'fa-title'; title.textContent = item.title;
    if (item.subtitle) { const sub = document.createElement('small'); sub.textContent = item.subtitle; title.append(sub); }
    const body = document.createElement('div'); body.className = 'fa-body' + (/^文/.test(item.kind) ? ' is-prose' : '');
    item.lines.forEach(line => body.append(paragraph('',line)));
    article.append(paragraph('fa-kicker', chapter.name + ' ／ ' + item.kind),title,paragraph('fa-meta',item.era + ' · ' + item.year + ' · ' + item.place),body,paragraph('fa-note',item.note));
    const controls = document.createElement('nav'); controls.className = 'flat-pagination'; controls.setAttribute('aria-label','作品翻页');
    const index = data.exhibits.indexOf(item);
    for (const [delta,label] of [[-1,'上一篇'],[1,'下一篇']]) {
      const button = document.createElement('button'); button.className = 'btn'; button.type = 'button'; button.dataset.flatStep = delta;
      button.textContent = label; button.disabled = !data.exhibits[index + delta]; controls.append(button);
    }
    const count = paragraph('flat-count',`${index+1} / ${data.exhibits.length}`); controls.insertBefore(count,controls.lastChild);
    article.append(controls);
    nav.querySelectorAll('.flat-link').forEach(button => {
      const current = button.dataset.id === item.id;
      button.classList.toggle('active',current);
      if (current) button.setAttribute('aria-current','true'); else button.removeAttribute('aria-current');
    });
    if (focus) {
      history.replaceState(null,'','#'+item.id);
      article.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
      article.tabIndex = -1; article.focus({preventScroll:true});
    }
  }
  function build() {
    nav.replaceChildren();
    data.chapters.forEach(chapter => {
      const group = document.createElement('div'); group.className = 'flat-chapter';
      const name = document.createElement('b'); name.textContent = chapter.name;
      const years = document.createElement('em'); years.textContent = chapter.years;
      group.append(name,years);
      data.exhibits.filter(e=>e.chapter===chapter.id).forEach(item => {
        const button = document.createElement('button'); button.type='button'; button.className='flat-link'; button.dataset.id=item.id;
        const label = document.createElement('span'); label.textContent = item.title + (item.subtitle ? ' · ' + item.subtitle : '');
        const no = document.createElement('i'); no.textContent = item.no; button.append(label,no);
        button.addEventListener('click',()=>select(item,true)); group.append(button);
      });
      nav.append(group);
    });
    select(selected);
  }
  function enterText() {
    document.body.classList.add('is-flat');
    $('flat').setAttribute('aria-hidden','false');
    $('flat').inert = false;
    $('start').classList.add('gone');
    $('start').inert = true;
    article.tabIndex = -1;
    article.focus({preventScroll:true});
    const url = new URL(location.href); url.searchParams.set('view','text');
    history.replaceState(null,'',url.pathname+url.search+url.hash);
  }
  function script(src) {
    return new Promise((resolve,reject) => {
      const el = document.createElement('script'); el.src=src; el.onload=resolve; el.onerror=()=>{el.remove();reject(new Error('load'));};document.head.append(el);
    });
  }
  async function loadHall(event) {
    if (ready) return;
    event.stopImmediatePropagation();
    if (loading || failed) return;
    loading = true;
    wants3D = true;
    const buttons = [$('btnEnter'),$('btnEnter3D')];
    buttons.forEach(b=>{b.disabled=true;b.setAttribute('aria-busy','true');});
    $('loadStatus').textContent='正在准备展厅，也可以先选择纯文字浏览。';
    try {
      if (!window.THREE) await script('vendor/three.min.js');
      await script('hall.js');
      if (!window.HALL || window.HALL_LOAD_ERROR) throw new Error('webgl');
      ready = true;
      buttons.forEach(b=>{b.disabled=false;});
      $('start').inert = true;
      $('flat').inert = true;
      nav.querySelector(`[data-id="${selected.id}"]`)?.click();
      // The engine now owns the original controls and movement lifecycle.
      if (wants3D) {
        $('btnEnter').click();
        const url = new URL(location.href);url.searchParams.delete('view');
        history.replaceState(null,'',url.pathname+url.search+url.hash);
      } else {
        $('btnFlat').click();
        nav.querySelector(`[data-id="${selected.id}"]`)?.click();
      }
    } catch {
      failed = true;
      $('fallbackTip').textContent='当前设备暂时无法打开 3D 展厅，已为你切换纯文字。十七篇诗文仍可完整阅读。';
      $('fallbackTip').hidden=false;
      buttons.forEach(b=>{b.textContent='3D 暂不可用';});
      build(); enterText();
    } finally {
      loading=false;
      buttons.forEach(b=>{b.disabled=failed;b.removeAttribute('aria-busy');});
    }
  }
  $('btnEnter').addEventListener('click',loadHall);
  $('btnEnter3D').addEventListener('click',loadHall);
  $('btnFlat').addEventListener('click',event=>{ wants3D=false; if (!ready) {event.stopImmediatePropagation();enterText();} });
  $('btnText').addEventListener('click',()=>{ if (ready) $('btnFlat').click(); else enterText(); });
  nav.addEventListener('click',event=>{
    const button = event.target.closest('.flat-link');
    if (button) selected = data.exhibits.find(item=>item.id===button.dataset.id) || selected;
  }, true);
  article.addEventListener('click',event=>{
    const button=event.target.closest('[data-flat-step]');if(!button)return;
    const active=nav.querySelector('[aria-current="true"], .active');
    const current=data.exhibits.findIndex(e=>e.id===active?.dataset.id);
    const next=data.exhibits[current+Number(button.dataset.flatStep)];
    if(next)nav.querySelector(`[data-id="${next.id}"]`).click();
  });
  $('flat').inert = true;
  build();
  if(new URLSearchParams(location.search).get('view')==='text')enterText();
})();
