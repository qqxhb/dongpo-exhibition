/* No dependencies. Index the displayed text, so search cannot drift from the exhibition. */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const text = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  const storage = {
    get(key) { try { return JSON.parse(localStorage.getItem('dongpo:' + key)); } catch { return null; } },
    set(key, value) { try { localStorage.setItem('dongpo:' + key, JSON.stringify(value)); } catch { /* Reading works without storage. */ } }
  };
  const chapterNames = {prologue:'序 · 雪泥',ch1:'湖山',ch2:'赤壁',ch3:'庐山',ch4:'岭南',coda:'终 · 归'};
  const works = $$('article.poem, article.prose, section.relic, section.coda').map((el, index) => {
    // Existing work anchors remain valid in shared links and saved reading positions.
    if (!el.id) el.id = 'work-' + String(index + 1).padStart(2, '0');
    const chapter = el.closest('[data-chapter]');
    const titleEl = $('.poem-title', el);
    const title = titleEl ? text(titleEl).replace(/\s+/g, ' ') : '自题金山画像';
    const verseEl = $('.verse, .fu-text, .ji-text, .relic-verse, .coda-poem', el);
    const lines = $$('p', verseEl || el).map(text).filter(Boolean);
    const metaEl = $('.poem-kicker, .coda-kicker', el);
    const meta = metaEl?.matches('.poem-kicker') ? $$('span', metaEl).map(text).join(' · ') : text(metaEl);
    const item = {id:el.id, el, title, lines, meta, chapter:chapterNames[chapter?.id] || '东坡'};
    item.search = [title, meta, ...lines].join('').replace(/\s+/g, '').toLowerCase();
    return item;
  });
  const search = $('#workSearch');
  const results = $('#workResults');
  const normalize = value => value.replace(/[\s，。！？、；：·《》“”「」]/g, '').toLowerCase();
  function renderSearch() {
    const query = normalize(search.value);
    const matched = works.filter(w => normalize(w.search).includes(query));
    results.replaceChildren();
    for (const w of matched) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'work-result';
      a.href = '#' + w.id;
      const title = document.createElement('strong');
      title.textContent = w.title;
      const meta = document.createElement('small');
      meta.textContent = w.chapter + ' · ' + w.meta;
      const snippet = document.createElement('p');
      snippet.textContent = (query && w.lines.find(line => normalize(line).includes(query))) || w.lines[0] || '';
      a.append(title, meta, snippet);
      a.addEventListener('click', e => {
        e.preventDefault();
        $('#menuBtn').click();
        history.replaceState(null, '', '#' + w.id);
        // Wait for the menu's close animation; no content jump behind the overlay.
        setTimeout(() => {
          w.el.classList.add('in');
          w.el.scrollIntoView({behavior:reduce ? 'auto' : 'smooth',block:'start'});
          w.el.tabIndex = -1;
          w.el.focus({preventScroll:true});
        }, reduce ? 0 : 240);
      });
      li.append(a);
      results.append(li);
    }
    $('#searchStatus').textContent = query ? `找到 ${matched.length} 篇作品` : `全部 ${works.length} 篇 · 可按作品名、词牌或诗句查找`;
    $('#searchEmpty').hidden = matched.length > 0;
    $('#searchClear').hidden = !search.value;
  }
  function clearSearch() { search.value = ''; renderSearch(); search.focus(); }
  search.addEventListener('input', renderSearch);
  $('#searchClear').addEventListener('click', clearSearch);
  $('#showAllWorks').addEventListener('click', clearSearch);
  function openCatalog() { if (!$('#menu').classList.contains('open')) $('#menuBtn').click(); }
  $('#exploreWorks').addEventListener('click', openCatalog);
  $('#readingCatalog').addEventListener('click', openCatalog);
  $('#menuClose').addEventListener('click', () => $('#menuBtn').click());
  renderSearch();

  /* Readability preferences are optional; storage denial must never stop the page. */
  const preferences = storage.get('reading');
  let size = Number.isInteger(preferences?.size) ? Math.max(18, Math.min(28, preferences.size)) : 21;
  let horizontal = preferences?.horizontal === true;
  function applyReading() {
    document.documentElement.style.setProperty('--read-size', size + 'px');
    document.body.classList.toggle('read-horizontal', horizontal);
    $('#readingLayout').setAttribute('aria-pressed', String(horizontal));
    $('#readingLayout').setAttribute('aria-label', horizontal ? '切换为展览排版' : '切换为横排阅读');
    $('#readingLayout').textContent = horizontal ? '展览' : '横排';
    $('#fontSmaller').disabled = size <= 18;
    $('#fontLarger').disabled = size >= 28;
    storage.set('reading', {size, horizontal});
  }
  $('#readingLayout').addEventListener('click', () => { horizontal = !horizontal; applyReading(); });
  for (const [id, delta] of [['fontSmaller', -1], ['fontLarger', 1]]) {
    $('#' + id).addEventListener('click', () => {
      size = Math.max(18, Math.min(28, size + delta));
      // Adjustable text uses horizontal flow, avoiding clipped vertical columns.
      horizontal = true;
      applyReading();
    });
  }
  applyReading();

  /* Resume is an explicit choice; a return visit always starts with the exhibition entrance. */
  const saved = storage.get('position');
  const resumeWork = works.find(w => w.id === saved?.id);
  if (resumeWork) {
    $('#resumeLink').hidden = false;
    $('#resumeTitle').textContent = '《' + resumeWork.title + '》';
    $('#resumeLink').href = '#' + resumeWork.id;
    $('#resumeLink').addEventListener('click', e => {
      e.preventDefault();
      const fraction = typeof saved.fraction === 'number' && Number.isFinite(saved.fraction) ? Math.max(0,Math.min(.9,saved.fraction)) : 0;
      resumeWork.el.classList.add('in');
      window.scrollTo({top:window.scrollY + resumeWork.el.getBoundingClientRect().top + resumeWork.el.offsetHeight * fraction - 100,behavior:reduce?'auto':'smooth'});
      history.replaceState(null, '', '#' + resumeWork.id);
    });
  }
  const bar = $('#readingBar');
  let scrollFrame = 0, saveTimer = 0, position = null;
  function savePosition() { if (position) storage.set('position', position); }
  function updateProgress() {
    scrollFrame = 0;
    const reading = $('#top').getBoundingClientRect().bottom < 80;
    document.body.classList.toggle('is-reading', reading);
    bar.classList.toggle('visible', reading);
    bar.inert = !reading || activeModals.length > 0;
    if (!reading) return;
    const line = window.innerHeight * .35;
    let current = null;
    works.forEach(w => { if (w.el.getBoundingClientRect().top <= line) current = w; });
    if (!current) { $('#readingTitle').textContent = '循着诗文，慢慢读'; $('#readingProgress').textContent = '序 · 雪泥'; return; }
    const index = works.indexOf(current);
    $('#readingTitle').textContent = current.title;
    $('#readingProgress').textContent = `${current.chapter} · ${index+1} / ${works.length}`;
    const rect = current.el.getBoundingClientRect();
    position = {id:current.id,fraction:Math.max(0,Math.min(.9,(100-rect.top)/rect.height))};
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePosition, 350);
  }
  window.addEventListener('scroll', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateProgress); }, {passive:true});
  window.addEventListener('resize', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateProgress); });
  window.addEventListener('pagehide', savePosition);
  document.addEventListener('visibilitychange', () => { if (document.hidden) savePosition(); });

  /* One modal stack owns focus, scroll lock and Escape, including nested quiz posters. */
  const modals = ['menu','draw','quiz','share'].map(id => $('#' + id));
  const closeButtons = {menu:'menuClose',draw:'drawClose',quiz:'quizClose',share:'shareClose'};
  const backgrounds = [document.querySelector('main'),$('.topbar'),$('.rail'),bar,$('.skip-link')];
  const focusHistory = new Map();
  let activeModals = [];
  function focusables(el) { return $$('a[href],button,input,[tabindex="0"]', el).filter(x=>!x.disabled && !x.hidden && !x.closest('[inert]') && x.getClientRects().length); }
  function syncModals() {
    const open = modals.filter(el => el.getAttribute('aria-hidden') === 'false');
    const added = open.filter(el => !activeModals.includes(el));
    const closed = activeModals.filter(el => !open.includes(el));
    for (const el of added) focusHistory.set(el, document.activeElement);
    activeModals = activeModals.filter(el => open.includes(el)).concat(added);
    const top = activeModals.at(-1);
    modals.forEach(el => { el.inert = el !== top; });
    backgrounds.forEach(el => { if (el) el.inert = !!top || (el === bar && !bar.classList.contains('visible')); });
    document.body.classList.toggle('lock', !!top);
    if (added.length && top) {
      (top.id === 'menu' ? search : $('#' + closeButtons[top.id])).focus({preventScroll:true});
    } else if (closed.length) {
      const previous = focusHistory.get(closed.at(-1));
      if (previous?.isConnected && !previous.closest('[inert]')) previous.focus({preventScroll:true});
    }
  }
  const observer = new MutationObserver(syncModals);
  modals.forEach(el => observer.observe(el,{attributes:true,attributeFilter:['aria-hidden']}));
  document.addEventListener('keydown', e => {
    const top = activeModals.at(-1);
    if (!top) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      $('#' + closeButtons[top.id]).click();
    } else if (e.key === 'Tab') {
      const items = focusables(top);
      const first = items[0], last = items.at(-1);
      if (!first) { e.preventDefault(); return; }
      if (e.shiftKey && (document.activeElement === first || !top.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !top.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  }, true);
  document.addEventListener('focusin', e => {
    const top = activeModals.at(-1);
    if (top && !top.contains(e.target)) focusables(top)[0]?.focus();
  });
  syncModals();
  updateProgress();
})();
