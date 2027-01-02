/* Rules of the levels test: no drawing, no page. Metres, y up. A build = {deck: 10 slots (row 0 then row 1), wheels: 5 slots}. Controls: gas, reverse (which brakes first) and the rocket. */
(function (root) {
  const G = 11, HZ = 240, DT = 1 / HZ, CELL = 0.8, ROW = 0.7, START = 8;
  const PARTS = {
    driver: { name: "Driver", at: "deck", m: 0.8, price: 0, solo: true, tip: "Has to be in the truck" },
    small: { name: "Small wheel", at: "wheel", m: 0.3, r: 0.38, top: 15, mu: 0.85, ice: 0.18, swim: 0.22, price: 10, tip: "Light, cheap" },
    big: { name: "Big wheel", at: "wheel", m: 0.7, r: 0.62, top: 23, mu: 1.2, ice: 0.18, swim: 0.35, price: 25, tip: "Fast, tall" },
    spike: { name: "Spiked wheel", at: "wheel", m: 0.5, r: 0.42, top: 11, mu: 1.9, ice: 0.85, swim: 0.16, price: 10, tip: "Grips anything" },
    paddle: { name: "Paddle wheel", at: "wheel", m: 0.4, r: 0.42, top: 12, mu: 0.75, ice: 0.18, swim: 1, price: 15, tip: "Digs through mud" },
    spring: { name: "Spring", at: "spring", m: 0.15, price: 5, tip: "Softens landings" },
    light: { name: "Small engine", at: "deck", job: "Engine", m: 1, pull: 22, price: 20, tip: "Light, less pull" },
    heavy: { name: "Big engine", at: "deck", job: "Engine", m: 2.4, pull: 38, price: 45, tip: "Strong, heavy" },
    rocket: { name: "Rocket", at: "deck", job: "Extra", m: 0.4, push: 60, price: 25, tip: "Refills as you drive" },
    balloon: { name: "Balloon", at: "deck", job: "Extra", m: 0.1, lift: 15, price: 20, solo: true, tip: "Makes it lighter" },
    float: { name: "Float", at: "deck", job: "Extra", m: 0.2, float: 4.4, price: 15, tip: "Floats in water" },
    ballast: { name: "Ballast", at: "deck", job: "Extra", m: 2.2, price: 5, tip: "Just heavy" },
  };
  /* what each slot on top is for: two engines at most, two extras at most */
  const JOBS = ["Extra", "Engine", "Driver", "Extra", "Engine"];
  const slotX = (i) => (i - 2) * CELL;

  /* ---- levels: corner points of the ground, rounded off; then pits are cut, mud and tunnels are marked ---- */
  /* the run-up is the same everywhere: a bank behind the start, then flat ground */
  const go = (...p) => [[-20, 6], [-6, 0], ...p, [140, p[p.length - 1][1]]];
  const LEVELS = [
    // river
    { id: "hills", world: "river", name: "Green hills", note: "a small engine and big wheels.", finish: 112, line: go([15, 0], [22, 2.6], [29, 0.2], [36, 3.2], [43, 0.4], [45, 0.4], [54, 10.3], [60, 10.3], [71, 1.6]), times: [15.5, 12.5] },
    { id: "meadow", world: "river", name: "Bumpy meadow", note: "a small engine at the front, a rocket and big wheels.", finish: 122, line: go([20, 0], [90, 0]), waves: [[17, 47, 1, 2.9]], pit: [[55, 70.5]], times: [23.5, 19] },
    { id: "ford", world: "river", name: "The ford", note: "a small engine and spiked wheels.", finish: 112, line: go([22, 0], [26, -1.5], [44, -1.5], [53, 12], [69, 12], [80, -2]), water: [[22, 48, -0.7]], times: [13, 11] },
    { id: "footbridge", world: "river", name: "The footbridge", note: "a small engine and small wheels.", finish: 108, line: go([12, 0], [18, 1], [25, 0], [87, 0], [97, 7.4]), thin: [[32, 46, 5.6]], times: [14, 11.5] },
    { id: "river", times: [20.5, 17], name: "The river", note: "a small engine, a float and paddle wheels.", finish: 124,
      line: [[-20, 6], [-6, 0], [20, 0], [28, -3.2], [44, -3.2], [54, 0.8], [140, 0.8]], water: [[20, 54, -0.7]] },
    // rocks
    { id: "pebbles", world: "rocks", name: "The pebble road", note: "a small engine, a rocket and small wheels.", finish: 108, line: go([20, 0], [50, 2.4]), rocks: [[24, 50, 0.5]] },
    { id: "rocks", name: "The rockfall", note: "a big engine, ballast and spiked wheels.", finish: 114, line: go([52, 0], [62, 5.2]), rocks: [[24, 40, 0.62]] },
    { id: "rocktunnel", world: "rocks", name: "The rocky tunnel", note: "a small engine, a rocket and small wheels.", finish: 114, line: go([20, 0], [66, 2.8]), roof: [[26, 62, 3.2]], rocks: [[30, 58, 0.5]] },
    { id: "boulders", world: "rocks", name: "The boulder climb", note: "two small engines and springs on small wheels.", finish: 114, line: go([30, 0], [62, 17], [80, 17], [92, 8]), rocks: [[32, 60, 0.34]] },
    { id: "stairs", world: "rocks", name: "The giant stairs", note: "a big engine, ballast and small wheels.", finish: 114, line: go([57, 0], [66, 5.5]), steps: [[25, 0.5], [33, 0.56], [41, 0.62], [49, 0.68]] },
    // ice
    { id: "slope", world: "ice", name: "The slippery slope", note: "a small engine, a balloon and spiked wheels.", finish: 116, line: go([22, 0], [56, 11], [64, 11], [74, 4]), ice: [[24, 60]] },
    { id: "cave", world: "ice", name: "The ice cave", note: "a big engine and spiked wheels.", finish: 118, line: go([36, 0], [60, 10], [72, 10]), ice: [[24, 70]], roof: [[28, 70, 2]] },
    { id: "ice", name: "The ice bridge", note: "a small engine, a rocket and springs on small wheels.", finish: 112, line: go([88, 0], [102, 6]), ice: [[22, 48], [86, 104]], thin: [[28, 44, 5.7]] },
    { id: "storm", world: "ice", name: "The snowstorm", note: "a big engine, ballast and spiked wheels.", finish: 116, line: go([22, 0], [70, 6]), ice: [[24, 68]], wind: [[26, 70, 17]] },
    { id: "icejump", world: "ice", name: "The frozen jump", note: "a small engine, a rocket and small wheels.", finish: 112, line: go([22, 0], [44, 0], [51, 1.6], [51.1, 0], [64, 0]), ice: [[9, 46]], pit: [[51, 60.5]] },
    // tunnel
    { id: "mudmine", world: "tunnel", name: "The muddy mine", note: "a small engine and three paddle wheels.", finish: 110, line: go([20, 0], [24, -0.6], [58, 1.4]), mud: [[30, 46]], roof: [[24, 60, 2.1]] },
    { id: "tunnel", name: "The mine", note: "a big engine, ballast and small wheels.", finish: 104, line: go([16, 0], [20, 0.8], [24, 0], [44, 0], [61, 12], [76, 12]), roof: [[30, 78, 2]] },
    { id: "broken", world: "tunnel", name: "The broken track", note: "two small engines and springs on small wheels.", finish: 116, line: go([26, 0], [42, 7], [51, 7], [51.1, 5.6], [66, 5.6]), pit: [[47.5, 54]], roof: [[24, 68, 2.6]] },
    { id: "floodmine", world: "tunnel", name: "The flooded mine", note: "a small engine, a float and paddle wheels.", finish: 112, line: go([20, 0], [27, -3], [41, -3], [50, 0.6]), water: [[20, 50, -0.7]], roof: [[22, 58, 5.6]] },
    { id: "shaft", world: "tunnel", name: "The deep shaft", note: "a small engine, a rocket and small wheels.", finish: 114, line: go([20, 0], [32, -8], [46, -8], [60, 2]), roof: [[24, 62, 2.9]], mud: [[33, 44]] },
    // mud
    { id: "puddles", world: "mud", name: "Puddle road", note: "a big engine and three spiked wheels.", finish: 106, line: go([20, 0], [24, -0.5]), mud: [[25, 32], [39, 46], [54, 62]] },
    { id: "mud", name: "The bog", note: "a small engine, a balloon and paddle wheels.", finish: 116, line: go([20, 0], [27, -1.2], [46, -1.2], [52, 1.4], [57, 1.4], [62, 0]), mud: [[28, 44], [62, 74]] },
    { id: "logroad", world: "mud", name: "The log road", note: "a big engine and three spiked wheels.", finish: 114, line: go([20, 0], [24, -0.6], [66, 2.4]), mud: [[26, 34], [48, 54]], rocks: [[29, 35, 0.12], [40, 46, 0.3], [51, 58, 0.12]] },
    { id: "mudhill", world: "mud", name: "The muddy hill", note: "a small engine, a balloon and paddle wheels.", finish: 114, line: go([22, 0], [54, 4], [64, 4], [74, 0]), mud: [[28, 50]] },
    { id: "flood", world: "mud", name: "The flooded road", note: "a small engine, a float and springs on paddle wheels.", finish: 108, line: go([20, 0], [27, -2.8], [37, -2.8], [46, 0]), water: [[20, 44, -0.7]], mud: [[50, 55]] },
    // beach
    { id: "sand", world: "beach", name: "Soft sand", note: "a small engine, a balloon and paddle wheels.", finish: 108, line: go([20, 0], [24, -0.5], [46, -0.5], [60, 7], [76, 7], [88, 0]), mud: [[26, 41]] },
    { id: "pools", world: "beach", name: "Rock pools", note: "a big engine and spiked wheels.", finish: 114, line: go([20, 0], [24, -1.5], [52, -1.5], [62, 5.5]), water: [[20, 56, -0.7]], rocks: [[26, 50, 0.4]] },
    { id: "pier", world: "beach", name: "The old pier", note: "a small engine, a rocket and small wheels.", finish: 112, line: go([48, 0], [48.1, -2.4]), thin: [[26, 42, 5.9]], pit: [[46, 55.3]] },
    { id: "ripples", world: "beach", name: "Sand ripples", note: "a small engine, a rocket and spiked wheels.", finish: 116, line: go([62, 0], [67, 1.4], [67.1, -0.3]), waves: [[24, 56, 0.8, 4]], pit: [[67, 75.5]] },
    { id: "bay", world: "beach", name: "The windy bay", note: "a small engine, a float and paddle wheels.", finish: 110, line: go([20, 0], [27, -2.9], [38, -2.9], [47, 0.6]), water: [[20, 45, -0.7]], wind: [[24, 60, 3]] },
    // wind
    { id: "tailwind", world: "wind", name: "Wind at your back", note: "a small engine, a balloon and small wheels.", finish: 120, line: go([40, 0], [48, 2.4], [48.1, -1]), wind: [[24, 80, -22]], pit: [[48, 71]] },
    { id: "breeze", world: "wind", name: "The breezy hill", note: "a big engine and springs on small wheels.", finish: 116, line: go([20, 0], [30, 2], [36, 2], [52, 11], [62, 11], [74, 3]), wind: [[22, 56, 8]] },
    { id: "wind", name: "The windy pass", note: "two small engines, ballast and small wheels.", finish: 120, line: go([24, 0], [46, 5], [56, 5], [78, 9]), wind: [[26, 50, 22], [58, 80, 24]] },
    { id: "chalk", world: "wind", name: "The chalk steps", note: "a big engine and spiked wheels.", finish: 112, line: go([54, 0], [64, 6]), steps: [[24, 0.42], [30, 0.47], [36, 0.52], [42, 0.57], [48, 0.62]] },
    { id: "swaybridge", world: "wind", name: "The swaying bridge", note: "two small engines and small wheels.", finish: 112, line: go([50, 0], [64, 4]), thin: [[30, 48, 6]], wind: [[24, 66, 22]] },
    // gap
    { id: "firstjump", world: "gap", name: "The first jump", note: "a big engine and springs on small wheels.", finish: 104, line: go([18, 0], [32, 6], [41, 6], [47, 7.6], [47.1, 4.4]), pit: [[47, 57.6]] },
    { id: "ledges", world: "gap", name: "Three ledges", note: "a small engine, a rocket and small wheels.", finish: 114, line: go([24, 0], [32, 3], [40, 3], [40.1, 1.5], [62, 1.5], [62.1, 0], [84, 0], [84.1, -1.5]), pit: [[38, 44.5], [60, 67.2], [82, 89.8]] },
    { id: "gap", name: "The canyon", note: "a big engine and springs on small wheels.", finish: 114, line: [[-20, 7], [-6, 1], [14, 1], [30, 0], [44, 0], [60, 4.4], [60.1, 0.6], [140, 0.6]], pit: [[53, 63.2]] },
    { id: "leap", world: "gap", name: "The long leap", note: "a small engine, a rocket and small wheels.", finish: 120, line: go([18, 0], [40, -8], [50, -8], [58, -5.6], [58.1, -9.6]), pit: [[58, 79]] },
    { id: "duststorm", world: "gap", name: "The dust storm", note: "a big engine, ballast and small wheels.", finish: 114, line: go([20, 0], [44, 3], [50, 4.3], [50.1, 2.4]), wind: [[24, 70, 18]], pit: [[50, 54.5]] },
    // wall
    { id: "snowpass", world: "wall", name: "The snowy pass", note: "a small engine, a balloon and paddle wheels.", finish: 116, line: go([20, 0], [40, 12], [64, 12.8], [76, 4]), mud: [[42, 60]] },
    { id: "peaks", world: "wall", name: "Twin peaks", note: "two small engines and small wheels.", finish: 118, line: go([20, 0], [33, 11], [58, 11], [70, 19], [86, 19], [100, 8]), thin: [[37, 53, 5.9]] },
    { id: "climb", world: "wall", name: "The long climb", note: "a big engine and spiked wheels.", finish: 118, line: go([20, 0], [60, 31], [80, 31], [96, 18]) },
    { id: "cliff", world: "wall", name: "The cliff jump", note: "two small engines and small wheels.", finish: 112, line: go([20, 0], [35, 12], [52, 12], [57, 13.4], [57.1, 8]), pit: [[57, 67.6]] },
    { id: "wall", name: "The wall", note: "a big engine and spiked wheels.", finish: 116, line: go([22, 0], [34, 5.5], [42, 5.5], [57, 21], [76, 21], [92, 10]) },
    // volcano
    { id: "craters", world: "volcano", name: "The craters", note: "a small engine, a balloon and small wheels.", finish: 120, line: go([20, 0], [27, -3], [32, -3], [39, 0.8], [44, 0.8], [51, -3.2], [56, -3.2], [64, 1.5]), mud: [[27, 33], [50, 56]] },
    { id: "ash", world: "volcano", name: "Deep ash", note: "a big engine and three spiked wheels.", finish: 114, line: go([20, 0], [24, -0.5], [66, 1.4]), mud: [[30, 39]] },
    { id: "lavajump", world: "volcano", name: "The lava jump", note: "a small engine, a rocket and small wheels.", finish: 118, line: go([24, 0], [44, -7], [54, -7], [60, -5.2], [60.1, -7.4]), rocks: [[26, 42, 0.4]], pit: [[60, 73]] },
    { id: "crust", world: "volcano", name: "The thin crust", note: "a small engine, a balloon and paddle wheels.", finish: 112, line: go([66, 0], [70, 0.6]), thin: [[26, 44, 5.5]], mud: [[52, 62]] },
    { id: "lastmile", world: "volcano", name: "The last mile", note: "a big engine and small wheels.", finish: 122, line: go([52, 0], [59, 1.6], [59.1, 0], [104, 0], [114, 5]), rocks: [[24, 32, 0.3]], mud: [[37, 44]], pit: [[59, 67]] },
  ];
  /* the parts on the shelf grow with the first levels: what is new on level 1, 2, 3 ... */
  const NEW = [["small", "big", "light", "heavy"], ["rocket"], ["spike"], ["spring"], ["paddle", "float"], [], ["ballast"], [], [], [], ["balloon"]];
  /* one part that may not be used on some levels, so a truck that wins one place has to be rebuilt for the next (picked with tools/pickbans.js) */
  const NO = {
    ford: "big",
    tunnel: "balloon",
    rocktunnel: "balloon", storm: "rocket", icejump: "spike", mudmine: "rocket", broken: "float", puddles: "paddle",
    mud: "small", logroad: "balloon", flood: "light", ripples: "balloon", bay: "rocket", tailwind: "heavy", breeze: "light",
    wind: "heavy", chalk: "light", duststorm: "paddle", snowpass: "small", peaks: "heavy", climb: "light", cliff: "rocket", wall: "balloon", gap: "rocket",
    ash: "balloon", lavajump: "heavy", crust: "rocket", lastmile: "balloon",
  };
  /* many levels care about weight, and neighbours want the opposite: a weak bridge [from, to, the most it holds] or a gate that only a heavy truck opens (in OB). A balloon counts as less weight */
  const WEAK = {
    pebbles: [13.5, 20.5, 5.2], rocktunnel: [14, 21, 6.1], boulders: [18, 26, 5.7], slope: [13.5, 20, 5.7], mudmine: [13, 19.4, 5.7], broken: [14, 21, 6.1], mud: [13, 19.2, 5.7], mudhill: [15, 23, 5.2], sand: [13, 19.4, 5.2], ledges: [13.5, 21, 5.7], leap: [42, 48.6, 6.1], cliff: [39, 47.5, 6.1], craters: [76, 83, 5.4], lavajump: [13.5, 21, 5.7],
  };
  /* things standing on the track, from level 6 on: crate = smash it with speed and weight, or ram it a few times (need = how hard); log = drive over it; ramp = jump the tyres behind it;
     seesaw = tips once the truck is past the middle; gate = a press: a wall while it is down, and it crushes what stands under it;
     scale = a plate in front of a bar: the bar only goes up for a truck that weighs enough */
  const crate = (x, need) => ({ t: "crate", x, need }), log = (x, r) => ({ t: "log", x, r }), ramp = (x, h, n) => ({ t: "ramp", x, h, n, len: 3.4 }), seesaw = (x, h = 0.8) => ({ t: "seesaw", x, h, len: 6.4 }), gate = (x, every = 3) => ({ t: "gate", x, every }), scale = (x, need) => ({ t: "scale", x, need });
  const lip = (x, h, len = 5) => ({ t: "ramp", x, h, n: 0, len, curve: true }); // a curved ramp: fast enough, and the truck goes over backwards
  const OB = {
    hills: [lip(75, 3, 4.8)], meadow: [lip(50, 1.8, 4.9), lip(86, 3, 4.8)], ford: [lip(63.5, 3.6, 5)], footbridge: [lip(58, 3, 4.8)], river: [lip(66, 2.8, 4.8), lip(91, 3.1, 4.8)],
    pebbles: [lip(66, 2.8, 4.8), crate(100, 50)],
    rocks: [scale(19, 6), crate(46, 75), lip(78, 3, 4.8), gate(109)],
    rocktunnel: [lip(80, 2.8, 4.8), gate(109)],
    boulders: [lip(75, 2.6, 4.8)],
    stairs: [scale(20, 6), lip(80, 3, 4.8), gate(109)],
    slope: [lip(88, 2.8, 4.8)],
    cave: [scale(22, 6), crate(76, 55), lip(91, 3, 4.8)],
    ice: [log(19, 0.4), lip(58, 3, 4.8)],
    storm: [scale(19, 6.4), crate(76, 50), lip(90, 3, 4.8)],
    icejump: [lip(76, 3.2, 5), crate(107, 60)],
    mudmine: [crate(65, 50), lip(80, 3, 4.8)],
    tunnel: [crate(38, 60), scale(88, 6), gate(96)],
    broken: [seesaw(76), lip(92, 3, 4.8)],
    floodmine: [lip(74, 3, 4.8), crate(106, 45)],
    shaft: [scale(18, 6), log(68, 0.4), lip(86, 3, 4.8)],
    puddles: [scale(18.5, 6), log(35.5, 0.3), lip(78, 3, 4.8)],
    mud: [lip(89, 2.8, 4.8)],
    logroad: [lip(83, 3, 4.8), gate(109)],
    mudhill: [crate(60, 50), lip(87, 3, 4.8)],
    flood: [lip(70, 3, 4.8), crate(102, 45)],
    sand: [lip(71, 2.6, 4.8)],
    pools: [scale(72, 6), lip(88, 3, 4.8)],
    pier: [lip(76, 3, 4.8), crate(107, 45)],
    ripples: [lip(91, 3, 4.8)],
    bay: [lip(72, 3, 4.8), crate(104, 50)],
    tailwind: [lip(95, 3, 4.8)],
    breeze: [crate(33.5, 45), lip(88, 3, 4.8)],
    wind: [crate(54, 60), lip(93, 3, 4.8)],
    chalk: [scale(19, 6), lip(80, 3, 4.8), log(108, 0.4)],
    swaybridge: [lip(81, 3, 4.8)],
    firstjump: [scale(17, 6), lip(73, 3, 4.8)],
    ledges: [],
    gap: [scale(22, 6), crate(37, 30), lip(82, 3.2, 5)],
    leap: [lip(97, 3, 4.8)],
    duststorm: [scale(18.5, 6), crate(63, 55), lip(84, 3, 4.8)],
    snowpass: [lip(89, 3.2, 5)],
    peaks: [lip(81, 2.6, 4.8)],
    climb: [lip(74, 2.8, 4.8)],
    cliff: [lip(83, 3, 4.8)],
    wall: [scale(18, 6), lip(71, 2.8, 4.8)],
    craters: [lip(95, 3, 4.8)],
    ash: [scale(19, 6), seesaw(71), lip(87, 3, 4.8)],
    lavajump: [lip(91, 3, 4.8)],
    crust: [log(49.5, 0.36), lip(82, 3, 4.8)],
    lastmile: [scale(17, 6), crate(48, 40), lip(80, 3.2, 5)],
  };
  for (const L of LEVELS) { if (L.roof) for (const q of L.roof) q[2] = Math.round((q[2] + 0.38) * 100) / 100; L.ob = OB[L.id] || []; if (WEAK[L.id]) L.thin = [WEAK[L.id]]; const sc = L.ob.find((o) => o.t === "scale"); L.most = L.thin ? L.thin[0][2] : 0; L.least = sc ? sc.need : 0; L.world = L.world || L.id; L.times = L.times || [15, 12]; L.no = NO[L.id] || ""; }
  /* the difficulties: the same levels and star times, but less to spend on parts */
  const MODES = [{ id: "easy", name: "Easy", money: 125 }, { id: "medium", name: "Medium", money: 100 }, { id: "hard", name: "Hard", money: 75 }];
  const STEP = 0.1, N = 1700, LOW = 250; // from x = -25
  function prepare(L) {
    const raw = new Float64Array(N), H = new Float64Array(N);
    let k = 0;
    for (let i = 0; i < N; i++) { const x = (i - LOW) * STEP; while (k < L.line.length - 2 && x > L.line[k + 1][0]) k++; const [a, b] = [L.line[k], L.line[k + 1]], t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); raw[i] = x < a[0] ? a[1] : a[1] + (b[1] - a[1]) * t; }
    const w = 14; // corners rounded over 2.8 m
    for (let i = 0; i < N; i++) { let s = 0; for (let j = -w; j <= w; j++) s += raw[Math.max(0, Math.min(N - 1, i + j))]; H[i] = s / (2 * w + 1); }
    for (const [a, b, h, len] of L.waves || []) { const n = Math.round((b - a) / len), l = (b - a) / n; for (let i = 0; i < N; i++) { const x = (i - LOW) * STEP; if (x > a && x < b) H[i] += (h * (1 - Math.cos(((x - a) / l) * Math.PI * 2))) / 2; } }
    for (const [x0, h] of L.steps || []) for (let i = 0; i < N; i++) H[i] += h * Math.max(0, Math.min(1, ((i - LOW) * STEP - x0) / 0.3)); // sharp edges, not rounded over
    L.lid = H.slice();
    for (const [a, b] of L.pit || []) { const deep = at(H, b + 0.5) - 7.6; for (let i = 0; i < N; i++) { const x = (i - LOW) * STEP; if (x > a && x < b) H[i] = deep; } }
    for (const [a, b, h] of L.rocks || []) for (let c = a, j = 1; c < b; j++) { // boulders: round tops of different sizes
      const q = Math.abs(Math.sin(j * 57.3 + a)), r = h * (0.7 + 0.5 * q), w = r * 1.5; for (let i = 0; i < N; i++) { const u = ((i - LOW) * STEP - c) / w; if (Math.abs(u) < 1) H[i] = Math.max(H[i], at(L.base || (L.base = H.slice()), (i - LOW) * STEP) + r * (1 - u * u)); } (L.stones = L.stones || []).push([c, w, r]); c += w * 2 + 0.3 + q * 1.1;
    }
    L.bare = H.slice(); // what the pictures show: the logs and ramps are drawn on top of it
    for (const o of L.ob || []) {
      const top = (x) => o.t === "log" ? (Math.abs(x - o.x) < o.r ? Math.sqrt(o.r * o.r - (x - o.x) ** 2) + o.r * 0.35 : 0) : o.t !== "ramp" ? 0 : x > o.x && x < o.x + o.len ? (o.curve ? swoop(o, x - o.x) : (o.h * (x - o.x)) / o.len) : tyre(o, x);
      for (let i = 0; i < N; i++) { const h = top((i - LOW) * STEP); if (h > 0) H[i] = L.bare[i] + h; }
    }
    L.H = H; L.rolls = {}; return L;
  }
  const swoop = (o, u) => { const R = (o.len * o.len + o.h * o.h) / (2 * o.h); return R - Math.sqrt(Math.max(0, R * R - u * u)); }; // a curved ramp is part of a circle, so the truck is still turning when it leaves it
  const TYRE = 0.44, tyre = (o, x) => { const u = (x - o.x - o.len) / (TYRE * 2); if (u < 0 || u >= o.n) return 0; const d = (u - Math.floor(u) - 0.5) * 2 * TYRE; return 0.12 + Math.sqrt(Math.max(0, TYRE * TYRE - d * d)); }; // the tyres behind a ramp, half sunk
  const at = (arr, x) => { const p = Math.max(0, Math.min(N - 2, x / STEP + LOW)), i = Math.floor(p); return arr[i] + (arr[i + 1] - arr[i]) * (p - i); };
  const grade = (arr, x) => (at(arr, x + 0.08) - at(arr, x - 0.08)) / 0.16;
  /* where a wheel's centre runs when it rolls over the ground */
  function roll(L, r) {
    if (L.rolls[r]) return L.rolls[r];
    const out = new Float64Array(N), k = Math.floor(r / STEP);
    for (let i = 0; i < N; i++) { let best = -1e9; for (let j = -k; j <= k; j++) { const q = i + j; if (q < 0 || q >= N) continue; const y = L.H[q] + Math.sqrt(r * r - j * j * STEP * STEP); if (y > best) best = y; } out[i] = best; }
    return (L.rolls[r] = out);
  }
  LEVELS.forEach(prepare);
  const ground = (L, x) => at(L.H, x);
  /* a seesaw: y of the plank at x, or far below when x is not on it. s = {t: slope now} */
  const plank = (L, o, s, x) => (Math.abs(x - o.x) > o.len / 2 ? -1e9 : at(L.bare, o.x) + o.h + (x - o.x) * s.t);
  const WALL = 1.5, PRESS = 0.6, PLATE = 6.4, armAt = (o, s) => 0.15 + 3.2 * s.up; // how high crates are stacked; how wide the press is; how high it hangs
  /* the press over one round: up quickly, a while at the top, a shake, and down with a bang */
  const press = (o, t) => { const k = (t / o.every) % 1; return k < 0.14 ? k / 0.14 : k < 0.64 ? 1 : k < 0.71 ? 1 - (k - 0.64) / 0.07 : 0; }, shaky = (o, t) => { const k = (t / o.every) % 1; return k > 0.52 && k < 0.64; };
  const under = (L, x) => at(L.base || L.H, x); // without the boulders
  const lid = (L, x) => at(L.lid, x); // without the boulders and without the gaps
  /* 0 outside the mud, 1 inside, easing in over a metre */
  const inside = (list, x) => { let m = 0; for (const q of list || []) m = Math.max(m, Math.min(1, x - q[0], q[1] - x)); return Math.max(0, m); };
  const muddy = (L, x) => inside(L.mud, x);
  const icy = (L, x) => inside(L.ice, x);
  const waterAt = (L, x) => { for (const [a, b, y] of L.water || []) if (x > a && x < b) return y; return -1e9; };
  /* gusts come and go every four seconds, the same on every run */
  const windAt = (L, x, t) => { for (const [a, b, f] of L.wind || []) if (x > a && x < b) return f * Math.min(1, x - a, b - x) * (0.75 + 0.35 * Math.sin(t * 1.6)); return 0; };
  const roofAt = (L, x) => { for (const [a, b, h] of L.roof || []) if (x > a && x < b) { const g = (at(L.lid, x + 1.5) - at(L.lid, x - 1.5)) / 3; return at(L.lid, x) + h * Math.hypot(1, g) + Math.max(0, (at(L.lid, x - 1.5) + at(L.lid, x + 1.5)) / 2 - at(L.lid, x)); } return 1e9; };

  /* ---- a build ---- */
  const starter = (L) => { const k = L && L.no === "small" ? "spike" : "small"; return { deck: [null, null, "driver", null, L && L.no === "light" ? null : "light", null, null, null, null, null], wheels: [{ k }, null, null, null, { k }] }; };
  const BURN = 3, REFILL = 2.5; // seconds of rocket fuel; seconds of driving that fill it again
  const cost = (b) => b.deck.reduce((a, k) => a + (k ? PARTS[k].price : 0), 0) + b.wheels.reduce((a, w) => a + (w ? PARTS[w.k].price + (w.s ? PARTS.spring.price : 0) : 0), 0);
  function stats(b) {
    let m = 2, x = 0, y = -0.2, pull = 0, lift = 0, rockets = 0;
    const add = (pm, px, py) => { m += pm; x += pm * px; y += pm * py; };
    b.deck.forEach((k, i) => { if (!k) return; const p = PARTS[k]; add(p.m, slotX(i % 5), 0.35 + ROW * Math.floor(i / 5)); pull += p.pull || 0; lift += p.lift || 0; if (k === "rocket") rockets++; });
    b.wheels.forEach((w, i) => { if (w) add(PARTS[w.k].m + (w.s ? 0.15 : 0), slotX(i), -0.4); });
    x /= m; y /= m;
    let I = 2 * (1.4 + x * x + y * y);
    b.deck.forEach((k, i) => { if (k) { const dx = slotX(i % 5) - x, dy = 0.35 + ROW * Math.floor(i / 5) - y; I += PARTS[k].m * (dx * dx + dy * dy + 0.09); } });
    b.wheels.forEach((w, i) => { if (w) { const dx = slotX(i) - x, dy = -0.4 - y; I += PARTS[w.k].m * (dx * dx + dy * dy + 0.08); } });
    return { m, x, y, I, pull, lift: Math.min(lift, m * G * 0.7), rockets };
  }
  const weight = (s) => Math.round((s.m - s.lift / G) * 10) / 10; // what bridges and gates feel, rounded the way the page shows it
  function problem(b) {
    const on = b.wheels.map((w, i) => (w ? i : -1)).filter((i) => i >= 0);
    if (!b.deck.includes("driver")) return "It needs a driver";
    if (on.length < 2) return "It needs at least two wheels";
    if (!b.deck.some((k) => k && PARTS[k].pull)) return "It needs an engine";
    const s = stats(b);
    if (s.x < slotX(on[0])) return "It will tip over backwards";
    if (s.x > slotX(on[on.length - 1])) return "It will tip over forwards";
    return "";
  }
  const holds = (b, k) => !!k && (k === "spring" ? b.wheels.some((w) => w && w.s) : b.deck.includes(k) || b.wheels.some((w) => w && w.k === k));
  /* takes a part off a build for good; says whether it was there */
  const strip = (b, k) => { if (!holds(b, k)) return false; b.deck = b.deck.map((q) => (q === k ? null : q)); b.wheels = b.wheels.map((w) => (!w || w.k === k ? null : k === "spring" ? { k: w.k } : w)); return true; };
  /* may this part go in this slot? returns the reason it can't, or "" */
  function refuse(b, k, zone, i) {
    const p = PARTS[k];
    if (p.at === "spring") return zone !== "wheel" ? "Springs go on a wheel" : !b.wheels[i] ? "Put a wheel there first" : b.wheels[i].s ? "That wheel already has a spring" : "";
    if (p.at !== zone) return p.at === "wheel" ? "Wheels go under the frame" : "That goes on top of the frame";
    if (zone === "wheel") { for (const j of [i - 1, i + 1]) { const w = b.wheels[j]; if (w && PARTS[w.k].r + p.r > CELL + 0.05) return "Big wheels need more room"; } return ""; }
    if (i === 2) return k === "driver" ? "" : "That's the driver's seat";
    if (k === "driver") return "The driver stays in the seat";
    if (i > 4) return "There's no slot there";
    if (p.job !== JOBS[i]) return p.job === "Engine" ? "Engines go in an engine slot" : "That goes in an extra slot";
    return "";
  }

  /* ---- driving ---- */
  function makeCar0(b, L) {
    const s = stats(b), ws = [];
    const count = b.wheels.filter(Boolean).length, press = (s.m * G - s.lift) / count / 28; // load on one wheel, 1 = a small car on two
    b.wheels.forEach((w, i) => {
      if (!w) return;
      const p = PARTS[w.k], len = w.s ? 0.5 : 0.16, bog = Math.min(1.6, press * Math.pow(0.4 / p.r, 1.6)); // how badly it sinks
      ws.push({ i, k: w.k, lx: slotX(i) - s.x, ly: -0.15 - s.y, L: len, len, r: p.r, top: p.top, mu: p.mu, ice: p.ice, swim: p.swim, path: roll(L, p.r), n: 0, spin: 0, sv: 0, hit: false, bog });
    });
    const pts = [[-2, 0], [2, 0], [-2, -0.2], [2, -0.2], [0, -0.2]], bal = [], fl = [];
    let head = null;
    b.deck.forEach((k, i) => {
      if (!k) return;
      const x = slotX(i % 5) - s.x, y = ROW * Math.floor(i / 5) - s.y;
      if (k === "driver") head = [x, y + 0.9];
      else if (k === "float") fl.push([x, -s.y - 0.1]);
      else if (k === "balloon") bal.push({ i, x, y: y + 1.26, pop: 0 });
      else pts.push([x + s.x - 0.36, y + s.y + 0.76], [x + s.x + 0.36, y + s.y + 0.76]);
    });
    let up = 0.8;
    for (const w of ws) up = Math.max(up, w.r + w.L * 0.65 - w.ly);
    const over = (i) => ({ rocket: 0.62, ballast: 0.8 })[b.deck[i]] || 0, tops = [[-2, -0.75, Math.max(0.45, over(0))], [-0.75, 0.75, 1.25], [0.75, 2, Math.max(0.62, over(3) + 0.1)]].map(([p, q, h]) => [p - s.x, q - s.x, h - s.y]); // how high the bed, the cab and the bonnet are
    return { b, L, s, ws, tops, head, bal, fl, wet: 0, low: 0, gust: 0, crack: 0, slip: 0, strain: 0, jam: false, best: START, idle: 0, ob: (L.ob || []).map((o) => o.t === "crate" ? { hp: o.need, gone: 0, hit: 0 } : o.t === "seesaw" ? { t: (2 * o.h) / o.len, v: 0 } : o.t === "gate" || o.t === "scale" ? { up: 0 } : {}), reach: Math.max(2, ...ws.map((w) => slotX(w.i) + w.r)) - s.x, tail: Math.max(2, ...ws.map((w) => w.r - slotX(w.i))) + s.x, pts: pts.map((p) => [p[0] - s.x, p[1] - s.y]), x: START, y: ground(L, START) + up, a: 0, vx: 0, vy: 0, w: 0, rocket: BURN, blast: false, t: 0, still: 0, mark: START, over: "", moved: false };
  }
  /* the steepest way up under the truck. The far edge of a gap does not count: that is a wall */
  const throws = (L, c) => { let g = 0; for (const u of [-1.6, 0, 1.6]) { const x = c.x + u, a = at(L.H, x - 0.5), b = at(L.H, x + 0.5), flat = at(L.lid, x + 0.5) - at(L.lid, x - 0.5); g = Math.max(g, Math.abs(b - a) > 1.2 ? Math.abs(flat) : Math.abs(b - a)); } return g; };
  const GIVE = 1.2; // seconds a weak bridge holds a truck that is too heavy
  function step0(c, gasKey, fireKey, backKey) {
    if (c.over) return;
    if (gasKey || backKey || (fireKey && c.s.rockets)) c.moved = true;
    const { s, L } = c, M = s.m, cs = Math.cos(c.a), sn = Math.sin(c.a), n = c.ws.length, back = !!backKey, gas = (gasKey || (fireKey && s.rockets > 0)) && !back, saws = (L.ob || []).map((o, i) => (o.t === "seesaw" ? [o, c.ob[i], 0] : 0)).filter(Boolean);
    let slip = false, wants = false;
    let fx = 0, fy = -M * G, tq = 0, load = 0, kick = 0, grounded = false;
    const live = c.bal.filter((q) => !q.pop);
    for (const q of live) { const F = s.lift / c.bal.length, rx = q.x * cs - q.y * sn; fy += F; tq += rx * F * 0.5; }
    for (const w of c.ws) load += w.n;
    for (const w of c.ws) {
      const mx = c.x + w.lx * cs - w.ly * sn, my = c.y + w.lx * sn + w.ly * cs, mud = muddy(L, mx), sink = mud * Math.min(0.55, 0.4 * w.bog) * w.r;
      const saw = saws.find(([o]) => Math.abs(mx - o.x) < o.len / 2 + 0.6);
      const path = (x) => { const y = at(w.path, x); return saw ? Math.max(y, plank(L, saw[0], saw[1], x) + w.r * Math.hypot(1, saw[1].t)) : y; };
      const gap = (l) => my - cs * l - path(mx + sn * l) + sink;
      const share = load > 0 ? w.n / load : 1 / n;
      w.hit = false; w.n = 0;
      if (cs < 0.15 || gap(w.L) >= 0) { w.len += (w.L - w.len) * 0.08; w.sv = gas ? Math.min(30, w.sv + 60 * DT) : back ? Math.max(-14, w.sv - 60 * DT) : w.sv * 0.99; w.spin += w.sv * DT; continue; }
      let lo = 0, hi = w.L, deep = 0;
      if (gap(0) < 0) { deep = -gap(0); hi = 0; } else for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (gap(mid) >= 0) lo = mid; else hi = mid; }
      w.len = hi; w.hit = grounded = true;
      const cx = mx + sn * hi, cy = my - cs * hi, g = saw ? (path(cx + 0.08) - path(cx - 0.08)) / 0.16 : grade(w.path, cx), q = 1 / Math.hypot(1, g), nx = -g * q, ny = q;
      const rx = cx - nx * w.r - c.x, ry = cy - ny * w.r - c.y;
      const vx = c.vx - c.w * ry, vy = c.vy + c.w * rx, vn = vx * nx + vy * ny, vt = vx * ny - vy * nx;
      const k = (M * G) / n / (0.35 * w.L), d = 1.7 * Math.sqrt((k * M) / n);
      let Nf = k * (w.L - hi) - d * vn;
      if (deep) Nf += (M / n) * (2600 * Math.min(0.3, deep) * q - 45 * Math.min(0, vn));
      Nf = Math.max(0, Math.min(Nf, M * G * 6)); w.n = Nf; if (saw && path(cx) > at(w.path, cx) + 0.001) saw[2] += Nf * (cx - saw[0].x);
      let ft = 0;
      const ice = icy(L, mx), grip = w.mu * (1 - 0.35 * mud) * (1 - ice * (1 - w.ice)) * Nf;
      if (gas) ft += share * s.pull * (0.42 / w.r + 0.25) * 1.75 * Math.max(0, 1 - vt / w.top);
      else if (back) ft -= vt > 0.5 ? M * G * 0.75 * share : share * s.pull * (0.42 / w.r + 0.25) * 1.75 * Math.max(0, 1 + vt / (w.top * 0.45)); // brakes while it rolls forward, then backs up
      else ft -= Math.max(-1, Math.min(1, vt * 1.5)) * M * G * 0.42 * share; // off the gas the car slows, stops, and holds where it is
      if (gas) { wants = true; if (ft > grip * 1.05 && Nf > 0) slip = w.slip = true; else w.slip = false; } else w.slip = false;
      ft = Math.max(-grip, Math.min(grip, ft)); if (c.block && gas && ft > 0) { ft *= 0.1; slip = w.slip = true; } // pushing against crates or a gate: the wheels only spin
      if (gas || back) kick += ft; // the engine twists the frame the other way: the nose comes up
      if (mud) ft -= Math.max(-1, Math.min(1, vt * 2)) * mud * w.bog * (w.k === "paddle" ? 0.55 : 1) * (1.0 * Nf + 0.02 * Nf * Math.abs(vt)); // mud holds on to the wheel
      const Fx = nx * Nf + ny * ft, Fy = ny * Nf - nx * ft;
      fx += Fx; fy += Fy; tq += rx * Fy - ry * Fx; w.sv = gas && (mud || w.slip) ? Math.max(vt / w.r, w.slip ? 13 : 9) : back && mud ? Math.min(vt / w.r, -6) : vt / w.r; w.spin += w.sv * DT;
    }
    tq += kick * 0.2;
    /* water: every wet part is pushed up, everything wet is slowed, and turning wheels paddle */
    c.wet = 0;
    if (L.water) {
      const push = (qx, qy, vol, h) => { const X = c.x + qx * cs - qy * sn, Y = c.y + qx * sn + qy * cs, top = waterAt(L, X), k = Math.max(0, Math.min(1, (top - Y) / h + 0.5)); if (k) { const F = vol * G * k; fy += F; tq += (X - c.x) * F; } return k; };
      let k = 0; for (const u of [-1.4, 0, 1.4]) k += push(u - s.x, -0.05 - s.y, 0.5, 0.5) / 3;
      for (const [u, v] of c.fl) push(u, v, PARTS.float.float, 0.7);
      let go = 0; for (const w of c.ws) { const q = push(w.lx, w.ly - w.len, w.r * w.r * 3.4, w.r * 2); k = Math.max(k, q * 0.7); if (q && (gas || back) && !w.hit) go += (q * w.swim * s.pull * (gas ? 1.5 : -0.9)) / n; }
      if (k > 0) { c.wet = k; const v = Math.max(0, 1 - Math.abs(c.vx) / 8); fx += go * v * cs; fy += go * v * sn; fx -= k * M * c.vx * (0.25 + 0.1 * Math.abs(c.vx)); fy -= k * M * c.vy * 2.2; tq -= k * s.I * (c.w * 3 + Math.sin(c.a) * 5); }
    }
    c.gust = windAt(L, c.x, c.t); fx -= c.gust * (1 + 0.4 * live.length);
    for (const [a, b, most] of L.thin || []) if (c.x > a && c.x < b && weight(s) > most) { c.crack += Math.max(DT, (GIVE * Math.abs(c.vx) * DT) / (0.6 * (b - a))); fx -= M * c.vx * 1.5; if (c.crack > GIVE) c.over = "ice"; } // it cracks and holds the truck back, then gives way, however fast you are
    c.blast = !!fireKey && s.rockets > 0 && c.rocket > 0;
    if (c.blast) { const F = PARTS.rocket.push * s.rockets * (grounded ? 0.35 : 1); c.rocket -= DT; fx += F * cs; fy += F * (sn * 0.6 + 0.1); } else if (c.rocket < BURN && !fireKey) c.rocket = Math.min(BURN, c.rocket + (BURN / REFILL) * Math.min(1, Math.abs(c.vx) / 4) * DT); // it fills up again as the truck drives. Weaker on the ground, or it would beat every map alone
    if (!grounded && !c.wet) tq -= (Math.sin(c.a - 0.05) * 9 + c.w * 3.2) * s.I; // rights itself in the air, since there is no key for it
    let scrape = false;
    for (const p of c.pts) {
      const rx = p[0] * cs - p[1] * sn, ry = p[0] * sn + p[1] * cs, X = c.x + rx, Y = c.y + ry; let dep = ground(L, X) - Y; for (const [o, q] of saws) dep = Math.max(dep, plank(L, o, q, X) - Y);
      const top = Y - roofAt(L, X);
      if (top > 0) { if (top > 0.14) { c.over = "roof"; return; } fy -= M * 500 * top; }
      if (dep <= 0) continue;
      scrape = true;
      const g = Math.max(-3, Math.min(3, grade(L.H, X))), q = 1 / Math.hypot(1, g), nx = -g * q, ny = q, vx = c.vx - c.w * ry, vy = c.vy + c.w * rx, vn = vx * nx + vy * ny, vt = vx * ny - vy * nx;
      const Nf = Math.max(0, Math.min(M * G * 6, M * (900 * dep * q - 14 * vn))), ft = -Math.max(-1, Math.min(1, vt * 2)) * 0.4 * Nf, Fx = nx * Nf + ny * ft, Fy = ny * Nf - nx * ft;
      fx += Fx; fy += Fy; tq += rx * Fy - ry * Fx;
    }
    for (const q of live) { const X = c.x + q.x * cs - q.y * sn, Y = c.y + q.x * sn + q.y * cs; if (Y + 0.45 > roofAt(L, X) || Y - 0.3 < ground(L, X)) pop(c, q); }
    for (const [o, q, load] of saws) { const T = (2 * o.h) / o.len; q.v = Math.max(-1.6, Math.min(1.6, (q.v - (load / 60) * DT) * (1 - 1.5 * DT))); q.t += q.v * DT; if (Math.abs(q.t) > T) { q.t = Math.sign(q.t) * T; q.v = 0; } }
    fx -= 0.006 * M * c.vx * Math.abs(c.vx);
    const rose = c.vy; c.vx += (fx / M) * DT; c.vy += (fy / M) * DT;
    if ((grounded || scrape) && !c.blast) c.vy = Math.min(c.vy, Math.max(rose, 0.8 + Math.abs(c.vx) * Math.max(0, Math.min(0.75, throws(L, c))))); // the ground carries the truck up a slope but never throws it
    c.w = Math.max(-6, Math.min(6, c.w + (tq / s.I) * DT));
    c.x += c.vx * DT; c.y += c.vy * DT; c.a += c.w * DT; if (c.moved) c.t += DT;
    if (c.x < START - 2.6) { c.x = START - 2.6; c.vx = Math.max(0, c.vx); } // the tyre wall behind the start
    c.block = false; (L.ob || []).forEach((o, i) => block(c, o, c.ob[i]));
    const hx = c.x + c.head[0] * cs - c.head[1] * sn, hy = c.y + c.head[0] * sn + c.head[1] * cs;
    if (hy + 0.2 > roofAt(L, hx) + 0.1) c.over = "roof";
    else if (hy - 0.2 < ground(L, hx)) c.over = "head";
    const wl = waterAt(L, hx); if (hy - 0.2 < wl) c.low += DT; else c.low = 0; // water over the bonnet for half a second, or over the driver at once
    if (hy + 0.1 < wl || c.low > 0.5) c.over = "sunk";
    for (const [a, b] of L.pit || []) if (c.x > a - 1 && c.x < b + 1 && c.y < at(L.H, b + 0.5) - 1.6) c.over = "pit";
    if (!c.over && c.x >= L.finish) c.over = "win";
    // nothing ends a run that is stuck; the page offers a way out when the truck has not moved for a while, or has got no further for longer
    if (Math.abs(c.x - c.mark) > 0.6) { c.mark = c.x; c.still = 0; } else if (gas || back) c.still += DT;
    if (c.x > c.best + 1) { c.best = c.x; c.idle = 0; } else if (gas || back) c.idle += DT;
    c.jam = !c.over && (c.still > 2.5 || c.idle > 12);
    c.slip += ((slip ? 1 : 0) - c.slip) * 0.03; c.strain += ((wants && !slip && !c.wet && Math.abs(c.vx) < 3 && c.t > 0.8 ? 1 : 0) - c.strain) * 0.02;
  }
  /* crates and gates stop the nose of the truck */
  function block(c, o, q) {
    const nose = c.x + c.reach, rear = c.x - c.tail, base = at(c.L.bare, o.x), low = c.y - 0.75 - base;
    if (o.t === "gate") {
      const was = q.up; q.up = press(o, c.t); const y = base + armAt(o, q); if (nose <= o.x || rear >= o.x + PRESS) return;
      const cab = c.y + c.tops[1][2] + 0.05; if (y < cab && nose - o.x < 0.3) return stop(c, nose - o.x, 0.15);
      if (y < cab && o.x + PRESS - rear < 0.3) { c.block = true; c.x += o.x + PRESS - rear; if (c.vx < 0) c.vx *= -0.15; return; }
      if (q.up > was) return; const cs = Math.cos(c.a), sn = Math.sin(c.a);
      for (const b of c.bal) if (!b.pop) { const X = c.x + b.x * cs - b.y * sn; if (X + 0.4 > o.x && X - 0.4 < o.x + PRESS && c.y + b.x * sn + b.y * cs + 0.4 > y) pop(c, b); }
      for (const [p, e, h] of c.tops) if (c.x + e > o.x && c.x + p < o.x + PRESS && c.y + Math.max(p * sn, e * sn) + h * cs - 0.1 > y) { c.over = "crush"; c.bang = [o.x, 1]; return; }
      return;
    }
    if (o.t === "scale") {
      const on = c.x > o.x - PLATE - 0.6 && c.x < o.x + 1; q.on = on; if (on && weight(c.s) >= o.need) q.up = Math.min(1, q.up + 3 * DT);
      q.no = on && !q.up; if (q.up < 0.6 && nose > o.x && nose - o.x < 0.4) stop(c, nose - o.x, 0.15); return;
    }
    if (o.t !== "crate" || q.gone) return;
    const into = nose - o.x; if (into <= 0 || rear > o.x + 1.2) return;
    if (low > WALL) return; // flew over it
    const p = c.s.m * Math.max(0, c.vx); if (into > 0.9) { q.gone = c.t || DT; return; } // came down on top of it
    if (c.vx > 1.2) { if (p >= q.hp) { q.gone = c.t || DT; c.vx *= Math.max(0.35, 1 - (0.5 * q.hp) / p); c.bang = [o.x, 1]; return; } q.hp -= p * 0.5; q.hit = c.t; c.bang = [o.x, p / o.need]; }
    stop(c, into, 0.3);
  }
  const pop = (c, q) => { q.pop = c.t || DT; c.s.lift -= c.s.lift / c.bal.length; c.bal = c.bal.filter((z) => !z.pop); (c.popped = c.popped || []).push(q.i); };
  const stop = (c, into, back) => { c.block = true; c.x -= Math.max(0, into - 0.01); if (c.vx > 0) c.vx = -back * c.vx; };
  /* ==== the physics ====
     The frame and every wheel are bodies of their own, with weight and inertia. Nothing here knows about jumps, flips or landings:
     gravity pulls, springs push, tyres grip what they stand on, and the engine turns the wheels and twists the frame the other way by exactly as much, on the ground and in the air alike. */
  const SUB = 2, h = DT / SUB, TURNS = 12; // small steps; how often each step is solved
  const LAW = { low: 0, mid: -0.75, bite: 1, settle: 0.6, dig: 1, churn: 4, bumper: 0.25, heft: 1.8, skid: 0, spin: 0.15, power: 3.6, top: 1.5, rim: 7, hub: 0.9, brake: 2, stop: 0.8, roll: 0.02, air: 0.03, firm: 1.2, soft: 0.9, damp: 0.35, rocket: 0.5, crate: 0.55, scrub: 12, share: 0.8 };
  function bodies(c) { // the frame without its wheels: weight, middle, inertia
    const { s, b } = c; let m = s.m, x = s.m * s.x, y = s.m * s.y;
    for (const w of c.ws) { w.m = PARTS[w.k].m + (b.wheels[w.i].s ? 0.15 : 0); m -= w.m; x -= w.m * slotX(w.i); y -= w.m * -0.4; }
    x /= m; y /= m; let I = 2 * (1.4 + x * x + (y + 0.2) ** 2);
    b.deck.forEach((k, i) => { if (k) { const dx = slotX(i % 5) - x, dy = 0.35 + ROW * Math.floor(i / 5) - y; I += PARTS[k].m * (dx * dx + dy * dy + 0.09); } });
    y -= LAW.low; x *= 1 - LAW.mid; // where the parts stand counts for more than on a real truck (mid below 0): the heavy end is clearly the heavy end
    c.ox = x - s.x; c.oy = y - s.y; // from the point the page draws around to the frame's own middle
    I *= LAW.heft; const F = (c.F = { m, im: 1 / m, I, iI: 1 / I, x: 0, y: 0, vx: 0, vy: 0, w: 0, a: 0 });
    for (const w of c.ws) { const f = b.wheels[w.i].s ? LAW.soft : LAW.firm, o = 2 * Math.PI * f, mm = m / c.ws.length; w.ax = w.lx - c.ox; w.ay = w.ly - c.oy; w.ks = mm * o * o; w.ds = 2 * LAW.damp * mm * o; w.im = 1 / w.m; w.I = LAW.hub + LAW.rim * w.m * w.r * w.r; w.iI = 1 / w.I; w.w = 0; w.jl = w.js = 0; w.con = []; }
    const end = 2 + LAW.bumper; for (const p of c.pts) if (Math.abs(Math.abs(p[0] + s.x) - 2) < 0.01) p[0] = Math.sign(p[0] + s.x) * end - s.x; c.tops[0][0] = -end - s.x; c.tops[2][1] = end - s.x; // as long as it is drawn
    c.out = outline(b); c.pts = c.out.pts.map((p) => [p[0] - s.x, p[1] - s.y]);
    place(c);
  }
  /* puts the bodies where the page's point says the truck is */
  function place(c) { const F = c.F, cs = Math.cos(c.a), sn = Math.sin(c.a); F.a = c.a; F.x = c.x + c.ox * cs - c.oy * sn; F.y = c.y + c.ox * sn + c.oy * cs; for (const w of c.ws) { w.x = F.x + w.ax * cs - w.ay * sn + sn * w.len; w.y = F.y + w.ax * sn + w.ay * cs - cs * w.len; w.vx = c.vx; w.vy = c.vy; } F.vx = c.vx; F.vy = c.vy; F.w = c.w; c.px = c.x; c.py = c.y; }
  /* where a circle touches the ground: the nearest point, and a second one if it leans against something else as well */
  function touch(L, x, y, r, sink, out) {
    const i0 = Math.max(0, Math.floor((x - r - 0.05) / STEP) + LOW), i1 = Math.min(N - 2, Math.ceil((x + r + 0.05) / STEP) + LOW), H = floorOf(L), top = at(H, x) - sink; out.length = 0;
    if (y <= top) { const g = Math.max(-2, Math.min(2, grade(L.lid, x))), q = 1 / Math.hypot(1, g); if (top - y > 1.2) return wallOut(L, x, y, r, out); out.push({ nx: -g * q, ny: q, d: (y - top) * q - r, px: x, py: top, v: null }); return; }
    let a = null, b = null;
    for (let pass = 0; pass < 2; pass++) for (let i = i0; i <= i1; i++) {
      const X = (i - LOW) * STEP, ya = H[i] - sink, ey = H[i + 1] - H[i], t = Math.max(0, Math.min(1, ((x - X) * STEP + (y - ya) * ey) / (STEP * STEP + ey * ey))), px = X + t * STEP, py = ya + t * ey, D = Math.hypot(x - px, y - py) || 1e-6, nx = (x - px) / D, ny = (y - py) / D;
      if (D > r + 0.02) continue; const q = { nx, ny, d: D - r, px, py, v: null };
      if (!pass) { if (!a || q.d < a.d) a = q; } else if (a && nx * a.nx + ny * a.ny < 0.85 && (!b || q.d < b.d)) b = q;
    }
    if (a) out.push(a); if (b) out.push(b);
  }
  function wallOut(L, x, y, r, out) { // beside the bank of a gap, below its edge: the bank is a wall
    for (const [a, b] of [...(L.thin || []), ...(L.pit || [])]) { if (x <= a && x > a - 1.5) return void out.push({ nx: 1, ny: 0, d: x - a - r, px: a, py: y, v: null }); if (x >= b && x < b + 1.5) return void out.push({ nx: -1, ny: 0, d: b - x - r, px: b, py: y, v: null }); }
    const top = at(floorOf(L), x); out.push({ nx: 0, ny: 1, d: y - top - r, px: x, py: top, v: null });
  }
  /* a box that stands in the way: [left, right, bottom, top] */
  /* ---- the outline of the truck as it is drawn: bumper to bumper, bonnet, cab and roof, and what stands on it. Counted from the middle of the truck, y from its floor ---- */
  const SHAPE = { body: [[-2.28, -0.2], [2.28, -0.2], [2.34, 0.3], [2.2, 0.48], [-2.24, 0.48]], nose: [[0.68, 0.3], [2.3, 0.3], [2.16, 0.56], [1.7, 0.67], [0.66, 0.67]], cab: [[-0.66, 0.3], [0.76, 0.3], [0.5, 1.18], [0.3, 1.28], [-0.46, 1.28], [-0.62, 1.16]] };
  function outline(b) {
    const P = [SHAPE.body, SHAPE.nose, SHAPE.cab], up = (x0, x1, y0, y1) => P.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    for (const i of [0, 3]) { const k = b.deck[i], x = slotX(i); if (k === "rocket") i ? up(x - 0.4, x + 0.46, 0.2, 0.66) : up(x - 0.42, x + 0.48, 0.4, 0.94); if (k === "ballast") up(x - 0.34, x + 0.34, 0.4, (i ? 0.6 : 0.49) + 0.84); }
    const polys = P.map((p) => p.map((q, i) => { const e = p[(i + 1) % p.length], l = Math.hypot(e[0] - q[0], e[1] - q[1]); return { x: q[0], y: q[1], ex: (e[0] - q[0]) / l, ey: (e[1] - q[1]) / l, l }; }));
    const deep = (p, x, y) => Math.min(...p.map((e) => e.ex * (y - e.y) - e.ey * (x - e.x))); // how far inside a piece, below 0 = outside
    for (const p of polys) for (const e of p) { const X = e.x + (e.ex * e.l) / 2 + e.ey * 0.03, Y = e.y + (e.ey * e.l) / 2 - e.ex * 0.03; e.open = !polys.some((q) => q !== p && deep(q, X, Y) > 0); }
    const pts = []; for (const p of polys) for (const e of p) { const n = Math.ceil(e.l / 0.36); for (let i = 0; i < n; i++) { const x = e.x + (e.ex * e.l * i) / n, y = e.y + (e.ey * e.l * i) / n; if (y < -0.19 && Math.abs(x) < 2.2) continue; if (!polys.some((q) => q !== p && deep(q, x, y) > 0.01)) pts.push([x, y]); } }
    return { polys, deep, pts };
  }
  /* something sharp that pokes into the truck: where it is, and which way out is shortest */
  function poke(c, x, y) { const u = x + c.s.x, v = y + c.s.y; if (Math.abs(u) > 2.4 || v < -0.2 || v > 1.6) return null; for (const p of c.out.polys) if (c.out.deep(p, u, v) > 0) { let m = null; for (const e of p) { const d = e.ex * (v - e.y) - e.ey * (u - e.x); if (e.open && (!m || d < m.d)) m = { d, nx: e.ey, ny: -e.ex }; } return m; } return null; }
  function box(x, y, r, B, tag, out) {
    const px = Math.max(B[0], Math.min(B[1], x)), py = Math.max(B[2], Math.min(B[3], y)); let dx = x - px, dy = y - py, D = Math.hypot(dx, dy);
    if (D > r + 0.02) return; if (D > 1e-6) { out.push({ nx: dx / D, ny: dy / D, d: D - r, px, py, v: null, tag }); return; }
    const l = x - B[0], e = B[1] - x, t = B[3] - y, u = y - B[2], m = Math.min(l, e, t, u); out.push(m === u ? { nx: 0, ny: -1, d: -u - r, px: x, py: B[2], v: null, tag } : m === t ? { nx: 0, ny: 1, d: -t - r, px: x, py: B[3], v: null, tag } : m === l ? { nx: -1, ny: 0, d: -l - r, px: B[0], py: y, v: null, tag } : { nx: 1, ny: 0, d: -e - r, px: B[1], py: y, v: null, tag });
  }
  function board(x, y, r, o, q, L, out) { // the plank of a seesaw: it turns, so it gives way and carries weight
    const cx = o.x, cy = at(L.bare, o.x) + o.h, k = 1 / Math.hypot(1, q.t), ux = k, uy = q.t * k, s = (x - cx) * ux + (y - cy) * uy, half = (o.len / 2) / k; if (Math.abs(s) > half + r) return;
    const t = Math.max(-half, Math.min(half, s)), px = cx + ux * t, py = cy + uy * t, side = (y - cy) * ux - (x - cx) * uy; if (side < -0.35) return;
    const D = Math.hypot(x - px, y - py); if (side > 0 && D > r + 0.02) return; out.push(side > 0 && D > 1e-6 && Math.abs(s) > half ? { nx: (x - px) / D, ny: (y - py) / D, d: D - r, px, py, v: q, arm: px - cx } : { nx: -uy, ny: ux, d: side - r, px, py, v: q, arm: px - cx });
  }
  /* the rock above a tunnel: an underside, and a face at either mouth */
  function rock(L, X, Y, r, con) { const f = roofAt(L, X); if (Y + r < f - 0.02) return; if (f > 1e8) return; for (const [a, b] of L.roof) if (X > a && X < b) { const up = Y + r - f, l = X - a, e = b - X, m = Math.min(up, l, e); if (up > 6) return; con.push(m === up ? { nx: 0, ny: -1, d: -up, px: X, py: f, v: null, rock: 1 } : m === l ? { nx: -1, ny: 0, d: -l, px: a, py: Y, v: null, rock: 1 } : { nx: 1, ny: 0, d: -e, px: b, py: Y, v: null, rock: 1 }); return; } }
  const BOARD = 1 / 14; // one over the plank's inertia
  function boxes(c) { // what stands in the way right now
    const out = [[[-40, START - 2.6 - Math.max(2, c.tail), -50, 50], null]];
    (c.L.ob || []).forEach((o, i) => { const q = c.ob[i], base = at(c.L.bare, o.x); if (Math.abs(o.x - c.x) > 8) return;
      if (o.t === "crate" && !q.gone) out.push([[o.x, o.x + 1.2, base - 1, base + WALL], [o, q]]);
      else if (o.t === "gate" && q.up < 1) out.push([[o.x, o.x + PRESS, base + armAt(o, q), base + armAt(o, q) + 1.4], [o, q]]);
      else if (o.t === "gate") out.push([[o.x, o.x + PRESS, base + armAt(o, q), base + armAt(o, q) + 1.4], [o, q]]);
      else if (o.t === "scale" && q.up < 0.6) out.push([[o.x, o.x + 0.3, base - 1, base + 3], [o, q]]); });
    return out;
  }
  function solve(c, gas, back, blast) {
    const { F, L, s, ws } = c, n = ws.length, cs = Math.cos(F.a), sn = Math.sin(F.a), M = s.m, tx = cs, ty = sn, dx = sn, dy = -cs;
    /* -- forces from outside -- */
    let fx = 0, fy = -F.m * G, tq = 0; const live = c.bal.filter((q) => !q.pop);
    const force = (X, Y, ax, ay) => { fx += ax; fy += ay; tq += (X - F.x) * ay - (Y - F.y) * ax; };
    for (const q of live) { const X = c.x + q.x * cs - q.y * sn, Y = c.y + q.x * sn + q.y * cs; force(X, Y, 0, s.lift / c.bal.length); }
    for (const w of ws) { w.fx = 0; w.fy = -w.m * G; }
    fx -= LAW.air * F.vx * Math.abs(F.vx); tq -= LAW.spin * F.I * F.w; c.gust = windAt(L, c.x, c.t); fx -= c.gust * (1 + 0.4 * live.length);
    if (blast) { const P = PARTS.rocket.push * s.rockets * LAW.rocket; fx += P * cs; fy += P * sn; }
    c.wet = 0;
    if (L.water) { // whatever is under water is pushed up by the water it takes the place of, and slowed by it
      const push = (X, Y, vol, hh) => { const k = Math.max(0, Math.min(1, (waterAt(L, X) - Y) / hh + 0.5)); if (k) force(X, Y, 0, vol * G * k); return k; }, W = (qx, qy) => [c.x + qx * cs - qy * sn, c.y + qx * sn + qy * cs];
      let k = 0; for (const u of [-1.4, 0, 1.4]) k += push(...W(u - s.x, -0.05 - s.y), 0.5, 0.5) / 3; for (const [u, v] of c.fl) push(...W(u, v), PARTS.float.float, 0.7);
      let go = 0; for (const w of ws) { const q = Math.max(0, Math.min(1, (waterAt(L, w.x) - w.y) / (w.r * 2) + 0.5)); if (!q) continue; w.fy += w.r * w.r * 3.4 * G * q; { const v = w.w * w.r + w.vx, e = LAW.churn * q * Math.abs(v) * w.r * w.r * w.iI * h; w.w -= (v / w.r) * Math.min(0.5, e); } /* and the water holds back a wheel that spins faster than it rolls */ k = Math.max(k, q * 0.7); if ((gas || back) && !w.hit) go += (q * w.swim * s.pull * (gas ? 1.5 : -0.9)) / n; }
      if (k > 0) { c.wet = k; const v = Math.max(0, 1 - Math.abs(F.vx) / 8); fx += go * v * cs - k * M * F.vx * (0.25 + 0.1 * Math.abs(F.vx)); fy += go * v * sn - k * M * F.vy * 2.2; tq -= k * F.I * F.w * 3; }
    }
    F.vx += fx * F.im * h; F.vy += fy * F.im * h; F.w += tq * F.iI * h;
    const walls = boxes(c), saws = []; (L.ob || []).forEach((o, i) => { if (o.t === "seesaw" && Math.abs(o.x - c.x) < 9) saws.push([o, c.ob[i]]); }); const decks = (c.deck || []).filter((D) => c.x > D.a - 6 && c.x < D.b + 6); for (const D of decks) carry(D);
    /* -- the wheels: what they touch, and what the engine and the brakes do to them -- */
    let slip = false; const down = ws.some((w) => w.hit); // on the ground every brake pulls by the weight on its wheel, so they don't lock
    const held = down ? ws.reduce((t, w) => t + (w.set || 0), 0) : 0; // the axles are locked together: the engine's pull goes where the weight is, so a wheel in the air doesn't waste it
    for (const w of ws) {
      const on = w.y - w.r < at(L.bare, w.x) + 0.15, mud = on ? muddy(L, w.x) : 0, ice = on ? icy(L, w.x) : 0, load = w.n; w.vx += w.fx * w.im * h; w.vy += w.fy * w.im * h; w.mud = mud;
      if (on && L.rocks) { const v = w.w * w.r + F.vx, over = Math.abs(v) - 2; if (over > 0 && L.rocks.some(([p, q]) => w.x > p - 1 && w.x < q + 1)) w.w -= ((Math.sign(v) * over) / w.r) * Math.min(0.5, LAW.scrub * h); } // stones hold back a wheel that spins on them, so it has no spin left over to throw the truck forward where the smooth ground begins
      w.grip = w.mu * (1 - 0.35 * mud) * (1 - ice * (1 - w.ice));
      const top = (w.top * LAW.top) / w.r, sv = -w.w, big = (s.pull * (0.42 / w.r + 0.25) * 1.75 * w.r * LAW.power) * ((1 - LAW.share) / n + LAW.share * (held > 1 ? (w.set || 0) / held : 1 / n)); let T = 0;
      if (gas) T = big * Math.max(0, 1 - sv / top); else if (back && sv * w.r < 0.6 && (F.vx < 1 || !down)) T = -0.35 * big * Math.max(0, 1 + sv / (top * 0.45));
      if (T) { w.w -= T * w.iI * h; F.w += T * F.iI * h; } // as much one way as the other
      else { const most = (back ? (down ? LAW.stop * load : LAW.brake * M * G / n) * w.r : 0) + LAW.roll * (w.hit ? load : 0.5) * w.r, e = 1 / (w.iI + F.iI), j = Math.max(-most * h, Math.min(most * h, -(w.w - F.w) * e)); w.w += j * w.iI; F.w -= j * F.iI; }
      if (mud && w.hit) { const hold = mud * w.bog * (w.k === "paddle" ? 0.55 : 1) * load * (1 + 0.02 * Math.abs(w.vx)) * h * w.im, e = M * w.im; w.vx -= Math.max(-hold, Math.min(hold, w.vx * e * 0.5)); }
      const old = w.con, con = []; touch(L, w.x, w.y, w.r, mud * Math.min(0.55, 0.4 * w.bog) * w.r, con); for (const D of decks) deckTouch(D, w.x, w.y, w.r, con);
      for (const [o, q] of saws) board(w.x, w.y, w.r, o, q, L, con); for (const [B, tag] of walls) box(w.x, w.y, w.r, B, tag, con); if (L.roof) rock(L, w.x, w.y, w.r, con);
      for (const k of con) { const o = old.find((z) => z.nx * k.nx + z.ny * k.ny > 0.9); k.jn = o ? o.jn : 0; k.jt = o ? o.jt : 0; k.b = k.b ?? (k.v ? BOARD : 0); const skid = Math.abs(w.vx * k.ny - w.vy * k.nx + w.w * w.r); k.mu = w.grip * (1 - LAW.skid * (1 - mud) * Math.max(0, Math.min(1, (skid - 2) / 6))); } // a tyre that slides grips less than one that rolls
      w.con = con;
    }
    /* -- the frame itself can scrape the ground, a wall or the roof -- */
    const hull = []; let scrape = false;
    { // the belly is a flat face: an edge in the ground slides along it
      let best = null; for (let i = Math.floor((F.x - 2) / STEP) + LOW; i <= Math.ceil((F.x + 2) / STEP) + LOW; i++) { const X = (i - LOW) * STEP - F.x, Y = floorOf(L)[i] - F.y, lx = X * cs + Y * sn + c.ox + s.x, ly = -X * sn + Y * cs + c.oy + s.y; if (Math.abs(lx) < 1.95 && ly > -0.22 && ly < 0.35 && (!best || ly > best.ly)) best = { ly, X, Y }; }
      for (const D of decks) for (const { l } of D.planks) { const X = l.x - F.x, Y = l.y - F.y, lx = X * cs + Y * sn + c.ox + s.x, ly = -X * sn + Y * cs + c.oy + s.y; if (l.im && Math.abs(lx) < 1.95 && ly > -0.22 && ly < 0.35 && (!best || ly > best.ly)) best = { ly, X, Y, l }; }
      if (best) hull.push({ nx: -sn, ny: cs, d: -0.2 - best.ly, rx: best.X, ry: best.Y, v: best.l || null, arm: 1, jn: 0, jt: 0, b: best.l ? best.l.im : 0, node: best.l }), (scrape = true);
    }
    for (const p of c.pts) {
      if (Math.abs(p[0] + s.x) < 0.01 && p[1] + s.y < 0) continue; // the middle of the belly is done above
      const rx = (p[0] - c.ox) * cs - (p[1] - c.oy) * sn, ry = (p[0] - c.ox) * sn + (p[1] - c.oy) * cs, X = F.x + rx, Y = F.y + ry, con = [];
      const g = at(floorOf(L), X); for (const D of decks) deckTouch(D, X, Y, 0.02, con); if (g - Y > 1.2) wallOut(L, X, Y, 0, con); else if (Y < g + 0.02) { const e = Math.max(-3, Math.min(3, grade(floorOf(L), X))), q = 1 / Math.hypot(1, e); con.push({ nx: -e * q, ny: q, d: (Y - g) * q, v: null }); }
      rock(L, X, Y, 0, con);
      for (const [o, q] of saws) board(X, Y, 0, o, q, L, con); for (const [B, tag] of walls) box(X, Y, 0, B, tag, con);
      for (const k of con) { if (!k.tag) scrape = true; k.rx = rx; k.ry = ry; k.jn = k.jt = 0; k.b = k.b ?? (k.v ? BOARD : 0); hull.push(k); }
    }
    /* -- and the other way round: the corners of what stands in the way, against the truck -- */
    const sharp = (X, Y, more) => { const dx = X - c.x, dy = Y - c.y, m = Math.abs(dx) < 3.2 && Math.abs(dy) < 3.2 && poke(c, dx * cs + dy * sn, -dx * sn + dy * cs); if (!m) return; const nx = -(m.nx * cs - m.ny * sn), ny = -(m.nx * sn + m.ny * cs), k = { nx, ny, d: -m.d, v: null, b: 0, ...more, rx: X - F.x, ry: Y - F.y, jn: 0, jt: 0 }; if (k.v) k.b = BOARD; else if (!k.tag) scrape = true; hull.push(k); };
    for (const [B, tag] of walls) if (tag) for (const X of [B[0], B[1]]) for (const Y of [B[2], B[3]]) sharp(X, Y, { tag });
    for (const [a, b] of L.roof || []) { sharp(a, roofAt(L, a + 0.01), { rock: 1 }); sharp(b, roofAt(L, b - 0.01), { rock: 1 }); }
    for (const [o, q] of saws) { const k = 1 / Math.hypot(1, q.t), cy = at(L.bare, o.x) + o.h; for (const e of [-o.len / 2, o.len / 2]) sharp(o.x + e, cy + q.t * e, { v: q, arm: e }); }
    for (const k of hull) if (k.rock) { const v = (F.vx - F.w * k.ry) * k.nx + (F.vy + F.w * k.rx) * k.ny; if (v < -(Math.abs(k.nx) > 0.7 ? 5 : 8)) { c.over = "roof"; c.knock = -v; } else if (v < -1) c.scratch = [F.x + k.rx, F.y + k.ry, c.t]; } // into the rock at speed: the end of the run. Slowly it only won't fit
    /* -- everything at once: springs, struts and contacts, solved together so that nothing is pushed without pushing back -- */
    const kick = (w, j, ux, uy) => { w.vx += j * ux * w.im; w.vy += j * uy * w.im; F.vx -= j * ux * F.im; F.vy -= j * uy * F.im; F.w -= j * (w.rx * uy - w.ry * ux) * F.iI; };
    const roll = (w, k, jn, jt) => { const ux = k.ny, uy = -k.nx; w.vx += (jn * k.nx + jt * ux) * w.im; w.vy += (jn * k.ny + jt * uy) * w.im; w.w += jt * w.r * w.iI; if (k.v) k.v.v -= (jn * k.ny + jt * uy) * k.arm * k.b; };
    const rub = (k, jn, jt) => { const X = jn * k.nx + jt * k.ny, Y = jn * k.ny - jt * k.nx; F.vx += X * F.im; F.vy += Y * F.im; F.w += (k.rx * Y - k.ry * X) * F.iI; if (k.v) k.v.v -= Y * k.arm * k.b; };
    for (const w of ws) {
      w.rx = w.x - F.x; w.ry = w.y - F.y; const qx = F.x + w.ax * cs - w.ay * sn, qy = F.y + w.ax * sn + w.ay * cs; w.side = (w.x - qx) * tx + (w.y - qy) * ty; w.len = (w.x - qx) * dx + (w.y - qy) * dy;
      const a = w.rx * ty - w.ry * tx, b = w.rx * dy - w.ry * dx, e = w.im + F.im; w.ml = 1 / (e + F.iI * a * a); const kk = e + F.iI * b * b, g = 1 / (h * (w.ds + h * w.ks)); w.g = g; w.ms = 1 / (kk + g); w.md = 1 / kk; w.bias = (w.len - w.L) * h * w.ks * g; w.jm = 0;
      kick(w, w.jl, tx, ty); kick(w, w.js, dx, dy); for (const k of w.con) roll(w, k, k.jn, k.jt);
    }
    for (const w of ws) { w.set = (w.set || 0) + ((w.n || 0) - (w.set || 0)) * Math.min(1, h / LAW.settle); w.most = Math.max((LAW.bite * M * G) / n, w.set * LAW.dig) * h; } // a tyre takes a moment to dig in: steady weight grips in full, a sudden knock can't turn all of a wheel's spin into speed at once
    const pace = (w, ux, uy) => (w.vx - F.vx + F.w * w.ry) * ux + (w.vy - F.vy - F.w * w.rx) * uy, lean = 0.15 / h;
    const turn = (on) => {
      for (const w of ws) {
        let j = -w.ms * (pace(w, dx, dy) + w.bias + w.g * w.js); w.js += j; kick(w, j, dx, dy);
        const v = pace(w, dx, dy); // the ends of the strut
        if (w.len > w.L - 0.03) { const was = w.jm; w.jm = Math.min(0, was - w.md * (v + (w.len - w.L) * (w.len > w.L ? lean * on : 1 / h))); kick(w, w.jm - was, dx, dy); }
        else if (w.len < 0.03) { const was = w.jm; w.jm = Math.max(0, was - w.md * (v + w.len * (w.len < 0 ? lean * on : 1 / h))); kick(w, w.jm - was, dx, dy); }
        j = -w.ml * (pace(w, tx, ty) + lean * on * w.side); w.jl += j; kick(w, j, tx, ty);
        for (const k of w.con) {
          const ux = k.ny, uy = -k.nx, pv = k.v ? k.v.v * k.arm : 0, arm = k.v ? k.arm * k.arm * k.b : 0;
          const vt = w.vx * ux + (w.vy - pv) * uy + w.w * w.r, lim = k.mu * Math.min(k.jn, w.most), t0 = k.jt; k.jt = Math.max(-lim, Math.min(lim, t0 - vt / (w.im + w.r * w.r * w.iI + arm * uy * uy))); roll(w, k, 0, k.jt - t0); k.vt = vt;
          const vn = w.vx * k.nx + (w.vy - pv) * k.ny, n0 = k.jn; k.jn = Math.max(0, n0 - (vn + (k.d > 0 ? k.d / h : on * Math.max(-3, lean * 0.5 * Math.min(0, k.d + 0.005)))) / (w.im + arm * k.ny * k.ny)); roll(w, k, k.jn - n0, 0);
        }
      }
      for (const k of hull) {
        const pv = k.v ? k.v.v * k.arm : 0, VX = F.vx - F.w * k.ry, VY = F.vy + F.w * k.rx - pv, arm = k.v ? k.arm * k.arm * k.b : 0, a = k.rx * k.ny - k.ry * k.nx, b = -k.rx * k.nx - k.ry * k.ny;
        const t0 = k.jt, lim = 0.15 * k.jn; k.jt = Math.max(-lim, Math.min(lim, t0 - (VX * k.ny - VY * k.nx) / (F.im + b * b * F.iI + arm * k.nx * k.nx))); rub(k, 0, k.jt - t0);
        const vn = (F.vx - F.w * k.ry) * k.nx + (F.vy + F.w * k.rx - (k.v ? k.v.v * k.arm : 0)) * k.ny, n0 = k.jn; k.jn = Math.max(0, n0 - (vn + (k.d > 0 ? k.d / h : on * Math.max(-3, lean * 0.5 * Math.min(0, k.d + 0.005)))) / (F.im + a * a * F.iI + arm * k.ny * k.ny)); rub(k, k.jn - n0, 0);
      }
    };
    for (let t = 0; t < TURNS; t++) turn(1);
    F.x += F.vx * h; F.y += F.vy * h; F.a += F.w * h; for (const w of ws) { w.x += w.vx * h; w.y += w.vy * h; }
    for (let t = 0; t < 5; t++) turn(0); // once more without the nudge that undoes overlap: what touches may not gain speed from it
    /* -- crates give way once they have taken enough of a knock; the truck loses exactly that much -- */
    c.block = false; const knock = (k) => { if (!k.tag || !k.jn) return; if (Math.abs(k.nx) > 0.7) c.block = true; const [o, q] = k.tag; if (o.t !== "crate" || q.gone) return; const hard = k.jn - 150 * h; if (hard <= 0) return; q.hp -= hard / LAW.crate; q.hit = c.t; c.bang = [o.x, Math.min(1, hard / o.need + 0.3)]; if (q.hp <= 0) { q.gone = c.t || DT; c.bang = [o.x, 1]; } };
    for (const k of hull) knock(k);
    { let jam = 0; for (const k of [...hull, ...ws.flatMap((w) => w.con)]) if (k.tag && k.tag[0].t === "gate") jam = Math.max(jam, k.jn / h); c.wedge = jam > 100 * M ? (c.wedge || 0) + 1 : 0; if (c.wedge > 7) { c.over = "crush"; c.bang = [c.x, 1]; F.vx = F.vy = F.w = 0; for (const w of ws) w.vx = w.vy = w.w = 0; } } // stuck fast in the press: a knock is over at once, this lasts. It breaks the truck instead of throwing it
    for (const w of ws) { w.hit = false; w.n = 0; w.slip = false; for (const k of w.con) { knock(k); if (k.jn > 0) { w.hit = true; w.n += k.jn / h; if (gas && Math.abs(k.vt) > 1.5) w.slip = slip = true; } } }
    for (const w of ws) for (const k of w.con) if (k.on) press1(k, k.jn * k.ny - k.jt * k.nx); for (const k of hull) if (k.on) press1(k, k.jn * k.ny - k.jt * k.nx); else if (k.node) k.node.p += (k.jn * k.ny - k.jt * k.nx) / h;
    for (const D of decks) give(D);
    /* -- and everything moves on -- */
    for (const w of ws) { w.spin -= w.w * h; w.sv = -w.w; }
    for (const [o, q] of saws) { const T = (2 * o.h) / o.len; q.v *= 1 - 1.2 * h; q.t += q.v * h; if (Math.abs(q.t) > T) { q.t = Math.sign(q.t) * T; q.v = 0; } }
    if (F.a > Math.PI) F.a -= 2 * Math.PI; else if (F.a < -Math.PI) F.a += 2 * Math.PI;
    const C = Math.cos(F.a), S = Math.sin(F.a), ax = c.ox * C - c.oy * S, ay = c.ox * S + c.oy * C; c.a = F.a; c.w = F.w; c.x = c.px = F.x - ax; c.y = c.py = F.y - ay; c.vx = F.vx + F.w * ay; c.vy = F.vy - F.w * ax;
    for (const w of ws) { const qx = F.x + w.ax * C - w.ay * S, qy = F.y + w.ax * S + w.ay * C; w.len = Math.max(0, (w.x - qx) * S - (w.y - qy) * C); }
    return { slip, scrape };
  }
  /* ==== bridges ====
     A row of planks between two banks. Each joint has weight, hangs on its neighbours and is pushed down by exactly what stands on it.
     What the wheels really press counts, not what the truck weighs: a hard landing is more, a balloon or a wheel in the air is less.
     More than the sign says makes cracks grow where the planks bend most. A joint that is cracked through lets go, and gravity does the rest. */
  const SPAN = { joint: 0.5, deep: 10, feel: 0.08, from: 1.08, grow: 80, most: 14, rot: 3, weak: 0.6, calm: 12, wide: 0.9, reach: 2.5, wood: { m: 0.1, sag: 0.06 }, hard: { m: 0.22, sag: 0.04 } };
  const floorOf = (L) => { if (L.floor && L.floorOf === L.H) return L.floor; L.floorOf = L.H; const F = (L.floor = L.H.slice()); for (const [a, b] of L.thin || []) for (let i = 0; i < N; i++) { const x = (i - LOW) * STEP; if (x > a + 0.001 && x < b - 0.001) F[i] = at(L.lid, a) - SPAN.deep; } for (const [a, b] of L.pit || []) for (let i = 0; i < N; i++) { const x = (i - LOW) * STEP; if (x > a && x < b) F[i] = at(L.lid, b + 0.5) - SPAN.deep; } return F; };
  function span(L, [a, b, most]) {
    const hard = L.world === "ice" || L.world === "volcano", q = hard ? SPAN.hard : SPAN.wood, n = Math.round((b - a) / SPAN.joint), dx = (b - a) / n, y0 = at(L.lid, a), y1 = at(L.lid, b), nodes = [];
    for (let i = 0; i <= n; i++) nodes.push({ x: a + dx * i, y: y0 + ((y1 - y0) * i) / n, v: 0, im: i && i < n ? 1 / (q.m * (dx / 0.5)) : 0, p: 0, d: 0, i }); // an end that is fixed can't be moved
    return { a, b, y: y0, dx, most: most * G, pull: (most * G * (b - a)) / (4 * q.sag), m: q.m, hard, r: 0, worst: 0, off: false, news: [], ends: [nodes[0], nodes[n]], planks: nodes.slice(1).map((e, i) => ({ l: nodes[i], r: e, i })) };
  }
  const pieces = (D) => { const out = []; for (const p of D.planks) { const q = out[out.length - 1]; if (q && q[q.length - 1].r === p.l) q.push(p); else out.push([p]); } return out; };
  function carry(D) { // what the planks do to each other in one small step
    for (const P of pieces(D)) {
      const held = (P[0].l.im ? 0 : 1) + (P[P.length - 1].r.im ? 0 : 1), nodes = [P[0].l, ...P.map((p) => p.r)];
      for (const q of nodes) if (q.im && held < 2) q.v -= G * h; // whole, a bridge carries itself
      if (held) for (const { l, r } of P) { const f = ((r.y - l.y) * D.pull + (r.v - l.v) * 2.5) / D.dx * h; l.v += f * l.im; r.v -= f * r.im; }
      else for (let i = 1; i < nodes.length - 1; i++) { const [l, q, r] = [nodes[i - 1], nodes[i], nodes[i + 1]], f = ((l.y + r.y - 2 * q.y) * 400 + (l.v + r.v - 2 * q.v) * 1.5) * h; q.v += f * q.im; l.v -= (f / 2) * l.im; r.v -= (f / 2) * r.im; }
      for (const q of nodes) if (q.im && held) q.v *= 1 - SPAN.calm * h;
    }
  }
  function deckTouch(D, x, y, r, out) { // the planks a round thing stands on
    if (x < D.a - r - 0.1 || x > D.b + r + 0.1) return; let a = null, b = null; const all = [];
    for (const p of D.planks) {
      const { l, r: e } = p; if (e.x < x - r - 0.05 || l.x > x + r + 0.05) continue; const ex = e.x - l.x, ey = e.y - l.y, len = Math.hypot(ex, ey), s = (x - l.x) * ex + (y - l.y) * ey, t = Math.max(0, Math.min(1, s / (len * len))), side = (ex * (y - l.y) - ey * (x - l.x)) / len;
      if (side < -0.12) continue; const X = l.x + ex * t, Y = l.y + ey * t, d = Math.hypot(x - X, y - Y); if (side > 0 && d > r + 0.02) continue; if (side <= 0 && (s < 0 || s > len * len)) continue;
      const k = (1 - t) * (1 - t) * l.im + t * t * e.im, flat = side <= 0 || d < 1e-6;
      const v = { get v() { return (1 - t) * l.v + t * e.v; }, set v(z) { if (!k) return; const J = (z - this.v) / k; l.v += J * (1 - t) * l.im; e.v += J * t * e.im; } };
      all.push({ nx: flat ? -ey / len : (x - X) / d, ny: flat ? ex / len : (y - Y) / d, d: (flat ? side : d) - r, px: X, py: Y, v, arm: 1, b: k, on: p, t });
    }
    for (const q of all) if (!a || q.d < a.d) a = q; if (!a) return; for (const q of all) if (q !== a && q.nx * a.nx + q.ny * a.ny < 0.85 && (!b || q.d < b.d)) b = q; out.push(a); if (b) out.push(b);
  }
  const press1 = (k, J) => { const { l, r } = k.on; l.p += (J * (1 - k.t)) / h; r.p += (J * k.t) / h; }; // remembers what stood where
  function give(D) { // cracks, and what comes of them
    const all = pieces(D);
    for (const P of all) {
      const nodes = [P[0].l, ...P.map((p) => p.r)], n = nodes.length, L0 = !nodes[0].im, R0 = !nodes[n - 1].im; let sum = 0; for (const q of nodes) sum += q.p; if (!L0 && !R0) continue;
      const bend = nodes.map((q, i) => { let m = 0; if (L0 && R0) { const A = q.x - D.a, B = D.b - q.x, len = D.b - D.a; for (const z of nodes) m += z.p * (z.x < q.x ? ((z.x - D.a) * B) / len : (A * (D.b - z.x)) / len); } else for (const z of nodes) if (L0 ? z.x > q.x : z.x < q.x) { const e = Math.abs(z.x - q.x); m += z.p * (Math.min(e, SPAN.reach) - 0.05 * Math.max(0, e - SPAN.reach)); } return m; }); // planks hand a load on to their neighbours over a few metres, not all the way to the bank
      const top = Math.max(...bend, 1e-6), one = !(L0 && R0); if (one) { D.half = (D.half || 0) + (sum / D.most - (D.half || 0)) * Math.min(1, h / SPAN.feel); } else D.r += (sum / D.most - D.r) * Math.min(1, h / SPAN.feel);
      const holds = SPAN.from * (1 - SPAN.weak * Math.min(1, Math.max(...nodes.map((q) => q.d)))), over = one ? (D.half || 0) * 2 - holds : D.r - holds; /* a cracked plank holds less */ if (over <= 0) continue; // half a bridge holds half as much
      const mid = nodes[bend.indexOf(Math.max(...bend))].x; nodes.forEach((q, i) => { const s = Math.exp(-(((q.x - mid) / SPAN.wide) ** 2)); if (s < 0.05) return; q.d += Math.min(SPAN.most, SPAN.grow * over) * s * (1 + SPAN.rot * Math.min(1, q.d)) * h; });
      let w = null; nodes.forEach((q, i) => { if (q.d >= 1 && (!w || bend[i] > bend[w])) w = i; }); if (w === null) continue;
      const q = nodes[w], p = P[w - 1], r = P[w]; D.off = true; D.news.push([q.x, q.y]); q.cut = true; const loose = (e) => ({ x: e.x, y: e.y, v: e.v, im: 2 / D.m, p: 0, d: 0, i: e.i, cut: true });
      if (q.im) { if (p && r) r.l = loose(q); q.im = 2 / D.m; q.d = 0; } else if (w === 0) r.l = loose(q); else p.r = loose(q);
    }
    for (const p of D.planks) for (const q of [p.l, p.r]) q.p = 0; for (const p of D.planks) for (const q of [p.l, p.r]) if (!q.im) continue; else if (!q.seen || q.seen !== D.n) { q.seen = D.n; q.y += q.v * h; if (q.y < D.y - SPAN.deep + 0.3) { q.y = D.y - SPAN.deep + 0.3; q.v *= -0.15; } } D.n = (D.n || 0) + 1;
    if (D.off) for (const P of all) if (P[0].l.im && P[P.length - 1].r.im) for (const { l, r } of P) { const e = r.y - l.y, most = D.dx * 0.9, o = Math.abs(e) - most; if (o > 0) { const k = (Math.sign(e) * o) / 2, v = (l.v + r.v) / 2; l.y += k; r.y -= k; l.v = r.v = v; } } // a piece that came off turns, it doesn't stretch
  }
  const footing = (c, X, Y) => { let y = at(floorOf(c.L), X); for (const D of c.deck || []) for (const { l, r } of D.planks) if (X >= l.x && X < r.x) { const e = l.y + ((r.y - l.y) * (X - l.x)) / (r.x - l.x); if (Y > e - 0.35 && e > y) y = e; } return y; }; // what is under a point
  function real(c, gasKey, fireKey, backKey) {
    if (c.over && c.over !== "ice" && c.over !== "pit") return; if (!c.F) bodies(c); if (c.x !== c.px || c.y !== c.py) place(c);
    if (gasKey || backKey || (fireKey && c.s.rockets)) c.moved = true;
    const { s, L } = c, back = !!backKey, gas = (gasKey || (fireKey && s.rockets > 0)) && !back;
    c.blast = !!fireKey && s.rockets > 0 && c.rocket > 0; if (c.blast) c.rocket -= DT; else if (c.rocket < BURN && !fireKey) c.rocket = Math.min(BURN, c.rocket + (BURN / REFILL) * Math.min(1, Math.abs(c.vx) / 4) * DT);
    let slip = false, scrape = false; for (let i = 0; i < SUB; i++) { const q = solve(c, gas, back, c.blast); slip = slip || q.slip; scrape = scrape || q.scrape; }
    if (c.over) return; // once it has gone through the bridge it only falls
    const cs = Math.cos(c.a), sn = Math.sin(c.a);
    for (const q of c.bal.filter((z) => !z.pop)) { const X = c.x + q.x * cs - q.y * sn, Y = c.y + q.x * sn + q.y * cs; if (Y + 0.45 > roofAt(L, X) || Y - 0.3 < footing(c, X, Y)) pop(c, q); }
    for (const D of c.deck || []) { c.crack = Math.max(0, ...D.planks.map((p) => p.l.d)); if (D.off && c.x > D.a - 1.5 && c.x < D.b + 1.5 && c.y < D.y - 1.7) c.over = "ice"; }
    /* flips are only counted here, never helped */
    const off = !c.ws.some((w) => w.hit) && !scrape && !c.wet; if (off) { c.up = (c.up || 0) + DT; c.down = 0; } else { c.up = 0; c.down = (c.down || 0) + DT; }
    if (off || c.spun) c.spun = (c.spun || 0) + c.w * DT; const done = c.down > 0.15 && cs > 0.75; if (c.spun && (done || (off && cs > 0.9) || c.x >= L.finish)) { // as soon as the truck is upright again in the air; on landing, or at the flag, one that is as good as round counts too
      const k = Math.floor((Math.abs(c.spun) + 1.6) / (2 * Math.PI)), had = c.turns || 0; if (k > had && (had || c.x > (c.flipAt ?? -99) + 4)) { c.turns = k; c.flips = (c.flips || 0) + k - had; c.flip = { n: k, more: k - had, back: c.spun > 0, at: c.t }; } if (c.turns) c.flipAt = c.x; if (done) c.spun = c.turns = 0;
    }
    if (c.moved) c.t += DT; (L.ob || []).forEach((o, i) => still(c, o, c.ob[i]));
    for (const [p, e, t] of c.tops) for (const u of [p, e]) { const X = c.x + u * cs - t * sn, Y = c.y + u * sn + t * cs; if (cs < 0.25 && Y < footing(c, X, Y) + 0.03) c.over = "head"; } // landing on the cab, the bonnet or the bed ends the run
    const hx = c.x + c.head[0] * cs - c.head[1] * sn, hy = c.y + c.head[0] * sn + c.head[1] * cs;
    if (hy + 0.1 > roofAt(L, hx)) c.over = "roof"; else if (hy - 0.2 < footing(c, hx, hy)) c.over = "head";
    const wl = waterAt(L, hx); if (hy - 0.2 < wl) c.low += DT; else c.low = 0; if (hy + 0.1 < wl || c.low > 0.5) c.over = "sunk";
    for (const [a, b] of L.pit || []) if (c.x > a - 1 && c.x < b + 1 && c.y < at(L.H, b + 0.5) - 1.6) c.over = "pit";
    if (!c.over && c.x >= L.finish) c.over = "win";
    if (Math.abs(c.x - c.mark) > 0.6) { c.mark = c.x; c.still = 0; } else if (gas || back) c.still += DT;
    if (c.x > c.best + 1) { c.best = c.x; c.idle = 0; } else if (gas || back) c.idle += DT;
    c.jam = !c.over && (c.still > 2.5 || c.idle > 12); c.slip += ((slip ? 1 : 0) - c.slip) * 0.03; c.strain += ((gas && !slip && !c.wet && Math.abs(c.vx) < 3 && c.t > 0.8 ? 1 : 0) - c.strain) * 0.02;
  }
  /* gates and plates: how they move, and what a press does to what stands under it */
  function still(c, o, q) {
    if (o.t === "scale") { const on = c.x > o.x - PLATE - 0.6 && c.x < o.x + 1; q.on = on; if (on && weight(c.s) >= o.need) q.up = Math.min(1, q.up + 3 * DT); q.no = on && !q.up; return; }
    if (o.t !== "gate") return; const was = q.up, y = at(c.L.bare, o.x) + armAt(o, (q.up = press(o, c.t), q)); if (q.up >= was) return;
    const cs = Math.cos(c.a), sn = Math.sin(c.a); for (const b of c.bal) if (!b.pop) { const X = c.x + b.x * cs - b.y * sn; if (X + 0.4 > o.x && X - 0.4 < o.x + PRESS && c.y + b.x * sn + b.y * cs + 0.4 > y) pop(c, b); }
    for (const w of c.ws) if (w.x + w.r * 0.6 > o.x && w.x - w.r * 0.6 < o.x + PRESS && w.y + w.r * 0.8 > y) { c.over = "crush"; c.bang = [o.x, 1]; return; } // a wheel caught under the press is the end as well: it can't be squeezed out at speed
    for (const [p, e, t] of c.tops) if (c.x + e > o.x + 0.1 && c.x + p < o.x + PRESS - 0.1 && c.y + Math.max(p * sn, e * sn) + t * cs - 0.1 > y) { c.over = "crush"; c.bang = [o.x, 1]; return; }
  }
  /* kickers: real curved ramps, [x, height, length]. Only with the new physics */
  const KICK = {"logroad":[20,1.8,5],"wind":[18,1.8,5],"ash":[22,4,6]}
, plain = {}; let now = "new";
  function kicks() { for (const L of LEVELS) { plain[L.id] = plain[L.id] || L.ob; const v = now === "new" && KICK[L.id]; const ob = v ? [...plain[L.id], { t: "ramp", x: v[0], h: v[1], n: 0, len: v[2], curve: true }].sort((p, q) => p.x - q.x) : plain[L.id]; if (ob !== L.ob) { L.ob = ob; prepare(L); } } }
  const setKick = (id, v) => { if (v) KICK[id] = v; else delete KICK[id]; kicks(); }; kicks();
  const feel = (k) => { if (k) { now = k; kicks(); } return now; }, step = (...a) => (now === "new" ? real(...a) : step0(...a)), makeCar = (b, L) => { const c = makeCar0(b, L); if (now === "new") { for (const w of c.ws) { w.L = b.wheels[w.i].s ? 0.62 : 0.34; w.len = w.L * 0.8; } let up = 0.3; for (const w of c.ws) up = Math.max(up, w.r + w.len - w.ly); c.y = ground(L, START) + up; c.deck = (L.thin || []).map((q) => span(L, q)); } return c; };
  root.Hill = { swoop, LAW, SPAN, footing, hammer: press, settle: (c) => { for (const D of c.deck || []) if (D.off) for (let i = 0; i < SUB; i++) { carry(D); give(D); } }, feel, KICK, setKick, WALL, PLATE, weight, PRESS, REFILL, shaky, TYRE, GIVE, armAt, plank, prepare, PARTS, JOBS, LEVELS, MODES, NEW, BURN, LIFT: 0.16, HZ, DT, CELL, ROW, START, slotX, ground, under, lid, muddy, icy, waterAt, windAt, roofAt, starter, bare: (L, x) => at(L.bare, x), cost, stats, problem, refuse, holds, strip, makeCar, step };
})(typeof window === "undefined" ? globalThis : window);
