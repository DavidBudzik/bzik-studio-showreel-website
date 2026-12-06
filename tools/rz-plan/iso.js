(() => {
const D = window.ISO, VIEWS = D.views, ORDER_V = ['se', 'ne', 'nw', 'sw'];
const NAME = { se: 'south-east', ne: 'north-east', nw: 'north-west', sw: 'south-west' };
const VERM = '#8E3159', INK = '#131313', PAPER = '#F3F3F0';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = document.getElementById('iso'), ctx = cv.getContext('2d');
let VN = 'se', M = VIEWS.se, FR, PXM, BW, BH, ex, ey, dv, det, DEPTH_PER_PX_UP;
function useView(v) {
  VN = v; M = VIEWS[v]; FR = M.frame; PXM = M.pxm; BW = M.W; BH = M.H; ex = M.ex; ey = M.ey; dv = M.d;
  det = ex[0] * ey[1] - ex[1] * ey[0]; DEPTH_PER_PX_UP = dv[2] / (ey[2] * PXM);
  cv.style.aspectRatio = `${BW} / ${BH}`;
}
useView('se');
function fit() { const dpr = Math.min(2, devicePixelRatio || 1); const w = Math.max(cv.clientWidth, 320);
  const h = F7.overlay ? (cv.clientHeight || w * BH / BW) : w * BH / BW;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
let CAM = { s: 1, tx: 0, ty: 0 }, camR = [0, 0, 1, 1], camInit = false;

// --- projection (plan cm -> background px of the current view)
function P(x, y, z = 0) { const X = x / 100, Y = -y / 100; return [(X * ex[0] + Y * ex[1] + z * ex[2] - FR.u0) * PXM, (FR.v1 - (X * ey[0] + Y * ey[1] + z * ey[2])) * PXM]; }
function depthAt(x, y) { const X = x / 100, Y = -y / 100; return M.Cd - (X * dv[0] + Y * dv[1]); }
function unP(u, v) { const a = u / PXM + FR.u0, b = FR.v1 - v / PXM; const X = (a * ey[1] - ex[1] * b) / det, Y = (ex[0] * b - a * ey[0]) / det; return [X * 100, -Y * 100]; }
// screen direction of a plan vector in a given view
const sdir = (m, dx, dy) => { const X = dx, Y = -dy; const u = X * m.ex[0] + Y * m.ex[1], v = -(X * m.ey[0] + Y * m.ey[1]); const L = Math.hypot(u, v) || 1; return [u / L, v / L]; };

// --- assets (per view, loaded on demand)
const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
const BG = {}, BGH = {}, DEPTHS = {}, PIMG = {}, PIMGH = {}, WIMG = {}, WIMGH = {};
const PEOPLE = D.people;          // view -> key -> {lo, hi}
async function loadView(v) {
  if (BG[v]) return;
  const m = VIEWS[v];
  const [bg, dimg] = await Promise.all([load(m.src), load(m.depth)]);
  const ps = PEOPLE[v] || {};
  await Promise.all(Object.keys(ps).map(k => load(ps[k].lo.src).then(im => PIMG[v + k] = im)));
  if (dimg) {
    const c = document.createElement('canvas'); c.width = dimg.width; c.height = dimg.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(dimg, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data, A = new Float32Array(c.width * c.height);
    const span = (m.zhi - m.zlo) / 65534;
    for (let i = 0, j = 0; i < A.length; i++, j += 4) { const q = px[j] * 256 + px[j + 1]; A[i] = q === 65535 ? Infinity : m.zlo + q * span; }
    DEPTHS[v] = A;
  }
  BG[v] = bg;
}
let hiWanted = false;
async function loadHiView(v) {
  if (BGH[v] !== undefined) return; BGH[v] = null;
  const ps = PEOPLE[v] || {};
  const jobs = [load(VIEWS[v].hi).then(im => BGH[v] = im), ...Object.keys(ps).map(k => load(ps[k].hi.src).then(im => PIMGH[v + k] = im))];
  if (!Object.keys(WIMGH).length) jobs.push(...Object.keys(D.walkhi).map(k => load(D.walkhi[k].src).then(im => WIMGH[k] = im)));
  await Promise.all(jobs);
}
function loadHi() { hiWanted = true; loadHiView(VN); }

// --- rooms
const ROOMS = window.RZ.rooms.map(r => ({ n: r.n, r: r.r }));
function roomAt(x, y) { return ROOMS.find(r => x >= r.r[0] && x <= r.r[0] + r.r[2] && y >= r.r[1] && y <= r.r[1] + r.r[3]); }
const CAST = window.RZ.cast;

// --- walker: 8 walking directions and the stop poses were rendered for the south-east camera;
// for the other cameras pick the sprite whose on-screen direction matches (mirroring stop poses when that is closer)
const SE = VIEWS.se, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const WDIR = {}; for (const k in D.walk) { const th = D.walk[k].theta * Math.PI / 180; WDIR[k] = sdir(SE, Math.sin(th), Math.cos(th)); }
let hv = [0, -1];
function bestKey(prefix, dx, dy) {
  const want = sdir(M, dx, dy); let best = null, bd = -9;
  for (let i = 0; i < 8; i++) { const d = WDIR[`${prefix}_${i}`]; const s = d[0] * want[0] + d[1] * want[1]; if (s > bd) { bd = s; best = `${prefix}_${i}`; } }
  return best;
}
function walker(t) {
  const w = F7.TOUR.at(t), s = w.s;
  const base = { x: w.x, y: w.y, room: w.room, cap: w.cap, open: w.open, alpha: w.alpha };
  if (s.walk) {
    const L = Math.hypot(w.dx, w.dy) || 1; hv = [lerp(hv[0], w.dx / L, 0.25), lerp(hv[1], w.dy / L, 0.25)];
    const stride = s.walk === 'carry' ? 90 : 120;
    return { ...base, key: bestKey(s.walk, hv[0], hv[1]), frame: Math.floor(w.d / stride * 16), flip: false };
  }
  if (s.stop === 'sit') return { ...base, key: null, sit: true, frame: Math.floor(w.tt * 12) };
  if (s.stop === 'gone') return { ...base, key: bestKey('walk', s.look[0], s.look[1]), frame: 0, flip: false };
  const key = 'stop_' + s.stop, want = sdir(M, s.look[0], s.look[1]), d = WDIR[key] || [0, 1];
  const flip = (-d[0] * want[0] + d[1] * want[1]) > (d[0] * want[0] + d[1] * want[1]) && VN !== 'se';
  return { ...base, key, frame: Math.floor(w.tt * 12), flip };
}

// --- drawing helpers
function sheetFrame(s, f) { f = ((f % s.n) + s.n) % s.n; return [(f % s.cols) * s.w, Math.floor(f / s.cols) * s.h]; }
const off = document.createElement('canvas'), octx = off.getContext('2d', { willReadFrequently: true });
function drawWalker(w, alpha, hi) {
  if (!w.key) return;
  const set = hi && WIMGH[w.key] ? D.walkhi : D.walk, imgs = set === D.walkhi ? WIMGH : WIMG, k = set === D.walkhi ? 2 : 1;
  const s = set[w.key], im = imgs[w.key]; if (!s || !im) return;
  const [ax, ay] = P(w.x, w.y);
  const axs = w.flip ? s.w - s.ax : s.ax;
  const ox = Math.round(ax * k - axs), oy = Math.round(ay * k - s.ay);
  off.width = s.w; off.height = s.h; octx.clearRect(0, 0, s.w, s.h);
  octx.save(); octx.translate(axs - 4 * k, s.ay + k); octx.scale(1, 0.5); octx.beginPath(); octx.arc(0, 0, 26 * k, 0, 6.283);
  octx.fillStyle = 'rgba(60,45,30,.16)'; octx.fill(); octx.restore();
  const [sx, sy] = sheetFrame(s, w.frame);
  octx.save(); if (w.flip) { octx.translate(s.w, 0); octx.scale(-1, 1); }
  octx.drawImage(im, sx, sy, s.w, s.h, 0, 0, s.w, s.h); octx.restore();
  const DEPTH = DEPTHS[VN];
  if (DEPTH) {   // hide whatever part of him is behind walls or furniture
    const img = octx.getImageData(0, 0, s.w, s.h), p = img.data, d0 = depthAt(w.x, w.y), up = DEPTH_PER_PX_UP / k;
    for (let j = 0; j < s.h; j++) {
      const Y = Math.floor((oy + j) / k); if (Y < 0 || Y >= BH) continue;
      const wd = d0 - up * Math.max(0, s.ay - j) - 0.12;
      for (let i = 0; i < s.w; i++) {
        const q = (j * s.w + i) * 4; if (!p[q + 3]) continue;
        const X = Math.floor((ox + i) / k); if (X < 0 || X >= BW) continue;
        if (DEPTH[Y * BW + X] < wd) p[q + 3] = 0;
      }
    }
    octx.putImageData(img, 0, 0);
  }
  ctx.globalAlpha = alpha; ctx.drawImage(off, ox / k, oy / k, s.w / k, s.h / k); ctx.globalAlpha = 1;
}
function drawPerson(key, fr, alpha, hi) {
  const rec = (PEOPLE[VN] || {})[key]; if (!rec) return;
  const useH = hi && PIMGH[VN + key], s = useH ? rec.hi : rec.lo, im = useH ? PIMGH[VN + key] : PIMG[VN + key]; if (!im) return;
  const [sx, sy] = sheetFrame(s, fr), k = useH ? 2 : 1;
  ctx.globalAlpha = alpha; ctx.drawImage(im, sx, sy, s.w, s.h, s.x / k, s.y / k, s.w / k, s.h / k); ctx.globalAlpha = 1;
}
function hullPts(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (up.length >= 2 && cr(up.at(-2), up.at(-1), p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function roomPoly(rm, z = 1.25) {
  const [x, y, w, h] = rm.r, c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  return hullPts([...c.map(([a, b]) => P(a, b, 0)), ...c.map(([a, b]) => P(a, b, z))]);
}
function spotlight(name, a) {
  const rm = ROOMS.find(r => r.n === name); if (!rm || a <= 0.01) return;
  const poly = roomPoly(rm);
  ctx.save(); ctx.globalAlpha = 0.55 * a; ctx.fillStyle = PAPER;
  ctx.beginPath(); ctx.rect(0, 0, BW, BH); poly.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath(); ctx.fill('evenodd');
  ctx.globalAlpha = a; ctx.setLineDash([7, 5]); ctx.lineWidth = 1.6; ctx.strokeStyle = VERM;
  ctx.beginPath(); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([i, j], k) => { const p = P(rm.r[0] + i * rm.r[2], rm.r[1] + j * rm.r[3], 0); k ? ctx.lineTo(...p) : ctx.moveTo(...p); }); ctx.closePath(); ctx.stroke();
  ctx.restore();
}
function labels() {
  ctx.save(); ctx.font = '500 22px "Satoshi", "Heebo", sans-serif'; ctx.letterSpacing = '0px'; ctx.textBaseline = 'middle';
  for (const rm of ROOMS) {
    const cx = rm.r[0] + rm.r[2] / 2, cy = rm.r[1] + rm.r[3] / 2;
    const [fx, fy] = P(cx, cy, 0), [lx, ly] = P(cx, cy, 1.55);
    ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(fx, fy, 3.5, 2, 0, 0, 6.283); ctx.fillStyle = INK; ctx.fill();
    const t = window.RZL ? window.RZL(rm.n) : rm.n, tw = ctx.measureText(t).width + 26;
    ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly - 38, tw, 38, 10); ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText(t, lx, ly - 18);
  }
  ctx.restore();
}
// north arrow for the current view, in screen space
function north() {
  const d = sdir(M, 0, -1), r = 22 * (cv.width / 1300), x = cv.width - r * 2.4, y = cv.height - r * 2.4;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fillStyle = 'rgba(246,245,241,.9)'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.stroke();
  const a = Math.atan2(d[1], d[0]); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
  ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.lineTo(r * .35, r * .25); ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.lineTo(-r * .35, r * .25); ctx.lineTo(0, 0); ctx.closePath(); ctx.stroke();
  ctx.rotate(-(a + Math.PI / 2)); ctx.font = `600 ${Math.round(r * .62)}px "Satoshi", "Heebo", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK;
  ctx.fillText('N', d[0] * r * 1.75, d[1] * r * 1.75);
  ctx.restore();
}

// --- interaction
let spot = 0, lastSpot = null;
function toBG(e) { const b = cv.getBoundingClientRect(); const px = (e.clientX - b.left) * cv.width / b.width, py = (e.clientY - b.top) * cv.height / b.height;
  return [(px - CAM.tx) / CAM.s, (py - CAM.ty) / CAM.s]; }
function pick(e) { const [u, v] = toBG(e);
  for (const z of [0, 0.45, 0.9]) { const [x, y] = unP(u, v + z * ey[2] * PXM); const r = roomAt(x, y); if (r) return r; }
  return null; }
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const r = pick(e); F7.hover = r ? r.n : null; cv.style.cursor = r ? 'zoom-in' : (F7.overlay ? 'zoom-out' : 'default'); } });
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') F7.hover = null; });
let downAt = null;
cv.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
cv.addEventListener('click', e => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const r = pick(e); if (r) F7.openFocus(r.n); else if (F7.overlay) F7.closeFocus();
});
function focusRect(name) {
  const rm = ROOMS.find(r => r.n === name); if (!rm) return null;
  const [x, y, w, h] = rm.r, c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  return hullPts([...c.map(([a, b]) => P(a, b, 0)), ...c.map(([a, b]) => P(a, b, 1.3))]);
}
function camera(snap) {
  const W = cv.width, H = cv.height; let tgt = [0, 0, BW, BH];
  const poly = F7.focus && focusRect(F7.focus);
  if (poly) { const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), pad = 40;
    tgt = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad]; }
  if (!camInit) { camR = tgt.slice(); camInit = true; }
  for (let k = 0; k < 4; k++) camR[k] = snap ? tgt[k] : camR[k] + (tgt[k] - camR[k]) * 0.14;
  const s = Math.min(W / camR[2], H / camR[3]);
  CAM = { s, tx: W / 2 - (camR[0] + camR[2] / 2) * s, ty: H / 2 - (camR[1] + camR[3] / 2) * s };
}
let veilRoom = null;
function veil() {
  if (F7.focus) veilRoom = F7.focus;
  const fa = F7.fa; if (fa < 0.01 || !veilRoom) return;
  const poly = focusRect(veilRoom);
  ctx.save(); ctx.beginPath(); ctx.rect(-4000, -4000, BW + 8000, BH + 8000);
  poly.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath();
  ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = fa; ctx.fillStyle = '#7f7f7f'; ctx.fill('evenodd');
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.6 * fa; ctx.fillStyle = PAPER; ctx.fill('evenodd');
  ctx.restore();
}

// --- rotation: four true-iso cameras, one per corner
let swap = 0;
async function rotate(dir) {
  const i = ORDER_V.indexOf(VN), nv = ORDER_V[(i + dir + 4) % 4];
  await loadView(nv); if (hiWanted || F7.overlay) loadHiView(nv);
  useView(nv); fit(); camInit = false; camera(true); swap = performance.now();
  F7.isoView = nv; document.dispatchEvent(new CustomEvent('isoview', { detail: { v: nv, name: NAME[nv] } }));
  for (const v of ORDER_V) loadView(v);
}

// --- loop
let last = performance.now(), t0 = performance.now();
function frame(now) {
  const bg = BG[VN]; if (!bg) return null;
  last = now; const age = (now - t0) / 1000;
  camera();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(CAM.s, 0, 0, CAM.s, CAM.tx, CAM.ty);
  const hi = !!(BGH[VN] && CAM.s > 1.05);
  ctx.globalAlpha = Math.min(1, age / 0.6, (now - swap) / 250 + 0.15);
  if (hi) ctx.drawImage(BGH[VN], 0, 0, BGH[VN].width / 2, BGH[VN].height / 2); else ctx.drawImage(bg, 0, 0);
  ctx.globalAlpha = 1;
  const pa = clamp((age - 0.5) / 0.6, 0, 1);
  const W = walker(F7.wT);
  // people and the walker, back to front along the view direction
  const items = CAST.map(c => ({ d: -depthAt(c.x, c.y), f: () => drawPerson(c.k, Math.floor(F7.rt[c.k] * 12), pa, hi) }));
  if (W.sit) items.push({ d: -depthAt(684, 404), f: () => drawPerson('walker_sit', W.frame, pa * W.alpha, hi) });
  else items.push({ d: -depthAt(W.x, W.y), f: () => drawWalker(W, pa * W.alpha, hi) });
  items.sort((a, b) => a.d - b.d).forEach(i => i.f());
  const hov = F7.overlay ? null : F7.hover;
  spot = lerp(spot, hov ? 1 : 0, 0.15); if (hov) lastSpot = hov;
  if (!F7.overlay) spotlight(lastSpot, spot);
  labels();
  veil();
  north();
  return { W };
}

(async () => {
  addEventListener('resize', () => { if (F7.view === 'iso') { fit(); camera(true); } });
  F7.iso = { draw: frame, fit, replay() { t0 = performance.now(); last = t0; }, snap() { camera(true); }, loadHi, rotate, view: () => VN, name: () => NAME[VN] };
  await Promise.all(Object.keys(D.walk).map(k => load(D.walk[k].src).then(im => WIMG[k] = im)));
  await loadView('se');
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  t0 = performance.now(); last = t0;
  if (F7.view === 'iso') fit();
  setTimeout(() => ORDER_V.forEach(v => loadView(v)), 1500);
})();
})();
