/* Rules of the levels test: no drawing, no page. Metres, y up. A build = {deck: 10 slots (row 0 then row 1), wheels: 5 slots}. One control: gas. */
(function (root) {
  const G = 11, HZ = 240, DT = 1 / HZ, CELL = 0.8, ROW = 0.7, START = 8;
  const PARTS = {
    driver: { name: "Driver", at: "deck", m: 0.8, price: 0, solo: true, tip: "Has to be in the truck" },
    small: { name: "Small wheel", at: "wheel", m: 0.3, r: 0.38, top: 15, mu: 0.85, ice: 0.18, swim: 0.22, price: 10, tip: "Light, low and cheap" },
    big: { name: "Big wheel", at: "wheel", m: 0.7, r: 0.62, top: 23, mu: 1.2, ice: 0.18, swim: 0.35, price: 25, tip: "Fast, tall, and rolls over mud" },
    spike: { name: "Spiked wheel", at: "wheel", m: 0.5, r: 0.42, top: 11, mu: 1.9, ice: 0.85, swim: 0.16, price: 10, tip: "Slow, but it grips anything" },
    paddle: { name: "Paddle wheel", at: "wheel", m: 0.4, r: 0.42, top: 12, mu: 0.75, ice: 0.18, swim: 1, price: 15, tip: "Pushes hard in water and mud, weak on rock" },
    spring: { name: "Spring", at: "spring", m: 0.15, price: 5, tip: "Goes on a wheel, softens landings" },
    light: { name: "Small engine", at: "deck", job: "Engine", m: 1, pull: 13.5, price: 20, tip: "Light, with a modest pull" },
    heavy: { name: "Big engine", at: "deck", job: "Engine", m: 2.4, pull: 42, price: 45, tip: "Strong and heavy" },
    rocket: { name: "Rocket", at: "deck", job: "Extra", m: 0.4, push: 60, price: 25, tip: "Hold the Rocket button to fire it. 1.5 s of fuel" },
    balloon: { name: "Balloon", at: "deck", job: "Extra", m: 0.1, lift: 15, price: 20, solo: true, tip: "Makes the truck lighter. Pops on low ceilings" },
    float: { name: "Float", at: "deck", job: "Extra", m: 0.2, float: 4.4, price: 15, tip: "An air tank under the truck that holds it up in deep water" },
    glider: { name: "Glider", at: "deck", job: "Extra", m: 0.3, wing: 1, price: 15, tip: "Fall slower and fly further. Wind catches it" },
    ballast: { name: "Ballast", at: "deck", job: "Extra", m: 2.2, price: 5, tip: "Just heavy. Holds the truck down in strong wind" },
  };
  /* what each slot on top is for: two engines at most, two extras at most */
  const JOBS = ["Extra", "Engine", "Driver", "Extra", "Engine"];
  const slotX = (i) => (i - 2) * CELL;

  /* ---- levels: corner points of the ground, rounded off; then pits are cut, mud and tunnels are marked ---- */
  /* the run-up is the same everywhere: a bank behind the start, then flat ground */
  const go = (...p) => [[-20, 6], [-6, 0], ...p, [140, p[p.length - 1][1]]];
  const LEVELS = [
    // river
    { id: "hills", world: "river", name: "Green hills", note: "The last hill needs pull. A big engine takes you right up.", finish: 68, line: go([18, 0], [26, 3.4], [33, 0.6], [41, 4.6], [47, 2], [58, 12]), times: [14, 12] },
    { id: "meadow", world: "river", name: "Bumpy meadow", note: "A big engine pushes you over the bumps. A rocket does too.", finish: 76, line: go([20, 0], [54, 0], [64, 5]), waves: [[22, 52, 0.8, 2.8]], times: [25, 20] },
    { id: "ford", world: "river", name: "The ford", note: "Water slows you down, so bring a big engine, or a balloon to be lighter.", finish: 74, line: go([20, 0], [24, -1.5], [44, -1.5], [55, 8.3]), water: [[20, 48, -0.7]], times: [15, 12] },
    { id: "footbridge", world: "river", name: "The footbridge", note: "Heavy trucks break the bridge. A balloon takes weight off.", finish: 78, line: go([20, 0], [46, 0], [59, 14]), thin: [[24, 42, 5.6]], times: [13, 11] },
    { id: "river", times: [20, 17.5], name: "The river", note: "One float is rarely enough. Two floats and a paddle wheel get you across.", finish: 92,
      line: [[-20, 6], [-6, 0], [22, 0], [31, -3.6], [48, -3.6], [58, 0.8], [140, 0.8]], water: [[22, 58, -0.7]] },
    // rocks
    { id: "pebbles", world: "rocks", name: "The pebble road", note: "Don't slow down. A big engine keeps you rolling, and spiked wheels grip.", finish: 76, line: go([20, 0], [70, 2]), rocks: [[24, 66, 0.45]], times: [23.5, 20] },
    { id: "rocks", times: [22, 18.5], name: "The rockfall", note: "A big engine gets you over the boulders. Springs on the wheels help.", finish: 96,
      line: [[-20, 6], [-6, 0], [50, 0], [66, 2.6], [140, 2.6]], rocks: [[24, 42, 0.5], [70, 84, 0.62]] },
    { id: "rocktunnel", world: "rocks", name: "The rocky tunnel", note: "Put springs on the wheels and stay low. Big wheels hit the roof.", finish: 80, line: go([20, 0], [70, 3]), roof: [[26, 68, 3.4]], rocks: [[30, 62, 0.46]], times: [22, 18.5] },
    { id: "boulders", world: "rocks", name: "The boulder climb", note: "It takes a big engine to pull up here. Spiked wheels grip the rocks.", finish: 82, line: go([20, 0], [30, 0], [64, 14.6]), rocks: [[32, 64, 0.36]], times: [25, 20.5] },
    { id: "stairs", world: "rocks", name: "The giant stairs", note: "These steps need a big engine. Spiked wheels help you up.", finish: 76, line: go([20, 0], [57, 0], [65, 8]), steps: [[25, 0.8], [34, 0.8], [43, 0.8], [52, 0.8]], times: [22.5, 18.5] },
    // ice
    { id: "slope", world: "ice", name: "The slippery slope", note: "Spiked wheels grip the ice. A big engine gets you to the top.", finish: 76, line: go([22, 0], [62, 12]), ice: [[24, 64]], times: [15.5, 12] },
    { id: "cave", world: "ice", name: "The ice cave", note: "Spiked wheels for the ice, a big engine for the climb, and stay low.", finish: 84, line: go([22, 0], [36, 0], [62, 11], [74, 11]), ice: [[24, 72]], roof: [[28, 72, 2.3]], times: [15, 11.5] },
    { id: "ice", times: [16.5, 14], name: "The ice bridge", note: "Heavy trucks break the ice. Hang on a balloon, and grip with spiked wheels.", finish: 96,
      line: [[-20, 6], [-6, 0], [48, 0], [74, 11.4], [79, 11.4], [89, 7], [140, 7]], ice: [[22, 90]], thin: [[28, 44, 5.7]] },
    { id: "storm", world: "ice", name: "The snowstorm", note: "Spiked wheels hold you against the wind. A rocket helps when you get stuck.", finish: 84, line: go([22, 0], [74, 7]), ice: [[24, 72]], wind: [[26, 74, 20]], times: [20.5, 12.5] },
    { id: "icejump", world: "ice", name: "The frozen jump", note: "Get up to speed, then fire a rocket as you leave the edge.", finish: 78, line: go([22, 0], [44, 0], [51, 1.6], [51.1, 0], [64, 0]), ice: [[9, 48]], pit: [[51, 60]], times: [11, 9] },
    // tunnel
    { id: "mudmine", world: "tunnel", name: "The muddy mine", note: "Paddle wheels push through mud. A balloon keeps you from sinking.", finish: 80, line: go([20, 0], [24, -0.6], [62, -0.6]), mud: [[28, 58]], roof: [[24, 66, 2.15]], times: [17.5, 13.5] },
    { id: "tunnel", times: [13, 11.5], name: "The mine", note: "Only a lot of pull gets you up here, so take a big engine. Stay low.", finish: 100,
      line: [[-20, 6], [-6, 0], [16, 0], [20, 0.8], [24, 0], [46, 0], [63, 16], [70, 16], [74, 15], [80, 16], [140, 16]], roof: [[30, 86, 2.15]] },
    { id: "broken", world: "tunnel", name: "The broken track", note: "Fire a rocket at the gap, but keep the truck low under the roof.", finish: 82, line: go([20, 0], [26, 0], [42, 9], [51, 9], [51.1, 7.6], [66, 7.6]), pit: [[47.5, 53.8]], roof: [[24, 68, 3.5]], times: [13, 11.5] },
    { id: "floodmine", world: "tunnel", name: "The flooded mine", note: "It's the river again, under a roof. Take two floats and a paddle wheel.", finish: 80, line: go([20, 0], [28, -3.4], [48, -3.4], [58, 0.6]), water: [[20, 58, -0.7]], roof: [[22, 64, 5.6]], times: [19.5, 16.5] },
    { id: "shaft", world: "tunnel", name: "The deep shaft", note: "A big engine for the way up. Paddle or spiked wheels hold in the mud.", finish: 86, line: go([20, 0], [32, -8], [46, -8], [58, 3], [70, 3]), roof: [[24, 62, 2.5]], mud: [[33, 44]], times: [14, 12] },
    // mud
    { id: "puddles", world: "mud", name: "Puddle road", note: "Paddle wheels dig through mud. A balloon keeps you on top of it.", finish: 76, line: go([20, 0], [24, -0.5], [68, -0.5]), mud: [[25, 32], [39, 46], [54, 63]], times: [12, 10.5] },
    { id: "mud", times: [17.5, 14.5], name: "The bog", note: "Paddle wheels and a big engine pull you through. Leave the ballast at home.", finish: 104,
      line: [[-20, 6], [-6, 0], [20, 0], [27, -1.2], [46, -1.2], [54, 1.2], [60, 1.2], [66, 0], [88, 0], [95, 1.6], [140, 1.6]], mud: [[28, 45], [67, 87]] },
    { id: "logroad", world: "mud", name: "The log road", note: "A balloon keeps you from sinking. Paddle wheels push in the mud.", finish: 76, line: go([20, 0], [24, -0.6], [66, -0.6]), mud: [[26, 37], [48, 60]], rocks: [[29, 35, 0.12], [40, 46, 0.4], [51, 58, 0.12]], times: [21, 16.5] },
    { id: "mudhill", world: "mud", name: "The muddy hill", note: "Paddle wheels dig in and a big engine pulls. Leave out the rest.", finish: 78, line: go([22, 0], [54, 2.7], [62, 2.7]), mud: [[28, 52]], times: [14, 12] },
    { id: "flood", world: "mud", name: "The flooded road", note: "Two floats for the water. Paddle wheels push in water and in mud.", finish: 74, line: go([20, 0], [27, -3], [38, -3], [48, 0], [64, 0.6]), water: [[20, 46, -0.7]], mud: [[50, 55]], times: [16, 14] },
    // beach
    { id: "sand", world: "beach", name: "Soft sand", note: "A balloon keeps you from sinking. The dune takes all the pull you can afford.", finish: 84, line: go([20, 0], [24, -0.5], [50, -0.5], [66, 8]), mud: [[26, 50]], times: [20, 14] },
    { id: "pools", world: "beach", name: "Rock pools", note: "A big engine beats the water. Spiked wheels grip the rocks below.", finish: 78, line: go([20, 0], [24, -1.5], [54, -1.5], [64, 7.5]), water: [[20, 58, -0.7]], rocks: [[26, 52, 0.45]], times: [22, 17.5] },
    { id: "pier", world: "beach", name: "The old pier", note: "Stay light so the planks hold, then fire a rocket over the gap.", finish: 76, line: go([48, 0], [48.1, -2.4], [70, -2.4]), thin: [[26, 46, 5.5]], pit: [[46, 58.5]], times: [10.5, 8] },
    { id: "ripples", world: "beach", name: "Sand ripples", note: "Keep your speed over the bumps and save a rocket for the jump.", finish: 84, line: go([20, 0], [62, 0], [67, 1.4], [67.1, -0.3], [80, -0.3]), waves: [[24, 60, 0.8, 4]], pit: [[67, 73]], times: [15.5, 9] },
    { id: "bay", world: "beach", name: "The windy bay", note: "Two floats keep you up. Paddle wheels push you on against the wind.", finish: 80, line: go([20, 0], [28, -3.2], [40, -3.2], [50, 0.6]), water: [[20, 48, -0.7]], wind: [[24, 66, 3.5]], times: [17.5, 15.5] },
    // wind
    { id: "tailwind", world: "wind", name: "Wind at your back", note: "Put on a glider, stay light and let the wind carry you.", finish: 96, line: go([20, 0], [40, 0], [48, 2.4], [48.1, -1], [80, -1]), wind: [[24, 80, -22]], pit: [[48, 74]], times: [9, 7.5] },
    { id: "breeze", world: "wind", name: "The breezy hill", note: "One small engine won't beat this wind. Two will.", finish: 74, line: go([20, 0], [30, 2], [36, 2], [52, 13]), wind: [[22, 58, 9]], times: [11.5, 9.5] },
    { id: "wind", times: [13.5, 11], name: "The windy pass", note: "Only a heavy truck stays put. A big engine is heavy and strong.", finish: 92,
      line: [[-20, 6], [-6, 0], [24, 0], [46, 4], [56, 4], [78, 9], [140, 9]], wind: [[26, 52, 29], [58, 84, 31]] },
    { id: "chalk", world: "wind", name: "The chalk steps", note: "A big engine climbs the steps and the wall. A balloon makes it easier.", finish: 76, line: go([20, 0], [54, 0], [64, 9.4]), steps: [[24, 0.5], [30, 0.56], [36, 0.62], [42, 0.68], [48, 0.74]], times: [21, 17.5] },
    { id: "swaybridge", world: "wind", name: "The swaying bridge", note: "A balloon spares the planks. A big engine or a rocket beats the wind.", finish: 84, line: go([20, 0], [50, 0], [68, 4]), thin: [[30, 48, 6]], wind: [[24, 70, 29]], times: [12, 10] },
    // gap
    { id: "firstjump", world: "gap", name: "The first jump", note: "Fire a rocket just as you leave the edge.", finish: 70, line: go([18, 0], [32, 7], [41, 7], [47, 8.4], [47.1, 5], [60, 5]), pit: [[47, 56.5]], times: [11, 9.5] },
    { id: "ledges", world: "gap", name: "Three ledges", note: "Stay light, and fire a little of the rocket at each gap.", finish: 90, line: go([20, 0], [24, 0], [30, 2.5], [38, 2.5], [38.1, 1.3], [55, 1.3], [55.1, 0.1], [73, 0.1], [73.1, -1.1], [84, -1.1]), pit: [[36, 41.5], [53, 58.8], [71, 77.1]], times: [15.5, 11] },
    { id: "gap", times: [10.5, 8.5], name: "The canyon", note: "A rocket gets you over. Get up to speed first, and fire at the edge.", finish: 92,
      line: [[-20, 7], [-6, 1], [14, 1], [30, 0], [44, 0], [60, 4.4], [60.1, 0.6], [74, 0.6], [78, 1.6], [84, 0.8], [140, 0.8]], pit: [[53, 67]] },
    { id: "leap", world: "gap", name: "The long leap", note: "Race downhill and fire a rocket at the edge. A glider takes you further.", finish: 104, line: go([18, 0], [40, -8], [50, -8], [58, -5.6], [58.1, -9.6], [92, -9.6]), pit: [[58, 80]], times: [10.5, 8.5] },
    { id: "duststorm", world: "gap", name: "The dust storm", note: "A big engine beats the wind. A rocket helps over the gap, a glider doesn't.", finish: 84, line: go([20, 0], [44, 3], [50, 4.3], [50.1, 2.4], [66, 2.4]), wind: [[24, 76, 22]], pit: [[50, 54]], times: [12, 9] },
    // wall
    { id: "snowpass", world: "wall", name: "The snowy pass", note: "A balloon keeps you on top of the snow. For the climb, take all the pull you can afford.", finish: 90, line: go([20, 0], [38, 13], [78, 14]), mud: [[42, 66]], times: [20, 16.5] },
    { id: "peaks", world: "wall", name: "Twin peaks", note: "The bridge breaks under heavy trucks. A balloon lets you carry more pull.", finish: 88, line: go([20, 0], [33, 12.6], [60, 12.6], [70, 23]), thin: [[38, 54, 5.9]], times: [17.5, 15] },
    { id: "climb", world: "wall", name: "The long climb", note: "A run-up won't last. You need a big engine, and spiked wheels to grip.", finish: 84, line: go([20, 0], [68, 41]), times: [21.5, 15.5] },
    { id: "cliff", world: "wall", name: "The cliff jump", note: "A big engine for the climb. A glider or a rocket makes the jump easier.", finish: 88, line: go([20, 0], [34, 13.6], [52, 13.6], [57, 15], [57.1, 9.6], [74, 9.6]), pit: [[57, 69]], times: [15.5, 13] },
    { id: "wall", times: [14, 12.5], name: "The wall", note: "You need the most pull there is, and grip: a big engine and spiked wheels.", finish: 78,
      line: [[-20, 6], [-6, 0], [22, 0], [34, 5.5], [42, 5.5], [57, 24], [140, 24]] },
    // volcano
    { id: "craters", world: "volcano", name: "The craters", note: "A balloon keeps you out of the ash. Paddle wheels dig through what's left.", finish: 86, line: go([20, 0], [27, -3.6], [32, -3.6], [40, 1], [45, 1], [52, -3.8], [57, -3.8], [68, 2.4]), mud: [[26, 34], [50, 59]], times: [19, 16] },
    { id: "ash", world: "volcano", name: "Deep ash", note: "Keep the truck light with a balloon, and dig through with paddle wheels.", finish: 86, line: go([20, 0], [24, -0.5], [76, -0.5]), mud: [[26, 72]], times: [19, 15] },
    { id: "lavajump", world: "volcano", name: "The lava jump", note: "Save your rocket for the lava, and fire it right at the edge.", finish: 94, line: go([20, 0], [24, 0], [44, -7], [54, -7], [60, -5.2], [60.1, -7.4], [82, -7.4]), rocks: [[26, 42, 0.45]], pit: [[60, 73]], times: [9, 7.5] },
    { id: "crust", world: "volcano", name: "The thin crust", note: "Heavy trucks break the crust. Take a small engine and a balloon.", finish: 78, line: go([52, 0], [70, 3]), thin: [[26, 46, 4.9]], mud: [[52, 64]], times: [11, 9.5] },
    { id: "lastmile", world: "volcano", name: "The last mile", note: "A big engine for the hill, or a balloon to stay light. Both, if you can afford them.", finish: 108, line: go([20, 0], [52, 0], [59, 1.6], [59.1, 0], [76, 0], [92, 6.4]), rocks: [[24, 32, 0.3]], mud: [[37, 44]], pit: [[59, 67]], wind: [[76, 98, 9]], times: [19, 13] },
  ];
  /* one part that may not be used on some levels, so a truck that wins one place has to be rebuilt for the next (picked with tools/pickbans.js) */
  const NO = {
    gap: "balloon", mud: "balloon", pebbles: "small", breeze: "heavy", puddles: "spike", mudhill: "balloon", tailwind: "small",
    pools: "balloon", storm: "heavy", snowpass: "small", rocktunnel: "spike", shaft: "rocket", footbridge: "rocket", stairs: "paddle",
    mudmine: "spike", slope: "rocket", lastmile: "rocket", ledges: "heavy", cliff: "big", firstjump: "balloon", chalk: "spike",
    cave: "rocket", ash: "spike", sand: "big"
  };
  for (const L of LEVELS) { L.world = L.world || L.id; L.times = L.times || [15, 12]; L.no = NO[L.id] || ""; }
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
    L.H = H; L.rolls = {}; return L;
  }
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
  const starter = (L) => { const k = L && L.no === "small" ? "spike" : "small"; return { deck: [null, null, "driver", null, "light", null, null, null, null, null], wheels: [{ k }, null, null, null, { k }] }; };
  const BURN = 1.5; // seconds of rocket fuel
  const cost = (b) => b.deck.reduce((a, k) => a + (k ? PARTS[k].price : 0), 0) + b.wheels.reduce((a, w) => a + (w ? PARTS[w.k].price + (w.s ? PARTS.spring.price : 0) : 0), 0);
  function stats(b) {
    let m = 2, x = 0, y = -0.2, pull = 0, lift = 0, rockets = 0, wing = 0;
    const add = (pm, px, py) => { m += pm; x += pm * px; y += pm * py; };
    b.deck.forEach((k, i) => { if (!k) return; const p = PARTS[k]; add(p.m, slotX(i % 5), 0.35 + ROW * Math.floor(i / 5)); pull += p.pull || 0; lift += p.lift || 0; wing += p.wing || 0; if (k === "rocket") rockets++; });
    b.wheels.forEach((w, i) => { if (w) add(PARTS[w.k].m + (w.s ? 0.15 : 0), slotX(i), -0.4); });
    x /= m; y /= m;
    let I = 2 * (1.4 + x * x + y * y);
    b.deck.forEach((k, i) => { if (k) { const dx = slotX(i % 5) - x, dy = 0.35 + ROW * Math.floor(i / 5) - y; I += PARTS[k].m * (dx * dx + dy * dy + 0.09); } });
    b.wheels.forEach((w, i) => { if (w) { const dx = slotX(i) - x, dy = -0.4 - y; I += PARTS[w.k].m * (dx * dx + dy * dy + 0.08); } });
    return { m, x, y, I, pull, lift: Math.min(lift, m * G * 0.7), rockets, wing };
  }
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
    return { b, L, s, ws, head, bal, fl, wet: 0, low: 0, gust: 0, crack: 0, pts: pts.map((p) => [p[0] - s.x, p[1] - s.y]), x: START, y: ground(L, START) + up, a: 0, vx: 0, vy: 0, w: 0, rocket: BURN, blast: false, t: 0, still: 0, mark: START, over: "", moved: false };
  }
  function step(c, gasKey, fireKey) {
    if (c.over) return;
    if (gasKey || (fireKey && c.s.rockets)) c.moved = true;
    const { s, L } = c, M = s.m, cs = Math.cos(c.a), sn = Math.sin(c.a), n = c.ws.length, gas = gasKey;
    let fx = 0, fy = -M * G, tq = 0, load = 0, kick = 0, grounded = false;
    const live = c.bal.filter((q) => !q.pop);
    for (const q of live) { const F = s.lift / c.bal.length, rx = q.x * cs - q.y * sn; fy += F; tq += rx * F * 0.5; }
    for (const w of c.ws) load += w.n;
    for (const w of c.ws) {
      const mx = c.x + w.lx * cs - w.ly * sn, my = c.y + w.lx * sn + w.ly * cs, mud = muddy(L, mx), sink = mud * Math.min(0.55, 0.4 * w.bog) * w.r;
      const gap = (l) => my - cs * l - at(w.path, mx + sn * l) + sink;
      const share = load > 0 ? w.n / load : 1 / n;
      w.hit = false; w.n = 0;
      if (cs < 0.15 || gap(w.L) >= 0) { w.len += (w.L - w.len) * 0.08; w.sv = gas ? Math.min(30, w.sv + 60 * DT) : w.sv * 0.99; w.spin += w.sv * DT; continue; }
      let lo = 0, hi = w.L, deep = 0;
      if (gap(0) < 0) { deep = -gap(0); hi = 0; } else for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (gap(mid) >= 0) lo = mid; else hi = mid; }
      w.len = hi; w.hit = grounded = true;
      const cx = mx + sn * hi, cy = my - cs * hi, g = grade(w.path, cx), q = 1 / Math.hypot(1, g), nx = -g * q, ny = q;
      const rx = cx - nx * w.r - c.x, ry = cy - ny * w.r - c.y;
      const vx = c.vx - c.w * ry, vy = c.vy + c.w * rx, vn = vx * nx + vy * ny, vt = vx * ny - vy * nx;
      const k = (M * G) / n / (0.35 * w.L), d = 0.9 * Math.sqrt((k * M) / n);
      let Nf = k * (w.L - hi) - d * vn;
      if (deep) Nf += (M / n) * (2600 * Math.min(0.3, deep) * q - 45 * Math.min(0, vn));
      Nf = Math.max(0, Math.min(Nf, M * G * 12)); w.n = Nf;
      let ft = 0;
      const ice = icy(L, mx), grip = w.mu * (1 - 0.35 * mud) * (1 - ice * (1 - w.ice)) * Nf;
      if (gas) ft += share * s.pull * (0.42 / w.r + 0.25) * 1.75 * Math.max(0, 1 - vt / w.top);
      else ft -= Math.max(-1, Math.min(1, vt * 1.5)) * M * G * 0.42 * share; // off the gas the car slows, stops, and holds where it is
      ft = Math.max(-grip, Math.min(grip, ft));
      if (gas) kick += ft; // the engine twists the frame the other way: the nose comes up
      if (mud) ft -= Math.max(-1, Math.min(1, vt * 2)) * mud * w.bog * (w.k === "paddle" ? 0.55 : 1) * (1.0 * Nf + 0.02 * Nf * Math.abs(vt)); // mud holds on to the wheel
      const Fx = nx * Nf + ny * ft, Fy = ny * Nf - nx * ft;
      fx += Fx; fy += Fy; tq += rx * Fy - ry * Fx; w.sv = gas && mud ? Math.max(vt / w.r, 9) : vt / w.r; w.spin += w.sv * DT;
    }
    tq += kick * 0.2;
    /* water: every wet part is pushed up, everything wet is slowed, and turning wheels paddle */
    c.wet = 0;
    if (L.water) {
      const push = (qx, qy, vol, h) => { const X = c.x + qx * cs - qy * sn, Y = c.y + qx * sn + qy * cs, top = waterAt(L, X), k = Math.max(0, Math.min(1, (top - Y) / h + 0.5)); if (k) { const F = vol * G * k; fy += F; tq += (X - c.x) * F; } return k; };
      let k = 0; for (const u of [-1.4, 0, 1.4]) k += push(u - s.x, -0.05 - s.y, 0.5, 0.5) / 3;
      for (const [u, v] of c.fl) push(u, v, PARTS.float.float, 0.7);
      let go = 0; for (const w of c.ws) { const q = push(w.lx, w.ly - w.len, w.r * w.r * 3.4, w.r * 2); k = Math.max(k, q * 0.7); if (q && gas && !w.hit) go += (q * w.swim * s.pull * 1.5) / n; }
      if (k > 0) { c.wet = k; const v = Math.max(0, 1 - c.vx / 8); fx += go * v * cs; fy += go * v * sn; fx -= k * M * c.vx * (0.25 + 0.1 * Math.abs(c.vx)); fy -= k * M * c.vy * 2.2; tq -= k * s.I * (c.w * 3 + Math.sin(c.a) * 5); }
    }
    c.gust = windAt(L, c.x, c.t); fx -= c.gust * (1 + 0.5 * s.wing + 0.4 * live.length);
    if (s.wing && !grounded && !c.wet && c.vx > 2) { const F = Math.min(M * G * 0.8, s.wing * 0.3 * c.vx * c.vx); fy += F; fx -= F * 0.05; }
    for (const [a, b, most] of L.thin || []) if (c.x > a && c.x < b && M - s.lift / G > most) { c.crack += DT; if (c.crack > 0.7) c.over = "ice"; }
    c.blast = !!fireKey && s.rockets > 0 && c.rocket > 0;
    if (c.blast) { const F = PARTS.rocket.push * s.rockets * (grounded ? 0.35 : 1); c.rocket -= DT; fx += F * cs; fy += F * (sn * 0.6 + 0.1); } // weaker on the ground, or it would beat every map alone
    if (!grounded && !c.wet) tq -= (Math.sin(c.a - 0.05) * 9 + c.w * 3.2) * s.I; // rights itself in the air, since there is no key for it
    let scrape = false;
    for (const p of c.pts) {
      const rx = p[0] * cs - p[1] * sn, ry = p[0] * sn + p[1] * cs, X = c.x + rx, Y = c.y + ry, dep = ground(L, X) - Y;
      const top = Y - roofAt(L, X);
      if (top > 0) { if (top > 0.14) { c.over = "roof"; return; } fy -= M * 500 * top; }
      if (dep <= 0) continue;
      scrape = true;
      const g = Math.max(-3, Math.min(3, grade(L.H, X))), q = 1 / Math.hypot(1, g), nx = -g * q, ny = q, vx = c.vx - c.w * ry, vy = c.vy + c.w * rx, vn = vx * nx + vy * ny, vt = vx * ny - vy * nx;
      const Nf = Math.max(0, Math.min(M * G * 6, M * (900 * dep * q - 14 * vn))), ft = -Math.max(-1, Math.min(1, vt * 2)) * 0.4 * Nf, Fx = nx * Nf + ny * ft, Fy = ny * Nf - nx * ft;
      fx += Fx; fy += Fy; tq += rx * Fy - ry * Fx;
    }
    for (const q of live) { const X = c.x + q.x * cs - q.y * sn, Y = c.y + q.x * sn + q.y * cs; if (Y + 0.45 > roofAt(L, X) || Y - 0.3 < ground(L, X)) { q.pop = c.t || DT; s.lift -= s.lift / live.length; c.bal = c.bal.filter((z) => !z.pop); (c.popped = c.popped || []).push(q.i); } }
    fx -= 0.006 * M * c.vx * Math.abs(c.vx);
    c.vx += (fx / M) * DT; c.vy += (fy / M) * DT; c.w = Math.max(-6, Math.min(6, c.w + (tq / s.I) * DT));
    c.x += c.vx * DT; c.y += c.vy * DT; c.a += c.w * DT; if (c.moved) c.t += DT;
    const hx = c.x + c.head[0] * cs - c.head[1] * sn, hy = c.y + c.head[0] * sn + c.head[1] * cs;
    if (hy + 0.2 > roofAt(L, hx) + 0.1) c.over = "roof";
    else if (hy - 0.2 < ground(L, hx)) c.over = "head";
    const wl = waterAt(L, hx); if (hy - 0.2 < wl) c.low += DT; else c.low = 0; // water over the bonnet for half a second, or over the driver at once
    if (hy + 0.1 < wl || c.low > 0.5) c.over = "sunk";
    for (const [a, b] of L.pit || []) if (c.x > a - 1 && c.x < b + 1 && c.y < at(L.H, b + 0.5) - 1.6) c.over = "pit";
    if (!c.over && c.x >= L.finish) c.over = "win";
    if (c.x > c.mark + 2) { c.mark = c.x; c.still = 0; } else if (gas) c.still += DT;
    if (!c.over && c.still > 4) c.over = "stuck";
  }
  root.Hill = { prepare, PARTS, JOBS, LEVELS, MODES, BURN, LIFT: 0.16, HZ, DT, CELL, ROW, START, slotX, ground, under, lid, muddy, icy, waterAt, windAt, roofAt, starter, cost, stats, problem, refuse, holds, strip, makeCar, step };
})(typeof window === "undefined" ? globalThis : window);
