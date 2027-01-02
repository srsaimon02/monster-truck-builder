/* every sound in the game, made here from scratch: nothing is downloaded but this file, and only once the player turns sound on.
   makeSound(ctx) works in a live context and in an offline one, which is how tools/hear.js measures it */
"use strict";
window.makeSound = (ctx) => {
  const rate = ctx.sampleRate, now = () => ctx.currentTime, node = (kind, set = {}) => { const n = ctx["create" + kind](); for (const k in set) if (n[k] instanceof AudioParam) n[k].value = set[k]; else n[k] = set[k]; return n; };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
  /* two buses, then one limiter so that a lot at once never gets harsh */
  const out = node("DynamicsCompressor", { threshold: -10, knee: 8, ratio: 12, attack: 0.003, release: 0.18 }), fx = node("Gain", { gain: 0 }), tune = node("Gain", { gain: 0 });
  const soft = node("BiquadFilter", { type: "lowpass", frequency: 5200, Q: 0.5 }); fx.connect(soft); soft.connect(out); tune.connect(out); out.connect(ctx.destination);
  const buffer = (sec, make, sr = rate) => { const b = ctx.createBuffer(1, Math.round(sec * sr), sr); make(b.getChannelData(0), sr); return b; };
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, any = (a, b) => a + (b - a) * Math.random();
  const hiss = buffer(2, (d) => { for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; });
  const rustle = (loop = true) => { const s = node("BufferSource", { buffer: hiss, loop }); s.start(now(), Math.random()); return s; };

  /* ---- short sounds ---- */
  const bell = (v, t, len, attack = 0.004) => { const g = node("Gain", { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); return g; };
  function note(f, t, len, v, type = "triangle", to = f, attack) { // one tone that dies away, sliding from f to `to`
    const o = node("Oscillator", { type }), g = bell(v, t, len, attack); o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len * 0.8); chain(o, g, fx); o.start(t); o.stop(t + len + 0.02);
  }
  function puff(t, len, v, from, to, type = "bandpass", Q = 0.8, attack = 0.004) { // a burst of air, grit or water
    const s = node("BufferSource", { buffer: hiss, loop: true }), f = node("BiquadFilter", { type, Q }), g = bell(v, t, len, attack); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); chain(s, f, g, fx); s.start(t, Math.random()); s.stop(t + len + 0.02);
  }
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12); // from a note number
  const chime = (n, t, v = 0.13) => { note(hz(n), t, 0.9, v, "sine"); note(hz(n) * 2.76, t, 0.28, v * 0.35, "sine"); note(hz(n) * 5.4, t, 0.1, v * 0.18, "sine"); };
  const once = {
    tap: () => { const t = now(); puff(t, 0.03, 0.2, 1500, 900, "bandpass", 1.4); note(190, t, 0.04, 0.1, "sine", 150); },
    pick: () => { const t = now(); for (const d of [0, 0.035]) puff(t + d, 0.03, 0.4, 2600, 1900, "bandpass", 2); }, // off the shelf
    fit: () => { const t = now(); for (const [d, v] of [[0, 0.22], [0.07, 0.28]]) { puff(t + d, 0.05, v, 2500, 1300, "bandpass", 2.5); note(d ? 128 : 170, t + d, 0.11, v, "sine", 70); note(d ? 640 : 760, t + d, 0.07, v * 0.22, "square", 600); } }, // a wrench: two clunks
    off: () => { const t = now(); puff(t, 0.06, 0.2, 1500, 2600, "bandpass", 2); note(150, t, 0.1, 0.18, "sine", 90); },
    no: () => { const t = now(); note(155, t, 0.09, 0.14, "triangle", 140); note(130, t + 0.11, 0.13, 0.14, "triangle", 116); },
    pop: () => { const t = now(); puff(t, 0.05, 0.2, 1900, 700, "bandpass", 0.7); note(420, t, 0.08, 0.14, "sine", 130); },
    lose: () => { const t = now() + 0.12; for (const [n, d, len] of [[64, 0, 0.42], [59, 0.26, 0.7]]) { note(hz(n), t + d, len, 0.1, "triangle", hz(n), 0.02); note(hz(n) * 2, t + d, len * 0.5, 0.02, "sine", hz(n) * 2, 0.02); } }, // two quiet notes
    star: (i) => chime([76, 80, 83][i], now(), 0.2),
    coin: (n = 1) => { const t = now(), k = 79 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, Math.floor((n - 1) / 2))]; note(hz(k), t, 0.07, 0.07, "triangle"); note(hz(k + 5), t + 0.05, 0.2, 0.075, "sine"); }, // higher the longer the row
    word: (big = 0) => { const t = now(); puff(t, 0.12, 0.1, 700, 2600, "bandpass", 1, 0.02); [[67, 72], [67, 72, 76], [64, 67, 72, 76, 79]][big].forEach((n, i) => chime(n, t + i * 0.055, 0.07)); },
    bigstar: (i = 0) => { const t = now(), b = [72, 74, 76, 81][i]; puff(t, 0.35, 0.16, 500, 4200, "bandpass", 0.8, 0.1); [0, 4, 7, 12].forEach((n, q) => chime(b + n, t + 0.1 + q * 0.07, 0.13)); note(hz(b - 24), t + 0.1, 0.5, 0.16, "triangle", hz(b - 24)); chime(b + 19, t + 1.02, 0.14); }, // bursts open, then lands in its place
    gift: () => { const t = now(); [76, 80, 83, 88].forEach((n, i) => chime(n, t + i * 0.09, 0.09)); },
    win: () => { // two blasts on the truck's horn, and the people at the finish: a roar of voices and a lot of clapping, all made of noise
      const t = now() + 0.02; for (const [d, len] of [[0, 0.17], [0.27, 0.75]]) for (const [f, v] of [[207.7, 0.05], [261.6, 0.05], [311.1, 0.04]]) for (const k of [0.997, 1.003]) { const o = node("Oscillator", { type: "sawtooth", frequency: f * k }), b = node("BiquadFilter", { type: "lowpass", frequency: 950, Q: 0.5 }), g = node("Gain", { gain: 0 }), a = t + d; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.025); g.gain.setValueAtTime(v, a + len); g.gain.linearRampToValueAtTime(0, a + len + 0.09); chain(o, b, g, fx); o.start(a); o.stop(a + len + 0.12); }
      const a = t + 0.35; for (const [f, Q, v] of [[620, 0.8, 0.17], [1150, 0.9, 0.12], [2300, 0.8, 0.035]]) { const s = node("BufferSource", { buffer: hiss, loop: true }), b = node("BiquadFilter", { type: "bandpass", frequency: f, Q }), g = node("Gain", { gain: 0 }); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.45); for (let q = 0.6; q < 1.5; q += 0.13) g.gain.linearRampToValueAtTime(v * any(0.7, 1), a + q); g.gain.exponentialRampToValueAtTime(0.0005, a + 3); chain(s, b, g, fx); s.start(a, Math.random()); s.stop(a + 3.05); }
      for (let i = 0; i < 70; i++) { const q = Math.pow(Math.random(), 1.3) * 2.6; puff(a + 0.1 + q, 0.03, any(0.03, 0.11) * (1 - q / 3.2), any(1000, 2100), 900, "bandpass", 1.2, 0.001); }
    },
    splash: (k = 1) => { const t = now(); puff(t, 0.55, 0.34 * k, 1700, 420, "bandpass", 0.6, 0.015); puff(t + 0.05, 0.8, 0.16 * k, 3200, 1100, "bandpass", 0.5, 0.05); note(130, t, 0.2, 0.22 * k, "sine", 60); for (let i = 0; i < 7; i++) puff(t + 0.15 + any(0, 0.6), 0.05, any(0.05, 0.12) * k, any(1200, 2600), 900, "bandpass", 1.5); },
    thump: (k, soft, spring) => { const t = now(); note(soft ? 85 : 105, t, 0.2, 0.42 * k, "sine", 42); puff(t, soft ? 0.16 : 0.12, (soft ? 0.2 : 0.3) * k, soft ? 420 : 900, soft ? 160 : 260, "lowpass"); if (!soft) puff(t + 0.02, 0.18, 0.09 * k, 2200, 1100, "bandpass", 0.8); if (spring) for (const d of [0.06, 0.13]) puff(t + d, 0.05, 0.1 * k, 1700, 1100, "bandpass", 3); },
    knock: (k, soft) => { const t = now(); note(soft ? 90 : any(125, 165), t, 0.07, 0.16 * k, "sine", 60); puff(t, 0.05, 0.13 * k, soft ? 380 : any(700, 1300), soft ? 200 : 500, "bandpass", 1); },
    light: () => { const t = now(); puff(t, 0.22, 0.32, 500, 2200, "bandpass", 0.7, 0.03); note(75, t, 0.25, 0.3, "sine", 48); },
    crash: () => { const t = now(); note(95, t, 0.22, 0.4, "sine", 45); puff(t, 0.18, 0.4, 1500, 420, "lowpass"); for (let i = 0; i < 9; i++) { const d = any(0.01, 0.34), f = any(300, 620); puff(t + d, 0.06, any(0.12, 0.3) * (1 - d * 1.6), f * 3, f * 2, "bandpass", 2.6); note(f, t + d, 0.06, any(0.04, 0.1), "triangle", f * 0.8); } }, // a crate in pieces: one knock and a lot of loose wood
    smash: (k = 1) => { const t = now(); note(80, t, 0.28, 0.42 * k, "sine", 38); puff(t, 0.2, 0.42 * k, 1400, 300, "lowpass"); for (const [f, v, l] of [[411, 0.1, 0.34], [633, 0.08, 0.28], [1047, 0.06, 0.24], [1733, 0.035, 0.2]]) note(f * any(0.94, 1.06), t + any(0, 0.02), l, v * k, "triangle", f * 0.97); for (let i = 0; i < 5; i++) puff(t + any(0.02, 0.3), 0.04, any(0.06, 0.16) * k, any(1400, 3200), 900, "bandpass", 3); }, // sheet metal
    clank: (k = 1) => { const t = now(), f = any(480, 900); note(f, t, 0.16, 0.09 * k, "triangle", f * 0.96); note(f * 2.71, t, 0.09, 0.04 * k, "triangle", f * 2.6); puff(t, 0.05, 0.12 * k, 1800, 700, "bandpass", 1.5); },
    shatter: () => { const t = now(); puff(t, 0.12, 0.2, 5200, 3000, "highpass"); for (let i = 0; i < 12; i++) note(any(2300, 5200), t + any(0, 0.35), any(0.04, 0.1), any(0.012, 0.035), "sine"); },
    thud: (k = 1) => { const t = now(); note(110, t, 0.16, 0.2 + 0.2 * k, "sine", 60); puff(t, 0.09, 0.2 + 0.15 * k, 900, 340, "lowpass"); note(260, t, 0.07, 0.08, "triangle", 210); },
    creak: () => { const t = now(); let d = 0; for (let i = 0; i < 5; i++) { const f = any(420, 760); puff(t + d, 0.035, any(0.12, 0.26), f * 4, f * 2.5, "bandpass", 3); note(f, t + d, 0.045, any(0.05, 0.1), "triangle", f * 0.75); d += any(0.05, 0.15); } }, // old wood under load: a few uneven cracks
    empty: () => { const t = now(); for (const [d, v] of [[0, 0.12], [0.09, 0.08], [0.17, 0.05]]) puff(t + d, 0.06, v, 900, 400, "bandpass", 1); },
  };

  /* ---- the engine: a long loop of single bangs, one for each cylinder, that plays faster as it revs. Then it goes through the
     exhaust, which rings the same at any speed. That is what keeps it an engine: if the ring rose with the revs it would whistle,
     and if the bangs came slower than about fifty a second it would croak ---- */
  const BANG = 120; // bangs a second in the loop as it is stored
  const motor = (cylinders, uneven) => buffer(96 / BANG, (d) => {
    const n = d.length, own = Array.from({ length: cylinders }, (_, i) => 1 - uneven * (i % 2 ? 0.4 + 0.6 * rnd() : 0.5 * rnd())), late = own.map(() => (rnd() - 0.5) * uneven * 0.55); // no two cylinders alike
    for (let i = 0; i < 96; i++) { const at = Math.round(((i + late[i % cylinders] + (rnd() - 0.5) * 0.12) / 96) * n), v = own[i % cylinders] * (0.75 + 0.5 * rnd()); let lp = 0; for (let j = 0; j < 0.02 * rate; j++) { const t = j / rate, e = Math.min(1, t / 0.0006) * Math.exp(-t / 0.0028); lp += (rnd() * 2 - 1 - lp) * 0.5; d[(at + j + n) % n] += v * (e + lp * 3.4 * Math.min(1, t / 0.0006) * Math.exp(-t / 0.0045)); } }
    let m = 0, top = 0; for (const q of d) m += q / n; for (let i = 0; i < n; i++) { d[i] -= m; top = Math.max(top, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] /= top;
  });
  const exhaust = (modes, len) => buffer(len * 6, (d) => { let lp = 0, sum = 0; const ph = modes.map(() => rnd() * 6.3); for (let i = 0; i < d.length; i++) { const t = i / rate; lp += (rnd() * 2 - 1 - lp) * 0.22; let q = lp * 2.6 * Math.exp(-t / len); modes.forEach(([f, v, k], j) => { q += v * 0.35 * Math.sin(2 * Math.PI * f * t + ph[j]) * Math.exp(-t / (len * k)); }); d[i] = q; sum += q * q; } sum = Math.sqrt(sum); for (let i = 0; i < d.length; i++) d[i] /= sum; });
  const KINDS = { heavy: { cyl: 8, uneven: 0.65, idle: 0.5, top: 1.5, pipe: [[88, 0.45, 1], [143, 0.55, 0.9], [236, 0.8, 0.8], [391, 1, 0.4], [655, 1.1, 0.28], [1130, 1, 0.2], [1900, 0.7, 0.15]] }, light: { cyl: 6, uneven: 0.55, idle: 0.55, top: 1.65, pipe: [[128, 0.35, 0.8], [205, 0.45, 0.8], [340, 0.7, 0.45], [560, 1, 0.3], [940, 1.1, 0.22], [1620, 1, 0.16], [2500, 0.7, 0.12]] } };
  let motors = null, ride = null;
  const go = (p, v, slow = 0.05) => p.setTargetAtTime(v, now(), slow);
  function start(car) { // the sounds that last as long as the run
    stop(); motors = motors || Object.fromEntries(Object.entries(KINDS).map(([k, q]) => [k, { loop: motor(q.cyl, q.uneven), pipe: exhaust(q.pipe, 0.022) }]));
    const all = node("Gain", { gain: 1 }), mix = node("Gain", { gain: 0 }), muffler = node("BiquadFilter", { type: "lowpass", frequency: 900, Q: 0.4 }), thin = node("BiquadFilter", { type: "highpass", frequency: 70, Q: 0.6 }), hard = node("WaveShaper", { curve: Float32Array.from({ length: 513 }, (_, i) => Math.tanh(((i - 256) / 256) * 2.2)) }), src = [];
    chain(hard, thin, muffler, mix, all, fx); const eng = car.b.deck.filter((k) => k === "light" || k === "heavy");
    eng.forEach((k, i) => { const s = node("BufferSource", { buffer: motors[k].loop, loop: true }), g = node("Gain", { gain: (k === "heavy" ? 0.8 : 0.6) / Math.sqrt(eng.length) }), v = ctx.createConvolver(); v.normalize = false; v.buffer = motors[k].pipe; s.playbackRate.value = KINDS[k].idle; chain(s, v, g, hard); s.start(now(), i * 0.31); src.push({ s, k, off: 1 + i * 0.045 }); });
    const layer = (type, f, Q) => { const s = rustle(), b = node("BiquadFilter", { type, frequency: f, Q }), g = node("Gain", { gain: 0 }); chain(s, b, g, all); return { s, b, g }; };
    ride = { all, mix, muffler, src, road: layer("bandpass", 500, 0.7), jet: layer("lowpass", 900, 0.5), roar: layer("bandpass", 130, 0.9), wind: layer("bandpass", 500, 0.35), rev: 0, gear: 0, air: 0, wet: 0, vy: 0, lens: car.ws.map((w) => w.len), calm: 0, pops: 0, blast: false, had: car.rocket };
  }
  function stop(slow = 0.05) { if (!ride) return; const r = ride, t = now(); ride = null; r.all.gain.cancelScheduledValues(t); r.all.gain.setTargetAtTime(0, t, slow); for (const s of [...r.src.map((q) => q.s), r.road.s, r.jet.s, r.roar.s, r.wind.s]) s.stop(t + slow * 6); }
  function drive(c, gas, dt, soil) { // soil: 0 firm, 1 mud, 2 ice
    if (!ride || dt <= 0) return; const r = ride, v = Math.abs(c.vx), up = !c.ws.some((w) => w.hit) && !c.wet, hits = c.ws.filter((w) => w.hit);
    /* revs climb through three gears, drop at each change, and race when the wheels leave the ground */
    const steps = [0, 4.5, 9, 30]; if (v > steps[r.gear + 1] + 0.4 && r.gear < 2) r.gear++; else if (r.gear && v < steps[r.gear] - 0.6) r.gear--;
    const part = Math.max(0, Math.min(1, (v - steps[r.gear]) / (r.gear === 2 ? 9 : 5))), want = gas ? (up ? 0.95 : c.wet ? 0.6 : 0.34 + 0.5 * part) : 0.02 + 0.3 * part; // 0 = ticking over, 1 = flat out
    r.rev += (want - r.rev) * (1 - Math.exp(-dt * (gas ? 9 : 5))); for (const q of r.src) { const K = KINDS[q.k]; go(q.s.playbackRate, (K.idle + (K.top - K.idle) * r.rev) * q.off * (1 + 0.012 * Math.sin(now() * 9.7) * (1 - r.rev)), 0.02); }
    go(r.mix.gain, gas ? 0.045 + 0.012 * r.rev : 0.03 + 0.008 * r.rev, 0.14); go(r.muffler.frequency, gas ? 900 + 900 * r.rev : 600 + 350 * r.rev, 0.16); // foot down opens it up
    /* wheels on the ground, the rocket, the wind */
    go(r.road.g.gain, hits.length && v > 0.4 ? Math.min(0.055, (0.01 + v * 0.0035) * (soil === 1 ? 1.5 : 1)) : 0, 0.04); go(r.road.b.frequency, soil === 1 ? 260 : soil === 2 ? 1700 : 380 + v * 20, 0.08);
    if (c.blast && !r.blast) once.light(); if (r.had > 0 && c.rocket <= 0 && c.s.rockets) once.empty(); r.had = c.rocket; r.blast = c.blast; const b = c.blast ? 0.75 + 0.25 * Math.min(2, c.s.rockets) : 0; go(r.jet.g.gain, 0.12 * b, c.blast ? 0.03 : 0.07); go(r.roar.g.gain, 0.34 * b, c.blast ? 0.03 : 0.09); go(r.jet.b.frequency, any(800, 1100), 0.12);
    go(r.wind.g.gain, Math.min(0.08, Math.abs(c.gust) * 0.002) + (up ? Math.min(0.03, v * 0.002) : 0), 0.4); go(r.wind.b.frequency, 480 + v * 10, 0.3);
    /* what happens once: into the water, landings, stones under a wheel, a balloon lost */
    r.calm -= dt; if (c.wet > 0.12 && r.wet < 0.04 && r.calm < 0) { once.splash(Math.min(1, 0.45 + (Math.abs(r.vy) + v) * 0.05)); r.calm = 0.5; } r.wet = c.wet;
    if (hits.length && r.air > 0.22 && !c.wet) { once.thump(Math.min(0.75, 0.2 + Math.max(0, -r.vy) * 0.06), soil === 1, c.ws.some((w) => w.L > 0.3)); r.calm = 0.16; }
    else if (r.calm < 0 && !c.wet) { let k = 0; c.ws.forEach((w, i) => { k = Math.max(k, (r.lens[i] - w.len) / w.L); }); if (k > 0.22) { once.knock(Math.min(0.6, k * 0.8), soil === 1); r.calm = 0.09; } }
    c.ws.forEach((w, i) => { r.lens[i] = w.len; }); r.air = up ? r.air + dt : 0; r.vy = c.vy; const p = (c.popped || []).length; if (p > r.pops) once.pop(); r.pops = p;
  }

  /* ---- music: warm and bouncy. A strummed and picked guitar, a hopping bass and a tune on bells; while you drive, soft drums join in.
     The last notes ring on over the start of the next round ---- */
  let band = null;
  function song(Offline) {
    const sr = 24000, beat = 60 / 108, bars = 16, len = bars * 4 * beat, n2 = Math.round(len * sr);
    /* bass note, then the chord above it */
    const C = [48, 60, 64, 67, 71], Am = [45, 60, 64, 67, 72], F = [41, 60, 65, 69, 72], G = [43, 59, 62, 67, 71], Em = [40, 59, 64, 67, 71], Dm = [38, 60, 62, 65, 69], chords = [C, Am, F, G, C, Em, F, G, Am, Em, F, C, Dm, Am, F, G];
    const pluck = (n) => { // a nylon string: dull from the start and dying away evenly
      const sec = 2.2, b = ctx.createBuffer(1, Math.round(sec * sr), sr), d = b.getChannelData(0), N = sr / hz(n), M = Math.ceil(N + 0.5), e = M - 0.5 - N, w = new Float32Array(M); let y = 0, m = 0, top = 0;
      for (let i = 0; i < M; i++) { y += (rnd() * 2 - 1 - y) * 0.22; w[i] = y; m += y / M; } for (let i = 0; i < M; i++) w[i] -= m;
      for (let i = 0; i < d.length; i++) { const p = i % M, u = w[p], v = w[(p + 1) % M], z = w[(p + 2) % M]; d[i] = u; w[p] = ((1 - e) * u + v + e * z) * 0.4975; top = Math.max(top, Math.abs(u)); } for (let i = 0; i < d.length; i++) d[i] *= (0.8 / top) * Math.min(1, i / 90, (d.length - i) / 6000); return b;
    };
    const kept = {}, string = (n) => (kept[n] = kept[n] || pluck(n));
    const sw = (q) => (Math.floor(q) + (q % 1 ? 0.58 : 0)) * beat; const stem = (top, play) => { const o = new Offline(1, n2 + sr * 2, sr), g = o.createBiquadFilter(); g.type = "lowpass"; g.frequency.value = top; g.Q.value = 0.4; g.connect(o.destination); play(o, g, 0); return o.startRendering().then((b) => { const r = ctx.createBuffer(1, n2, sr), d = r.getChannelData(0), q = b.getChannelData(0); d.set(q.subarray(0, n2)); for (let i = n2; i < q.length; i++) d[i - n2] += q[i]; return r; }); };
    const tone = (o, to, f, t, v, up, hold, down, type = "sine") => { const s = o.createOscillator(), g = o.createGain(); s.type = type; s.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.setValueAtTime(v, t + up + hold); g.gain.linearRampToValueAtTime(0, t + up + hold + down); s.connect(g); g.connect(to); s.start(t); s.stop(t + up + hold + down + 0.02); };
    const bellnote = (o, to, n, t, v) => { for (const [k, q, l] of [[1, 1, 1.1], [2, 0.2, 0.6], [4, 0.1, 0.25]]) { const s = o.createOscillator(), g = o.createGain(); s.frequency.value = hz(n) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * q, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0003, t + l); s.connect(g); g.connect(to); s.start(t); s.stop(t + l); } };
    /* the tune: [beat in the bar, note]; most bars leave room */
    const tune = [[[0, 76], [0.5, 79], [1.5, 81], [2.5, 79], [3, 76]], [[0.5, 72], [1, 74], [1.5, 76], [2.5, 72]], [[0, 77], [0.5, 81], [1.5, 84], [2.5, 81], [3, 77]], [[0.5, 79], [1.5, 77], [2, 76], [2.5, 74]], [[0, 76], [0.5, 79], [1.5, 84], [2.5, 83], [3, 79]], [[0.5, 76], [1, 79], [1.5, 83], [2.5, 79]], [[0, 81], [0.5, 84], [1.5, 81], [2, 79], [2.5, 77]], [[0, 79], [1.5, 74], [2.5, 79]], [[0, 84], [0.5, 81], [1.5, 84], [2.5, 88]], [[0.5, 83], [1.5, 79], [2.5, 76]], [[0, 77], [0.5, 79], [1, 81], [1.5, 84], [2.5, 81]], [[0, 79], [1.5, 76], [2.5, 72]], [[0, 74], [0.5, 77], [1.5, 81], [2.5, 77], [3, 74]], [[0, 76], [0.5, 79], [1.5, 84], [2.5, 79]], [[0, 81], [0.5, 79], [1.5, 77], [2.5, 76], [3, 74]], [[0, 79], [0.5, 79], [1.5, 83], [2.5, 86]]];
    const calm = stem(4200, (o, to, t0) => chords.forEach((c, b) => {
      const t = t0 + b * 4 * beat; for (const n of c.slice(1)) tone(o, to, hz(n), t, 0.016, 0.3, 4 * beat - 0.3, 0.4, "triangle"); // the held chord, swelling into the next
      [0, 2, 3, 4, 1, 3, 2, 3].forEach((k, i) => { const s = o.createBufferSource(), g = o.createGain(); s.buffer = string(c[k] + (k ? 0 : 12)); g.gain.value = i % 4 ? 0.13 : 0.19; s.connect(g); g.connect(to); s.start(t + sw(i / 2)); });
      for (const q of [0.5, 1.5, 2.5, 3.5]) c.slice(2).forEach((n, k) => { const s = o.createBufferSource(), g = o.createGain(), a = t + sw(q) + k * 0.008; s.buffer = string(n); g.gain.setValueAtTime(0.1, a); g.gain.setTargetAtTime(0, a + 0.11, 0.03); s.connect(g); g.connect(to); s.start(a); s.stop(a + 0.35); }); // little chops between the beats
      for (const [q, n, l] of [[0, c[0], 0.7], [1.5, c[0] + 12, 0.35], [2, c[0] + 7, 0.6], [3, c[0], 0.4], [3.5, c[0] + 7, 0.35]]) { tone(o, to, hz(n), t + sw(q), 0.11, 0.012, l * beat * 0.5, l * beat * 0.5); tone(o, to, hz(n) * 2, t + sw(q), 0.05, 0.012, l * beat * 0.2, l * beat * 0.5, "triangle"); } // the hopping bass
      for (const [q, n] of tune[b]) bellnote(o, to, n, t + sw(q), 0.11);
    }));
    const moving = stem(7000, (o, to, t0) => chords.forEach((c, b) => {
      const t = t0 + b * 4 * beat, hit = (a, type, f, v, l) => { const s = o.createBufferSource(), q = o.createBiquadFilter(), g = o.createGain(); s.buffer = hiss; s.loop = true; q.type = type; q.frequency.value = f; q.Q.value = 0.7; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.003); g.gain.exponentialRampToValueAtTime(0.0004, a + l); s.connect(q); q.connect(g); g.connect(to); s.start(a, (a * 0.37) % 1.5); s.stop(a + l + 0.02); };
      const kick = (q, v) => { const a = t + sw(q), s = o.createOscillator(), g = o.createGain(); s.frequency.setValueAtTime(125, a); s.frequency.exponentialRampToValueAtTime(48, a + 0.09); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, a + 0.2); s.connect(g); g.connect(to); s.start(a); s.stop(a + 0.22); };
      kick(0, 0.34); kick(2, 0.3); if (b % 2) kick(2.5, 0.22); for (const q of b % 8 === 7 ? [1, 3, 3.5] : [1, 3]) { hit(t + sw(q), "bandpass", 1700, 0.24, 0.15); tone(o, to, 210, t + sw(q), 0.07, 0.004, 0.01, 0.07); } for (let i = 0; i < 8; i++) hit(t + sw(i / 2), "highpass", 5500, i % 2 ? 0.07 : 0.04, 0.05); // kick, snap and shaker
      // brushes
    }));
    return Promise.all([calm, moving]);
  }
  let wants = { music: false, fx: false }, driving = false;
  function music(on) {
    go(tune.gain, on ? 0.6 : 0, 0.5); if (on && !band) { band = {}; song(window.OfflineAudioContext || window.webkitOfflineAudioContext).then(([a, b]) => { const t = now() + 0.05; band.beat = node("Gain", { gain: driving ? 1.1 : 0 }); band.src = [a, b].map((q, i) => { const s = node("BufferSource", { buffer: q, loop: true }); s.connect(i ? band.beat : tune); s.start(t); return s; }); band.beat.connect(tune); }).catch(() => { band = null; }); }
    if (!on && band && band.src) { const src = band.src; band = null; for (const s of src) s.stop(now() + 0.4); }
  }
  return {
    once: (k, ...a) => { if (wants.fx) once[k](...a); }, song,
    set(w) { wants = { ...w }; go(fx.gain, w.fx ? 0.72 : 0, 0.02); music(w.music); if (!w.fx) stop(); },
    start(car) { driving = true; if (band && band.beat) go(band.beat.gain, 1.1, 0.3); if (wants.fx) start(car); },
    drive(...a) { if (wants.fx) { if (!ride) start(a[0]); drive(...a); } },
    stop(slow) { driving = false; if (band && band.beat) go(band.beat.gain, 0, 0.9); stop(slow); },
  };
};
