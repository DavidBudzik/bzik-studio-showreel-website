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

  const HE_EXTRA = { 'try.scandi': 'סקנדינבי', 'sch.msg': 'שלום דוד, ' };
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
    { img: 'ch-living', cap: 'CONTAINER HOUSE · LIVING', he: ['חומר ואור', 'לראות את התכנון.<br>להרגיש את האווירה.', 'מבט רחב על החלל ותשומת לב לפרטים הקטנים. תמונות שמציגות את היחסים בין אדריכלות, חומרים ותאורה.', 'לצפייה בפרויקטים'], en: ['Material and light', 'See the design.<br>Feel the atmosphere.', 'A wide view of the space and attention to small details. Images that show how architecture, materials and light work together.', 'See the projects'], href: '#projects' },
    { img: 'ch-walk-living-poster', cap: 'CONTAINER HOUSE · WALKTHROUGH', he: ['תנועה', 'ללכת בבית<br>שעוד לא נבנה.', 'סרטי סיור קצרים לכל חדר, בפורמט אופקי ואנכי. מוכנים לקמפיין, לאתר ולרשתות.', 'לצפות בקטע ▸'], en: ['Motion', 'Walk through a home<br>not yet built.', 'Short walkthrough films for every room, landscape and vertical. Ready for the campaign, the website and social.', 'Watch a clip ▸'], film: 'container-house/assets/video/walk/room-kitchen.mp4' },
    { img: 'ch-plan-3d', cap: 'CONTAINER HOUSE · GROUND FLOOR · AI VISUALISATION', he: ['תוכנית', 'להבין את הבית<br>במבט אחד.', 'תוכניות נקיות שנמשכות מהמודל, עם ריהוט, שטחים וזרימה. בגרסה האינטראקטיבית לוחצים על חדר ורואים אותו.', 'לתוכנית האינטראקטיבית ↗'], en: ['Plan', 'Understand the home<br>at a glance.', 'Clean plans drawn from the model, with furniture, areas and circulation. In the interactive version, tap a room to see it.', 'Interactive plan ↗'], href: 'https://bzik-white-label.netlify.app/#tools', ext: true },
    { img: 'ch-live3d', cap: 'CONTAINER HOUSE · LIVE 3D', he: ['תלת־ממד', 'לסובב, לפתוח<br>ולהציץ פנימה.', 'מודל חי בדפדפן: מסובבים, מפרידים קומות ורואים איך הבית בנוי, משלב היסודות ועד הגג.', 'לפתוח את המודל ↗'], en: ['3D', 'Turn it, open it,<br>look inside.', 'A live model in the browser: turn it, separate the floors and see how the home is built, from piers to roof.', 'Open the model ↗'], href: 'container-house/#demo', ext: true }
  ];
  let curExp = 0;
  function renderExp(i, animate = true) {
    curExp = i; const d = EXP[i], L = d[lang] || d.he;
    const img = $('#exp-img');
    const swap = () => { img.src = IMG(d.img); $('#exp-cap').textContent = d.cap; img.classList.remove('fade'); };
    if (animate) { img.classList.add('fade'); setTimeout(swap, 250); } else swap();
    $('#exp-k').innerHTML = L[0]; $('#exp-h').innerHTML = L[1]; $('#exp-p').innerHTML = L[2];
    const a = $('#exp-a'); a.innerHTML = L[3];
    if (d.film) { a.setAttribute('href', '#'); a.dataset.film = d.film; a.removeAttribute('target'); }
    else { delete a.dataset.film; a.setAttribute('href', d.href); d.ext ? (a.target = '_blank', a.rel = 'noopener') : a.removeAttribute('target'); }
  }
  ['exp-k', 'exp-h', 'exp-p', 'exp-a'].forEach(id => $('#' + id).removeAttribute('data-i18n'));
  $$('.experience .tab').forEach(tab => tab.addEventListener('click', () => {
    $$('.experience .tab').forEach(b => { b.classList.toggle('is-on', b === tab); b.setAttribute('aria-selected', b === tab); });
    renderExp(+tab.dataset.tab);
  }));

  /* ---------- in-view autoplay (muted previews) ---------- */
  const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }), { threshold: 0.35 });
  $('video.inview-play').forEach(v => { v.muted = true; v.play().catch(() => {}); vio.observe(v); });

  /* ---------- film dialog ---------- */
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
    baor: [['baor-entry', 'Baor Villa · Entrance court'], ['baor-court', 'Baor Villa · Courtyard'], ['baor-pooldeck', 'Baor Villa · Pool deck'], ['baor-pool', 'Baor Villa · Pool'], ['baor-hero', 'Baor Villa · Pool house'], ['baor-kitchen', 'Baor Villa · Kitchen'], ['baor-bedroom', 'Baor Villa · Bedroom'], ['baor-axo', 'Baor Villa · Zoned axonometric']],
    wellness: [['wellness-ext', 'Wellness Club · South-east'], ['wellness-aerial', 'Wellness Club · Aerial'], ['wellness-entrance', 'Wellness Club · Entrance'], ['wellness-nw', 'Wellness Club · North-west'], ['wellness-vista', 'Wellness Club · Studio and forest'], ['wellness-woodland', 'Wellness Club · In the woodland'], ['wellness-awnings', 'Wellness Club · Courtyard awnings'], ['wellness-court', 'Wellness Club · Olive court'], ['wellness-court-oak', 'Wellness Club · Court stair'], ['wellness-reception', 'Wellness Club · Reception'], ['wellness-hall', 'Wellness Club · Practice hall'], ['wellness-upper-studio', 'Wellness Club · Upper studio']],
    alon: [['alon-lobby-a', 'Alon Street · Lobby, Scandinavian', 1], ['alon-lobby-b', 'Alon Street · Lobby, Urban', 1], ['alon-lobby-c', 'Alon Street · Lobby, Contemporary', 1], ['alon-club-a', 'Alon Street · Kids’ club', 1], ['alon-club-b', 'Alon Street · Kids’ club, Urban', 1]],
    shenkin: [['tool-finish-a', 'Shenkin 46 · Living, original design', 1], ['tool-finish-b', 'Shenkin 46 · Living, warm minimal', 1], ['shenkin-living', 'Shenkin 46 · Living & dining', 1]],
    guest: [['guest-front', 'Forest Guest House · Front'], ['guest-se', 'Forest Guest House · South-east'], ['guest-terrace', 'Forest Guest House · Roof terrace'], ['guest-front-2', 'Forest Guest House · Court'], ['guest-sw', 'Forest Guest House · South-west'], ['guest-back', 'Forest Guest House · Back'], ['guest-dining', 'Forest Guest House · Dining']],
    lake: [['lake-hero', 'Cabin Lake · Lakeside'], ['lake-living', 'Cabin Lake · Living room to the lake'], ['lake-lounge', 'Cabin Lake · Lounge and stone wall'], ['lake-dining', 'Cabin Lake · Pavilion dining'], ['lake-ill-south', 'Cabin Lake · South elevation, illustrated'], ['lake-ill-corner', 'Cabin Lake · Lake corner, illustrated'], ['lake-ill-pool', 'Cabin Lake · Pool deck, illustrated'], ['lake-ill-entry', 'Cabin Lake · Entry, illustrated']]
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
  range.addEventListener('input', () => cmp.style.setProperty('--pos', range.value + '%'));
  let mode = 'facade', facade = { img: 'finish-terracotta', name: 'Terracotta' }, space = 'lobby', style = 'b';
  function setImgs(base, over) {
    $('#cmp-base').src = IMG(base); $('#cmp-over').src = IMG(over);
  }
  function updateCompareLabels() {
    const names = { b: tx('try.s.b'), c: tx('try.s.c') };
    if (mode === 'facade') { $('#cmp-la').textContent = tx('try.designed'); $('#cmp-lb').textContent = facade.name; }
    else { $('#cmp-la').textContent = tx('try.scandi'); $('#cmp-lb').textContent = names[style]; }
    // over image is on the left (clip from the right), label it on the left
  }
  function renderCompare() {
    if (mode === 'facade') setImgs('finish-designed', facade.img);
    else setImgs(`alon-${space}-a`, `alon-${space}-${style}`);
    updateCompareLabels();
  }
  $$('#try-facade .swatch').forEach(s => s.addEventListener('click', () => {
    $$('#try-facade .swatch').forEach(x => x.classList.toggle('is-on', x === s));
    facade = { img: s.dataset.img, name: s.dataset.name }; renderCompare();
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
  ['finish-olive', 'finish-sand', 'finish-charcoal', 'alon-lobby-a', 'alon-lobby-b', 'alon-lobby-c', 'alon-club-a', 'alon-club-b'].forEach(n => { const i = new Image(); i.src = IMG(n); });

  /* ---------- schedule → WhatsApp ---------- */
  const sd = $('#schedule-dialog');
  let pkg = '';
  $('#open-schedule').addEventListener('click', () => sd.showModal());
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
