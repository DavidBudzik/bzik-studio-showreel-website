
(() => {
const F = window.F7;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOME = { cook: 'Kitchen', typist: 'Study' };
const ACT = window.RZ.act, NOTES = window.RZ.notes, ORDER = window.RZ.rooms.map(r => r.n);
const cap = document.getElementById('caption');
const cvs = { plan: document.getElementById('plan'), iso: document.getElementById('iso') };
const btn = { plan: document.getElementById('v-plan'), iso: document.getElementById('v-iso') };
const replay = document.getElementById('replay');
const dimsBtn = document.getElementById('dims');
const rotBox = document.getElementById('rot'), rotName = document.getElementById('rot-n');
const turn = d => { if (F.iso && F.view === 'iso') F.iso.rotate(d); };
document.getElementById('rot-l').addEventListener('click', () => turn(-1));
document.getElementById('rot-r').addEventListener('click', () => turn(1));
const U = window.RZUI, T = U.T, L = window.RZL;
document.addEventListener('isoview', e => { rotName.textContent = T.from + U.dir(e.detail.name); });
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return; if (e.key === '[') turn(-1); else if (e.key === ']') turn(1); });
dimsBtn.addEventListener('click', () => { F.dims = !F.dims; dimsBtn.setAttribute('aria-pressed', String(F.dims)); dimsBtn.textContent = F.dims ? T.dimsOff : T.dims; });
function show(v) {
  F.view = v;
  for (const k in cvs) { cvs[k].hidden = k !== v; btn[k].setAttribute('aria-pressed', String(k === v)); }
  replay.hidden = v !== 'plan'; dimsBtn.hidden = v !== 'plan'; rotBox.hidden = v !== 'iso';
  const m = F[v]; if (m) { m.fit(); m.snap && m.snap(); if (v === 'iso' && !F.overlay) m.replay(); if (v === 'iso' && F.overlay) m.loadHi(); }
  try { localStorage.setItem('rz-view', v); } catch (e) {}
}
btn.plan.addEventListener('click', () => show('plan'));
btn.iso.addEventListener('click', () => show('iso'));
replay.addEventListener('click', () => { F.plan && F.plan.replay(); F.wT = 0; });
// ---- focus mode
const field = document.querySelector('.field');
const card = { k: document.getElementById('c-k'), name: document.getElementById('c-name'), area: document.getElementById('c-area'),
  act: document.getElementById('c-act'), dl: document.getElementById('c-dl'), img: document.getElementById('c-img') };
let closeTimer = null, returnFocus = null;
function areaOf(n) { const r = (F.plan && F.plan.rooms.find(x => x.n === n)); return r ? (r.r[2] * r.r[3] / 10000).toFixed(1) + ' m\u00b2' : ''; }
function fillCard(n) {
  const i = ORDER.indexOf(n);
  card.k.textContent = T.of(i + 1, ORDER.length); card.name.textContent = L(n); card.area.textContent = areaOf(n);
  card.act.innerHTML = `<b>${T.now}</b>${U.act(n)}`;
  const nt = U.notes(n); card.dl.innerHTML = `<dt>${T.fit}</dt><dd>${nt[0]}</dd><dt>${T.who}</dt><dd>${nt[1]}</dd>`;
  const im = U.IMG[n] || []; card.img.innerHTML = im.map(k => `<img src="img/${k}.webp" alt="" decoding="async">`).join('') || `<p class="noimg">${T.noimg}</p>`;
  document.querySelectorAll('.card .views button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === F.view)));
}
F.openFocus = n => {
  if (!ORDER.includes(n)) return;
  clearTimeout(closeTimer);
  const first = !F.overlay;
  if (first) { returnFocus = document.activeElement; F.overlay = true; field.classList.add('focus'); document.body.classList.add('locked'); }
  F.focus = n; F.hover = n; fillCard(n);
  if (first) { const m = F[F.view]; if (m) m.fit(); document.getElementById('c-close').focus({ preventScroll: true }); }
  if (F.view === 'iso' && F.iso) F.iso.loadHi();
};
F.closeFocus = () => {
  if (!F.overlay) return;
  F.focus = null; F.hover = null;
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    F.overlay = false; field.classList.remove('focus'); document.body.classList.remove('locked');
    const m = F[F.view]; if (m) { m.fit(); m.snap(); }
    if (returnFocus && returnFocus.focus) returnFocus.focus({ preventScroll: true });
  }, reduce ? 0 : 420);
};
const step = d => { if (!F.focus) return; const i = ORDER.indexOf(F.focus); F.openFocus(ORDER[(i + d + ORDER.length) % ORDER.length]); };
document.getElementById('c-close').addEventListener('click', () => F.closeFocus());
document.getElementById('c-prev').addEventListener('click', () => step(-1));
document.getElementById('c-next').addEventListener('click', () => step(1));
document.querySelectorAll('.card .views button').forEach(b => b.addEventListener('click', () => { show(b.dataset.v); if (F.focus) fillCard(F.focus); }));
addEventListener('keydown', e => {
  if (!F.overlay) return;
  if (e.key === 'Escape') { e.preventDefault(); F.closeFocus(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
});
const all = document.getElementById('all');
all.addEventListener('click', () => { F.playAll = !F.playAll; all.textContent = F.playAll ? T.allOff : T.all; all.setAttribute('aria-pressed', String(F.playAll)); });

let last = performance.now(), lastCap = '', lastAct;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!reduce) {
    F.wT += dt;
    for (const k in F.rt) if (F.playAll || (F.focus || F.hover) === HOME[k]) F.rt[k] += dt;
  }
  F.fa += ((F.focus ? 1 : 0) - F.fa) * (reduce ? 1 : 0.14);
  const m = F[F.view]; const r = m ? m.draw(now) : null;
  let c;
  if (!r) c = `<b>${T.loading}</b>`;
  else if (r.building) c = `<b>${T.building}</b>`;
  else if (F.focus || F.hover) { const n = F.focus || F.hover; c = `<b>${L(n)}</b>${U.act(n)}`; }
  else c = `<b>${T.walker} · ${r.W.room ? L(r.W.room) : T.moving}</b>${U.cap(r.W.cap)}`;
  if (c !== lastCap) { cap.innerHTML = c; lastCap = c; }
  const act = F.focus || F.hover; if (act !== lastAct) { lastAct = act; document.querySelectorAll('.room').forEach(b => b.classList.toggle('on', b.dataset.room === act)); }
  requestAnimationFrame(loop);
}
let start = 'plan';
try { const s = localStorage.getItem('rz-view'); if (s === 'iso' || s === 'plan') start = s; } catch (e) {}
if (location.hash === '#iso') start = 'iso'; else if (location.hash === '#plan') start = 'plan';
const go = () => { show(start); if (start === 'plan') F.plan.replay(); requestAnimationFrame(loop); };
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
})();
