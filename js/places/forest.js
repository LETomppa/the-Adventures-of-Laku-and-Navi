// The forest: chapter 6, and the smell test of free roaming.
const CLEARING = { width: 800, count: 3, openings: [300, 480, 660], owl: { x: 390, y: 226 } };
const STREAMS = [[3300, 3344], [3560, 3604], [3850, 3896], [4060, 4106]].map(([left, right]) => ({ left, right }));
const FALLEN_TREES = [[3440, 3490], [3720, 3770], [3960, 4010]];
const LOG = { digX: 2866, left: 2646, right: 2800 };
const LANTERN = { x: 4300, y: 168 };
// An old fence post with a view.
const OWL_POST = { x: 4334, y: 270 };
const HALFWAY = 3650;
const SMELLS = {
  sausage: { colour: "255, 110, 90", text: "Sausage. And labrador.", name: "SAUSAGE" },
  mustard: { colour: "255, 110, 90", text: "Sausage. And mustard. A picnic.", name: "PICNIC" },
  mushroom: { colour: "222, 196, 150", text: "Mushrooms.", name: "MUSHROOMS" },
  fox: { colour: "255, 170, 60", text: "Fox. A wet fox.", name: "FOX" },
  perfume: { colour: "214, 160, 240", text: "Grandma's perfume.", name: "GRANDMA" },
  moss: { colour: "130, 220, 120", text: "Moss. Very mossy.", name: "MOSS" },
  sock: { colour: "120, 200, 235", text: "Somebody lost a sock.", name: "A SOCK" },
};
const CLEARING_SMELLS = [["mushroom", "fox", "sausage"], ["sausage", "perfume", "moss"], ["sock", "mustard", "sausage"]];
const THUNDER = { first: 6, pause: [10, 15], calmReach: 190, leash: 250 };

const forest = { smells: [], known: [], clearing: 0, owl: { frame: 0, askTime: 0 }, flash: 0, thunderIn: 0, isNaviScared: false, dark: 0, round: null, isLogOpen: false };

function openingNear(dog) {
  if (!dog.onGround || dog.platform) return -1;
  return CLEARING.openings.findIndex((x) => Math.abs(forest.clearing * CLEARING.width + x - dog.x) < 42);
}

// A clearing is closed on both sides; the way home is one long path.
function enterSection(index, isPlacingDogs = true) {
  const { room } = place, isPath = index >= CLEARING.count;
  const left = index * CLEARING.width, right = isPath ? room.width : left + CLEARING.width;
  forest.clearing = index;
  forest.smells = CLEARING_SMELLS[index] ?? [];
  forest.known = [];
  Object.assign(room, { left: left + (isPath ? 60 : 50), right: isPath ? room.width - 60 : right - 70, viewLeft: left, viewRight: right });
  journey.people.owl = isPath ? { ...OWL_POST, height: 58 } : { x: left + CLEARING.owl.x, y: CLEARING.owl.y, height: 58 };
  game.scent.time = Infinity;
  if (!isPlacingDogs) return;
  const { laku, navi } = game.dogs;
  for (const [dog, x] of [[laku, left + 90], [navi, left + 140]]) Object.assign(dog, { x, y: room.floor, speed: 0, facing: 1, action: null, onGround: true, platform: null });
  moveCamera(Infinity);
}

function askWho() {
  forest.owl.askTime = 1.6;
  playEffect("owlMutter");
}

// ---------- the place ----------

PLACES.forest = {
  title: "THE FOREST", song: "forest",
  room: { width: 4400, height: 400, floor: 352, left: 50, right: 4340 },
  platforms: [{ left: LOG.left, right: LOG.right, top: 264, depth: 4 }, ...FALLEN_TREES.map(([left, right]) => ({ left: left - 6, right: right + 6, top: 334, depth: 2 }))],
  walls: FALLEN_TREES.flatMap(([left, right]) => [{ x: left - 10, top: 335 }, { x: right + 10, top: 335 }]),
  pits: STREAMS,
  pictures: ["forest-far", "forest", "owl", "blanket"],
  balls: [{ x: 2730, y: 258 }, { x: 1580, y: 346 }, { x: 3708, y: 346 }],
  nap: { x: 2570, name: "Under the big spruce" },
  doors: [{ x: 90, to: "street", at: 2384, label: "bus home" }, { x: 4240, to: "street", at: 2384, label: "bus home" }],
  floorColour: "#6b5230", emptyDig: "A worm. Hello.",
  prepare() {
    Object.assign(forest, { smells: [], known: [], clearing: 0, flash: 0, thunderIn: THUNDER.first, isNaviScared: false, dark: 0, round: null, isLogOpen: false });
  },
  update(seconds) {
    forest.owl.askTime = Math.max(0, forest.owl.askTime - seconds);
    forest.flash = Math.max(0, forest.flash - seconds * 1.1);
  },
  drawBack(brush, camera, width) {
    drawFarLayer(brush, "forest-far", camera, width);
    drawLayer(brush, "forest", camera, width);
  },
  drawThings(brush) {
    for (let clearing = 0; clearing < CLEARING.count; clearing++) {
      const isAsking = forest.owl.askTime > 0 && forest.clearing === clearing, isBlinking = (journey.time + clearing * 1.7) % 4.3 < 0.18;
      drawCell(brush, "owl", isAsking ? 2 : isBlinking ? 1 : 0, 48, clearing * CLEARING.width + CLEARING.owl.x, CLEARING.owl.y);
    }
    drawBlocks(brush, OWL_POST.x, OWL_POST.y - 4, [["#2c1c14", -9, 0, 18, 84], ["#8f6a4a", -8, 1, 16, 82], ["#6d4c34", 2, 1, 6, 82], ["#b08a5e", -8, 1, 16, 4]]);
    drawCell(brush, "owl", forest.owl.askTime > 0 ? 2 : journey.time % 4.3 < 0.18 ? 1 : 0, 48, OWL_POST.x, OWL_POST.y);
  },
  drawSmells() {
    const strength = scentStrength() * game.calm;
    if (strength <= 0 || !forest.smells.length) return;
    const reach = game.scent.time * SNIFF_REACH / 1.1;
    forest.smells.forEach((name, index) => {
      const x = forest.clearing * CLEARING.width + CLEARING.openings[index];
      if (Math.abs(x - game.scent.x) > reach) return;
      drawGlow(x, 290, 62, SMELLS[name].colour, 0.42 * strength);
      for (let curl = 0; curl < 3; curl++) drawScentCurl(x - 20 + curl * 20, 326 - curl % 2 * 14, SMELLS[name].colour, strength, index * 5 + curl);
    });
  },
  onSniff(dog) {
    const index = openingNear(dog), name = forest.smells[index];
    if (dog.name !== "laku" || !name) return;
    forest.known.push(index);
    sayAloud("laku", SMELLS[name].text);
  },
};

// ---------- free roaming ----------

const ROUND_SECONDS = 25;

function startRound() {
  const names = Object.keys(SMELLS).filter((name) => name !== "mustard").sort(() => Math.random() - 0.5).slice(0, 3);
  Object.assign(forest, { smells: names, known: [] });
  forest.round = { wanted: names[Math.floor(Math.random() * 3)], time: 0 };
  game.scent.time = Infinity;
  askWho();
}

function endSmellTest() {
  const { streak } = journey.activity;
  forest.round = null;
  forest.smells = [];
  finishActivity(streak, "NOSE");
}

PLACES.forest.roam = {
  stations: [{ x: 240, label: "the owl's smell test", start: () => {
    startActivity("smells", { streak: 0 });
    forest.clearing = 0;
    startRound();
  } }],
  update(seconds) {
    const { round } = forest;
    if (!round) return;
    round.time += seconds;
    if (round.time > ROUND_SECONDS || game.leader.x > CLEARING.width) endSmellTest();
  },
  skill(dog) {
    const index = openingNear(dog), { round } = forest;
    if (!round || !forest.known.includes(index)) return false;
    if (forest.smells[index] !== round.wanted) {
      say(`That was ${SMELLS[forest.smells[index]].name}!`, dog.x, 180, { hasPlate: true, life: 2 });
      endSmellTest();
      return true;
    }
    journey.activity.streak++;
    playEffect("goodCall", journey.activity.streak);
    throwBits(dog.x, 300, [GOLD, PAPER], 16, 170);
    startRound();
    return true;
  },
  goal: () => forest.round ? `WHO smells of ${SMELLS[forest.round.wanted].name}?` : null,
  hint() {
    if (!forest.round) return null;
    if (game.leader.name === "navi") return swapHint("laku");
    const index = openingNear(game.leader);
    if (forest.known.includes(index)) return { key: "E", text: "this one!" };
    return index >= 0 ? { key: "E", text: "sniff up close" } : scentStrength() > 0 ? { key: "← →", text: "go to a path" } : { key: "E", text: "sniff" };
  },
  drawPanel(right) {
    if (forest.round) drawCounter(right, `${journey.activity.streak} right  ${Math.ceil(ROUND_SECONDS - forest.round.time)} s`);
  },
};

// ---------- thunder and the dark ----------

function updateThunder(seconds) {
  const { laku, navi } = game.dogs;
  forest.thunderIn -= seconds;
  if (forest.thunderIn <= 0 && !forest.isNaviScared) {
    const [shortest, longest] = THUNDER.pause;
    forest.thunderIn = shortest + Math.random() * (longest - shortest);
    forest.flash = 1;
    game.shake = 0.5;
    playEffect("thunder");
    if (navi.onGround && !navi.platform) {
      forest.isNaviScared = true;
      startAction(navi, "sit");
      navi.speed = 0;
      sayAloud("navi", "I am not scared. YOU are scared.");
    }
  }
  if (!forest.isNaviScared) return;
  navi.lift = Math.floor(journey.time * 22) % 2;
  // nobody is left behind
  if (laku.x > navi.x + THUNDER.leash && laku.speed > 0 && laku.onGround) {
    laku.x -= laku.speed * seconds;
    laku.speed = 0;
    if (!game.speech) sayAloud("laku", "Not without the young one.");
  }
}

function calmNavi() {
  const { laku, navi } = game.dogs;
  if (!forest.isNaviScared) return;
  if (Math.abs(laku.x - navi.x) > THUNDER.calmReach) return sayAloud("navi", "What? Come CLOSER!");
  forest.isNaviScared = false;
  navi.lift = 0;
  startAction(navi, null);
  game.speech = null;
  talk([["laku", CALM_WORDS[game.refusals++ % CALM_WORDS.length]]]);
}
const CALM_WORDS = ["It is only weather.", "Stay close. I smell home.", "I am here, little one."];

// ---------- chapter 6 ----------

const isDarkScene = () => ["home", "halfway"].includes(game.save.scene);

function sniffStep(name, clearing, words) {
  const start = clearing * CLEARING.width;
  return {
    name, goal: "Laku: sniff out the right path", start: { leader: "laku", laku: { x: start + 90 }, navi: { x: start + 140 } },
    enter() { enterSection(clearing); },
    test: () => forest.isPathFound,
    done() { forest.isPathFound = false; },
    hint() {
      if (game.leader.name === "navi") return swapHint("laku");
      const index = openingNear(game.leader);
      if (forest.known.includes(index)) return { key: "E", text: "this path? or sniff on" };
      return index >= 0 ? { key: "E", text: "sniff up close" } : scentStrength() > 0 ? { key: "← →", text: "go to a path" } : { key: "E", text: "sniff" };
    },
    talk: words,
  };
}

const darkWalk = {
  goal: () => forest.isNaviScared ? "Laku: bark to calm Navi" : "Laku: lead the way home",
  mark: () => forest.isNaviScared ? { x: game.dogs.navi.x, y: 270 } : LANTERN,
  enter() {
    enterSection(3, false);
    const { laku, navi } = game.dogs;
    if (game.leader !== laku) [game.leader, game.follower] = [laku, navi];
    setHearing(true);
    forest.thunderIn = THUNDER.first;
  },
  hint() {
    const { laku, navi } = game.dogs;
    if (forest.isNaviScared) return Math.abs(laku.x - navi.x) < THUNDER.calmReach ? { key: "F", text: "bark" } : walkHint(navi.x);
    if (isBlockedAhead(laku, 1, 40)) return { key: "SPACE", text: "hop" };
    return scentStrength() > 0.4 ? { key: "→", text: "walk" } : { key: "E", text: "sniff to see" };
  },
};

CHAPTERS[6] = {
  place: "forest",
  intro: [
    ["navi", "So many logs. All suspicious."],
    ["owl", "WHO?"],
    ["navi", "That is what WE ask!"],
    ["laku", "Three paths. Sausage smells red."],
    ["laku", "Step aside. This is nose work."],
  ],
  setUp() { enterSection(0, false); },
  steps: [
    sniffStep("first", 0, [["owl", "WHO?"], ["navi", "SECURITY! And Laku."]]),
    sniffStep("second", 1, [["owl", "WHO?"], ["navi", "Stop asking!"], ["laku", "Two of them smell red. Careful."]]),
    sniffStep("third", 2, [["navi", "A LOG! A big hollow LOG!"], ["laku", "Do not arrest it. Look inside."]]),
    { name: "log", goal: "Navi: dig at the hollow log", mark: { x: LOG.digX, y: 296 }, start: { leader: "navi", navi: { x: 2540 }, laku: { x: 2490 } },
      enter() {
        enterSection(3);
        place.digSpots = [{ x: LOG.digX, dirt: "#6b5230", isDug: false }];
      },
      test: () => forest.isLogOpen,
      done() {
        forest.isLogOpen = true;
        game.finds.push({ kind: "blanket", x: LOG.digX + 134, y: 262, fall: -110, time: 0, life: 40 });
      },
      hint() {
        if (game.leader.name === "laku") return swapHint("navi");
        return digSpotNear(game.leader) ? { key: "E", text: "dig" } : walkHint(LOG.digX);
      },
      talk: [
        ["navi", "A blanket! With a NAME!"],
        ["navi", "L, O, G, A... Mister LOGA!"],
        ["laku", "It is folded. Turn it around."],
        ["navi", "No time! He sleeps here, he eats at HOME!"],
        ["laku", "It gets dark. And I smell rain."],
        ["navi", "D-dark?", "thunder"],
      ] },
    { ...darkWalk, name: "home", start: { leader: "laku", laku: { x: 2960 }, navi: { x: 2900 } },
      test: () => game.dogs.laku.x > HALFWAY && game.dogs.navi.x > HALFWAY - 100 && !forest.isNaviScared && game.dogs.laku.onGround,
      talk: [["navi", "I smell NOTHING."], ["laku", "I smell our street. And soup."]] },
    { ...darkWalk, name: "halfway", start: { leader: "laku", laku: { x: HALFWAY }, navi: { x: HALFWAY - 52 } },
      test: () => game.dogs.laku.x > 4215 && game.dogs.navi.x > 4110 && !forest.isNaviScared,
      talk: [
        ["navi", "LIGHT! We are out! You found the way!"],
        ["laku", "My eyes never see much. My nose sees all."],
        ["owl", "WHO did it?"],
        ["laku", "Finally, somebody asks! It was..."],
        ["navi", "HOME! Quick! He is in our KITCHEN!", "bark"],
        ["laku", "Even the owl asked."],
      ] },
    { ...ENDING_SCENE, goal: null, start: { leader: "laku", laku: { x: 4240 }, navi: { x: 4190 } } },
  ],
  placeChanges: {
    followTarget(dog, leader) {
      if (!isDarkScene() || dog.name !== "navi") return null;
      return forest.isNaviScared ? dog.x : leader.x - leader.facing * 52;
    },
  },
  // the blanket stays in the picture until it gets dark
  cameraTarget: () => game.save.scene === "home" && forest.dark === 0 ? { x: LOG.digX, y: place.room.floor } : null,
  refuseSwap: () => isDarkScene() ? "Too dark. Laku leads." : null,
  skill(dog) {
    const index = openingNear(dog);
    if (dog.name !== "laku" || !forest.known.includes(index)) return false;
    const isRight = forest.smells[index] === "sausage";
    fadeAndDo(() => {
      if (isRight) {
        forest.isPathFound = true;
        return;
      }
      enterSection(forest.clearing);
      askWho();
      talk([["owl", "WHO walks in circles?"], ["navi", "Not me!"], ["laku", "Labrador. We need labrador."]]);
    });
    return true;
  },
  onDug() { forest.isLogOpen = true; },
  onBark(dog) { if (dog.name === "laku") calmNavi(); },
  onSplash: (dog) => dog.name === "laku" && sayAloud("laku", "Cold. Refreshing. Again."),
  update(seconds) {
    if (isDarkScene() && !isTalking()) {
      forest.dark = Math.min(1, forest.dark + seconds / 1.6);
      if (forest.dark > 0.3) game.finds = [];
      updateThunder(seconds);
    }
    if (game.speech?.who === "owl" && game.speech.time < 0.1) askWho();
  },
  drawOver(camera) {
    if (forest.dark === 0) return;
    const { laku } = game.dogs, { scent } = game, fade = scentStrength();
    drawDarkness(camera, "6, 7, 20", (0.95 - forest.flash * 0.75) * forest.dark, [
      { x: laku.x + laku.facing * 14, y: laku.y - 28, radius: 92, strength: 0.85 },
      // every sniff shows the way for a while
      { x: scent.x, y: scent.y - 20, radius: Math.min(400, scent.time * 420 || 0), strength: 0.8 * fade },
      { x: LANTERN.x, y: LANTERN.y + 40, radius: 210 },
    ]);
  },
  drawSmells() {
    if (!isDarkScene()) return;
    const strength = scentStrength(), { laku } = game.dogs;
    if (strength > 0) drawScentTrail({ x: laku.x + laku.facing * 40, y: laku.y - 20 }, { x: laku.x + 330, y: 320 }, "255, 214, 90", 0.8 * strength);
  },
  isStylish: () => true,
  drawPhoto(width, height) {
    const corner = { x: 4170, y: 246 };
    screen.translate(-corner.x, -corner.y);
    screen.drawImage(pictures["places/forest-far"], 1500, corner.y, width, height, corner.x, corner.y, width, height);
    screen.drawImage(pictures["places/forest"], corner.x, corner.y, width, height, corner.x, corner.y, width, height);
    drawPosing("laku", 4238, 356);
    drawPosing("navi", 4286, 356);
    drawBlocks(screen, OWL_POST.x, OWL_POST.y + 36, [["#2c1c14", -9, 0, 18, 84], ["#8f6a4a", -8, 1, 16, 82], ["#6d4c34", 2, 1, 6, 82]]);
    drawCell(screen, "owl", 0, 48, OWL_POST.x, OWL_POST.y + 40);
    screen.fillStyle = "rgba(8, 10, 34, 0.3)";
    screen.fillRect(corner.x, corner.y, width, height);
  },
};

DRAW_CLUE.blanket = (brush, x, y) => {
  drawBlocks(brush, x, y, [["#2a1c26", -26, -13, 52, 26], ["#3f6fae", -25, -12, 50, 24], ["#e8d9b8", -25, -9, 50, 2], ["#e8d9b8", -25, 7, 50, 2], ["#2f5588", 19, -12, 6, 24]]);
  const letters = [["100", "100", "100", "100", "111"], ["111", "101", "101", "101", "111"], ["111", "100", "101", "101", "111"], ["111", "101", "111", "101", "101"]];
  letters.forEach((rows, letter) => rows.forEach((row, line) => [...row].forEach((dot, column) => {
    if (dot === "1") drawBlocks(brush, x, y, [["#fbf6e6", -22 + letter * 10 + column * 2, -5 + line * 2, 2, 2]]);
  })));
};
