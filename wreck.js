/* A truck that comes apart. The body is a net of points joined by metal that bends and stays bent; the bonnet, the boot, wheels, engines and extras
   are pieces of their own, bolted to it. A knock that is too hard for a bolt tears it. Nothing is staged: gravity, the ground, roofs and presses do the work. */
window.Wreck = (H, ART) => {
  const G = 11, SET = { bend: 0.55, turns: 6, yield: 0.012, soft: 0.6, rub: 0.4, bounce: 0.35 }, BOLT = { nose: 2.2, tail: 2.6, flag: 2, wheel: 3.6, engine: 5, extra: 3 };
  const XS = [-2.4, -1.95, -1.5, -0.92, -0.5, 0, 0.45, 0.8, 1.2, 1.7, 2.05, 2.4], CAB = [3, 4, 5, 6, 7], MID = [-0.92, -0.5, 0, 0.45, 0.72], TOP = [-0.92, -0.5, -0.05, 0.32, 0.42];
  function make(c, o) { // o: pieces to hang on it [{ kind, x, y, w, h, m, r, ... }] in metres from the middle of the floor, y up
    const cs = Math.cos(c.a), sn = Math.sin(c.a), P = [], E = [], cells = [], seen = {};
    const pt = (x, y, m) => { const u = x - c.s.x, v = y - c.s.y, rx = u * cs - v * sn, ry = u * sn + v * cs, p = { u: x, v: y, x: c.x + rx, y: c.y + ry, vx: c.vx - c.w * ry, vy: c.vy + c.w * rx, im: 1 / m, r: 0 }; p.px = p.x; p.py = p.y; return p; };
    const rows = [XS.map((x) => pt(x, -0.22, 0.09)), XS.map((x) => pt(x, 0.25, 0.09)), XS.map((x, i) => pt(x, i < 3 ? 0.76 : 0.88, 0.07))], cab = [CAB.map((i) => rows[2][i]), MID.map((x) => pt(x, 1.15, 0.05)), TOP.map((x) => pt(x, 1.5, 0.05))];
    const shell = [...rows.flat(), ...cab[1], ...cab[2]], id = new Map(shell.map((p, i) => [p, i]));
    const join = (a, b, k) => { const n = id.get(a) < id.get(b) ? id.get(a) + "," + id.get(b) : id.get(b) + "," + id.get(a); if (seen[n]) return; seen[n] = 1; const L = Math.hypot(a.x - b.x, a.y - b.y); E.push({ a, b, L, L0: L, k }); };
    const net = (R) => { for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < R[j].length - 1; i++) { const q = [R[j][i], R[j][i + 1], R[j + 1][i + 1], R[j + 1][i]]; cells.push(q); join(q[0], q[1], 1); join(q[1], q[2], 1); join(q[2], q[3], 1); join(q[3], q[0], 1); join(q[0], q[2], 0.7); join(q[1], q[3], 0.7); } };
    net(rows); net(cab);
    const near = (x, y, n) => shell.slice().sort((p, q) => (p.u - x) ** 2 + (p.v - y) ** 2 - (q.u - x) ** 2 - (q.v - y) ** 2).slice(0, n), rope = (a, b) => ({ a, b, L: Math.hypot(a.x - b.x, a.y - b.y) });
    const parts = o.map((q) => {
      const t = { ...q, on: true, bolts: [], turn: 0, t: 0 };
      if (q.r) { t.pts = [pt(q.x, q.y, q.m)]; t.pts[0].r = q.r; t.w = q.spin || 0; } else { const a = q.w / 2, b = q.h / 2; t.pts = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => pt(q.x + u, q.y + v, q.m / 4)); t.rim = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]].map(([i, j]) => rope(t.pts[i], t.pts[j])); }
      t.host = near(q.x, q.y, 3); for (const p of t.pts) for (const n of q.r ? near(q.x, q.y + 0.3, 3) : near(p.u, p.v, 2)) t.bolts.push(rope(p, n)); return t;
    });
    return { c, x: c.x, y: c.y, vx: c.vx, shell, E, cells, parts, t: 0, news: [], worst: 0, hurt: 0, glass: false, pools: [...(c.L.water || []), ...(["beach", "volcano"].includes(c.L.world) ? [...(c.L.pit || []), ...(c.L.thin || [])].map(([a, b]) => [a, b, H.lid(c.L, b + 0.5) - 6.4, 1]) : [])] };
  }
  /* what a point may not go through */
  function fence(W, p, slabs, h) {
    const { c } = W, L = c.L, r = p.r, g = H.footing(c, p.x, p.y);
    if (p.y - r < g) {
      if (g - p.y > 0.9) { p.x = p.px; p.vx *= -0.2; const e = H.footing(c, p.x, p.y); if (p.y - r < e) p.y = e + r; } // the side of a gap
      else { const s = Math.max(-2, Math.min(2, (H.footing(c, p.x + 0.1, p.y + 0.3) - H.footing(c, p.x - 0.1, p.y + 0.3)) / 0.2)), q = 1 / Math.hypot(1, s), d = (g - (p.y - r)) * q; p.x -= s * q * d; p.y += q * d; p.hit = 1; p.nx = -s * q; p.ny = q; if (!r) { const ux = q, uy = s * q, m = (p.x - p.px) * ux + (p.y - p.py) * uy; p.x -= ux * m * SET.rub * 0.3; p.y -= uy * m * SET.rub * 0.3; } }
    }
    const top = H.roofAt(L, p.x); if (p.y + r > top) { p.y = top - r; p.hit = 1; p.nx = 0; p.ny = -1; }
    for (const [a, b, lo, hi] of slabs) { if (p.x + r <= a || p.x - r >= b || p.y + r <= lo || p.y - r >= hi) continue; W.pressed = true;
      const wide = lo - g < (p.size || 2 * r) + 0.02 && p.y < lo + 0.5, left = p.x - a, right = b - p.x;
      if (wide && p.size) { const s = left < right ? -1 : 1; p.x += s * Math.min(0.02, (s < 0 ? left : right) + r); p.hit = 1; p.nx = s; p.ny = 0; if (!r) p.y = Math.max(g, Math.min(p.y, lo)); continue; } // too thick for the gap that is left: squeezed out to the side
      const low = p.y + r - lo, side = Math.min(left, right) + r; if (low < side || p.y < lo + 0.35) { p.y = Math.max(g + r * 0.3, lo - r); p.hit = 1; p.nx = 0; p.ny = -1; } else { p.x = left < right ? a - r : b + r; p.hit = 1; p.nx = left < right ? -1 : 1; p.ny = 0; } }
  }
  function pull(a, b, L, k) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, w = a.im + b.im, s = (k * (d - L)) / d / w; a.x += dx * s * a.im; a.y += dy * s * a.im; b.x -= dx * s * b.im; b.y -= dy * s * b.im; return d; }
  function small(W, h) {
    const { c, shell, E, parts } = W, all = W.all || (W.all = [...shell, ...parts.flatMap((t) => t.pts)]); W.t += h;
    const slabs = (c.L.ob || []).flatMap((o, i) => { if (o.t !== "gate" || Math.abs(o.x - c.x) > 9) return []; const q = c.ob[i]; q.up = H.hammer(o, c.t + W.t); const y = H.bare(c.L, o.x) + H.armAt(o, q) + 0.05; return [[o.x, o.x + H.PRESS, y, y + 1.4]]; });
    for (const t of parts) for (const p of t.pts) p.size = t.on ? 0 : t.r ? 2 * t.r : Math.min(t.w, t.h);
    for (const p of all) { let g = G, drag = 0.05; for (const [a, b, y] of W.pools) if (p.x > a && p.x < b && p.y < y) { if (!p.wet) { p.wet = 1; if (Math.random() < 0.5) W.news.push(["splash", p.x, y, Math.hypot(p.vx, p.vy)]); } g = 2.5; drag = 5; }
      p.ox = p.vx; p.oy = p.vy; p.vy -= g * h; p.vx *= 1 - drag * h; p.vy *= 1 - drag * h; p.px = p.x; p.py = p.y; p.hit = 0; p.x += p.vx * h; p.y += p.vy * h; }
    let had = 0; for (const p of all) had += (0.5 * (p.ox * p.ox + p.oy * p.oy) + G * p.py) / p.im; W.pressed = false;
    for (const t of parts) if (!t.on) { if (t.lift) for (const p of t.pts) p.y += (G + 5) * h * h; if (t.fuel > 0) { t.fuel -= h; for (const p of t.pts) { p.x += Math.cos(t.turn) * 16 * h * h; p.y += Math.sin(t.turn) * 16 * h * h; } } }
    for (let n = 0; n < SET.turns; n++) {
      for (const e of E) pull(e.a, e.b, e.L, SET.bend * e.k);
      for (const t of parts) { if (t.rim) for (const e of t.rim) pull(e.a, e.b, e.L, 1); if (t.on) for (const e of t.bolts) pull(e.a, e.b, e.L, 0.5); }
      for (const p of all) fence(W, p, slabs, h);
    }
    for (const e of E) { const d = Math.hypot(e.a.x - e.b.x, e.a.y - e.b.y), s = (d - e.L) / e.L; if (Math.abs(s) > SET.yield) { const was = e.L; e.L = Math.max(0.1 * e.L0, Math.min(1.25 * e.L0, e.L + (d - e.L) * SET.soft)); W.hurt += Math.abs(e.L - was); } } // past a point metal doesn't spring back
    for (const p of all) { p.vx = (p.x - p.px) / h; p.vy = (p.y - p.py) / h; const v = Math.hypot(p.vx, p.vy); if (v > 16) { p.vx *= 16 / v; p.vy *= 16 / v; } }
    const even = () => { if (W.pressed) { for (const p of all) { const v = Math.hypot(p.vx, p.vy); if (v > 7) { p.vx *= 7 / v; p.vy *= 7 / v; } } return; } let go = 0, up = 0; for (const p of all) { go += (0.5 * (p.vx * p.vx + p.vy * p.vy)) / p.im; up += (G * p.y) / p.im; } if (go + up > had && go > 0) { const k = Math.sqrt(Math.max(0, had - up) / go); for (const p of all) { p.vx *= k; p.vy *= k; } } }; // a knock can only take energy out, unless a press puts it in
    for (const e of E) { const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.hypot(dx, dy) || 1, v = (((e.b.vx - e.a.vx) * dx + (e.b.vy - e.a.vy) * dy) / d) * 0.12; e.a.vx += (v * dx) / d; e.a.vy += (v * dy) / d; e.b.vx -= (v * dx) / d; e.b.vy -= (v * dy) / d; }
    let hard = null; for (const p of all) if (p.hit) { const into = -(p.ox * p.nx + p.oy * p.ny); if (into > 1.2 && (!hard || into > hard[3])) hard = ["knock", p.x, p.y, into]; if (into > 1) { const out = p.vx * p.nx + p.vy * p.ny, e = (p.size ? SET.bounce : 0.06) * into - out; if (e > 0) { p.vx += p.nx * e; p.vy += p.ny * e; } } if (p.r) continue; const ux = p.ny, uy = -p.nx, s = p.vx * ux + p.vy * uy, f = Math.min(1, 3 * h); p.vx -= ux * s * f; p.vy -= uy * s * f; }
    even();
    if (hard) { W.news.push(hard); W.worst = Math.max(W.worst, hard[3]); }
    for (const t of parts) {
      if (t.r) { const p = t.pts[0]; if (p.hit) { const s = p.vx * p.ny - p.vy * p.nx, want = -s / t.r; t.w += (want - t.w) * 0.2; p.vx *= 1 - 0.25 * h; } t.turn += t.w * h; } else { const [a, b, d, e] = t.pts; t.turn = Math.atan2((b.y + d.y - a.y - e.y) / 2, (b.x + d.x - a.x - e.x) / 2); }
      if (!t.on) { t.t += h; continue; } // how hard was the knock where it is bolted on?
      let k = 0; for (const p of t.host) k += Math.hypot(p.vx - p.ox, p.vy - p.oy + G * h) / 3; t.shock = (t.shock || 0) * (1 - 25 * h) + k; const far = t.bolts.some((e) => Math.abs(Math.hypot(e.a.x - e.b.x, e.a.y - e.b.y) - e.L) > 0.3); if (t.shock > t.bolt || far) { t.on = false; W.news.push(["loose", t.pts[0].x, t.pts[0].y, t.kind]); }
    }
    if (!W.glass && W.hurt > 0.9) { W.glass = true; const p = W.cells[W.cells.length - 3][0]; W.news.push(["glass", p.x, p.y, 1]); }
  }
  function run(W, dt) { const n = 2; for (let i = 0; i < n; i++) small(W, dt / n); H.settle(W.c); let x = 0, y = 0, v = 0; for (const p of W.shell) { x += p.x; y += p.y; v += p.vx; } const n0 = W.shell.length; W.x = x / n0; W.y = y / n0; W.vx = v / n0; }
  const mid = (t) => { let x = 0, y = 0; for (const p of t.pts) { x += p.x / t.pts.length; y += p.y / t.pts.length; } return [x, y]; };
  const sunk = (W, x, y) => { for (const [a, b, top, hides] of W.pools) if (hides && x > a && x < b) return Math.max(0, Math.min(1, (top - y) / 2)); return 0; }; // how far something has gone under
  return { make, run, mid, sunk, BOLT, SET };
};
