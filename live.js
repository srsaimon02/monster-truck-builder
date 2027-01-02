/* the colours of the ten places */
window.SKIES = {"river":{"day":["#39b6bb","#7fe3cf","#dcf6cf"],"eve":["#d9708a","#ffab86","#ffe3a6"],"sun":[0.56,0.24],"glow":"#fff3c0","tint":"#ffc6ad","mist":"#b9eacd","bird":"#1b5d6c"},"rocks":{"day":["#ef8f76","#ffc18a","#ffeab8"],"eve":["#a85a8c","#ee8376","#ffcf94"],"sun":[0.3,0.2],"glow":"#fff0c8","tint":"#f3aba2","mist":"#fcd9ab","bird":"#884448"},"ice":{"day":["#7f9be6","#b9cdf7","#ffe2ee"],"eve":["#8a74cc","#dc9fd6","#ffd6d2"],"sun":[0.74,0.2],"glow":"#fff0f8","tint":"#e7bee3","mist":"#efe2f4","bird":"#5364a8"},"tunnel":{"day":["#2c8a8c","#5db39f","#f6d793"],"eve":["#8a4a5e","#d97f5e","#ffcb86"],"sun":[0.62,0.22],"glow":"#ffe9a8","tint":"#e5a892","mist":"#c9cf9c","bird":"#2c4652"},"mud":{"day":["#4f9a8a","#a3cf9f","#f4efb0"],"eve":["#c56f6a","#f3a878","#ffe2a0"],"sun":[0.66,0.2],"glow":"#fff8c8","tint":"#f7c4a3","mist":"#d4e2ab","bird":"#315752"},"beach":{"day":["#22aebf","#7fe0d6","#ffe6c0"],"eve":["#e0708a","#ffad8c","#ffe2ac"],"sun":[0.76,0.18],"glow":"#fff6d8","tint":"#ffc7b1","mist":"#cee2ca","bird":"#426f86"},"wind":{"day":["#6f8fe0","#a9c8f4","#fff0cc"],"eve":["#a26cba","#f09cae","#ffe0aa"],"sun":[0.7,0.18],"glow":"#fff6d0","tint":"#f5bcc8","mist":"#e4e3db","bird":"#806b64"},"gap":{"day":["#e0658a","#ff9a7a","#ffdf9c"],"eve":["#8a4a94","#dd6a80","#ffbf86"],"sun":[0.7,0.2],"glow":"#fff0c0","tint":"#e89aa9","mist":"#fcc697","bird":"#7c3358"},"wall":{"day":["#5b78d0","#9db8ee","#ffe4dc"],"eve":["#a86cb4","#f0a0b0","#ffe0b6"],"sun":[0.28,0.2],"glow":"#fff4ea","tint":"#f5bec9","mist":"#e8dee7","bird":"#3c4a86"},"volcano":{"day":["#6a3a6e","#c2607a","#ffb078"],"eve":["#4c2a5c","#a84a66","#ff9a62"],"sun":[0.3,0.24],"glow":"#ffd8a0","tint":"#c48497","mist":"#e2957e","bird":"#3f2647"}};
/* The world behind the ground, in the blend look: sky, light, mist, three rows of scenery, leaves over the top edge,
   and the plants along the road. Everything that moves runs on t, so it stands still whenever the game does. */
window.Live = ({ art, canvas, disc, mix, INK }) => {
  const ART = window.ART, TAU = Math.PI * 2, rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, wrap = (x, w) => ((x % w) + w) % w;
  const SKY = window.SKIES;
  const tinted = {}, made = {};
  const cloudOf = (n, col) => { const key = n + col; if (tinted[key]) return tinted[key]; const i = art["truck/puff" + n]; if (!i) return null; const [m, c] = canvas(i.width, i.height); c.drawImage(i, 0, 0); c.globalCompositeOperation = "multiply"; c.fillStyle = col; c.fillRect(0, 0, m.width, m.height); c.globalCompositeOperation = "destination-in"; c.drawImage(i, 0, 0); return (tinted[key] = m); };
  const puff = (c, n, col, x, y, r) => { const i = r > 0.6 && cloudOf(n % 3, col); if (i) c.drawImage(i, x - r, y - r * 0.7, r * 2, r * 1.41); };
  /* soft pictures made once: a round light, a beam, a cloud */
  function light(col) { const k = "l" + col; if (made[k]) return made[k]; const [m, c] = canvas(128, 128), f = c.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, col); f.addColorStop(0.35, col + "77"); f.addColorStop(1, col + "00"); c.fillStyle = f; c.fillRect(0, 0, 128, 128); return (made[k] = m); }
  function beam(col) { const k = "b" + col; if (made[k]) return made[k]; const [m, c] = canvas(64, 128), f = c.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, col + "cc"); f.addColorStop(0.5, col + "55"); f.addColorStop(1, col + "00"); c.fillStyle = f; c.fillRect(0, 0, 64, 128); return (made[k] = m); }
  function cloud(n) { const k = "c" + n; if (made[k]) return made[k]; const [m, c] = canvas(420, 130); c.fillStyle = "#ffffff"; c.beginPath(); for (const [x, y, w, h] of [[[20, 84, 380, 34], [80, 56, 210, 50], [130, 26, 110, 60]], [[10, 90, 300, 26], [60, 66, 260, 40], [210, 44, 120, 50]], [[30, 88, 350, 30], [150, 50, 190, 56], [90, 66, 120, 40]]][n]) c.roundRect(x, y, w, h, h / 2); c.fill(); return (made[k] = m); }
  const SHAFTS = { river: 1, mud: 1, tunnel: 0.9, beach: 0.45, wall: 0.5, ice: 0.55, wind: 0.4, gap: 0.45, rocks: 0.45, volcano: 0.35 }, CLOUDS = { ice: 4, beach: 4, wind: 5, wall: 4, rocks: 3, gap: 3, volcano: 3 };
  let skies = [], key = "";
  function sky(g, id, W, H, k, e, mx, drop, t) {
    if (key !== id + W + "," + H) { key = id + W + "," + H; skies = ["day", "eve"].map((n) => { const [m, c] = canvas(4, 256), f = c.createLinearGradient(0, 0, 0, 176), q = SKY[id][n]; [0, 0.5, 1].forEach((p, i) => f.addColorStop(p, q[i])); c.fillStyle = f; c.fillRect(0, 0, 4, 256); return m; }); }
    g.drawImage(skies[0], 0, 0, W, H); if (e > 0) { g.globalAlpha = e; g.drawImage(skies[1], 0, 0, W, H); g.globalAlpha = 1; }
    const [u, v] = SKY[id].sun, x = W * u, y = H * (v + 0.14 * e) + drop * 0.3, r = Math.max(W, H) * 0.42; g.save(); g.globalCompositeOperation = "screen"; g.globalAlpha = 0.7 + 0.06 * Math.sin(t * 0.7); g.drawImage(light(SKY[id].glow), x - r, y - r, r * 2, r * 2); g.restore(); disc(g, x, y, 30 * k, "#fffbe8"); g.globalAlpha = 0.35; disc(g, x, y, 42 * k, "#fffbe8"); g.globalAlpha = 1;
    const n = CLOUDS[id] || 0, span = W + 460 * k; for (let i = 0; i < n; i++) { const s = (0.55 + 0.6 * rnd(i + 3)) * k, X = wrap((i / n + rnd(i) * 0.12) * span - mx * (0.03 + 0.03 * rnd(i + 9)) - t * (2.5 + 3 * rnd(i + 5)), span) - 430 * k; g.globalAlpha = id === "volcano" ? 0.16 : 0.5 - 0.06 * i; g.drawImage(cloud(i % 3), X, H * (0.1 + 0.2 * rnd(i + 20)) + drop * 0.4, 420 * s, 130 * s); } g.globalAlpha = 1;
  }
  function shafts(g, id, W, H, k, mx, t) { // light falling between the trees, breathing slowly
    const a = SHAFTS[id] || 0, b = beam(SKY[id].glow); g.save(); g.globalCompositeOperation = "screen"; const span = W + 700 * k; for (let i = 0; i < 5; i++) { const x = wrap((i / 5) * span + 120 * rnd(i) - mx * 0.16, span) - 250 * k, w = (70 + 120 * rnd(i + 4)) * k; g.globalAlpha = a * (0.2 + 0.1 * Math.sin(t * (0.35 + 0.2 * rnd(i)) + i * 2)); g.setTransform(g.getTransform().multiply(new DOMMatrix([1, 0, 0.42, 1, x, -10]))); g.drawImage(b, 0, 0, w, H * 0.86); g.setTransform(g.getTransform().multiply(new DOMMatrix([1, 0, 0.42, 1, x, -10]).inverse())); } g.restore();
  }
  /* mill sails on the windy hills: [x, up, radius] in picture pixels */
  function row(g, id, q, X, Y, z, w, W, t) {
    if (id === "beach" && q < 2) { g.fillStyle = "#f4fffa"; for (let i = 0; i < 22; i++) { const x = X + ((i + rnd(i + q * 50)) / 22) * w, s = Math.sin(t * (0.9 + rnd(i) * 0.8) + i * 2.4); if (x < -30 || x > W + 30 || s < 0.1) continue; g.beginPath(); g.ellipse(x, Y + (q ? 34 * rnd(i + 9) : -30 + 40 * rnd(i + 9)) * z, (10 + 16 * rnd(i + 5)) * z * s, 1.8 * z, 0, 0, 7); g.fill(); } }
    (((ART.mills || {})[id] || [])[q] || []).forEach(([x, up, R], i) => { const sx = X + x * z, r = R * z; if (sx < -r || sx > W + r) return; g.save(); g.translate(sx, Y - up * z); g.rotate(i * 1.3 + q + t * (0.7 + 0.12 * i)); const c = mix("#fffaf0", "#c3d3ee", 0.5 - q * 0.22), d = mix("#7a5a6a", "#a9bfe8", 0.5 - q * 0.22); for (let p = 0; p < 4; p++) { g.rotate(Math.PI / 2); g.fillStyle = d; g.fillRect(-0.02 * r, -r, 0.04 * r, r); g.fillStyle = c; g.fillRect(0.02 * r, -0.97 * r, 0.2 * r, 0.7 * r); } disc(g, 0, 0, 0.07 * r, d); g.restore(); });
  }
  const BIRDS = { river: [1, 3, 0.9], rocks: [2, 2, 1.3], mud: [1, 4, 0.9], beach: [2, 3, 1.1], wind: [2, 3, 1], gap: [2, 3, 1.2], wall: [1, 2, 1.35], ice: [1, 3, 0.9] };
  function birds(g, id, W, H, k, cx, drop, t) {
    const b = BIRDS[id]; if (!b) return; const [flocks, n, size] = b, span = W + 500; g.fillStyle = id === "beach" ? "#ffffff" : SKY[id].bird;
    for (let f = 0; f < flocks; f++) for (let i = 0; i < n; i++) {
      const s = 9 * k * size * (1 - 0.22 * f), x = wrap((f / flocks + 0.66) * span + t * (17 - 6 * f) - cx * (1.6 - 0.5 * f) - i * s * 3.1, span) - 250, y = H * (0.26 + 0.07 * f) + drop * 0.4 + s * (i % 2 ? 1.5 : 0) + 7 * Math.sin(t * 0.5 + f * 2 + i * 0.3), beat = wrap(t * 0.23 + i * 0.09 + f * 0.4, 1) < 0.5, a = beat ? 0.35 + 0.62 * Math.sin(t * 8.5 + i) : 0.3 + 0.05 * Math.sin(t * 2 + i);
      g.beginPath(); g.moveTo(x - s * 2, y - s * a * 1.5); g.quadraticCurveTo(x - s * 0.9, y - s * (a * 1.9 + 0.35), x, y); g.quadraticCurveTo(x + s * 0.9, y - s * (a * 1.9 + 0.35), x + s * 2, y - s * a * 1.5); g.quadraticCurveTo(x + s * 0.9, y - s * (a * 1.2 - 0.02), x + s * 0.25, y + s * 0.34); g.lineTo(x - s * 0.25, y + s * 0.34); g.quadraticCurveTo(x - s * 0.9, y - s * (a * 1.2 - 0.02), x - s * 2, y - s * a * 1.5); g.fill();
    }
  }
  function flakes(g, n, i0, r0, r1, v, par, W, H, mx, my, t, under) {
    g.beginPath(); for (let i = i0; i < i0 + n; i++) { const r = r0 + (r1 - r0) * rnd(i + 900), x = wrap(rnd(i) * (W + 40) - mx * par + 16 * Math.sin(t * (0.5 + rnd(i + 300)) + i) - t * v * 0.22, W + 40) - 20, y = wrap(rnd(i + 600) * (H + 20) + my * par + t * v * (0.75 + 0.5 * rnd(i + 300)), H + 20) - 10; if (under && y > under(x) - r) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
    g.fillStyle = "#ffffff"; g.fill();
  }
  const SNOW = { ice: 1, wall: 0.35 }, LEAF = { river: ["#e8568a", "#ffb04a", 9], wind: ["#d8785a", "#f4d272", 12], mud: ["#9ab84e", "#e879b8", 6], gap: ["#ffdc8a", "#f0904e", 5], rocks: ["#ffdc8a", "#e8a35c", 5] };
  function air(g, id, W, H, k, mx, my, t, Y) { // behind the ground
    const area = Math.min(1.4, (W * H) / 8e5);
    if (id !== "ice") { const m = light(SKY[id].glow); g.save(); g.globalCompositeOperation = "screen"; for (let i = 0; i < 24 * area; i++) { const r = (2.5 + 6 * rnd(i + 70)) * k, x = wrap(rnd(i) * (W + 60) - mx * (0.1 + 0.2 * rnd(i + 7)) + 30 * Math.sin(t * 0.3 + i), W + 60) - 30, y = H * (0.12 + 0.68 * rnd(i + 30)) + 22 * Math.sin(t * 0.45 + i * 1.7); g.globalAlpha = 0.35 + 0.35 * Math.sin(t * (0.8 + rnd(i)) + i * 2.1); if (g.globalAlpha < 0.06) continue; g.drawImage(m, x - r * 2, y - r * 2, r * 4, r * 4); } g.restore(); }
    if (SNOW[id]) { const n = SNOW[id] * area; flakes(g, Math.round(130 * n), 0, 1.2, 2.2, 34, 0.1, W, H, mx, my, t); flakes(g, Math.round(70 * n), 200, 2.4, 3.8, 58, 0.3, W, H, mx, my, t); }
    if (id === "volcano") for (let i = 0; i < 30; i++) { const p = wrap(t * (0.07 + 0.06 * rnd(i)) + rnd(i + 20), 1), x = wrap(rnd(i + 40) * (W + 40) - mx * 0.2 + 26 * Math.sin(p * 9 + i), W + 40) - 20, r = (1.2 + 2 * rnd(i + 60)) * Math.min(1, (1 - p) * 4) * (0.8 + 0.2 * Math.sin(t * 9 + i)); if (r > 0.3) disc(g, x, H * (0.86 - 0.8 * p), r, i % 3 ? "#ffb52e" : "#ff6f1c"); }
    const F = LEAF[id]; if (F) for (let i = 0; i < F[2]; i++) { const v = 26 + 30 * rnd(i), q = wrap(rnd(i + 30) + t * (0.035 + 0.02 * rnd(i + 2)), 1), x = wrap(rnd(i + 7) * (W + 80) + (id === "wind" ? t * v * 1.8 : 46 * Math.sin(t * 0.8 + i)) - mx * 0.3, W + 80) - 40, y = H * (0.08 + 0.72 * q) + 10 * Math.sin(t * 1.3 + i * 2); g.save(); g.translate(x, y); g.rotate(t * (0.8 + rnd(i)) + i); g.globalAlpha = Math.min(1, q * 8, (1 - q) * 6); g.fillStyle = F[i % 2]; g.beginPath(); g.moveTo(-7 * k, 0); g.quadraticCurveTo(0, -5 * k, 7 * k, 0); g.quadraticCurveTo(0, 5 * k, -7 * k, 0); g.fill(); g.restore(); }
  }
  /* what hangs in from the top edge. Rock and ice stand still. Leaves are loose bunches, each on its own stalk and in its own time: they lie well over
     one another, three deep with the dark ones behind, so there is never a gap between them. A light breeze runs through all of them from the left */
  const crowns = {};
  function crown(id) { // where every bunch hangs, in a stretch of 2048 that repeats
    if (crowns[id]) return crowns[id]; const beach = id === "beach", vines = ART.top[id].at.length > 11, out = [];
    for (let q = 0; q < 3; q++) { const n = beach ? [9, 8, 7][q] : 17; for (let i = 0; i < n; i++) { const r = rnd(i + q * 40 + 3), x = ((i + 0.5 * r) / n) * 2048, deep = beach ? 0 : [34, 0, -38][q] + 34 * Math.sin((x / 2048) * TAU * 2 + q * 1.9) + 22 * Math.sin((x / 2048) * TAU * 5 + q) + 20 * r; out.push({ q, n: beach ? q * 2 + (i % 2) : q * 3 + ((i * 2 + q) % 3), x, y: deep - (beach ? 14 : 62), s: 0.9 + 0.22 * rnd(i + q * 30 + 50), flip: rnd(i + q * 17) > 0.5, soft: beach ? 0.045 : 0.05, w: 0.9 + 0.7 * rnd(i + q * 50), p: rnd(i + q * 70 + 9) * TAU }); }
      if (!beach && q === 0) for (let i = 0; i < 4; i++) out.push({ q, n: 9 + (i % 2), x: (i + 0.15 + 0.35 * rnd(i + 80)) * 512, y: 52 + 30 * rnd(i + 81), s: 0.85 + 0.3 * rnd(i + 82), flip: i === 2, soft: 0.045, w: 0.8 + 0.4 * rnd(i + 83), p: i * 2.1 });
      if (vines && q === 1) for (let i = 0; i < 7; i++) out.push({ q, n: 11 + (i % 2), x: (i + 0.2 + 0.6 * rnd(i + 90)) * 292, y: 24, s: 0.8 + 0.3 * rnd(i + 91), flip: i % 3 === 0, soft: 0.09, w: 0.75 + 0.35 * rnd(i + 92), p: i * 1.7 }); }
    return (crowns[id] = out);
  }
  function over(g, id, W, H, k, mx, t) {
    const im = art[id + "/top"], T = ART.top[id]; if (!im) return; const s = (1640 / 2048) * k * 0.86, ww = 2048 * s;
    if (!T.at) { for (let x = -wrap(mx * 0.34, ww); x < W; x += ww) g.drawImage(im, x, -4 * k, ww, T * s); return; }
    const f = im.width / 2048; // phones keep smaller copies of the pictures
    for (const o of crown(id)) {
      const [sx, sy, w, h, ox, oy] = T.at[o.n], z = s * o.s, X0 = wrap(o.x * s - mx * (0.3 + 0.04 * o.q) + w * z, ww) - w * z, a = o.soft * (Math.sin(t * o.w + o.p) + 0.7 * Math.sin(t * 0.55 - (o.x / 2048) * TAU) + 0.25 * Math.sin(t * 3.1 * o.w + o.p * 3));
      for (let X = X0; X < W + w * z; X += ww) { g.save(); g.translate(X, o.y * s); g.rotate(a); if (o.flip) g.scale(-1, 1); g.drawImage(im, sx * f, sy * f, w * f, h * f, -ox * z, -oy * z, w * z, h * z); g.restore(); }
    }
  }
  function plants(g, L, px, py, S, cx, half, t, gust) { // along the road: each leans a little in the wind
    const P = ART.plants[L.world], im = art[L.world + "/plants"], f = im ? im.width / (P[P.length - 1][0] + P[P.length - 1][1] + 4) : 1; if (!im) return;
    for (const [x, y, n, s] of ART.green[L.id] || []) { if (Math.abs(x - cx) > half + 3) continue; const [sx, w, h, ox, oy, soft] = P[n], z = (S / 110) * s, a = soft * (0.045 * Math.sin(t * 1.5 + x * 0.7) + 0.02 * Math.sin(t * 3.7 + x * 2.1) + gust); g.save(); g.translate(px(x), py(y)); g.transform(1, 0, -a, 1, 0, 0); g.drawImage(im, sx * f, 0, w * f, h * f, -ox * z, -oy * z, w * z, h * z); g.restore(); }
  }
  function near(g, id, W, H, mx, my, t, under) { if (SNOW[id]) flakes(g, Math.round(20 * SNOW[id] * Math.min(1.4, (W * H) / 8e5)), 500, 3.8, 5.4, 96, 0.85, W, H, mx, my, t, under); }
  const steam = (g, id, z, t, i) => { const n = 5, col = "#e6d2dc"; g.globalAlpha = 0.6; for (let q = 0; q < n; q++) { const p = wrap(t * 0.22 + q / n + i * 0.37, 1); puff(g, q + i, col, z * (0.6 * Math.sin(p * 4 + i) + 2.4 * p * p), -z * 8 * p, z * (0.9 + 1.7 * p) * Math.min(1, p * 8, (1 - p) * 3.2)); } g.globalAlpha = 1; };
  return { sky, shafts, row, birds, air, over, plants, near, steam, haze: (id) => SKY[id].mist };
};
