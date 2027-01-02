{
const { BURN, PARTS, JOBS, LEVELS, MODES, NEW, GIVE, PRESS, PLATE, weight, shaky, TYRE, LIFT, DT, ROW, START, slotX, ground, lid, muddy, icy, waterAt, windAt, roofAt, starter, cost, stats, problem, refuse, holds, strip, makeCar, step, bare, armAt, swoop } = Hill;
const $ = (id) => document.getElementById(id), KEY = "truck-blend-1";
const TRAY = ["small", "big", "spike", "paddle", "spring", "light", "heavy", "rocket", "balloon", "float", "ballast"];
const view = $("view"); let g = view.getContext("2d");
const clone = (b) => JSON.parse(JSON.stringify(b)), POS = Object.fromEntries(LEVELS.map((L, i) => [L.id, i]));
/* play = the difficulty; book = a page for each difficulty: at = the level on show; builds, stars = per level, by its id; last = the truck driven last, which a new level starts with.
   Shared by all three: look = the truck, paint and driver you picked; seen = levels beaten when you last looked at them */
const PLAIN = { car: "pickup", paint: "own", driver: "racer" }, page = () => ({ at: LEVELS[0].id, builds: {}, stars: {}, bonus: {}, fails: {}, last: null });
let save = { play: MODES[0].id, book: Object.fromEntries(MODES.map((m) => [m.id, page()])), look: { ...PLAIN }, seen: 0 };
try {
  const s = JSON.parse(localStorage.getItem(KEY)), old = JSON.parse(localStorage.getItem("none"));
  if (s && s.book) save = { ...save, ...s, book: Object.fromEntries(MODES.map((m) => [m.id, { ...page(), ...s.book[m.id] }])) };
  else if (s && s.builds && s.stars) { // from before there were difficulties: everyone had 75 to spend, which is Hard now
    const { at, builds, stars, last, ...rest } = s; save = { ...save, ...rest, play: Object.keys(stars).length ? "hard" : save.play }; save.book.hard = { at, builds, stars, last: last || null };
  } else if (old && old.stars) ["mud", "gap", "wall", "tunnel", "ice", "rocks", "river", "wind"].forEach((id, i) => { if (old.stars[i]) { save.play = "hard"; save.book.hard.stars[id] = old.stars[i]; save.book.hard.builds[id] = old.builds[i]; } }); // from when there were eight maps
} catch (e) { /* storage is blocked: play without it */ }
if (!save.book[save.play]) save.play = MODES[0].id;
/* a saved truck may hold a part that is no longer in the game: it comes off */
const clean = (b) => { b.deck = b.deck.map((k) => (PARTS[k] ? k : null)); b.wheels = b.wheels.map((w) => (w && PARTS[w.k] ? w : null)); return b; };
for (const m of MODES) { const p = save.book[m.id]; if (!(p.at in POS)) p.at = LEVELS[0].id; if (p.last) clean(p.last); for (const id in p.builds) if (cost(clean(p.builds[id])) > m.money) delete p.builds[id]; if (p.last && cost(p.last) > m.money) p.last = null; }
for (const m of MODES) { const p = save.book[m.id]; p.bonus = p.bonus || {}; p.fails = p.fails || {}; } save.fresh = save.fresh || {};
for (const k of ["at", "builds", "stars", "bonus", "fails", "last"]) Object.defineProperty(save, k, { get: () => save.book[save.play][k], set: (v) => { save.book[save.play][k] = v; } }); // the page in use
const kinds = Object.keys(LOOKS), itemOf = (kind, id) => LOOKS[kind].find((q) => q.id === id), beaten = () => LEVELS.filter((L) => MODES.some((m) => save.book[m.id].stars[L.id])).length, unlocked = (q) => q.at <= beaten();
delete save.open;
/* a level opens once the one before it is beaten on the same difficulty; the tests may go anywhere */
let anywhere = true; const READY = window.BUILDS; /* the feel test: every level open, with a truck that can beat it */ const shut = (L) => !anywhere && POS[L.id] > 0 && !save.stars[L.id] && !save.stars[LEVELS[POS[L.id] - 1].id];
for (const k of kinds) if (!save.look || !itemOf(k, save.look[k]) || !unlocked(itemOf(k, save.look[k]))) save.look = { ...PLAIN, ...save.look, [k]: PLAIN[k] };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* same */ } };
const lv = () => LEVELS[POS[save.at]], build = () => save.builds[save.at] || (save.builds[save.at] = save.last && allowed(save.last) ? clone(save.last) : starter(lv())), rules = () => MODES.find((m) => m.id === save.play), money = () => rules().money - cost(build());
/* the part that may not be used on this level: its name in a sentence, and a small sign with its picture */
const MANY = { small: "small wheels", big: "big wheels", spike: "spiked wheels", paddle: "paddle wheels", spring: "springs", light: "small engines", heavy: "big engines", rocket: "rockets", balloon: "balloons", float: "floats", ballast: "ballast" };
const NOPE = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16.500" fill="none" stroke="#123442" stroke-width="7"/><path d="M8.500 8.500l23 23" stroke="#123442" stroke-width="7"/><circle cx="20" cy="20" r="16.500" fill="none" stroke="#e23a1f" stroke-width="4"/><path d="M8.500 8.500l23 23" stroke="#e23a1f" stroke-width="4"/></svg>';
const sign = (k) => `<i class="no"><img src="art/truck/${face(k)}.webp" alt="">${NOPE}</i>`, ban = (e, L) => { e.hidden = !L.no; e.innerHTML = L.no ? sign(L.no) : ""; if (L.no) e.setAttribute("aria-label", `No ${MANY[L.no]}`); };
/* the two weight signs, as on real roads: white with a red ring = at the most, blue = at least. In tonnes */
const tons = (m) => (Math.round(m * 10) / 10).toFixed(1), limit = (L) => (L.most || L.least ? `<svg class="limit" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28.500" fill="#123442"/><circle cx="30" cy="30" r="26" fill="${L.most ? "#e23a1f" : "#fff7e5"}"/><circle cx="30" cy="30" r="${L.most ? 19.5 : 23}" fill="${L.most ? "#fff" : "#1f78dc"}"/><text x="30" y="37.500" text-anchor="middle" font-size="23" fill="${L.most ? "#123442" : "#fff"}">${tons(L.most || L.least)}</text></svg>` : "");
const heft = () => { const L = lv(), m = weight(stats(build())); return !L.most && !L.least ? 0 : L.most ? (m > L.most ? 1 : 0) : m < L.least ? -1 : 0; }; // 1 = too heavy for this level, -1 = too light
/* the shelf fills up over the first levels, so that a beginner chooses between four parts and not eleven */
/* a truck from another level may come along only if every part is on this level's shelf */
const allowed = (b) => { const K = known(); return b.deck.every((k) => !k || k === "driver" || K.includes(k)) && b.wheels.every((w) => !w || (K.includes(w.k) && (!w.s || K.includes("spring")))); };
const reach = () => (Math.max(POS[save.at], ...LEVELS.map((L, i) => (MODES.some((m) => save.book[m.id].stars[L.id]) ? i + 1 : 0)))), known = () => NEW.slice(0, reach() + 1).flat();

let W = 0, H = 0, S = 40, mode = "map", car = null, picked = null, ghost = null, note = "", raf = 0;
let cam = { x: 0, y: 0 }, gasOn = false, fireOn = false, backOn = false;

/* ---- drawing: y is flipped, so shapes below use "up is minus" ---- */
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const INK = "#123442", PPM = 80; // the ground pictures hold 80 pixels a metre
/* Coins, stars and the words that pop up. Nothing here touches the driving: it only watches the truck.
   Coins fill the stars one after the other; a flip that lands on its wheels gives a star of its own. */
let loot = null; // the coins of this run: where they are, how many are in hand, and what is flying about
const GEM = "M12 1.800c.8 0 1.300.5 1.700 1.300l2.200 4.600 5 .7c1.700.25 2.300 1.900 1.100 3.100l-3.700 3.500.9 5c.3 1.700-1.100 2.700-2.600 1.900L12 19.500l-4.600 2.400c-1.500.8-2.900-.2-2.600-1.900l.9-5L2 11.500C.8 10.300 1.400 8.650 3.100 8.400l5-.7 2.200-4.600c.4-.8.9-1.300 1.700-1.300z";
const starSvg = (cls, k = 1) => `<svg class="star ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${GEM}"/><path class="in" d="${GEM}" style="clip-path:inset(${(100 - 100 * k).toFixed(0)}% 0 0 0)"/><path class="shine" d="M8 8.500l1.500-3"/></svg>`;
const newLoot = (L) => { const C = COINS[L.id]; return { L, need: C.n, list: C.c.map(([x, y, h]) => ({ x, y, h, t: 0 })), n: 0, stars: 0, pink: [], run: 0, ran: 0, fx: [], words: [], said: {}, air: 0, top: 0, hit: 0, wheel: 0, flips: 0, gone: 0, half: false }; };
const inReach = (c, x, y) => { const dx = x - c.x, dy = y - c.y, cs = Math.cos(c.a), sn = Math.sin(c.a), u = dx * cs + dy * sn + c.s.x, v = -dx * sn + dy * cs + c.s.y; return u > -2.6 && u < 2.7 && v > -0.85 && v < 1.65; };
/* pink stars: extra ones, each for one daring thing. They only show once they are won, and only count when the level is beaten */
const PINKS = { flip: "Flip star", coins: "Pink coins", wheelie: "Wheelie master", bridge: "Heavy crossing" }, pinks = (id) => { const b = save.bonus[id]; return Array.isArray(b) ? b : b ? ["flip"] : []; };
const queue = (J, i, wait, name) => { const t = performance.now(), at = Math.max(t + wait, (J.starAt || 0) + 1000); J.starAt = at; setTimeout(() => J === loot && starUp(i, name), at - t); }; // one star after the other, never two on top of each other
function pinkStar(kind) { const J = loot; if (J.pink.includes(kind)) return; queue(J, 2 + J.pink.push(kind), 420, PINKS[kind]); }
const spark = (x, y, n, col, v = 4) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.random() * 0.5, s = v * (0.6 + Math.random() * 0.6); loot.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 0.35 + Math.random() * 0.25, r: 0.05 + Math.random() * 0.05, col }); } };
/* a word over the truck. big = 0 small, 1 normal, 2 a flip. more = coins that come with it */
function word(text, big = 0, more = 0, col) {
  const w = loot.words; w.push({ text, big, t: 0, col: col || (big > 1 ? "#ffd84d" : "#fff6e0"), more }); if (w.length > 3) w.shift();
  if (window.__words) window.__words.push(text); say("word", big); if (more) { loot.gone += more; give(more); }
}
if (window.__GL_TEST__) window.__words = [];
const once2 = (key, gap, f) => { if (car.x < (loot.said[key] ?? -99) + gap) return; loot.said[key] = car.x; f(); }; // the same trick only pays again further on
function give(n) { loot.n += n; while (loot.stars < 3 && loot.n >= loot.need[loot.stars]) { const i = loot.stars++; queue(loot, i, 90); } purse(n); }
function joy(dt) {
  const c = car, L = c.L; if (!loot || loot.L !== L || loot.car !== c) { loot = newLoot(L); loot.car = c; purse(0); } const J = loot;
  J.ran += dt; if (J.ran > 0.9) J.run = 0;
  if (!c.over || c.over === "win") for (const q of J.list) if (!q.t && Math.abs(q.x - c.x) < 4 && inReach(c, q.x, q.y)) { q.t = 1e-6; J.run++; J.ran = 0; say("coin", J.run); spark(q.x, q.y, q.h ? 9 : 5, q.h ? "#ff9ad0" : "#ffe27a", 3.2); give(1); if (J.run === 10) word("10 in a row!", 1, 0); else if (J.run === 20) word("20 in a row!", 1, 0); else if (J.run === 30) word("30 in a row!", 1, 0); if (J.list.every((z) => z.t)) word("Every coin!", 2, 0); if (q.h && J.list.every((z) => z.t || !z.h)) { pinkStar("coins"); J.gone += 2; give(2); } }
  for (const q of J.list) if (q.t) q.t += dt; for (const p of J.fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy = p.vy * (1 - 3 * dt) - 3 * dt; } J.fx = J.fx.filter((p) => p.t < p.life); for (const w of J.words) w.t += dt; J.words = J.words.filter((w) => w.t < (w.big > 1 ? 1.5 : 1.05));
  if ((!c.over || c.over === "win") && c.flip && c.flip !== J.flip) { J.flip = c.flip; const n = c.flip.n; word(`${n > 2 ? "Triple " : n > 1 ? "Double " : ""}${c.flip.back ? "Backflip" : "Front flip"}!`, 2, 3 * c.flip.more); pinkStar("flip"); }
  if (c.over) return;
  /* what the truck just did */
  const off = (c.up || 0) > 0.02, down = c.ws.filter((w) => w.hit).length, v = Math.abs(c.vx);
  if (off) { J.air = c.up; J.land = 0; if (c.up > 1.05) once2("air", 12, () => word("Big air!", 1, 1)); if (c.up > 1.9) once2("sky", 30, () => word("Sky high!", 1, 2, "#9fe3ff")); J.vy = c.vy; }
  else if (J.air) { J.land = (J.land || 0) + dt; if (down === c.ws.length && J.both === undefined) J.both = J.land; if (J.land > 0.22 && down) { const long = J.air, soft = J.both !== undefined && J.both < 0.1; J.air = 0; J.both = undefined; if (Math.cos(c.a) > 0.7 && long > 0.55 && !(c.flip && c.flip !== J.flip)) once2("land", 6, () => (soft ? word(["Perfect landing!", "Smooth!", "Like a feather!"][(J.nice = (J.nice || 0) + 1) % 3], 1, 2, "#9ff0c4") : word(long > 1 ? "Landed!" : "Nice landing!", 0, 1))); } }
  const tip = ((c.a - Math.atan((ground(L, c.x + 1.6) - ground(L, c.x - 1.6)) / 3.2)) * 180) / Math.PI; J.wheel = down === 1 && !off && tip > 14 && tip < 75 && v > 2 ? J.wheel + dt : 0; if (J.wheel > 0.6) once2("wheelie", 10, () => word("Wheelie!", 1, 1)); if (J.wheel > 1.2) once2("wheelie2", 18, () => word("What a wheelie!", 1, 2)); if (J.wheel > 2) { once2("wheelie3", 30, () => word("Wheelie master!", 2, 3)); pinkStar("wheelie"); }
  J.nose = down === 1 && !off && tip < -14 && tip > -75 && v > 2 ? (J.nose || 0) + dt : 0; if (J.nose > 0.5) once2("nose", 14, () => word("On the nose!", 1, 2, "#ffb27a"));
  if (Math.abs(tip) > 68) J.lean = 1; else if (J.lean && down === c.ws.length && Math.abs(tip) < 20) { J.lean = 0; if (!(c.flip && c.flip !== J.flip)) once2("save", 16, () => word("Nice save!", 1, 2, "#9ff0c4")); }
  { const y = ground(L, c.x); J.low = Math.min(J.low ?? y, y); if (y - J.low > 7 && down) { J.low = y; once2("climb", 30, () => word("What a climb!", 1, 1)); } if (c.x > (J.lowAt || 0) + 30) { J.lowAt = c.x; J.low = y; } }
  if (muddy(L, c.x)) J.mud = 1; else if (J.mud && down === c.ws.length) { J.mud = 0; once2("mud", 20, () => word("Out of the mud!", 0, 1)); }
  if (L.rocks && L.rocks.some(([a, b]) => c.x > b && c.x < b + 3)) once2("rocks", 20, () => word("Rock solid!", 0, 1));
  if (L.roof && L.roof.some(([, b]) => c.x - 2.6 > b && c.x < b + 6)) once2("roof", 20, () => word("Out of the dark!", 0, 1));
  c.ob.forEach((q, i) => { const o = L.ob[i]; if (o.t === "crate" && q.gone && !q.cheer) { q.cheer = 1; word(["Smash!", "Crunch!", "Boom!"][i % 3], 1, 2, "#ffb27a"); } if (o.t === "gate" && !q.cheer && c.x - 2.4 > o.x + PRESS) { q.cheer = 1; word(q.up > 0 ? "Phew!" : "Close one!", 0, 1); } if (o.t === "scale" && q.up > 0.5 && !q.cheer) { q.cheer = 1; word("Open!", 0, 0); } if (o.t === "ramp" && !q.cheer && c.x - 2 > o.x + o.len + o.n * 0.8) { q.cheer = 1; word("Over it!", 0, 1); } });
  for (const D of c.deck || []) if (!D.brave && c.x - 2.4 > D.b && weight(c.s) > D.most / 11 + 0.01) { D.brave = D.cheer = 1; pinkStar("bridge"); J.gone += 3; give(3); } // over a weak bridge with more than it holds: only speed or a rocket does it
  for (const D of c.deck || []) if (!D.cheer && !D.off && c.x - 2.4 > D.b) { D.cheer = 1; word(c.crack > 0.05 || D.worst > 0.1 || D.planks.some((p) => p.l.d > 0.05) ? "It held!" : "Safely over!", 0, 1); }
  if (c.wet > 0.2) J.wet = 1; else if (J.wet && down === c.ws.length) { J.wet = 0; once2("wet", 20, () => word("Across!", 0, 1)); }
  if (c.blast && v > 16) once2("fast", 40, () => word("Zoom!", 0, 0));
  const k = (c.x - START) / (L.finish - START); if (k > 0.5 && !J.half) { J.half = true; word("Halfway!", 0, 0); } if (k > 0.86 && !J.near) { J.near = true; word("Almost there!", 0, 0); }
}
/* ---- drawn with the scene ---- */
/* a curved ramp: planks that follow the circle, on posts and beams */
function swoopPic(c, o) {
  const at = (t, d) => { const u = Math.max(0, Math.min(1, t)) * o.len, y = swoop(o, u), e = 0.02, k = (swoop(o, Math.min(o.len, u + e)) - swoop(o, Math.max(0, u - e))) / (Math.min(o.len, u + e) - Math.max(0, u - e)), q = Math.hypot(1, k); return [u - (k / q) * d, -(y + d / q)]; }; // d = how far off the deck, straight out of it
  const bar = (x0, y0, x1, y1, w, f) => { c.lineCap = "round"; for (const [z, k] of [[w + 0.07, INK], [w, f]]) { c.strokeStyle = k; c.lineWidth = z; c.beginPath(); c.moveTo(x0, -y0); c.lineTo(x1, -y1); c.stroke(); } };
  const H = (x) => swoop(o, x) - 0.2, L = o.len; bar(L * 0.3, 0.14, L - 0.1, 0.14, 0.13, "#6f4023");
  for (const x of [0.97, 0.76, 0.55]) { const u = L * x; if (H(u) > 0.4) bar(u - 0.05, 0.08, u - 0.05, H(u), 0.17, x > 0.9 ? "#a5652f" : "#8a5228"); }
  if (H(L * 0.76) > 0.5) { bar(L * 0.55, 0.14, L * 0.76 - 0.08, H(L * 0.76) - 0.1, 0.1, "#8a5228"); bar(L * 0.76, 0.14, L * 0.97 - 0.08, H(L * 0.97) - 0.25, 0.1, "#8a5228"); }
  const arc = Math.hypot(L, o.h) * 1.08, n = Math.round(arc / 0.5), t = [0]; { const N = 200; let sum = 0, all = 0; const d = []; for (let i = 0; i < N; i++) { const q = Math.hypot(L / N, swoop(o, ((i + 1) * L) / N) - swoop(o, (i * L) / N)); d.push(q); all += q; } let k = 1; for (let i = 0; i < N; i++) { sum += d[i]; if (sum >= (all * k) / n - 1e-9) { t.push((i + 1) / N); k++; } } t[n] = 1; }
  c.lineJoin = "round"; const face = (a, b, d0, d1, f, line) => { c.beginPath(); c.moveTo(...at(a, d0)); c.lineTo(...at((a + b) / 2, d0)); c.lineTo(...at(b, d0)); c.lineTo(...at(b, d1)); c.lineTo(...at((a + b) / 2, d1)); c.lineTo(...at(a, d1)); c.closePath(); if (line) { c.strokeStyle = INK; c.lineWidth = 0.09; c.stroke(); } c.fillStyle = f; c.fill(); };
  for (const line of [1, 0]) for (let i = 0; i < n; i++) { const last = i === n - 1; face(t[i], t[i + 1], 0.2, -0.13, last ? "#ff5a36" : i % 2 ? "#ffe06a" : "#ffd24a", line); face(t[i], t[i + 1], -0.13, -0.3, last ? "#b8321c" : "#c47a2a", line); }
  c.strokeStyle = INK; c.lineWidth = 0.035; for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(...at(t[i], 0.2)); c.lineTo(...at(t[i], -0.3)); c.stroke(); } c.strokeStyle = "#fff3b8"; c.lineWidth = 0.04; c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(...at(i / 40, 0.17)); c.stroke();
}
let coinPics = null;
function coinPic(h) { // eight turns of a coin: a plain round one, and the pink one that hangs high
  if (!coinPics) coinPics = [0, 1].map((h) => Array.from({ length: 8 }, (_, i) => {
    const [m, c] = canvas(96, 96), w = Math.max(0.1, Math.abs(Math.cos((i / 8) * Math.PI))) * 33, [a, b, d, e] = h ? ["#ffc4e4", "#ff7fbd", "#c2407f", "#fff0f8"] : ["#ffe88c", "#ffbe3b", "#c97a18", "#fff8d8"]; c.translate(48, 48);
    const glow = c.createRadialGradient(0, 0, 8, 0, 0, 47); glow.addColorStop(0, h ? "#ff8fcf66" : "#ffd86a59"); glow.addColorStop(1, h ? "#ff8fcf00" : "#ffd86a00"); c.fillStyle = glow; c.fillRect(-48, -48, 96, 96);
    const el = (x, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, 0, rx, ry, 0, 0, 7); c.fill(); }, side = i > 4 ? -1 : 1, t = (1 - w / 33) * 6; el(t * side, w + 1.5, 34.5, "#3a2030"); el(t * side, w, 33, d); el(0, w + 1.5, 34.5, "#3a2030"); el(0, w, 33, b); el(-w * 0.04, w * 0.78, 26, d); el(w * 0.03, w * 0.74, 24.5, a);
    c.save(); c.scale(w / 33, 1); c.fillStyle = b; c.beginPath(); for (let k = 0; k < 10; k++) { const q = (k * Math.PI) / 5 - Math.PI / 2, r = k % 2 ? 7.5 : 16; c.lineTo(r * Math.cos(q), r * Math.sin(q)); } c.closePath(); c.fill(); c.strokeStyle = e; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.arc(0, 0, 29, 3.5, 4.5); c.stroke(); c.restore(); return m;
  }));
  return coinPics[h ? 1 : 0];
}
function drawCoins() {
  if (!loot || loot.L !== lv() || mode === "garage") return; const t = clock(), r = 0.42;
  for (const q of loot.list) {
    const X = px(q.x); if (X < -60 || X > W + 60) continue; let y = q.y + 0.07 * Math.sin(t * 2.4 + q.x), k = 1, f = Math.floor(t * 9 + q.x * 1.7); if (q.t) { if (q.t > 0.32) continue; const u = q.t / 0.32; y += 1.1 * u; k = 1 + 0.5 * Math.sin(u * 3.14) - u * 0.6; f = Math.floor(t * 30); g.globalAlpha = 1 - u * u; }
    const s = 2 * r * k * S * 1.45; g.drawImage(coinPic(q.h)[((f % 8) + 8) % 8], X - s / 2, py(y) - s / 2, s, s); g.globalAlpha = 1;
  }
}
function drawWords() { // above the truck, newest at the bottom
  if (!loot || loot.L !== lv() || mode === "garage") return; for (const p of loot.fx) { const k = 1 - p.t / p.life; disc(g, px(p.x), py(p.y), p.r * k * S * 1.3, p.col); }
  const n = loot.words.length; loot.words.forEach((w, i) => {
    const life = w.big > 1 ? 1.5 : 1.05, size = [22, 30, 46][w.big] * Math.min(1.25, Math.max(0.72, S / 46)) * (W < 480 && w.big > 1 ? 0.8 : 1), pop = calm.matches ? 1 : w.t < 0.12 ? 0.3 + 6.7 * w.t : 1 + 0.16 * Math.cos((w.t - 0.12) * 16) * Math.exp(-(w.t - 0.12) * 9), out = Math.min(1, (life - w.t) / 0.22);
    g.font = `400 ${size}px ${getComputedStyle(document.body).getPropertyValue("--head")}`; const wide = g.measureText(w.text).width; // never off the screen
    const X = Math.max(wide / 2 + 14, Math.min(W - wide / 2 - 14, px(car.x))), Y = Math.max(W < 600 ? 150 : 120, py(car.y + 2.5) - (n - 1 - i) * size * 1.15 - w.t * 16); g.save(); g.translate(X, Y); g.rotate(w.big ? -0.045 : 0); g.scale(pop, pop); g.globalAlpha = out; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = size * 0.24; g.strokeStyle = "#12333c"; g.strokeText(w.text, 0, size * 0.05); g.fillStyle = w.col; g.fillText(w.text, 0, 0);
    if (w.more) { const s = size * 0.9, tx = wide / 2 + s * 0.75; g.font = g.font.replace(/[\d.]+px/, size * 0.7 + "px"); g.textAlign = "left"; const room = X + tx + s * 1.6 < W; if (room) { g.strokeText("+" + w.more, tx - s * 0.35, 0); g.fillStyle = "#ffe27a"; g.fillText("+" + w.more, tx - s * 0.35, 0); } } g.restore();
  });
}
/* ---- the counter at the top ---- */
function purse(n) {
  const J = loot, N = J.need, e = $("coins"); $("coinn").textContent = J.n; const s = $("run"); if (!s.firstChild) s.innerHTML = [0, 1, 2].map(() => starSvg("", 0)).join("") + starSvg("extra", 0).repeat(4);
  [0, 1, 2].forEach((i) => { const from = i ? N[i - 1] : 0, k = Math.max(0, Math.min(1, (J.n - from) / (N[i] - from))), q = s.children[i]; q.children[1].style.clipPath = `inset(${(92 - 84 * k).toFixed(0)}% 0 0 0)`; if (!q.classList.contains("got")) q.classList.toggle("next", i === J.stars); if (!J.n) q.classList.remove("got"); }); if (!J.n && !J.pink.length) [3, 4, 5, 6].forEach((i) => s.children[i].classList.remove("got", "due")); s.setAttribute("aria-label", `${J.stars} stars, ${J.pink.length} pink stars, ${J.n} coins`);
  if (n) { e.classList.remove("bump"); void e.offsetWidth; e.classList.add("bump"); }
}
/* one more star: it bursts open in the middle of the picture and flies to its place at the top */
function starUp(i, name) {
  if (!loot || loot.car !== car || (mode !== "drive" && mode !== "end")) return; const slot = $("run").children[i], box = document.createElement("div"); say("bigstar", Math.min(3, i)); if (!slot) return; slot.classList.add("due");
  const a = $("stage").getBoundingClientRect(), b = slot.getBoundingClientRect(), y0 = a.height * (a.height < 460 ? 0.3 : 0.27), put = () => { slot.classList.add("got"); slot.classList.remove("next", "land"); void slot.getBoundingClientRect(); slot.classList.add("land"); };
  if (calm.matches) return put(); box.className = "nova" + (i > 2 ? " extra" : ""); box.style.cssText = `top:${y0}px;--dx:${b.left + b.width / 2 - a.left - a.width / 2}px;--dy:${b.top + b.height / 2 - a.top - y0}px;--k:${(b.width / 150).toFixed(3)}`; box.innerHTML = `<i></i><u></u>${starSvg("got" + (i > 2 ? " extra" : ""))}${i > 2 ? `<b>${name}</b>` : ""}`; $("stage").append(box); setTimeout(put, 1020); setTimeout(() => box.remove(), 1250);
}
/* the stars on a result card, a list or a picture */
const row = (n, more) => [1, 2, 3].map((i) => starSvg(n >= i ? "got" : "", n >= i ? 1 : 0)).join("") + (more ? `<i class="pinks">${starSvg("extra got", 1).repeat(more)}</i>` : ""); // pink stars are only there once they are won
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
const worldOf = (id) => LEVELS[POS[id]].world, mapPics = (id) => [0, 1, 2].map((i) => `${worldOf(id)}/r${i}`).concat([`${worldOf(id)}/top`, `${worldOf(id)}/plants`], ART.maps[id].map((t) => id + "/" + t[0]));
const lookPics = (l) => [`cars/${l.car}`, `cars/${l.car}-paint`, ...["grin", "wow", "ouch"].map((m) => `drivers/${l.driver}/${m}`)];
const ready = (id) => mapPics(id).concat(lookPics(save.look)).every((u) => art[u]);
function wait(id) { // the pictures of one map; the others are let go
  const mine = new Set(mapPics(id)); for (const u in art) if (!STAYS.test(u) && !mine.has(u)) { if (art[u].close) art[u].close(); delete art[u]; delete coming[u]; }
  parked = { key: "" }; return load(mapPics(id).concat(lookPics(save.look)));
}
const TRUCK = Object.keys(ART.truck).map((n) => "truck/" + n).concat("ui/garage", "ui/leaf");
const canvas = (w, h) => { const m = document.createElement("canvas"); m.width = Math.max(1, Math.round(w)); m.height = Math.max(1, Math.round(h)); return [m, m.getContext("2d")]; };
/* the truck pictures are big enough for the garage. Drawn small they would flicker, so smaller copies are kept: each half the size of the one before */
const halves = new WeakMap();
function near2(c, im, s) { // the copy that fits; s = pixels a metre in the picture
  const t = c.getTransform(); let q = s / Math.max(1, Math.hypot(t.a, t.b)), i = im; if (!(q > 1.7)) return im;
  for (let n = 0; q > 1.7 && n < 4; n++, q /= 2) { let h = halves.get(i); if (!h) { const [m, g2] = canvas(Math.ceil(i.width / 2), Math.ceil(i.height / 2)); g2.imageSmoothingQuality = "high"; g2.drawImage(i, 0, 0, i.width / 2, i.height / 2); h = m; h.half = (i.half || 1) * 2; halves.set(i, h); } i = h; }
  return i;
}
/* one piece of the truck; (x, y) is where its own origin goes, in metres */
function put(c, n, x, y, k = 1, ky = k, img) {
  const [w, h, ox, oy, s] = ART.truck[n], i = img || art["truck/" + n]; if (!i) return;
  const j = near2(c, i, s), f = j.half || 1; c.drawImage(j, 0, 0, w / f, h / f, x - (ox / s) * k, y - (oy / s) * ky, (w / s) * k, (h / s) * ky);
}
/* a truck in its paint: the sheet without paint, plus one grey picture per colour, each tinted and added on top */
const painted = {}, colours = (l) => itemOf("paint", l.paint).paint || itemOf("car", l.car).paint;
function tint(A, P, cols) {
  const w = A.width, h = A.height, n0 = Math.round(P.width / w), [m, c] = canvas(w, h); c.fillRect(0, 0, w, h); c.drawImage(A, 0, 0);
  cols.forEach((col, i) => { const [n, d] = canvas(w, h); d.drawImage(P, -(i % n0) * w, -Math.floor(i / n0) * h); d.globalCompositeOperation = "multiply"; d.fillStyle = col; d.fillRect(0, 0, w, h); c.globalCompositeOperation = "lighter"; c.drawImage(n, 0, 0); });
  c.globalCompositeOperation = "destination-in"; c.drawImage(A, 0, 0); return m;
}
function sheet(l) { const key = l.car + l.paint, A = art["cars/" + l.car], P = art[`cars/${l.car}-paint`]; return painted[key] || (A && P ? (painted[key] = tint(A, P, colours(l))) : null); }
const BODY = 280; // pixels a metre in the truck pictures
function body(c, l, n, x = 0, y = 0) { const s = sheet(l), [sx, sy, w, h, ox, oy] = ART.cars[l.car][n], k = 1 / BODY; if (s) { const j = near2(c, s, BODY), f = j.half || 1; c.drawImage(j, sx / f, sy / f, w / f, h / f, x - ox * k, y - oy * k, w * k, h * k); } }
function sitter(c, l, mood) { const i = art[`drivers/${l.driver}/${mood}`], [w, h, ox, oy, s] = ART.drivers[l.driver][mood]; if (i) { const j = near2(c, i, s), f = j.half || 1; c.drawImage(j, 0, 0, w / f, h / f, -ox / s, -oy / s, w / s, h / s); } }
/* wheels turn, but the sun stays where it is: the shade is a picture of its own that never turns */
const shades = {}, darks = {};
function shadeOf(k) { // light from the upper left, soft shade at the lower right, a little depth inside the rim
  if (shades[k]) return shades[k];
  const R = 128, [m, c] = canvas(256, 256), big = k !== "paddle", fill = (r, x, y, r0, r1, stops) => { const f = c.createRadialGradient(R + x, R + y, r0, R + x, R + y, r1); for (const [p, q] of stops) f.addColorStop(p, q); c.fillStyle = f; c.beginPath(); c.arc(R, R, r, 0, 7); c.fill(); };
  fill(R * 0.98, -R * 0.35, -R * 0.45, R * 0.5, R * 1.5, [[0, "#0a1c2c00"], [0.5, "#0a1c2c28"], [1, "#07162490"]]); fill(R * 0.98, -R * 0.45, -R * 0.55, 0, R * 0.85, [[0, "#ffd9a038"], [1, "#ffd9a000"]]);
  if (big) fill(R * 0.55, R * 0.12, R * 0.16, R * 0.3, R * 0.72, [[0, "#3a203000"], [0.7, "#3a203010"], [1, "#2a183078"]]);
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
function lids(c, l, a, n) { { const [x, y] = HINGE[n]; c.save(); c.translate(x, y); c.rotate(-a); body(c, l, n); c.restore(); if (a > 0.3) { c.strokeStyle = INK; c.lineWidth = 0.055; c.lineCap = "round"; const l = n === "nose" ? 0.62 : 0.4; for (const q of [0.055, 0.025]) { c.lineWidth = q; c.strokeStyle = q > 0.04 ? INK : "#dfe7ea"; c.beginPath(); c.moveTo(x + l + 0.12, -0.24); c.lineTo(x + Math.cos(a) * l, y - Math.sin(a) * l); c.stroke(); } } } }
/* the vehicle: floor at y = 0 */
function drawCar(c, b, ws, o = {}) {
  const { fire = 0, popped = [], open = 0, boot = open, mood = "grin", sway = 0, flag = true, look: l = save.look } = o, d = b.deck;
  for (const w of ws) { c.save(); c.translate(slotX(w.i) + 0.12, 0.02 + w.len); tyre(c, w.k, w.r, w.spin + 0.3, true); c.restore(); }
  if (flag) { c.save(); c.translate(-2.06, -0.46); c.rotate(sway); put(c, "flag", 0, 0); c.restore(); }
  body(c, l, "far"); sitter(c, l, mood);
  const flaps = [["tail", boot], ["nose", open]]; for (const [n, a] of flaps) if (a > 0.3) lids(c, l, a, n);
  for (const i of [1, 4]) if (d[i]) put(c, d[i], slotX(i), -HOLD.bay - (i === 1 ? boot : open) * 0.1);
  for (const [n, a] of flaps) if (a <= 0.3) lids(c, l, a, n);
  const extra = (i, y) => { const k = d[i]; if (k && k !== "float") put(c, k === "balloon" && popped.includes(i) ? "popped" : k, slotX(i), -y); };
  for (const i of [0, 3]) if (d[i] === "float") put(c, "float", TANK.x[i], TANK.y);
  if (d[0] === "rocket") flames(c, slotX(0) - 0.42, -rocketAt(0), fire); extra(0, HOLD.bed); body(c, l, "near"); if (o.dirt && o.dirt.body) c.drawImage(o.dirt.body, -2.45, -1.62, 4.9, 2);
  if (d[3] === "rocket") flames(c, slotX(3) - 0.42, -rocketAt(3), fire); extra(3, d[3] === "rocket" ? HOLD.side : HOLD.cowl);
  for (const w of ws) put(c, w.r > 0.5 ? "archb" : "archs", slotX(w.i), 0.31);
  for (const w of ws) { const x = slotX(w.i), y = 0.15 + w.len; if (b.wheels[w.i].s) { const l = Math.max(0.24, y - 0.02); c.save(); c.beginPath(); c.rect(x - 0.4, -1, 0.8, 1 + y); c.clip(); put(c, "strut", x, 0.1, 1, 1); c.restore(); put(c, "coil", x, 0.05 + l / 2, 1, l); } }
  for (const w of ws) { c.save(); c.translate(slotX(w.i), 0.15 + w.len); tyre(c, w.k, w.r, w.spin); if (o.dirt && o.dirt.w[w.i] > 0.03) { c.rotate(w.spin); c.globalAlpha = Math.min(1, o.dirt.w[w.i]); c.drawImage(caked(o.dirt.k), -w.r * 1.04, -w.r * 1.04, w.r * 2.08, w.r * 2.08); } c.restore(); }
}
/* ---- the view behind each map: sky, sun, clouds and three rows of scenery; the light turns to evening on the way to the finish ---- */
const WIDE = 1640, FLOOR = [0.47, 0.545, 0.635], DRIFT = [3, 7, 13]; // width of a row, where each row stands (of the height), how fast it slides past
const SKY = window.SKIES;
const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const moves = Live({ art, canvas, disc, mix, INK }), clock = () => (calm.matches ? 2.6 : blow + 2.6); // the scenery moves on the clock of the drive
let backdrop = "", hazes = [];
function paintBack() { const key = [lv().world, W, H].join(); if (key === backdrop) return; backdrop = key; const k = Math.max(0.6, Math.min(1.2, H / 760)), c = moves.haze(lv().world); hazes = ["a8", "80"].map((a) => { const f = g.createLinearGradient(0, -170 * k, 0, 15 * k); f.addColorStop(0, c + "00"); f.addColorStop(0.8, c + a); f.addColorStop(1, c + a); return f; }); }
const far = () => (mode === "drive" || mode === "end" ? Math.max(0, Math.min(1, (car.x - START) / (lv().finish - START))) : 0);
const dusk = () => { const k = Math.max(0, Math.min(1, (far() - 0.35) / 0.6)); return k * k * (3 - 2 * k); };
function back() {
  let floor = 0; const id = lv().world, e = dusk(), t = clock(), k = Math.max(0.6, Math.min(1.2, H / 760)), base = mode === "garage" ? ground(lv(), START) + 1 : cam0, drop = Math.max(-0.05 * H, Math.min(0.16 * H, (cam.y - base) * 5)), low = H <= W ? 0 : mode === "garage" ? 0.06 : 0.13;
  moves.sky(g, id, W, H, k, e, cam.x * S, drop, t); moves.birds(g, id, W, H, k, cam.x, drop, t);
  ART.rows[id].forEach(([h, line, col], q) => {
    const im = art[`${id}/r${q}`], z = (WIDE / 2048) * k, w = WIDE * k, y = H * (FLOOR[q] + low) + drop * (0.6 + q * 0.25), o = -((((cam.x * DRIFT[q] * k + q * 310) % w) + w) % w);
    g.fillStyle = col; g.fillRect(0, y + (h - line) * z - 2, W, H); if (im) for (let x = o; x < W; x += w) g.drawImage(im, x, y - line * z, w + 0.7, h * z);
    for (let x = o - w; x < W + w; x += w) moves.row(g, id, q, x, y, z, w, W, t);
    if (q < 2) { g.save(); g.translate(0, y); g.fillStyle = hazes[q]; g.fillRect(0, -170 * k, W, 185 * k); g.restore(); } // the mist between one row and the next
    if (q === 1) moves.shafts(g, id, W, H, k, cam.x * S, t); floor = y;
  });
  moves.air(g, id, W, H, k, cam.x * S, cam.y * S, t, floor); if (mode !== "garage") moves.over(g, id, W, H, k, cam.x * S, t);
}
const px = (x) => W / 2 + (x - cam.x) * S, py = (y) => H / 2 - (y - cam.y) * S;
/* what the ground is made of, top to bottom, for the bits that move and the small map */
const SOIL = {"river":["#4db383","#22606a","#0f2f42"],"rocks":["#e8a35c","#9c4f4c","#4c2438"],"ice":["#d5e4fb","#7f9ade","#37457f"],"tunnel":["#c28a4e","#6a4a48","#2c2130"],"mud":["#7fa84c","#4b5f48","#212f30"],"beach":["#f6cf8e","#d28a72","#5f3a58"],"wind":["#e0b84e","#9a7a62","#43365a"],"gap":["#f0904e","#b04a4e","#4c2040"],"wall":["#8fc8a0","#5d6ea8","#282e5c"],"volcano":["#8d6c8c","#54406a","#221a34"]};
/* soft ground is mud, sand, snow or ash: its dark and light side */
const SOFT = { mud: ["#4f4038", "#7d6450"], sand: ["#edbf7c", "#fbe0a8"], snow: ["#e6eefc", "#ffffff"], ash: ["#3d3450", "#665a7c"] }, softOf = (w) => SOFT[{ beach: "sand", gap: "sand", ice: "snow", wall: "snow", volcano: "ash" }[w] || "mud"];
/* what a weak bridge is made of: planks, or a thin crust of ice or rock. [what lies below, shards] */
const FRAIL = { ice: ["#40639a", ["#eefaff", "#a7dcf2"], "#2a5d8c"], volcano: ["#ff7d1f", ["#8a7f93", "#5b5268"], "#ffb03a"] }, WOOD = ["#4a2c1a", ["#b57b43", "#8f5a30"], "#4a2c1a"], frail = (L) => FRAIL[L.world] || WOOD;
function tiles() { const id = lv().id; for (const [n, x, z, w, h] of ART.maps[id]) { const X = px(x), Y = py(z), k = S / PPM; if (X > W || X + w * k < 0 || Y > H || Y + h * k < 0) continue; const im = art[id + "/" + n]; if (im) g.drawImage(im, X, Y, w * k, h * k); } }
function evening() { const e = dusk(); if (e > 0) { g.globalCompositeOperation = "multiply"; g.globalAlpha = e * 0.55; g.fillStyle = SKY[lv().world].tint; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } }
/* the ground without boulders; over a gap it is level with the lower edge */
const gaps = (L) => L.gaps || (L.gaps = [...(L.pit || []), ...(L.thin || [])].map(([a, b]) => [a, b]).sort((p, q) => p[0] - q[0]).reduce((r, g) => { const e = r[r.length - 1]; if (e && g[0] <= e[1] + 0.5) e[1] = Math.max(e[1], g[1]); else r.push(g); return r; }, [])); // pits and bridges that touch count as one
const bed = (L, x) => { for (const [a, b] of gaps(L)) if (x > a && x < b) return Math.min(lid(L, a - 0.4), lid(L, b + 0.4)); return lid(L, x); };
/* a weak bridge is part of the ground picture. Once it bends, that strip is left out of the picture and put back plank by plank, where the physics says each one is */
const loose = () => (mode !== "garage" && car && car.L === lv() && car.deck || []).filter((D) => D.off || D.planks.some((p) => Math.abs(p.r.y - D.y) > 0.004)), rim = (D) => (D.hard ? [0.62, 0.86] : [1.35, 0.58]);
function slab(x0, x1, hi, lo, put) { // the part of the ground pictures between x0 and x1, from hi down to lo, handed to put in metres
  for (const [n, x, z, w, h] of ART.maps[lv().id]) { const im = art[lv().id + "/" + n], a = Math.max(x0, x), b = Math.min(x1, x + w / PPM), t = Math.min(hi, z), d = Math.max(lo, z - h / PPM); if (im && b - a > 0.005 && t > d) put(im, (a - x) * PPM, (z - t) * PPM, (b - a) * PPM, (t - d) * PPM, a, t, b - a, t - d); }
}
function land() {
  const list = loose(); if (!list.length) return tiles(); const z = g.getTransform().a, snap = (v) => Math.round(v * z) / z;
  g.save(); g.beginPath(); g.rect(-9, -9, W + 18, H + 18); for (const D of list) { const [u, d] = rim(D), X = snap(px(D.a)), Y = snap(py(D.y + u)); g.rect(X, Y, snap(px(D.b)) - X, snap(py(D.y - d)) - Y); } g.clip("evenodd"); tiles(); g.restore();
  for (const D of list) { const [, d] = rim(D), low = D.y - d, from = D.hard ? D.y - 1.3 : low - 0.02, top = py(D.y + 0.2), end = snap(py(low)), wave = (x) => py(D.y + 0.06 + 0.05 * Math.sin(x * 1.1) + 0.03 * Math.sin(x * 2.7 + 1)), edge = () => { for (let x = D.a; x < D.b; x += 0.25) g.lineTo(px(x), wave(x)); g.lineTo(px(D.b), wave(D.b)); };
    g.save(); g.beginPath(); edge(); g.lineTo(px(D.b), end + 0.6); g.lineTo(px(D.a), end + 0.6); g.closePath(); g.clip(); slab(D.a, D.b, from, from - 0.1, (im, sx, sy, sw, sh, x, t, w) => g.drawImage(im, sx, sy, sw, sh, px(x), top, w * S, end - top + 0.6)); g.restore(); } // what lies behind it
}
function planks() {
  const list = loose(); for (const D of list) { const [u, d] = rim(D);
    for (const { l, r, i } of D.planks) { const x0 = D.a + D.dx * i, k = (r.y - l.y) / D.dx; if (Math.abs(x0 - cam.x) > W / 2 / S + 2) continue; g.save(); g.transform(1, -k, 0, 1, px(x0), py(l.y)); slab(x0, x0 + D.dx, D.y + u, D.y - d, (im, sx, sy, sw, sh, x, t, w, h) => g.drawImage(im, sx, sy, sw, sh, (x - x0) * S, (D.y - t) * S, w * S + 0.5, h * S)); g.restore();
      for (const [q, e] of [[l, 0], [r, 1]]) if (q.cut) splinter(D, x0 + e * D.dx, q.y, e ? -1 : 1, i); }
  }
  if (mode === "garage" || !car || car.L !== lv()) return; for (const D of car.deck || []) for (const q of D.planks.slice(1).map((p) => p.l)) if (q.d > 0.06 && !q.cut) crack(D, q.x, q.y, Math.min(1, q.d), q.i);
}
const zag = (x, y, pts, w, col) => { g.strokeStyle = col; g.lineWidth = w * S; g.lineCap = g.lineJoin = "round"; g.beginPath(); pts.forEach(([u, v]) => g.lineTo(px(x + u), py(y + v))); g.stroke(); };
function crack(D, x, y, n, i) { // it stays at the joint that is giving way, and grows with the harm done to it
  const s = i % 2 ? 1 : -1, hi = D.hard ? 0.5 : 0.34, lo = D.hard ? -0.24 : -0.5, at = [[0, hi], [0.1, hi * 0.5], [-0.05, hi * 0.2], [0.09, lo * 0.3], [-0.03, lo * 0.7], [0.05, lo]].map(([u, v]) => [u * s, v]), m = Math.max(2, Math.ceil(n * 6)); zag(x, y, at.slice(0, m), 0.035 + 0.05 * n, frail(D.hard ? lv() : {})[2]);
  if (n > 0.35) zag(x, y, [[0.1 * s, hi * 0.5], [0.28 * s, hi * 0.62], [0.28 * s + 0.3 * s * n, hi * 0.35]], 0.035, frail(D.hard ? lv() : {})[2]); if (n > 0.6) zag(x, y, [[-0.05 * s, hi * 0.2], [-0.24 * s, 0], [-0.24 * s - 0.25 * s * n, hi * 0.1]], 0.035, frail(D.hard ? lv() : {})[2]);
}
function splinter(D, x, y, s, i) { const [hi, lo] = D.hard ? [0.5, -0.26] : [0.34, -0.52], n = 6, pts = [[-0.04 * s, hi]]; for (let k = 0; k <= n; k++) pts.push([s * (k % 2 ? -0.13 - 0.05 * ((i + k) % 3) : 0.03), hi + ((lo - hi) * k) / n]); pts.push([-0.04 * s, lo]); const P = pts.map(([u, v]) => [px(x + u), py(y + v)]); inked(g, P, D.hard ? frail(lv())[1][1] : "#c98d4f", 0.045 * S); }
const gusty = (L) => (L.wind && L.wind[0] ? -0.006 * L.wind[0][2] * (1 + 0.3 * Math.sin(clock() * 2.1)) : 0);
function hill() {
  const L = lv(), E = SOIL[L.world], x0 = cam.x - W / 2 / S - 1, x1 = cam.x + W / 2 / S + 1, st = Math.max(0.2, 8 / S), deep = L.pit || L.thin ? 11.7 : 8.9; sea(L); moves.plants(g, L, px, py, S, cam.x, W / 2 / S, clock(), gusty(L)); land(); mire(L);
  if (py(lid(L, cam.x) - deep) < H + 40 * S) { g.fillStyle = E[2]; g.beginPath(); g.moveTo(px(x0), H + 9); for (let x = x0; x <= x1 + st; x += st) g.lineTo(px(x), py(bed(L, x) - deep + 0.5)); g.lineTo(px(x1) + 9, H + 9); g.fill(); } // below the pictures the rock is plain
  for (const [x, z, r] of (ART.steam || {})[L.id] || []) if (Math.abs(x - cam.x) < W / 2 / S + 2) { g.save(); g.translate(px(x), py(z)); moves.steam(g, L.world, S * r, clock(), Math.round(x)); g.restore(); }
  sagging(); planks(); evening(); gates("far"); cracks(); props(); drawCoins();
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
      spot(o.x, bare(L, o.x), () => { g.transform(1, -(bare(L, o.x + o.len) - bare(L, o.x)) / o.len, 0, 1, 0, 0); if (!o.curve) return put(g, "ramp", 0, 0, o.len / 3.4, o.h); swoopPic(g, o); });
    }
    if (o.t === "seesaw") { spot(o.x, bare(L, o.x) + o.h, () => { g.rotate(-Math.atan(q.t)); put(g, "beam", 0, 0); }); spot(o.x, bare(L, o.x), () => put(g, "pivot", 0, 0, 1, o.h)); }
    if (o.t === "gate") spot(o.x, bare(L, o.x), () => { const y = armAt(o, q) + (shaky(o, car.t) && !calm.matches ? 0.05 * Math.sin(car.t * 70) : 0); put(g, "post", 0, 0); for (const [w, c] of [[0.09, INK], [0.045, "#dfe7ea"]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const x of [0.12, 0.4]) { g.moveTo(x, -4.55); g.lineTo(x, -y - 1.36); } g.stroke(); } put(g, "slab", 0, -y); });
  });
}
function roadSign(L, x) { // round, with the weight on it
  spot(x, bare(L, x) + 0.55, () => { g.lineCap = "round"; for (const [w, c] of [[0.15, INK], [0.08, "#8fa6b8"]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -1.5); g.stroke(); }
    disc(g, 0, -2, 0.62, INK); disc(g, 0, -2, 0.57, L.most ? "#e23a1f" : "#fff7e5"); disc(g, 0, -2, L.most ? 0.43 : 0.5, L.most ? "#fff" : "#1f78dc"); g.fillStyle = L.most ? INK : "#fff"; g.font = '400 0.46px Paytone,sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tons(L.most || L.least), 0, -1.97); });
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
  for (const D of c.deck || []) { // creaks while a crack grows, and a bang with splinters where a joint lets go
    const worst = D.planks.reduce((m, p) => (p.l.d > m.d ? p.l : m), { d: 0 }), last = D.heard || 0; if (worst.d > last + 0.2 && !D.off) { D.heard = worst.d; say("creak"); for (let i = 0; i < 3; i++) chip(worst.x + (Math.random() - 0.5) * 0.5, worst.y - 0.3, (Math.random() - 0.5) * 1.5, -0.3, 0.5), (bits[bits.length - 1].h = D.hard); }
    for (const [x, y] of D.news.splice(0)) { say("crash", 0.8); for (let i = 0; i < 9; i++) chip(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 5, 1 + Math.random() * 3, 0.5 + Math.random() * 0.5), (bits[bits.length - 1].h = D.hard); }
  }
  if (c.deck) return;
  const q = weak(L, c.x), load = q ? weight(c.s) / q[2] : 0, to = !q || frail(L) !== WOOD ? 0 : 0.1 * Math.min(1, load) + (c.crack && load > 1 ? 0.9 * Math.min(1, c.crack / GIVE) : 0); if (q) hung = q; sag += (to - sag) * (1 - Math.exp(-dt * 9));
  if (q && load > 1 && c.crack && !c.over) { if (!crumb) say("creak"); crumb += dt; if (crumb % 0.11 < dt) chip(c.x + (Math.random() - 0.5) * 3.4, bare(L, c.x) - 0.35, (Math.random() - 0.5) * 1.5, -0.5, 0.6); if (crumb % 0.4 < dt && crumb > 0.3) say("creak"); }
}
function drawBits() { const L = car.L; for (const p of bits) { const k = p.k * Math.min(1, (1.7 - p.t) * 3); if (p.h || (p.h === undefined && frail(L) !== WOOD && weak(L, p.x))) { g.save(); g.translate(px(p.x), py(p.y)); g.rotate(p.a); inked(g, [[-0.2, -0.12], [0.08, -0.2], [0.2, 0.02], [0.02, 0.16]].map((q) => q.map((z) => z * k * S * 1.4)), frail(L)[1][p.c], 0.04 * S); g.restore(); } else spot(p.x, p.y, () => { g.rotate(p.a); put(g, "plank", 0, 0, k); }); } }
/* a weak bridge of planks hangs down under the truck: the picture of it is pulled down a little, most where the truck is. Ice and crust are stiff: they only crack */
let sag = 0, hung = null, band = null;
const weak = (L, x) => (L.thin || []).find(([a, b]) => x > a && x < b);
const dip = (x) => { if (car.deck || sag < 0.004 || !hung) return 0; const [a, b] = hung, m = Math.max(a + 1.5, Math.min(b - 1.5, car.x)); return x <= a || x >= b ? 0 : sag * Math.min(1, Math.max(0, car.x - a) / 1.5, Math.max(0, b - car.x) / 1.5) * Math.sin((Math.PI / 2) * (x < m ? (x - a) / (m - a) : (b - x) / (b - m))); };
function sagging() {
  if (sag < 0.004 || !hung || !car || car.deck || mode === "garage") return; const L = lv(), [a, b] = hung, z = g.getTransform().a, X0 = Math.max(0, Math.floor(px(a))), X1 = Math.min(W, Math.ceil(px(b))), y = bare(L, (a + b) / 2), T = Math.max(0, py(y + 1.3)), M = py(y + 0.1), B = Math.min(H, py(y - 1.4)); if (X1 - X0 < 4 || M <= T || B <= M) return;
  band = band || document.createElement("canvas"); const w = Math.round((X1 - X0) * z), h = Math.round((B - T) * z); if (band.width < w || band.height < h) { band.width = w; band.height = h; } const c = band.getContext("2d"); c.clearRect(0, 0, w, h); c.drawImage(view, X0 * z, T * z, w, h, 0, 0, w, h);
  const st = 3; for (let x = X0; x < X1; x += st) { const d = dip(cam.x + (x + st / 2 - W / 2) / S) * S; if (d < 0.3) continue; const e = Math.min(st, X1 - x); g.drawImage(band, (x - X0) * z, 0, e * z, (M - T) * z, x, T, e + 0.4, M - T + d); g.drawImage(band, (x - X0) * z, (M - T) * z, e * z, (B - M) * z, x, M + d, e + 0.4, Math.max(1, B - M - d)); }
}
function gates(side) { for (const [n, x] of [["start", START - 4.2], ["finish", lv().finish]]) { if (mode === "garage" && n === "start") continue; const X = px(x); if (X < -3 * S || X > W + 3 * S) continue; g.save(); g.translate(X, py(ground(lv(), x))); g.scale(S, S); put(g, n + "-" + side, 0, 0); g.restore(); } }
/* only the ground below the track is painted again, so sunk wheels and a truck that falls through disappear behind it */
function cover(a, b, off, d) { const at0 = (x) => bare(lv(), x); a = Math.max(a, cam.x - W / 2 / S - 1); b = Math.min(b, cam.x + W / 2 / S + 1); if (a >= b) return; g.save(); g.beginPath(); const n = Math.ceil((b - a) / 0.2), z = g.getTransform().a, at = (i) => a + ((b - a) * i) / n, X = (i) => (i % n ? px(at(i)) : Math.round(px(at(i)) * z) / z); /* its sides on whole pixels, or they show as a thin line */ for (let i = 0; i <= n; i++) g.lineTo(X(i), py(at0(at(i)) + off(at(i)))); for (let i = n; i >= 0; i--) g.lineTo(X(i), py(at0(at(i)) - d)); g.closePath(); g.clip(); tiles(); evening(); g.restore(); }
function cracks() {
  const L = lv(); if (!L.thin || !car || car.deck || mode === "garage" || !(car.crack > 0)) return; const n = Math.min(1, car.crack / GIVE), X = car.x, y = ground(L, X) - dip(X);
  g.strokeStyle = frail(L)[2]; g.lineCap = g.lineJoin = "round"; const zig = (x0, y0, dx, dy, k, w) => { g.lineWidth = w * S; g.beginPath(); g.moveTo(px(x0), py(y0)); const m = 7; for (let i = 1; i <= m; i++) { const t = i / m, o = (i % 2 ? 1 : -1) * (0.05 + 0.05 * Math.abs(Math.sin(i * 3.1 + k))); g.lineTo(px(x0 + dx * t + o * 0.6), py(y0 + dy * t + o)); } g.stroke(); };
  for (const q of [-1, 1]) { zig(X, y + 0.05, q * 3.6 * n, 0.12, q, 0.06); [[0.5, 0.42], [1.2, -0.36], [1.9, 0.44], [2.7, -0.3]].forEach(([u, v], i) => { const k = Math.max(0, Math.min(1, n * 4 - i)); if (k) zig(X + q * u * Math.min(1, n * 1.2), y + 0.07, q * 0.8 * k, v * k, i + q, 0.035); }); }
}
const BLOWN = { wind: ["#a9b83f", "#ff8a1c", 0.16, 0.07], ice: ["#ffffff", "#ffffff", 0.09, 0.09], gap: ["#d99a5c", "#c4512f", 0.1, 0.06], beach: ["#7dbb4a", "#f3d794", 0.14, 0.06], volcano: ["#8a7f93", "#ff9a2e", 0.08, 0.06] }; // what the wind carries
/* what lies in front of the truck */
function front() {
  const L = lv(), now = mode === "drive" || mode === "end" ? car.t : 1, live = mode === "drive" || mode === "end";
  softly(L, live);
  if (live) for (const w of splat) disc(g, px(w.x), py(w.y), w.r * S, w.c);
  for (const [a, b] of L.thin || []) if (live && !car.deck && car.over === "ice") {
    const y = ground(L, car.x); cover(a - 1, b + 1, () => 0.02, 0.62); inked(g, Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 1 : 0.76 + 0.1 * Math.sin(i * 5); return [px(car.x + 2.9 * r * Math.cos(a)), py(y + 0.2 + 0.42 * r * Math.sin(a))]; }), frail(L)[0], 0.05 * S);
    for (let i = 0; i < 9; i++) { const u = (i - 4) * 0.62, v = 3.4 + (i % 3) * 1.2, t = fell, q = 0.2 + (i % 4) * 0.07; g.save(); g.translate(px(car.x + u * (1 + t * 0.7)), py(y + 0.3 + v * t - 13 * t * t)); g.rotate(i + t * (i % 2 ? 5 : -5)); inked(g, [[-q, -q * 0.6], [q * 0.4, -q], [q, q * 0.1], [q * 0.1, q * 0.8]].map((p) => p.map((z) => z * S)), frail(L)[1][i % 2], 0.045 * S); g.restore(); }
  }
  waters(L, now, live); if (live && damp) flying(false);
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
/* ---- water and soft ground: wet.js says how they move, this draws them ---- */
const wets = Wet(Hill); let damp = null; const cakes = {};
const EARTH = { ...Object.fromEntries(Object.entries(SOFT)), ice: ["#cfe6fb", "#ffffff"] }, rimOf = (k) => (k === "snow" ? "#7f9cc6" : k === "ice" ? "#8ea8d6" : mix(EARTH[k][0], INK, 0.62));
function caked(k) { // mud stuck to a tyre
  if (cakes[k]) return cakes[k]; const [m, c] = canvas(128, 128); for (const [n, q, col] of [[30, 1, rimOf(k)], [30, 0.72, EARTH[k][0]], [13, 0.4, EARTH[k][1]]]) for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.3 * Math.sin(i * 7), d = 64 * (0.72 + 0.16 * Math.abs(Math.sin(i * 3.7))); disc(c, 64 + d * Math.cos(a), 64 + d * Math.sin(a), q * (5 + 5 * Math.abs(Math.sin(i * 5.3))), col); } return (cakes[k] = m);
}
function moist(dt) {
  const c = car, L = c.L; if (!damp || damp.L !== L) { damp = wets.make(L); damp.coat = { w: [], k: damp.kind, body: null, n: 0 }; } const W = damp, C = W.coat; if (!L.water && !L.mud && !L.ice) return;
  const B = [], cs = Math.cos(c.a), sn = Math.sin(c.a), put2 = (lx, ly, r, more) => B.push({ x: c.x + lx * cs - ly * sn, y: c.y + lx * sn + ly * cs, r, ...more });
  if (junk) { for (const t of junk.parts) { const [x, y] = wrecks.mid(t); B.push({ x, y, r: t.r || 0.25, sv: 0 }); } junk.cells.forEach((q, i) => { if (i % 2 === 0) B.push({ x: (q[0].x + q[2].x) / 2, y: (q[0].y + q[2].y) / 2, r: 0.28, sv: 0 }); }); }
  else { for (const w of c.ws) put2(w.lx, w.ly - w.len, w.r, { wheel: 1, sv: w.sv || 0, i: w.i }); for (const u of [-1.7, -0.6, 0.6, 1.7]) put2(u - c.s.x, 0.12 - c.s.y, 0.3, { sv: 0 }); }
  wets.run(W, dt, B, c);
  for (const b of B) if (b.wheel) { C.w[b.i] = Math.max(0, Math.min(1, (C.w[b.i] || 0) + (b.mud || 0) - dt * (b.inw > 0.2 && W.wet ? 1.2 : 0.035))); }
  if (W.wet > 0.3 && C.body) { C.wash = (C.wash || 0) + dt; if (C.wash > 0.1) { C.wash = 0; const q = C.body.getContext("2d"); q.save(); q.globalCompositeOperation = "destination-out"; q.fillStyle = "#0003"; q.fillRect(0, 120, 490, 80); q.restore(); } }
  for (const [i] of W.dirt.splice(0)) { // a lump that hit the bodywork stays there
    if (junk || C.n > 150) break; C.n++; const k = W.kind, K = 100; if (!C.body) { C.body = canvas(490, 200)[0]; const [m, q] = canvas(490, 200); q.scale(K, K); q.translate(2.45, 1.62); body(q, save.look, "near"); for (const w of c.ws) put(q, w.r > 0.5 ? "archb" : "archs", slotX(w.i), 0.31); C.mask = m; }
    const q = C.body.getContext("2d"), R = Math.random, x = (slotX(i) + 2.45 - 0.15 - R() * 1.3 + (R() < 0.3 ? 0.9 * R() : 0)) * K, y = (1.62 + 0.3 - R() * R() * 1.15) * K, z = 4.5 + 10 * R() * R(); for (const [e, col] of [[1.8, rimOf(k)], [0, EARTH[k][0]]]) { disc(q, x, y, z + e, col); disc(q, x + z, y - z * 0.5, z * 0.5 + e, col); disc(q, x - z * 0.9, y + z * 0.6, z * 0.4 + e, col); } disc(q, x - z * 0.25, y - z * 0.3, z * 0.35, EARTH[k][1]);
    q.globalCompositeOperation = "destination-in"; q.drawImage(C.mask, 0, 0); q.globalCompositeOperation = "source-over"; }
  for (const [x, y, vx, vy, r, k] of W.puffs.splice(0)) if (puffs.length < 90) puffs.push({ x, y, vx, vy, r, t: 0, life: 0.5 + Math.random() * 0.5, n: Math.floor(Math.random() * 3), d: k === "snow" ? 0 : k === "ash" ? 2 : 1 });
}
const deepAt = (p) => (p.z === undefined ? 0 : (p.z - wets.LANE) * wets.TILT), seen = (x, m = 1) => Math.abs(x - cam.x) < W / 2 / S + m;
function gobs(list, col, ink, e = 0.02) { // many round things as one shape with one outline, stretched the way they fly
  for (const [q, c] of [[e, ink], [0, col]]) { g.fillStyle = c; g.beginPath(); for (const p of list) { const v = Math.hypot(p.vx, p.vy), l = 1 + Math.min(0.9, v * 0.11), r = p.r * (p.z === undefined ? 1 : 0.8) * Math.min(1, 0.5 + p.t * 6), a = -Math.atan2(p.vy, p.vx), X = px(p.x), Y = py(p.y + deepAt(p)), A = (r * l + q) * S; g.moveTo(X + A * Math.cos(a), Y + A * Math.sin(a)); g.ellipse(X, Y, A, (r / Math.sqrt(l) + q) * S, a, 0, 7); } g.fill(); }
}
function flying(far) {
  const D = damp.drops.filter((p) => p.far === far && seen(p.x)), M = damp.lumps.filter((p) => p.far === far && seen(p.x)); if (D.length) { gobs(D, far ? "#bdebf3" : "#e6fafd", "#2a86a6", 0.013); g.fillStyle = "#ffffff"; for (const p of D) if (p.r > 0.07) { g.beginPath(); g.arc(px(p.x) - p.r * 0.3 * S, py(p.y + deepAt(p)) - p.r * 0.3 * S, p.r * 0.35 * S, 0, 7); g.fill(); } }
  for (const c of [0, 1]) for (const k of new Set(M.map((p) => p.k))) { const q = M.filter((p) => p.c === c && p.k === k); if (q.length) gobs(q, EARTH[k][c], rimOf(k), k === "ice" ? 0.012 : 0.018); }
}
function marked() { // wet tracks, scratches in the ice and lumps lying about
  const L = lv(), D = wets.D; for (const [i, m] of damp.marks) { const x = i * D; if (!seen(x)) continue; const y = (u) => py(bare(L, u) - 0.03); if (m.k === "wet") { g.strokeStyle = `rgba(40,30,60,${(0.34 * m.s * Math.min(1, 5 - damp.t + m.t)).toFixed(2)})`; g.lineWidth = 0.11 * S; } else { g.strokeStyle = `rgba(255,255,255,${(0.35 + 0.6 * m.s).toFixed(2)})`; g.lineWidth = (0.016 + 0.022 * m.s) * S; } g.lineCap = "butt"; g.beginPath(); g.moveTo(px(x - D * 0.55), y(x - D * 0.55)); g.lineTo(px(x + D * 0.55), y(x + D * 0.55)); if (m.k === "ice") { g.moveTo(px(x - D * 0.55), y(x - D * 0.55) - 0.15 * S); g.lineTo(px(x + D * 0.55), y(x + D * 0.55) - 0.15 * S); } g.stroke(); }
  for (const p of damp.spots) if (seen(p.x)) { const X = px(p.x), Y = py(bare(L, p.x) + p.r * 0.1), r = p.r * S; g.fillStyle = rimOf(p.k); g.beginPath(); g.ellipse(X, Y, r * 1.5 + 0.022 * S, r * 0.75 + 0.022 * S, 0, 0, 7); g.fill(); g.fillStyle = EARTH[p.k][p.c]; g.beginPath(); g.ellipse(X, Y, r * 1.5, r * 0.75, 0, 0, 7); g.fill(); }
}
/* mud, sand, snow and ash are one surface too, in the very colour of the painted patch, so there is no edge between them:
   mire() draws the rows behind the truck, softly() those in front of it, which hide the part of a wheel that has sunk in */
const MIRE = { mud: ["#4f4038", "#3c302d", "#2a2228", "#7d6450", "#b8977a"], sand: ["#edbf7c", "#d6a062", "#a87048", "#fbe0a8", "#fff2cc"], snow: ["#eef4ff", "#c6d4f6", "#8a9fda", "#ffffff", "#ffffff"], ash: ["#3d3450", "#30283f", "#211b2e", "#665a7c", "#8a7c9e"] };
const LOW = -0.2, rowAt = (j) => LOW + (j * 0.56) / (wets.ROWS - 1); // where a row lies in the picture, above or below the line the wheels roll on
ART.maps.logroad.push(...[["s0",28.4,0.486,576,92],["s1",50.4,2.057,656,92]]); // the stones in the mud, on their own
function mired(L, live) { return live && damp && damp.L === L ? damp : (mired.still && mired.still.L === L ? mired.still : (mired.still = wets.make(L))); }
function ploughed(L, live, from, to, near) {
  const M = mired(L, live), C0 = MIRE[M.kind], K = wets.KIND[M.kind], D = wets.D, e9 = near ? dusk() * 0.55 : 0, C = C0.map((c) => (e9 > 0 ? multiplied(c, SKY[L.world].tint, e9) : c)), R = wets.ROWS, zero = -LOW / 0.56 * (R - 1);
  for (const q of M.soft) {
    const i0 = Math.max(0, Math.floor((cam.x - W / 2 / S - 1 - q.a) / D)), i1 = Math.min(q.n - 1, Math.ceil((cam.x + W / 2 / S + 1 - q.a) / D)); if (i0 >= i1) continue;
    const X = (i) => px(q.a + i * D), ease = (j) => (j <= zero ? j / zero : Math.max(0, 1 - ((j - zero) / (R - 1 - zero)) ** 2)), top = (i, j) => q.g[i] + rowAt(j) + q.e[i] * K.deep * ease(j) * (j <= zero ? 1 : 1) + (q.d[i + j * q.n] < 0 ? 0.36 : 1) * q.d[i + j * q.n] * Math.min(1, 0.25 + j / 3) + 0.008 * Math.sin(i * 0.8 + j * 2.1), Y = (i, j) => py(top(i, j)), ok = (i, j) => q.e[i] > 0.3 + 0.6 * Math.abs(Math.sin(j * 2.9 + 1.3)), runs = (j, test, min, f) => { let s = null; for (let i = i0; i <= i1 + 1; i++) { const on = i <= i1 && ok(i, j) && test(i); if (on && s === null) s = i; else if (!on && s !== null) { if (i - s >= min) f(s, i - 1); s = null; } } };
    const lens = (j, s, m, w, dy) => { g.moveTo(X(s), Y(s, j) + dy * S); for (let i = s; i <= m; i++) g.lineTo(X(i), Y(i, j) + (dy - w * Math.sin((Math.PI * (i - s + 0.5)) / (m - s + 1)) * 0.5) * S); for (let i = m; i >= s; i--) g.lineTo(X(i), Y(i, j) + (dy + w * Math.sin((Math.PI * (i - s + 0.5)) / (m - s + 1)) * 0.5) * S); }, d = (i, j) => q.d[i + j * q.n], dz = 0.56 / (R - 1);
    if (near) cover(q.a, q.b, () => LOW + 0.012, 0.6); // what has sunk below the edge is behind the ground
    for (let j = from; j >= to; j--) {
      const floor = (i) => py(Math.max(q.g[i] + LOW, top(i, Math.max(0, j - 1)) - 0.1)); g.fillStyle = C[0]; runs(j, () => true, 2, (s, m) => { g.beginPath(); for (let i = s; i <= m; i++) g.lineTo(X(i), Y(i, j)); for (let i = m; i >= s; i--) g.lineTo(X(i), floor(i)); g.fill(); });
      const strip = (test, col, hi, lo) => { g.fillStyle = col; runs(j, test, 2, (s, m) => { g.beginPath(); for (let i = s; i <= m; i++) g.lineTo(X(i), Y(i, j) - hi * S); for (let i = m; i >= s; i--) g.lineTo(X(i), Y(i, j) + lo * S); g.fill(); }); };
      strip((i) => d(i, j) < -0.045, C[1], 0, dz * 1.5); // the floor of a rut
      if (j < R - 1) { g.fillStyle = C[2]; g.beginPath(); runs(j, (i) => d(i, j) < -0.04 && d(i, j + 1) - d(i, j) > 0.075, 2, (s, m) => lens(j, s, m, 0.05, -0.012)); g.fill(); } // its far wall, in the shade
      g.fillStyle = C[3]; g.beginPath(); runs(j, (i) => d(i, j) > 0.045, 2, (s, m) => lens(j, s, m, 0.06, 0.012)); g.fill(); g.fillStyle = C[4]; g.beginPath(); runs(j, (i) => d(i, j) > 0.1, 2, (s, m) => lens(j, s, m, 0.026, 0)); g.fill(); // what was pushed up catches the light
      if (j === 3 || j === 8) { g.strokeStyle = C[2]; g.lineWidth = 0.022 * S; g.lineCap = "round"; g.beginPath(); runs(j, (i) => d(i, j) > 0.02 && d(i, j + 1) < -0.06, 2, (s, m) => { g.moveTo(X(s), Y(s, j)); for (let i = s + 1; i <= m; i++) g.lineTo(X(i), Y(i, j)); }); g.stroke(); } // the lip of the rut
      g.fillStyle = C[2]; g.beginPath(); for (let i = i0; i <= i1; i++) if (d(i, j) < -0.07 && d(i, j + (j < R - 1 ? 1 : 0)) < -0.07 && i % 2 === 0) { const x = X(i), y = Y(i, j); g.moveTo(x - 0.05 * S, y); g.lineTo(x + 0.02 * S, y); g.lineTo(x + 0.05 * S, y + 0.05 * S); g.lineTo(x - 0.02 * S, y + 0.05 * S); } g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1; // the print of the tread
      if (j % 3 === 1) { g.fillStyle = C[M.kind === "snow" ? 1 : 3]; g.beginPath(); for (let i = Math.floor(i0 / 17) * 17 + ((j * 7) % 17); i < i1 - 8; i += 17) if (i >= i0 && ok(i, j) && ok(i + 7, j) && Math.abs(d(i + 2, j)) < 0.02 && Math.abs(d(i + 6, j)) < 0.02) lens(j, i, i + 5 + (i % 3), 0.022, 0.01); g.fill(); } // the streaks the picture has
    }
    if (!near) continue; for (const b of M.bubbles) if (b.m === q && seen(b.x)) { const u = Math.min(1, b.t / 0.8), i = Math.max(0, Math.min(q.n - 1, Math.round((b.x - q.a) / D))), r = b.r * (0.3 + 0.7 * u) * S, y = Y(i, 2); g.fillStyle = C[3]; g.strokeStyle = C[2]; g.lineWidth = 0.022 * S; g.beginPath(); g.ellipse(px(b.x), y, r, r * 0.8, 0, Math.PI, 0); g.fill(); g.stroke(); disc(g, px(b.x) - r * 0.35, y - r * 0.4, r * 0.17, C[4]); }
  }
}
function mire(L) { if (!L.mud) return; ploughed(L, mode === "drive" || mode === "end", wets.ROWS - 1, 5, false); for (const [n, x, z, w, h] of ART.maps[L.id]) if (n[0] === "s") { const im = art[L.id + "/" + n]; if (im) g.drawImage(im, px(x), py(z), (w * S) / PPM, (h * S) / PPM); } }
function softly(L, live) { if (L.mud) ploughed(L, live, 4, 0, true); }
/* the water is one surface, seen a little from above: rows from the far bank to the near edge, each drawn over the one behind it.
   sea() draws the rows behind the truck (the painted water is cut out of the ground pictures), waters() those in front of it and the cut through the water */
const SEAS = { river: ["#a4ead8", "#55c4c2", "#2f9aa6", "#25808f", "#c4f6e6", "#f4fff8"], beach: ["#9cece0", "#4fcfcb", "#2aa5b4", "#208a9e", "#c8fbf0", "#ffffff"], mud: ["#a8d4a8", "#68a890", "#43847c", "#366c69", "#d0ecbc", "#f6ffe8"], tunnel: ["#5aa8a2", "#34808a", "#255f72", "#1b4b5e", "#8fdccc", "#e8fff6"] }, SEA = {}, seaOf = (w) => { const [far, mid, near, dark, lit, foam] = SEAS[w] || SEAS.river; Object.assign(SEA, { far, mid, near, dark, lit, foam }); };
const swell = (x, z, t) => 0.045 * Math.sin(x * 0.9 + z * 0.55 + t * 1.5) + 0.032 * Math.sin(x * 1.7 - z * 1.25 - t * 2) + 0.024 * Math.sin(x * 2.3 + z * 2.3 + t * 2.6) + 0.014 * Math.sin(x * 3.9 - z * 3.7 + t * 3.6);
const multiplied = (c, t, k) => "#" + [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v * (1 - k) + ((v * parseInt(t.slice(i, i + 2), 16)) / 255) * k).toString(16).padStart(2, "0"); }).join("");
function surface(L, n, now, q, from, to, near) { // the rows from depth `from` (far) down to `to`
  const [a, b, y] = L.water[n], { LANE, TILT, DZ } = wets, t = now * (calm.matches ? 0.35 : 1), e = near ? dusk() * 0.55 : 0, tone = (c) => { return e > 0 ? multiplied(c, SKY[L.world].tint, e) : c; };
  const mine = L.world === "tunnel", x0 = Math.max(near ? a - 0.1 : mine ? a + 1.7 : a - 3, cam.x - W / 2 / S - 0.5), x1 = Math.min(near ? b + 0.1 : mine ? b + 1 : b + 3, cam.x + W / 2 / S + 0.5); if (x0 >= x1) return; const st = near ? 0.16 : 0.2, i0 = Math.floor(x0 / st), i1 = Math.ceil(x1 / st), X = (i) => px(Math.max(x0, Math.min(x1, i * st))), off = (z) => (z - LANE) * TILT;
  const rise1 = (i, z) => swell(i * st, z, t) * (0.55 + 0.45 * Math.min(1, z / 3)) + (q ? wets.level(q, i * st, z) : 0), ok = (i) => !near || ground(L, i * st) < y + 0.04, z9 = near ? DZ / 2 : 0.3, steep = near ? 1 : 1.4, brim = (i) => y + off(0) + rise1(i, 0);
  let back = null; for (let z = from; z >= to - 0.001; z -= z9) {
    const H1 = [], low = near ? 0.16 : 0.5; for (let i = i0; i <= i1; i++) H1.push(rise1(i, z)); const Y = (i) => py(y + off(z) + H1[i - i0]), far = Math.min(1, Math.max(0, z / 7.5)), runs = (test, min, draw) => { let s = null; for (let i = i0; i <= i1 + 1; i++) { const on = i <= i1 && ok(i) && test(i); if (on && s === null) s = i; else if (!on && s !== null) { if (i - s >= min) draw(s, i - 1); s = null; } } };
    const lens = (s, m, w, dy) => { g.moveTo(X(s), Y(s) + dy); for (let i = s; i <= m; i++) g.lineTo(X(i), Y(i) + dy - w * S * Math.sin((Math.PI * (i - s)) / (m - s)) * 0.5); for (let i = m; i >= s; i--) g.lineTo(X(i), Y(i) + dy + w * S * Math.sin((Math.PI * (i - s)) / (m - s)) * 0.5); };
    g.fillStyle = tone(far > 0.5 ? mix(SEA.mid, SEA.far, (far - 0.5) * 2) : mix(SEA.near, SEA.mid, far * 2)); runs(() => true, 2, (s, m) => { g.beginPath(); for (let i = s; i <= m; i++) g.lineTo(X(i), Y(i) - (z === from && !near && L.world !== "tunnel" ? 0.3 * S : 0)); if (near) for (let i = m; i >= s; i--) g.lineTo(X(i), py(brim(i))); else { g.lineTo(X(m), py(y + off(z) - low)); g.lineTo(X(s), py(y + off(z) - low)); } g.fill(); });
    const line = Math.round((8 - z) / z9); if (back) { const thin = (line % 2 ? 1.9 : 1) * steep, tip = (i) => H1[i - i0] - back[i - i0], wide = 0.6 + 0.4 * (1 - far); // where the surface leans towards us it is dark, where it leans away it catches the light
      g.fillStyle = tone(SEA.dark); g.beginPath(); runs((i) => tip(i) < -0.0085 * thin, 4, (s, m) => lens(s, m, 0.06 * wide, 0.03 * S)); g.fill(); g.fillStyle = tone(SEA.lit); g.beginPath(); runs((i) => tip(i) > 0.0105 * thin, 4, (s, m) => lens(s, m, 0.045 * wide, 0)); g.fill(); g.fillStyle = tone(SEA.foam); g.beginPath(); runs((i) => tip(i) > 0.034 * steep, 3, (s, m) => lens(s, m, 0.05 * wide, -0.01 * S)); g.fill(); }
    back = H1;
    if (q) { const F = []; for (let i = i0; i <= i1; i++) { if (!ok(i)) continue; const u = (i * st - q.x0) / wets.DX, k = Math.round(u) + q.nx * Math.round(z / DZ); if (u < 0 || u > q.nx - 1) continue; const f = q.f[k] - 0.1 - 0.42 * Math.abs(Math.sin(i * 0.55 + z * 2.3 + 0.8 * Math.sin(i * 0.23 - z * 3.1 + t * 0.4))); if (f > 0) F.push([X(i) + 0.05 * S * Math.sin(i * 7.1 + z * 5), Y(i), Math.min(0.17, 0.05 + 0.26 * f) * S]); } // foam lies on the water and rides up and down with it
      for (const [d, c, m] of [[0.035, tone(mix(SEA.dark, "#1b6f92", 0.5)), 1], [0, tone("#cdf1f5"), 1], [-0.035, tone("#ffffff"), 0.9]]) { g.fillStyle = c; g.beginPath(); for (const [u, v, w] of F) { const o = w * m; if (o > 1) { g.moveTo(u + o * 1.3, v + d * S); g.ellipse(u, v + d * S, o * 1.3, o * 0.5, 0, 0, 7); } } g.fill(); } }
  }
}
const poolOf = (L, n, live) => (live && damp && damp.L === L ? damp.pools[n] : null), tide = (live) => (mode === "garage" || !live ? 1 : car.t + 0);
function sea(L) { if (!L.water) return; seaOf(L.world); const live = mode === "drive" || mode === "end"; L.water.forEach((w, n) => surface(L, n, tide(live), poolOf(L, n, live), L.world === "tunnel" ? 4.5 : 8, wets.LANE, false)); }
function waters(L, now, live) { seaOf(L.world); // in front of the truck: the last rows, and the cut through the water, thin enough to see the wheels through
  (L.water || []).forEach(([a, b, y], n) => {
    const x0 = Math.max(a - 0.2, cam.x - W / 2 / S - 1), x1 = Math.min(b + 0.2, cam.x + W / 2 / S + 1); if (x0 >= x1) return; const q = poolOf(L, n, live), t = now * (calm.matches ? 0.35 : 1), N = Math.ceil((x1 - x0) / 0.16), at = (i) => x0 + ((x1 - x0) * i) / N, low = -wets.LANE * wets.TILT, T = [], GR = [], LO = []; for (let i = 0; i <= N; i++) { const x = at(i); T.push(y + low + swell(x, 0, t) * 0.55 + (q ? wets.level(q, x, 0) : 0)); GR.push(ground(L, x)); LO.push(Math.min(ground(L, x), lid(L, x))); }
    const wet = (i) => GR[i] < y + 0.04, cut = (lift) => { g.beginPath(); for (let i = 0; i <= N; i++) if (wet(i)) g.lineTo(px(at(i)), py(Math.max(T[i] + lift, LO[i] - 0.24))); for (let i = N; i >= 0; i--) if (wet(i)) g.lineTo(px(at(i)), py(LO[i] - 0.24)); };
    g.fillStyle = L.world === "tunnel" ? "#1a6f93b8" : "#1f86a5a8"; cut(0); g.fill(); // light falls in and sways with the waves
    g.save(); cut(0); g.clip(); for (let i = Math.floor(x0 / 1.7) - 2; i * 1.7 < x1 + 2; i++) { const s = 0.5 * Math.sin(t * 0.7 + i * 1.9), w = 0.28 + 0.2 * Math.sin(t * 0.9 + i * 2.7), x = i * 1.7 + s, k = 0.045 + 0.04 * Math.sin(t * 1.3 + i * 4.1); g.fillStyle = `rgba(190,245,245,${k.toFixed(3)})`; g.beginPath(); g.moveTo(px(x), py(y + 0.3)); g.lineTo(px(x + w), py(y + 0.3)); g.lineTo(px(x + w * 2.1 - 1.3), py(y - 4.4)); g.lineTo(px(x - 1.3 - w), py(y - 4.4)); g.fill(); }
    g.fillStyle = "#d8f6fb"; for (let i = Math.floor(x0 / 1.1); i * 1.1 < x1; i++) { const x = i * 1.1 + 0.35 * Math.sin(t * 0.5 + i * 2), d = 0.7 + (Math.abs(Math.sin(i * 5.1)) * 2.4 + 0.12 * Math.sin(t * 0.8 + i)); if (ground(L, x) < y - d - 0.1) { g.globalAlpha = 0.35; g.beginPath(); g.arc(px(x), py(y - d), 0.022 * S, 0, 7); g.fill(); } } g.globalAlpha = 1; g.restore();
    if (q) for (const p of damp.bubbles) if (p.q === q) { g.strokeStyle = "#d8f6fb"; g.lineWidth = 0.02 * S; g.beginPath(); g.arc(px(p.x + 0.04 * Math.sin(p.t * 9)), py(p.y), p.r * S, 0, 7); g.stroke(); }
    surface(L, n, now, q, wets.LANE, 0, true);
    g.lineCap = g.lineJoin = "round"; for (const [w, col, d] of [[0.05, "#1b6f92", 0.035], [0.035, "#e4fbfc", 0]]) { g.strokeStyle = col; g.lineWidth = w * S; g.beginPath(); let on = false; for (let i = 0; i <= N; i++) { if (!wet(i)) { on = false; continue; } const X = px(at(i)), Y = py(T[i] - d); on ? g.lineTo(X, Y) : g.moveTo(X, Y); on = true; } g.stroke(); } // the edge of the cut
  });
}
/* the rocket: a flame that grows and dies with the burn, and smoke left behind in the world; dust off the wheels works the same way */
let fire = 0, puffs = [], splat = [], drip = 0, dusty = 0, skid = 0, smoky = 0, blow = 0, sway = 0, cam0 = 0; const dusts = {};
function burn(dt) {
  moist(dt);
  const c = car, was = fire; fire += ((c.blast ? 1 : 0) - fire) * (1 - Math.exp(-dt * (c.blast ? 22 : 9))); blow += dt; sway += (Math.max(-0.75, -c.vx * 0.045) + 0.06 * Math.sin(blow * 11) * Math.min(1, Math.abs(c.vx) / 6) - sway) * (1 - Math.exp(-dt * 7));
  for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.2 * dt; p.vy += (0.5 - p.vy) * 1.6 * dt; } puffs = puffs.filter((p) => p.t < p.life);
  wreck(dt); const cs = Math.cos(c.a), sn = Math.sin(c.a), at = (lx, ly) => [c.x + lx * cs - ly * sn, c.y + lx * sn + ly * cs];
  if (c.slip > 0.35 && !c.wet && !c.over) { // the wheels spin: they throw the ground out behind the truck
    skid += dt * 26 * c.slip; while (skid > 1) { skid--; const w = c.ws[Math.floor(Math.random() * c.ws.length)]; if (!w.slip || !w.hit) continue; const [x, y] = at(w.lx - 0.25, w.ly - w.len - w.r + 0.1); if (muddy(c.L, x) || icy(c.L, x)) continue; if (muddy(c.L, x) || icy(c.L, x) || Math.random() < 0.35) splat.push({ x, y, vx: -3 - Math.random() * 4, vy: 1.5 + Math.random() * 3, r: 0.04 + Math.random() * 0.07, t: 0, c: icy(c.L, x) ? "#ffffff" : muddy(c.L, x) ? softOf(c.L.world)[Math.random() < 0.5 ? 0 : 1] : SOIL[c.L.world][Math.random() < 0.5 ? 0 : 1] }); else puffs.push({ x, y, vx: -2.5 - Math.random() * 2, vy: 0.7, r: 0.22 + Math.random() * 0.2, t: 0, life: 0.5 + Math.random() * 0.4, n: Math.floor(Math.random() * 3), d: 1 }); }
  }
  if (c.strain > 0.3 && !c.over) { // the engine is at its limit: dark smoke out of the exhaust
    smoky += dt * 15 * c.strain; while (smoky > 1) { smoky--; const [x, y] = at(-0.85 - c.s.x, 1.15 - c.s.y); puffs.push({ x, y, vx: -0.6 - Math.random() * 0.6, vy: 1.7, r: 0.24 + Math.random() * 0.18, t: 0, life: 0.7 + Math.random() * 0.4, n: Math.floor(Math.random() * 3), d: 2 }); }
  }
  for (const p of splat) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 9 * dt; } splat = splat.filter((p) => p.t < 0.6);
  dusty += dt * Math.min(16, Math.abs(c.vx) * 1.5);
  if (dusty > 1 && !c.wet && !c.over) { dusty %= 1; const w = c.ws[Math.random() < 0.6 ? 0 : c.ws.length - 1]; if (w.hit && gasOn) { const [x, y] = at(w.lx - 0.2, w.ly - w.len - w.r + 0.12); if (muddy(c.L, x)) { /* wet.js throws it */ } else if (false) splat.push({ x, y, vx: c.vx * 0.3 - 2 * Math.random(), vy: 2 + Math.random() * 2.5, r: 0.05 + Math.random() * 0.08, t: 0, c: softOf(c.L.world)[Math.random() < 0.5 ? 0 : 1] }); else puffs.push({ x, y, vx: c.vx * 0.25, vy: 0.5, r: 0.2 + Math.random() * 0.14, t: 0, life: 0.45 + Math.random() * 0.3, n: Math.floor(Math.random() * 3), d: 1 }); } }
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
  if (!W) return;
  back(); if (mode === "garage") { room(); return drawGarage(px, py); } hill();
  const c = car, down = c.over === "ice" && !c.deck ? 13 * fell * fell : 0; if (!c.wet && !(muddy(c.L, c.x) > 0.4 && c.y - ground(c.L, c.x) < 1.6) && !(c.deck || []).some((D) => D.off && c.x > D.a && c.x < D.b)) shadow(c.x, Math.max(0, c.y - ground(c.L, c.x) - 1.1)); (lv().water || []).forEach((w, n) => surface(lv(), n, tide(true), poolOf(lv(), n, true), wets.LANE + 0.6, wets.LANE, true)); if (damp) { marked(); flying(true); } drawSmoke();
  const lost = c.over && c.over !== "win" && c.over !== "quit" && c.over !== "stuck", mood = lost ? "ouch" : c.blast || air > 0.12 ? "wow" : "grin";
  const shake = calm.matches || c.over ? 0 : 0.022 * c.strain * Math.sin(c.t * 95); // it trembles when the engine can't pull any harder
  if (junk) drawWreck(junk); else {
  g.save(); g.translate(px(c.x), py(c.y - down - dip(c.x) + shake)); g.rotate(-c.a - (c.over === "ice" && !c.deck ? 0.25 * fell : 0)); if (flat) { g.translate(0, 0.9 * S * 0.55 * flat); g.scale(1 + 0.1 * flat, 1 - 0.55 * flat); } g.scale(S, S); g.translate(-c.s.x, c.s.y); drawCar(g, c.b, c.ws, { fire, popped: c.popped, mood, sway, flag: !c.L.roof, dirt: damp && damp.coat }); g.restore(); }
  drawBits(); front(); if (burst && c.t - burst.at < 0.8) bang(c); drawWords();
}
function bang(c) { // where the balloon was
  const k = Math.min(1, (c.t - burst.at) / 0.12), q = slotX(burst.i) - c.s.x, x = px(c.x + q), y = py(c.y - c.s.y + 1.7), r = 0.95 * S * (0.5 + 0.5 * k); g.save(); g.translate(x, y); g.rotate(-0.12);
  inked(g, Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, z = r * (i % 2 ? 0.66 : 1 + 0.12 * Math.sin(i * 3)); return [z * Math.cos(a) * 1.2, z * Math.sin(a)]; }), "#ffd23f", 0.05 * S);
  g.font = `400 ${(0.72 * S * (0.5 + 0.5 * k)).toFixed(1)}px Paytone,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 0.12 * S; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText("Pop!", 0, 0.04 * S); g.fillStyle = "#e23a1f"; g.fillText("Pop!", 0, 0.04 * S); g.restore();
}

/* ---- garage ---- */
const isWheel = (k) => PARTS[k].at === "wheel";
const used = (k) => build().deck.filter((x) => x === k).length + build().wheels.filter((w) => w && (w.k === k || (k === "spring" && w.s))).length;
const free = (k) => (k === lv().no ? false : k === "driver" ? !used(k) : money() >= PARTS[k].price);
let deckY = 0, wide = false, high = 0.93, lifting = 0, plank = 0;
/* the truck stands on the platform on its own wheels; without wheels, on two trestles. So it rises when a bigger wheel goes on */
const hang = (w) => (w ? 0.15 + (w.s ? 0.45 : 0.16) + PARTS[w.k].r : 0), liftOf = (b) => Math.max(b.deck.includes("float") || !b.wheels.some(Boolean) ? 0.93 : 0, ...b.wheels.map(hang));
function garageCam() { // the truck stands in the middle; on narrow screens right of the map, on tall ones under it
  wide = W > H * 1.5; const m = $("map").getBoundingClientRect(), v = view.getBoundingClientRect(), mw = m.right - v.left, mh = Math.max(m.bottom, $("load").hidden ? 0 : $("load").getBoundingClientRect().bottom) - v.top, low = H < 330;
  const aw = wide ? W - mw : W, topY = wide ? (!low ? 12 : 6) : mh, foot = low ? 26 : 46, ah = H - topY - foot;
  S = Math.max(12, Math.min(aw / 5.1, ah / (H < 330 ? 3.4 : wide ? 3.5 : 3.6), low ? 190 : W / (wide ? Math.max(9, Math.min(11.4, 5.2 + 2.3 * W / H)) : 4.9), 152)); const mid = wide && low ? (mw + W) / 2 : W / 2; cam.x = START - (mid - W / 2) / S; plank = ground(lv(), START); cam.y = plank + H / 2 / S - foot / S; deckY = plank + high;
  const want = liftOf(build()); if (Math.abs(want - high) < 0.004 || calm.matches) { high = want; deckY = plank + high; return; }
  if (!lifting) { let was = performance.now(), v1 = 0; const go = (t) => { const dt = Math.min(0.03, Math.max(0, t - was) / 1000); was = t; lifting = 0; if (mode !== "garage") { high = liftOf(build()); return; } const w = liftOf(build()); v1 += ((w - high) * 420 - v1 * 24) * dt; high += v1 * dt; if (Math.abs(w - high) < 0.004 && Math.abs(v1) < 0.05) high = w; else lifting = requestAnimationFrame(go); deckY = plank + high; draw(); label(); }; lifting = requestAnimationFrame(go); }
}
/* the garage: a room under the roots of an old tree. Its window is open, and shows the place where the level is */
function room() {
  const far = mix(moves.haze(lv().world), "#ffffff", 0.3), f = g.createLinearGradient(0, 0, 0, py(plank)); f.addColorStop(0, far + "b8"); f.addColorStop(1, far + "80"); g.fillStyle = f; g.fillRect(0, 0, W, H);
  const im = art["ui/garage"], q = S / 160, X = px(START) - 1280 * q, Y = py(plank) - 1050 * q; if (!im) return; g.fillStyle = "#103848"; if (Y > 0) g.fillRect(0, 0, W, Y + 1); if (X > 0) { g.fillRect(0, 0, X + 1, H); g.fillRect(X + 2560 * q - 1, 0, W, H); } g.fillStyle = "#0f3344"; g.fillRect(0, Y + 1199 * q, W, H); g.drawImage(im, X, Y, 2560 * q, 1200 * q);
  const t = clock(), leaf = art["ui/leaf"]; // what moves in the room: lights in the air, and the big leaf beside the crate
  if (leaf) { g.save(); g.translate(X + 380 * q, Y + 1110 * q); g.rotate(-0.1 + 0.035 * Math.sin(t * 0.9) + 0.012 * Math.sin(t * 2.3)); g.drawImage(leaf, -110 * q, -210 * q, 220 * q, 240 * q); g.restore(); }
  g.fillStyle = "#fff0c4"; for (let i = 0; i < 22; i++) { const a = i * 2.399, x = X + (400 + ((i * 617) % 1760) + 46 * Math.sin(t * (0.16 + (i % 5) * 0.03) + a)) * q, y = Y + (330 + ((i * 389) % 640) + 30 * Math.sin(t * (0.23 + (i % 4) * 0.04) + a * 2)) * q, l = 0.5 + 0.5 * Math.sin(t * (0.7 + (i % 3) * 0.2) + a * 3), z = (2.4 + (i % 4) * 0.8) * q; if (x < -9 || x > W + 9) continue; g.globalAlpha = 0.05 + 0.13 * l; g.beginPath(); g.arc(x, y, z * 3.2, 0, 7); g.fill(); g.globalAlpha = 0.25 + 0.5 * l; g.beginPath(); g.arc(x, y, z, 0, 7); g.fill(); } g.globalAlpha = 1;
}
/* the garage is alive: the view outside goes on, and the truck gives on its springs when something is put on or taken off */
const give1 = { y: 0, v: 0, a: 0, w: 0, glad: 0, was: "", at: "", dust: [] }; let alive = 0, aliveAt = 0;
function wake() { if (!alive && mode === "garage" && !calm.matches) { aliveAt = performance.now(); alive = requestAnimationFrame(livelier); } }
function livelier(t) {
  alive = 0; if (mode !== "garage") return; alive = requestAnimationFrame(livelier); const dt = (t - aliveAt) / 1000; if (dt < 0.015) return; aliveAt = t; const d = Math.min(0.05, dt), q = give1; blow += d;
  for (let i = 0; i < 2; i++) { const h = d / 2; q.v += (-q.y * 260 - q.v * 11) * h; q.y += q.v * h; q.w += (-q.a * 230 - q.w * 10) * h; q.a += q.w * h; }
  q.glad = Math.max(0, q.glad - d); q.dust = q.dust.filter((p) => (p.t += d) < 0.7); if (!lifting && !swing) draw();
}
function jolt() { // what changed on the truck since the last look, and how hard that pushes on it
  const b = build(), now = JSON.stringify([b.deck, b.wheels]), q = give1, old = q.was, here = save.at; q.was = now; if (q.at !== here || !old || old === now) { if (q.at !== here) { q.y = q.v = q.a = q.w = q.glad = 0; q.dust = []; } q.at = here; return; }
  const [d0, w0] = JSON.parse(old), kg = (k) => (k ? PARTS[k].m || 0 : 0); let f = 0, m = 0, on = false;
  for (let i = 0; i < 5; i++) { const a = b.deck[i], c = d0[i]; if (a !== c) { const k = a ? 0.35 + kg(a) * 0.5 : -0.35; f += k; m += k * slotX(i); on = on || !!a; } const u = b.wheels[i], v = w0[i]; if (JSON.stringify(u) !== JSON.stringify(v)) { const k = u ? 0.45 : -0.3; f += k; m += k * slotX(i); on = on || !!u; if (u && (!v || v.k !== u.k)) for (let n = 0; n < 5; n++) q.dust.push({ x: slotX(i), s: n - 2, t: -0.02 * n }); } }
  q.v += Math.max(-0.7, Math.min(1.1, f)); q.w += Math.max(-0.35, Math.min(0.35, m * 0.22)); if (on) q.glad = 0.7;
}
const slotAt = (zone, i) => zone === "wheel" ? { x: START + slotX(i), y: deckY - 0.62 } : { x: START + slotX(i % 5), y: deckY + 0.34 + LIFT + ROW * Math.floor(i / 5) };
const tankAt = (b, i) => [0, 3].some((q) => b.deck[q] === "float" && Math.abs(slotX(i) - TANK.x[q]) < 0.75); // a tank hangs where this wheel would go
/* the engine lids stand open here, so you can see which engines are in */
const OPEN = 1.08; let hood = 0, trunk = 0, swing = 0;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const inBoot = () => { const at = chosen || over; return build().deck[1] || (picked && PARTS[picked].job === "Engine") || (at && at.zone === "deck" && at.i === 1) ? OPEN : 0; }; // the boot stays shut until an engine is in it, or is about to be
function swingLids() {
  if (calm.matches) { hood = OPEN; trunk = inBoot(); return; }
  if (swing || (hood === OPEN && trunk === inBoot())) return; let was = performance.now();
  const go = (t) => { const k = 1 - Math.exp(-Math.min(0.05, Math.max(0, t - was) / 1000) * 11), to = inBoot(); was = t; swing = 0; if (mode !== "garage") { hood = trunk = 0; return; } hood += (OPEN - hood) * k; trunk += (to - trunk) * k; if (OPEN - hood < 0.01) hood = OPEN; if (Math.abs(to - trunk) < 0.01) trunk = to; if (hood !== OPEN || trunk !== to) swing = requestAnimationFrame(go); draw(); };
  swing = requestAnimationFrame(go);
}
function drawGarage(sx, sy) {
  const b = build(), X = sx(START), Y = sy(deckY), line = 0.04 * S, F = sy(plank), low = (w) => Y + hang(w) * S;
  g.fillStyle = "rgba(20,24,40,.30)"; g.beginPath(); g.ellipse(X + 0.08 * S, F + 0.05 * S, 2.3 * S, 0.1 * S, 0, 0, 7); g.fill();
  // a trestle under each end that has no wheel yet, and a block under a wheel that does not reach the platform
  for (const [x, a] of [[-0.95, [0, 1]], [0.95, [3, 4]]]) { if (a.some((i) => b.wheels[i])) continue; const top = (F - Y) / S, at = (u, y) => [X + (x + u) * S, F - y * S];
    inked(g, [at(-0.42, 0), at(-0.3, 0), at(-0.04, top - 0.1), at(-0.16, top - 0.1)], "#4b7480", line); inked(g, [at(0.42, 0), at(0.3, 0), at(0.04, top - 0.1), at(0.16, top - 0.1)], "#6d97a0", line);
    inked(g, [at(-0.3, 0.3), at(0.3, 0.3), at(0.27, 0.41), at(-0.27, 0.41)], "#6d97a0", line); inked(g, [at(-0.3, top - 0.16), at(0.3, top - 0.16), at(0.3, top + 0.04), at(-0.3, top + 0.04)], "#b5d0d0", line);
  }
  b.wheels.forEach((w, i) => { const gap = w ? F - low(w) : 0; if (gap > 0.03 * S) { const x = X + slotX(i) * S, r = 0.3 * S; inked(g, [[x - r, F], [x - r, F - gap - 0.05 * S], [x + r, F - gap - 0.05 * S], [x + r, F]], "#b97c36", line); } });
  g.save(); g.translate(X, Y); g.scale(S, S);
  const still = calm.matches || !b.wheels.some(Boolean), t = clock(), dip = still ? 0 : Math.max(-0.07, Math.min(0.09, give1.y)) + 0.005 * Math.sin(t * 2), tip = still ? 0 : Math.max(-0.03, Math.min(0.03, give1.a)); // the body moves, the wheels stay on the platform
  g.translate(0, dip); g.rotate(tip);
  drawCar(g, b, b.wheels.map((w, i) => w && { i, k: w.k, len: (w.s ? 0.45 : 0.16) - dip - slotX(i) * tip, r: PARTS[w.k].r, spin: 0 }).filter(Boolean), { open: hood + (still ? 0 : give1.y * 0.5), boot: trunk, mood: give1.glad > 0 ? "wow" : "grin", sway: calm.matches ? 0 : 0.03 * Math.sin(t * 1.3) - give1.v * 0.12 }); g.restore();
  for (const p of give1.dust) if (p.t > 0) { const k = p.t / 0.7; g.globalAlpha = 0.5 * (1 - k); disc(g, X + (p.x + p.s * (0.16 + 0.22 * Math.sqrt(k))) * S, F - (0.05 + 0.16 * k) * S, (0.05 + 0.1 * k) * S, "#f3dfb4"); } g.globalAlpha = 1;
  // a free place shows its plus when it is pointed at. With a part in hand, every place where it can go
  const room = known().concat("spring"), at = chosen || over;
  const show = (zone, i) => {
    const wheelZone = zone === "wheel", full = wheelZone ? b.wheels[i] : b.deck[i]; if (!wheelZone && i === 2) return;
    const p = slotAt(zone, i), x = sx(p.x), y = sy(p.y), r = 0.3 * S, mine = !picked && !full && same(chosen, { zone, i });
    if (picked ? refuse(b, picked, zone, i) : full || (wheelZone && tankAt(b, i)) || !room.some((k) => !refuse(b, k, zone, i))) return;
    if (picked || mine) { g.beginPath(); if (wheelZone) g.arc(x, y, r, 0, 7); else g.roundRect(x - r, y - r, r * 2, r * 2, 8); g.fillStyle = full ? "#ffd23f55" : "#ffd23f"; g.globalAlpha = full ? 1 : 0.8 + 0.15 * Math.sin(clock() * 4); g.fill(); g.globalAlpha = 1; g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); if (full) return; }
    if (!picked && !mine && !(over && same(over, { zone, i }))) return; const q = Math.max(6, 0.1 * S); g.lineCap = "round";
    for (const [c, w] of [[INK, q * 1.15], ["#fff7e5", q * 0.55]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - q, y); g.lineTo(x + q, y); g.moveTo(x, y - q); g.lineTo(x, y + q); g.stroke(); } g.globalAlpha = 1;
  };
  for (let i = 0; i < 5; i++) { show("wheel", i); show("deck", i); }
  // the name of what is under the mouse, or of the free place that was tapped
  const k = at && fitted(at);
  if (at && !ghost && !(chosen && k) && (k || !picked)) {
    const p = slotAt(at.zone, at.i), t = k ? PARTS[k].name : at.zone === "wheel" ? "Wheel" : JOBS[at.i];
    g.font = "800 14px Nunito,sans-serif"; const w = g.measureText(t).width + 14, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, sx(p.x))), y = sy(p.y) - (at.zone === "deck" ? 0.42 : 0.36) * S - 10;
    box(g, x - w / 2, y - 12, w, 24, 7, INK); g.fillStyle = "#fff7e5"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x, y + 1);
  }
  // where the weight sits, shown only when the truck would tip over
  const s = stats(b), mx = X + s.x * S, my = Y - s.y * S, bad = problem(b).startsWith("It will");
  if (bad) { disc(g, mx, my, 13, INK); disc(g, mx, my, 11, "#fff7e5"); disc(g, mx, my, 8, bad ? "#d9341c" : "#1b8a5a"); g.fillStyle = "#fff7e5"; g.fillRect(mx - 1, my - 8, 2, 16); g.fillRect(mx - 8, my - 1, 16, 2); }
  if (ghost) { g.save(); g.translate(ghost.x, ghost.y); icon(g, picked, S); g.restore(); }
}
const face = (k) => (isWheel(k) ? "w_" + k : k === "spring" ? "springicon" : k);
/* a part on its own, in the middle of where the pen is; z = pixels a metre */
function icon(c, k, z) { const n = face(k), [w, h, , , s] = ART.truck[n], i = art["truck/" + n], q = z / s; if (!i) return; c.drawImage(i, (-w * q) / 2, (-h * q) / 2, w * q, h * q); if (isWheel(k)) { const r = PARTS[k].r * z; c.drawImage(shadeOf(k), -r, -r, r * 2, r * 2); } }

/* the parts lie in the same three groups as their places on the truck */
const KINDS = [["wheel", "Wheels"], ["engine", "Engine"], ["extra", "Extras"]], kindOf = (k) => (PARTS[k].at !== "deck" ? "wheel" : PARTS[k].job === "Engine" ? "engine" : "extra"), kindAt = (s) => (s.zone === "wheel" ? "wheel" : JOBS[s.i] === "Engine" ? "engine" : "extra");
let kind = "wheel", peek = null; // kind = the group that is open on an upright screen; peek = the part under the mouse, so the bars show what it would change
for (const [id, name] of KINDS) {
  const t = document.createElement("button"); t.dataset.kind = id; t.innerHTML = `${name}<i></i>`; t.onclick = () => { kind = id; if (chosen && kindAt(chosen) !== id) chosen = null; picked = null; note = ""; refresh(); }; $("kinds").append(t);
  const e = document.createElement("section"); e.dataset.kind = id; e.setAttribute("aria-label", name); e.innerHTML = `<h2>${name}<i></i></h2><div class="bits"></div>`; e.style.setProperty("--n", id === "wheel" ? 5 : id === "engine" ? 2 : 4); $("shelves").append(e);
}
const shelfOf = (id) => $("shelves").querySelector(`[data-kind=${id}]`), priceAt = (s) => (s && s.zone === "wheel" && build().wheels[s.i] ? PARTS[build().wheels[s.i].k].price : s && s.zone === "deck" && build().deck[s.i] ? PARTS[build().deck[s.i]].price : 0);
/* where a tap on the shelf puts a part: in the place that was tapped on the truck, else in the first free one */
const aim = (k) => (chosen && fitted(chosen) !== k && !refuse(build(), k, chosen.zone, chosen.i) ? chosen : spotFor(k));
const short = (k) => { const s = PARTS[k].at === "spring" ? null : aim(k); return PARTS[k].price - money() - priceAt(s); }, open = (k) => k !== lv().no && short(k) <= 0;
TRAY.forEach((k) => {
  const e = document.createElement("button"); e.className = "part"; e.id = "part-" + k; e.innerHTML = `<canvas width="152" height="104"></canvas><span>${PARTS[k].name}</span><small></small>${NOPE}<em></em>`; shelfOf(kindOf(k)).lastChild.append(e);
  e.addEventListener("pointerdown", (ev) => { if (free(k)) down = { k, x: ev.clientX, y: ev.clientY, from: "tray", id: ev.pointerId }; });
  e.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse") { peek = k; gauges(); } }); e.addEventListener("pointerleave", () => { if (peek === k) { peek = null; gauges(); } });
  e.addEventListener("focus", () => { if (e.matches(":focus-visible")) { peek = k; gauges(); } }); e.addEventListener("blur", () => { if (peek === k) { peek = null; gauges(); } });
  e.addEventListener("click", () => {
    if (dropped) { dropped = false; return; }
    const s = open(k) && picked !== k && aim(k), swap = s && s === chosen && fitted(s) && k !== "spring";
    if (s && place(k, s)) { if (!swap) chosen = null; pop(k, true); if (k === "heavy") learn(); } // one tap: it goes on
    else if (open(k)) { chosen = null; picked = picked === k ? null : k; note = picked ? (PARTS[k].at === "spring" ? "Every wheel has a spring" : "Tap a part to swap") : ""; if (picked && ![..."01234"].some((i) => !refuse(build(), k, PARTS[k].at === "deck" ? "deck" : "wheel", +i))) picked = null; say("pick"); }
    else { say("no"); picked = null; note = k === lv().no ? `No ${MANY[k]} on this level` : "Not enough money for that"; }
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
  if (!b.deck.includes("heavy") && !b.deck.includes("light")) lesson = free("heavy") ? 1 : 0; else if (lesson < 2) lesson = 3; if (lesson === 1 && kind !== "engine") { kind = "engine"; for (const e of document.querySelectorAll("#shelves section, #kinds button")) e.classList.toggle(e.tagName === "SECTION" ? "open" : "on", e.dataset.kind === kind); } const to = lesson === 1 ? $("part-heavy") : lesson === 3 ? $("go") : null; e.hidden = !to;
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
function tapAt(s) { // true = a fitted part was chosen, and may now be dragged
  if (!s) { picked = chosen = null; note = ""; refresh(); return false; }
  if (picked) { const k = picked; if (place(k, s)) pop(k, true); else say("no"); refresh(); return false; }
  const k = fitted(s); note = ""; if (k === "driver") { chosen = null; refresh(); return false; }
  if (k && same(chosen, s)) { removeIt(); return false; }
  chosen = same(chosen, s) ? null : s; kind = kindAt(s); say("pick"); refresh(); return !!k;
}
function removeIt() { if (!chosen || !fitted(chosen)) return; pop(takeOff(chosen), false); say("off"); if (!fitted(chosen)) chosen = null; refresh(); }
$("off").onclick = removeIt;
view.addEventListener("pointerdown", (ev) => {
  if (mode !== "garage") return; const s = hitSlot(ev.clientX, ev.clientY), before = JSON.stringify(build());
  if (tapAt(s)) down = { k: fitted(s), slot: s, x: ev.clientX, y: ev.clientY, from: "car", before, id: ev.pointerId };
});
/* the same places as buttons, in the order of the truck: Tab goes through them, Enter taps, Delete takes off */
const SPOTS = [["wheel", 0, "Back wheel"], ["wheel", 1, "Second wheel"], ["wheel", 2, "Middle wheel"], ["wheel", 3, "Fourth wheel"], ["wheel", 4, "Front wheel"], ["deck", 0, "Back extra"], ["deck", 1, "Back engine"], ["deck", 3, "Front extra"], ["deck", 4, "Front engine"]].map(([zone, i, name]) => {
  const e = document.createElement("button"); $("spots").append(e); e.onclick = () => { const s = { zone, i }; tapAt(s); if (same(chosen, s) && !fitted(s)) { const t = shelfOf(kind).querySelector(".part:not([hidden])"); if (t) t.focus(); } };
  e.onfocus = () => { over = e.matches(":focus-visible") ? { zone, i } : null; if (mode === "garage") draw(); }; e.onblur = () => { over = null; if (mode === "garage") draw(); }; return { e, zone, i, name };
});
function label() { // puts the buttons and the name tag where the truck is
  const b = build(), r = (p) => [(p.x - cam.x) * S + W / 2, H / 2 - (p.y - cam.y) * S];
  for (const q of SPOTS) { const [x, y] = r(slotAt(q.zone, q.i)), k = fitted(q); q.e.style.left = x + "px"; q.e.style.top = y + "px"; q.e.setAttribute("aria-label", `${q.name}: ${k ? PARTS[k].name + (q.zone === "wheel" && b.wheels[q.i].s ? " with a spring" : "") : "empty"}`); q.e.hidden = !k && !known().concat("spring").some((z) => !refuse(b, z, q.zone, q.i)); }
  const t = $("tag"), k = chosen && !ghost && fitted(chosen); t.hidden = !k; if (!k) return; const sprung = chosen.zone === "wheel" && b.wheels[chosen.i].s; t.firstChild.textContent = sprung ? "Spring" : PARTS[k].name; $("off").setAttribute("aria-label", `Remove ${sprung ? "the spring" : PARTS[k].name}`);
  const [x, y] = r(slotAt(chosen.zone, chosen.i)), w = t.offsetWidth / 2 + 8, at = Math.max(w, Math.min(W - w, x)); t.style.left = at + "px"; t.style.top = Math.max(t.offsetHeight + 6, y - 0.36 * S - 6) + "px"; t.style.setProperty("--d", Math.max(24 - w, Math.min(w - 24, x - at)) + "px");
}
/* every change can be taken back, also the dice and Clear */
let past = [], present = "";
function remember() { const t = JSON.stringify(build()); if (t !== present) { if (present) past.push(present); present = t; if (past.length > 60) past.shift(); } $("undo").disabled = !past.length; }
function undo() { if (mode !== "garage" || !past.length) return; save.builds[save.at] = JSON.parse((present = past.pop())); picked = chosen = null; note = ""; $("toast").hidden = true; say("off"); refresh(); }
$("undo").onclick = undo;
addEventListener("keydown", (e) => {
  if (mode !== "garage" || !$("sndcard").hidden) return;
  if ((e.ctrlKey || e.metaKey) && e.code === "KeyZ") { e.preventDefault(); undo(); }
  else if (e.code === "Escape" && (picked || chosen)) { picked = chosen = null; note = ""; refresh(); }
  else if (e.code === "Delete" || e.code === "Backspace") { const q = SPOTS.find((z) => z.e === document.activeElement); if (q && fitted(q)) chosen = { zone: q.zone, i: q.i }; if (chosen && fitted(chosen)) { e.preventDefault(); removeIt(); } }
});
/* four bars say what the truck can do, and one how much is spent. The part under the mouse shows what it would change */
const DO = ["Speed", "Pull", "Grip", "Weight"]; $("facts").innerHTML = DO.map((t) => `<div>${t}<b><i></i><u></u></b></div>`).join("");
function able(b) { const s = stats(b), w = b.wheels.filter(Boolean).map((q) => PARTS[q.k]), mean = (f) => (w.length ? w.reduce((a, q) => a + f(q), 0) / w.length : 0); return [s.pull ? mean((q) => q.top) / 25 : 0, s.pull / s.m / 9, mean((q) => q.mu) / 2, (s.m - s.lift / 11) / 14].map((v) => Math.max(0.03, Math.min(1, v)) * 100); }
function gauges() {
  if (mode !== "garage") return; const b = build(), now = able(b), all = rules().money, spent = cost(b); let b2 = b;
  const s = peek && open(peek) && aim(peek); if (s && !picked) { b2 = clone(b); if (peek === "spring") b2.wheels[s.i].s = true; else if (s.zone === "wheel") b2.wheels[s.i] = { ...(b2.wheels[s.i] || {}), k: peek }; else b2.deck[s.i] = peek; }
  const then = able(b2), cost2 = cost(b2); [...$("facts").children].forEach((e, n) => { const [i, u] = e.lastChild.children, lo = Math.min(now[n], then[n]); i.style.width = now[n] + "%"; u.style.left = lo + "%"; u.style.width = Math.abs(now[n] - then[n]) + "%"; u.className = then[n] < now[n] ? "less" : ""; });
  const [i, u] = $("purse").children; const left = all - spent, left2 = all - cost2; i.style.width = (left / all) * 100 + "%"; u.style.left = (left2 / all) * 100 + "%"; u.style.width = (Math.max(0, left - left2) / all) * 100 + "%"; // what is left: it shrinks to the left as you spend
}
view.addEventListener("pointermove", (ev) => { if (mode !== "garage" || ev.pointerType !== "mouse") return; const s = hitSlot(ev.clientX, ev.clientY), was = over; over = s && (s.zone === "wheel" || s.i < 5) ? s : null; if (over ? !same(over, was) : was) { swingLids(); draw(); } });
view.addEventListener("pointerleave", () => { if (over) { over = null; if (mode === "garage") { swingLids(); draw(); } } });
addEventListener("pointermove", (ev) => {
  if (!down || ev.pointerId !== down.id) return;
  if (!ghost && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) < 10) return;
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
$("redo").onclick = () => { $("redo").blur(); if (mode === "drive") drive(); };
const pace = () => Hill.feel().pace || 1;
let aired = 0; const tellHint = (t) => { $("hint").firstElementChild.textContent = t; $("hint").hidden = !t; };
const star = (on) => starSvg(on ? "got" : "", on ? 1 : 0);
function refresh(quick) {
  if (mode !== "garage") return;
  swingLids(); wake(); jolt();
  if (!quick) {
    keep();
    const b = build(), s = stats(b), bad = problem(b), L = lv(), m = money();
    $("where").innerHTML = `<i>${POS[L.id] + 1}. </i>${L.name}`; $("go").textContent = "Play"; remember(); for (let f = W <= 560 ? 23 : innerHeight < 460 ? 20 : W < 900 ? 26 : 32, e = $("where"); f > 13; f--) { e.style.fontSize = f + "px"; if (e.scrollWidth <= e.clientWidth + 1 && e.offsetHeight < 56) break; }
    $("note").textContent = `Try: ${L.note}`;
    const off = heft(), e0 = $("load"); e0.hidden = !L.most && !L.least; e0.className = off ? "bad" : ""; e0.innerHTML = `${limit(L)}<b>${tons(weight(s))} t</b>${off ? `<i>${off > 0 ? "Too heavy" : "Too light"}</i>` : ""}`;
    $("money").innerHTML = `<b>${m}</b> left<i>of ${rules().money}</i>`;
    const shelf = known();
    if (picked) kind = kindOf(picked);
    for (const k of TRAY) if (save.fresh[k] === "new" && holds(b, k)) save.fresh[k] = "seen"; for (const k of TRAY) { const e = $("part-" + k), n = used(k), dear = !open(k); e.hidden = !shelf.includes(k); e.classList.toggle("on", picked === k); e.classList.toggle("buy", dear && picked !== k && k !== L.no); e.classList.toggle("shut", k === L.no); e.classList.toggle("fresh", save.fresh[k] === "new" && k !== L.no); e.children[2].textContent = k === L.no ? "Not here" : PARTS[k].price; e.lastChild.textContent = n ? "×" + n : ""; e.setAttribute("aria-label", `${PARTS[k].name}, ${PARTS[k].tip}, ${k === L.no ? "not on this level" : `costs ${PARTS[k].price}${dear ? ", too expensive now" : ""}`}${n ? `, ${n} on the truck` : ""}`); }
    for (const [id] of KINDS) { const e = shelfOf(id), t = $("kinds").querySelector(`[data-kind=${id}]`), n = TRAY.filter((k) => kindOf(k) === id && shelf.includes(k)).length, c = ""; e.hidden = t.hidden = !n; e.style.setProperty("--n", n); e.classList.toggle("open", kind === id); e.querySelector("h2 i").textContent = t.lastChild.textContent = c; t.classList.toggle("on", kind === id); t.setAttribute("aria-pressed", kind === id); }
    $("go").classList.toggle("off", !!bad); $("go").setAttribute("aria-label", bad ? `Play. Not ready: ${bad}` : "Play"); gauges();
    const say1 = teach(); tellHint(say1 || note || (picked ? PARTS[picked].tip : bad));
    map();
  }
  garageCam(); draw(); label();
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
const total = () => LEVELS.reduce((a, L) => a + (save.stars[L.id] || 0), 0), SCREENS = ["spots", "tag", "garage", "gtop", "map", "note", "toast", "hint", "end", "dtop", "pads", "stuck", "point", "all", "look", "home"];
let from = () => home(); // the screen that All levels goes back to: home or the garage
let goBack = () => home(); // the screen My truck was opened from
const isNew = () => kinds.some((k) => LOOKS[k].some((q) => q.at > save.seen && q.at <= beaten()));
/* every level on one screen, a row for each place. Play and the level name in the garage lead here */
function all() {
  if (from !== garage) from = home; mode = "all"; picked = null; keep(); for (const k of SCREENS) $(k).hidden = k !== "all"; $("shut").hidden = from !== garage; $("mine").classList.toggle("new", isNew());
  const w = $("rows"), won = LEVELS.filter((L) => save.stars[L.id]).length; $("sum").innerHTML = `${won} of ${LEVELS.length} beaten on ${rules().name} <span>${star(true)} ${total()} of ${LEVELS.length * 3}</span>${LEVELS.some((L) => pinks(L.id).length) ? ` <span>${starSvg("extra got", 1)} ${LEVELS.reduce((a, L) => a + pinks(L.id).length, 0)}</span>` : ""}`;
  w.innerHTML = Object.entries(PLACES).map(([k, name]) => `<section><h2>${name}</h2><div>${LEVELS.map((L, i) => (L.world !== k ? "" : `<button data-id="${L.id}" class="${L.id === save.at ? "on" : ""}${shut(L) ? " shut" : ""}" ${shut(L) ? "disabled" : ""} aria-label="Level ${i + 1}, ${L.name}, ${shut(L) ? "locked" : (save.stars[L.id] || 0) + " stars" + (pinks(L.id).length ? ", " + pinks(L.id).length + " pink" : "")}"><i style="--i:${LEVELS.slice(0, i).filter((q) => q.world === k).length};background-image:url(art/strips/${k}.webp)"></i><b>${i + 1}</b><span>${L.name}</span><em>${shut(L) ? lock : row(save.stars[L.id] || 0)}</em>${pinks(L.id).length ? `<u>${starSvg("extra got", 1)}${pinks(L.id).length}</u>` : ""}</button>`)).join("")}</div></section>`).join("");
  const on = w.querySelector(".on"); if (on) on.scrollIntoView({ block: "center" });
}
$("rows").onclick = (e) => { const b = e.target.closest("button"); if (b) { save.at = b.dataset.id; garage(); } };
$("shut").onclick = () => from();
$("where").onclick = () => { from = garage; all(); }; $("gback").onclick = () => { from = home; all(); };
addEventListener("keydown", (e) => { if (e.key === "Escape" && mode === "all") from(); });
/* ---- my truck: pick the truck, its paint and who drives ---- */
const KIND = { car: "Truck", paint: "Paint", driver: "Driver" }, ONE = { car: "truck", paint: "paint", driver: "driver" }; // tab names, and the word used in a sentence
let tab = "car", trying = { ...PLAIN }, showing = { ...PLAIN }, fresh = 0, hop = 0, hopping = 0; // trying = what you picked in the workshop, which may still be locked; showing = the same, once its pictures are there
const more = (q) => { const n = q.at - beaten(); return `${n} more level${n === 1 ? "" : "s"}`; };
const nextUp = () => kinds.flatMap((k) => LOOKS[k].map((q) => ({ ...q, kind: k }))).filter((q) => q.at > beaten()).sort((a, b) => a.at - b.at)[0];
const lock = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#123442" stroke-width="6"/><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#dfe7ea" stroke-width="2.500"/><rect x="4" y="10.500" width="16" height="11.500" rx="2.500" fill="#ffc21f" stroke="#123442" stroke-width="2"/><circle cx="12" cy="16" r="1.900" fill="#123442"/></svg>';
const tin = ([a, b, c]) => `<svg class="tin" viewBox="0 0 60 60" aria-hidden="true"><path d="M10 14v36c0 5 40 5 40 0V14z" fill="#fff7e5" stroke="#123442" stroke-width="3"/><path d="M10 22v17c0 5 40 5 40 0V22c0 5-40 5-40 0z" fill="${a}" stroke="#123442" stroke-width="2"/><ellipse cx="30" cy="14" rx="20" ry="6.500" fill="${a}" stroke="#123442" stroke-width="3"/><circle cx="23" cy="34" r="5" fill="${b}" stroke="#123442" stroke-width="2"/><circle cx="37" cy="34" r="5" fill="${c}" stroke="#123442" stroke-width="2"/></svg>`;
const picOf = (kind, q) => kind === "paint" ? tin(q.paint || itemOf("car", trying.car).paint) : `<img src="art/${kind === "car" ? `cars/${q.id}-thumb` : `drivers/${q.id}/face`}.webp" alt="" draggable="false">`;
function workshop(kind, to = home) {
  goBack = to;
  mode = "look"; for (const k of SCREENS) $(k).hidden = k !== "look"; if (kind) tab = kind; trying = { ...save.look }; showing = { ...save.look }; fresh = save.seen; save.seen = beaten(); keep(); load(["ui/shop"]).then(drawShop); shelf(); tryOn();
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
  const s = Math.max(Math.min(r.width / 5.9, (r.height - 74) / 2.9), r.width / 16), X = r.width / 2, Y = r.height - 74 - 0.1 * s, k = s / 128; c.fillStyle = "#15414f"; c.fillRect(0, 0, r.width, Y); c.fillStyle = "#123a47"; c.fillRect(0, Y, r.width, r.height); // Y = where the wheels stand
  if (room) { const q = Math.max(k * 0.9, r.width / 2400, (Y + 4) / 805); c.drawImage(room, X - 1200 * q, Y - 812 * q, 2400 * q, 1100 * q); } const up = Math.sin(Math.min(1, hop) * Math.PI) * 0.22, drop = 0.93; c.fillStyle = "rgba(42,22,52,.3)"; c.beginPath(); c.ellipse(X + 0.1 * s, Y + 0.02 * s, (2.45 - up) * s, 0.17 * s, 0, 0, 7); c.fill();
  const l = showing, len = 0.16 + 0.12 * Math.max(0, Math.sin(hop * 9)) * hop; c.save(); c.translate(X, Y - (drop + up) * s); c.scale(s, s); drawCar(c, { deck: [null, null, "driver", null, "heavy"], wheels: [{ k: "big", s: true }, null, null, null, { k: "big", s: true }] }, [0, 4].map((i) => ({ i, k: "big", r: 0.62, len, spin: 0 })), { look: l }); c.restore();
}
const step1 = (n) => { const a = LOOKS[tab], i = a.findIndex((q) => q.id === trying[tab]); trying[tab] = a[(i + n + a.length) % a.length].id; tryOn(); shelf(); };
$("tabs").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; tab = b.dataset.tab; trying = { ...save.look }; tryOn(); shelf(); $("cards").scrollTop = 0; };
$("cards").onclick = (e) => { const b = e.target.closest("button"); if (b) { trying[tab] = b.dataset.id; tryOn(); shelf(); } };
$("lprev").onclick = () => step1(-1); $("lnext").onclick = () => step1(1); $("lback").onclick = () => goBack(); $("mine").onclick = () => workshop("", all);
addEventListener("keydown", (e) => { if (mode !== "look") return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") step1(e.key === "ArrowLeft" ? -1 : 1); if (e.key === "Escape") goBack(); });
/* ---- the home page: your own truck at the canyon, the three difficulties, and Play. Behind it a tidy clearing; the leaves move by CSS ---- */
const lying = () => W > H, homePics = (l) => { const k = lying() ? "wide" : "tall"; return ["home/back-" + k, "home/sprigs", "home/shadow", `home/${l.car}`, `home/${l.car}-paint`, "home/out-" + l.driver]; };
function home() {
  mode = "home"; picked = null; $("point").hidden = true; keep(); from = home; for (const k of SCREENS) $(k).hidden = k !== "home"; $("hmine").classList.toggle("new", isNew()); modes(); size(); stir();
}
function modes() {
  $("modes").innerHTML = MODES.map((m) => { const n = LEVELS.filter((L) => save.book[m.id].stars[L.id]).length, on = m.id === save.play; return `<button data-id="${m.id}" role="radio" aria-checked="${on}" aria-label="${m.name}, ${n} of ${LEVELS.length} beaten" class="btn${on ? " on" : ""}"><b>${m.name}</b></button>`; }).join("");
}
const FINE = 1.5; // how much sharper the truck picture is than its place on the page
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
function outdoors(kind) { // the clearing: a quiet still, soft light that comes and goes, clumps of leaves over the top edge that each sway on their own, plants that lean, and now and then one falling leaf
  const B = art["home/back-" + kind], P = art["home/sprigs"], v = ART.home[kind], box = $("hland"), w = v.w, wide = kind === "wide"; if (seated.land === kind || !B || !P) return;
  seated.land = kind; seated.truck = ""; box.textContent = ""; lay(box, cut(B, 0, 0, B.width, B.height), "", 0, 0, w, v.h); const F = P.width / 1380;
  const sprig = (n, x, y, s, turn, flip, sec, i) => { const o = lay(box, tag("div"), "", x, y, 0, 0, { transform: `rotate(${turn}deg) scale(${flip ? -s : s},${s})` }), [m, c] = canvas(460 * F, 300 * F); c.drawImage(P, (n % 3) * 460 * F, Math.floor(n / 3) * 300 * F, 460 * F, 300 * F, 0, 0, 460 * F, 300 * F); if (n === 9) seated.mush = [o, x, y]; lay(o, m, n < 6 ? "clump" : n < 9 ? "plant" : "", -230, n < 6 ? -40 : -280, 460, 300, { animationDuration: sec + "s", animationDelay: -i * 1.7 + "s" }); };
  for (let i = 0; i < 2; i++) lay(box, tag("div"), "beam", w * (wide ? 0.5 + 0.17 * i : 0.3 + 0.3 * i), -60, wide ? 190 : 150, v.h * (wide ? 0.76 : 0.6), { animationDelay: -i * 5 + "s" });
  for (const [n, x, y, s, turn] of v.grow) sprig(n, x, y, s, turn, false, 5 + (x % 3), x % 7);
  for (let i = 0; i < 2; i++) lay(box, tag("div"), "leaf", w * (0.52 + 0.3 * i), 150, 20, 15, { background: i ? "#ffb04a" : "#b93a62", animationDelay: -i * 9 + "s", animationDuration: 17 + 3 * i + "s" });
  lay(box, tag("div"), "", 0, -20, w, wide ? 75 : 115, { background: "#b93a62" }); // no sky above the clumps, however they sway
  for (let q = 0; q < 3; q++) { const n = (wide ? 9 : 6) - (q === 1); for (let i = 0; i <= n; i++) { const u = (i + (q % 2) / 2) / n, side = Math.abs(u * 2 - 1) ** 1.7; sprig(q + 3 * (i % 2), w * u, (wide ? 6 : 46) - q * 36 + side * (wide ? 72 : 100) + 14 * Math.sin(i * 2.4 + q), 1 + 0.16 * Math.sin(i * 1.9 + q * 2), 0, i % 3 === 1, 5.5 + ((i * 3 + q) % 5) * 0.7, i * 2 + q); } }
}
/* ---- the driver, outside next to the truck: pictures of a real figure, played as small scenes. A tap makes them jump ---- */
const ACT = { idle: [0, 16, 10], wave: [16, 16, 13], show: [32, 16, 11], jump: [48, 12, 15] }, PLAY = ["idle", "wave", "idle", "idle", "show", "idle", "jump", "idle"];
const actor = { at: 0, clip: "wave", i: 0, rest: 0, raf: 0, was: 0, hop: 0, c: null, sh: null };
function perform(t) {
  actor.raf = 0; if (mode !== "home" || !actor.c) return; const A = ART.home.out, dt = Math.min(0.1, Math.max(0, (t - actor.was) / 1000)); actor.was = t;
  if (!$("hscene").classList.contains("rest")) { const [from, n, fps] = ACT[actor.clip], f = Math.floor(actor.i); actor.i += dt * fps; if (actor.i >= n) { actor.i = 0; actor.clip = actor.now || PLAY[(actor.at = (actor.at + 1) % PLAY.length)]; actor.now = ""; } else if (actor.clip === "jump") { const u = (actor.i - 2.6) / 5.4; actor.hop = u > 0 && u < 1 ? 4 * u * (1 - u) : 0; } if (actor.clip !== "jump") actor.hop = 0; if (f !== Math.floor(actor.i) || actor.key !== actor.clip) pose(); }
  actor.raf = requestAnimationFrame(perform);
}
function pose() {
  const im = art["home/out-" + actor.who]; if (!im) return; const A = ART.home.out, k = ACT[actor.clip][0] + Math.floor(actor.i), c = actor.c.getContext("2d"); actor.key = actor.clip; c.clearRect(0, 0, A.w, A.h); c.drawImage(im, (k % A.cols) * A.w, Math.floor(k / A.cols) * A.h, A.w, A.h, 0, 0, A.w, A.h);
  actor.c.style.transform = `translateY(${-78 * actor.hop}px)`; actor.sh.style.transform = `scale(${1 - 0.3 * actor.hop})`;
}
function driverOut(l, t, v) { // the truck with its lights on, its shadow, and the driver
  const S = art["home/out-" + l.driver], sh = art["home/shadow"], q = ART.home, key = [l.car, l.paint, l.driver].join(), box = $("htruck"), A = q.out; if (seated.truck === key || !t || !S || !sh) return;
  seated.truck = key; box.textContent = ""; const g1 = lay(box, tag("div"), "", v.x, v.y, 0, 0, { transform: `scale(${v.k / q.k}) translate(${-q.foot[0]}px,${-q.foot[1]}px)`, transformOrigin: "0 0" });
  lay(g1, cut(sh, 0, 0, sh.width, sh.height), "", ...q.shade); lay(g1, t.pic, "", t.x, t.y, t.pic.width / FINE, t.pic.height / FINE); for (const [x, y, r] of q.lamps[l.car] || []) lay(g1, tag("div"), "lamp", x - r, y - r, r * 2, r * 2);
  const k = v.dk, [fx, fy] = A.foot, g2 = lay(box, tag("div"), "", v.dx, v.dy, 0, 0, { transform: `scale(${k})`, transformOrigin: "0 0" }); actor.sh = lay(g2, tag("div"), "under", -88, -20, 190, 34); actor.c = Object.assign(tag("canvas"), { width: A.w, height: A.h }); lay(g2, actor.c, "who", -fx, -fy, A.w, A.h); actor.g = g2; actor.who = l.driver; pose();
  actor.c.onclick = () => { stir(); if (actor.clip === "idle") { actor.clip = "jump"; actor.i = 0; } else actor.now = "jump"; };
  if (calm.matches) { actor.clip = "idle"; actor.i = 0; pose(); }
}
function drawHome() {
  if (mode !== "home") return; const m = $("hscene"), r = $("home").getBoundingClientRect(), kind = lying() ? "wide" : "tall", q = ART.home, v = q[kind]; if (!r.width) return; outdoors(kind); if (seated.land === kind) driverOut(save.look, park(save.look), v); $("hland").hidden = $("htruck").hidden = seated.land !== kind;
  const b = $("hbox").getBoundingClientRect(), top = $("logo").getBoundingClientRect().bottom, foot = $("modes").getBoundingClientRect().top; let s, X, Y;
  for (const zoom of lying() ? [1, 1.06, 1.12] : [1, 1.04, 1.08, 1.12]) { // fills the screen, and moves so that the driver and the truck stand in the free part
    s = zoom * Math.max(r.width / v.w, r.height / v.h); const right = Math.max(...[...$("hgo").querySelectorAll(".btn")].map((e) => e.getBoundingClientRect().right)), x = lying() ? Math.max(right + 8 - v.left * s, r.width - v.w * s) : r.width / 2 - v.cx * s, y = (lying() ? r.height * 0.9 : Math.min(foot - 26, (top + foot) / 2 + 230 * s)) - v.foot * s;
    X = Math.min(0, Math.max(r.width - v.w * s, x)); Y = Math.min(0, Math.max(r.height - v.h * s, y)); if (lying() ? X + v.left * s >= right : Y - y < 3) break;
  }
  // the truck and the driver together always fit between the buttons and the edge of the window: in narrow windows they stand closer and get smaller
  const edge = lying() ? Math.max(...[...$("home").querySelectorAll("#hgo .btn, #modes .btn")].map((e) => e.getBoundingClientRect().right)) + 8 : 6, room = (r.width - 8 - edge) / s, full = v.right - v.left, near = Math.max(0, Math.min(v.close, full - room)), f = Math.min(1, room / (full - near)), from = (edge - X) / s;
  $("htruck").style.transform = f < 1 || near ? `translate(${(f < 1 ? from : Math.min(v.left, (r.width - 8 - X) / s - v.right + near)) - (v.left + near) * f}px,${v.foot * (1 - f)}px) scale(${f})` : ""; if (actor.g) actor.g.style.marginLeft = near + "px";
  // the mushrooms stand at the bottom right in front of the truck, in every window, never half outside
  if (seated.mush && seated.land === kind) { const [o, x, y] = seated.mush; o.style.left = Math.min(x, (r.width - X) / s - 62) + "px"; o.style.top = y + 60 + "px"; }
  Object.assign(m.style, { width: v.w + "px", height: v.h + "px", transform: `translate(${X}px,${Y}px) scale(${s})` }); if (!actor.raf && !calm.matches) { actor.was = performance.now(); actor.raf = requestAnimationFrame(perform); }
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
  const top = hi + (L.roof ? 6.5 : 3), base = r.height * 0.26, v = Math.min(k * 1.5, (r.height - base) / (top - lo), (r.height - base - 30) / (hi - lo)), X = (x) => (x - a) * k, Y = (y) => r.height - base - (y - lo) * v;
  c.clearRect(0, 0, r.width, r.height);
  c.fillStyle = "#1f6f78"; c.beginPath(); c.moveTo(0, r.height); for (let x = a; x <= b; x += 0.2) c.lineTo(X(x), Y(ground(L, x))); c.lineTo(r.width, r.height); c.fill(); c.lineJoin = "round"; for (const [q, w, o] of [["#ffbf4a", 4.5, 0]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); for (let x = a; x <= b; x += 0.2) c.lineTo(X(x), Y(ground(L, x)) + o); c.stroke(); }
  c.strokeStyle = L.world === "ice" || L.world === "wall" ? "#ffffff" : mix(softOf(L.world)[0], INK, 0.25); c.lineWidth = 5; for (const [p, q] of L.mud || []) { c.beginPath(); for (let x = p; x <= q; x += 0.5) c.lineTo(X(x), Y(ground(L, x)) + 1); c.stroke(); }
  for (const [p, q] of L.roof || []) { c.fillStyle = "#1f6f78"; c.beginPath(); for (let x = p; x <= q; x += 0.4) c.lineTo(X(x), Y(roofAt(L, x + 0.01))); for (let x = q; x >= p; x -= 0.4) c.lineTo(X(x), Y(roofAt(L, x + 0.01) + 2.6)); c.fill(); }
  for (const [p, q, h] of L.water || []) { c.fillStyle = "#3f9fc0"; c.beginPath(); for (let x = p; x <= q; x += 0.3) c.lineTo(X(x), Math.min(Y(h), Y(ground(L, x)))); for (let x = q; x >= p; x -= 0.3) c.lineTo(X(x), Y(ground(L, x))); c.fill(); }
  for (const [p, q] of L.ice || []) { c.strokeStyle = "#eefaff"; c.lineWidth = 4; c.beginPath(); for (let x = p; x <= q; x += 0.5) c.lineTo(X(x), Y(ground(L, x)) + 1); c.stroke(); }
  for (const [p, q] of L.thin || []) { c.fillStyle = L.world === "volcano" ? "#ff7a1c" : "#0f3a49"; c.fillRect(X(p), Y(ground(L, p)) + 4, X(q) - X(p), r.height); c.fillStyle = frail(L)[1][1]; c.fillRect(X(p), Y(ground(L, p)) - 1, X(q) - X(p), 5); }
  if (L.world === "volcano" || L.world === "beach") for (const [p, q] of [...(L.pit || []), ...(L.world === "beach" && L.thin || [])]) { c.fillStyle = L.world === "beach" ? "#3f9fc0" : "#ff7a1c"; c.fillRect(X(p) + 3, r.height - 7, X(q) - X(p) - 6, 7); }
  for (const [p, q, f] of L.wind || []) { const d = Math.sign(f); c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.lineCap = "round"; for (let i = 0; i < 6; i++) { const x = p + ((i + 0.5) / 6) * (q - p), y = Y(lid(L, x)) - 12 - (i % 3) * 9; c.beginPath(); c.moveTo(X(x) + 9 * d, y); c.lineTo(X(x) - 9 * d, y); c.lineTo(X(x) - 5 * d, y - 3); c.stroke(); } }
  for (const o of L.ob || []) { if (!["ramp", "seesaw", "gate"].includes(o.t)) continue; const x = X(o.x + (o.t === "ramp" ? 2 : 0.5)), y = Y(bare(L, o.x)); c.fillStyle = o.t === "gate" ? "#e0503a" : o.t === "scale" ? "#1f78dc" : o.t === "ramp" || o.t === "seesaw" ? "#ffd23f" : "#b57b43"; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); if (o.t === "ramp") { c.moveTo(x - 7, y); c.lineTo(x + 6, y - 7); c.lineTo(x + 6, y); } else if (o.t === "seesaw") { c.moveTo(x - 9, y - 1); c.lineTo(x + 9, y - 8); c.lineTo(x + 9, y - 5); c.lineTo(x - 9, y + 2); } else if (o.t === "log") c.arc(x, y - 2, 4, 0, 7); else if (o.t === "gate") c.rect(x - 2.5, y - 17, 5, 11); else if (o.t === "scale") c.rect(x - 2.5, y - 14, 5, 14); else c.rect(x - 4, y - 8, 8, 8); c.closePath(); c.fill(); c.stroke(); }
  signs(c, L, X, Y, r);
  const f = X(L.finish), y = Y(ground(L, L.finish)), s = X(START); c.strokeStyle = "#fff6e2"; c.lineWidth = 3.5; c.lineCap = "round"; c.beginPath(); c.moveTo(f, y - 3); c.lineTo(f, y - 27); c.stroke(); c.fillStyle = "#f0562f"; c.beginPath(); c.moveTo(f, y - 29); c.lineTo(f - 19, y - 21.5); c.lineTo(f, y - 14); c.closePath(); c.fill(); disc(c, s, Y(ground(L, START)) - 6, 7, "#f0562f");
}
const BULB = '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M9.500 20c0-3-4-4.500-4-9.500a8.500 8.500 0 0 1 17 0c0 5-4 6.500-4 9.500z"/><path d="M10 23.500h8M11.500 26.500h5"/></svg>';
$("clue").onclick = () => { tell($("note").hidden); save.told = { ...save.told, [save.at]: 1 }; keep(); lure(); };
/* after a failed run the hint glows until it has been read; after three, so does the button that builds the truck */
function lure() { const n = save.fails[save.at] || 0; $("clue").classList.toggle("glow", n > 0 && !(save.told || {})[save.at]); $("auto").classList.toggle("glow", n > 2); }
function tell(on) { $("clue").setAttribute("aria-expanded", on); $("note").hidden = !on; } // the hint stays hidden until it is asked for
$("reset").onclick = () => { save.builds[save.at] = starter(lv()); picked = chosen = null; note = ""; refresh(); };
let making = 0; $("auto").onclick = () => { // a truck that beats this level, put together part by part
  const [a, b] = READY[save.at], want = clone(cost(a) <= rules().money ? a : b), me = ++making, id = save.at, jobs = []; picked = chosen = null; note = ""; $("toast").hidden = true;
  want.wheels.forEach((w, i) => w && jobs.push(() => { build().wheels[i] = { k: w.k }; })); want.wheels.forEach((w, i) => w && w.s && jobs.push(() => { build().wheels[i].s = true; })); want.deck.forEach((k, i) => k && k !== "driver" && jobs.push(() => { build().deck[i] = k; }));
  save.builds[id] = { deck: [null, null, "driver", ...Array(7).fill(null)], wheels: Array(5).fill(null) }; save.hands = true; $("auto").blur();
  const go = () => { if (me !== making || save.at !== id) return; if (mode !== "garage") { save.builds[id] = clone(want); return; } const f = jobs.shift(); if (!f) { say("gift"); note = "Ready to go"; refresh(); return; } f(); say("fit"); refresh(); making === me && setTimeout(go, calm.matches ? 0 : 150); }; go();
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
let calling = false; const run = async () => { if (calling || problem(build())) return; const id = lv().id; if (!ready(id)) { calling = true; $("go").textContent = $("retry").textContent = "Loading"; if ($("again").dataset.to === "again") $("again").textContent = "Loading"; await wait(id); calling = false; if (lv().id !== id || (mode !== "garage" && mode !== "end")) return; } $("retry").textContent = "Drive again"; drive(); };
/* the ground pictures end somewhere: on a very wide screen the view stops there, so their bare edge never shows */
const EDGE = {}; // where the ground pictures end
function stay() { const g = ART.maps[lv().id], a = Math.min(...g.map((t) => t[1])) + W / 2 / S + 0.1, b = Math.min(EDGE[lv().id] || 1e9, ...[Math.max(...g.map((t) => t[1] + t[3] / PPM)) - 0.1]) - W / 2 / S; cam.x = a < b ? Math.max(a, Math.min(b, cam.x)) : (a + b) / 2; }
const rise = () => (H > W ? (0.1 * H) / S : H < 460 ? 0.1 : 0.6); // how far above the truck the middle of the picture is: tall screens keep it low, clear of the buttons
function drive() {
  if (problem(build()) || holds(build(), lv().no)) return;
  save.last = clone(build()); keep(); car = makeCar(clone(build()), lv()); mode = "drive"; picked = null; idle(); fire = drip = fell = air = sway = 0; puffs = []; splat = []; bits = []; damp = null; sag = crumb = skid = smoky = flat = 0; junk = hurry = null; jammed = false; burst = null; wasPopped = 0; save.taught = true; clearTimeout(taught); $("point").hidden = $("stuck").hidden = $("toast").hidden = $("note").hidden = true; $("fuel").hidden = !car.s.rockets; for (const e of document.querySelectorAll(".nova")) e.remove(); joy(0);
  $("garage").hidden = $("gtop").hidden = $("map").hidden = $("end").hidden = $("spots").hidden = $("tag").hidden = true; $("dtop").hidden = $("pads").hidden = false;
  const thumb = matchMedia("(pointer:coarse)").matches; advice = 0; tellHint(!POS[save.at] && !save.stars[save.at] ? (thumb ? "Hold the right pedal to go" : "Hold → to go, ← to go back") : car.s.rockets && !save.fired ? (thumb ? "Hold the rocket button to fire" : "Hold Space to fire the rocket") : "");
  size(); cam.x = car.x + 3; stay(); cam.y = car.y + rise(); cam0 = cam.y; last = 0; acc = 0; showHud(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); if (noise) noise.start(car);
}
function follow(dt) {
  const ahead = (3 + Math.max(0, car.vx) * 0.12) * (W < 600 ? 0.6 : 1);
  cam.x += (car.x + ahead - cam.x) * (1 - Math.exp(-dt * 9)); stay(); cam.y += (car.y + rise() - cam.y) * (1 - Math.exp(-dt * 6));
}
function frame(t) {
  if (mode !== "drive" || held) return;
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; acc += dt * pace();
  while (acc >= DT && !car.over) { step(car, gasOn, fireOn, backOn); acc -= DT; }
  burn(dt); air = car.ws.some((w) => w.hit) || car.wet ? 0 : air + dt;
  if (noise) noise.drive(car, gasOn || backOn, dt, muddy(car.L, car.x) ? 1 : icy(car.L, car.x) ? 2 : 0);
  if (air > 0.25 && aired < 3 && !car.over && $("hint").hidden) { aired++; advice = car.t + 2.2; tellHint(matchMedia("(pointer:coarse)").matches ? "Right pedal: nose up. Left pedal: nose down" : "→ tips the nose up, ← tips it down"); }
  joy(dt);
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
function showHud() {
  const L = lv(), k = Math.max(0, Math.min(1, (car.x - START) / (L.finish - START)));
  $("dist").textContent = L.name; $("way").style.setProperty("--k", k.toFixed(4)); $("spin").style.transform = `rotate(${(k * (L.finish - START) * 60).toFixed(0)}deg)`;
  if (car.s.rockets) { const e = $("fuel"), out = car.rocket < 0.08; e.classList.toggle("on", car.blast); e.classList.toggle("out", out); $("ring").style.strokeDasharray = `${(Math.max(0, car.rocket / BURN) * 100).toFixed(1)} 200`; }
}
const PIT = { beach: "Into the sea", volcano: "Into the lava", gap: "Into the canyon" }, CRUST = { ice: "Through the ice", volcano: "Through the crust" };
function why(c) { // the headline: what ended the run
  const L = c.L, b = c.b;
  if (c.over === "pit") return PIT[L.world] || "Into the gap";
  if (c.over === "roof") return b.wheels.some((w) => w && w.k === "big") || b.deck.some((k) => k === "balloon" || k === "rocket") ? "Too tall" : "Into the roof";
  return { head: "Upside down", ice: CRUST[L.world] || "Through the planks", sunk: "Sunk", stuck: c.ob.some((q) => q.no) ? "Too light for the gate" : "Stuck", crush: "Crushed" }[c.over] || "Run ended";
}
/* ---- the truck in pieces, after a run that failed ---- */
const wrecks = Wreck(Hill, ART); let junk = null;
function smash() { // the truck as it is drawn now, handed over to the pieces
  const c = car, b = c.b, l = save.look, A = ART.cars[l.car], o = [], B = wrecks.BOLT, pic = (kind, n, x, y, m, bolt, more = {}) => { const [w, h, ox, oy, s] = ART.truck[n]; o.push({ kind, n, x: x + (w / 2 - ox) / s, y: y + (oy - h / 2) / s, w: Math.max(0.2, w / s - 0.06), h: Math.max(0.2, h / s - 0.06), m, bolt, ...more }); };
  for (const n of ["tail", "nose"]) { const [, , w, h, ox, oy] = A[n], [x, y] = HINGE[n]; o.push({ kind: n, lid: n, x: x + (w / 2 - ox) / 170, y: -y + (oy - h / 2) / 170, w: w / 170 - 0.06, h: h / 170 - 0.06, m: 0.12, bolt: B[n], deep: 1 }); }
  if (!c.L.roof) pic("flag", "flag", -2.06, 0.46, 0.03, B.flag, { deep: 1 });
  b.deck.forEach((k, i) => { if (!k || k === "driver") return; const gone = (c.popped || []).includes(i), engine = i === 1 || i === 4; if (engine) return pic(k, k, slotX(i), HOLD.bay, 0.5, B.engine, { deep: 1, motor: 1 }); if (k === "float") return pic(k, k, TANK.x[i], -TANK.y, 0.15, B.extra);
    pic(k, k === "balloon" && gone ? "popped" : k, slotX(i), i === 3 ? (k === "rocket" ? HOLD.side : HOLD.cowl) : HOLD.bed, k === "ballast" ? 0.8 : k === "balloon" ? 0.05 : 0.25, B.extra, { lift: k === "balloon" && !gone, fuel: k === "rocket" && c.blast ? Math.min(1.1, c.rocket) : 0, deep: i === 0 ? 1 : 0 }); });
  for (const w of c.ws) o.push({ kind: "wheel", k: w.k, x: slotX(w.i), y: -0.15 - w.len, r: w.r, m: 0.3, bolt: B.wheel, spin: -(w.sv || c.vx / w.r || 0), turn0: w.spin });
  const W = wrecks.make(c, o), K = 170, skin = (f) => { const [m, q] = canvas(4.9 * K, 2 * K); q.scale(K, K); q.translate(2.45, 1.62); f(q); return m; };
  W.back = skin((q) => { body(q, l, "far"); sitter(q, l, "ouch"); }); W.front = skin((q) => { body(q, l, "near"); for (const w of c.ws) put(q, w.r > 0.5 ? "archb" : "archs", slotX(w.i), 0.31); if (damp && damp.coat.body) q.drawImage(damp.coat.body, -2.45, -1.62, 4.9, 2); }); W.look = l; return W;
}
function metal(W, m) { // a picture of the body, bent the way its net of points is bent
  const K = 170, tri = (a, b, c) => { const [u0, v0, u1, v1, u2, v2] = [a, b, c].flatMap((p) => [(p.u + 2.45) * K, (1.62 - p.v) * K]), [x0, y0, x1, y1, x2, y2] = [a, b, c].flatMap((p) => [px(p.x), py(p.y)]), d = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (Math.abs(d) < 1) return;
    const A = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / d, B = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / d, C = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / d, D = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / d, X = (x0 + x1 + x2) / 3, Y = (y0 + y1 + y2) / 3, out = (x, y) => { const e = 0.7 / (Math.hypot(x - X, y - Y) || 1); return [x + (x - X) * e, y + (y - Y) * e]; };
    g.save(); g.beginPath(); g.moveTo(...out(x0, y0)); g.lineTo(...out(x1, y1)); g.lineTo(...out(x2, y2)); g.closePath(); g.clip(); g.transform(A, B, C, D, x0 - A * u0 - C * v0, y0 - B * u0 - D * v0); g.drawImage(m, 0, 0); g.restore(); };
  for (const [a, b, c, d] of W.cells) { tri(a, b, c); tri(a, c, d); }
}
function bit(W, t) {
  const [x, y] = wrecks.mid(t), under = wrecks.sunk(W, x, y); if (under >= 1) return; g.save(); g.globalAlpha = 1 - under; g.translate(px(x), py(y)); g.scale(S, S); g.rotate(-t.turn); if (t.r) tyre(g, t.k, t.r, 0);
  else { g.translate(-t.x, t.y); if (t.lid) body(g, W.look, t.lid, ...HINGE[t.lid]); else { if (t.fuel > 0) flames(g, t.x - 0.5, -t.y, 1); const [w, h, ox, oy, s] = ART.truck[t.n]; put(g, t.n, t.x - (w / 2 - ox) / s, -(t.y - (oy - h / 2) / s)); } } g.restore();
}
function drawWreck(W) { const under = wrecks.sunk(W, W.x, W.y), skin = (m) => { if (under >= 1) return; g.save(); g.globalAlpha = 1 - under; metal(W, m); g.restore(); }; skin(W.back); for (const t of W.parts) if (t.on && t.deep) bit(W, t); skin(W.front); for (const t of W.parts) if (t.on && !t.deep) bit(W, t); for (const t of W.parts) if (!t.on) bit(W, t); }
function ruin(dt) { // what flies, smokes and rattles
  const W = junk, R = Math.random, dot = (x, y, v, c, r = 0.05) => splat.push({ x, y, vx: (R() - 0.5) * v, vy: R() * v * 0.6, r: r * (0.6 + R() * 0.8), t: 0, c }), smoke = (x, y, d, r, life) => puffs.push({ x, y, vx: (R() - 0.5) * 1.2, vy: 0.7 + R() * 0.9, r, t: 0, life, n: Math.floor(R() * 3), d });
  for (const [k, x, y, v] of W.news.splice(0)) {
    if (k === "glass") { say("shatter"); for (let i = 0; i < 18; i++) dot(x + (R() - 0.5), y + R() * 0.4, 7, i % 3 ? "#bfe6f5" : "#ffffff", 0.06); }
    else if (k === "splash") { if (W.t - (W.wet || -1) > 0.25) { W.wet = W.t; say("splash", 0.7); } const hot = car.L.world === "volcano"; if (!hot && damp) { wets.splash(damp, x, v * 0.7); continue; } for (let i = 0; i < 9; i++) dot(x, y, 8, hot ? (i % 2 ? "#ff8a1c" : "#ffd23f") : i % 2 ? "#8fdcf0" : "#f2feff", 0.09); }
    else if (k === "loose") { say("clank"); for (let i = 0; i < 6; i++) dot(x, y, 6, i % 2 ? "#ffd23f" : "#ff8a1c", 0.035); smoke(x, y, 1, 0.24, 0.5); }
    else if (k === "knock" && W.t - (W.rung || -1) > 0.09) { W.rung = W.t; const q = Math.min(1, v / 9); say(v > 3.5 ? "smash" : "clank", 0.35 + 0.65 * q); for (let i = 0; i < 3 + q * 12; i++) dot(x, y + 0.05, 4 + 7 * q, i % 3 ? "#ffd23f" : "#ff8a1c", 0.035); for (let i = 0; i < 1 + q * 4; i++) smoke(x + (R() - 0.5) * 1.2, y + 0.1, 1, 0.2 + 0.25 * q * R(), 0.5 + 0.3 * R()); }
  }
  const m = W.parts.find((t) => t.motor); if (m && W.hurt > 0.5 && W.t > 0.35 && W.t < 6) { W.fume = (W.fume || 0) + dt * 9; while (W.fume > 1) { W.fume--; const [x, y] = wrecks.mid(m); if (!m.pts[0].wet) smoke(x + (R() - 0.5) * 0.4, y + 0.35, 2, 0.24 + 0.22 * R(), 0.9 + 0.5 * R()); } }
}
/* after a fail the world goes on: first the whole truck falls, if there is nothing under it, and from the first hard knock on it is a wreck */
function wreckage() {
  const me = car, c = car; let was = 0, left = 7; acc = 0; if (c.over === "crush" || c.over === "head" || c.over === "roof" || c.over === "sunk") junk = smash();
  const go = (t) => { if (mode !== "end" || car !== me) return; const dt = was ? Math.min(0.05, (t - was) / 1000) : 0; was = t; left -= dt; acc += dt * pace();
    while (acc >= DT) { acc -= DT; if (!junk) { const vx = c.vx, vy = c.vy, w = c.w, deep = lid(c.L, c.x) - 9.4; step(c, false, false); if (Math.hypot(c.vx - vx, c.vy - vy + 11 * DT) > 0.5 || c.y < deep) { c.vx = vx; c.vy = vy; c.w = w; junk = smash(); } } else wrecks.run(junk, DT); }
    if (junk) { c.x = junk.x; c.y = junk.y + 0.3; c.vx = 0; ruin(dt); } burn(dt); joy(dt); follow(dt); draw(); if (left > 0) requestAnimationFrame(go); };
  requestAnimationFrame(go);
}
let hurry = null; for (const k of ["pointerdown", "keydown"]) addEventListener(k, (e) => { if (e.repeat || !hurry) return; const f = hurry; hurry = null; if (mode === "end" && $("end").hidden) { e.preventDefault(); f(); } });
let flat = 0; // the truck under a press, 0 to 1
function flatten(t0) { const o = car.L.ob.findIndex((q) => q.t === "gate" && Math.abs(q.x - car.x) < 4), q = car.ob[o], up0 = q ? q.up : 0; const go = (t) => { if (mode !== "end") return; flat = Math.min(1, Math.max(0, t - t0) / 130); if (q) q.up = Math.max(0.2, up0 * (1 - flat) + 0.2 * flat); draw(); if (flat < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }
let fell = 0; // the car dropping through the ice, 0 to 1
function drop() { // it falls into the gap the way everything else moves, pieces of the bridge and all
  const me = car; let was = 0, left = 2.2; acc = 0;
  const go = (t) => { if (mode !== "end" || car !== me) return; const dt = was ? Math.min(0.05, (t - was) / 1000) : 0; was = t; left -= dt; acc += dt * pace(); while (acc >= DT) { step(car, false, false); acc -= DT; } burn(dt); joy(dt); follow(dt); draw(); if (left > 0) requestAnimationFrame(go); };
  requestAnimationFrame(go);
}
function plunge(t0) { if (car.deck) return drop(); const go = (t) => { if (mode !== "end") return; fell = Math.min(1, Math.max(0, t - t0) / 1000); sag *= 0.8; draw(); if (fell < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }
function coast() { // past the flag the truck rolls on and slows down; the time and the result stand
  const me = car, time = car.t; let was = 0, left = 2.6; acc = 0;
  const go = (t) => {
    if (mode !== "end" || car !== me) return;
    const dt = was ? Math.min(0.05, (t - was) / 1000) : 0; was = t; left -= dt; acc += dt * pace();
    while (acc >= DT) { car.over = ""; step(car, false, false); car.over = "win"; car.t = time; acc -= DT; }
    burn(dt); follow(dt); draw(); if (left > 0 && car.vx > 0.05 && car.x < cam.x + W / 2 / S + 5) requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
}
function finish() {
  mode = "end"; $("stuck").hidden = $("hint").hidden = true; idle(); showHud(); draw(); if (noise) noise.stop(0.12); say(car.over === "win" ? "win" : "lose"); const broke = ["crush", "head", "roof", "pit", "sunk"].includes(car.over) || (car.over === "ice" && !!car.deck); if (broke) wreckage(); else if (car.over === "ice") plunge(performance.now()); if (car.over === "win") coast();
  const L = lv(), win = car.over === "win", got = win ? Math.max(1, loot.stars) : 0, extra = win ? loot.pink.length : 0, first = win && !save.stars[save.at], had = known();
  const before = beaten(); if (win) { save.stars[save.at] = Math.max(save.stars[save.at] || 0, got); if (extra) save.bonus[save.at] = [...new Set([...pinks(save.at), ...loot.pink])]; save.fails[save.at] = 0; } else if (car.over !== "quit") save.fails[save.at] = (save.fails[save.at] || 0) + 1; const now = beaten(), parts = first ? NEW[POS[save.at] + 1] || [] : [], part = parts.filter((k) => !save.fresh[k])[0];
  keep(); const gift = kinds.flatMap((k) => LOOKS[k].map((q) => ({ ...q, kind: k }))).find((q) => q.at > before && q.at <= now), up = nextUp(), e = $("gift");
  e.hidden = !gift && !part; if (part) { e.innerHTML = `<img src="art/truck/${face(part)}.webp" alt=""><span><b>New part${parts.length > 1 ? "s" : ""}</b>${parts.map((k) => PARTS[k].name).join(", ")}</span>`; e.dataset.kind = "part"; for (const k of parts) save.fresh[k] = save.fresh[k] || "new"; keep(); } else if (gift) { e.innerHTML = `${picOf(gift.kind, gift)}<span><b>New ${ONE[gift.kind]}: ${gift.name}</b>Use it now</span>`; e.dataset.kind = gift.kind; }
  $("soon").hidden = !win || !!gift || !!part || !up || now === before; if (up) { $("soon").innerHTML = lock + up.at; $("soon").setAttribute("aria-label", `Beat ${more(up)} to unlock: ${up.name}`); }
  $("end").className = win ? "won" : "lost"; $("why").textContent = win ? L.name + " is beaten" : "Failed";
  $("far").innerHTML = win ? row(got, extra) : ""; $("far").hidden = !win;
  $("tip").innerHTML = win ? `<i class="coin"></i>${loot.n}${car.flips ? `<small>${car.flips} flip${car.flips > 1 ? "s" : ""}</small>` : ""}` : why(car); $("tip").classList.toggle("big", win); $("help").hidden = win; $("help").textContent = ""; $("help").innerHTML = BULB + "<span>Hint</span>"; $("help").classList.toggle("glow", !win);
  const next = win && POS[save.at] < LEVELS.length - 1; // lost: the Garage is the main button. Won: the next level is
  { const d = $("toGarage"), a = $("again"); d.classList.toggle("go", !win); a.classList.toggle("go", win); if (win) d.parentNode.prepend(d); else d.parentNode.append(d); } // failed: Garage on the right and red
  $("again").textContent = next ? "Next level" : "Drive again"; $("again").dataset.to = next ? "next" : "again"; $("retry").hidden = !next || got > 2; $("retry").parentNode.classList.toggle("three", !$("retry").hidden);
  const mine = car, show = () => { if (mode === "end" && car === mine && $("end").hidden) { $("end").hidden = false; $("pads").hidden = true; [...$("far").querySelectorAll(".star.got")].forEach((q, i) => { q.style.animationDelay = 0.35 + i * 0.28 + "s"; setTimeout(() => mode === "end" && say("star", Math.min(2, i)), 480 + i * 280); }); if (gift || part) setTimeout(() => mode === "end" && say("gift"), 1600); } };
  setTimeout(show, car.over === "quit" ? 0 : broke ? (car.over === "pit" || car.over === "ice" ? 3000 : 2300) : car.over === "ice" ? 1000 : 650); if (broke) setTimeout(() => { hurry = show; }, 500); // time to watch it; a tap or a key goes on at once
}
function garage() { if (shut(lv())) return all(); mode = "garage"; tell(false); making++; lure(); $("toast").hidden = true; const L = lv(), id = L.id; if (!ready(id)) wait(id).then(() => mode === "garage" && draw()); note = !L.no ? "" : strip(build(), L.no) ? `No ${MANY[L.no]} on this level, so yours came off` : ""; chosen = over = peek = null; past = []; present = ""; { const k = known().find((q) => save.fresh[q] === "new" && q !== L.no); kind = k ? kindOf(k) : "wheel"; } hood = 0; $("spots").hidden = false; $("all").hidden = $("look").hidden = $("home").hidden = true; $("garage").hidden = $("gtop").hidden = $("map").hidden = $("hint").hidden = false; $("end").hidden = $("dtop").hidden = $("pads").hidden = $("stuck").hidden = true; size(); }
$("stuck").onclick = () => { if (mode === "drive" && jammed) { car.over = "stuck"; idle(); cancelAnimationFrame(raf); finish(); } };
$("go").onclick = () => { const bad = problem(build()); if (!bad) return run(); kind = bad.includes("engine") ? "engine" : bad.includes("wheel") ? "wheel" : kind; picked = chosen = null; note = ""; say("no"); refresh(); const e = $("hint"); e.classList.remove("nope"); void e.offsetWidth; e.classList.add("nope"); }; // not ready yet: says why, and opens the right shelf
$("toGarage").onclick = garage;
$("retry").onclick = run; addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.repeat && mode === "end" && !$("end").hidden && $("sndcard").hidden && !e.target.closest("button")) $(car.over === "win" ? "again" : "toGarage").click(); });
$("again").onclick = () => { const to = $("again").dataset.to; if (to === "next") { save.at = LEVELS[POS[save.at] + 1].id; garage(); } else run(); };
$("help").onclick = () => { $("help").classList.remove("glow"); $("help").innerHTML = `Try: ${lv().note}`; $("help").blur(); save.told = { ...save.told, [save.at]: 1 }; keep(); };
$("gift").onclick = () => { if ($("gift").dataset.kind === "part") { if ($("again").dataset.to === "next") $("again").click(); return; } const k = $("gift").dataset.kind, q = LOOKS[k].filter((z) => z.at <= beaten()).pop(); workshop(k, () => { mode = "end"; for (const z of SCREENS) $(z).hidden = z !== "end" && z !== "dtop"; size(); }); trying[k] = q.id; tryOn(); shelf(); };
$("quit").onclick = () => { if (mode === "drive") { car.over = "quit"; mode = "end"; if (noise) noise.stop(); garage(); } };
// Gas is the button, or anywhere on the picture
const HOLDS = [[$("gas"), press], [view, press], [$("fuel"), ignite], [$("rev"), reverse]];
for (const [b, hold] of HOLDS) {
  b.addEventListener("pointerdown", (e) => { if (mode !== "drive") return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* not a live pointer */ } hold(true); });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, () => mode === "drive" && hold(false));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
}
Hill.feel("new"); addEventListener("keydown", (e) => { if (e.code === "Backspace" && mode === "drive") { e.preventDefault(); drive(); } });
const KEYS = ["ArrowRight", "ArrowUp", "KeyD", "KeyW"], BACK = ["ArrowLeft", "ArrowDown", "KeyA", "KeyS"], FIRE = ["Space", "KeyR", "ShiftLeft", "ShiftRight"];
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
if (window.__GL_TEST__) window.__t = { pinkStar, give, set anywhere(v) { anywhere = v; }, get car() { return car; }, get damp() { return damp; }, get junk() { return junk; }, get save() { return save; }, slotAt, look(x) { cancelAnimationFrame(raf); car.x = cam.x = x; car.y = ground(lv(), x) + 0.93; cam.y = car.y + rise(); draw(); }, drive, draw, refresh, maps: garage, all, photo, at(sec) { blow = sec; draw(); }, level: (id) => { save.at = id; }, wait: (id) => { save.at = id; return Promise.all([wait(lv().id), load(TRUCK)]); }, workshop, home, drawCar, load, lookPics, get cam() { return { ...cam, S, W, H }; } };
size(); if (window.__t) garage(); else home();
load(mode === "home" ? homePics(save.look) : []).then(() => load(TRUCK.concat(lookPics(save.look)))).then(() => { trayPics(); if (mode === "garage") refresh(); }); // the picture on show first, then the parts
}
