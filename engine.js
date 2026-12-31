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
    light: { name: "Small engine", at: "deck", job: "Engine", m: 1, pull: 13.5, price: 20, tip: "Light, less pull" },
    heavy: { name: "Big engine", at: "deck", job: "Engine", m: 2.4, pull: 42, price: 45, tip: "Strong, heavy" },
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
    { id: "hills", world: "river", name: "Green hills", note: "a big engine and spiked wheels.", finish: 68, line: go([18, 0], [26, 3.4], [33, 0.6], [41, 4.6], [47, 2], [58, 14]), times: [15.5, 12.5] },
    { id: "meadow", world: "river", name: "Bumpy meadow", note: "a small engine, a rocket and small wheels.", finish: 76, line: go([20, 0], [54, 0], [64, 7]), waves: [[22, 52, 1, 2.9]], times: [23.5, 19] },
    { id: "ford", world: "river", name: "The ford", note: "a big engine and spiked wheels.", finish: 74, line: go([20, 0], [24, -1.5], [44, -1.5], [55, 9]), water: [[20, 48, -0.7]], times: [13, 11] },
    { id: "footbridge", world: "river", name: "The footbridge", note: "two small engines and small wheels.", finish: 78, line: go([20, 0], [46, 0], [59, 14]), thin: [[24, 42, 5.6]], times: [14, 11.5] },
    { id: "river", times: [20.5, 17], name: "The river", note: "a small engine, a float and paddle wheels.", finish: 92,
      line: [[-20, 6], [-6, 0], [22, 0], [31, -3.6], [48, -3.6], [58, 0.8], [140, 0.8]], water: [[22, 58, -0.7]] },
    // rocks
    { id: "pebbles", world: "rocks", name: "The pebble road", note: "a small engine, a rocket and small wheels.", finish: 76, line: go([20, 0], [70, 4.6]), rocks: [[24, 66, 0.56]], times: [36.5, 28.5] },
    { id: "rocks", times: [31.5, 26], name: "The rockfall", note: "a big engine, ballast and spiked wheels.", finish: 96,
      line: [[-20, 6], [-6, 0], [50, 0], [66, 5.2], [140, 5.2]], rocks: [[24, 42, 0.66], [70, 84, 0.74]] },
    { id: "rocktunnel", world: "rocks", name: "The rocky tunnel", note: "a small engine, a rocket and small wheels.", finish: 80, line: go([20, 0], [70, 3]), roof: [[26, 68, 3]], rocks: [[30, 62, 0.57]], times: [21, 17.5] },
    { id: "boulders", world: "rocks", name: "The boulder climb", note: "two small engines and springs on small wheels.", finish: 82, line: go([20, 0], [30, 0], [64, 21]), rocks: [[32, 64, 0.36]], times: [28.5, 23.5] },
    { id: "stairs", world: "rocks", name: "The giant stairs", note: "a big engine, ballast and small wheels.", finish: 76, line: go([20, 0], [57, 0], [65, 8]), steps: [[25, 0.8], [34, 0.8], [43, 0.8], [52, 0.8]], times: [23.5, 19.5] },
    // ice
    { id: "slope", world: "ice", name: "The slippery slope", note: "a small engine, a balloon and spiked wheels.", finish: 76, line: go([22, 0], [62, 14]), ice: [[24, 64]], times: [32, 25] },
    { id: "cave", world: "ice", name: "The ice cave", note: "a big engine and spiked wheels.", finish: 84, line: go([22, 0], [36, 0], [62, 12.4], [74, 12.4]), ice: [[24, 72]], roof: [[28, 72, 1.88]], times: [13, 11] },
    { id: "ice", times: [20.5, 15], name: "The ice bridge", note: "a small engine, a rocket and springs on small wheels.", finish: 96,
      line: [[-20, 6], [-6, 0], [48, 0], [74, 11.4], [79, 11.4], [89, 7], [140, 7]], ice: [[22, 90]], thin: [[28, 44, 5.7]] },
    { id: "storm", world: "ice", name: "The snowstorm", note: "a big engine, ballast and spiked wheels.", finish: 84, line: go([22, 0], [74, 7]), ice: [[24, 72]], wind: [[26, 74, 20]], times: [13, 11] },
    { id: "icejump", world: "ice", name: "The frozen jump", note: "a small engine, a rocket and small wheels.", finish: 78, line: go([22, 0], [44, 0], [51, 1.6], [51.1, 0], [64, 0]), ice: [[9, 48]], pit: [[51, 61.2]], times: [11.5, 9.5] },
    // tunnel
    { id: "mudmine", world: "tunnel", name: "The muddy mine", note: "a small engine and three paddle wheels.", finish: 80, line: go([20, 0], [24, -0.6], [62, 1.6]), mud: [[28, 58]], roof: [[24, 66, 1.8]], times: [25, 21] },
    { id: "tunnel", times: [16, 13.5], name: "The mine", note: "a big engine, ballast and small wheels.", finish: 100,
      line: [[-20, 6], [-6, 0], [16, 0], [20, 0.8], [24, 0], [46, 0], [63, 16], [70, 16], [74, 15], [80, 16], [140, 16]], roof: [[30, 86, 1.95]] },
    { id: "broken", world: "tunnel", name: "The broken track", note: "two small engines and springs on small wheels.", finish: 82, line: go([20, 0], [26, 0], [42, 9], [51, 9], [51.1, 7.6], [66, 7.6]), pit: [[47.5, 53.8]], roof: [[24, 68, 2.45]], times: [14.5, 12] },
    { id: "floodmine", world: "tunnel", name: "The flooded mine", note: "a small engine, a float and paddle wheels.", finish: 80, line: go([20, 0], [28, -3.4], [48, -3.4], [58, 0.6]), water: [[20, 58, -0.7]], roof: [[22, 64, 5.6]], times: [25, 21] },
    { id: "shaft", world: "tunnel", name: "The deep shaft", note: "a small engine, a rocket and small wheels.", finish: 86, line: go([20, 0], [32, -8], [46, -8], [58, 3], [70, 3]), roof: [[24, 62, 2.35]], mud: [[33, 44]], times: [27, 22.5] },
    // mud
    { id: "puddles", world: "mud", name: "Puddle road", note: "a big engine and three spiked wheels.", finish: 76, line: go([20, 0], [24, -0.5], [68, -0.5]), mud: [[25, 32], [39, 46], [54, 63]], times: [14.5, 12] },
    { id: "mud", times: [37.5, 31.5], name: "The bog", note: "a small engine, a balloon and paddle wheels.", finish: 104,
      line: [[-20, 6], [-6, 0], [20, 0], [27, -1.2], [46, -1.2], [54, 2], [60, 2], [66, 0], [88, 0], [95, 1.6], [140, 1.6]], mud: [[28, 45], [67, 87]] },
    { id: "logroad", world: "mud", name: "The log road", note: "a big engine and three spiked wheels.", finish: 76, line: go([20, 0], [24, -0.6], [66, 2.4]), mud: [[26, 37], [48, 60]], rocks: [[29, 35, 0.12], [40, 46, 0.58], [51, 58, 0.12]], times: [25.5, 19.5] },
    { id: "mudhill", world: "mud", name: "The muddy hill", note: "a small engine, a balloon and paddle wheels.", finish: 78, line: go([22, 0], [54, 2.7], [62, 2.7]), mud: [[28, 52]], times: [22.5, 19] },
    { id: "flood", world: "mud", name: "The flooded road", note: "a small engine, a float and springs on paddle wheels.", finish: 74, line: go([20, 0], [27, -3], [38, -3], [48, 0], [64, 0.6]), water: [[20, 46, -0.7]], mud: [[50, 55]], times: [24, 20] },
    // beach
    { id: "sand", world: "beach", name: "Soft sand", note: "a small engine, a balloon and paddle wheels.", finish: 84, line: go([20, 0], [24, -0.5], [50, -0.5], [66, 9.4]), mud: [[26, 45]], times: [15, 12.5] },
    { id: "pools", world: "beach", name: "Rock pools", note: "a big engine and spiked wheels.", finish: 78, line: go([20, 0], [24, -1.5], [54, -1.5], [64, 8.6]), water: [[20, 58, -0.7]], rocks: [[26, 52, 0.45]], times: [18.5, 15.5] },
    { id: "pier", world: "beach", name: "The old pier", note: "a small engine, a rocket and small wheels.", finish: 76, line: go([48, 0], [48.1, -2.4], [70, -2.4]), thin: [[26, 46, 5.5]], pit: [[46, 58.5]], times: [10.5, 8.5] },
    { id: "ripples", world: "beach", name: "Sand ripples", note: "a small engine, a rocket and spiked wheels.", finish: 84, line: go([20, 0], [62, 0], [67, 1.4], [67.1, -0.3], [80, -0.3]), waves: [[24, 60, 0.8, 4]], pit: [[67, 73]], times: [11, 9] },
    { id: "bay", world: "beach", name: "The windy bay", note: "a small engine, a float and paddle wheels.", finish: 80, line: go([20, 0], [28, -3.2], [40, -3.2], [50, 0.6]), water: [[20, 48, -0.7]], wind: [[24, 66, 3.5]], times: [19.5, 16.5] },
    // wind
    { id: "tailwind", world: "wind", name: "Wind at your back", note: "a small engine, a balloon and small wheels.", finish: 98, line: go([20, 0], [40, 0], [48, 2.4], [48.1, -1], [86, -1]), wind: [[24, 80, -22]], pit: [[48, 76]], times: [15, 8] },
    { id: "breeze", world: "wind", name: "The breezy hill", note: "a big engine and springs on small wheels.", finish: 74, line: go([20, 0], [30, 2], [36, 2], [52, 13]), wind: [[22, 58, 9]], times: [12.5, 10.5] },
    { id: "wind", times: [34.5, 28], name: "The windy pass", note: "two small engines, ballast and small wheels.", finish: 92,
      line: [[-20, 6], [-6, 0], [24, 0], [46, 5], [56, 5], [78, 10.8], [140, 10.8]], wind: [[26, 52, 29], [58, 84, 31]] },
    { id: "chalk", world: "wind", name: "The chalk steps", note: "a big engine and spiked wheels.", finish: 76, line: go([20, 0], [54, 0], [64, 10]), steps: [[24, 0.5], [30, 0.56], [36, 0.62], [42, 0.68], [48, 0.74]], times: [19, 16] },
    { id: "swaybridge", world: "wind", name: "The swaying bridge", note: "two small engines and small wheels.", finish: 84, line: go([20, 0], [50, 0], [68, 4]), thin: [[30, 48, 6]], wind: [[24, 70, 30.5]], times: [12.5, 10.5] },
    // gap
    { id: "firstjump", world: "gap", name: "The first jump", note: "a big engine and springs on small wheels.", finish: 70, line: go([18, 0], [32, 7], [41, 7], [47, 8.4], [47.1, 5], [60, 5]), pit: [[47, 57.6]], times: [11, 9] },
    { id: "ledges", world: "gap", name: "Three ledges", note: "a small engine, a rocket and small wheels.", finish: 90, line: go([20, 0], [24, 0], [30, 2.5], [38, 2.5], [38.1, 1.3], [55, 1.3], [55.1, 0.1], [73, 0.1], [73.1, -1.1], [84, -1.1]), pit: [[36, 41.5], [53, 58.8], [71, 77.1]], times: [11.5, 9] },
    { id: "gap", times: [11.5, 9.5], name: "The canyon", note: "a big engine and springs on small wheels.", finish: 92,
      line: [[-20, 7], [-6, 1], [14, 1], [30, 0], [44, 0], [60, 4.4], [60.1, 0.6], [74, 0.6], [78, 1.6], [84, 0.8], [140, 0.8]], pit: [[53, 64.4]] },
    { id: "leap", world: "gap", name: "The long leap", note: "a small engine, a rocket and small wheels.", finish: 104, line: go([18, 0], [40, -8], [50, -8], [58, -5.6], [58.1, -9.6], [92, -9.6]), pit: [[58, 82]], times: [14, 10.5] },
    { id: "duststorm", world: "gap", name: "The dust storm", note: "a big engine, ballast and small wheels.", finish: 84, line: go([20, 0], [44, 3], [50, 4.3], [50.1, 2.4], [66, 2.4]), wind: [[24, 76, 22]], pit: [[50, 54]], times: [14, 11] },
    // wall
    { id: "snowpass", world: "wall", name: "The snowy pass", note: "a small engine, a balloon and paddle wheels.", finish: 90, line: go([20, 0], [38, 13.6], [78, 15]), mud: [[42, 66]], times: [25, 16.5] },
    { id: "peaks", world: "wall", name: "Twin peaks", note: "two small engines and small wheels.", finish: 88, line: go([20, 0], [33, 12.6], [60, 12.6], [70, 23]), thin: [[38, 54, 5.9]], times: [20.5, 17] },
    { id: "climb", world: "wall", name: "The long climb", note: "a big engine and spiked wheels.", finish: 84, line: go([20, 0], [68, 41]), times: [20.5, 16] },
    { id: "cliff", world: "wall", name: "The cliff jump", note: "two small engines and small wheels.", finish: 88, line: go([20, 0], [34, 13.6], [52, 13.6], [57, 15], [57.1, 9.6], [74, 9.6]), pit: [[57, 67.6]], times: [16, 13.5] },
    { id: "wall", times: [19, 16], name: "The wall", note: "a big engine and spiked wheels.", finish: 78,
      line: [[-20, 6], [-6, 0], [22, 0], [34, 5.5], [42, 5.5], [57, 24], [140, 24]] },
    // volcano
    { id: "craters", world: "volcano", name: "The craters", note: "a small engine, a balloon and small wheels.", finish: 86, line: go([20, 0], [27, -3.6], [32, -3.6], [40, 1], [45, 1], [52, -3.8], [57, -3.8], [68, 2.4]), mud: [[27, 33], [51, 57]], times: [39, 33] },
    { id: "ash", world: "volcano", name: "Deep ash", note: "a big engine and three spiked wheels.", finish: 86, line: go([20, 0], [24, -0.5], [76, 1.6]), mud: [[26, 72]], times: [23.5, 18.5] },
    { id: "lavajump", world: "volcano", name: "The lava jump", note: "a small engine, a rocket and small wheels.", finish: 94, line: go([20, 0], [24, 0], [44, -7], [54, -7], [60, -5.2], [60.1, -7.4], [82, -7.4]), rocks: [[26, 42, 0.45]], pit: [[60, 73]], times: [12.5, 10.5] },
    { id: "crust", world: "volcano", name: "The thin crust", note: "a small engine, a balloon and paddle wheels.", finish: 78, line: go([52, 0], [70, 3]), thin: [[26, 46, 4.9]], mud: [[52, 64]], times: [21, 17.5] },
    { id: "lastmile", world: "volcano", name: "The last mile", note: "a big engine and small wheels.", finish: 108, line: go([20, 0], [52, 0], [59, 1.6], [59.1, 0], [76, 0], [92, 6.4]), rocks: [[24, 32, 0.3]], mud: [[37, 44]], pit: [[59, 67]], wind: [[76, 98, 9]], times: [15, 12.5] },
  ];
  /* the parts on the shelf grow with the first levels: what is new on level 1, 2, 3 ... */
  const NEW = [["small", "big", "light", "heavy"], ["spring", "rocket"], ["spike", "balloon"], ["ballast"], ["paddle", "float"]];
  /* one part that may not be used on some levels, so a truck that wins one place has to be rebuilt for the next (picked with tools/pickbans.js) */
  const NO = {
    tunnel: "balloon",
    footbridge: "rocket", rocktunnel: "balloon", storm: "rocket", icejump: "spike", mudmine: "rocket", broken: "float", puddles: "paddle",
    mud: "small", logroad: "balloon", flood: "balloon", ripples: "balloon", bay: "rocket", tailwind: "heavy", breeze: "light",
    wind: "heavy", chalk: "light", duststorm: "paddle", snowpass: "small", peaks: "heavy", climb: "balloon", cliff: "rocket", wall: "balloon", gap: "rocket",
    ash: "balloon", lavajump: "heavy", crust: "rocket", lastmile: "balloon",
  };
  /* many levels care about weight, and neighbours want the opposite: a weak bridge [from, to, the most it holds] or a gate that only a heavy truck opens (in OB). A balloon counts as less weight */
  const WEAK = {
    pebbles: [13.5, 20.5, 5.2], rocktunnel: [14, 21, 6.1], boulders: [18, 26, 5.7], slope: [13.5, 20, 5.7], mudmine: [13, 19.4, 5.2], broken: [14, 21, 6.1], mud: [13, 19.2, 5.7],
    mudhill: [15, 23, 5.2], sand: [13, 19.4, 5.2], ledges: [13.5, 21, 5.7], leap: [42, 48.6, 6.1], cliff: [39, 47.5, 6.1], craters: [74.5, 81.5, 5.2], lavajump: [13.5, 21, 5.7],
  };
  /* things standing on the track, from level 6 on: crate = smash it with speed and weight, or ram it a few times (need = how hard); log = drive over it; ramp = jump the tyres behind it;
     seesaw = tips once the truck is past the middle; gate = a press: a wall while it is down, and it crushes what stands under it;
     scale = a plate in front of a bar: the bar only goes up for a truck that weighs enough */
  const crate = (x, need) => ({ t: "crate", x, need }), log = (x, r) => ({ t: "log", x, r }), ramp = (x, h, n) => ({ t: "ramp", x, h, n, len: 3.4 }), seesaw = (x, h = 0.8) => ({ t: "seesaw", x, h, len: 6.4 }), gate = (x, every = 3) => ({ t: "gate", x, every }), scale = (x, need) => ({ t: "scale", x, need });
  const OB = {
    pebbles: [crate(70.5, 50)], rocks: [scale(19, 6), crate(46, 75), gate(90)], rocktunnel: [gate(73.5)], boulders: [ramp(68, 0.9, 4)], stairs: [scale(20, 6), crate(48.5, 45), gate(71)],
    slope: [crate(67.5, 55)], cave: [scale(22, 6), crate(78, 55)], ice: [log(19, 0.4), crate(92, 60)], storm: [scale(19, 6.4), crate(77.5, 50)], icejump: [crate(70, 60)],
    mudmine: [crate(72, 55)], tunnel: [crate(38, 60), scale(89.5, 6), gate(95.5)], broken: [seesaw(75)], floodmine: [crate(71, 45)], shaft: [log(72, 0.42), crate(79, 55)],
    puddles: [scale(18.5, 6), log(35.5, 0.3), crate(50.5, 32)], mud: [crate(57.5, 60), log(98.5, 0.42)], logroad: [gate(70)], mudhill: [log(57, 0.4), crate(68, 55)], flood: [crate(67.5, 45)],
    sand: [ramp(70, 0.9, 4)], pools: [scale(73.5, 6)], pier: [crate(68, 45)], ripples: [crate(78, 50)], bay: [ramp(67, 0.8, 3)],
    tailwind: [crate(87, 60)], breeze: [crate(33.5, 50), gate(65)], wind: [crate(52, 70), log(85.5, 0.44)], chalk: [scale(19, 6), log(69.5, 0.44)], swaybridge: [ramp(72, 0.9, 4)],
    firstjump: [scale(17, 6), seesaw(63.2)], ledges: [crate(47.5, 45), log(65.5, 0.4)], gap: [scale(22, 6), crate(37, 30), log(88, 0.42)], leap: [crate(90, 60), gate(98)], duststorm: [scale(18.5, 6), crate(61, 60), log(73, 0.44)],
    snowpass: [ramp(72, 0.9, 4)], peaks: [crate(57.5, 50), gate(79)], climb: [crate(75, 50)], cliff: [log(79, 0.44)], wall: [log(38.5, 0.42), ramp(62, 1, 4)],
    craters: [log(42.5, 0.36), crate(70.5, 50)], ash: [seesaw(80)], lavajump: [crate(49, 55), seesaw(85)], crust: [log(49.5, 0.36), crate(73.5, 40)], lastmile: [crate(49, 40), ramp(96, 1, 4)],
  };
  for (const L of LEVELS) { L.ob = OB[L.id] || []; if (WEAK[L.id]) L.thin = [WEAK[L.id]]; const sc = L.ob.find((o) => o.t === "scale"); L.most = L.thin ? L.thin[0][2] : 0; L.least = sc ? sc.need : 0; L.world = L.world || L.id; L.times = L.times || [15, 12]; L.no = NO[L.id] || ""; }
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
      const top = (x) => o.t === "log" ? (Math.abs(x - o.x) < o.r ? Math.sqrt(o.r * o.r - (x - o.x) ** 2) + o.r * 0.35 : 0) : o.t !== "ramp" ? 0 : x > o.x && x < o.x + o.len ? (o.h * (x - o.x)) / o.len : tyre(o, x);
      for (let i = 0; i < N; i++) { const h = top((i - LOW) * STEP); if (h > 0) H[i] = L.bare[i] + h; }
    }
    L.H = H; L.rolls = {}; return L;
  }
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
  function makeCar(b, L) {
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
  function step(c, gasKey, fireKey, backKey) {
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
  root.Hill = { WALL, PLATE, weight, PRESS, REFILL, shaky, TYRE, GIVE, armAt, plank, prepare, PARTS, JOBS, LEVELS, MODES, NEW, BURN, LIFT: 0.16, HZ, DT, CELL, ROW, START, slotX, ground, under, lid, muddy, icy, waterAt, windAt, roofAt, starter, bare: (L, x) => at(L.bare, x), cost, stats, problem, refuse, holds, strip, makeCar, step };
})(typeof window === "undefined" ? globalThis : window);
