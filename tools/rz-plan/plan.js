(() => {
const RZ = window.RZ, PAL = RZ.palette;
const cv = document.getElementById('plan');
const ctx = cv.getContext('2d');
const CSS = getComputedStyle(document.documentElement);
const C = n => CSS.getPropertyValue('--' + n).trim();
const INK = C('ink'), PAPER = C('sheet'), VERM = C('vermilion');
const FONT = '"Satoshi", "Heebo", sans-serif';
const FURN = '#FBFAF6', SHADOW = 'rgba(70,52,34,0.13)';
const VW = 2200, VH = 1560, OX = 120, OY = 130;   // plan cm shifted into canvas, room for dimension strings
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const OAK = PAL.oak, OAK_D = PAL.oak_d, LINEN = PAL.linen, RUST = PAL.rust, OLIVE = PAL.olive, STONE2 = PAL.stone2;
const COLR = k => PAL[k] || k || FURN;

function fit() {
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  const w = cv.clientWidth || 600;
  const h = F7.overlay ? (cv.clientHeight || w * VH / VW) : w * VH / VW;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
}
let CAM = { s: 1, tx: 0, ty: 0 }, camR = [0, 0, VW, VH];
const ROOMS = RZ.rooms;
function focusRect(name) { const rm = ROOMS.find(r => r.n === name); return rm ? rm.r.slice() : null; }
function camera(snap) {
  const W = cv.width, H = cv.height; let tgt = [0, 0, VW, VH];
  const fr = F7.focus && focusRect(F7.focus);
  if (fr) { const pad = 50; tgt = [fr[0] + OX - pad, fr[1] + OY - pad, fr[2] + 2 * pad, fr[3] + 2 * pad]; }
  for (let k = 0; k < 4; k++) camR[k] = snap ? tgt[k] : camR[k] + (tgt[k] - camR[k]) * 0.14;
  const s = Math.min(W / camR[2], H / camR[3]);
  CAM = { s, tx: W / 2 - (camR[0] + camR[2] / 2) * s, ty: H / 2 - (camR[1] + camR[3] / 2) * s };
}

// ---------------- helpers
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, a, d) => clamp((t - a) / d);
const ease = x => x * x * (3 - 2 * x);
const eout = x => 1 - Math.pow(1 - x, 3);
const back = x => { const s = 1.7; x -= 1; return x * x * ((s + 1) * x + s) + 1; };
const lerp = (a, b, x) => a + (b - a) * x;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let SHADOWMODE = false;
function fs(fill = FURN, lw = 0.9) {
  if (SHADOWMODE) { ctx.fillStyle = SHADOW; ctx.fill(); return; }
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
}
function st(lw = 0.7, c = INK) { if (SHADOWMODE) return; ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke(); }
function rr(x, y, w, h, r = 0) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ln(x1, y1, x2, y2, lw = 0.6, c = INK) { if (SHADOWMODE) return; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); st(lw, c); }

// ---------------- room schedule (areas from the drawing rectangles, 100 units = 1 m)
(() => {
  const tb = document.getElementById('schedule'); if (!tb) return; let tot = 0;
  for (const rm of ROOMS) {
    const a = rm.r[2] * rm.r[3] / 10000; if (!/Terrace/.test(rm.n)) tot += a;
    const tr = document.createElement('tr'); tr.dataset.room = rm.n; tr.tabIndex = 0;
    tr.innerHTML = `<td><span class="sw" style="background:var(--${rm.c})"></span>${rm.n}</td><td>${a.toFixed(1)} m²</td>`;
    tb.appendChild(tr);
  }
  const tr = document.createElement('tr'); tr.className = 'total';
  tr.innerHTML = `<td>Internal area (excl. terraces)</td><td>${tot.toFixed(1)} m²</td>`; tb.appendChild(tr);
})();

// ---------------- walls, windows, doors
function polyPath(list) { ctx.beginPath(); for (const p of list) { p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); } }
function hatch(x0, y0, x1, y1, step = 6, lw = 0.55, c = INK) {
  ctx.beginPath();
  for (let k = x0 - (y1 - y0); k < x1; k += step) { ctx.moveTo(k, y1); ctx.lineTo(k + (y1 - y0), y0); }
  ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke();
}
function drawWalls(a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  polyPath(RZ.walls); ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke();
  polyPath(RZ.walls); ctx.fillStyle = PAPER; ctx.fill();
  ctx.save(); polyPath(RZ.walls); ctx.clip(); hatch(-20, -20, 2000, 1340, 6, 0.55); ctx.restore();
  ctx.restore();
}
function windows(a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  for (const [x0, y0, x1, y1] of RZ.windows) {
    ctx.fillStyle = PAPER; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (x1 - x0 > y1 - y0) { const T = y1 - y0; for (const d of [0.5, T / 2, T - 0.5]) ln(x0, y0 + d, x1, y0 + d, 0.7); ln(x0, y0, x0, y1, 0.9); ln(x1, y0, x1, y1, 0.9); }
    else { const T = x1 - x0; for (const d of [0.5, T / 2, T - 0.5]) ln(x0 + d, y0, x0 + d, y1, 0.7); ln(x0, y0, x1, y0, 0.9); ln(x0, y1, x1, y1, 0.9); }
  }
  ctx.restore();
}
function doors(t, s) {
  RZ.doors.forEach(([hx, hy, r, a0, a1], i) => {
    const p = eout(prog(t, s + i * 0.07, 0.5)); if (p <= 0) return;
    const a = lerp(a0, a1, p) * Math.PI / 180, A0 = a0 * Math.PI / 180;
    ctx.save(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(hx, hy, r, Math.min(A0, a), Math.max(A0, a)); st(0.6); ctx.restore();
    ln(hx, hy, hx + r * Math.cos(a), hy + r * Math.sin(a), 1.6);
  });
}
// front door: a pair of leaves in the south wall, swinging into the living room as the walker passes
function frontDoor(open, a) {
  if (a <= 0) return; const D = RZ.front; ctx.save(); ctx.globalAlpha = a;
  const leaf = (h, r, c0, c1) => {
    const A0 = c0 * Math.PI / 180, A = lerp(c0, c1, open) * Math.PI / 180;
    if (open > 0.02) { ctx.save(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(h[0], h[1], r, Math.min(A0, A), Math.max(A0, A)); st(0.6); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(h[0] + r * Math.cos(A), h[1] + r * Math.sin(A)); ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke();
  };
  leaf(D.hinge, D.leaf, D.closed, D.open); leaf(D.hinge2, D.leaf2, D.closed2, D.open2);
  ctx.restore();
}
function landing(a) {
  if (a <= 0) return; const [x, y, w, h] = RZ.landing; ctx.save(); ctx.globalAlpha = a;
  rr(x, y, w, h); ctx.fillStyle = '#E9E5DC'; ctx.fill(); st(0.6);
  for (let yy = y + 30; yy < y + h; yy += 30) ln(x, yy, x + w, yy, 0.35, 'rgba(31,29,26,.4)');
  ctx.restore();
}

// ---------------- floors
function floor(rm, p) {
  if (p <= 0) return; const [x, y, w, h] = rm.r;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h * ease(p)); ctx.clip();
  ctx.fillStyle = C(rm.c); ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 0.28; const lc = INK;
  if (rm.k === 'tile') {
    for (let gx = x; gx < x + w; gx += 40) ln(gx, y, gx, y + h, 0.5, lc);
    for (let gy = y; gy < y + h; gy += 40) ln(x, gy, x + w, gy, 0.5, lc);
  } else if (rm.k === 'deck') {
    for (let gy = y + 10; gy < y + h; gy += 14) ln(x, gy, x + w, gy, 0.5, lc);
  } else {
    const R = rng(x * 7 + y); ctx.globalAlpha = 0.16;
    for (let gy = y + 18; gy < y + h; gy += 20) { ln(x, gy, x + w, gy, 0.5, lc); for (let k = 0; k < 2; k++) { const jx = x + R() * w; ln(jx, gy, jx, gy + 20, 0.5, lc); } }
  }
  ctx.restore();
}
function labels(a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'alphabetic';
  for (const rm of ROOMS) {
    const [lx, ly] = rm.lab;
    const nm = window.RZL ? window.RZL(rm.n) : rm.n;
    ctx.font = '500 21px ' + FONT; ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
    const tw = Math.max(ctx.measureText(nm).width, 64);
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.roundRect(lx - 10, ly - 24, tw + 20, 52, 10); ctx.fill();
    ctx.fillStyle = INK; ctx.fillText(nm, lx, ly);
    ctx.font = '400 15px ' + FONT;
    ctx.fillStyle = 'rgba(19,19,19,.55)';
    ctx.fillText((rm.r[2] * rm.r[3] / 10000).toFixed(1) + ' m²', lx, ly + 19);
  }
  ctx.restore();
}

// ---------------- dimensions (toggle), north arrow, scale bar
const tick = (x, y) => ln(x - 5, y + 5, x + 5, y - 5, 1);
function chainH(y, xs, ref) {
  ln(xs[0], y, xs.at(-1), y, 0.6);
  for (const x of xs) { tick(x, y); ln(x, y - 9, x, ref, 0.4); }
  ctx.textAlign = 'center';
  for (let i = 0; i < xs.length - 1; i++) ctx.fillText(((xs[i + 1] - xs[i]) / 100).toFixed(2), (xs[i] + xs[i + 1]) / 2, y - 8);
}
function chainV(x, ys, ref) {
  ln(x, ys[0], x, ys.at(-1), 0.6);
  for (const y of ys) { tick(x, y); ln(x - 9, y, ref, y, 0.4); }
  for (let i = 0; i < ys.length - 1; i++) { ctx.save(); ctx.translate(x - 8, (ys[i] + ys[i + 1]) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(((ys[i + 1] - ys[i]) / 100).toFixed(2), 0, 0); ctx.restore(); }
}
function dims(a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  ctx.font = '400 13px "Satoshi", "Heebo", sans-serif'; ctx.fillStyle = INK;
  chainH(-50, [296, 800, 1300, 1645, 1960], 128);          // rooms along the north wall
  chainH(-95, [0, 1965], -60);                              // overall with terrace
  chainV(-50, [135, 705, 1295], 290);                       // west face of the flat
  chainV(-95, [0, 1255], -60);
  chainH(1350, [1380, 1665, 1960], 1300);                   // study + guest room
  chainV(2015, [140, 605, 870, 1295], 1965);                // east face
  // room sizes inside the dimensioned rooms
  ctx.font = '400 11px "Satoshi", "Heebo", sans-serif'; ctx.fillStyle = 'rgba(31,29,26,.8)';
  for (const rm of ROOMS) { if (/Terrace/.test(rm.n)) continue; const [x, y, w, h] = rm.r; const [lx, ly] = rm.lab;
    ctx.textAlign = 'left'; ctx.fillText(`${(w / 100).toFixed(2)} × ${(h / 100).toFixed(2)}`, lx, ly + 34); }
  ctx.restore();
}
function northScale(a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  const by = 1395, bx = 0; ctx.textAlign = 'left';
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? PAPER : INK; ctx.fillRect(bx + i * 100, by, 100, 8); }
  ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.strokeRect(bx, by, 500, 8);
  ctx.fillStyle = INK; ctx.font = '400 12px "Satoshi", "Heebo", sans-serif';
  ['0', '1', '2', '3', '4', '5 m'].forEach((s, i) => ctx.fillText(s, bx + i * 100 - 3, by + 26));
  const nx = 640, ny = 1400; circ(nx, ny, 22); st(0.8);
  ctx.beginPath(); ctx.moveTo(nx, ny - 28); ctx.lineTo(nx + 9, ny + 7); ctx.lineTo(nx, ny); ctx.closePath(); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.moveTo(nx, ny - 28); ctx.lineTo(nx - 9, ny + 7); ctx.lineTo(nx, ny); ctx.closePath(); st(0.8);
  ctx.font = '600 14px "Satoshi", "Heebo", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', nx, ny - 34);
  ctx.restore();
}

// ---------------- furniture vocabulary
function sofaL(w, d, n = 3, fill = LINEN) {        // back at top, seat facing +y
  rr(-w / 2, -d / 2, w, d, 10); fs(fill); if (SHADOWMODE) return;
  rr(-w / 2, -d / 2, w, 20, 8); fs(fill); rr(-w / 2, -d / 2, 22, d, 8); fs(fill); rr(w / 2 - 22, -d / 2, 22, d, 8); fs(fill);
  const cw = (w - 44) / n; for (let i = 0; i < n; i++) { rr(-w / 2 + 22 + i * cw + 1, -d / 2 + 21, cw - 2, d - 23, 5); fs(fill, 0.7); }
}
const pillow = (x, y, w, h, c) => { rr(x, y, w, h, 5); fs(c, 0.7); };
function bedL(w, h, throwC = RUST) {                // headboard at top
  rr(-w / 2, -h / 2, w, h, 3); fs(); if (SHADOWMODE) return;
  rr(-w / 2, -h / 2, w, 14, 2); fs(OAK);
  pillow(-w / 2 + 10, -h / 2 + 20, w / 2 - 15, 42, '#FBFAF6'); pillow(5, -h / 2 + 20, w / 2 - 15, 42, '#FBFAF6');
  ctx.beginPath(); ctx.moveTo(-w / 2 + 3, -h / 2 + 76); ctx.bezierCurveTo(-20, -h / 2 + 70, 20, -h / 2 + 84, w / 2 - 3, -h / 2 + 74);
  ctx.lineTo(w / 2 - 3, h / 2 - 3); ctx.lineTo(-w / 2 + 3, h / 2 - 3); ctx.closePath(); fs('#F2EEE6', 0.8);
  rr(-w / 2 + 3, h / 2 - 48, w - 6, 40, 3); fs(throwC, 0.7);
  for (let x = -w / 2 + 10; x < w / 2 - 6; x += 9) ln(x, h / 2 - 46, x, h / 2 - 10, 0.35);
  const R = rng(9); for (let i = 0; i < 6; i++) { const sx = -w / 2 + 14 + R() * (w - 40), sy = -h / 2 + 90 + R() * (h - 150); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.bezierCurveTo(sx + 8, sy + 8, sx + 16, sy - 4, sx + 24, sy + (R() - .5) * 20); st(0.4); }
}
function armchairL(w, d, fill, round) {            // back at top, facing +y
  if (round) { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, d / 2, 0, 0, 6.283); fs(fill); if (SHADOWMODE) return;
    ctx.beginPath(); ctx.ellipse(0, d * .1, w * .32, d * .3, 0, 0, 6.283); fs(fill, 0.7); return; }
  rr(-w / 2, -d / 2, w, d, 12); fs(fill); if (SHADOWMODE) return;
  rr(-w / 2, -d / 2, w, 20, 8); fs(fill, 0.8); rr(-w / 2, -d / 2, 16, d, 7); fs(fill, 0.8); rr(w / 2 - 16, -d / 2, 16, d, 7); fs(fill, 0.8);
  rr(-w / 2 + 17, -d / 2 + 21, w - 34, d - 24, 6); fs(fill, 0.7);
}
function loungeL(w, d, fill) {                      // low lounge chair, back at top
  rr(-w / 2, -d / 2, w, d, 16); fs(fill); if (SHADOWMODE) return;
  rr(-w / 2 + 10, -d / 2 + 18, w - 20, d - 26, 10); fs(fill, 0.7);
  ctx.beginPath(); ctx.moveTo(-w / 2 + 2, -d / 2 + 14); ctx.bezierCurveTo(-w / 4, -d / 2 + 4, w / 4, -d / 2 + 4, w / 2 - 2, -d / 2 + 14); st(0.6);
}
const chairL = () => { rr(-15, -14, 30, 28, 5); fs(); if (!SHADOWMODE) { ctx.beginPath(); ctx.moveTo(-15, -10); ctx.bezierCurveTo(-8, -20, 8, -20, 15, -10); st(0.7); } };
const officeL = () => { rr(-21, -20, 42, 38, 10); fs(); rr(-24, -26, 48, 13, 6); fs(); rr(-27, -12, 7, 26, 3); fs(); rr(20, -12, 7, 26, 3); fs(); };
function wcL() { rr(-19, -26, 38, 16, 3); fs(); ctx.beginPath(); ctx.ellipse(0, 6, 17, 22, 0, 0, 6.283); fs(); if (!SHADOWMODE) { ctx.beginPath(); ctx.ellipse(0, 8, 10, 14, 0, 0, 6.283); st(0.5); } }
function plant(cx, cy, r, seed) {
  circ(cx, cy, r * .45); fs(); const R = rng(seed);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + (R() - .5) * .4, L = r * (.75 + R() * .3); ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * L * .55, cy + Math.sin(a) * L * .55, L * .5, L * .17, a, 0, 6.283); fs('#E4E7D8', 0.7); ln(cx + Math.cos(a) * L * .1, cy + Math.sin(a) * L * .1, cx + Math.cos(a) * L, cy + Math.sin(a) * L, 0.45); }
}
function tree(cx, cy, r, seed) {
  circ(cx, cy, r * .42); fs(STONE2); if (SHADOWMODE) { circ(cx, cy, r); ctx.fill(); return; }
  const R = rng(seed);
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = r * (.25 + R() * .72), L = 7 + R() * 7; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; ctx.beginPath(); ctx.ellipse(x, y, L, L * .3, a + (R() - .5), 0, 6.283); fs('#C9D0B3', 0.55); }
}
function rugBerber(x, y, w, h, c = 'rgba(251,250,246,.72)') {
  rr(x, y, w, h); fs(c, 0.7); if (SHADOWMODE) return;
  ctx.save(); rr(x + 10, y + 10, w - 20, h - 20); ctx.clip(); ctx.beginPath();
  const s = 34; for (let yy = y; yy < y + h + s; yy += s) for (let xx = x; xx < x + w + s; xx += s) { ctx.moveTo(xx, yy - s / 2); ctx.lineTo(xx + s / 2, yy); ctx.lineTo(xx, yy + s / 2); ctx.lineTo(xx - s / 2, yy); ctx.closePath(); }
  st(0.4, 'rgba(31,29,26,.38)'); ctx.restore(); rr(x + 10, y + 10, w - 20, h - 20); st(0.45, 'rgba(31,29,26,.45)');
  for (let xx = x + 4; xx < x + w; xx += 7) { ln(xx, y - 5, xx, y, 0.35); ln(xx, y + h, xx, y + h + 5, 0.35); }
}
function hob(x, y) { rr(x - 22, y - 26, 44, 52, 2); fs('#2B2926'); if (SHADOWMODE) return;
  for (const [a, b, r] of [[-10, -12, 8], [10, -12, 6], [-10, 12, 6], [10, 12, 8]]) { circ(x + a, y + b, r); st(0.6, '#BDB6AA'); } }
function sink(x, y) { rr(x - 16, y - 20, 32, 40, 6); fs('#E7EEEE'); if (!SHADOWMODE) { circ(x, y + 8, 3); st(0.6); } }
function wardrobe(x, y, w, h) {
  rr(x, y, w, h); fs(); if (SHADOWMODE) return;
  const along = w >= h; const n = Math.max(1, Math.round((along ? w : h) / 60));
  if (along) { ln(x + 3, y + h / 2, x + w - 3, y + h / 2, 0.5); for (let k = 1; k < n; k++) ln(x + w * k / n, y, x + w * k / n, y + h, 0.5);
    ctx.beginPath(); let i = 0; for (let xx = x + 4; xx < x + w - 2; xx += 8, i++) { const Y = i % 2 ? y + h - 4 : y + 4; i ? ctx.lineTo(xx, Y) : ctx.moveTo(xx, Y); } st(0.45); }
  else { ln(x + w / 2, y + 3, x + w / 2, y + h - 3, 0.5); for (let k = 1; k < n; k++) ln(x, y + h * k / n, x + w, y + h * k / n, 0.5); }
}
function shelf(x, y, w, h) { rr(x, y, w, h); fs(OAK); if (SHADOWMODE) return; const R = rng(4); let yy = y + 4; while (yy < y + h - 4) { ln(x + 4, yy, x + 4 + (w - 10) * (.5 + R() * .5), yy, 0.5); yy += 5 + R() * 4; } }

function drawF(f) {
  const P = (cx, cy, rot, fn) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); fn(); ctx.restore(); };
  switch (f.t) {
    case 'rug': return rugBerber(f.x, f.y, f.w, f.h);
    case 'runner': rr(f.x, f.y, f.w, f.h, 2); fs('rgba(251,250,246,.6)', 0.6); if (!SHADOWMODE) for (let x = f.x + 10; x < f.x + f.w; x += 14) ln(x, f.y + 8, x, f.y + f.h - 8, 0.35, 'rgba(31,29,26,.4)'); return;
    case 'sofa': return P(f.cx, f.cy, f.rot, () => { sofaL(f.w, f.d, f.n, COLR(f.c)); if (!SHADOWMODE && f.pillows) { pillow(-f.w / 2 + 28, -f.d / 2 + 24, 32, 24, COLR(f.pillows[0])); pillow(f.w / 2 - 60, -f.d / 2 + 24, 32, 24, COLR(f.pillows[1])); } });
    case 'armchair': return P(f.cx, f.cy, f.rot, () => armchairL(f.w, f.d, COLR(f.c), f.round));
    case 'lounge': return P(f.cx, f.cy, f.rot, () => loungeL(f.w, f.d, COLR(f.c)));
    case 'chair': return P(f.cx, f.cy, f.rot, chairL);
    case 'officechair': return P(f.cx, f.cy, f.rot, officeL);
    case 'coffee': rr(f.x, f.y, f.w, f.h, 28); fs(OAK); if (!SHADOWMODE) { rr(f.x + 18, f.y + 14, 40, 30, 1); fs(); circ(f.x + f.w - 30, f.y + f.h / 2, 7); fs(); } return;
    case 'sidetable': circ(f.cx, f.cy, f.r); fs(COLR(f.c)); if (!SHADOWMODE && f.r > 25) { circ(f.cx, f.cy, f.r * .6); st(0.4); } return;
    case 'bench': rr(f.x, f.y, f.w, f.h, 2); fs(OAK); if (!SHADOWMODE) { ln(f.x + 40, f.y + f.h / 2, f.x + f.w - 40, f.y + f.h / 2, 0.8); circ(f.x + 20, f.y + f.h / 2, 8); st(0.6); } return;
    case 'table': rr(f.x, f.y, f.w, f.h, 3); fs(COLR(f.c)); if (!SHADOWMODE) { rr(f.x + 6, f.y + 6, f.w - 12, f.h - 12, 2); st(0.4); } return;
    case 'pendant': if (SHADOWMODE) return; ctx.save(); ctx.setLineDash([2.5, 2.5]); circ(f.cx, f.cy, 13); st(0.6); circ(f.cx, f.cy, 31); st(0.35, 'rgba(31,29,26,.5)'); ctx.restore(); ln(f.cx - 4, f.cy, f.cx + 4, f.cy, 0.5); ln(f.cx, f.cy - 4, f.cx, f.cy + 4, 0.5); return;
    case 'island': rr(f.x, f.y, f.w, f.h, 2); fs(OAK); if (!SHADOWMODE) { rr(f.x + 5, f.y + 5, f.w - 10, f.h - 10, 1); st(0.4); hob(...f.hob); } return;
    case 'stool': circ(f.cx, f.cy, f.r || 14); fs(COLR(f.c)); if (!SHADOWMODE) { circ(f.cx, f.cy, (f.r || 14) * .62); st(0.45); } return;
    case 'tall': rr(f.x, f.y, f.w, f.h); fs(STONE2); if (!SHADOWMODE) { for (let y = f.y + 60; y < f.y + f.h; y += 60) ln(f.x, y, f.x + f.w, y, 0.5); ln(f.x + 4, f.y + 3, f.x + 4, f.y + f.h - 3, 0.4); if (f.sink) sink(...f.sink); } return;
    case 'counter': rr(f.x, f.y, f.w, f.h); fs(STONE2); if (!SHADOWMODE) { ln(f.x, f.y + 4, f.x + f.w, f.y + 4, 0.4); if (f.sink) sink(...f.sink); } return;
    case 'fridge': rr(f.x, f.y, f.w, f.h); fs(); if (!SHADOWMODE) { ln(f.x + f.w / 2, f.y, f.x + f.w / 2, f.y + f.h, 0.6); ln(f.x + 6, f.y + f.h - 8, f.x + f.w / 2 - 6, f.y + f.h - 8, 0.5); ln(f.x + f.w / 2 + 6, f.y + f.h - 8, f.x + f.w - 6, f.y + f.h - 8, 0.5); } return;
    case 'vanity': rr(f.x, f.y, f.w, f.h, 2); fs(STONE2); if (!SHADOWMODE) { ctx.beginPath(); ctx.ellipse(f.x + f.w / 2, f.y + f.h / 2, 24, 14, 0, 0, 6.283); fs('#EEF3F3', 0.6); } return;
    case 'wc': return P(f.cx, f.cy, f.rot, wcL);
    case 'basin': circ(f.cx, f.cy, f.r); fs('#EEF3F3'); if (!SHADOWMODE) { circ(f.cx, f.cy, 3); st(0.5); } return;
    case 'shower': rr(f.x, f.y, f.w, f.h, 2); fs('rgba(222,236,238,.85)', 0.6); if (!SHADOWMODE) { ln(f.x, f.y, f.x + f.w, f.y + f.h, 0.4); ln(f.x + f.w, f.y, f.x, f.y + f.h, 0.4); circ(f.x + f.w / 2, f.y + f.h / 2, 4); st(0.5); } return;
    case 'washer': rr(f.x, f.y, f.w, f.h); fs(); if (!SHADOWMODE) { ln(f.x, f.y + f.h / 2, f.x + f.w, f.y + f.h / 2, 0.6); circ(f.x + f.w / 2, f.y + f.h / 4, 18); st(0.6); circ(f.x + f.w / 2, f.y + 3 * f.h / 4, 18); st(0.6); } return;
    case 'wardrobe': return wardrobe(f.x, f.y, f.w, f.h);
    case 'bed': return P(f.cx, f.cy, f.rot, () => bedL(f.w, f.h, COLR(f.throw)));
    case 'nightstand': if (f.round) { circ(f.x + f.w / 2, f.y + f.h / 2, f.w / 2); fs(OAK); if (!SHADOWMODE) { circ(f.x + f.w / 2, f.y + f.h / 2, 10); fs(); circ(f.x + f.w / 2, f.y + f.h / 2, 3); st(0.5); } return; }
      rr(f.x, f.y, f.w, f.h, 2); fs(OAK); if (!SHADOWMODE) { circ(f.x + f.w / 2, f.y + f.h / 2, 11); fs(); circ(f.x + f.w / 2, f.y + f.h / 2, 3); st(0.5); } return;
    case 'desk': { rr(f.x, f.y, f.w, f.h, 2); fs(OAK); if (SHADOWMODE) return; const ly = f.lap || f.y + f.h / 2; rr(f.x + 12, ly - 17, 26, 34, 1); fs(); ln(f.x + 18, ly - 9, f.x + 32, ly - 9, .45); circ(f.x + f.w / 2, f.y + 16, 8); fs(); return; }
    case 'pouf': rr(f.x, f.y, f.w, f.h, 10); fs(COLR(f.c)); if (!SHADOWMODE) { rr(f.x + 8, f.y + 8, f.w - 16, f.h - 16, 7); st(0.5); } return;
    case 'grill': rr(f.x, f.y, f.w, f.h, 2); fs(STONE2); if (!SHADOWMODE) { rr(f.x + 6, f.y + 28, f.w - 12, f.h - 56, 2); fs('#2B2926'); for (let y = f.y + 34; y < f.y + f.h - 30; y += 8) ln(f.x + 9, y, f.x + f.w - 9, y, 0.5, '#8D877C'); } return;
    case 'pot': circ(f.cx, f.cy, f.r); fs(STONE2); if (SHADOWMODE) return; plant(f.cx, f.cy, f.r * 0.85, f.seed); return;
    case 'shelf': return shelf(f.x, f.y, f.w, f.h);
    case 'plant': return plant(f.cx, f.cy, f.r, f.seed);
    case 'tree': return tree(f.cx, f.cy, f.r, f.seed);
    case 'planter': { rr(f.x, f.y, f.w, f.h, 2); fs(STONE2); if (SHADOWMODE) return; const R = rng(f.seed);
      for (let xx = f.x + 12; xx < f.x + f.w - 6; xx += 22) for (let i = 0; i < 6; i++) { const a = R() * 6.283, L = 8 + R() * 5; ctx.beginPath(); ctx.ellipse(xx + Math.cos(a) * 5, f.y + f.h / 2 + Math.sin(a) * 4, L, L * .28, a, 0, 6.283); fs('#CDD3B8', 0.5); } return; }
  }
}
const centre = f => f.cx != null ? [f.cx, f.cy] : [f.x + f.w / 2, f.y + f.h / 2];
const S0 = 3.0;
const FURNITURE = RZ.furniture.map(f => { const [cx, cy] = centre(f); const soft = f.t === 'rug' || f.t === 'runner' || f.t === 'pendant';
  return { f, cx, cy, sh: !soft, s: S0 + (soft ? 0 : 0.25) + (cx + cy) / 3300 * 1.5 }; });
function drawItem(it, p) {
  if (p <= 0) return;
  const s = p < 1 ? lerp(0.75, 1, back(p)) : 1, a = clamp(p * 2.2);
  ctx.save(); ctx.translate(it.cx, it.cy); ctx.scale(s, s); ctx.translate(-it.cx, -it.cy);
  if (it.sh) { ctx.save(); ctx.globalAlpha = a; ctx.translate(-7, 7); SHADOWMODE = true; drawF(it.f); SHADOWMODE = false; ctx.restore(); }
  ctx.globalAlpha = a; drawF(it.f); ctx.restore();
}

// ---------------- figures (sprite loops rendered from the rigged models)
const SPR = window.__SPRITES__ || {};
const imgs = {};
for (const k in SPR) { const im = new Image(); im.src = SPR[k].src; imgs[k] = im; }
function sprite(key, frame, x, y, rot, a) {
  const s = SPR[key], im = imgs[key]; if (!s || !im.complete || !im.naturalWidth) return;
  const u = 100 / (s.pxm || 320), ax = s.ax ?? 200, ay = s.ay ?? 200;
  const f = ((frame % s.n) + s.n) % s.n, col = f % s.cols, row = Math.floor(f / s.cols);
  const dx = (s.ox - ax) * u, dy = (s.oy - ay) * u, dw = s.w * u, dh = s.h * u;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot);
  ctx.save(); ctx.globalAlpha = a * 0.5; ctx.translate(-6, 6); ctx.filter = 'blur(3px) brightness(0) opacity(.18)';
  ctx.drawImage(im, col * s.w, row * s.h, s.w, s.h, dx, dy, dw, dh); ctx.restore();
  ctx.drawImage(im, col * s.w, row * s.h, s.w, s.h, dx, dy, dw, dh);
  ctx.restore();
}
const face = (dx, dy) => Math.atan2(dy, dx) - Math.PI / 2;   // sprites face +y (down) at rest
// residents rendered in place from the plan camera: drawn unrotated at their anchor
const CAST = RZ.cast;
const PKEY = { walk: 'w_walk', carry: 'w_carry', arrive: 'w_idle', idle: 'w_idle', lean: 'w_lean', phone: 'w_phone', talk: 'w_talk', gone: 'w_walk' };
let wRot = face(0, -1);
function walker(t) {
  const w = F7.TOUR.at(t), s = w.s;
  const tgt = face(w.dx, w.dy), k = s.walk ? 0.22 : 0.1;
  let dr = tgt - wRot; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); wRot += dr * k;
  const frame = s.walk ? Math.floor(w.d / (s.walk === 'carry' ? 92 : 120) * 16) : (s.stop === 'gone' ? 0 : Math.floor(w.tt * 12));
  return { x: w.x, y: w.y, key: s.stop === 'sit' ? null : PKEY[w.kind], sit: s.stop === 'sit', frame, room: w.room, cap: w.cap, open: w.open, alpha: w.alpha };
}

// ---------------- hover / tap / focus
function roomAt(px, py) { return ROOMS.find(r => px >= r.r[0] && px <= r.r[0] + r.r[2] && py >= r.r[1] && py <= r.r[1] + r.r[3]); }
function toPlan(e) { const b = cv.getBoundingClientRect(); const px = (e.clientX - b.left) * cv.width / b.width, py = (e.clientY - b.top) * cv.height / b.height;
  return [(px - CAM.tx) / CAM.s - OX, (py - CAM.ty) / CAM.s - OY]; }
let downAt = null;
cv.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
cv.addEventListener('click', e => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const r = roomAt(...toPlan(e));
  if (r) F7.openFocus(r.n); else if (F7.overlay) F7.closeFocus();
});
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const r = roomAt(...toPlan(e)); F7.hover = r ? r.n : null; cv.style.cursor = r ? 'zoom-in' : (F7.overlay ? 'zoom-out' : 'default'); } });
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') F7.hover = null; });
document.querySelectorAll('#schedule tr[data-room]').forEach(tr => {
  const n = tr.dataset.room;
  tr.addEventListener('mouseenter', () => F7.hover = n); tr.addEventListener('mouseleave', () => F7.hover = null);
  tr.addEventListener('focus', () => F7.hover = n); tr.addEventListener('blur', () => F7.hover = null);
  tr.addEventListener('click', () => F7.openFocus(n));
  tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); F7.openFocus(n); } });
});
function spotlight(name, a) {
  const rm = ROOMS.find(r => r.n === name); if (!rm || a <= 0) return;
  const [x, y, w, h] = rm.r;
  ctx.save(); ctx.globalAlpha = 0.5 * a; ctx.fillStyle = PAPER;
  ctx.beginPath(); ctx.rect(-80, -80, 2140, 1480); ctx.rect(x, y, w, h); ctx.fill('evenodd');
  ctx.globalAlpha = a; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.6; ctx.strokeStyle = VERM; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.restore();
}

// ---------------- timeline
const T_FIG = 5.2, T_LAB = 5.6;
let t0 = performance.now(), dimA = 0;
function frame(now) {
  const t = reduce ? 99 : (now - t0) / 1000;
  camera();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(CAM.s, 0, 0, CAM.s, CAM.tx, CAM.ty);
  ctx.translate(OX, OY);

  ROOMS.forEach((rm, i) => floor(rm, prog(t, 1.2 + i * 0.07, 0.6)));
  landing(ease(prog(t, 1.2, 0.5)));
  const wa = eout(prog(t, 0, 0.5));
  ctx.save(); ctx.beginPath(); ctx.rect(-100, -100, 2200, lerp(0, 1460, eout(prog(t, 0, 0.9)))); ctx.clip();
  drawWalls(wa); windows(wa); ctx.restore();
  doors(t, 2.3);
  for (const it of FURNITURE) drawItem(it, prog(t, it.s, 0.45));

  const W = walker(F7.wT);
  for (const c of CAST) {
    const a = ease(prog(t, T_FIG + c.at, 0.5)); if (a <= 0) continue;
    sprite('p_' + c.k, Math.floor(F7.rt[c.k] * 12), c.x, c.y, 0, a);
  }
  const wa2 = ease(prog(t, T_FIG + 0.5, 0.5));
  if (W.sit && wa2 > 0) sprite('p_walker_sit', W.frame, 684, 404, 0, wa2 * W.alpha);
  frontDoor(W.open, ease(prog(t, 2.3, 0.5)));
  if (wa2 > 0 && W.key) sprite(W.key, W.frame, W.x, W.y, wRot, wa2 * W.alpha);

  const hov = F7.overlay ? null : F7.hover;
  F7._spot = lerp(F7._spot || 0, hov ? 1 : 0, 0.15);
  if (hov) spotlight(hov, F7._spot); else if (F7._spot > 0.02 && spotlight.last && !F7.overlay) spotlight(spotlight.last, F7._spot);
  if (hov) spotlight.last = hov;

  labels(ease(prog(t, T_LAB, 0.6)));
  dimA = lerp(dimA, F7.dims ? 1 : 0, reduce ? 1 : 0.18);
  dims(dimA * ease(prog(t, 0.3, 0.8)));
  northScale(ease(prog(t, 0.3, 0.8)));
  veil();
  return { W, building: t < T_FIG + 0.8 };
}
let veilRoom = null;
function veil() {
  if (F7.focus) veilRoom = F7.focus;
  const fa = F7.fa; if (fa < 0.01 || !veilRoom) return;
  const [x, y, w, h] = focusRect(veilRoom);
  ctx.save(); ctx.beginPath(); ctx.rect(-4000, -4000, 9000, 9000); ctx.rect(x, y, w, h);
  ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = fa; ctx.fillStyle = '#7f7f7f'; ctx.fill('evenodd');
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.6 * fa; ctx.fillStyle = PAPER; ctx.fill('evenodd');
  ctx.globalAlpha = fa; ctx.lineWidth = 1.4; ctx.strokeStyle = VERM; ctx.strokeRect(x, y, w, h);
  ctx.restore();
}
F7.plan = { draw: frame, fit, replay() { t0 = performance.now(); }, snap() { camera(true); }, rooms: ROOMS };
addEventListener('resize', () => { if (F7.view === 'plan') { fit(); camera(true); } });
})();
