(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const IMG = n => `assets/img/${n}.webp`;

  /* ---------- language ---------- */
  const EN = window.BZIK_EN || {};
  const HE = {};
  $$('[data-i18n]').forEach(el => { HE[el.dataset.i18n] = el.innerHTML; });
  let lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('bzik-lang') || 'he';
  const t = k => (lang === 'en' ? EN[k] : HE[k]) ?? HE[k] ?? k;

  const HE_EXTRA = { 'try.scandi': 'סקנדינבי', 'try.vg.a': 'אור בעמק', 'try.vg.b': 'שמש אחר הצהריים', 'try.render': 'הדמיה','sch.msg': 'שלום דוד, ' };
  const tx = k => lang === 'en' ? (EN[k] || k) : (HE_EXTRA[k] || HE[k] || k);

  function setLang(l) {
    lang = l;
    localStorage.setItem('bzik-lang', l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'en' ? 'ltr' : 'rtl';
    $$('[data-i18n]').forEach(el => { const v = t(el.dataset.i18n); if (v != null) el.innerHTML = v; });
    $('#lang').textContent = l === 'en' ? 'עב' : 'EN';
    $('#lang').setAttribute('aria-label', l === 'en' ? 'עברית' : 'Switch to English');
    document.title = l === 'en' ? 'BZIK — Digital tools for marketing architectural projects' : 'BZIK — כלים דיגיטליים לשיווק פרויקטים אדריכליים';
    renderExp(curExp, false);
    updateCompareLabels();
    if (window.__reelCaption) window.__reelCaption();
  }
  $('#lang').addEventListener('click', () => setLang(lang === 'en' ? 'he' : 'en'));

  /* ---------- header ---------- */
  const header = $('#header');
  const onScroll = () => header.classList.toggle('solid', scrollY > window.innerHeight * 0.6 || document.body.classList.contains('menu-open'));
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const menu = $('#menu'), nav = $('#nav');
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', open); nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open); onScroll();
  });
  $$('a', nav).forEach(a => a.addEventListener('click', () => { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); document.body.classList.remove('menu-open'); onScroll(); }));
  // active nav link
  const secs = $$('a', nav).map(a => $(a.getAttribute('href'))).filter(Boolean);
  const navIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$('a', nav).forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => navIO.observe(s));

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- app filters ---------- */
  $$('.filters .chip').forEach(btn => btn.addEventListener('click', () => {
    $$('.filters .chip').forEach(b => { b.classList.toggle('is-on', b === btn); b.setAttribute('aria-selected', b === btn); });
    const f = btn.dataset.filter;
    $$('#app-grid .app').forEach(card => card.classList.toggle('is-hidden', f !== 'all' && !card.dataset.tags.split(' ').includes(f)));
  }));

  /* ---------- experience tabs ---------- */
  const EXP = [
    { img: 'vgx-render', cap: 'VILLA GALILEE · LIVING', he: ['חומר ואור', 'לראות את התכנון.<br>להרגיש את האווירה.', 'הסלון בגובה כפול, האח במרכז ואבן גלילית בהירה. הדמיות שנבנות מתוך המודל, כך שהאדריכלות נשארת מדויקת.'], en: ['Material and light', 'See the design.<br>Feel the atmosphere.', 'The double-height living room, the central fireplace and pale Galilee stone. Renders built from the model, so the architecture stays exact.'] },
    { video: 'assets/video/villa-galilee-walk.mp4', img: 'vgx-walk-poster', cap: 'VILLA GALILEE · WALKTHROUGH', he: ['תנועה', 'ללכת בבית<br>שעוד לא נבנה.', 'סרט סיור של 54 שניות: הגעה, סלון, מטבח, בריכה, פרגולה ומבט אווירי לסיום. מוכן לקמפיין, לאתר ולרשתות.'], en: ['Motion', 'Walk through a home<br>not yet built.', 'A 54-second walkthrough: arrival, living room, kitchen, pool, pergola and a closing aerial. Ready for the campaign, the website and social.'] },
    { fit: 'contain', img: 'vgx-plan', cap: 'VILLA GALILEE · GARDEN LEVEL · 1:50', he: ['תוכנית', 'להבין את הבית<br>במבט אחד.', 'תוכנית מרוהטת של מפלס הגן, משורטטת מתוך המודל: בריכה, סלון ופינת אוכל, מטבח וחדר אורחים. חלק מסט שרטוטים מלא.'], en: ['Plan', 'Understand the home<br>at a glance.', 'The furnished garden-level plan, drawn from the model: pool, living and dining, kitchen and guest room. Part of a full drawing set.'] },
    { fit: 'contain', img: 'vgx-axo', cap: 'VILLA GALILEE · EXPLODED AXONOMETRIC', he: ['תלת־ממד', 'לפרק את הבית<br>לקומות.', 'אקסונומטריה מפורקת מהמודל התלת־ממדי: גג, מפלס כניסה ומפלס גן, וכל חלל צבוע לפי השימוש שלו.'], en: ['3D', 'Take the house apart,<br>level by level.', 'An exploded axonometric from the 3D model: roof, entry level and garden level, each space coloured by what it is for.'] }
  ];
  let curExp = 0;
  function renderExp(i, animate = true) {
    curExp = i; const d = EXP[i], L = d[lang] || d.he;
    const img = $('#exp-img');
    const vid = $('#exp-vid');
    const swap = () => {
      img.classList.toggle('fit-contain', d.fit === 'contain'); img.src = IMG(d.img); $('#exp-cap').textContent = d.cap; img.classList.remove('fade');
      if (vid) { if (d.video) { if (!vid.getAttribute('src')) vid.src = d.video; vid.hidden = false; img.hidden = true; vid.play().catch(() => {}); } else { vid.pause(); vid.hidden = true; img.hidden = false; } }
    };
    if (animate) { img.classList.add('fade'); setTimeout(swap, 250); } else swap();
    $('#exp-k').innerHTML = L[0]; $('#exp-h').innerHTML = L[1]; $('#exp-p').innerHTML = L[2];
    const a = $('#exp-a'); if (!a) return; a.innerHTML = L[3];
    if (d.film) { a.setAttribute('href', '#'); a.dataset.film = d.film; a.removeAttribute('target'); }
    else { delete a.dataset.film; a.setAttribute('href', d.href); d.ext ? (a.target = '_blank', a.rel = 'noopener') : a.removeAttribute('target'); }
  }
  ['exp-k', 'exp-h', 'exp-p', 'exp-a'].forEach(id => { const el = $('#' + id); if (el) el.removeAttribute('data-i18n'); });
  $$('.experience .tab').forEach(tab => tab.addEventListener('click', () => {
    $$('.experience .tab').forEach(b => { b.classList.toggle('is-on', b === tab); b.setAttribute('aria-selected', b === tab); });
    renderExp(+tab.dataset.tab);
  }));


  /* ---------- hero video reel ---------- */
  const REEL = [
    ['01-container-dusk', 'CONTAINER HOUSE', 'בין ערביים', 'At dusk'],
    ['02-guest-arrival', 'FOREST GUEST HOUSE', 'הגעה ליער', 'Arriving through the forest'],
    ['03-baor-entry', 'BAOR VILLA', 'הכניסה לבית', 'The way in'],
    ['06-container-crane', 'CONTAINER HOUSE · BUILD', 'המכולה הראשונה יורדת', 'The first container comes down'],
    ['c3-lands', 'CONTAINER HOUSE · BUILD', 'המכולות במקומן', 'Containers in place'],
    ['c5-stacking', 'CONTAINER HOUSE · BUILD', 'המכולה השנייה נערמת', 'Stacking the second container'],
    ['13-lake-drive', 'CABIN LAKE', 'הדרך אל הבית', 'The drive up to the house'],
    ['05-cabin-lake-sunset', 'CABIN LAKE', 'שקיעה על האגם', 'Last sun on the lake'],
    ['07-guest-fire', 'FOREST GUEST HOUSE', 'ערב ליד המדורה', 'Evening by the fire'],
    ['08-baor-lounge', 'BAOR VILLA', 'הטרקלין', 'The lounge'],
    ['10-guest-roof', 'FOREST GUEST HOUSE', 'מרפסת הגג', 'The roof terrace'],
    ['11-container-roof', 'CONTAINER HOUSE', 'הפרגולה והגג', 'Pergola and roof'],
    ['12-guest-night', 'FOREST GUEST HOUSE', 'הבית בלילה', 'The house at night']
  ];
  const reel = $('#hero-reel');
  if (reel) {
    const vids = $$('.hero-vid', reel), bar = $('#reel-progress'), pauseBtn = $('#reel-pause');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let idx = 0, cur = 0, paused = calm, raf = 0;
    const src = i => 'assets/video/hero/' + REEL[i][0] + '.mp4';
    const poster = i => 'assets/img/hero/' + REEL[i][0] + '.webp';
    const caption = () => {
      $('#reel-count').textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(REEL.length).padStart(2, '0');
    };
    const tick = () => { const v = vids[cur]; if (v.duration) bar.style.width = (100 * v.currentTime / v.duration) + '%'; raf = requestAnimationFrame(tick); };
    let token = 0;
    function show(i) {
      idx = (i + REEL.length) % REEL.length;
      const my = ++token, next = vids[1 - cur], old = vids[cur];
      if (!next.getAttribute('src') || !next.src.endsWith(src(idx))) { next.src = src(idx); next.load(); }
      next.poster = poster(idx);
      try { next.currentTime = 0; } catch (e) {}
      let done = false;
      const go = () => {
        if (done || my !== token) return; done = true;
        next.classList.add('is-on'); old.classList.remove('is-on'); cur = 1 - cur;
        setTimeout(() => { if (vids[cur] !== old) old.pause(); }, 1200);
        // preload the following clip into the idle element
        setTimeout(() => { if (my !== token) return; const n = (idx + 1) % REEL.length, idle = vids[1 - cur]; idle.src = src(n); idle.preload = 'auto'; idle.load(); }, 1300);
      };
      if (paused) { if (next.readyState >= 2) go(); else next.addEventListener('loadeddata', go, { once: true }); }
      else { next.addEventListener('playing', go, { once: true }); next.play().catch(() => go()); }
      setTimeout(go, 2500); // never get stuck on a slow clip
      caption();
    }
    vids.forEach(v => v.addEventListener('ended', () => { if (v === vids[cur] && !paused) show(idx + 1); }));
    $('#reel-next').addEventListener('click', () => show(idx + 1));
    $('#reel-prev').addEventListener('click', () => show(idx - 1));
    pauseBtn.addEventListener('click', () => { paused = !paused; pauseBtn.classList.toggle('paused', paused); pauseBtn.setAttribute('aria-label', paused ? (lang === 'en' ? 'Play' : 'הפעלה') : (lang === 'en' ? 'Pause' : 'השהיה')); paused ? vids[cur].pause() : vids[cur].play().catch(() => {}); });
    reel.closest('section').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(idx + (document.dir === 'rtl' ? 1 : -1)); if (e.key === 'ArrowRight') show(idx + (document.dir === 'rtl' ? -1 : 1)); });
    // pause when the hero is off screen
    new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) vids[cur].pause(); else if (!paused) vids[cur].play().catch(() => {}); }), { threshold: 0.1 }).observe(reel);
    vids[0].src = src(0); vids[0].poster = poster(0); vids[0].classList.add('is-on');
    vids[0].addEventListener('loadeddata', () => { if (!paused) vids[0].play().catch(() => {}); vids[1].src = src(1); }, { once: true });
    if (calm) pauseBtn.classList.add('paused');
    caption(); tick();
    window.__reelCaption = caption;
  }

  /* ---------- in-view autoplay (muted previews) ----------
     Nothing downloads until a video is near the screen; it plays while visible and pauses when it leaves.
     With reduced motion the poster stays and the video does not play. */
  const stillMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (v.dataset.src && !v.getAttribute('src')) v.src = v.dataset.src; if (!stillMotion) v.play().catch(() => {}); }
    else if (!v.paused) v.pause();
  }), { rootMargin: '200px 0px' });
  $$('video.inview-play').forEach(v => { v.muted = true; v.loop = true; v.playsInline = true; vio.observe(v); });

  /* ---------- package viewer (modular) ---------- */
  (() => {
    const pv = $('#pv'); if (!pv) return;
    const win = $('.pv-win', pv), stage = $('#pv-stage'), addr = $('#pv-addr'), fsb = $('#pv-fs');
    const BASE = 1280; let cur = 'ch-web', live = false;
    const fit = () => {
      const w = stage.clientWidth, h = stage.clientHeight, full = win.classList.contains('is-fs');
      // On phones a responsive page (the project website) renders at the screen's own width, so it reads like the phone
      // version; fixed-size decks still scale down from 1280 px.
      const act = $('.pv-pane:not([hidden])', stage), responsive = act && !act.dataset.ratio;
      const s = full || (responsive && innerWidth < 760) ? 1 : Math.min(1, w / BASE);
      $$('iframe', stage).forEach(f => { f.style.width = (w / s) + 'px'; f.style.height = (h / s) + 'px'; f.style.transform = 'scale(' + s + ')'; });
    };
    const setRoom = (p, b) => {
      $$('.pv-rooms button', p).forEach(x => x.classList.toggle('is-on', x === b));
      const v = $('video', p); v.src = 'container-house/assets/video/walk/' + b.dataset.room + '.mp4';
      v.poster = 'container-house/assets/video/walk/' + b.dataset.room + '.jpg'; v.play().catch(() => {});
    };
    const load = p => {
      const k = p.dataset.kind;
      if (k === 'frame' && !$('iframe', p)) {
        const f = document.createElement('iframe'); f.src = p.dataset.src; f.title = p.dataset.addr;
        f.setAttribute('allow', 'fullscreen; autoplay'); p.appendChild(f); fit();
      } else if (k === 'video') {
        let v = $('video', p);
        if (!v) { v = document.createElement('video'); Object.assign(v, { src: p.dataset.src, controls: true, playsInline: true, muted: true, loop: true, preload: 'auto' }); if (p.dataset.poster) v.poster = p.dataset.poster; p.appendChild(v); }
        v.play().catch(() => {});
      } else if (k === 'rooms') {
        const v = $('video', p); if (!v.getAttribute('src')) setRoom(p, $('.pv-rooms button', p)); else v.play().catch(() => {});
      }
    };
    const show = tab => {
      cur = tab;
      $$('.pv-tab', pv).forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
      let act;
      $$('.pv-pane', stage).forEach(p => { const on = p.dataset.tab === tab; p.hidden = !on; if (on) act = p; else { const v = $('video', p); if (v) v.pause(); const f = $('iframe', p); if (f) f.remove(); } });
      addr.textContent = act.dataset.addr; stage.classList.toggle('is-frame', act.dataset.kind === 'frame');
      stage.style.setProperty('--ratio', act.dataset.ratio || '16 / 10');
      if (live) load(act);
    };
    const setProj = id => {
      pv.dataset.proj = id;
      $$('.pv-tab', pv).forEach(b => { b.hidden = b.dataset.proj !== id; });
      $$('.pv-info', pv).forEach(d => { d.hidden = d.dataset.proj !== id; });
      $$('.pv-proj').forEach(b => { const on = b.dataset.projGo === id; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
      show($('.pv-tab[data-proj="' + id + '"]', pv).dataset.tab);
    };
    const setFs = on => {
      win.classList.toggle('is-fs', on); document.body.classList.toggle('pv-lock', on);
      $('use', fsb).setAttribute('href', on ? '#i-minimize-2' : '#i-maximize-2');
      $('.pv-fs-on', fsb).hidden = on; $('.pv-fs-off', fsb).hidden = !on; fit();
    };
    $$('.pv-tab', pv).forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
    stage.addEventListener('click', e => { const b = e.target.closest('.pv-rooms button'); if (b) setRoom(b.closest('.pv-pane'), b); });
    $$('.pv-proj').forEach(b => b.addEventListener('click', () => setProj(b.dataset.projGo)));
    fsb.addEventListener('click', () => setFs(!win.classList.contains('is-fs')));
    $('#pv-tap').addEventListener('click', () => setFs(true));
    addEventListener('keydown', e => { if (e.key === 'Escape' && win.classList.contains('is-fs')) setFs(false); });
    new ResizeObserver(fit).observe(stage);
    new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { live = true; show(cur); }
      else $$('video', stage).forEach(v => v.pause());
    }, { rootMargin: '400px' }).observe(pv);
  })();

  /* ---------- MacBook opening: scroll-linked, like a product page ---------- */
  (() => {
    const mbp = $('.mbp'), lid = mbp && $('.mbp-lid', mbp), scr = lid && $('.pv-stage', lid), win = $('.pv-win');
    if (!lid || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clamp = v => Math.min(1, Math.max(0, v)), ease = t => t * t * (3 - 2 * t);
    let raf = 0;
    const draw = () => {
      raf = 0;
      if (win.classList.contains('is-fs')) { lid.style.transform = ''; scr.style.opacity = ''; return; }
      const r = mbp.getBoundingClientRect(), vh = innerHeight;
      // 0 as the laptop top enters (95% down the screen), 1 when it reaches 15% from the top
      const p = clamp((vh * 1.02 - r.top) / (vh * .62));
      const k = ease(p);
      lid.style.transform = k >= 1 ? '' : 'translateY(' + (6 * (1 - k)).toFixed(2) + 'px) rotateX(' + (-88 * (1 - k)).toFixed(2) + 'deg) scale(' + (.94 + .06 * k).toFixed(4) + ')';
      scr.style.opacity = clamp((p - .55) / .35).toFixed(3);
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(draw); };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); draw();
  })();

  /* ---------- film dialog ---------- */
  document.addEventListener('keydown', e => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t.matches && t.matches('[role=button][data-film]')) { e.preventDefault(); t.click(); } });
  const fd = $('#film-dialog'), fv = $('#film-video');
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-film]'); if (!b) return;
    e.preventDefault();
    fv.src = b.dataset.film; $('#film-title').textContent = b.dataset.filmTitle || 'BZIK';
    fd.showModal(); fv.play().catch(() => {});
  });
  fd.addEventListener('close', () => { fv.pause(); fv.removeAttribute('src'); fv.load(); });

  /* ---------- gallery ---------- */
  const AI = { he: ' · הדמיית AI, הגאומטריה טרם אומתה', en: ' · AI-assisted image, geometry not yet verified' };
  const GAL = {
    container: [['ch-garden', 'Container House · Garden'], ['ch-south', 'Container House · South'], ['ch-entrance', 'Container House · Entrance'], ['ch-living', 'Container House · Living'], ['ch-kitchen', 'Container House · Kitchen'], ['ch-axo', 'Container House · Axonometric'], ['ch-plan-3d', 'Container House · Ground floor, 3D plan', 1], ['ch-plan', 'Container House · Ground floor plan']],
    baor: [['baor-v-pool', 'Baor Villa · Pool and living wing'], ['baor-v-entry', 'Baor Villa · Entrance garden'], ['baor-v-poolhouse', 'Baor Villa · Pool house'], ['baor-v-garden', 'Baor Villa · Garden and pool deck'], ['baor-v-lounge', 'Baor Villa · Lounge at dusk'], ['baor-v-dining', 'Baor Villa · Dining and guest studio'], ['baor-axo', 'Baor Villa · Zoned axonometric']],
    wellness: [['wellness-ext', 'Wellness Club · South-east'], ['wellness-aerial', 'Wellness Club · Aerial'], ['wellness-entrance', 'Wellness Club · Entrance'], ['wellness-nw', 'Wellness Club · North-west'], ['wellness-vista', 'Wellness Club · Studio and forest'], ['wellness-woodland', 'Wellness Club · In the woodland'], ['wellness-awnings', 'Wellness Club · Courtyard awnings'], ['wellness-court', 'Wellness Club · Olive court'], ['wellness-court-oak', 'Wellness Club · Court stair'], ['wellness-reception', 'Wellness Club · Reception'], ['wellness-hall', 'Wellness Club · Practice hall'], ['wellness-upper-studio', 'Wellness Club · Upper studio']],
    guest: [['guest-front', 'Forest Guest House · Front'], ['guest-se', 'Forest Guest House · South-east'], ['guest-terrace', 'Forest Guest House · Roof terrace'], ['guest-front-2', 'Forest Guest House · Court'], ['guest-sw', 'Forest Guest House · South-west'], ['guest-back', 'Forest Guest House · Back'], ['guest-dining', 'Forest Guest House · Dining']],
    lake: [['lake-3q', 'Cabin Lake · Lake corner'], ['lake-hero', 'Cabin Lake · Lakeside'], ['lake-living', 'Cabin Lake · Living room to the lake'], ['lake-lounge', 'Cabin Lake · Lounge and stone wall'], ['lake-dining', 'Cabin Lake · Pavilion dining'], ['lake-ill-south', 'Cabin Lake · South elevation, illustrated'], ['lake-ill-corner', 'Cabin Lake · Lake corner, illustrated'], ['lake-ill-pool', 'Cabin Lake · Pool deck, illustrated'], ['lake-ill-entry', 'Cabin Lake · Entry, illustrated']]
  };
  const gd = $('#gallery'); let gSet = [], gi = 0;
  function showG() {
    const [n, c, ai] = gSet[gi];
    $('#gal-img').src = IMG(n); $('#gal-img').alt = c;
    $('#gal-cap').textContent = c + (ai ? AI[lang] : '');
    $('#gal-count').textContent = `${gi + 1} / ${gSet.length}`;
    $('.gal-nav').style.visibility = gSet.length > 1 ? 'visible' : 'hidden';
  }
  $$('[data-gallery]').forEach(b => b.addEventListener('click', () => { gSet = GAL[b.dataset.gallery]; gi = 0; showG(); gd.showModal(); }));
  const step = d => { gi = (gi + d + gSet.length) % gSet.length; showG(); };
  $('#gal-next').addEventListener('click', () => step(lang === 'en' ? 1 : 1));
  $('#gal-prev').addEventListener('click', () => step(-1));
  gd.addEventListener('keydown', e => {
    const fwd = lang === 'en' ? 'ArrowRight' : 'ArrowLeft', back = lang === 'en' ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === fwd) step(1); if (e.key === back) step(-1);
  });

  /* close buttons + backdrop click */
  $$('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  });

  /* ---------- compare slider ---------- */
  const cmp = $('#compare'), range = $('#cmp-range');
  if (range) range.addEventListener('input', () => cmp.style.setProperty('--pos', range.value + '%'));
  let mode = 'facade', view = 'salon', space = 'lobby', style = 'b';
  function setImgs(base, over) {
    $('#cmp-base').src = IMG(base); $('#cmp-over').src = IMG(over);
  }
  function updateCompareLabels() {
    if (!cmp) return;
    const names = { b: tx('try.s.b'), c: tx('try.s.c') };
    if (mode === 'facade') { $('#cmp-la').textContent = tx('try.designed'); $('#cmp-lb').textContent = tx('try.render'); }
    else { $('#cmp-la').textContent = tx('try.scandi'); $('#cmp-lb').textContent = names[style]; }
    // over image is on the left (clip from the right), label it on the left
  }
  function renderCompare() {
    if (mode === 'facade') { if (view === 'aerial') setImgs('vg-model', 'vg-photo-a'); else setImgs(`vg-${view}-model`, `vg-${view}-photo`); }
    updateCompareLabels();
  }
  $$('[data-view]').forEach(b => b.addEventListener('click', () => {
    $$('[data-view]').forEach(x => x.classList.toggle('is-on', x === b));
    view = b.dataset.view; renderCompare();
  }));
  $$('[data-try]').forEach(tb => tb.addEventListener('click', () => {
    $$('[data-try]').forEach(x => { x.classList.toggle('is-on', x === tb); x.setAttribute('aria-selected', x === tb); });
    mode = tb.dataset.try;
    $('#try-facade').hidden = mode !== 'facade'; $('#try-interior').hidden = mode === 'facade';
    renderCompare();
  }));
  $$('[data-space]').forEach(b => b.addEventListener('click', () => {
    $$('[data-space]').forEach(x => x.classList.toggle('is-on', x === b));
    space = b.dataset.space;
    const c = $('[data-style="c"]'); c.disabled = space === 'club';
    if (space === 'club' && style === 'c') { style = 'b'; $$('[data-style]').forEach(x => x.classList.toggle('is-on', x.dataset.style === 'b')); }
    renderCompare();
  }));
  $$('[data-style]').forEach(b => b.addEventListener('click', () => {
    if (b.disabled) return;
    $$('[data-style]').forEach(x => x.classList.toggle('is-on', x === b));
    style = b.dataset.style; renderCompare();
  }));
  // preload compare images
  // preload the other compare images only when the comparer comes near, not on page load
  const cmpIO = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return; cmpIO.disconnect();
    ['vg-kitchen-model', 'vg-kitchen-photo', 'vg-pool-model', 'vg-pool-photo', 'vg-model', 'vg-photo-a'].forEach(n => { const i = new Image(); i.src = IMG(n); });
  }, { rootMargin: '600px' });
  if (cmp) cmpIO.observe(cmp);

  /* ---------- RZ 3D model, embedded in the apps grid ---------- */
  const rzf = $('#rz-frame');
  if (rzf) {
    const rzLoad = () => { if (rzf.src) return; rzf.src = 'tools/rz-3d/?embed=1&lang=' + (document.documentElement.lang === 'en' ? 'en' : 'he'); rzf.addEventListener('load', () => rzf.closest('.tile-embed').classList.add('is-live'), { once: true }); };
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { rzLoad(); io.disconnect(); } }, { rootMargin: '300px' }); io.observe(rzf); } else rzLoad();
    rzf.addEventListener('rzload', rzLoad);
  }

  const rzx = $('#rz-expand');
  if (rzx) {
    const tile = rzx.closest('.tile-embed');
    const setX = on => { tile.classList.toggle('is-expanded', on); document.documentElement.classList.toggle('rz-lock', on); rzx.setAttribute('aria-expanded', on); if (on && rzf && !rzf.src) rzf.dispatchEvent(new Event('rzload')); };
    rzx.addEventListener('click', () => setX(!tile.classList.contains('is-expanded')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && tile.classList.contains('is-expanded')) setX(false); });
  }

  /* ---------- schedule → WhatsApp ---------- */
  const sd = $('#schedule-dialog');
  let pkg = '';
  const os = $('#open-schedule'); if (os) os.addEventListener('click', () => sd.showModal());
  $$('[data-pkg]').forEach(a => a.addEventListener('click', () => { pkg = a.dataset.pkg; }));
  $('#schedule-form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const lines = lang === 'en'
      ? [`Hi David, I'm ${f.get('name')} (${f.get('role')}).`, f.get('about'), pkg && `Package: ${pkg}`, f.get('when') && `Good time to talk: ${f.get('when')}`]
      : [`שלום דוד, אני ${f.get('name')} (${f.get('role')}).`, f.get('about'), pkg && `חבילה: ${pkg}`, f.get('when') && `זמן נוח לשיחה: ${f.get('when')}`];
    window.open('https://wa.me/972545352195?text=' + encodeURIComponent(lines.filter(Boolean).join('\n')), '_blank', 'noopener');
    sd.close();
  });

  if (lang === 'en') setLang('en'); else { renderExp(0, false); updateCompareLabels(); }
})();
