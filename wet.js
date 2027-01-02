/* water, mud, sand, snow, ash and ice as they move under the truck. Only for the eyes: nothing here pushes the truck.
   Water is a whole surface, from the near edge to the far bank: a net of points that pull on each other. The truck drives through
   the middle of it, pushes water aside, and the waves run off in all directions and come back from the banks.
   Soft ground is a row of columns too: a wheel presses them down, the mud goes to both sides, and it flows back slowly or not at all. */
"use strict";
window.Wet = (H) => {
  const G = 11, D = 0.15, DX = 0.2, DZ = 0.4, NZ = 21, LANE = 1.2, TILT = 0.267, R = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const KIND = { mud: { deep: 0.24, flow: 0.007, steep: 9, lump: 1.5, dust: 0, heal: 0.05 }, sand: { deep: 0.16, flow: 0, steep: 0.9, lump: 0.8, dust: 1, heal: 0 }, snow: { deep: 0.24, flow: 0, steep: 2, lump: 1.1, dust: 0.7, heal: 0 }, ash: { deep: 0.17, flow: 0, steep: 1.1, lump: 0.7, dust: 1, heal: 0 } };
  const clod = (i, s) => { const v = 0.5 + 0.5 * Math.sin(i * 0.83 + s + 2.1 * Math.sin(i * 0.31 + s * 2)); return 0.08 + v * v * 1.1; }; // it is thrown up in clods, not in a straight line
  const ROWS = 14, NEAR = [4, 5], FAR = [9, 10]; // rows from the near edge to behind the truck; the wheels of both sides run in their own rows
  const kindOf = (w) => ({ beach: "sand", gap: "sand", ice: "snow", wall: "snow", volcano: "ash" })[w] || "mud";
  function make(L) {
    const row = (a, b, more) => { const n = Math.ceil((b - a) / D) + 1; return { a, b, n, ...more(n) }; }, F = (n) => new Float32Array(n);
    return { L, kind: kindOf(L.world), drops: [], lumps: [], spots: [], bubbles: [], dirt: [], puffs: [], marks: new Map(), soak: 0, was: null, of: null, t: 0,
      pools: (L.water || []).map(([a, b, y]) => { const nx = Math.ceil((b - a + 6) / DX) + 1, N = nx * NZ, F = () => new Float32Array(N); return { a, b, y, x0: a - 3, nx, h: F(), v: F(), B: F(), N: F(), f: F() }; }),
      soft: (L.mud || []).map(([a, b]) => row(a, b, (n) => ({ d: F(n * ROWS), e: F(n).map((_, i) => H.muddy(L, a + i * D)), g: F(n).map((_, i) => Math.min(H.bare(L, a + i * D), H.lid(L, a + i * D))) }))) };
  }
  const at = (q, k, x) => { const u = (x - q.a) / D, i = clamp(Math.floor(u), 0, q.n - 2), s = clamp(u - i, 0, 1); return q[k][i] * (1 - s) + q[k][i + 1] * s; };
  const hot = (q, x, z) => clamp(Math.round((x - q.x0) / DX), 1, q.nx - 2) + q.nx * clamp(Math.round(z / DZ), 0, NZ - 1); // the nearest point of the net
  const level = (q, x, z) => { const u = clamp((x - q.x0) / DX, 0, q.nx - 1.001), w = clamp(z / DZ, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(w), s = u - i, t = w - j, k = i + j * q.nx; return (q.h[k] * (1 - s) + q.h[k + 1] * s) * (1 - t) + (q.h[k + q.nx] * (1 - s) + q.h[k + q.nx + 1] * s) * t; };
  const pool = (W, x) => W.pools.find((q) => x > q.a && x < q.b), bog = (W, x) => W.soft.find((q) => x > q.a && x < q.b);
  const drop = (W, x, y, vx, vy, r, z = R() < 0.65 ? 1.7 + 2.2 * R() : 0.15 + R()) => { const far = z > LANE; if (!far) vy *= 0.62; if (W.drops.length < 260) W.drops.push({ x, y, vx, vy, r, t: 0, far, z, vz: (far ? 1 : -0.35) * R() * 1.6 }); };
  const lump = (W, x, y, vx, vy, r, k = W.kind, far = R() < 0.65) => { if (k === "sand" || k === "ash") r *= 0.55; if (!far) vy *= 0.6; if (W.lumps.length < 160) W.lumps.push({ x, y, vx, vy, r, t: 0, k, far, c: R() < 0.5 ? 0 : 1, a: R() * 6 }); };
  const along = (b, dt, f) => { const i = Math.round(b.x / D), o = Math.round((b.x - b.vx * dt) / D); for (let k = Math.min(i, o); k <= Math.max(i, o); k++) f(k); }; // no gaps, however fast
  const many = (v) => Math.floor(v) + (R() < v % 1 ? 1 : 0);
  function splash(W, x, v, z = LANE + 1) { // something hits the water
    const q = pool(W, x); if (!q) return; const k = clamp(v / 6, 0.15, 1.4); for (let m = -2; m <= 2; m++) for (let n = -2; n <= 2; n++) { const c = hot(q, x + m * DX, z + n * DZ * 0.8), w = Math.exp(-(m * m + n * n) / 2.2); q.v[c] -= 2.6 * k * w; q.f[c] = Math.min(1, q.f[c] + 0.8 * k * w); }
    for (let n = many(7 + 26 * k); n > 0; n--) { const s = R() * 2 - 1; drop(W, x + s * 0.5, q.y + 0.05, s * (1 + 3 * k), (1.5 + 4.2 * k) * (0.35 + 0.65 * R()) * (1 - 0.4 * Math.abs(s)), 0.03 + 0.07 * R() * k); }
  }
  /* bodies: round things in the world, { x, y, r, wheel, sv } with sv the turning speed of a wheel, and c the truck while it is whole */
  function run(W, dt, bodies, c) {
    if (!(dt > 0)) return; W.t += dt; const L = W.L;
    const old = W.of === bodies.length ? W.was : null; for (let i = 0; i < bodies.length; i++) { const b = bodies[i], o = old && old[i]; b.vx = o ? clamp((b.x - o.x) / dt, -25, 25) : 0; b.vy = o ? clamp((b.y - o.y) / dt, -25, 25) : 0; b.inw = o ? o.inw : undefined; }
    /* water */
    let wet = 0;
    for (const q of W.pools) {
      const { nx, h, v, B, N, f } = q; N.fill(0);
      for (const b of bodies) { if (b.x + b.r < q.x0 || b.x - b.r > q.b + 3) continue; // how much water each thing takes the place of: wheels on both sides, the body across the whole width
        for (let i = Math.max(0, Math.ceil((b.x - b.r - q.x0) / DX)); i < nx && q.x0 + i * DX <= b.x + b.r; i++) { const u = q.x0 + i * DX - b.x, s = Math.sqrt(Math.max(0, b.r * b.r - u * u)), t = Math.max(0, Math.min(q.y, b.y + s) - (b.y - s)); if (!t) continue; const rows = b.wheel ? [2, 3, 4, 8, 9] : [3, 4, 5, 6, 7, 8]; for (const j of rows) { const k = i + j * nx; N[k] = Math.min(1.1, N[k] + t); } } }
      for (let j = 0; j < NZ; j++) for (let i = 1, k = j * nx + 1; i < nx - 1; i++, k++) { const e = N[k] - B[k]; if (!e) continue; const w = 0.42 * clamp(e, -0.3, 0.3); h[k] += w * 0.4; h[k - 1] += w * 0.15; h[k + 1] += w * 0.15; if (j) h[k - nx] += w * 0.15; if (j < NZ - 1) h[k + nx] += w * 0.15; f[k] = Math.min(1, f[k] + Math.abs(e) * 0.14); }
      B.set(N);
      const n = Math.max(1, Math.round(dt * 90)), t = dt / n, CX = (3.2 * 3.2) / (DX * DX), CZ = (3.2 * 3.2) / (DZ * DZ), damp = Math.exp(-t * 0.75);
      for (let s = 0; s < n; s++) {
        for (let j = 0; j < NZ; j++) for (let i = 0, k = j * nx; i < nx; i++, k++) { const m = h[k], l = i ? h[k - 1] : m, r = i < nx - 1 ? h[k + 1] : m, o = j ? h[k - nx] : m, u = j < NZ - 1 ? h[k + nx] : m; v[k] = clamp((v[k] + (CX * (l + r - 2 * m) + CZ * (o + u - 2 * m) - 1.2 * m) * t) * damp, -4, 4); }
        for (let k = 0; k < h.length; k++) h[k] = clamp(h[k] + v[k] * t, -0.34, 0.46);
      }
      const fade = Math.exp(-dt * 0.95); for (let j = 0; j < NZ; j++) { let p = f[j * nx]; for (let i = 1, k = j * nx + 1; i < nx - 1; i++, k++) { const m = f[k]; f[k] = (m + 0.05 * (p + f[k + 1] - 2 * m) + (j && j < NZ - 1 ? 0.025 * (f[k - nx] + f[k + nx] - 2 * m) : 0)) * fade; p = m; } }
      for (const b of bodies) {
        const low = b.y - b.r, k = b.x > q.a && b.x < q.b && H.ground(L, b.x) < q.y ? clamp((q.y - low) / (2 * b.r), 0, 1) : 0, v = Math.hypot(b.vx, b.vy); if (b.inw === undefined) b.inw = k; if (k > 0.03 && b.inw <= 0.03 && v > 1) splash(W, b.x, v * (b.wheel ? 0.8 : 0.45)); b.inw = k; wet = Math.max(wet, k * (b.wheel ? 1 : 0.6)); if (k < 0.04) continue;
        const open = k < 1 ? 1 : clamp(1 - (q.y - b.y - b.r) / 0.35, 0, 1), way = Math.sign(b.vx || 1), top = q.y + level(q, b.x, LANE), churn = (x, z, e) => { const k = hot(q, x, z); q.f[k] = Math.min(1, q.f[k] + e); };
        if (b.wheel) { const rim = Math.min(12, Math.abs(b.sv * b.r)), turn = Math.sign(b.sv || 1); // the tread carries water up at the back of the wheel and lets it go
          for (let m = many(dt * open * rim * 7); m > 0; m--) drop(W, b.x - turn * b.r * (0.75 + 0.35 * R()), top, b.vx * (0.6 + 0.3 * R()) - turn * rim * 0.28 * R(), 1 + rim * (0.16 + 0.44 * R()), 0.025 + 0.085 * R() * R());
          for (const z of [LANE - 0.4, LANE, LANE + 2]) { churn(b.x - turn * b.r * (0.6 + R()), z + 0.5 * (R() - 0.5), dt * rim * 0.55 * open); churn(b.x + way * b.r, z, dt * Math.abs(b.vx) * 0.5 * open); }
          if (rim > 1.5 && R() < dt * 9) W.bubbles.push({ x: b.x - turn * b.r * R(), y: b.y - b.r * 0.6 * R(), r: 0.025 + 0.05 * R(), t: 0, q });
          for (let m = many(dt * open * Math.max(0, Math.abs(b.vx) - 0.8) * 9); m > 0; m--) drop(W, b.x + way * b.r * (0.8 + 0.3 * R()), top, b.vx * (0.85 + 0.5 * R()), Math.abs(b.vx) * (0.2 + 0.5 * R()) + 0.8, 0.025 + 0.075 * R() * R()); } // pushed up in front
      }
    }
    if (wet > 0.1) W.soak = Math.min(1, W.soak + dt * 4); else if (W.soak > 0) { // out again: it runs off
      for (let m = many(dt * 46 * W.soak * W.soak); m > 0; m--) { const b = bodies[Math.floor(R() * bodies.length)]; drop(W, b.x + (R() - 0.5) * b.r * 1.6, b.y - b.r * 0.5, b.vx * 0.9, b.vy * 0.5 - 0.3, 0.02 + 0.03 * R()); }
      for (const b of bodies) if (b.wheel && b.y - b.r - H.ground(L, b.x) < 0.1) along(b, dt, (i) => W.marks.set(i, { k: "wet", s: W.soak, t: W.t })); W.soak = Math.max(0, W.soak - dt / 2.6);
    }
    /* soft ground */
    const K = KIND[W.kind];
    for (const q of W.soft) {
      for (const b of bodies) {
        if (b.x + 1 < q.a || b.x - 1 > q.b) continue; const way = b.vx >= 0 ? 1 : -1, give = (i, j, v) => { if (i >= 0 && i < q.n && j >= 0 && j < ROWS) { const k = i + j * q.n; q.d[k] = Math.min(0.15 * q.e[i], q.d[k] + v); } };
        for (const [tracks, side] of b.wheel ? [[NEAR, 1], [FAR, 0]] : [[[4, 5, 6, 7, 8, 9], 1]]) { let lo = 1e9, hi = -1, Q = 0;
          for (let i = Math.max(0, Math.ceil((b.x - b.r - q.a) / D)); i < q.n && q.a + i * D <= b.x + b.r; i++) { const u = q.a + i * D - b.x, want = Math.max(-K.deep * q.e[i] * 1.1, b.y - Math.sqrt(Math.max(0, b.r * b.r - u * u)) + 0.02 - q.g[i] - K.deep * q.e[i]); for (const j of tracks) { const k = i + j * q.n; if (q.d[k] <= want) continue; const m = q.d[k] - want; Q += m; q.d[k] = want * (0.86 + 0.14 * Math.sin(i * 2.6)); const e = m * (0.45 + 0.25 * R()); give(i, tracks[0] - 1, e * clod(i, 1)); give(i, tracks[tracks.length - 1] + 1, e * clod(i, 4)); give(i, tracks[0] - 2, e * 0.5 * clod(i, 9)); lo = Math.min(lo, i); hi = Math.max(hi, i); } }
          if (hi >= 0) for (let m = 1; m <= 2; m++) for (const j of tracks) give(way > 0 ? hi + m : lo - m, j, Q * (m === 1 ? 0.16 : 0.08)); }
        const e = H.muddy(L, b.x); if (!e) continue; const hit = -b.vy; if (hit > 2.5) for (let m = many(hit * 2.2 * K.lump); m > 0; m--) { const s = R() < 0.5 ? -1 : 1; lump(W, b.x + s * b.r * 0.6, b.y - b.r + 0.1, s * hit * (0.2 + 0.5 * R()) + b.vx * 0.4, hit * (0.25 + 0.5 * R()), 0.035 + 0.07 * R()); }
        if (!b.wheel) continue; const rim = Math.min(11, Math.abs(b.sv * b.r)), turn = Math.sign(b.sv || 1), slip = Math.abs(b.sv * b.r - b.vx);
        if (rim > 0.5) { for (let m = many(dt * e * (3.2 * rim + 2.4 * Math.min(8, slip)) * K.lump); m > 0; m--) { const f = 0.3 + 0.45 * R(), z = 0.9 + 0.9 * R(); lump(W, b.x - turn * b.r * 0.85, b.y - b.r * 0.55, b.vx * (0.62 + 0.3 * R()) - turn * rim * f * Math.cos(z) * 0.8 - turn * 0.4, Math.min(6.5, 0.7 + rim * f * Math.sin(z)), 0.025 + 0.085 * R() * R()); }
          for (let m = many(dt * e * K.dust * (1.2 * rim + 1.3 * Math.min(8, slip))); m > 0; m--) W.puffs.push([b.x - turn * b.r * 0.7, b.y - b.r + 0.34, b.vx * 0.3 - turn * rim * 0.16 * R(), 0.5 + 0.1 * rim * R(), 0.2 + 0.2 * R(), W.kind]);
          b.mud = dt * e * (0.25 + 0.06 * rim) * (K.lump > 0.6 ? 1 : 0.5); if (R() < dt * e * rim * 1.1 * K.lump) W.dirt.push([b.i, R()]); }
      }
      const d = q.d, n = q.n; // mud runs back together slowly, sand and ash slide down until they lie, snow stays as it was pressed
      if (K.flow) { const s = (K.flow * dt) / (D * D); for (let j = 0; j < ROWS; j++) { let p = d[j * n]; for (let i = 1, k = j * n + 1; i < n - 1; i++, k++) { const m = d[k]; d[k] += s * (p + d[k + 1] - 2 * m) + (j && j < ROWS - 1 ? s * (d[k - n] + d[k + n] - 2 * m) : 0) - m * dt * K.heal; p = m; } } }
      else for (let j = 0; j < ROWS; j++) for (let i = 0, k = j * n; i < n - 1; i++, k++) { const e = d[k + 1] - d[k], x = Math.abs(e) - K.steep * D; if (x > 0) { const m = Math.sign(e) * x * 0.25; d[k] += m; d[k + 1] -= m; } }
      if (W.kind === "mud" && R() < dt * (q.b - q.a) * 0.06) W.bubbles.push({ x: q.a + 1 + R() * (q.b - q.a - 2), y: 0, r: 0.07 + 0.08 * R(), t: 0, m: q });
    }
    /* ice: the tyres scratch it, and spinning tyres throw splinters */
    if (L.ice) for (const b of bodies) if (b.wheel && H.icy(L, b.x) && b.y - b.r - H.ground(L, b.x) < 0.06) { const slip = Math.min(10, Math.abs(b.sv * b.r - b.vx)), ice = Math.min(1, 0.2 + slip * 0.13); along(b, dt, (i) => { const o = W.marks.get(i); W.marks.set(i, { k: "ice", s: Math.max(o ? o.s : 0, ice), t: W.t + 1e6 }); });
      const turn = Math.sign(b.sv || 1), rim = Math.min(11, Math.abs(b.sv * b.r)); for (let m = many(dt * (1.2 * Math.abs(b.vx) + 6 * slip)); m > 0; m--) lump(W, b.x - turn * b.r * 0.6, b.y - b.r + 0.05, b.vx * 0.5 - turn * rim * (0.1 + 0.4 * R()), 0.6 + (0.15 * rim + 0.12 * Math.abs(b.vx)) * (0.4 + R()), 0.02 + 0.04 * R(), "ice"); if (slip > 2 && R() < dt * 9) W.puffs.push([b.x - turn * b.r * 0.6, b.y - b.r + 0.12, -turn * rim * 0.12, 0.4, 0.16 + 0.14 * R(), "snow"]); }
    /* what flies */
    for (const p of W.drops) { p.t += dt; p.vy -= G * dt; p.vx *= 1 - 0.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = clamp(p.z + p.vz * dt, 0.05, 7.5); if (p.vy > 0) continue; const q = pool(W, p.x); if (q && H.ground(L, p.x) < q.y) { if (p.y < q.y + level(q, p.x, p.z)) { const k = hot(q, p.x, p.z); q.v[k] -= p.r * 5; q.f[k] = Math.min(1, q.f[k] + p.r * 2); p.t = 9; } } else if (p.y < H.ground(L, p.x)) p.t = 9; }
    for (const p of W.lumps) { p.t += dt; p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vy > 0) continue; const q = bog(W, p.x), y = H.bare(L, p.x); if (q && p.y < y + KIND[W.kind].deep * at(q, "e", p.x)) { if (p.k !== "ice") { const i = clamp(Math.round((p.x - q.a) / D), 1, q.n - 2), k = i + q.n * (p.far ? 7 + Math.floor(R() * 6) : Math.floor(R() * 4)); q.d[k] = Math.min(0.1 * q.e[i], q.d[k] + p.r * 0.5); } p.t = 9; } else if (!q && p.y < y) { p.t = 9; const w = pool(W, p.x); if (p.k !== "ice" && !w) { W.spots.push({ x: p.x, r: p.r * 1.25, c: p.c, t: W.t, k: p.k }); if (W.spots.length > 130) W.spots.shift(); } } }
    for (const p of W.bubbles) { p.t += dt; if (p.q) { p.y += dt * (0.7 + p.r * 8); if (p.y > p.q.y - 0.34 + level(p.q, p.x, 0)) p.t = 9; } else if (p.t > 0.9) { p.t = 9; for (let i = 0; i < 3; i++) lump(W, p.x + (i - 1) * p.r * 0.7, H.bare(L, p.x) + 0.25, (i - 1) * 0.9, 1.1 + R(), 0.02 + 0.015 * R()); } }
    W.drops = W.drops.filter((p) => p.t < 3); W.lumps = W.lumps.filter((p) => p.t < 3); W.bubbles = W.bubbles.filter((p) => p.t < 4); for (const [i, m] of W.marks) if (W.t - m.t > 5) W.marks.delete(i);
    W.was = bodies.map((b) => ({ x: b.x, y: b.y, inw: b.inw })); W.of = bodies.length; W.wet = wet;
  }
  return { make, run, splash, at, level, KIND, ROWS, D, DX, DZ, NZ, LANE, TILT };
};
