window.F7 = { hover: null, playAll: false, wT: 0, view: 'plan', focus: null, overlay: false, fa: 0, dims: false,
  rt: { cook: 0, typist: 0 } };
// one tour drives the walker and the front door in both drawings (plan cm, 115 cm/s)
(() => {
  const SPEED = 115, DOOR = [752, 708];
  const S = [
    { stop: 'arrive', at: [752, 800], look: [0, -1], dur: 2.2, room: 'Living', cap: 'Arrives home and opens the front doors' },
    { walk: 'walk', cap: 'Comes in and heads for the armchair', path: [[752, 800], [752, 700], [720, 560], [668, 470]] },
    { stop: 'sit', at: [668, 470], look: [-0.8, -0.6], dur: 7, room: 'Living', cap: 'Sits in the armchair, feet up on the coffee table' },
    { walk: 'walk', cap: 'Gets up and goes to the kitchen', path: [[668, 470], [720, 560], [1000, 575], [1084, 552]] },
    { stop: 'lean', at: [1084, 552], look: [0, -1], dur: 4.5, room: 'Kitchen', cap: 'Leans on the island while dinner cooks' },
    { walk: 'walk', cap: 'Opens the fridge', path: [[1084, 552], [1108, 600]] },
    { stop: 'idle', at: [1108, 600], look: [0, 1], dur: 1.4, room: 'Kitchen', cap: 'Grabs snacks from the fridge' },
    { walk: 'carry', cap: 'Carries snacks down the hall to the study', path: [[1108, 600], [1260, 588], [1430, 590], [1636, 612], [1638, 942], [1560, 948], [1560, 1040], [1552, 1080]] },
    { stop: 'idle', at: [1552, 1080], look: [-0.78, 0.62], dur: 4.5, room: 'Study', cap: "Drops the snacks off at the desk" },
    { walk: 'walk', cap: 'Heads back out through the front doors', path: [[1552, 1080], [1560, 1040], [1560, 948], [1638, 942], [1636, 612], [1430, 590], [1000, 585], [760, 640], [752, 700], [752, 800], [752, 845]] },
    { stop: 'gone', at: [752, 845], look: [0, 1], dur: 1.8, room: 'Living', cap: 'Pulls the doors shut behind him' }];
  for (const s of S) if (s.walk) {
    s.seg = []; let L = 0;
    for (let i = 0; i < s.path.length - 1; i++) { const a = s.path[i], b = s.path[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); s.seg.push([a, b, L, l]); L += l; }
    s.len = L; s.dur = L / SPEED;
  }
  const TOTAL = S.reduce((t, s) => t + s.dur, 0);
  const cl = x => Math.max(0, Math.min(1, x)), ez = x => x * x * (3 - 2 * x);
  const segAt = (s, d) => { d = Math.max(0, Math.min(s.len, d)); for (const [a, b, o, l] of s.seg) if (d <= o + l) { const u = (d - o) / l; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; } return s.path.at(-1); };
  F7.TOUR = { steps: S, speed: SPEED, total: TOTAL, route: S.filter(s => s.walk).flatMap(s => s.path),
    at(t) {
      let tt = ((t % TOTAL) + TOTAL) % TOTAL, i = 0; while (tt > S[i].dur) { tt -= S[i].dur; i++; }
      const s = S[i]; let x, y, dx, dy, d = 0;
      if (s.walk) { d = tt * SPEED; [x, y] = segAt(s, d); const p2 = segAt(s, d + 15), p0 = segAt(s, d - 15); dx = p2[0] - p0[0]; dy = p2[1] - p0[1]; }
      else { [x, y] = s.at; [dx, dy] = s.look; }
      let open = 0, alpha = 1;
      if (s.stop === 'arrive') { open = ez(cl((tt - 0.5) / 1.1)); alpha = cl(tt / 0.5); }
      else if (s.stop === 'gone') { open = 1 - ez(cl((tt - 0.5) / 1.0)); alpha = 1 - cl((tt - 0.1) / 0.6); }
      else if (s.walk) open = ez(cl(1 - (Math.hypot(x - DOOR[0], y - DOOR[1]) - 60) / 110));
      return { i, s, tt, d, x, y, dx, dy, open, alpha, room: s.room || null, cap: s.cap, kind: s.walk || s.stop };
    } };
})();
