{
const { BURN, PARTS, JOBS, LEVELS, MODES, NEW, GIVE, PRESS, PLATE, weight, shaky, TYRE, LIFT, DT, ROW, START, slotX, ground, lid, muddy, icy, waterAt, windAt, roofAt, starter, cost, stats, problem, refuse, holds, strip, makeCar, step, bare, armAt } = Hill;
const $ = (id) => document.getElementById(id), KEY = "build-levels-test-4";
const TRAY = ["small", "big", "spike", "paddle", "spring", "light", "heavy", "rocket", "balloon", "float", "ballast"];
const view = $("view"); let g = view.getContext("2d");
const clone = (b) => JSON.parse(JSON.stringify(b)), POS = Object.fromEntries(LEVELS.map((L, i) => [L.id, i]));
/* play = the difficulty; book = a page for each difficulty: at = the level on show; builds, stars = per level, by its id; last = the truck driven last, which a new level starts with.
   Shared by all three: look = the truck, paint and driver you picked; seen = levels beaten when you last looked at them */
const PLAIN = { car: "pickup", paint: "own", driver: "racer" }, page = () => ({ at: LEVELS[0].id, builds: {}, stars: {}, last: null });
let save = { play: MODES[0].id, book: Object.fromEntries(MODES.map((m) => [m.id, page()])), look: { ...PLAIN }, seen: 0 };
try {
  const s = JSON.parse(localStorage.getItem(KEY)), old = JSON.parse(localStorage.getItem("build-levels-test-3"));
  if (s && s.book) save = { ...save, ...s, book: Object.fromEntries(MODES.map((m) => [m.id, { ...page(), ...s.book[m.id] }])) };
  else if (s && s.builds && s.stars) { // from before there were difficulties: everyone had 75 to spend, which is Hard now
    const { at, builds, stars, last, ...rest } = s; save = { ...save, ...rest, play: Object.keys(stars).length ? "hard" : save.play }; save.book.hard = { at, builds, stars, last: last || null };
  } else if (old && old.stars) ["mud", "gap", "wall", "tunnel", "ice", "rocks", "river", "wind"].forEach((id, i) => { if (old.stars[i]) { save.play = "hard"; save.book.hard.stars[id] = old.stars[i]; save.book.hard.builds[id] = old.builds[i]; } }); // from when there were eight maps
} catch (e) { /* storage is blocked: play without it */ }
if (!save.book[save.play]) save.play = MODES[0].id;
/* a saved truck may hold a part that is no longer in the game: it comes off */
const clean = (b) => { b.deck = b.deck.map((k) => (PARTS[k] ? k : null)); b.wheels = b.wheels.map((w) => (w && PARTS[w.k] ? w : null)); return b; };
for (const m of MODES) { const p = save.book[m.id]; if (!(p.at in POS)) p.at = LEVELS[0].id; if (p.last) clean(p.last); for (const id in p.builds) if (cost(clean(p.builds[id])) > m.money) delete p.builds[id]; if (p.last && cost(p.last) > m.money) p.last = null; }
for (const k of ["at", "builds", "stars", "last"]) Object.defineProperty(save, k, { get: () => save.book[save.play][k], set: (v) => { save.book[save.play][k] = v; } }); // the page in use
const kinds = Object.keys(LOOKS), itemOf = (kind, id) => LOOKS[kind].find((q) => q.id === id), beaten = () => LEVELS.filter((L) => MODES.some((m) => save.book[m.id].stars[L.id])).length, unlocked = (q) => q.at <= beaten();
delete save.open;
/* a level opens once the one before it is beaten on the same difficulty; the tests may go anywhere */
let anywhere = !!window.__GL_TEST__; const shut = (L) => !anywhere && POS[L.id] > 0 && !save.stars[L.id] && !save.stars[LEVELS[POS[L.id] - 1].id];
for (const k of kinds) if (!save.look || !itemOf(k, save.look[k]) || !unlocked(itemOf(k, save.look[k]))) save.look = { ...PLAIN, ...save.look, [k]: PLAIN[k] };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* same */ } };
const lv = () => LEVELS[POS[save.at]], build = () => save.builds[save.at] || (save.builds[save.at] = save.last ? clone(save.last) : starter(lv())), rules = () => MODES.find((m) => m.id === save.play), money = () => rules().money - cost(build());
/* the part that may not be used on this level: its name in a sentence, and a small sign with its picture */
const MANY = { small: "small wheels", big: "big wheels", spike: "spiked wheels", paddle: "paddle wheels", spring: "springs", light: "small engines", heavy: "big engines", rocket: "rockets", balloon: "balloons", float: "floats", ballast: "ballast" };
const NOPE = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16.500" fill="none" stroke="#22140f" stroke-width="7"/><path d="M8.500 8.500l23 23" stroke="#22140f" stroke-width="7"/><circle cx="20" cy="20" r="16.500" fill="none" stroke="#e23a1f" stroke-width="4"/><path d="M8.500 8.500l23 23" stroke="#e23a1f" stroke-width="4"/></svg>';
const sign = (k) => `<i class="no"><img src="art/truck/${face(k)}.webp" alt="">${NOPE}</i>`, ban = (e, L) => { e.hidden = !L.no; e.innerHTML = L.no ? sign(L.no) : ""; if (L.no) e.setAttribute("aria-label", `No ${MANY[L.no]}`); };
/* the two weight signs, as on real roads: white with a red ring = at the most, blue = at least. In tonnes */
const tons = (m) => (Math.round(m * 10) / 10).toFixed(1), limit = (L) => (L.most || L.least ? `<svg class="limit" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28.500" fill="#22140f"/><circle cx="30" cy="30" r="26" fill="${L.most ? "#e23a1f" : "#fff7e5"}"/><circle cx="30" cy="30" r="${L.most ? 19.5 : 23}" fill="${L.most ? "#fff" : "#1f78dc"}"/><text x="30" y="37.500" text-anchor="middle" font-size="23" fill="${L.most ? "#22140f" : "#fff"}">${tons(L.most || L.least)}</text></svg>` : "");
const heft = () => { const L = lv(), m = weight(stats(build())); return !L.most && !L.least ? 0 : L.most ? (m > L.most ? 1 : 0) : m < L.least ? -1 : 0; }; // 1 = too heavy for this level, -1 = too light
/* the shelf fills up over the first levels, so that a beginner chooses between four parts and not eleven */
const reach = () => (anywhere ? NEW.length : Math.max(POS[save.at], ...LEVELS.map((L, i) => (MODES.some((m) => save.book[m.id].stars[L.id]) ? i + 1 : 0)))), known = () => NEW.slice(0, reach() + 1).flat();

let W = 0, H = 0, S = 40, mode = "map", car = null, picked = null, ghost = null, note = "", raf = 0;
let cam = { x: 0, y: 0 }, gasOn = false, fireOn = false, backOn = false;

/* ---- drawing: y is flipped, so shapes below use "up is minus" ---- */
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const INK = "#22140f", PPM = 80; // the ground pictures hold 80 pixels a metre
const path = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); };
const poly = (c, pts, f) => { path(c, pts); c.fillStyle = f; c.fill(); };
const inked = (c, pts, f, w) => { path(c, pts); c.fillStyle = f; c.fill(); c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = "round"; c.stroke(); };
/* ---- pictures ---- */
const STAYS = /^(truck|cars|drivers|ui)\//, WHOLE = /^(truck|cars|drivers|ui|home)\/|\/(live|boats)$/, art = {}, coming = {}, small = Math.min(screen.width, screen.height) < 500;
const fetchPic = (u) => coming[u] || (coming[u] = new Promise((ok) => {
  const i = new Image(); i.onerror = () => { delete coming[u]; ok(false); };
  i.onload = async () => { try { art[u] = await createImageBitmap(i, small && !WHOLE.test(u) ? { resizeWidth: Math.round(i.naturalWidth * 0.7), resizeQuality: "high" } : {}); } catch (e) { art[u] = i; } ok(true); };
  i.src = `art/${u}.webp`;
}));
const load = (list) => Promise.all(list.map(fetchPic));
const worldOf = (id) => LEVELS[POS[id]].world, moving = (w) => [...(((ART.live || {})[w] || []).some((q) => q[1].length) ? [w + "/live"] : []), ...(w === "beach" ? ["beach/boats"] : [])], mapPics = (id) => [0, 1, 2].map((i) => `${worldOf(id)}/r${i}`).concat(moving(worldOf(id)), ART.maps[id].map((t) => id + "/" + t[0]));
const lookPics = (l) => [`cars/${l.car}`, `cars/${l.car}-paint`, ...["grin", "wow", "ouch"].map((m) => `drivers/${l.driver}/${m}`)];
const ready = (id) => mapPics(id).concat(lookPics(save.look)).every((u) => art[u]);
function wait(id) { // the pictures of one map; the others are let go
  const mine = new Set(mapPics(id)); for (const u in art) if (!STAYS.test(u) && !mine.has(u)) { if (art[u].close) art[u].close(); delete art[u]; delete coming[u]; }
  parked = { key: "" }; return load(mapPics(id).concat(lookPics(save.look)));
}
const TRUCK = Object.keys(ART.truck).map((n) => "truck/" + n);
const canvas = (w, h) => { const m = document.createElement("canvas"); m.width = Math.max(1, Math.round(w)); m.height = Math.max(1, Math.round(h)); return [m, m.getContext("2d")]; };
/* one piece of the truck; (x, y) is where its own origin goes, in metres */
function put(c, n, x, y, k = 1, ky = k, img) {
  const [w, h, ox, oy, s] = ART.truck[n], i = img || art["truck/" + n]; if (!i) return;
  c.drawImage(i, x - (ox / s) * k, y - (oy / s) * ky, (w / s) * k, (h / s) * ky);
}
/* a truck in its paint: the sheet without paint, plus one grey picture per colour, each tinted and added on top */
const painted = {}, colours = (l) => itemOf("paint", l.paint).paint || itemOf("car", l.car).paint;
function tint(A, P, cols) {
  const w = A.width, h = A.height, n0 = Math.round(P.width / w), [m, c] = canvas(w, h); c.fillRect(0, 0, w, h); c.drawImage(A, 0, 0);
  cols.forEach((col, i) => { const [n, d] = canvas(w, h); d.drawImage(P, -(i % n0) * w, -Math.floor(i / n0) * h); d.globalCompositeOperation = "multiply"; d.fillStyle = col; d.fillRect(0, 0, w, h); c.globalCompositeOperation = "lighter"; c.drawImage(n, 0, 0); });
  c.globalCompositeOperation = "destination-in"; c.drawImage(A, 0, 0); return m;
}
function sheet(l) { const key = l.car + l.paint, A = art["cars/" + l.car], P = art[`cars/${l.car}-paint`]; return painted[key] || (A && P ? (painted[key] = tint(A, P, colours(l))) : null); }
function body(c, l, n, x = 0, y = 0) { const s = sheet(l), [sx, sy, w, h, ox, oy] = ART.cars[l.car][n], k = 1 / 170; if (s) c.drawImage(s, sx, sy, w, h, x - ox * k, y - oy * k, w * k, h * k); }
function sitter(c, l, mood) { const i = art[`drivers/${l.driver}/${mood}`], [w, h, ox, oy, s] = ART.drivers[l.driver][mood]; if (i) c.drawImage(i, -ox / s, -oy / s, w / s, h / s); }
/* wheels turn, but the sun stays where it is: the shade is a picture of its own that never turns */
const shades = {}, darks = {};
function shadeOf(k) {
  if (shades[k]) return shades[k];
  const r = PARTS[k].r, R = 128, [m, c] = canvas(256, 256); disc(c, R, R, R * 0.97, "#33224c70"); c.globalCompositeOperation = "destination-out"; disc(c, R - R * 0.2, R - R * 0.26, R * 1.0, "#000");
  c.globalCompositeOperation = "destination-over"; for (let y = 0; y < 256; y += 9) for (let x = (y / 9) % 2 ? 4 : 0; x < 256; x += 9) { const d = Math.hypot(x - R, y - R), e = Math.hypot(x - R * 0.8, y - R * 0.74); if (d < R * 0.93 && e > R * 0.86 && e < R) disc(c, x, y, 2.1, "#33224c60"); }
  return (shades[k] = m);
}
function darkOf(k) {
  if (darks[k]) return darks[k]; const i = art["truck/w_" + k]; if (!i) return null; const [m, c] = canvas(i.width, i.height);
  c.drawImage(i, 0, 0); c.globalCompositeOperation = "source-atop"; c.fillStyle = "#1f1830b8"; c.fillRect(0, 0, m.width, m.height); return (darks[k] = m);
}
function tyre(c, k, r, spin, dark) {
  c.save(); c.rotate(spin); put(c, "w_" + k, 0, 0, 1, 1, dark ? darkOf(k) || undefined : undefined); c.restore();
  if (!dark) c.drawImage(shadeOf(k), -r, -r, r * 2, r * 2);
}
/* fire from the back of the rocket: three tongues with an ink line, shaking a little */
function flames(c, x, y, f) {
  if (f < 0.03) return; const R = Math.random;
  for (const [l, w, col, ink] of [[1.5, 0.2, "#ff6a1a", 1], [1.02, 0.14, "#ffb01f", 0], [0.55, 0.08, "#fff3c0", 0]]) {
    const L = l * f * (0.85 + R() * 0.3), e = (R() - 0.5) * 0.08; c.beginPath(); c.moveTo(x, y - w * 0.55); c.quadraticCurveTo(x - L * 0.3, y - w * 1.35, x - L * 0.52, y - w * 0.75); c.lineTo(x - L * 0.72, y - w * 0.95); c.lineTo(x - L, y + e); c.lineTo(x - L * 0.66, y + w * 0.5); c.lineTo(x - L * 0.5, y + w * 0.95); c.quadraticCurveTo(x - L * 0.25, y + w * 1.2, x, y + w * 0.55); c.closePath();
    c.fillStyle = col; c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = 0.035; c.lineJoin = "round"; c.stroke(); }
  }
}
/* where each part stands: engines low inside the truck; in the bed or on the cowl; the front rocket hangs on the side.
   A float is a tank bolted under the frame, between the wheels: the back slot fills the back half, the front slot the front half */
const HOLD = { bed: 0.49, cowl: 0.6, bay: 0.03, side: 0.2 }, TANK = { x: [-0.45, 0, 0, 0.45], y: 0.09, w: 0.46, h: 0.44 };
const rocketAt = (i) => (i === 0 ? HOLD.bed : HOLD.side) + 0.2;
const HINGE = { nose: [1.19, -0.6], tail: [-1.22, -0.52] };
function lids(c, l, a) { for (const n of ["tail", "nose"]) { const [x, y] = HINGE[n]; c.save(); c.translate(x, y); c.rotate(-a); body(c, l, n); c.restore(); if (a > 0.3) { c.strokeStyle = INK; c.lineWidth = 0.055; c.lineCap = "round"; const l = n === "nose" ? 0.62 : 0.4; for (const q of [0.055, 0.025]) { c.lineWidth = q; c.strokeStyle = q > 0.04 ? INK : "#dfe7ea"; c.beginPath(); c.moveTo(x + l + 0.12, -0.24); c.lineTo(x + Math.cos(a) * l, y - Math.sin(a) * l); c.stroke(); } } } }
/* the vehicle: floor at y = 0 */
function drawCar(c, b, ws, o = {}) {
  const { fire = 0, popped = [], open = 0, mood = "grin", sway = 0, flag = true, look: l = save.look } = o, d = b.deck;
  for (const w of ws) { c.save(); c.translate(slotX(w.i) + 0.12, 0.02 + w.len); tyre(c, w.k, w.r, w.spin + 0.3, true); c.restore(); }
  if (flag) { c.save(); c.translate(-2.06, -0.46); c.rotate(sway); put(c, "flag", 0, 0); c.restore(); }
  body(c, l, "far"); sitter(c, l, mood);
  if (open > 0.3) lids(c, l, open);
  for (const i of [1, 4]) if (d[i]) put(c, d[i], slotX(i), -HOLD.bay - open * 0.1);
  if (open <= 0.3) lids(c, l, open);
  const extra = (i, y) => { const k = d[i]; if (k && k !== "float") put(c, k === "balloon" && popped.includes(i) ? "popped" : k, slotX(i), -y); };
  for (const i of [0, 3]) if (d[i] === "float") put(c, "float", TANK.x[i], TANK.y);
  if (d[0] === "rocket") flames(c, slotX(0) - 0.42, -rocketAt(0), fire); extra(0, HOLD.bed); body(c, l, "near");
  if (d[3] === "rocket") flames(c, slotX(3) - 0.42, -rocketAt(3), fire); extra(3, d[3] === "rocket" ? HOLD.side : HOLD.cowl);
  for (const w of ws) put(c, w.r > 0.5 ? "archb" : "archs", slotX(w.i), 0.31);
  for (const w of ws) { const x = slotX(w.i), y = 0.15 + w.len; if (b.wheels[w.i].s) { const l = Math.max(0.24, y - 0.02); c.save(); c.beginPath(); c.rect(x - 0.4, -1, 0.8, 1 + y); c.clip(); put(c, "strut", x, 0.1, 1, 1); c.restore(); put(c, "coil", x, 0.05 + l / 2, 1, l); } }
  for (const w of ws) { c.save(); c.translate(slotX(w.i), 0.15 + w.len); tyre(c, w.k, w.r, w.spin); c.restore(); }
}
/* ---- the view behind each map: sky, sun, clouds and three rows of scenery; the light turns to evening on the way to the finish ---- */
const WIDE = 1640, FLOOR = [0.47, 0.545, 0.635], DRIFT = [3, 7, 13]; // width of a row, where each row stands (of the height), how fast it slides past
const SKY = {
  mud: { day: ["#4fb3b8", "#a9dccb", "#f3f0c4"], eve: ["#f3a188", "#ffc195", "#ffe9b0"], sun: [0.72, 0.17], tint: "#ffc9a0" },
  gap: { day: ["#35b0c4", "#8edbd6", "#ffe39c"], eve: ["#ee9173", "#ffb27d", "#ffe095"], sun: [0.74, 0.16], tint: "#ffb98e" },
  wall: { day: ["#4a94d8", "#a4d2f0", "#ffeed6"], eve: ["#df8cae", "#f7b3b3", "#ffe1b9"], sun: [0.24, 0.17], tint: "#ffc4b8" },
  tunnel: { day: ["#e0834a", "#f9bd72", "#ffe9b0"], eve: ["#d4737b", "#f3997b", "#ffd393"], sun: [0.68, 0.2], tint: "#ffab8c" },
  ice: { day: ["#6fa4e4", "#c3dcf6", "#fdeaf0"], eve: ["#a490d9", "#e1aedd", "#ffd9d6"], sun: [0.76, 0.18], tint: "#f4c0dc" },
  rocks: { day: ["#4fa8bc", "#b9dcc6", "#fbe6a8"], eve: ["#f0a17d", "#ffc08d", "#ffe6ae"], sun: [0.3, 0.17], tint: "#ffc096" },
  river: { day: ["#2fa4d8", "#9fe0e4", "#fff3c4"], eve: ["#f19999", "#ffbca0", "#ffe8b6"], sun: [0.22, 0.17], tint: "#ffc8a8" },
  beach: { day: ["#1ba4dc", "#7fdcec", "#fdf4cf"], eve: ["#f58f86", "#ffbd98", "#ffe9b4"], sun: [0.78, 0.16], tint: "#ffc9a6" },
  volcano: { day: ["#a9698c", "#e79c8e", "#ffd9a6"], eve: ["#94547a", "#e07f70", "#ffc583"], sun: [0.24, 0.2], tint: "#ffb09a" },
  wind: { day: ["#3f9ee0", "#a6dcf2", "#fbf4cc"], eve: ["#e399b9", "#f9bcb0", "#ffe6b3"], sun: [0.7, 0.17], tint: "#ffc6a6" },
};
/* flat steps of colour, like ink on paper */
function paper(c, stops, h) { const f = c.createLinearGradient(0, 0, 0, h), [a, b, d] = stops; [[0, a], [0.2, a], [0.21, mix(a, b, 0.45)], [0.42, mix(a, b, 0.55)], [0.43, b], [0.66, mix(b, d, 0.25)], [0.67, mix(b, d, 0.6)], [1, d]].forEach(([p, q]) => f.addColorStop(p, q)); c.fillStyle = f; c.fillRect(0, 0, W, H); }
const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const moves = Live({ art, canvas, disc, mix, INK }), clock = () => (calm.matches ? 2.6 : blow + 2.6); // the scenery moves on the clock of the drive
let backdrop = "", skies = [], hazes = [];
function paintBack() {
  const key = [lv().world, W, H].join(); if (key === backdrop) return; backdrop = key; const z = Math.min(1.5, devicePixelRatio || 1);
  skies = ["day", "eve"].map((n) => { const [m, c] = canvas(W * z, H * z); c.scale(z, z); paper(c, SKY[lv().world][n], H * 0.62); return m; });
  const k = Math.max(0.6, Math.min(1.2, H / 760)), c = moves.haze(lv().world); hazes = ["70", "58"].map((a) => { const f = g.createLinearGradient(0, -95 * k, 0, 15 * k); f.addColorStop(0, c + "00"); f.addColorStop(0.75, c + a); f.addColorStop(1, c + a); return f; });
}
const far = () => (mode === "drive" || mode === "end" ? Math.max(0, Math.min(1, (car.x - START) / (lv().finish - START))) : 0);
const dusk = () => { const k = Math.max(0, Math.min(1, (far() - 0.35) / 0.6)); return k * k * (3 - 2 * k); };
function back() {
  let floor = 0; const id = lv().world, V = SKY[id], e = dusk(), k = Math.max(0.6, Math.min(1.2, H / 760)), base = mode === "garage" ? ground(lv(), START) + 1 : cam0, drop = Math.max(-0.05 * H, Math.min(0.16 * H, (cam.y - base) * 5)), low = H <= W ? 0 : mode === "garage" ? 0.06 : 0.13;
  g.drawImage(skies[0], 0, 0, W, H); const z = skies[1].width / W, rise = H * 0.66 * (1 - e); // the sunset climbs up from the horizon in three steps
  if (e > 0) for (const [o, y] of [[0.35, rise - H * 0.12], [0.5, rise - H * 0.06], [1, rise]]) { const q = Math.max(0, y); g.globalAlpha = o; g.drawImage(skies[1], 0, q * z, W * z, (H - q) * z, 0, q, W, H - q); g.globalAlpha = 1; }
  const [u, v] = V.sun, r = 38 * k; disc(g, W * u, H * (v + 0.2 * e) + drop * 0.3, r * 1.32, "#ffffff30"); disc(g, W * u, H * (v + 0.2 * e) + drop * 0.3, r, e > 0.5 ? "#fff1c4" : "#fff8dc");
  for (let i = 0; i < 6; i++) { const n = "cloud" + (i % 3), q = Math.abs(Math.sin(i * 4.7)), s = (66 + 58 * q) * k, span = W + 400, x = ((((i / 6 + q * 0.1) * span * 1.0 - cam.x * (1.2 + q) - (calm.matches ? 0 : blow * (3 + q * 3))) % span) + span) % span - 200; g.save(); g.translate(x, H * (0.07 + 0.2 * Math.abs(Math.sin(i * 2.3 + 1))) + drop * 0.4); g.scale(s, s); put(g, n, 0, 0); g.restore(); }
  moves.birds(g, id, W, H, k, cam.x, drop, clock());
  ART.rows[id].forEach(([h, line, col], q) => {
    const im = art[`${id}/r${q}`], z = (WIDE / 2048) * k, w = WIDE * k, y = H * (FLOOR[q] + low) + drop * (0.6 + q * 0.25), o = -((((cam.x * DRIFT[q] * k + q * 310) % w) + w) % w);
    g.fillStyle = col; g.fillRect(0, y + (h - line) * z - 2, W, H); if (im) for (let x = o; x < W; x += w) g.drawImage(im, x, y - line * z, w + 0.7, h * z);
    for (let x = o - w; x < W + w; x += w) moves.row(g, id, q, x, y, z, w, W, clock());
    if (q < 2) { g.save(); g.translate(0, y); g.fillStyle = hazes[q]; g.fillRect(0, -95 * k, W, 110 * k); g.restore(); } // the air between one row and the next
    floor = y;
  });
  moves.air(g, id, W, H, k, cam.x * S, cam.y * S, clock(), floor);
}
const px = (x) => W / 2 + (x - cam.x) * S, py = (y) => H / 2 - (y - cam.y) * S;
/* what the ground is made of, top to bottom, for the bits that move and the small map */
const SOIL = { mud: ["#9dbb4c", "#7a5232", "#43301f"], gap: ["#f0c07c", "#c4512f", "#8e3427"], wall: ["#b9c58e", "#7c86a0", "#454b68"], tunnel: ["#d9b45c", "#8c5636", "#482b24"], ice: ["#ffffff", "#a9c6e2", "#546f9d"], rocks: ["#e0c78a", "#9b7650", "#544033"], river: ["#a6c957", "#a87a48", "#5a402e"], wind: ["#c3d264", "#c9b27c", "#8a7250"], beach: ["#fbe7ae", "#e2a184", "#a86058"], volcano: ["#968b9d", "#5b5268", "#29242f"] };
/* soft ground is mud, sand, snow or ash: its dark and light side */
const SOFT = { mud: ["#5a3d26", "#7d5932"], sand: ["#e6bb74", "#f6dc9c"], snow: ["#e6f0fa", "#ffffff"], ash: ["#453d50", "#6a6076"] }, softOf = (w) => SOFT[{ beach: "sand", gap: "sand", ice: "snow", wall: "snow", volcano: "ash" }[w] || "mud"];
/* what a weak bridge is made of: planks, or a thin crust of ice or rock. [what lies below, shards] */
const FRAIL = { ice: ["#40639a", ["#eefaff", "#a7dcf2"], "#2a5d8c"], volcano: ["#ff7d1f", ["#8a7f93", "#5b5268"], "#ffb03a"] }, WOOD = ["#4a2c1a", ["#b57b43", "#8f5a30"], "#4a2c1a"], frail = (L) => FRAIL[L.world] || WOOD;
function tiles() { const id = lv().id; for (const [n, x, z, w, h] of ART.maps[id]) { const X = px(x), Y = py(z), k = S / PPM; if (X > W || X + w * k < 0 || Y > H || Y + h * k < 0) continue; const im = art[id + "/" + n]; if (im) g.drawImage(im, X, Y, w * k, h * k); } }
function evening() { const e = dusk(); if (e > 0) { g.globalCompositeOperation = "multiply"; g.globalAlpha = e * 0.55; g.fillStyle = SKY[lv().world].tint; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } }
/* the ground without boulders; over a gap it is level with the lower edge */
const gaps = (L) => L.gaps || (L.gaps = [...(L.pit || []), ...(L.thin || [])].map(([a, b]) => [a, b]).sort((p, q) => p[0] - q[0]).reduce((r, g) => { const e = r[r.length - 1]; if (e && g[0] <= e[1] + 0.5) e[1] = Math.max(e[1], g[1]); else r.push(g); return r; }, [])); // pits and bridges that touch count as one
const bed = (L, x) => { for (const [a, b] of gaps(L)) if (x > a && x < b) return Math.min(lid(L, a - 0.4), lid(L, b + 0.4)); return lid(L, x); };
function hill() {
  const L = lv(), E = SOIL[L.world], x0 = cam.x - W / 2 / S - 1, x1 = cam.x + W / 2 / S + 1, st = Math.max(0.2, 8 / S), deep = L.pit || L.thin ? 11.7 : 8.9; tiles();
  [[0, E[2]], [2.3, mix(E[2], "#1a1020", 0.16)], [3.4, mix(E[2], E[1], 0.22)], [6.2, E[2]]].forEach(([d, col], q) => { // below the pictures: plain layers that follow the ground
    if (py(lid(L, cam.x) - deep - d) > H + 40 * S) return;
    g.fillStyle = col; g.beginPath(); g.moveTo(px(x0), H + 9); for (let x = x0; x <= x1 + st; x += st) g.lineTo(px(x), py(bed(L, x) - deep - d + 0.1 * Math.sin(x * 1.3 + q * 2) + 0.06 * Math.sin(x * 3.1 + q))); g.lineTo(px(x1) + 9, H + 9); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.05 * S; g.stroke();
  });
  for (const [x, z, r] of (ART.steam || {})[L.id] || []) if (Math.abs(x - cam.x) < W / 2 / S + 2) { g.save(); g.translate(px(x), py(z)); moves.steam(g, L.world, S * r, clock(), Math.round(x)); g.restore(); }
  sagging(); evening(); gates("far"); cracks(); props();
}
/* ---- what stands on the track, from level 6 on: crates, logs, ramps with old tyres behind them, seesaws and gates ---- */
const spot = (x, y, f) => { g.save(); g.translate(px(x), py(y)); g.scale(S, S); f(); g.restore(); };
function dug(L, x, w, f) { // things half in the ground: drawn only above it, with some loose soil against them
  g.save(); g.beginPath(); g.moveTo(px(x - w), py(bare(L, x - w) + 4)); for (let u = -w; u <= w + 0.01; u += w / 6) g.lineTo(px(x + u), py(bare(L, x + u) - 0.16)); g.lineTo(px(x + w), py(bare(L, x + w) + 4)); g.closePath(); g.clip(); f(); g.restore();
  const soil = muddy(L, x) || icy(L, x) ? softOf(L.world)[1] : SOIL[L.world][0]; for (const [u, k] of [[-w * 0.62, 1], [w * 0.66, 0.85], [-w * 0.1, 0.6]]) { g.fillStyle = soil; g.strokeStyle = INK; g.lineWidth = 0.03 * S; g.beginPath(); g.ellipse(px(x + u), py(bare(L, x + u) - 0.15), 0.24 * k * S, 0.1 * k * S, -Math.atan(tilt(L, x)), 0, 7); g.stroke(); g.fill(); }
}
const tilt = (L, x) => (bare(L, x + 0.4) - bare(L, x - 0.4)) / 0.8;
function props() {
  if (!car || mode === "garage" || car.L !== lv()) return; const L = lv(), near = (x, w = 3) => Math.abs(x - cam.x) < W / 2 / S + w;
  if (near(START - 5.5)) spot(START - 5.5, bare(L, START - 5.5), () => put(g, "stack", 0, 0));
  if (L.most && near(L.thin[0][0])) roadSign(L, L.thin[0][0] - 1.1);
  (L.ob || []).forEach((o, i) => {
    if (!near(o.x, 8)) return; const q = car.ob[i]; if (o.t === "scale") return weighing(L, o, q);
    if (o.t === "log") dug(L, o.x, o.r * 1.5, () => spot(o.x, bare(L, o.x) + o.r * 0.35, () => put(g, "log", 0, 0, o.r, o.r)));
    if (o.t === "crate" && !q.gone) spot(o.x, bare(L, o.x + 0.6), () => { // it rocks when it is hit, and shows how much it has had
      const since = q.hit ? car.t - q.hit : 9, w = since < 0.35 ? 0.05 * Math.sin(since * 40) * (1 - since / 0.35) : 0, bad = 1 - q.hp / o.need; g.rotate(w - Math.atan(tilt(L, o.x + 0.6))); put(g, "crates", 0, 0);
      g.strokeStyle = INK; g.lineCap = g.lineJoin = "round"; [[0.12, 0.8, 0.5, -0.5], [1.05, 0.7, -0.6, -0.45], [0.2, 1.42, 0.5, -0.3], [0.75, 0.35, -0.4, -0.3]].forEach(([x, y, u, v], n) => { const k = Math.min(1, bad * 5 - n); if (k <= 0) return; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x, -y); g.lineTo(x + u * 0.35 * k, -y - v * 0.6 * k); g.lineTo(x + u * 0.5 * k, -y - v * 0.35 * k); g.lineTo(x + u * k, -y - v * k); g.stroke(); });
    });
    if (o.t === "ramp") {
      for (let n = o.n - 1; n >= 0; n--) { const x = o.x + o.len + TYRE * (2 * n + 1); dug(L, x, TYRE * 1.3, () => spot(x, bare(L, x) + 0.12, () => { g.rotate(n * 1.3); put(g, "oldtyre", 0, 0); })); }
      spot(o.x, bare(L, o.x), () => { g.transform(1, -(bare(L, o.x + o.len) - bare(L, o.x)) / o.len, 0, 1, 0, 0); put(g, "ramp", 0, 0, 1, o.h); });
    }
    if (o.t === "seesaw") { spot(o.x, bare(L, o.x) + o.h, () => { g.rotate(-Math.atan(q.t)); put(g, "beam", 0, 0); }); spot(o.x, bare(L, o.x), () => put(g, "pivot", 0, 0, 1, o.h)); }
    if (o.t === "gate") spot(o.x, bare(L, o.x), () => { const y = armAt(o, q) + (shaky(o, car.t) && !calm.matches ? 0.05 * Math.sin(car.t * 70) : 0); put(g, "post", 0, 0); for (const [w, c] of [[0.09, INK], [0.045, "#dfe7ea"]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const x of [0.12, 0.4]) { g.moveTo(x, -4.55); g.lineTo(x, -y - 1.36); } g.stroke(); } put(g, "slab", 0, -y); });
  });
}
function roadSign(L, x) { // round, with the weight on it
  spot(x, bare(L, x) + 0.55, () => { g.lineCap = "round"; for (const [w, c] of [[0.15, INK], [0.08, "#8fa6b8"]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -1.5); g.stroke(); }
    disc(g, 0, -2, 0.62, INK); disc(g, 0, -2, 0.57, L.most ? "#e23a1f" : "#fff7e5"); disc(g, 0, -2, L.most ? 0.43 : 0.5, L.most ? "#fff" : "#1f78dc"); g.fillStyle = L.most ? INK : "#fff"; g.font = '400 0.46px Bangers,"Arial Black",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tons(L.most || L.least), 0, -1.97); });
}
function weighing(L, o, q) { // a steel plate, and a sliding door that lifts once enough weight stands on it
  const low = q.up > 0 ? 0.02 : 0.1, a = o.x - PLATE, b = o.x - 0.5; roadSign(L, a - 0.5);
  g.beginPath(); for (let x = a; x <= b + 0.01; x += (b - a) / 12) g.lineTo(px(x), py(bare(L, x) + low + 0.1)); for (let x = b; x >= a - 0.01; x -= (b - a) / 12) g.lineTo(px(x), py(bare(L, x) - 0.06)); g.closePath(); g.fillStyle = "#8fa6b8"; g.strokeStyle = INK; g.lineWidth = 0.05 * S; g.lineJoin = "round"; g.fill(); g.stroke();
  for (let x = a + 0.35; x < b - 0.3; x += 0.7) { const y = (u) => py(bare(L, u) + low + 0.09); g.fillStyle = "#ffc21f"; g.beginPath(); g.moveTo(px(x), y(x)); g.lineTo(px(x + 0.34), y(x + 0.34)); g.lineTo(px(x + 0.24), y(x + 0.24) + 0.1 * S); g.lineTo(px(x - 0.1), y(x - 0.1) + 0.1 * S); g.fill(); }
  spot(o.x, bare(L, o.x), () => {
    const y = 0.06 + 2.75 * q.up, post = (x) => { box(g, x - 0.12, -4.9, 0.24, 4.9, 0.05, INK); box(g, x - 0.075, -4.86, 0.15, 4.82, 0.03, "#5d7488"); }; post(0.62);
    box(g, 0.04, -y - 2.1, 0.5, 2.1, 0.07, INK); box(g, 0.09, -y - 2.05, 0.4, 2, 0.04, "#1f78dc"); g.fillStyle = "#fff7e5"; for (let i = 0; i < 4; i++) path(g, [[0.09, -y - 0.12 - i * 0.5], [0.49, -y - 0.34 - i * 0.5], [0.49, -y - 0.12 - i * 0.5], [0.09, -y + 0.1 - i * 0.5]].map(([u, v]) => [u, Math.min(-y - 0.05, v)])), g.fill();
    post(-0.04); box(g, -0.3, -5.05, 1.2, 0.34, 0.08, INK); box(g, -0.25, -5, 1.1, 0.24, 0.05, "#5d7488"); disc(g, 0.29, -5.2, 0.24, INK); disc(g, 0.29, -5.2, 0.18, q.up ? "#39c46a" : "#ff4a30");
  });
}
/* wood flying off a smashed crate, and planks dropping from a bridge that is about to go */
let bits = [], crumb = 0;
const chip = (x, y, vx, vy, k = 1) => bits.push({ x, y, vx, vy, k, a: Math.random() * 6, w: (Math.random() - 0.5) * 14, t: 0, c: Math.floor(Math.random() * 2) });
function wreck(dt) {
  const c = car, L = c.L; if (c.bang) { const [x, k] = c.bang; c.bang = null; say(k >= 1 ? "crash" : "thud", Math.min(1, k)); if (k < 1) for (let i = 0; i < 3; i++) chip(x, bare(L, x) + 0.5 + Math.random() * 0.8, -1 - Math.random() * 2, 1 + Math.random() * 2, 0.4); }
  c.ob.forEach((q, i) => { if (!q.gone || q.seen) return; q.seen = true; const x = L.ob[i].x, y = bare(L, x + 0.6), v = Math.max(1, c.vx); for (let n = 0; n < 11; n++) chip(x + Math.random() * 1.1, y + 0.1 + Math.random() * 1.3, v * (0.3 + Math.random() * 0.9), 1.5 + Math.random() * 5, 0.5 + Math.random() * 0.6); for (let n = 0; n < 5; n++) puffs.push({ x: x + 0.3 + Math.random() * 0.7, y: y + Math.random(), vx: v * 0.3, vy: 0.8, r: 0.3 + Math.random() * 0.2, t: 0, life: 0.6 + Math.random() * 0.3, n: n % 3, d: 1 }); });
  L.ob.forEach((o, i) => { if (o.t !== "gate") return; const q = c.ob[i]; if (q.up <= 0 && q.high) { q.high = false; if (c.moved && Math.abs(o.x - cam.x) < W / 2 / S) { say("thud", 0.5); for (const u of [-0.1, 0.7]) puffs.push({ x: o.x + u, y: bare(L, o.x) + 0.1, vx: u > 0 ? 1.4 : -1.4, vy: 0.5, r: 0.28, t: 0, life: 0.5, n: 1, d: 1 }); } } else if (q.up > 0.5) q.high = true; });
  for (const p of bits) { p.t += dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; const y = bare(L, p.x) + 0.06; if (p.y < y && p.y > y - 0.4 && p.vy < 0 && !weak(L, p.x)) { p.y = y; p.vy *= -0.3; p.vx *= 0.6; p.w *= 0.4; } } bits = bits.filter((p) => p.t < 1.7);
  const q = weak(L, c.x), load = q ? weight(c.s) / q[2] : 0, to = !q || frail(L) !== WOOD ? 0 : 0.1 * Math.min(1, load) + (c.crack && load > 1 ? 0.9 * Math.min(1, c.crack / GIVE) : 0); if (q) hung = q; sag += (to - sag) * (1 - Math.exp(-dt * 9));
  if (q && load > 1 && c.crack && !c.over) { if (!crumb) say("creak"); crumb += dt; if (crumb % 0.11 < dt) chip(c.x + (Math.random() - 0.5) * 3.4, bare(L, c.x) - 0.35, (Math.random() - 0.5) * 1.5, -0.5, 0.6); if (crumb % 0.4 < dt && crumb > 0.3) say("creak"); }
}
function drawBits() { const L = car.L; for (const p of bits) { const k = p.k * Math.min(1, (1.7 - p.t) * 3); if (frail(L) !== WOOD && weak(L, p.x)) { g.save(); g.translate(px(p.x), py(p.y)); g.rotate(p.a); inked(g, [[-0.2, -0.12], [0.08, -0.2], [0.2, 0.02], [0.02, 0.16]].map((q) => q.map((z) => z * k * S * 1.4)), frail(L)[1][p.c], 0.04 * S); g.restore(); } else spot(p.x, p.y, () => { g.rotate(p.a); put(g, "plank", 0, 0, k); }); } }
/* a weak bridge of planks hangs down under the truck: the picture of it is pulled down a little, most where the truck is. Ice and crust are stiff: they only crack */
let sag = 0, hung = null, band = null;
const weak = (L, x) => (L.thin || []).find(([a, b]) => x > a && x < b);
const dip = (x) => { if (sag < 0.004 || !hung) return 0; const [a, b] = hung, m = Math.max(a + 1.5, Math.min(b - 1.5, car.x)); return x <= a || x >= b ? 0 : sag * Math.min(1, Math.max(0, car.x - a) / 1.5, Math.max(0, b - car.x) / 1.5) * Math.sin((Math.PI / 2) * (x < m ? (x - a) / (m - a) : (b - x) / (b - m))); };
function sagging() {
  if (sag < 0.004 || !hung || !car || mode === "garage") return; const L = lv(), [a, b] = hung, z = g.getTransform().a, X0 = Math.max(0, Math.floor(px(a))), X1 = Math.min(W, Math.ceil(px(b))), y = bare(L, (a + b) / 2), T = Math.max(0, py(y + 1.3)), M = py(y + 0.1), B = Math.min(H, py(y - 1.4)); if (X1 - X0 < 4 || M <= T || B <= M) return;
  band = band || document.createElement("canvas"); const w = Math.round((X1 - X0) * z), h = Math.round((B - T) * z); if (band.width < w || band.height < h) { band.width = w; band.height = h; } const c = band.getContext("2d"); c.clearRect(0, 0, w, h); c.drawImage(view, X0 * z, T * z, w, h, 0, 0, w, h);
  const st = 3; for (let x = X0; x < X1; x += st) { const d = dip(cam.x + (x + st / 2 - W / 2) / S) * S; if (d < 0.3) continue; const e = Math.min(st, X1 - x); g.drawImage(band, (x - X0) * z, 0, e * z, (M - T) * z, x, T, e + 0.4, M - T + d); g.drawImage(band, (x - X0) * z, (M - T) * z, e * z, (B - M) * z, x, M + d, e + 0.4, Math.max(1, B - M - d)); }
}
function gates(side) { for (const [n, x] of [["start", START - 4.2], ["finish", lv().finish]]) { if (mode === "garage" && n === "start") continue; const X = px(x); if (X < -3 * S || X > W + 3 * S) continue; g.save(); g.translate(X, py(ground(lv(), x))); g.scale(S, S); put(g, n + "-" + side, 0, 0); g.restore(); } }
/* only the ground below the track is painted again, so sunk wheels and a truck that falls through disappear behind it */
function cover(a, b, off, d) { const at0 = (x) => bare(lv(), x); a = Math.max(a, cam.x - W / 2 / S - 1); b = Math.min(b, cam.x + W / 2 / S + 1); if (a >= b) return; g.save(); g.beginPath(); const n = Math.ceil((b - a) / 0.2), z = g.getTransform().a, at = (i) => a + ((b - a) * i) / n, X = (i) => (i % n ? px(at(i)) : Math.round(px(at(i)) * z) / z); /* its sides on whole pixels, or they show as a thin line */ for (let i = 0; i <= n; i++) g.lineTo(X(i), py(at0(at(i)) + off(at(i)))); for (let i = n; i >= 0; i--) g.lineTo(X(i), py(at0(at(i)) - d)); g.closePath(); g.clip(); tiles(); evening(); g.restore(); }
function cracks() {
  const L = lv(); if (!L.thin || !car || mode === "garage" || !(car.crack > 0)) return; const n = Math.min(1, car.crack / GIVE), X = car.x, y = ground(L, X) - dip(X);
  g.strokeStyle = frail(L)[2]; g.lineCap = g.lineJoin = "round"; const zig = (x0, y0, dx, dy, k, w) => { g.lineWidth = w * S; g.beginPath(); g.moveTo(px(x0), py(y0)); const m = 7; for (let i = 1; i <= m; i++) { const t = i / m, o = (i % 2 ? 1 : -1) * (0.05 + 0.05 * Math.abs(Math.sin(i * 3.1 + k))); g.lineTo(px(x0 + dx * t + o * 0.6), py(y0 + dy * t + o)); } g.stroke(); };
  for (const q of [-1, 1]) { zig(X, y + 0.05, q * 3.6 * n, 0.12, q, 0.06); [[0.5, 0.42], [1.2, -0.36], [1.9, 0.44], [2.7, -0.3]].forEach(([u, v], i) => { const k = Math.max(0, Math.min(1, n * 4 - i)); if (k) zig(X + q * u * Math.min(1, n * 1.2), y + 0.07, q * 0.8 * k, v * k, i + q, 0.035); }); }
}
const BLOWN = { wind: ["#a9b83f", "#ff8a1c", 0.16, 0.07], ice: ["#ffffff", "#ffffff", 0.09, 0.09], gap: ["#d99a5c", "#c4512f", 0.1, 0.06], beach: ["#7dbb4a", "#f3d794", 0.14, 0.06], volcano: ["#8a7f93", "#ff9a2e", 0.08, 0.06] }; // what the wind carries
/* what lies in front of the truck */
function front() {
  const L = lv(), now = mode === "drive" || mode === "end" ? car.t : 1, live = mode === "drive" || mode === "end";
  for (const [a, b] of L.mud || []) { cover(a, b, (x) => -0.04 * muddy(L, x) + 0.05 * muddy(L, x) * Math.sin(x * 4), 2.5); }
  if (live) for (const w of splat) disc(g, px(w.x), py(w.y), w.r * S, w.c);
  for (const [a, b] of L.thin || []) if (live && car.over === "ice") {
    const y = ground(L, car.x); cover(a - 1, b + 1, () => 0.02, 0.62); inked(g, Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 1 : 0.76 + 0.1 * Math.sin(i * 5); return [px(car.x + 2.9 * r * Math.cos(a)), py(y + 0.2 + 0.42 * r * Math.sin(a))]; }), frail(L)[0], 0.05 * S);
    for (let i = 0; i < 9; i++) { const u = (i - 4) * 0.62, v = 3.4 + (i % 3) * 1.2, t = fell, q = 0.2 + (i % 4) * 0.07; g.save(); g.translate(px(car.x + u * (1 + t * 0.7)), py(y + 0.3 + v * t - 13 * t * t)); g.rotate(i + t * (i % 2 ? 5 : -5)); inked(g, [[-q, -q * 0.6], [q * 0.4, -q], [q, q * 0.1], [q * 0.1, q * 0.8]].map((p) => p.map((z) => z * S)), frail(L)[1][i % 2], 0.045 * S); g.restore(); }
  }
  for (const [a, b, y] of L.water || []) { // the near side of the water, thin enough to see the truck through
    const x0 = Math.max(a - 0.2, cam.x - W / 2 / S - 1), x1 = Math.min(b + 0.2, cam.x + W / 2 / S + 1); if (x0 >= x1) continue; const top = (x) => y + 0.05 * Math.sin(x * 1.7 + now * 2.2) + 0.03 * Math.sin(x * 3.9 - now * 2.7), wet = (x) => ground(L, x) < y + 0.05;
    const band = (hi, lo, col) => { g.fillStyle = col; g.beginPath(); for (let x = x0; x <= x1; x += 0.2) if (wet(x)) g.lineTo(px(x), py(hi(x))); for (let x = x1; x >= x0; x -= 0.2) if (wet(x)) g.lineTo(px(x), py(Math.min(hi(x), lo(x)))); g.fill(); };
    band((x) => top(x) - 0.2, (x) => ground(L, x) - 0.24, "#1f86a5b0"); band(top, (x) => top(x) - 0.22, "#4cc0cfd8");
    g.lineCap = g.lineJoin = "round"; for (const [w, col, o] of [[0.035, INK, 0], [0.05, "#f2feff", 0.045]]) { g.strokeStyle = col; g.lineWidth = w * S; g.beginPath(); let on = false; for (let x = x0; x <= x1; x += 0.2) { if (!wet(x)) { on = false; continue; } on ? g.lineTo(px(x), py(top(x) - 0.2 - o)) : g.moveTo(px(x), py(top(x) - 0.2 - o)); on = true; } g.stroke(); }
    g.fillStyle = "#c9f4f2"; for (let i = Math.floor(x0 / 1.9); i * 1.9 < x1; i++) { const x = i * 1.9 + 0.5 * Math.sin(now * 0.8 + i), d = 0.55 + Math.abs(Math.sin(i * 5.1)) * 1.6; if (x > x0 && ground(L, x) < y - d - 0.3) { g.beginPath(); g.ellipse(px(x), py(y - d), 0.42 * S, 0.035 * S, 0, 0, 7); g.fill(); } }
    if (live && car.wet > 0.1) for (const u of [-2, 2.05]) for (let i = 0; i < 4; i++) { const v = Math.min(1, Math.abs(car.vx) / 4), x = car.x + u + (i - 1.5) * 0.24 - 0.3 * v * (i % 2), r = (0.3 + v * 0.16 + (i % 2) * 0.1) * S; g.save(); g.translate(px(x), py(top(x) - 0.12 + (0.05 + v * 0.16) * Math.abs(Math.sin(now * 7 + i * 1.7)))); g.scale(r * 1.25, r); put(g, "puff" + (i % 3), 0, 0); g.restore(); }
  }
  gates("near");
  for (const [a, b, f] of L.wind || []) { // streaks and leaves, or snow, sand and ash
    const len = b - a, n = Math.round(len * 0.8); g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const q = Math.abs(Math.sin(i * 47.1 + a)), v = 13 + q * 8, u = (((i / n) * len - now * v * Math.sign(f)) % len + len) % len, x = a + u, y = bed(L, x) + 0.5 + ((i * 1.37) % 5.2), force = Math.max(0.35 * Math.min(1, x - a, b - x), Math.abs(windAt(L, x, now)) / 32), l = 1 + q * 1.8;
      if (x < cam.x - W / 2 / S - 3 || x > cam.x + W / 2 / S + 3 || force < 0.05) continue; const w = (0.05 + q * 0.05) * Math.min(1, force * 1.2) * S;
      g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(px(x), py(y)); g.quadraticCurveTo(px(x + l / 2), py(y + 0.2) - w, px(x + l), py(y)); g.quadraticCurveTo(px(x + l / 2), py(y + 0.2) + w, px(x), py(y)); g.fill();
      if (i % 4 === 0) { g.save(); g.translate(px(x), py(y - 0.3)); g.rotate(now * 7 + i); const [c0, c1, rx, ry] = BLOWN[L.world] || BLOWN.wind; g.fillStyle = i % 8 ? c0 : c1; g.strokeStyle = L.world === "ice" ? "#8ea8d6" : INK; g.lineWidth = 0.03 * S; g.beginPath(); g.ellipse(0, 0, rx * S, ry * S, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
    }
  }
  moves.near(g, L.world, W, H, cam.x * S, cam.y * S, clock(), (x) => py(ground(L, cam.x + (x - W / 2) / S)));
}
/* the rocket: a flame that grows and dies with the burn, and smoke left behind in the world; dust off the wheels works the same way */
let fire = 0, puffs = [], splat = [], drip = 0, dusty = 0, skid = 0, smoky = 0, blow = 0, sway = 0, cam0 = 0; const dusts = {};
function burn(dt) {
  const c = car, was = fire; fire += ((c.blast ? 1 : 0) - fire) * (1 - Math.exp(-dt * (c.blast ? 22 : 9))); blow += dt; sway += (Math.max(-0.75, -c.vx * 0.045) + 0.06 * Math.sin(blow * 11) * Math.min(1, Math.abs(c.vx) / 6) - sway) * (1 - Math.exp(-dt * 7));
  for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.2 * dt; p.vy += (0.5 - p.vy) * 1.6 * dt; } puffs = puffs.filter((p) => p.t < p.life);
  wreck(dt); const cs = Math.cos(c.a), sn = Math.sin(c.a), at = (lx, ly) => [c.x + lx * cs - ly * sn, c.y + lx * sn + ly * cs];
  if (c.slip > 0.35 && !c.wet && !c.over) { // the wheels spin: they throw the ground out behind the truck
    skid += dt * 26 * c.slip; while (skid > 1) { skid--; const w = c.ws[Math.floor(Math.random() * c.ws.length)]; if (!w.slip || !w.hit) continue; const [x, y] = at(w.lx - 0.25, w.ly - w.len - w.r + 0.1); if (muddy(c.L, x) || icy(c.L, x) || Math.random() < 0.35) splat.push({ x, y, vx: -3 - Math.random() * 4, vy: 1.5 + Math.random() * 3, r: 0.04 + Math.random() * 0.07, t: 0, c: icy(c.L, x) ? "#ffffff" : muddy(c.L, x) ? softOf(c.L.world)[Math.random() < 0.5 ? 0 : 1] : SOIL[c.L.world][Math.random() < 0.5 ? 0 : 1] }); else puffs.push({ x, y, vx: -2.5 - Math.random() * 2, vy: 0.7, r: 0.22 + Math.random() * 0.2, t: 0, life: 0.5 + Math.random() * 0.4, n: Math.floor(Math.random() * 3), d: 1 }); }
  }
  if (c.strain > 0.3 && !c.over) { // the engine is at its limit: dark smoke out of the exhaust
    smoky += dt * 15 * c.strain; while (smoky > 1) { smoky--; const [x, y] = at(-0.85 - c.s.x, 1.15 - c.s.y); puffs.push({ x, y, vx: -0.6 - Math.random() * 0.6, vy: 1.7, r: 0.24 + Math.random() * 0.18, t: 0, life: 0.7 + Math.random() * 0.4, n: Math.floor(Math.random() * 3), d: 2 }); }
  }
  for (const p of splat) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 9 * dt; } splat = splat.filter((p) => p.t < 0.6);
  dusty += dt * Math.min(16, Math.abs(c.vx) * 1.5);
  if (dusty > 1 && !c.wet && !c.over) { dusty %= 1; const w = c.ws[Math.random() < 0.6 ? 0 : c.ws.length - 1]; if (w.hit && gasOn) { const [x, y] = at(w.lx - 0.2, w.ly - w.len - w.r + 0.12); if (muddy(c.L, x)) splat.push({ x, y, vx: c.vx * 0.3 - 2 * Math.random(), vy: 2 + Math.random() * 2.5, r: 0.05 + Math.random() * 0.08, t: 0, c: softOf(c.L.world)[Math.random() < 0.5 ? 0 : 1] }); else puffs.push({ x, y, vx: c.vx * 0.25, vy: 0.5, r: 0.2 + Math.random() * 0.14, t: 0, life: 0.45 + Math.random() * 0.3, n: Math.floor(Math.random() * 3), d: 1 }); } }
  if (!c.blast) { drip = 0; return; }
  drip += dt * 26; const lit = was < 0.1 ? 4 : 0, n = Math.floor(drip) + lit; drip %= 1;
  c.b.deck.forEach((k, i) => {
    if (k !== "rocket") return; const lx = slotX(i) - 1.5 - c.s.x, ly = rocketAt(i) - c.s.y;
    for (let q = 0; q < n; q++) { const back = 2 + Math.random() * 3, side = (Math.random() - 0.5) * (lit ? 4 : 1.4), ago = Math.random() * dt, [x, y] = at(lx, ly); puffs.push({ x: x - c.vx * ago, y: y - c.vy * ago, vx: c.vx * 0.35 - back * cs - side * sn, vy: c.vy * 0.35 - back * sn + side * cs, r: 0.26 + Math.random() * 0.2, t: 0, life: 0.6 + Math.random() * 0.5, n: Math.floor(Math.random() * 3) }); }
  });
}
function dustOf(n, soot) { const id = lv().world, key = (soot ? "soot" : id) + n; if (dusts[key]) return dusts[key]; const i = art["truck/puff" + n]; if (!i) return null; const [m, c] = canvas(i.width, i.height); c.drawImage(i, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = soot ? 0.75 : 0.5; c.fillStyle = soot ? "#3d3644" : mix(SOIL[id][0], SOIL[id][1], 0.25); c.fillRect(0, 0, m.width, m.height); return (dusts[key] = m); }
function drawSmoke() { // each puff swells, then shrinks away
  for (const p of puffs) { const k = p.t / p.life, r = p.r * (k < 0.35 ? 0.6 + k * 1.9 : (1.27 * (1 - k)) / 0.65); if (r > 0.02) { g.save(); g.translate(px(p.x), py(p.y)); g.scale(S * r * 2, S * r * 2); put(g, "puff" + p.n, 0, 0, 1, 1, p.d ? dustOf(p.n, p.d === 2) || undefined : undefined); g.restore(); } }
}
function shadow(x, h) { // on the ground behind the wheels, smaller the higher the truck is; it ends where the ground does
  const L = lv(), k = Math.max(0, 1 - h / 6), r = 2.4 * (0.55 + 0.45 * k), c = x + 0.25; let lo = c - r, hi = c + r; for (const [a, b] of L.pit || []) { if (c > a && c < b) return; if (c <= a) hi = Math.min(hi, a - 0.1); else lo = Math.max(lo, b + 0.1); }
  if (k <= 0 || lo >= hi) return; const at = (i) => { const q = lo + ((hi - lo) * i) / 20, u = (q - c) / r; return [px(q), ground(L, q) + 0.12, Math.sqrt(Math.max(0, 1 - u * u))]; };
  g.fillStyle = `rgba(42,22,52,${(0.34 * k).toFixed(3)})`; g.beginPath(); for (let i = 0; i <= 20; i++) { const [X, y, e] = at(i); g.lineTo(X, py(y + 0.3 * e)); } for (let i = 20; i >= 0; i--) { const [X, y, e] = at(i); g.lineTo(X, py(y - 0.16 * e)); } g.fill();
}
let air = 0;
function draw() {
  if (!W || !skies.length) return;
  back(); hill();
  if (mode === "garage") return drawGarage(px, py);
  const c = car, down = c.over === "ice" ? 13 * fell * fell : 0; if (!c.wet) shadow(c.x, Math.max(0, c.y - ground(c.L, c.x) - 1.1)); drawSmoke();
  const lost = c.over && c.over !== "win" && c.over !== "quit" && c.over !== "stuck", mood = lost ? "ouch" : c.blast || air > 0.12 ? "wow" : "grin";
  const shake = calm.matches || c.over ? 0 : 0.022 * c.strain * Math.sin(c.t * 95); // it trembles when the engine can't pull any harder
  g.save(); g.translate(px(c.x), py(c.y - down - dip(c.x) + shake)); g.rotate(-c.a - (c.over === "ice" ? 0.25 * fell : 0)); if (flat) { g.translate(0, 0.9 * S * 0.55 * flat); g.scale(1 + 0.1 * flat, 1 - 0.55 * flat); } g.scale(S, S); g.translate(-c.s.x, c.s.y); drawCar(g, c.b, c.ws, { fire, popped: c.popped, mood, sway, flag: !c.L.roof }); g.restore();
  drawBits(); front(); if (burst && c.t - burst.at < 0.8) bang(c);
}
function bang(c) { // where the balloon was
  const k = Math.min(1, (c.t - burst.at) / 0.12), q = slotX(burst.i) - c.s.x, x = px(c.x + q), y = py(c.y - c.s.y + 1.7), r = 0.95 * S * (0.5 + 0.5 * k); g.save(); g.translate(x, y); g.rotate(-0.12);
  inked(g, Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, z = r * (i % 2 ? 0.66 : 1 + 0.12 * Math.sin(i * 3)); return [z * Math.cos(a) * 1.2, z * Math.sin(a)]; }), "#ffd23f", 0.05 * S);
  g.font = `400 ${(0.72 * S * (0.5 + 0.5 * k)).toFixed(1)}px Bangers,"Arial Black",sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 0.12 * S; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText("Pop!", 0, 0.04 * S); g.fillStyle = "#e23a1f"; g.fillText("Pop!", 0, 0.04 * S); g.restore();
}

/* ---- garage ---- */
const isWheel = (k) => PARTS[k].at === "wheel";
const used = (k) => build().deck.filter((x) => x === k).length + build().wheels.filter((w) => w && (w.k === k || (k === "spring" && w.s))).length;
const free = (k) => (k === lv().no ? false : k === "driver" ? !used(k) : money() >= PARTS[k].price);
let deckY = 0, wide = false;
function garageCam() { // the car stands beside the terrain card on wide screens and under it on tall ones
  wide = W > H * 1.5; const m = $("map").getBoundingClientRect(), v = view.getBoundingClientRect(), mw = m.right - v.left, mh = m.bottom - v.top + ($("load").hidden ? 0 : 44), low = H < 330;
  const aw = wide ? W - mw : W, topY = wide ? (!low ? 58 : $("where").getBoundingClientRect().right > m.right + 20 ? 30 : 6) : mh, ah = H - topY - (wide ? 44 : 50);
  S = Math.max(12, Math.min(aw / (W < 560 ? 4.4 : 5.1), ah / (H < 460 || W < 560 ? 3.3 : 3.6), 124)); deckY = 1.35;
  cam.x = START - (wide ? mw / 2 : 0) / S; const g0 = ground(lv(), START); cam.y = g0 + H / 2 / S - (wide ? 34 : 46) / S; deckY += g0;
}
const slotAt = (zone, i) => zone === "wheel" ? { x: START + slotX(i), y: deckY - 0.62 } : { x: START + slotX(i % 5), y: deckY + 0.34 + LIFT + ROW * Math.floor(i / 5) };
const tankAt = (b, i) => [0, 3].some((q) => b.deck[q] === "float" && Math.abs(slotX(i) - TANK.x[q]) < 0.75); // a tank hangs where this wheel would go
/* the engine lids stand open here, so you can see which engines are in */
const OPEN = 1.08; let hood = 0, swing = 0;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
function swingLids() {
  if (calm.matches) { hood = OPEN; return; }
  if (swing || hood === OPEN) return; let was = performance.now();
  const go = (t) => { const dt = Math.min(0.05, Math.max(0, t - was) / 1000); was = t; swing = 0; if (mode !== "garage") { hood = 0; return; } hood += (OPEN - hood) * (1 - Math.exp(-dt * 11)); if (OPEN - hood < 0.01) hood = OPEN; else swing = requestAnimationFrame(go); draw(); };
  swing = requestAnimationFrame(go);
}
function drawGarage(sx, sy) {
  const b = build(), base = ground(lv(), START), X = sx(START), Y = sy(deckY), line = 0.045 * S;
  shadow(START, 0.2);
  // two trestles carry the frame, so it stays level while you build
  for (const x of [-0.8, 0.8]) {
    const at = (u, y) => [X + (x + u) * S, sy(base) - y * S], top = (sy(base) - Y) / S;
    inked(g, [at(-0.42, 0), at(-0.3, 0), at(-0.04, top - 0.1), at(-0.16, top - 0.1)], "#5d7488", line); inked(g, [at(0.42, 0), at(0.3, 0), at(0.04, top - 0.1), at(0.16, top - 0.1)], "#8fa6b8", line);
    inked(g, [at(-0.3, 0.34), at(0.3, 0.34), at(0.27, 0.46), at(-0.27, 0.46)], "#8fa6b8", line); inked(g, [at(-0.3, top - 0.16), at(0.3, top - 0.16), at(0.3, top + 0.04), at(-0.3, top + 0.04)], "#bccdd8", line);
  }
  g.save(); g.translate(X, Y); g.scale(S, S);
  drawCar(g, b, b.wheels.map((w, i) => w && { i, k: w.k, len: w.s ? 0.45 : 0.16, r: PARTS[w.k].r, spin: 0 }).filter(Boolean), { open: hood }); g.restore();
  // free slots
  const show = (zone, i) => {
    const p = slotAt(zone, i), ok = picked && !refuse(b, picked, zone, i), wheelZone = zone === "wheel", r = 0.3 * S;
    const full = wheelZone ? b.wheels[i] : b.deck[i];
    if (picked ? !ok : full || i > 4 || (!wheelZone && i === 2)) return;
    const shape = () => { g.beginPath(); if (wheelZone) g.arc(sx(p.x), sy(p.y), r, 0, 7); else g.roundRect(sx(p.x) - r, sy(p.y) - r, r * 2, r * 2, 8); };
    g.fillStyle = ok ? (full || (wheelZone && tankAt(b, i)) ? "#ffd23f40" : "#ffd23fb8") : wheelZone && tankAt(b, i) ? "#fff7e500" : "#fff7e540"; shape(); g.fill(); g.lineWidth = ok ? 5 : 1.5; g.strokeStyle = ok ? INK : "#22140f90"; g.setLineDash(ok ? [] : [6, 5]); g.stroke(); g.setLineDash([]); if (ok) { g.lineWidth = 2; g.strokeStyle = "#fff7e5"; g.stroke(); }
  };
  for (let i = 0; i < 5; i++) show("wheel", i);
  for (let i = 0; i < 5; i++) show("deck", i);
  // the name of the slot or part under the mouse, or how to take off the part that was tapped once
  const at = chosen && fitted(chosen) ? chosen : over, k = at && fitted(at);
  if (at && !ghost && (k || !picked)) {
    const p = slotAt(at.zone, at.i), t = at === chosen ? (matchMedia("(pointer:coarse)").matches ? "Tap again to remove" : "Click again to remove") : k ? PARTS[k].name : at.zone === "wheel" ? "Wheel" : JOBS[at.i];
    g.font = "700 13px 'Comic Neue',Rubik,sans-serif"; const w = g.measureText(t).width + 14, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, sx(p.x))), y = sy(p.y) - (at.zone === "deck" ? 0.42 : 0.36) * S - 10;
    box(g, x - w / 2, y - 11, w, 22, 7, INK); g.fillStyle = "#fff7e5"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x, y + 1);
  }
  // where the weight sits
  const s = stats(b), mx = X + s.x * S, my = Y - s.y * S, bad = problem(b).startsWith("It will");
  disc(g, mx, my, 13, INK); disc(g, mx, my, 11, "#fff7e5"); disc(g, mx, my, 8, bad ? "#d9341c" : "#1b8a5a"); g.fillStyle = "#fff7e5"; g.fillRect(mx - 1, my - 8, 2, 16); g.fillRect(mx - 8, my - 1, 16, 2);
  if (ghost) { g.save(); g.translate(ghost.x, ghost.y); icon(g, picked, S); g.restore(); }
}
const face = (k) => (isWheel(k) ? "w_" + k : k === "spring" ? "springicon" : k);
/* a part on its own, in the middle of where the pen is; z = pixels a metre */
function icon(c, k, z) { const n = face(k), [w, h, , , s] = ART.truck[n], i = art["truck/" + n], q = z / s; if (!i) return; c.drawImage(i, (-w * q) / 2, (-h * q) / 2, w * q, h * q); if (isWheel(k)) { const r = PARTS[k].r * z; c.drawImage(shadeOf(k), -r, -r, r * 2, r * 2); } }

TRAY.forEach((k) => {
  const e = document.createElement("button"); e.className = "part"; e.id = "part-" + k; e.innerHTML = `<canvas width="152" height="104"></canvas><span>${PARTS[k].name}</span><small></small>${NOPE}`; $("tray").append(e);
  e.addEventListener("pointerdown", (ev) => { if (free(k)) down = { k, x: ev.clientX, y: ev.clientY, from: "tray", id: ev.pointerId }; });
  e.addEventListener("click", () => {
    if (dropped) { dropped = false; return; }
    chosen = null; const s = free(k) && picked !== k && spotFor(k);
    if (s && place(k, s)) { pop(k, true); if (k === "heavy") learn(); } // one tap: it goes into the first free slot
    else if (free(k)) { picked = picked === k ? null : k; note = picked ? "Tap a slot to swap" : ""; say("pick"); }
    else { say("no"); picked = null; note = k === lv().no ? `No ${MANY[k]} on this level` : k === "driver" ? "Your driver is already in the truck" : `${PARTS[k].name} costs ${PARTS[k].price}. Take something off first`; }
    refresh();
  });
});
function trayPics() { for (const k of TRAY) { const [w, h, , , s] = ART.truck[face(k)], c = $("part-" + k).firstChild.getContext("2d"); c.setTransform(1, 0, 0, 1, 76, 52); c.clearRect(-76, -52, 152, 104); icon(c, k, Math.min(148 / (w / s), 100 / (h / s), 96)); } }
const spotFor = (k) => { const b = build(), at = PARTS[k].at; if (at === "spring") { const i = b.wheels.findIndex((w) => w && !w.s); return i < 0 ? null : { zone: "wheel", i }; } if (at === "wheel") { const i = [0, 4, 2, 1, 3].find((q) => !b.wheels[q] && !refuse(b, k, "wheel", q)); return i === undefined ? null : { zone: "wheel", i }; } const i = (PARTS[k].job === "Engine" ? [4, 1] : [0, 3]).find((q) => !b.deck[q] && !refuse(b, k, "deck", q)); return i === undefined ? null : { zone: "deck", i }; };
/* the very first truck: an arrow at the big engine, then at Play. Never again after that */
let lesson = 0, taught = 0; // lesson 1 = tap the engine, 2 = see it fit, 3 = press Play
function learn() { if (lesson !== 1) return; lesson = 2; clearTimeout(taught); taught = setTimeout(() => { if (lesson === 2) { lesson = 3; note = ""; refresh(); } }, 1500); }
function teach() {
  const e = $("point"), b = build(); if (save.taught || POS[save.at] || beaten() || mode !== "garage") { lesson = 0; e.hidden = true; return ""; }
  if (!b.deck.includes("heavy")) lesson = free("heavy") ? 1 : 0; else if (lesson < 2) lesson = 3; const to = lesson === 1 ? $("part-heavy") : lesson === 3 ? $("go") : null; e.hidden = !to;
  if (to) { const r = to.getBoundingClientRect(), o = $("stage").parentNode.getBoundingClientRect(); e.style.left = r.left - o.left + r.width / 2 + "px"; e.style.top = r.top - o.top + "px"; }
  return lesson === 1 ? "Tap the big engine" : lesson === 2 ? "It fits by itself" : lesson === 3 ? "Now press Play" : "";
}
let over = null; // the slot under the mouse; a finger has none
let chosen = null; // the fitted part that was tapped once: the next tap takes it off
let down = null, dropped = false, shaking = false; // shaking = the dice are filling the truck
function hitSlot(cx, cy) {
  const r = view.getBoundingClientRect(), x = cam.x + (cx - r.left - W / 2) / S, y = cam.y - (cy - r.top - H / 2) / S; let best = null, bd = 0.62;
  for (const [zone, n] of [["wheel", 5], ["deck", 5]]) for (let i = 0; i < n; i++) { if (zone === "deck" && i % 5 === 2) continue; const p = slotAt(zone, i), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = { zone, i }; } }
  if (!picked && !(best && best.zone === "wheel" && build().wheels[best.i] && bd < 0.45)) for (const i of [0, 3]) if (build().deck[i] === "float" && Math.abs(x - START - TANK.x[i]) < TANK.w && Math.abs(y - deckY + TANK.y + TANK.h / 2) < TANK.h * 0.6) return { zone: "deck", i }; // the tank itself
  return best;
}
function lift(s) { // takes a part out of the car; what stood on it comes off too
  const b = build(); let k = null;
  if (s.zone === "wheel") { if (b.wheels[s.i]) { k = b.wheels[s.i].k; b.wheels[s.i] = null; } }
  else if (b.deck[s.i]) { k = b.deck[s.i]; b.deck[s.i] = null; if (s.i < 5) b.deck[s.i + 5] = null; }
  return k;
}
function place(k, s) {
  const b = build(), why = k === lv().no ? `No ${MANY[k]} on this level` : refuse(b, k, s.zone, s.i);
  if (why) { note = why; return false; }
  const was = JSON.stringify(b);
  if (k === "spring") b.wheels[s.i].s = true;
  else if (s.zone === "wheel") { const old = b.wheels[s.i]; b.wheels[s.i] = { k, ...(old && old.s ? { s: true } : {}) }; }
  else { if (k === "driver" && b.deck.includes("driver")) return false; b.deck[s.i] = k; }
  if (money() < 0) { save.builds[save.at] = JSON.parse(was); note = "That goes over the budget"; return false; }
  note = ""; picked = null; if (mode === "garage" && !shaking) say("fit");
  return true;
}
const same = (a, b) => !!a && !!b && a.zone === b.zone && a.i === b.i, fitted = (s) => (s.zone === "wheel" ? (build().wheels[s.i] || {}).k : build().deck[s.i]);
function takeOff(s) { // on a wheel with a spring the spring goes first
  const w = s.zone === "wheel" && build().wheels[s.i]; if (w && w.s) { w.s = false; delete w.s; return "spring"; } return lift(s);
}
view.addEventListener("pointerdown", (ev) => {
  if (mode !== "garage") return;
  const s = hitSlot(ev.clientX, ev.clientY);
  if (!s) { picked = chosen = null; note = ""; return refresh(); }
  if (picked) { const k = picked; if (place(k, s)) pop(k, true); else say("no"); return refresh(); }
  const k = fitted(s); note = "";
  if (!k || k === "driver") { chosen = null; if (!k) note = s.zone === "wheel" ? "Pick a wheel" : JOBS[s.i] === "Engine" ? "Pick an engine" : "Pick an extra part"; return refresh(); }
  if (same(chosen, s)) { pop(takeOff(s), false); say("off"); if (!fitted(s)) chosen = null; }
  else { chosen = s; say("pick"); down = { k, slot: s, x: ev.clientX, y: ev.clientY, from: "car", before: JSON.stringify(build()), id: ev.pointerId }; }
  refresh();
});
view.addEventListener("pointermove", (ev) => { if (mode !== "garage" || ev.pointerType !== "mouse") return; const s = hitSlot(ev.clientX, ev.clientY), was = over; over = s && (s.zone === "wheel" || s.i < 5) ? s : null; if (over ? !same(over, was) : was) draw(); });
view.addEventListener("pointerleave", () => { if (over) { over = null; if (mode === "garage") draw(); } });
addEventListener("pointermove", (ev) => {
  if (!down || ev.pointerId !== down.id) return;
  if (!ghost && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) < 10) return;
  if (down.from === "tray" && !ghost && $("tray").scrollWidth > $("tray").clientWidth + 2 && Math.abs(ev.clientX - down.x) > Math.abs(ev.clientY - down.y) * 1.5 && ev.pointerType !== "mouse") { down = null; return; }
  const r = view.getBoundingClientRect(); if (!ghost && down.from === "car") lift(down.slot); chosen = null; picked = down.k; ghost = { x: ev.clientX - r.left, y: ev.clientY - r.top }; refresh(true);
});
addEventListener("pointerup", (ev) => {
  if (!down || ev.pointerId !== down.id) return;
  if (ghost) {
    const s = hitSlot(ev.clientX, ev.clientY); ghost = null;
    if (down.from === "tray") { dropped = true; setTimeout(() => (dropped = false), 50); }
    if (s) { const k = down.k; if (place(k, s)) { if (down.from === "tray") pop(k, true); } else if (down.from === "car") save.builds[save.at] = JSON.parse(down.before); }
    else if (down.from === "car") { pop(down.k, false); say("off"); }
    picked = null; refresh();
  }
  down = null;
});
addEventListener("pointercancel", () => { if (down && down.from === "car") save.builds[save.at] = JSON.parse(down.before); down = ghost = null; if (mode === "garage") { picked = null; refresh(); } });

/* a small popup: what was just added or taken off */
let popping = 0;
function pop(k, on) {
  if (!k) return; const e = $("toast"); e.className = on ? "" : "off"; e.innerHTML = `<b>${PARTS[k].name} ${on ? "added" : "removed"}</b>${on ? `<i>${PARTS[k].tip}</i>` : ""}`; e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(popping); popping = setTimeout(() => (e.hidden = true), 1700);
}
const tellHint = (t) => { $("hint").firstElementChild.textContent = t; $("hint").hidden = !t; };
const row = (n) => [1, 2, 3].map((i) => star(n >= i)).join("");
const star = (on) => `<svg class="star${on ? " got" : ""}" viewBox="0 0 24 24" width="20" height="20"><path d="M12 2.200l2.900 6.300 6.900.800-5.100 4.700 1.400 6.800L12 17.400l-6.100 3.400 1.400-6.800-5.100-4.700 6.900-.800z"/></svg>`;
function refresh(quick) {
  if (mode !== "garage") return;
  swingLids();
  if (!quick) {
    keep();
    const b = build(), s = stats(b), bad = problem(b), L = lv(), m = money();
    $("where").textContent = `${POS[L.id] + 1}. ${L.name}`; $("go").textContent = "Play"; for (let f = W < 560 ? 23 : H < 460 ? 20 : 24, e = $("where"); f > 13; f--) { e.style.fontSize = f + "px"; if (e.scrollWidth <= e.clientWidth + 1) break; }
    $("note").textContent = `Try: ${L.note}`;
    const off = heft(), e0 = $("load"); e0.hidden = !L.most && !L.least; e0.className = off ? "bad" : ""; e0.innerHTML = `${limit(L)}<b>${tons(weight(s))} t</b>${off ? `<i>${off > 0 ? "Too heavy" : "Too light"}</i>` : ""}`;
    $("money").innerHTML = `<b>${m}</b> left of ${rules().money}`;
    const shelf = known(); for (const k of TRAY) { const e = $("part-" + k); e.hidden = !shelf.includes(k); e.classList.toggle("on", picked === k); e.classList.toggle("buy", !free(k) && picked !== k); e.classList.toggle("shut", k === L.no); e.children[2].textContent = k === L.no ? "Not here" : k === "driver" ? (used(k) ? "In the truck" : "Free") : PARTS[k].price; }
    $("facts").innerHTML = [["Weight", (s.m - s.lift / 11) / 14], ["Pull", s.pull / s.m / 9]].map(([t, v]) => `<div>${t}<b><i style="width:${Math.max(3, Math.min(100, v * 100)).toFixed(0)}%"></i></b></div>`).join("");
    $("go").disabled = !!bad;
    const say1 = teach(); tellHint(say1 || note || (picked ? PARTS[picked].tip : bad));
    map();
  }
  garageCam(); draw();
}
/* ---- the map screen: a picture of each place, taken with the game's own drawing (see tools/photos.js) ---- */
function photo(x, y, cx, cy, tilt, z, late, extra, k = "big") {
  const L = lv(), deck = [extra || null, null, "driver", null, "heavy"], b = { deck, wheels: [{ k }, null, null, null, { k }] }, r = PARTS[k].r;
  mode = "drive"; S = z; cam = { x, y }; cam0 = ground(L, x) + 1; const sl = tilt === null ? Math.atan((ground(L, cx + 1.6) - ground(L, cx - 1.6)) / 3.2) : tilt; car = makeCar(b, L); car.x = late ? START + (L.finish - START) * late : START; paintBack(); back(); hill();
  const Y = cy === null ? (ground(L, cx - 1.6) + ground(L, cx + 1.6)) / 2 + (0.31 + r) / Math.cos(sl) - (muddy(L, cx) ? 0.2 : 0) : cy; if (!(waterAt(L, cx) > ground(L, cx))) shadow(cx, Math.max(0, Y - ground(L, cx) - 0.95));
  g.save(); g.translate(px(cx), py(Y)); g.rotate(-sl); g.scale(S, S); drawCar(g, b, [0, 4].map((i) => ({ i, k, r, len: 0.16, spin: i })), { fire: extra === "rocket" ? 1 : 0, mood: cy === null ? "grin" : "wow", sway: -0.35, look: PLAIN, flag: !(roofAt(L, cx) < 1e8) }); g.restore(); car.x = cx; car.vx = 5; front(); mode = "photo";
}
/* ten places, five levels in each */
const PLACES = { river: "Green valley", rocks: "Dry hills", ice: "Snow", tunnel: "Mine", mud: "Swamp", beach: "Beach", wind: "Windy hills", gap: "Desert", wall: "Mountains", volcano: "Volcano" }; // in the order they are played
const total = () => LEVELS.reduce((a, L) => a + (save.stars[L.id] || 0), 0), SCREENS = ["garage", "gtop", "map", "note", "toast", "hint", "end", "dtop", "pads", "stuck", "point", "pickmap", "all", "look", "home"];
let from = () => maps(); // the screen that All levels and My truck go back to: home, one level, or the garage
const isNew = () => kinds.some((k) => LOOKS[k].some((q) => q.at > save.seen && q.at <= beaten()));
function maps() {
  mode = "map"; picked = null; $("point").hidden = true; keep(); for (const k of SCREENS) $(k).hidden = k !== "pickmap";
  const L = lv(), at = POS[L.id], five = LEVELS.filter((q) => q.world === L.world); $("mname").textContent = L.name; $("mstars").innerHTML = row(save.stars[L.id] || 0); ban($("mban"), L); $("mload").innerHTML = limit(L); $("mload").hidden = !L.most && !L.least; $("mload").setAttribute("aria-label", L.most ? `At most ${tons(L.most)} tonnes` : `At least ${tons(L.least)} tonnes`); $("pic").src = `art/${L.id}/photo.webp`; $("pic").alt = L.name;
  const no = shut(L); $("pickmap").classList.toggle("shut", no); $("choose").disabled = no; $("choose").innerHTML = no ? lock + at : "Build"; if (no) $("choose").setAttribute("aria-label", `Beat level ${at} first`); else $("choose").removeAttribute("aria-label"); $("mnum").textContent = `Level ${at + 1} on ${rules().name}`; $("dots").innerHTML = five.map((q) => `<i class="${q === L ? "on" : save.stars[q.id] ? "won" : ""}"></i>`).join("");
  from = maps; $("mine").classList.toggle("new", isNew());
  for (const n of [1, LEVELS.length - 1]) new Image().src = `art/${LEVELS[(at + n) % LEVELS.length].id}/photo.webp`;
}
/* every level on one screen, a row for each place. Play and the level name in the garage lead here */
function all() {
  if (from !== garage) from = home; mode = "all"; picked = null; keep(); for (const k of SCREENS) $(k).hidden = k !== "all"; $("shut").hidden = from !== garage;
  const w = $("rows"), won = LEVELS.filter((L) => save.stars[L.id]).length; $("sum").innerHTML = `${won} of ${LEVELS.length} beaten on ${rules().name} <span>${star(true)} ${total()} of ${LEVELS.length * 3}</span>`;
  w.innerHTML = Object.entries(PLACES).map(([k, name]) => `<section><h2>${name}</h2><div>${LEVELS.map((L, i) => (L.world !== k ? "" : `<button data-id="${L.id}" class="${L.id === save.at ? "on" : ""}${shut(L) ? " shut" : ""}" ${shut(L) ? "disabled" : ""} aria-label="Level ${i + 1}, ${L.name}, ${shut(L) ? "locked" : (save.stars[L.id] || 0) + " stars"}"><i style="--i:${LEVELS.slice(0, i).filter((q) => q.world === k).length};background-image:url(art/strips/${k}.webp)"></i><b>${i + 1}</b><span>${L.name}</span><em>${shut(L) ? lock : row(save.stars[L.id] || 0)}</em></button>`)).join("")}</div></section>`).join("");
  const on = w.querySelector(".on"); if (on) on.scrollIntoView({ block: "center" });
}
$("rows").onclick = (e) => { const b = e.target.closest("button"); if (b) { save.at = b.dataset.id; maps(); } };
$("mback").onclick = all; $("shut").onclick = () => from();
const turn = (n) => { save.at = LEVELS[(POS[save.at] + n + LEVELS.length) % LEVELS.length].id; maps(); };
$("prev").onclick = () => turn(-1); $("next").onclick = () => turn(1); $("choose").onclick = () => garage(); $("where").onclick = () => { from = garage; all(); };
let sw = null; $("pic").addEventListener("pointerdown", (e) => (sw = e.clientX)); addEventListener("pointerup", (e) => { if (sw !== null && mode === "map" && Math.abs(e.clientX - sw) > 40) turn(e.clientX < sw ? 1 : -1); sw = null; });
addEventListener("keydown", (e) => { if (mode === "map" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) turn(e.key === "ArrowLeft" ? -1 : 1); if (e.key === "Escape") { if (mode === "all") from(); else if (mode === "map") all(); } });
/* ---- my truck: pick the truck, its paint and who drives ---- */
const KIND = { car: "Truck", paint: "Paint", driver: "Driver" }, ONE = { car: "truck", paint: "paint", driver: "driver" }; // tab names, and the word used in a sentence
let tab = "car", trying = { ...PLAIN }, showing = { ...PLAIN }, fresh = 0, hop = 0, hopping = 0; // trying = what you picked in the workshop, which may still be locked; showing = the same, once its pictures are there
const more = (q) => { const n = q.at - beaten(); return `${n} more level${n === 1 ? "" : "s"}`; };
const nextUp = () => kinds.flatMap((k) => LOOKS[k].map((q) => ({ ...q, kind: k }))).filter((q) => q.at > beaten()).sort((a, b) => a.at - b.at)[0];
const lock = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#22140f" stroke-width="6"/><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#dfe7ea" stroke-width="2.500"/><rect x="4" y="10.500" width="16" height="11.500" rx="2.500" fill="#ffc21f" stroke="#22140f" stroke-width="2"/><circle cx="12" cy="16" r="1.900" fill="#22140f"/></svg>';
const tin = ([a, b, c]) => `<svg class="tin" viewBox="0 0 60 60" aria-hidden="true"><path d="M10 14v36c0 5 40 5 40 0V14z" fill="#fff7e5" stroke="#22140f" stroke-width="3"/><path d="M10 22v17c0 5 40 5 40 0V22c0 5-40 5-40 0z" fill="${a}" stroke="#22140f" stroke-width="2"/><ellipse cx="30" cy="14" rx="20" ry="6.500" fill="${a}" stroke="#22140f" stroke-width="3"/><circle cx="23" cy="34" r="5" fill="${b}" stroke="#22140f" stroke-width="2"/><circle cx="37" cy="34" r="5" fill="${c}" stroke="#22140f" stroke-width="2"/></svg>`;
const picOf = (kind, q) => kind === "paint" ? tin(q.paint || itemOf("car", trying.car).paint) : `<img src="art/${kind === "car" ? `cars/${q.id}-thumb` : `drivers/${q.id}/face`}.webp" alt="" draggable="false">`;
function workshop(kind) {
  mode = "look"; for (const k of SCREENS) $(k).hidden = k !== "look"; $("lback").hidden = from === home; if (kind) tab = kind; trying = { ...save.look }; showing = { ...save.look }; fresh = save.seen; save.seen = beaten(); keep(); load(["ui/shop"]).then(drawShop); shelf(); tryOn();
}
function shelf() { // the tabs and the cards under them
  const n = beaten(), all = kinds.flatMap((k) => LOOKS[k]); $("lsum").innerHTML = `${n} of ${LEVELS.length} levels beaten <span>${all.filter(unlocked).length} of ${all.length} unlocked</span>`;
  $("tabs").innerHTML = kinds.map((k) => `<button class="btn${k === tab ? " on" : ""}" data-tab="${k}" aria-pressed="${k === tab}">${KIND[k]}${LOOKS[k].some((q) => q.at > fresh && q.at <= n) ? "<i>New</i>" : ""}</button>`).join("");
  $("cards").innerHTML = LOOKS[tab].map((q) => `<button data-id="${q.id}" class="${trying[tab] === q.id ? "on" : ""}${unlocked(q) ? "" : " shut"}" aria-label="${q.name}${unlocked(q) ? "" : `, unlocks at ${q.at} levels`}">${picOf(tab, q)}<span>${q.name}</span><em>${unlocked(q) ? (save.look[tab] === q.id ? "In use" : q.at > fresh && q.at <= n ? "New" : "Unlocked") : lock + q.at}</em></button>`).join("");
  const on = $("cards").querySelector(".on"); if (on) on.scrollIntoView({ block: "nearest", inline: "nearest" });
}
function tryOn() { // shows what is picked; it goes on the truck at once if you own it
  const q = itemOf(tab, trying[tab]), ok = unlocked(q); if (ok) { save.look = { ...save.look, [tab]: q.id }; keep(); }
  $("lname").textContent = q.name; $("lnote").innerHTML = ok ? "In use" : lock + q.at; $("lnote").setAttribute("aria-label", ok ? "In use" : `Beat ${more(q)} to unlock this ${ONE[tab]}`); const l = { ...trying };
  load(TRUCK.concat(lookPics(l))).then(() => { if (mode !== "look" || JSON.stringify(l) !== JSON.stringify(trying)) return; showing = l; if (calm.matches) return drawShop(); hop = 1; if (!hopping) hopping = requestAnimationFrame(bounce); });
}
let hopAt = 0;
function bounce(t) { const dt = hopAt ? Math.min(0.05, (t - hopAt) / 1000) : 0.016; hopAt = t; hop = Math.max(0, hop - dt * 2.4); drawShop(); if (hop > 0 && mode === "look") hopping = requestAnimationFrame(bounce); else hopping = hopAt = 0; }
function drawShop() {
  if (mode !== "look") return; const m = $("lview"), r = $("lstage").getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), c = m.getContext("2d"), room = art["ui/shop"]; if (!r.width || !r.height) return; m.width = r.width * d; m.height = r.height * d; c.scale(d, d);
  const s = Math.max(Math.min(r.width / 5.9, (r.height - 74) / 2.9), r.width / 16), X = r.width / 2, Y = r.height - 74 - 0.1 * s, k = s / 128; c.fillStyle = "#f1d6a6"; c.fillRect(0, 0, r.width, Y); c.fillStyle = "#c8b499"; c.fillRect(0, Y, r.width, r.height); // Y = where the wheels stand
  if (room) c.drawImage(room, X - 1024 * k, Y - 858 * k, 2048 * k, 972 * k); const up = Math.sin(Math.min(1, hop) * Math.PI) * 0.22, drop = 0.93; c.fillStyle = "rgba(42,22,52,.3)"; c.beginPath(); c.ellipse(X + 0.1 * s, Y + 0.02 * s, (2.45 - up) * s, 0.17 * s, 0, 0, 7); c.fill();
  const l = showing, len = 0.16 + 0.12 * Math.max(0, Math.sin(hop * 9)) * hop; c.save(); c.translate(X, Y - (drop + up) * s); c.scale(s, s); drawCar(c, { deck: [null, null, "driver", null, "heavy"], wheels: [{ k: "big", s: true }, null, null, null, { k: "big", s: true }] }, [0, 4].map((i) => ({ i, k: "big", r: 0.62, len, spin: 0 })), { look: l }); c.restore();
}
const step1 = (n) => { const a = LOOKS[tab], i = a.findIndex((q) => q.id === trying[tab]); trying[tab] = a[(i + n + a.length) % a.length].id; tryOn(); shelf(); };
$("tabs").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; tab = b.dataset.tab; trying = { ...save.look }; tryOn(); shelf(); $("cards").scrollTop = 0; };
$("cards").onclick = (e) => { const b = e.target.closest("button"); if (b) { trying[tab] = b.dataset.id; tryOn(); shelf(); } };
$("lprev").onclick = () => step1(-1); $("lnext").onclick = () => step1(1); $("lback").onclick = () => from(); $("mine").onclick = () => workshop();
addEventListener("keydown", (e) => { if (mode !== "look") return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") step1(e.key === "ArrowLeft" ? -1 : 1); if (e.key === "Escape") from(); });
/* ---- the home page: your own truck at the canyon, the three difficulties, and Play. What moves there moves by CSS alone: the driver, the bushes, the clouds, a ball of brush and the wind ---- */
const lying = () => W > H, homePics = (l) => { const k = lying() ? "wide" : "tall"; return ["home/back-" + k, "home/live-" + k, "home/shadow", `home/${l.car}`, `home/${l.car}-paint`, "home/cab", "home/who-" + l.driver, "truck/cloud0", "truck/cloud1", "truck/cloud2"]; };
function home() {
  mode = "home"; picked = null; $("point").hidden = true; keep(); from = home; for (const k of SCREENS) $(k).hidden = k !== "home"; $("hmine").classList.toggle("new", isNew()); modes(); size(); stir(); new Image().src = `art/${save.at}/photo.webp`; // the next screen
}
function modes() {
  $("modes").innerHTML = MODES.map((m) => { const n = LEVELS.filter((L) => save.book[m.id].stars[L.id]).length, on = m.id === save.play; return `<button data-id="${m.id}" role="radio" aria-checked="${on}" class="btn${on ? " on" : ""}"><b>${m.name}</b><em>${n} of ${LEVELS.length} beaten</em></button>`; }).join("");
}
let parked = { key: "" }; // your truck from the front corner, painted
function park(l) {
  const key = [l.car, l.paint].join(), A = art["home/" + l.car], P = art[`home/${l.car}-paint`]; if (parked.key === key) return parked; if (!A || !P) return null;
  const [x, y] = ART.home.at[l.car]; return (parked = { key, pic: tint(A, P, colours(l)), x, y });
}
const seated = { land: "", truck: "" }, cut = (im, x, y, w, h) => { const [m, c] = canvas(w, h); c.drawImage(im, x, y, w, h, 0, 0, w, h); return m; }; // which picture each layer holds now
function lay(into, el, name, x, y, w, h, more = {}) { // one thing on the home page, in pixels of the big picture
  el.className = name; Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" }); for (const k in more) k.startsWith("--") ? el.style.setProperty(k, more[k]) : (el.style[k] = more[k]); into.append(el); return el;
}
const tag = (n) => document.createElement(n);
function brush(r) { // a ball of dry brush
  const [m, c] = canvas(r * 2 + 6, r * 2 + 6); c.translate(r + 3, r + 3); disc(c, 0, 0, r * 0.96, "#b98a55"); c.lineCap = "round";
  for (const [col, w] of [[INK, 5.5], ["#e0b377", 2.4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * (0.45 + 0.07 * ((i * 5) % 8)); c.moveTo(q * Math.cos(a), q * Math.sin(a)); c.ellipse(0, 0, q, q * (0.55 + 0.05 * ((i * 3) % 8)), a, 0, 2.6 + (i % 3) * 0.7); } c.stroke(); } return m;
}
function streak(w, h, curl) { // a stroke of wind, thin at both ends; some curl over at the front
  const [m, c] = canvas(w, h), y = h - 8; c.fillStyle = c.strokeStyle = "#fffaf0"; if (!curl) { c.beginPath(); c.moveTo(0, h / 2); c.quadraticCurveTo(w * 0.6, -h * 0.1, w, h / 2); c.quadraticCurveTo(w * 0.6, h * 0.8, 0, h / 2); c.fill(); return m; }
  const r = h * 0.3, x = w - r - 6; c.lineCap = "round"; c.lineWidth = 6; c.beginPath(); c.moveTo(8, y - 3); c.quadraticCurveTo(w * 0.35, y - 12, w * 0.6, y - 3); c.quadraticCurveTo(x, y + 6, x + r * 0.86, y - r * 0.75); c.arc(x, y - r * 1.2, r, 0.45, -3.5, true); c.stroke(); return m;
}
function flock() { const [m, c] = canvas(150, 60); c.fillStyle = "#4a3136"; for (const [x, y, s] of [[34, 20, 15], [78, 34, 17], [120, 16, 13]]) { c.beginPath(); c.moveTo(x - s * 2, y - s * 0.8); c.quadraticCurveTo(x - s * 0.9, y - s * 1.1, x, y); c.quadraticCurveTo(x + s * 0.9, y - s * 1.1, x + s * 2, y - s * 0.8); c.quadraticCurveTo(x + s * 0.9, y - s * 0.6, x + s * 0.2, y + s * 0.34); c.lineTo(x - s * 0.2, y + s * 0.34); c.quadraticCurveTo(x - s * 0.9, y - s * 0.6, x - s * 2, y - s * 0.8); c.fill(); } return m; }
function outdoors(kind) { // the canyon, with everything the wind gets hold of
  const B = art["home/back-" + kind], A = art["home/live-" + kind], v = ART.home[kind], q = ART.home.live[kind], box = $("hland"), dust = $("hdust"), w = v.w, up = q.sky.at(-1)[0]; if (seated.land === kind || !B || !A || ![0, 1, 2].every((i) => art["truck/cloud" + i])) return;
  seated.land = kind; box.textContent = dust.textContent = ""; box.style.background = `linear-gradient(${q.sky.map(([y, c]) => `${c} ${y}px`).join()})`;
  for (let i = 0; i < 5; i++) { const im = art["truck/cloud" + (i % 3)], s = 0.42 + 0.13 * ((i * 2) % 5), t = 84 + 17 * ((i * 3) % 5), at = (i * 0.21 + 0.06) % 1; lay(box, cut(im, 0, 0, im.width, im.height), "cloud", 0, up * (0.04 + 0.155 * ((i * 3) % 5)), im.width * s, im.height * s, { "--to": w + 60 + "px", "--at": at * w + "px", animationDuration: t + "s", animationDelay: -at * t + "s" }); }
  const f = lay(box, tag("div"), "flock", 0, up * 0.5, 150, 60, { "--to": w + 200 + "px" }); lay(f, flock(), "", 0, 0, 150, 60); lay(box, cut(B, 0, 0, w, v.h), "", 0, 0, w, v.h);
  for (const [n, x, y, a, b, sx] of q.things) lay(box, cut(A, sx, 0, a, b), n, x, y, a, b, { animationDelay: (-x / 300).toFixed(1) + "s" });
  const r = 0.2 * v.k, g = v.y - 0.56 * v.k, weed = lay(box, tag("div"), "weed", 0, g - 2 * r, r * 2 + 6, r * 2 + 6, { "--to": w + 200 + "px" }); lay(weed, tag("i"), "", 0, 2 * r - 7, r * 2, 14); lay(lay(weed, tag("div"), "", 0, 0, r * 2 + 6, r * 2 + 6), brush(r), "", 0, 0, r * 2 + 6, r * 2 + 6);
  const near = v.h - g; for (let i = 0; i < 9; i++) { const curl = i % 4 === 1, a = curl ? 260 : 190 + 40 * ((i * 3) % 5), b = curl ? 74 : 13, front = i % 3 === 0, y = curl ? q.land - (i > 4 ? 130 : 330) : front ? v.y + near * (0.1 + 0.1 * (i / 3)) : q.land + 30 + ((g - q.land) * ((i * 5) % 7)) / 7; lay(front ? dust : box, streak(a, b, curl), "gust", w * (0.02 + ((i * 0.37) % 0.86)), y, a, b, { "--o": curl ? 0.75 : 0.85, animationDuration: 5.6 + ((i * 7) % 5) * 0.8 + "s", animationDelay: -i * 1.7 + "s" }); }
}
function driverIn(l, t) { // the truck, its shadow, and the driver: a strip of pictures behind the window, and the arm out of it
  const S = art["home/who-" + l.driver], C = art["home/cab"], sh = art["home/shadow"], q = ART.home, key = [l.car, l.paint, l.driver].join(), box = $("htruck"); if (seated.truck === key || !t || !S || !C || !sh) return;
  seated.truck = key; box.textContent = ""; const [sx, sy, sw, shh] = q.seat, n = q.live.frames, [bx, by, bw, bh] = q.live.body, [ax, ay, aw, ah] = q.live.arm, body = cut(S, 0, 0, bw * n, bh), c = body.getContext("2d"), at = q.cab.indexOf(l.car) * sw; c.globalCompositeOperation = "destination-out";
  for (let i = 0; i < n; i++) c.drawImage(C, at + bx - sx, by - sy, bw, bh, i * bw, 0, bw, bh);
  lay(box, cut(sh, 0, 0, sh.width, sh.height), "", ...q.shade); lay(box, t.pic, "", t.x, t.y, t.pic.width, t.pic.height);
  for (const [im, x, y, w, h] of [[body, bx, by, bw, bh], [cut(S, 0, bh, aw * n, ah), ax, ay, aw, ah]]) lay(lay(box, tag("div"), "window", x, y, w, h), im, "", 0, 0, w * n, h);
}
function drawHome() {
  if (mode !== "home") return; const m = $("hscene"), r = $("home").getBoundingClientRect(), kind = lying() ? "wide" : "tall", q = ART.home, v = q[kind]; if (!r.width) return; outdoors(kind); driverIn(save.look, park(save.look)); $("hland").hidden = $("htruck").hidden = seated.land !== kind;
  const b = $("hbox").getBoundingClientRect(), top = $("logo").getBoundingClientRect().bottom, foot = $("modes").getBoundingClientRect().top; let s, X, Y;
  for (const zoom of [1, 1.04, 1.08, 1.12]) { // fills the screen, and moves so that the truck stands in the free part; a little closer if it has to move further
    s = zoom * Math.max(r.width / v.w, r.height / v.h); const x = (lying() ? (b.right + r.width) / 2 : r.width / 2) - v.x * s, y = (lying() ? r.height * 0.8 : (top + foot) / 2 + 160 * s) - v.y * s;
    X = Math.min(0, Math.max(r.width - v.w * s, x)); Y = Math.min(0, Math.max(r.height - v.h * s, y)); if (lying() || Y - y < 3) break;
  }
  Object.assign(m.style, { width: v.w + "px", height: v.h + "px", transform: `translate(${X}px,${Y}px) scale(${s})` }); $("htruck").style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k / q.k}) translate(${-q.foot[0]}px,${-q.foot[1]}px)`;
}
let dozing = 0; for (const n of ["pointerdown", "pointermove", "keydown"]) addEventListener(n, stir, { passive: true });
function stir() { if (mode !== "home") return; clearTimeout(dozing); $("hscene").classList.remove("rest"); dozing = setTimeout(() => $("hscene").classList.add("rest"), 60000); } // nobody there for a minute: the wind drops
const setMode = (id) => { save.play = id; keep(); modes(); };
$("modes").onclick = (e) => { const b = e.target.closest("button"); if (b) { setMode(b.dataset.id); $("modes").querySelector(".on").focus({ preventScroll: true }); } };
$("start").onclick = () => { from = home; all(); }; $("hmine").onclick = () => workshop(); for (const b of document.querySelectorAll(".homeb")) b.onclick = () => home();
addEventListener("keydown", (e) => { const n = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (mode === "home" && n) { setMode(MODES[(MODES.indexOf(rules()) + n + MODES.length) % MODES.length].id); $("modes").querySelector(".on").focus({ preventScroll: true }); } });
/* the yellow signs from beside the track, on the small map as well. The most important ones get their place first */
const POSTS = { drop: [[[-0.09, 0.36], [0.09, 0.36], [0.09, -0.02], [0.28, -0.02], [0, -0.38], [-0.28, -0.02], [-0.09, -0.02]]], load: [[[-0.3, -0.28], [0.3, -0.28], [0.2, 0.12], [-0.2, 0.12]], [[-0.1, 0.12], [-0.1, 0.32], [0.1, 0.32], [0.1, 0.12]]], low: [[[-0.36, 0.3], [0.36, 0.3], [0.36, 0.18], [-0.36, 0.18]], [[0, 0.12], [0.22, -0.12], [0.08, -0.12], [0.08, -0.32], [-0.08, -0.32], [-0.08, -0.12], [-0.22, -0.12]]], rock: [[[-0.3, -0.26], [-0.36, 0.02], [-0.16, 0.26], [0.12, 0.28], [0.34, 0.06], [0.28, -0.26]]], steps: [[[-0.38, -0.26], [0.36, -0.26], [0.36, 0.24], [0.12, 0.24], [0.12, 0.06], [-0.12, 0.06], [-0.12, -0.1], [-0.38, -0.1]]], steep: [[[-0.36, -0.26], [0.36, -0.26], [0.36, 0.3]]],
  wind: [0.18, 0, -0.18].map((d, i) => [[-0.36, d + 0.04], [[0.2, 0.36, 0.1][i], d + 0.04], [[0.2, 0.36, 0.1][i], d - 0.05], [-0.36, d - 0.05]]), ice: [0, 1, 2].map((i) => { const u = Math.cos((i * Math.PI) / 3), v = Math.sin((i * Math.PI) / 3); return [[-0.38 * u - 0.05 * v, -0.38 * v + 0.05 * u], [0.38 * u - 0.05 * v, 0.38 * v + 0.05 * u], [0.38 * u + 0.05 * v, 0.38 * v - 0.05 * u], [-0.38 * u + 0.05 * v, -0.38 * v - 0.05 * u]]; }) };
POSTS.water = POSTS.mud = [0.18, -0.02, -0.22].map((d) => [...Array.from({ length: 7 }, (_, i) => [-0.36 + i * 0.12, d + (i % 2 ? 0.06 : -0.03)]), ...Array.from({ length: 7 }, (_, i) => [0.36 - i * 0.12, d - 0.08 + (i % 2 ? 0.06 : -0.03)])]);
POSTS.bumps = [[[-0.4, -0.22], ...Array.from({ length: 17 }, (_, i) => [-0.4 + i * 0.05, -0.08 + 0.18 * Math.abs(Math.sin((i * Math.PI) / 5.33))]), [0.4, -0.22]]];
function signs(c, L, X, Y, r) {
  const mid = ([a, b]) => (a + b) / 2, want = [["drop", (L.pit || []).map(mid)], ["load", (L.thin || []).map(mid)], ["low", (L.roof || []).map((q) => q[0] + 3)], ["steps", (L.steps || []).slice(0, 1).map((q) => q[0])], ["water", (L.water || []).map(mid)], ["mud", (L.mud || []).map(mid)], ["ice", (L.ice || []).map((q) => q[0] + 3)], ["wind", (L.wind || []).map(mid)], ["rock", (L.rocks || []).map(mid)], ["bumps", (L.waves || []).map(mid)]].flatMap(([k, a]) => a.map((x) => [k, x]));
  let up = 0; for (let x = START + 8; x < L.finish - 4; x += 1) if (!up && lid(L, x + 4) - lid(L, x) > 2.6) up = x + 3; if (up) want.push(["steep", up]);
  const k = 9.5, done = []; for (const [n, x] of want) { const u = Math.max(k + 44, Math.min(r.width - k - 24, X(x))), y = Math.max(k + 2, Math.min(r.height - k - 2, Y(lid(L, x)) - k - 13)); if (done.some((q) => Math.abs(q - u) < 2 * k + 3) || done.length > 5) continue; done.push(u); const at = ([a, b]) => [u + a * 13, y - b * 13]; inked(c, [[u, y - k], [u + k, y], [u, y + k], [u - k, y]], "#ffc21f", 2); for (const p of POSTS[n]) poly(c, p.map(at), INK); }
}
/* the whole level, small */
function map() {
  const m = $("mapc"), r = m.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), c = m.getContext("2d"), L = lv(), E = SOIL[L.world]; m.width = r.width * d; m.height = r.height * d; c.scale(d, d);
  const a = 2, b = L.finish + 6, k = r.width / (b - a); let lo = 1e9, hi = -1e9; for (let x = a; x < b; x += 0.5) { const y = lid(L, x); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const top = hi + (L.roof ? 6.5 : 3), v = Math.min(k * 1.5, (r.height - 10) / (top - lo), (r.height - 34) / (hi - lo)), X = (x) => (x - a) * k, Y = (y) => r.height - 10 - (y - lo) * v;
  c.fillStyle = SKY[L.world].day[1]; c.fillRect(0, 0, r.width, r.height);
  c.fillStyle = E[1]; c.beginPath(); c.moveTo(0, r.height); for (let x = a; x <= b; x += 0.2) c.lineTo(X(x), Y(ground(L, x))); c.lineTo(r.width, r.height); c.fill(); c.lineJoin = "round"; for (const [q, w, o] of [[INK, 6, 0], [E[0], 3.200, 0]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); for (let x = a; x <= b; x += 0.2) c.lineTo(X(x), Y(ground(L, x)) + o); c.stroke(); }
  c.strokeStyle = L.world === "ice" || L.world === "wall" ? "#ffffff" : mix(softOf(L.world)[0], INK, 0.25); c.lineWidth = 5; for (const [p, q] of L.mud || []) { c.beginPath(); for (let x = p; x <= q; x += 0.5) c.lineTo(X(x), Y(ground(L, x)) + 1); c.stroke(); }
  for (const [p, q] of L.roof || []) { c.fillStyle = E[1]; c.beginPath(); for (let x = p; x <= q; x += 0.4) c.lineTo(X(x), Y(roofAt(L, x + 0.01))); for (let x = q; x >= p; x -= 0.4) c.lineTo(X(x), Y(roofAt(L, x + 0.01) + 2.6)); c.fill(); }
  for (const [p, q, h] of L.water || []) { c.fillStyle = "#3f9fc0"; c.beginPath(); for (let x = p; x <= q; x += 0.3) c.lineTo(X(x), Math.min(Y(h), Y(ground(L, x)))); for (let x = q; x >= p; x -= 0.3) c.lineTo(X(x), Y(ground(L, x))); c.fill(); }
  for (const [p, q] of L.ice || []) { c.strokeStyle = "#eefaff"; c.lineWidth = 4; c.beginPath(); for (let x = p; x <= q; x += 0.5) c.lineTo(X(x), Y(ground(L, x)) + 1); c.stroke(); }
  for (const [p, q] of L.thin || []) { c.fillStyle = L.world === "volcano" ? "#ff7a1c" : SKY[L.world].day[1]; c.fillRect(X(p), Y(ground(L, p)) + 4, X(q) - X(p), r.height); c.fillStyle = frail(L)[1][1]; c.fillRect(X(p), Y(ground(L, p)) - 1, X(q) - X(p), 5); }
  if (L.world === "volcano" || L.world === "beach") for (const [p, q] of [...(L.pit || []), ...(L.world === "beach" && L.thin || [])]) { c.fillStyle = L.world === "beach" ? "#3f9fc0" : "#ff7a1c"; c.fillRect(X(p) + 3, r.height - 7, X(q) - X(p) - 6, 7); }
  for (const [p, q, f] of L.wind || []) { const d = Math.sign(f); c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.lineCap = "round"; for (let i = 0; i < 6; i++) { const x = p + ((i + 0.5) / 6) * (q - p), y = Y(lid(L, x)) - 12 - (i % 3) * 9; c.beginPath(); c.moveTo(X(x) + 9 * d, y); c.lineTo(X(x) - 9 * d, y); c.lineTo(X(x) - 5 * d, y - 3); c.stroke(); } }
  for (const o of L.ob || []) { const x = X(o.x + (o.t === "ramp" ? 2 : 0.5)), y = Y(bare(L, o.x)); c.fillStyle = o.t === "gate" ? "#e0503a" : o.t === "scale" ? "#1f78dc" : o.t === "ramp" || o.t === "seesaw" ? "#ffd23f" : "#b57b43"; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); if (o.t === "ramp") { c.moveTo(x - 7, y); c.lineTo(x + 6, y - 7); c.lineTo(x + 6, y); } else if (o.t === "seesaw") { c.moveTo(x - 9, y - 1); c.lineTo(x + 9, y - 8); c.lineTo(x + 9, y - 5); c.lineTo(x - 9, y + 2); } else if (o.t === "log") c.arc(x, y - 2, 4, 0, 7); else if (o.t === "gate") c.rect(x - 2.5, y - 17, 5, 11); else if (o.t === "scale") c.rect(x - 2.5, y - 14, 5, 14); else c.rect(x - 4, y - 8, 8, 8); c.closePath(); c.fill(); c.stroke(); }
  signs(c, L, X, Y, r);
  const f = X(L.finish), y = Y(ground(L, L.finish)); c.fillStyle = INK; c.fillRect(f - 1, y - 22, 3, 22); c.fillRect(f + 1, y - 23, 15, 12); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? INK : "#fff7e5"; c.fillRect(f + 2 + (i % 3) * 4.3, y - 22 + Math.floor(i / 3) * 5, 4.4, 5); }
  c.save(); c.translate(X(START), Y(ground(L, START)) - 6); c.scale(7, 7); drawCar(c, { deck: [null, null, "driver"], wheels: [{ k: "big" }, null, null, null, { k: "big" }] }, [0, 4].map((i) => ({ i, k: "big", r: 0.62, len: 0.16, spin: 0 })), { flag: false }); c.restore();
}
$("clue").onclick = () => tell($("note").hidden);
function tell(on) { $("clue").setAttribute("aria-expanded", on); $("note").hidden = !on; } // the hint stays hidden until it is asked for
$("reset").onclick = () => { save.builds[save.at] = starter(lv()); picked = chosen = null; note = ""; refresh(); };
$("random").onclick = () => {
  const shelf = known(), pick = (a) => a[Math.floor(Math.random() * a.length)], was = build(); picked = chosen = null; shaking = true; setTimeout(() => { shaking = false; }); say("fit");
  for (let t = 0; t < 300; t++) {
    save.builds[save.at] = { deck: Array(10).fill(null), wheels: Array(5).fill(null) };
    build().deck[2] = "driver";
    for (let n = 0; n < 12; n++) { const k = pick(["small", "big", "spike", "paddle", "small", "spring", "light", "heavy", "light", "rocket", "balloon", "float", "ballast"].filter((q) => shelf.includes(q))), deck = PARTS[k].at === "deck", i = Math.floor(Math.random() * 5); if (free(k) && !(deck ? build().deck[i] : k !== "spring" && build().wheels[i])) place(k, { zone: deck ? "deck" : "wheel", i }); }
    if (!problem(build())) { picked = null; note = ""; return refresh(); }
  }
  save.builds[save.at] = was; refresh();
};

/* ---- sound: off until the player asks for it, and only then is sound.js fetched ---- */
const EAR = "build-levels-sound", want = { music: false, fx: false }; let ear = null, noise = null, held = false;
try { Object.assign(want, JSON.parse(localStorage.getItem(EAR))); } catch (e) { /* storage is blocked: starts off */ }
const say = (k, ...a) => noise && noise.once(k, ...a);
function listen() { // has to run inside a tap or a key press, or the browser keeps it quiet
  if (!want.music && !want.fx) { if (noise) noise.set(want); return; }
  const Kind = window.AudioContext || window.webkitAudioContext; if (!Kind) return;
  if (!ear) { ear = new Kind(); const s = document.createElement("script"); s.src = "sound.js"; s.onload = () => { noise = window.makeSound(ear); noise.set(want); if (mode === "drive") noise.start(car); }; s.onerror = () => { ear.close(); ear = null; }; document.head.append(s); }
  else if (noise) noise.set(want);
  if (ear.state !== "running" && !document.hidden) ear.resume();
}
function speakers() { for (const e of document.querySelectorAll(".snd")) e.classList.toggle("on", want.music || want.fx); $("s-music").setAttribute("aria-checked", want.music); $("s-fx").setAttribute("aria-checked", want.fx); }
let opener = null;
function soundCard(open) { // the run waits while the card is open
  $("sndcard").hidden = !open; if (open) { opener = document.activeElement; $("s-music").focus({ preventScroll: true }); if (mode === "drive") { held = true; idle(); cancelAnimationFrame(raf); if (noise) noise.stop(); } return; }
  if (opener) opener.focus({ preventScroll: true }); if (held) { held = false; if (mode === "drive") { last = 0; if (noise) noise.start(car); raf = requestAnimationFrame(frame); } }
}
for (const e of document.querySelectorAll(".snd")) e.onclick = () => soundCard(true);
for (const k of ["music", "fx"]) $("s-" + k).onclick = () => { want[k] = !want[k]; try { localStorage.setItem(EAR, JSON.stringify(want)); } catch (e) { /* same */ } listen(); speakers(); if (k === "fx" && want.fx) setTimeout(() => say("fit"), noise ? 40 : 400); };
$("sdone").onclick = () => soundCard(false); $("sndcard").onclick = (e) => { if (e.target === $("sndcard")) soundCard(false); };
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("sndcard").hidden) { e.stopImmediatePropagation(); soundCard(false); } }, true);
for (const n of ["pointerup", "keydown"]) addEventListener(n, () => { if ((want.music || want.fx) && (!ear || ear.state !== "running")) listen(); }, true); // left on last time: starts at the first tap
document.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.classList.contains("part") && !b.closest(".pads") && b.getAttribute("role") !== "switch") say("tap"); }, true);
speakers();

/* ---- driving ---- */
let jammed = false, burst = null, wasPopped = 0; // jammed = the way out was offered once and stays for this run
let last = 0, acc = 0, hud = 0, advice = 0; // advice = when the words on the screen go away again
const press = (v) => { gasOn = v; $("gas").classList.toggle("on", v); };
const ignite = (v) => { fireOn = v; if (v && mode === "drive" && !save.fired) { save.fired = true; $("hint").hidden = true; } };
const reverse = (v) => { backOn = v; $("rev").classList.toggle("on", v); }, idle = () => { press(false); ignite(false); reverse(false); };
let calling = false; const run = async () => { if (calling || problem(build())) return; const id = lv().id; if (!ready(id)) { calling = true; $("go").textContent = $("retry").textContent = "Loading"; await wait(id); calling = false; if (lv().id !== id || (mode !== "garage" && mode !== "end")) return; } $("retry").textContent = "Drive again"; drive(); };
/* the ground pictures end somewhere: on a very wide screen the view stops there, so their bare edge never shows */
function stay() { const g = ART.maps[lv().id], a = Math.min(...g.map((t) => t[1])) + W / 2 / S + 0.1, b = Math.max(...g.map((t) => t[1] + t[3] / PPM)) - W / 2 / S - 0.1; cam.x = a < b ? Math.max(a, Math.min(b, cam.x)) : (a + b) / 2; }
const rise = () => (H > W ? (0.1 * H) / S : H < 460 ? 0.1 : 0.6); // how far above the truck the middle of the picture is: tall screens keep it low, clear of the buttons
function drive() {
  if (problem(build()) || holds(build(), lv().no)) return;
  save.last = clone(build()); keep(); car = makeCar(clone(build()), lv()); mode = "drive"; picked = null; idle(); fire = drip = fell = air = sway = 0; puffs = []; splat = []; bits = []; sag = crumb = skid = smoky = flat = 0; jammed = false; burst = null; wasPopped = 0; save.taught = true; clearTimeout(taught); $("point").hidden = $("stuck").hidden = $("toast").hidden = $("note").hidden = true; $("fuel").hidden = !car.s.rockets;
  $("garage").hidden = $("gtop").hidden = $("map").hidden = $("end").hidden = true; $("dtop").hidden = $("pads").hidden = false;
  const thumb = matchMedia("(pointer:coarse)").matches; advice = 0; tellHint(!POS[save.at] && !save.stars[save.at] ? (thumb ? "Hold Gas to go" : "Hold → to go, ← to go back") : car.s.rockets && !save.fired ? (thumb ? "Hold the rocket button to fire" : "Hold R to fire the rocket") : "");
  size(); cam.x = car.x + 3; stay(); cam.y = car.y + rise(); cam0 = cam.y; last = 0; acc = 0; showHud(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); if (noise) noise.start(car);
}
function follow(dt) {
  const ahead = (3 + Math.max(0, car.vx) * 0.12) * (W < 600 ? 0.6 : 1);
  cam.x += (car.x + ahead - cam.x) * (1 - Math.exp(-dt * 9)); stay(); cam.y += (car.y + rise() - cam.y) * (1 - Math.exp(-dt * 6));
}
function frame(t) {
  if (mode !== "drive" || held) return;
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; acc += dt;
  while (acc >= DT && !car.over) { step(car, gasOn, fireOn, backOn); acc -= DT; }
  burn(dt); air = car.ws.some((w) => w.hit) || car.wet ? 0 : air + dt;
  if (noise) noise.drive(car, gasOn || backOn, dt, muddy(car.L, car.x) ? 1 : icy(car.L, car.x) ? 2 : 0);
  const p = (car.popped || []).length; if (p > wasPopped) { wasPopped = p; burst = { at: car.t, i: car.popped[p - 1] }; advice = car.t + 2.5; tellHint("The balloon popped"); }
  if (car.block && car.ob.some((q) => q.no)) { advice = car.t + 1; if ($("hint").hidden) tellHint("Too light for this gate"); }
  if (car.block && gasOn && car.L.ob.some((o) => o.t === "crate" && Math.abs(o.x - car.x) < 4)) { advice = car.t + 2.5; tellHint(matchMedia("(pointer:coarse)").matches ? "Back up, then ram it" : "Back up with ←, then ram it"); } // every time a crate holds
  if (car.t > Math.max(2.5, advice)) $("hint").hidden = true; jammed = jammed || car.jam; $("stuck").hidden = !jammed;
  follow(dt);
  draw();
  if (t - hud > 90) { hud = t; showHud(); }
  if (car.over) return finish();
  raf = requestAnimationFrame(frame);
}
let shown = "";
function showHud() {
  const L = lv(), n = car.over && car.over !== "win" ? 0 : 1 + L.times.filter((t) => car.t <= t).length, k = Math.max(0, Math.min(1, (car.x - START) / (L.finish - START)));
  if (shown !== L.id + n) { shown = L.id + n; $("run").innerHTML = row(n); }
  $("dist").textContent = L.name; $("time").textContent = car.t.toFixed(1) + " s"; $("way").style.setProperty("--k", k.toFixed(4)); $("spin").style.transform = `rotate(${(k * (L.finish - START) * 60).toFixed(0)}deg)`;
  if (car.s.rockets) { const e = $("fuel"), out = car.rocket < 0.08; e.classList.toggle("on", car.blast); e.classList.toggle("out", out); $("ring").style.strokeDasharray = `${(Math.max(0, car.rocket / BURN) * 100).toFixed(1)} 200`; }
}
const PIT = { beach: "Into the sea", volcano: "Into the lava", gap: "Into the canyon" }, CRUST = { ice: "Through the ice", volcano: "Through the crust" };
function why(c) { // the headline: what ended the run
  const L = c.L, b = c.b;
  if (c.over === "pit") return PIT[L.world] || "Into the gap";
  if (c.over === "roof") return b.wheels.some((w) => w && w.k === "big") || b.deck.some((k) => k === "balloon" || k === "rocket") ? "Too tall" : "Into the roof";
  return { head: "Upside down", ice: CRUST[L.world] || "Through the planks", sunk: "Sunk", stuck: c.ob.some((q) => q.no) ? "Too light for the gate" : "Stuck", crush: "Crushed" }[c.over] || "Run ended";
}
let flat = 0; // the truck under a press, 0 to 1
function flatten(t0) { const o = car.L.ob.findIndex((q) => q.t === "gate" && Math.abs(q.x - car.x) < 4), q = car.ob[o], up0 = q ? q.up : 0; const go = (t) => { if (mode !== "end") return; flat = Math.min(1, Math.max(0, t - t0) / 130); if (q) q.up = Math.max(0.2, up0 * (1 - flat) + 0.2 * flat); draw(); if (flat < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }
let fell = 0; // the car dropping through the ice, 0 to 1
function plunge(t0) { const go = (t) => { if (mode !== "end") return; fell = Math.min(1, Math.max(0, t - t0) / 1000); sag *= 0.8; draw(); if (fell < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }
function coast() { // past the flag the truck rolls on and slows down; the time and the result stand
  const me = car, time = car.t; let was = 0, left = 2.6; acc = 0;
  const go = (t) => {
    if (mode !== "end" || car !== me) return;
    const dt = was ? Math.min(0.05, (t - was) / 1000) : 0; was = t; left -= dt; acc += dt;
    while (acc >= DT) { car.over = ""; step(car, false, false); car.over = "win"; car.t = time; acc -= DT; }
    burn(dt); follow(dt); draw(); if (left > 0 && car.vx > 0.05 && car.x < cam.x + W / 2 / S + 5) requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
}
function finish() {
  mode = "end"; $("stuck").hidden = $("hint").hidden = true; idle(); showHud(); draw(); if (noise) noise.stop(0.12); say(car.over === "win" ? "win" : "lose"); if (car.over === "ice") plunge(performance.now()); if (car.over === "crush") { say("crash", 1); flatten(performance.now()); } if (car.over === "win") coast();
  const L = lv(), win = car.over === "win", got = win ? 1 + L.times.filter((t) => car.t <= t).length : 0;
  const before = beaten(); if (win) save.stars[save.at] = Math.max(save.stars[save.at] || 0, got); const now = beaten();
  keep(); const gift = kinds.flatMap((k) => LOOKS[k].map((q) => ({ ...q, kind: k }))).find((q) => q.at > before && q.at <= now), up = nextUp(), e = $("gift");
  e.hidden = !gift; if (gift) { e.innerHTML = `${picOf(gift.kind, gift)}<span><b>New ${ONE[gift.kind]}: ${gift.name}</b>Use it now</span>`; e.dataset.kind = gift.kind; }
  $("soon").hidden = !win || !!gift || !up || now === before; if (up) { $("soon").innerHTML = lock + up.at; $("soon").setAttribute("aria-label", `Beat ${more(up)} to unlock: ${up.name}`); }
  $("end").className = win ? "" : "lost"; $("why").textContent = win ? L.name + " is beaten" : "Failed";
  $("far").innerHTML = win ? row(got) : ""; $("far").hidden = !win;
  $("tip").textContent = win ? `${car.t.toFixed(1)} s` : why(car); $("tip").classList.toggle("big", win);
  const next = win && POS[save.at] < LEVELS.length - 1; // lost: the Garage is the main button. Won: the next level is
  $("again").textContent = next ? "Next level" : win ? "Drive again" : "Garage"; $("again").dataset.to = next ? "next" : win ? "again" : "garage"; $("toGarage").hidden = !win; $("retry").hidden = win && (!next || got > 2); $("retry").parentNode.classList.toggle("three", win && !$("retry").hidden);
  setTimeout(() => { if (mode === "end") { $("end").hidden = false; $("pads").hidden = true; for (let i = 0; i < got; i++) setTimeout(() => mode === "end" && say("star", i), 700 + i * 230); if (gift) setTimeout(() => mode === "end" && say("gift"), 1600); } }, car.over === "quit" ? 0 : car.over === "ice" || car.over === "crush" ? 1000 : 650);
}
function garage() { if (shut(lv())) return all(); mode = "garage"; tell(false); $("toast").hidden = true; const L = lv(), id = L.id; if (!ready(id)) wait(id).then(() => mode === "garage" && draw()); note = !L.no ? "" : strip(build(), L.no) ? `No ${MANY[L.no]} on this level, so yours came off` : ""; chosen = over = null; hood = 0; $("pickmap").hidden = $("all").hidden = $("look").hidden = $("home").hidden = true; $("garage").hidden = $("gtop").hidden = $("map").hidden = $("hint").hidden = false; $("end").hidden = $("dtop").hidden = $("pads").hidden = $("stuck").hidden = true; size(); }
$("stuck").onclick = () => { if (mode === "drive" && jammed) { car.over = "stuck"; idle(); cancelAnimationFrame(raf); finish(); } };
$("go").onclick = run; $("toGarage").onclick = garage;
$("retry").onclick = run; addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.repeat && mode === "end" && !$("end").hidden && $("sndcard").hidden && !e.target.closest("button")) $("again").click(); });
$("again").onclick = () => { const to = $("again").dataset.to; if (to === "next") { save.at = LEVELS[POS[save.at] + 1].id; garage(); } else if (to === "garage") garage(); else run(); };
$("gift").onclick = () => { const k = $("gift").dataset.kind, q = LOOKS[k].filter((z) => z.at <= beaten()).pop(); $("end").hidden = true; from = garage; workshop(k); trying[k] = q.id; tryOn(); shelf(); };
$("quit").onclick = () => { if (mode === "drive") { car.over = "quit"; mode = "end"; if (noise) noise.stop(); garage(); } };
// Gas is the button, or anywhere on the picture
const HOLDS = [[$("gas"), press], [view, press], [$("fuel"), ignite], [$("rev"), reverse]];
for (const [b, hold] of HOLDS) {
  b.addEventListener("pointerdown", (e) => { if (mode !== "drive") return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* not a live pointer */ } hold(true); });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, () => mode === "drive" && hold(false));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
}
const KEYS = ["ArrowRight", "ArrowUp", "KeyD", "KeyW", "Space"], BACK = ["ArrowLeft", "ArrowDown", "KeyA", "KeyS"], FIRE = ["KeyR", "ShiftLeft", "ShiftRight"];
for (const [ev, v] of [["keydown", true], ["keyup", false]]) addEventListener(ev, (e) => { if (mode !== "drive") return; const hold = KEYS.includes(e.code) ? press : FIRE.includes(e.code) ? ignite : BACK.includes(e.code) ? reverse : null; if (!hold) return; e.preventDefault(); hold(v); });
addEventListener("blur", () => { idle(); });
document.addEventListener("visibilitychange", () => { if (ear) { if (document.hidden) ear.suspend(); else if (want.music || want.fx) ear.resume(); } idle(); last = 0; });

function size() {
  const r = $("stage").getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); W = r.width; H = r.height; if (!W || !H) return;
  view.width = Math.round(W * d); view.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); paintBack();
  if (mode === "look") return drawShop(); if (mode === "home") { drawHome(); return load(homePics(save.look)).then(drawHome); } if (mode === "map" || mode === "all") return; if (mode === "garage") refresh(); else { S = Math.max(20, Math.min(62, W / (W < 600 ? 13 : 23), H / 8)); draw(); }
}
new ResizeObserver(size).observe($("stage")); new ResizeObserver(drawShop).observe($("lstage"));
if (document.fonts) document.fonts.ready.then(() => mode === "garage" && refresh());
if (window.__GL_TEST__) window.__t = { set anywhere(v) { anywhere = v; }, get car() { return car; }, get save() { return save; }, slotAt, look(x) { cancelAnimationFrame(raf); car.x = cam.x = x; car.y = ground(lv(), x) + 0.93; cam.y = car.y + rise(); draw(); }, drive, draw, refresh, maps, photo, at(sec) { blow = sec; draw(); }, level: (id) => { save.at = id; }, wait: (id) => { save.at = id; return Promise.all([wait(lv().id), load(TRUCK)]); }, workshop, home, drawCar, load, lookPics, get cam() { return { ...cam, S, W, H }; } };
size(); if (window.__t) maps(); else home();
load(mode === "home" ? homePics(save.look) : []).then(() => load(TRUCK.concat(lookPics(save.look)))).then(() => { trayPics(); if (mode === "garage") refresh(); }); // the picture on show first, then the parts
}
