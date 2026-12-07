// Editorial shell for the RZ plan: language, room names and texts, room images, room index.
// Loads after spec.js and state.js, before plan.js, iso.js and shell.js.
(() => {
const q = new URLSearchParams(location.search).get('lang');
let lang = q === 'en' || q === 'he' ? q : null;
if (!lang) { try { lang = localStorage.getItem('bzik-lang'); } catch (e) {} }
if (lang !== 'en') lang = 'he';

// Softer floor colours for the plan, closer to the rendered rooms.
Object.assign(window.RZ.palette, {
  terra: '#E4D3C4', ochre: '#EADFC6', slate: '#D9E0DD', clay: '#EADBD1', stone: '#E8E4DC',
  sage: '#DCE0D2', deck: '#DDD3C1'
});

const HE_NAME = {
  'Living': 'סלון', 'Kitchen': 'מטבח ופינת אוכל', 'Master Bath': 'חדר רחצה הורים', 'Walk-in': 'חדר ארונות',
  'Master Bedroom': 'חדר שינה הורים', 'Hall': 'מסדרון', 'Work Nook': 'פינת קריאה', 'Bathroom': 'חדר רחצה',
  'Guest Entry': 'מבואת אורחים', 'Guest Room': 'חדר אורחים', 'Study': 'חדר עבודה', 'Guest WC': 'שירותי אורחים',
  'Laundry': 'חדר כביסה', 'North Terrace': 'מרפסת צפונית', 'West Terrace': 'מרפסת אוכל', 'Lounge Terrace': 'מרפסת הסלון'
};
const EN_NAME = {
  'Living': 'Living room', 'Kitchen': 'Kitchen and dining', 'Master Bath': 'Main bathroom', 'Walk-in': 'Walk-in closet',
  'Master Bedroom': 'Main bedroom', 'Hall': 'Hall', 'Work Nook': 'Reading nook', 'Bathroom': 'Bathroom',
  'Guest Entry': 'Guest entry', 'Guest Room': 'Guest room', 'Study': 'Study', 'Guest WC': 'Guest WC',
  'Laundry': 'Laundry', 'North Terrace': 'North terrace', 'West Terrace': 'Dining terrace', 'Lounge Terrace': 'Lounge terrace'
};
const HE_ACT = {
  'Living': 'ההולך מרים רגליים בכורסה', 'Kitchen': 'ארוחת ערב על הכיריים באי, מישהו מערבב כל כמה שניות',
  'Master Bath': 'חדר שקט. אין כאן אף אחד', 'Walk-in': 'חדר שקט. רק בגדים', 'Master Bedroom': 'המיטה צמודה לקיר המזרחי, מוצעת ושקטה',
  'Hall': 'ההולך עובר עם חטיפים לחדר העבודה', 'Work Nook': 'פינת קריאה עם שתי כורסאות עגולות ושולחן ליד המסדרון',
  'Bathroom': 'חדר שקט. אין כאן אף אחד', 'Guest Entry': 'מעבר מהמסדרון אל חדר האורחים', 'Guest Room': 'מוצע ומחכה לאורח הבא',
  'Study': 'עבודה על הלפטופ, וההולך מביא חטיפים', 'Guest WC': 'חדר שקט. אין כאן אף אחד', 'Laundry': 'מכונת כביסה ומייבש, אחד על השני',
  'North Terrace': 'שולחן ביסטרו, כורסאות ועציצים לאורך הזכוכית', 'West Terrace': 'פינת אוכל חיצונית לשישה ושתי כורסאות',
  'Lounge Terrace': 'טרקלין ומטבח חוץ, עוד אף אחד לא יצא'
};
const HE_NOTES = {
  'Living': ['ספה תלת־מושבית מול שטיח ברבר, שתי כורסאות ביצה עם שולחן צד, הכורסה ומזנון מדיה על קיר הנגרות.', 'שותה קפה על הספה, וההולך בכורסה'],
  'Kitchen': ['שולחן אוכל לשמונה, אי מעץ אלון עם כיריים ושלושה כיסאות בר, ארונות גבוהים עם הכיור ומקררים בקיר הדרומי.', 'מבשל ליד הכיריים, וההולך נשען על האי'],
  'Master Bath': ['מקלחון, ארון כיור ושירותים מאחורי חדר הארונות.', 'אף אחד'],
  'Walk-in': ['שני מסלולי תלייה לאורך הקירות.', 'אף אחד'],
  'Master Bedroom': ['מיטה צמודה לקיר המזרחי עם שידות לילה, ארון לאורך קיר חדר הרחצה וחיפוי נגרות.', 'אף אחד'],
  'Hall': ['שטיח רץ לאורך הציר שמחבר את המרחב הפתוח עם חדרי השינה.', 'ההולך, בדרך לחדר העבודה'],
  'Work Nook': ['שטיח מעוצב, שתי כורסאות עגולות ושולחן עם כיסא משרדי.', 'כרגע אף אחד'],
  'Bathroom': ['ארון כיור, שירותים ושני מקלחונים.', 'אף אחד'],
  'Guest Entry': ['מבואה קטנה עם דלת משלה מהמסדרון.', 'אף אחד'],
  'Guest Room': ['מיטה צמודה לקיר המזרחי, ארון ליד הדלת.', 'אף אחד'],
  'Study': ['משטח עבודה לאורך הקיר המערבי וקיר מדפים לכל הגובה.', 'מקליד ליד השולחן, וההולך מביא חטיפים'],
  'Guest WC': ['שירותים וכיור ליד המטבח.', 'אף אחד'],
  'Laundry': ['מכונת כביסה ומייבש, ארון גבוה וארון נמוך.', 'אף אחד'],
  'North Terrace': ['שולחן ביסטרו, שתי כורסאות מול הנוף ואשכולות של עציצים.', 'אף אחד'],
  'West Terrace': ['פינת אוכל חיצונית לשישה, שתי כורסאות ושולחן צד.', 'אף אחד'],
  'Lounge Terrace': ['ספה, ארבע כורסאות ופוף סביב שני שולחנות עגולים, כיור חוץ וגריל.', 'אף אחד']
};
const HE_CAP = {
  'Arrives home and opens the front doors': 'מגיע הביתה ופותח את דלתות הכניסה',
  'Comes in and heads for the armchair': 'נכנס והולך לכורסה',
  'Sits in the armchair, feet up on the coffee table': 'יושב בכורסה, רגליים על שולחן הקפה',
  'Gets up and goes to the kitchen': 'קם והולך למטבח',
  'Leans on the island while dinner cooks': 'נשען על האי בזמן שהארוחה מתבשלת',
  'Opens the fridge': 'פותח את המקרר', 'Grabs snacks from the fridge': 'לוקח חטיפים מהמקרר',
  'Carries snacks down the hall to the study': 'לוקח את החטיפים במסדרון לחדר העבודה',
  'Drops the snacks off at the desk': 'משאיר את החטיפים על השולחן',
  'Heads back out through the front doors': 'יוצא חזרה דרך דלתות הכניסה',
  'Pulls the doors shut behind him': 'סוגר את הדלתות מאחוריו'
};
const DIR = { 'south-east': 'דרום־מזרח', 'north-east': 'צפון־מזרח', 'north-west': 'צפון־מערב', 'south-west': 'דרום־מערב' };
const UI = {
  he: {
    title: 'דירת RZ · מודל תלת־ממדי · BZIK', back: 'חזרה לאתר', plan: 'תוכנית', iso: 'איזומטרי', three: 'תלת־ממד',
    eyebrow: 'מודל דירה אינטראקטיבי', full: 'מסך מלא', h1: 'דירת RZ',
    lede: 'חדרים ומרפסות סביב מרחב מגורים פתוח אחד. מסובבים את המודל, ובוחרים חדר כדי להיכנס אליו.',
    f_area: 'שטח פנים', f_rooms: 'חדרים', f_ter: 'מרפסות',
    replay: 'לבנות מחדש', all: 'להפעיל את כל החדרים', allOff: 'לעצור את כל החדרים', dims: 'מידות', dimsOff: 'להסתיר מידות',
    from: 'מבט מ', rotL: 'סיבוב שמאלה', rotR: 'סיבוב ימינה',
    roomsK: 'חדר אחר חדר', roomsH: 'כל חדר, במודל ובהדמיה.',
    now: 'עכשיו', fit: 'ריהוט', who: 'מי כאן', of: (i, n) => `חדר ${i} מתוך ${n}`, prev: 'הקודם', next: 'הבא', close: 'סגירת החדר',
    loading: 'מצייר את הדירה', building: 'בונים את התוכנית', walker: 'ההולך', moving: 'בתנועה',
    credits: 'אדריכלות: רעיה בודז׳יק · עיצוב פנים: בילי שמעוני · מודל והדמיות: BZIK',
    ai: 'תמונות החדרים הן הדמיות שנוצרו בעזרת AI מתוך מודל הדירה.',
    keys: 'Esc לסגירה · חיצים למעבר בין חדרים', noimg: 'עוד אין הדמיה לחדר הזה', lang: 'English',
    plancv: 'תוכנית דירת RZ עם הדיירים ואדם שעובר בין החדרים.', isocv: 'חתך איזומטרי של דירת RZ בגובה 1.20 מ׳.'
  },
  en: {
    title: 'RZ Residence · 3D model · BZIK', back: 'Back to site', plan: 'Plan', iso: 'Isometric', three: '3D',
    eyebrow: 'Interactive apartment model', full: 'Full screen', h1: 'RZ Residence',
    lede: 'Rooms and terraces around one open living space. Rotate the model, then pick a room to step inside.',
    f_area: 'Internal area', f_rooms: 'Rooms', f_ter: 'Terraces',
    replay: 'Rebuild', all: 'Play all rooms', allOff: 'Stop all rooms', dims: 'Dimensions', dimsOff: 'Hide dimensions',
    from: 'From the ', rotL: 'Rotate left', rotR: 'Rotate right',
    roomsK: 'Room by room', roomsH: 'Every room, in the model and in render.',
    now: 'Now', fit: 'Fit-out', who: 'Who', of: (i, n) => `Room ${i} of ${n}`, prev: 'Previous', next: 'Next', close: 'Close room view',
    loading: 'Drawing the apartment', building: 'Building the plan', walker: 'The walker', moving: 'on the move',
    credits: 'Architecture: Raya Budzik · Interiors: Billie Shimoni · Model and visualisation: BZIK',
    ai: 'Room images are AI-assisted visualisations made from the apartment model.',
    keys: 'Esc closes · arrow keys step through rooms', noimg: 'No visualisation for this room yet', lang: 'עברית',
    plancv: 'Plan view of the RZ apartment with residents and one person walking between rooms.',
    isocv: 'Isometric cutaway of the RZ apartment at 1.20 m.'
  }
};
const IMG = {
  'Living': ['living-01', 'living-02'], 'Kitchen': ['kitchen-01', 'dining-01'], 'Master Bath': ['masterbath-01', 'masterbath-02'],
  'Walk-in': ['closet-01', 'closet-02'], 'Master Bedroom': ['master-01', 'master-02'], 'Hall': ['hall-01', 'hall-02'],
  'Work Nook': ['hall-02'], 'Bathroom': ['guestbath-01', 'guestbath-02'], 'Guest Entry': ['hall-01'],
  'Guest Room': ['guest-01', 'guest-02'], 'Study': ['study-01', 'study-02'], 'Guest WC': ['wc-01', 'wc-02'],
  'Laundry': ['laundry-01', 'laundry-02'], 'North Terrace': ['northterrace-01', 'northterrace-02'],
  'West Terrace': ['westterrace-01'], 'Lounge Terrace': []
};
const T = UI[lang], he = lang === 'he';
window.RZL = n => (he ? HE_NAME : EN_NAME)[n] || n;
window.RZUI = {
  lang, T, IMG,
  act: n => he ? HE_ACT[n] : window.RZ.act[n],
  notes: n => he ? HE_NOTES[n] : window.RZ.notes[n],
  cap: c => he ? (HE_CAP[c] || c) : c,
  dir: d => he ? (DIR[d] || d) : d
};

document.documentElement.lang = lang; document.documentElement.dir = he ? 'rtl' : 'ltr';
document.title = T.title;
document.querySelectorAll('[data-t]').forEach(el => { const v = T[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
document.querySelectorAll('[data-t-label]').forEach(el => { const v = T[el.dataset.tLabel]; if (typeof v === 'string') el.setAttribute('aria-label', v); });
const lb = document.getElementById('lang');
lb.textContent = T.lang;
lb.addEventListener('click', () => { try { localStorage.setItem('bzik-lang', he ? 'en' : 'he'); } catch (e) {} location.replace(location.pathname + location.hash); });

// Facts row and room index
const rooms = window.RZ.rooms;
let area = 0, ter = 0;
for (const r of rooms) { const a = r.r[2] * r.r[3] / 10000; if (/Terrace/.test(r.n)) ter++; else area += a; }
document.getElementById('f-area').textContent = Math.round(area) + ' m²';
document.getElementById('f-rooms').textContent = String(rooms.length - ter);
document.getElementById('f-ter').textContent = String(ter);

const M3D = { 'Living': 'Living room', 'Kitchen': 'Kitchen + dining', 'Master Bath': 'Master bath', 'Walk-in': 'Walk-in closet',
  'Master Bedroom': 'Master bedroom', 'Hall': 'Suite passage', 'Work Nook': 'Hall / work nook', 'Bathroom': 'Bathroom',
  'Guest Entry': 'Guest foyer', 'Guest Room': 'Guest room', 'Study': 'Home studio', 'Guest WC': 'Guest WC', 'Laundry': 'Laundry',
  'North Terrace': 'North terrace', 'West Terrace': 'Lounge terrace', 'Lounge Terrace': 'Lounge terrace' };
const frame = document.getElementById('viewer');
const post = msg => { try { frame.contentWindow.postMessage(msg, location.origin); } catch (e) {} };
const ORDER = rooms.map(r => r.n);
const panel = document.getElementById('card');
const areaOf = r => (r.r[2] * r.r[3] / 10000).toFixed(1) + ' m²';
let current = null;
function openRoom(n) {
  const r = rooms.find(x => x.n === n); if (!r) return;
  current = n;
  const i = ORDER.indexOf(n), nt = window.RZUI.notes(n), im = IMG[n] || [];
  document.getElementById('c-k').textContent = T.of(i + 1, ORDER.length);
  document.getElementById('c-name').textContent = window.RZL(n);
  document.getElementById('c-area').textContent = areaOf(r);
  document.getElementById('c-img').innerHTML = im.map(k => `<img src="img/${k}.webp" alt="" decoding="async">`).join('') || `<p class="noimg">${T.noimg}</p>`;
  document.getElementById('c-dl').innerHTML = `<dt>${T.fit}</dt><dd>${nt[0]}</dd>`;
  panel.hidden = false;
  document.querySelectorAll('.room').forEach(b => b.classList.toggle('on', b.dataset.room === n));
  post({ type: 'rz-room', name: M3D[n] });
}
function closeRoom() { panel.hidden = true; current = null; document.querySelectorAll('.room.on').forEach(b => b.classList.remove('on')); post({ type: 'rz-reset' }); }
const step = d => { if (current) openRoom(ORDER[(ORDER.indexOf(current) + d + ORDER.length) % ORDER.length]); };
document.getElementById('c-close').addEventListener('click', closeRoom);
document.getElementById('c-prev').addEventListener('click', () => step(-1));
document.getElementById('c-next').addEventListener('click', () => step(1));
addEventListener('keydown', e => { if (!current) return; if (e.key === 'Escape') closeRoom(); else if (e.key === 'ArrowRight') step(he ? -1 : 1); else if (e.key === 'ArrowLeft') step(he ? 1 : -1); });

// Load the model only when the stage comes near the screen.
const src = '../rz-3d/?embed=1&lang=' + lang;
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { frame.src = src; io.disconnect(); } }, { rootMargin: '400px' });
  io.observe(frame);
} else frame.src = src;

const grid = document.getElementById('rooms');
rooms.forEach((r, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'room'; b.dataset.room = r.n;
  const im = IMG[r.n] || [];
  const media = im.length
    ? `<img src="img/${im[0]}-s.webp" alt="" loading="lazy" decoding="async" width="560" height="420">`
    : `<span class="swatch" style="background:${window.RZ.palette[r.c] || '#eee'}"><em>${T.noimg}</em></span>`;
  b.innerHTML = `<span class="media">${media}</span><span class="meta"><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="nm">${window.RZL(r.n)}</span><span class="ar">${areaOf(r)}</span></span>`;
  b.addEventListener('click', () => {
    document.querySelector('.stage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    openRoom(r.n);
  });
  grid.appendChild(b);
});
})();
