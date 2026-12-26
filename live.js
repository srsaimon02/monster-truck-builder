/* What moves in the scenery: falling water and lava, mill sails, smoke, boats, birds, snow.
   The still pictures leave these things out; ART.live says where each one goes (in picture pixels, up from the floor line).
   Everything runs on t, the seconds of driving so far, so it stands still whenever the game does. */
window.Live = ({ art, canvas, disc, mix, INK }) => {
  const AIR = { gap: "#ffd38a", mud: "#dfeccb", wall: "#dfe9f6", tunnel: "#ffd9a0", ice: "#efe6f4", rocks: "#f5e2b2", river: "#dcf2e4", wind: "#e9f4dc", beach: "#e2f5f4", volcano: "#f6c0a0" }; // what far things fade into
  const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, TAU = Math.PI * 2, wrap = (x, w) => ((x % w) + w) % w;
  /* ---- falling water and lava: strips of streaks slide down behind a cut-out in the shape of the fall ---- */
  const FLUID = {
    water: { body: "#a5e1ea", band: "#76c5da", streak: ["#ffffff", "#d9f6fa"], speed: 150 },
    lava: { body: "#ff8a24", band: "#ee5a16", streak: ["#ffd04a", "#fff0a6"], speed: 26 }, stream: { body: "#ff8a24", band: "#ee5a16", streak: ["#ffd04a", "#fff0a6"], speed: 18 },
  }, TW = 96, TH = 256, strips = {}, bench = {};
  function strip(kind) { // two pictures that repeat from top to bottom: the sheet with its darker folds, and the bright streaks
    if (strips[kind]) return strips[kind]; const F = FLUID[kind], [a, c] = canvas(TW, TH), [b, d] = canvas(TW, TH);
    c.fillStyle = F.body; c.fillRect(0, 0, TW, TH); c.fillStyle = F.band;
    for (let i = 0; i < 5; i++) { const x = (i + 0.5) * (TW / 5), at = (y, s) => x + 3.5 * Math.sin((y / TH) * TAU * (1 + (i % 2)) + i * 2) + s * (2.6 + 2.2 * Math.sin((y / TH) * TAU * 2 + i * 1.7)); c.beginPath(); for (let y = 0; y <= TH; y += 8) c.lineTo(at(y, -1), y); for (let y = TH; y >= 0; y -= 8) c.lineTo(at(y, 1), y); c.fill(); }
    for (let i = 0; i < 20; i++) { const x = 3 + rnd(i) * (TW - 6), y = rnd(i + 40) * TH, l = 34 + rnd(i + 80) * 62, w = 1.7 + rnd(i + 120) * 2.6; d.fillStyle = F.streak[i % 3 ? 0 : 1]; for (const o of [0, -TH]) { d.beginPath(); d.moveTo(x, y + o); d.quadraticCurveTo(x + w, y + o + l * 0.7, x, y + o + l); d.quadraticCurveTo(x - w, y + o + l * 0.7, x, y + o); d.fill(); } }
    return (strips[kind] = [a, b]);
  }
  function slide(c, im, w, h, off) { const o = wrap(off, TH); for (let y = o - TH; y < h; y += TH) for (let x = 0; x < w; x += TW) c.drawImage(im, x, y); }
  const tinted = {};
  function cloud(n, col) { // a puff in another colour
    const key = n + col; if (tinted[key]) return tinted[key]; const i = art["truck/puff" + n]; if (!i) return null; const [m, c] = canvas(i.width, i.height);
    c.drawImage(i, 0, 0); c.globalCompositeOperation = "multiply"; c.fillStyle = col; c.fillRect(0, 0, m.width, m.height); c.globalCompositeOperation = "destination-in"; c.drawImage(i, 0, 0); return (tinted[key] = m);
  }
  const puff = (c, n, col, x, y, r) => { const i = r > 0.6 && cloud(n % 3, col); if (i) c.drawImage(i, x - r, y - r * 0.7, r * 2, r * 1.41); };
  function falls(g, id, key, [kind, x0, top, w, h, sx, fx, fy, wide], X, Y, z, t) {
    const sheet = art[id + "/live"]; if (!sheet) return; if (!bench[key]) bench[key] = canvas(w, h); const [m, c] = bench[key], F = FLUID[kind], [a, b] = strip(kind), v = t * F.speed;
    c.globalCompositeOperation = "source-over"; slide(c, a, w, h, v); slide(c, b, w, h, v * 1.45 + 60); c.save(); c.translate(w, 0); c.scale(-1, 1); slide(c, b, w, h, v * 1.15 + 170); c.restore();
    c.globalCompositeOperation = "destination-in"; c.drawImage(sheet, sx, 0, w, h, 0, 0, w, h);
    if (kind !== "stream") {
      c.globalCompositeOperation = "source-over";
      if (kind === "water") for (let i = 0; i < 9; i++) { const p = wrap(t * 0.75 + rnd(i + 3), 1), s = Math.sin(p * Math.PI), u = (((i * 5) % 9) - 4) / 4; puff(c, i, "#ffffff", fx + u * wide * (0.62 + 0.2 * p), fy - wide * (0.06 + 0.34 * p * (1 - Math.abs(u) * 0.5)), wide * (0.16 + 0.24 * s)); }
      else { for (const [q, col] of [[1.12, INK], [1.06, "#ff7a1f"], [0.72, "#ffc23a"]]) { c.fillStyle = col; c.beginPath(); c.ellipse(fx, fy - 1, wide * q * (1 + 0.04 * Math.sin(t * 1.3)), wide * 0.2 * q, 0, 0, 7); c.fill(); } for (let i = 0; i < 4; i++) { const p = wrap(t * 0.4 + i / 4, 1), r = wide * 0.13 * Math.sin(p * Math.PI); disc(c, fx + (i - 1.5) * wide * 0.36, fy - wide * (0.1 + 0.5 * p), r * 0.8, i % 2 ? "#ffc23a" : "#ff7a1f"); } }
      c.globalCompositeOperation = "destination-in"; c.drawImage(sheet, sx + w, 0, w, h, 0, 0, w, h);
    }
    g.drawImage(m, X + x0 * z, Y - top * z, w * z, h * z);
  }
  /* ---- the single things ---- */
  const line = (g, z) => { g.strokeStyle = INK; g.lineWidth = 1.9 * z; g.lineJoin = g.lineCap = "round"; };
  const MOVERS = {
    mill(g, id, z, t, [R, a0, haze], i) {
      const far = (c) => mix(c, AIR[id], haze), r = R * z; line(g, z); g.rotate(a0 + t * (0.75 + 0.12 * (i % 3)));
      for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); g.fillStyle = far("#6b4a33"); g.beginPath(); g.rect(-0.022 * r, -r, 0.044 * r, r); g.fill(); g.stroke(); g.fillStyle = far("#fbf3df"); g.beginPath(); g.rect(0.012 * r, -0.975 * r, 0.21 * r, 0.7 * r); g.fill(); g.stroke(); g.beginPath(); for (const y of [0.45, 0.625, 0.8]) { g.moveTo(0.012 * r, -y * r); g.lineTo(0.222 * r, -y * r); } g.globalAlpha = 0.35; g.stroke(); g.globalAlpha = 1; }
      disc(g, 0, 0, 0.075 * r + z, INK); disc(g, 0, 0, 0.06 * r, far("#6b4a33"));
    },
    wheel(g, id, z, t, [R, haze], i) {
      const col = mix("#3b4046", AIR[id], haze), r = R * z, a = t * 1.5 * (i % 2 ? -1 : 1);
      for (const [c, w] of [[INK, 0.3], [col, 0.17]]) { g.strokeStyle = c; g.lineWidth = w * r; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = w * r * 0.62; g.beginPath(); for (let q = 0; q < 5; q++) { g.moveTo(0, 0); g.lineTo(r * Math.cos(a + q * TAU / 5), r * Math.sin(a + q * TAU / 5)); } g.stroke(); }
      disc(g, 0, 0, 0.2 * r, INK);
    },
    smoke(g, id, z, t, [R, haze], i) { const n = 5, r = R * z, col = mix("#fbf6ee", AIR[id], haze + 0.1); for (let q = 0; q < n; q++) { const p = wrap(t * 0.16 + q / n + i * 0.37, 1); puff(g, q + i, col, r * (0.5 * Math.sin(p * 5 + i) + 5 * p * p), -r * (0.4 + 8.5 * p), r * (0.8 + 2.4 * p) * Math.min(1, (1 - p) * 3.2)); } },
    vent(g, id, z, t, [R, haze], i) { const n = 5, r = R * z, col = mix("#efe2e6", AIR[id], haze); for (let q = 0; q < n; q++) { const p = wrap(t * 0.22 + q / n + i * 0.37, 1); puff(g, q + i, col, r * (0.6 * Math.sin(p * 4 + i) + 2.4 * p * p), -r * 8 * p, r * (0.9 + 1.7 * p) * Math.min(1, p * 8, (1 - p) * 3.2)); } },
    plume(g, id, z, t, [R, h, haze], i) { const n = 8, r = (R / 0.16) * z, up = (h / 0.7) * z, col = mix("#d9b7bd", AIR[id], haze * 0.6); for (let q = 0; q < n; q++) { const p = 1 - wrap(q / n - t * 0.035, 1), s = p * 6; puff(g, q, col, r * (0.08 * s + 0.024 * s * s), -up * 0.13 * s, r * (0.12 + 0.05 * s) * Math.min(1, p * 7, (1 - p) * 3.5)); } },
    boat(g, id, z, t, [s, n], i) { const im = art["beach/boats"], k = s * z / 80, b = Math.sin(t * 1.5 + i * 2); if (!im) return; g.translate(Math.sin(t * 0.13 + i * 1.9) * 40 * k, 0); g.save(); g.translate(0, b * 3 * k); g.rotate(0.035 * Math.sin(t * 1.1 + i)); g.drawImage(im, n * 208, 0, 208, 196, -104 * k, -184 * k, 208 * k, 196 * k); g.restore(); g.fillStyle = "#f2feff"; for (const u of [-1, 1]) { g.beginPath(); g.ellipse(u * 34 * k, 4 * k, (40 + 7 * b * u) * k, 3.2 * k, 0, 0, 7); g.fill(); } },
  };
  function glints(g, q, X, Y, z, w, W, t) { // the sun on the sea
    g.fillStyle = q ? "#e6fbfa" : "#d4f3f3"; const n = 26;
    for (let i = 0; i < n; i++) { const x = X + ((i + rnd(i + q * 50)) / n) * w, s = Math.sin(t * (0.9 + rnd(i) * 0.8) + i * 2.4); if (x < -30 || x > W + 30 || s < 0.1) continue; g.beginPath(); g.ellipse(x + 5 * s, Y - (q ? 2 + rnd(i + 9) * 24 : 4 + rnd(i + 9) * 36) * z, (10 + 16 * rnd(i + 5)) * z * s, 1.7 * z, 0, 0, 7); g.fill(); }
  }
  /* one row of scenery: X = where its picture starts, Y = its floor line, z = size of a picture pixel, w = its width */
  function row(g, id, q, X, Y, z, w, W, t) {
    const [things, cuts] = ((window.ART.live || {})[id] || [])[q] || [[], []]; if (id === "beach" && q < 2) glints(g, q, X, Y, z, w, W, t);
    cuts.forEach((f, i) => { if (X + (f[1] + f[3]) * z > 0 && X + f[1] * z < W) falls(g, id, id + q + i, f, X, Y, z, t); });
    things.forEach(([kind, x, up, ...a], i) => { const sx = X + x * z, room = kind === "plume" ? 420 * z : 190 * z; if (sx < -room || sx > W + room) return; g.save(); g.translate(sx, Y - up * z); MOVERS[kind](g, id, z, t, a, i); g.restore(); });
  }
  /* ---- birds: they glide, then beat their wings a few times. [flocks, birds in each, size, colour] ---- */
  const BIRDS = { river: [2, 3, 1, "#4a4558"], rocks: [2, 2, 1.35, "#4a3136"], tunnel: [1, 3, 1, "#4a3136"], mud: [2, 4, 0.9, "#3f4a4a"], beach: [2, 3, 1.1, "#f7fbfb"], wind: [2, 3, 1, "#4a4558"], gap: [2, 3, 1.2, "#4a3136"], wall: [1, 2, 1.35, "#4a4558"] };
  function birds(g, id, W, H, k, cx, drop, t) {
    const b = BIRDS[id]; if (!b) return; const [flocks, n, size, col] = b, span = W + 500;
    for (let f = 0; f < flocks; f++) for (let i = 0; i < n; i++) {
      const s = 9 * k * size * (1 - 0.22 * f), x = wrap((f / flocks + 0.66) * span + t * (17 - 6 * f) - cx * (1.6 - 0.5 * f) - i * s * 3.1, span) - 250, y = H * (0.235 + 0.07 * f) + drop * 0.4 + s * (i % 2 ? 1.5 : 0) + 7 * Math.sin(t * 0.5 + f * 2 + i * 0.3), beat = wrap(t * 0.23 + i * 0.09 + f * 0.4, 1) < 0.5, a = beat ? 0.35 + 0.62 * Math.sin(t * 8.5 + i) : 0.3 + 0.05 * Math.sin(t * 2 + i);
      g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = id === "beach" ? 1 : 0; g.beginPath(); g.moveTo(x - s * 2, y - s * a * 1.5); g.quadraticCurveTo(x - s * 0.9, y - s * (a * 1.9 + 0.35), x, y); g.quadraticCurveTo(x + s * 0.9, y - s * (a * 1.9 + 0.35), x + s * 2, y - s * a * 1.5); g.quadraticCurveTo(x + s * 0.9, y - s * (a * 1.2 - 0.02), x + s * 0.25, y + s * 0.34); g.lineTo(x - s * 0.25, y + s * 0.34); g.quadraticCurveTo(x - s * 0.9, y - s * (a * 1.2 - 0.02), x - s * 2, y - s * a * 1.5); g.fill(); if (id === "beach") g.stroke();
    }
  }
  /* ---- what hangs in the air. mx, my = how far the view has moved, in pixels ---- */
  function flakes(g, n, i0, r0, r1, v, par, W, H, mx, my, t, under) {
    g.beginPath(); for (let i = i0; i < i0 + n; i++) { const r = r0 + (r1 - r0) * rnd(i + 900), x = wrap(rnd(i) * (W + 40) - mx * par + 16 * Math.sin(t * (0.5 + rnd(i + 300)) + i) - t * v * 0.22, W + 40) - 20, y = wrap(rnd(i + 600) * (H + 20) + my * par + t * v * (0.75 + 0.5 * rnd(i + 300)), H + 20) - 10; if (under && y > under(x) - r) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
    g.fillStyle = "#ffffff"; g.fill();
  }
  const SNOW = { ice: 1, wall: 0.4 };
  function air(g, id, W, H, k, mx, my, t, Y) { // behind the ground
    const area = Math.min(1.4, (W * H) / 8e5);
    if (SNOW[id]) { const n = SNOW[id] * area; flakes(g, Math.round(150 * n), 0, 1.2, 2.2, 34, 0.1, W, H, mx, my, t); flakes(g, Math.round(80 * n), 200, 2.4, 3.8, 58, 0.3, W, H, mx, my, t); }
    if (id === "volcano") for (let i = 0; i < 26; i++) { const p = wrap(t * (0.07 + 0.06 * rnd(i)) + rnd(i + 20), 1), x = wrap(rnd(i + 40) * (W + 40) - mx * 0.2 + 26 * Math.sin(p * 9 + i), W + 40) - 20, r = (1.2 + 2 * rnd(i + 60)) * Math.min(1, (1 - p) * 4) * (0.8 + 0.2 * Math.sin(t * 9 + i)); if (r > 0.3) disc(g, x, H * (0.86 - 0.8 * p), r, i % 3 ? "#ffb52e" : "#ff6f1c"); }
    if (id === "wind" || id === "river") for (let i = 0; i < (id === "wind" ? 12 : 4); i++) { const v = 46 + 30 * rnd(i), x = wrap(rnd(i + 7) * (W + 80) + t * v - mx * 0.3, W + 80) - 40, y = H * (0.2 + 0.42 * rnd(i + 30)) + 18 * Math.sin(t * 1.3 + i * 2); g.save(); g.translate(x, y); g.rotate(t * (1.2 + rnd(i)) + i); g.fillStyle = i % 3 ? "#8fae3c" : "#f0a030"; g.strokeStyle = INK; g.lineWidth = 1.1; g.beginPath(); g.ellipse(0, 0, 5.2 * k, 2.4 * k, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
    if (id === "mud") { g.fillStyle = "#f1f7e2"; for (let i = 0; i < 9; i++) { const w = (150 + 190 * rnd(i)) * k, h = (5 + 6 * rnd(i + 5)) * k, x = wrap(rnd(i + 9) * (W + 800) + t * (6 + 7 * rnd(i + 2)) - mx * 0.22, W + 800) - 400, y = Y - (8 + 74 * rnd(i + 70)) * k; g.globalAlpha = 0.34; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.roundRect(x + w * 0.22, y - h * 0.85, w * 0.5, h, h / 2); g.fill(); } g.globalAlpha = 1; flies(g, W, k, mx, Y, t); }
    if (id === "rocks" || id === "tunnel" || id === "gap") tumble(g, id, W, k, mx, Y, t);
  }
  function flies(g, W, k, mx, Y, t) { // dragonflies over the reeds
    for (let i = 0; i < 3; i++) { const x = wrap((i + 0.4) * (W + 200) / 3 - mx * 0.3 + 70 * Math.sin(t * 0.5 + i * 2) + 16 * Math.sin(t * 1.9 + i), W + 200) - 100, y = Y - (44 + 16 * Math.sin(t * 0.8 + i * 3) + 5 * Math.sin(t * 3 + i)) * k, s = 7 * k, d = Math.cos(t * 0.5 + i * 2) > 0 ? 1 : -1; g.save(); g.translate(x, y); g.scale(d, 1); g.rotate(-0.12); g.fillStyle = "#eefcff"; g.strokeStyle = INK; g.lineWidth = 0.9; for (const u of [-0.35, 0.35]) { g.beginPath(); g.ellipse(u * s, -s * 0.75, s * 0.24, s * (0.45 + 0.4 * Math.abs(Math.sin(t * 26 + i + u))), u * 0.9, 0, 7); g.fill(); g.stroke(); } g.lineCap = "round"; for (const [c, w] of [[INK, 4.4], ["#1f9fb0", 2.6]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(-s * 1.5, 0); g.lineTo(s * 0.9, 0); g.stroke(); } g.restore(); }
  }
  function tumble(g, id, W, k, mx, Y, t) { // a ball of dry brush rolls by now and then
    const span = W * 1.9 + 200, v = 62, x = wrap(W * 0.35 + t * v - mx * 0.35, span) - 60; if (x > W + 60) return; const r = 12 * k, hop = Math.abs(Math.sin(t * 2.3)) * 11 * k, y = Y - 20 * k - r - hop;
    g.fillStyle = "#3a241a33"; g.beginPath(); g.ellipse(x, Y - 19 * k, r * (1.1 - hop / 60), 2.6 * k, 0, 0, 7); g.fill(); g.save(); g.translate(x, y); g.rotate(t * v / r * 0.8); disc(g, 0, 0, r * 0.98, "#a87a48aa"); g.lineCap = "round";
    for (const [c, w] of [[INK, 2.7], ["#c49a62", 1.3]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * (0.45 + 0.5 * rnd(i)); g.moveTo(q * Math.cos(a), q * Math.sin(a)); g.ellipse(0, 0, q, q * (0.55 + 0.4 * rnd(i + 9)), a, 0, 2.6 + rnd(i) * 2); } g.stroke(); } g.restore();
  }
  function near(g, id, W, H, mx, my, t, under) { if (SNOW[id]) flakes(g, Math.round(24 * SNOW[id] * Math.min(1.4, (W * H) / 8e5)), 500, 3.8, 5.4, 96, 0.85, W, H, mx, my, t, under); } // in front of the truck, above the ground only
  const steam = (g, id, r, t, i) => MOVERS.vent(g, id, r, t, [1, 0], i); // from the small cones on the ground itself
  return { row, birds, air, near, steam, haze: (id) => AIR[id] };
};
