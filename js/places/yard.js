// The yard: chapter 3, and the leaf dash of free roaming.
const YARD_PILES = [
  { x: 2260, find: "gnome", text: "A garden gnome. No alibi." },
  { x: 1850, find: "glove", text: "One glove. Suspicious." },
  { x: 1640, find: "boot", text: "A boot. It smells of feet." },
  { x: 1420, find: "football", text: "A ball! Focus, Navi." },
];
const BIG_PILE = { x: 1160, isBig: true };
const HEDGE = { x: 700, digX: 750 };
const MUD = { left: 260, right: 580 };
const NEST = { x: 110 };
const HEDGEHOG = { speed: 36, tooClose: 60, tooFast: 125, curlSeconds: 2, patience: 230, walkSeconds: 3.2, listenSeconds: 1.9, noticeAfter: 0.6 };

// It hangs over the round back.
const HEDGEHOG_BLANKET = [
  ["#2f564d", -7, -25, 14, 3], ["#2f564d", -10, -23, 20, 4], ["#2f564d", -12, -20, 24, 11],
  ["#5b9a8b", -6, -24, 12, 2], ["#5b9a8b", -9, -22, 18, 3], ["#5b9a8b", -11, -19, 22, 9],
  ["#e8d9b8", -9, -20, 18, 2], ["#e8d9b8", -11, -14, 22, 2], ["#e8d9b8", -11, -9, 2, 2], ["#e8d9b8", -5, -9, 2, 2], ["#e8d9b8", 1, -9, 2, 2], ["#e8d9b8", 7, -9, 2, 2],
];
const yard = { piles: [], hedgehog: null, logan: null, isHedgeOpen: false };

DRAW_FIND.gnome = (brush, x, y) => drawOutlined(brush, x, y, [
  ["#7a4526", -6, 7, 5, 3], ["#7a4526", 1, 7, 5, 3], ["#2f62a8", -6, -2, 12, 9], ["#5f93d8", -6, -2, 2, 9], ["#5b3216", -6, 4, 12, 2], ["#f2c230", -1, 4, 2, 2],
  ["#f0c49c", -4, -10, 8, 6], ["#2a1c26", -3, -8, 1, 2], ["#2a1c26", 2, -8, 1, 2], ["#fbf6e6", -5, -5, 10, 4], ["#fbf6e6", -3, -1, 6, 2], ["#fbf6e6", -1, 1, 2, 1], ["#e58f7a", -1, -7, 2, 3],
  ["#c9302c", -5, -13, 10, 3], ["#c9302c", -4, -16, 8, 3], ["#c9302c", -2, -19, 5, 3], ["#c9302c", 0, -21, 3, 2], ["#e8776f", -3, -15, 2, 4],
]);
DRAW_FIND.glove = (brush, x, y) => drawOutlined(brush, x, y, [
  ["#e0b32e", -7, -10, 3, 7], ["#e0b32e", -3, -12, 3, 9], ["#e0b32e", 1, -11, 3, 8], ["#e0b32e", -7, -4, 11, 8], ["#e0b32e", 5, -4, 4, 3], ["#e0b32e", 4, -1, 3, 4],
  ["#f6d667", -6, -9, 1, 5], ["#f6d667", -2, -11, 1, 7], ["#f6d667", 2, -10, 1, 6], ["#b98c1c", -7, 2, 11, 2], ["#c9434a", -7, 4, 11, 4], ["#e8777a", -7, 4, 11, 1],
]);
DRAW_FIND.boot = (brush, x, y) => drawBlocks(brush, x, y, [["#2a1c26", -8, -11, 10, 14], ["#2a1c26", -8, 1, 18, 9], ["#2f62a8", -7, -10, 8, 15], ["#2f62a8", -7, 3, 16, 4], ["#5f93d8", -6, -9, 2, 12], ["#f0ece2", -7, 7, 16, 2]]);
DRAW_FIND.football = (brush, x, y) => drawBlocks(brush, x, y, [["#2a1c26", -6, -8, 12, 16], ["#2a1c26", -8, -6, 16, 12], ["#f5f5f3", -6, -6, 12, 12], ["#f5f5f3", -7, -4, 14, 8], ["#2a1c26", -2, -3, 5, 5], ["#2a1c26", -7, -1, 2, 3], ["#2a1c26", 5, -4, 2, 3], ["#2a1c26", 0, 5, 3, 2]]);
DRAW_CLUE.receipt = (brush, x, y) => {
  drawBlocks(brush, x, y, [["#2a1c26", -14, -19, 28, 37], ["#fbf6e6", -13, -18, 26, 33], ["#fbf6e6", -13, 15, 5, 2], ["#fbf6e6", -4, 15, 6, 2], ["#fbf6e6", 7, 15, 5, 2], ["#b9ad92", -9, 6, 18, 1], ["#b9ad92", -9, 10, 13, 1]]);
  drawBlocks(brush, x, y, [["#c9302c", -8, -13, 3, 14], ["#c9302c", -8, -2, 8, 3], ["#c9302c", 2, -13, 8, 3], ["#c9302c", 2, -2, 8, 3], ["#c9302c", 2, -13, 3, 14], ["#c9302c", 7, -13, 3, 14]]);
};

// ---------- leaves ----------

function updateLeaves(seconds) {
  for (const pile of yard.piles) {
    pile.shake = Math.max(0, (pile.shake ?? 0) - seconds * 3);
    if (pile.isBurst) {
      pile.wait -= seconds;
      if (journey.isRoaming && !journey.activity && pile.wait < 0 && Object.values(game.dogs).every((dog) => Math.abs(dog.x - pile.x) > 160)) pile.isBurst = false;
      continue;
    }
    for (const dog of Object.values(game.dogs)) {
      if (Math.abs(dog.x - pile.x) > (pile.isBig ? 62 : 40) || dog.y < place.room.floor - 70 || Math.abs(dog.speed) < 40) continue;
      if (dog.isZooming && !pile.isClosed) burstPile(pile, dog);
      else if (!pile.shake) {
        pile.shake = 1;
        playEffect("rustle");
        throwBits(dog.x, place.room.floor - 24, LEAF_COLOURS, 5, 110);
        if (dog.name === "navi" && dog === game.leader && !isTalking()) say(pile.isClosed ? "Small ones first!" : "Faster!", pile.x, place.room.floor - (pile.isBig ? 128 : 96), { hasPlate: true });
      }
    }
  }
}
const LEAF_COLOURS = ["#b9851e", "#d9a520", "#f0c93f", "#c7672a", "#a8431f"];

function burstPile(pile, dog) {
  Object.assign(pile, { isBurst: true, wait: 14 });
  playEffect("rustle");
  playEffect("goodCall", yard.piles.filter(({ isBurst }) => isBurst).length);
  throwBits(pile.x, place.room.floor - 30, LEAF_COLOURS, pile.isBig ? 90 : 52, pile.isBig ? 420 : 340);
  game.shake = 0.15;
  if (pile.find && !journey.activity) {
    game.finds.push({ kind: pile.find, x: pile.x, y: place.room.floor - 34, fall: -240, time: 0, life: 2.2 });
    say(pile.text, pile.x, place.room.floor - 112, { life: 2.2, hasPlate: true });
  }
  callRule("onBurst", pile, dog);
}

function burstCount() {
  return yard.piles.filter((pile) => pile.isBurst && !pile.isBig).length;
}

// ---------- the hedgehog ----------

function updateHedgehog(seconds) {
  const { hedgehog } = yard;
  if (!hedgehog || hedgehog.isGone) return;
  hedgehog.curled -= seconds;
  if (hedgehog.isLeaving) {
    if (hedgehog.curled > 0) return;
    hedgehog.x -= HEDGEHOG.speed * seconds;
    hedgehog.distance += HEDGEHOG.speed * seconds;
    hedgehog.isGone = hedgehog.x < -40;
    return;
  }
  const dogs = Object.values(game.dogs);
  const isScared = dogs.some((dog) => {
    const distance = Math.abs(dog.x - hedgehog.x);
    return distance < HEDGEHOG.tooClose || dog === game.leader && Math.abs(dog.speed) > (isListening() ? 20 : HEDGEHOG.tooFast) && distance < 260;
  });
  if (isScared) curlUp();
  hedgehog.isWaiting = game.dogs.laku.x - hedgehog.x > HEDGEHOG.patience;
  if (hedgehog.curled > 0 || hedgehog.isWaiting || hedgehog.isResting || isTalking()) {
    hedgehog.walked = 0;
    return;
  }
  // now and then it stops, turns around and listens
  hedgehog.walked += seconds;
  if (hedgehog.walked > HEDGEHOG.walkSeconds) {
    if (hedgehog.facing < 0) say("?", hedgehog.x, hedgehog.y - 44, { colour: GOLD, size: 2, life: HEDGEHOG.listenSeconds });
    hedgehog.facing = 1;
    if (hedgehog.walked < HEDGEHOG.walkSeconds + HEDGEHOG.listenSeconds) return;
    hedgehog.walked = 0;
  }
  hedgehog.facing = -1;
  hedgehog.x += hedgehog.facing * HEDGEHOG.speed * seconds;
  hedgehog.distance += HEDGEHOG.speed * seconds;
}

function isListening() {
  return yard.hedgehog.walked > HEDGEHOG.walkSeconds + HEDGEHOG.noticeAfter;
}

function curlUp() {
  const { hedgehog } = yard;
  if (hedgehog.curled <= 0) {
    playEffect("hedgehogMutter");
    if (!isTalking()) say("!", hedgehog.x, hedgehog.y - 44, { colour: GOLD, size: 2, life: 0.8 });
  }
  hedgehog.curled = HEDGEHOG.curlSeconds;
}

function putHedgehog(x, details = {}) {
  yard.hedgehog = { x, y: place.room.floor, height: 32, facing: -1, distance: 0, curled: 0, walked: 0, ...details };
  journey.people.hedgehog = yard.hedgehog;
}

function openHedge() {
  yard.isHedgeOpen = true;
  place.walls[0].isOpen = true;
}

// ---------- the place ----------

PLACES.yard = {
  title: "THE YARD", song: "yard",
  room: { width: 2700, height: 400, floor: 352, left: 40, right: 2660 },
  platforms: [{ left: 1732, right: 1788, top: 314 }, { left: 1398, right: 1520, top: 288, depth: 4 }],
  walls: [{ x: HEDGE.x, top: -999 }],
  pictures: ["yard-far", "yard", "hedge-hole", "leaf-piles", "hedgehog"],
  balls: [{ x: 1460, y: 282 }, { x: 1760, y: 308 }, { x: 55, y: 346 }],
  nap: { x: 2600, name: "Terrace in the sun" },
  doors: [{ x: 2497, to: "kitchen", at: 100, label: "to the kitchen" }],
  floorColour: "#6f8240", emptyDig: "Nothing here.",
  prepare() {
    yard.piles = [...YARD_PILES, BIG_PILE].map((pile) => ({ ...pile, isBurst: false }));
    Object.assign(yard, { hedgehog: null, isHedgeOpen: false, isNestFound: false, logan: null });
  },
  update(seconds) {
    updateLeaves(seconds);
    updateHedgehog(seconds);
    for (const dog of Object.values(game.dogs)) {
      if (dog.isMuddy || dog.y < place.room.floor || dog.x < MUD.left || dog.x > MUD.right) continue;
      dog.isMuddy = true;
      playEffect("splash");
      throwBits(dog.x, place.room.floor, ["#4a3020", "#7a5539"], 18, 160);
      say(dog.name === "navi" ? "MUD!" : "Ah. Mud.", dog.x, dog.y - 84, { hasPlate: true, life: 1.6 });
    }
  },
  friends: () => yard.logan ? [yard.logan] : [],
  onBark(dog) {
    if (yard.hedgehog && !yard.hedgehog.isGone && Math.abs(yard.hedgehog.x - dog.x) < 420) curlUp();
  },
  drawBack(brush, camera, width) {
    drawFarLayer(brush, "yard-far", camera, width);
    drawLayer(brush, "yard", camera, width);
    if (yard.isHedgeOpen) brush.drawImage(pictures["places/hedge-hole"], HEDGE.x - 60, place.room.floor - 76);
  },
  drawThings(brush) {
    const { floor } = place.room;
    if (yard.logan) drawLogan(brush, yard.logan);
    for (const pile of yard.piles) {
      const sway = pile.shake ? Math.round(Math.sin(pile.shake * 30) * 2) : 0;
      drawCell(brush, "leaf-piles", pile.isBurst ? 1 : pile.isBig ? 2 : 0, 190, pile.x + sway, floor + 8);
    }
    const { hedgehog } = yard;
    if (!hedgehog || hedgehog.isGone) return;
    drawBlocks(brush, hedgehog.x, floor, [["rgba(30, 24, 14, 0.35)", -15, -1, 30, 3]]);
    const turn = hedgehog.facing;
    if (hedgehog.hasPaper) drawBlocks(brush, hedgehog.x - turn * 6, floor - 24, [["#2a1c26", -5, -6, 11, 11], ["#fbf6e6", -4, -5, 9, 9], ["#c9302c", -2, -3, 2, 5], ["#b9ad92", 1, -2, 3, 1]]);
    const frame = hedgehog.isResting && hedgehog.curled <= 0 ? 5 : hedgehog.curled > 0 ? 4 : hedgehog.isWaiting ? 0 : Math.floor(hedgehog.distance / 4) % 4;
    drawCell(brush, "hedgehog", frame, 40, hedgehog.x, floor + 1, hedgehog.facing);
    // its own blanket, once it has one
    if (journey.isRoaming && game.save.cases.blanket === "solved" && hedgehog.curled <= 0) drawBlocks(brush, hedgehog.x - turn * 3, floor, HEDGEHOG_BLANKET);
  },
  roam: {
    stations: [{ x: 2340, label: "leaf dash", start: () => {
      for (const pile of yard.piles) pile.isBurst = false;
      startActivity("leaves");
    } }],
    setUp() {
      openHedge();
      putHedgehog(110, { isResting: true, facing: 1 });
    },
    update(seconds) {
      const { activity } = journey;
      if (!activity) return;
      activity.time += seconds;
      if (yard.piles.every((pile) => pile.isBurst)) finishActivity(Math.round(activity.time * 10) / 10, "LEAF DASH");
      else if (activity.time > 60) finishActivity(60, "SLOW LEAVES");
    },
    goal: () => journey.activity ? "Burst all five piles, fast!" : null,
    mark: () => journey.activity ? closestPileMark() : null,
    dogLook: (dog) => dog.isMuddy ? "muddy" : null,
    printColour: (dog) => dog.isMuddy ? "rgba(74, 48, 32, 0.75)" : null,
    hint: () => journey.activity && game.leader.name === "laku" ? swapHint("navi") : null,
    drawPanel(right) {
      if (journey.activity) drawCounter(right, `${journey.activity.time.toFixed(1)} s`);
    },
  },
};

function closestPileMark() {
  const waiting = yard.piles.filter((pile) => !pile.isBurst && !pile.isClosed);
  const [pile] = waiting.sort((first, second) => Math.abs(first.x - game.leader.x) - Math.abs(second.x - game.leader.x));
  return pile ? { x: pile.x, y: pile.isBig ? 238 : 270 } : null;
}

// ---------- chapter 3 ----------

CHAPTERS[3] = {
  place: "yard",
  intro: [
    ["navi", "L is for LEAVES. Search them all!"],
    ["logan", "Good luck. There are many."],
    ["laku", "It is not the leaves."],
    ["navi", "I run THROUGH them. Fast!", "bark"],
  ],
  setUp() {
    yard.logan = makeLogan(2405);
    journey.people.logan = yard.logan;
    // the voice comes from the house
    journey.people.human = { x: 2497, y: place.room.floor, height: 100 };
    yard.piles.at(-1).isClosed = true;
  },
  steps: [
    { name: "leaves", goal: () => `Navi: run through the leaves ${burstCount()}/4`, mark: closestPileMark, start: { leader: "navi", navi: { x: 2500, facing: -1 }, laku: { x: 2570, facing: -1 } },
      test: () => burstCount() === 4,
      done() {
        yard.piles.forEach((pile) => { if (!pile.isBig) pile.isBurst = true; });
        yard.piles.at(-1).isClosed = false;
      },
      hint() {
        if (game.leader.name === "laku") return swapHint("navi");
        return burstCount() ? null : { key: "←", text: "hold to run fast" };
      },
      talk: [["navi", "No sausage. No L."], ["laku", "One pile is snoring."], ["navi", "The BIG one!"]] },
    { name: "big", goal: "Navi: burst the big pile", mark: { x: BIG_PILE.x, y: 238 }, start: { leader: "navi", navi: { x: 1460, facing: -1 }, laku: { x: 1520, facing: -1 } },
      test: () => yard.piles.at(-1).isBurst,
      done() {
        yard.piles.at(-1).isBurst = true;
        putHedgehog(BIG_PILE.x - 40, { hasPaper: true });
        // the old dog has caught up in the meantime
        const { laku } = game.dogs;
        if (laku.x > BIG_PILE.x + 300) Object.assign(laku, { x: BIG_PILE.x + 300, y: place.room.floor, platform: null });
      },
      hint: () => game.leader.name === "laku" ? swapHint("navi") : null,
      talk: [["navi", "A THIEF! With NEEDLES!", "bark"], ["laku", "That is a hedgehog."], ["hedgehog", "Snff."], ["laku", "It carries paper that smells of sausage."], ["laku", "Follow me. Slowly. I am good at slowly."]] },
    { name: "follow", goal: "Laku: follow, not too close", mark: () => ({ x: yard.hedgehog.x, y: 300 }), start: { leader: "laku", laku: { x: 1260, facing: -1 }, navi: { x: 1320, facing: -1 } },
      enter() { yard.hedgehog.curled = HEDGEHOG.curlSeconds; },
      test: () => yard.hedgehog.x < HEDGE.x + 6,
      done() { yard.hedgehog.isGone = true; },
      hint() {
        if (game.leader.name === "navi") return swapHint("laku");
        const isAhead = game.leader.x < yard.hedgehog.x + 20;
        if (isAhead) return { key: "→", text: "go behind it" };
        if (yard.hedgehog.walked > HEDGEHOG.walkSeconds) return { key: "!", text: "stand still" };
        return yard.hedgehog.curled > 0 ? { key: "→", text: "give it space" } : yard.hedgehog.isWaiting ? { key: "←", text: "walk" } : null;
      },
      talk: [["navi", "It went through the hedge!"], ["laku", "I am too old for hedges."], ["navi", "I am SECURITY. I dig."]] },
    { name: "dig", goal: "Navi: dig under the hedge", mark: { x: HEDGE.digX, y: 300 }, start: { leader: "navi", navi: { x: 840, facing: -1 }, laku: { x: 900, facing: -1 } },
      enter() { place.digSpots = [{ x: HEDGE.digX, dirt: "#4a3020", isDug: false }]; },
      test: () => yard.isHedgeOpen,
      done: openHedge,
      hint() {
        if (game.leader.name === "laku") return swapHint("navi");
        return digSpotNear(game.leader) ? { key: "E", text: "dig" } : { key: game.leader.x > HEDGE.digX ? "←" : "→", text: "to the hedge" };
      },
      talk: [["navi", "Tunnel! After you, sir."], ["laku", "The neighbour has mud. Lovely."]] },
    { name: "nest", goal: "Laku: sniff the garden", mark: { x: NEST.x, y: 296 }, start: { leader: "laku", laku: { x: 770, facing: -1 }, navi: { x: 820, facing: -1 } },
      enter() { putHedgehog(NEST.x - 26, { isResting: true, facing: 1 }); },
      test: () => yard.isNestFound,
      done() { game.finds.push({ kind: "receipt", x: game.dogs.laku.x - 74, y: 250, fall: -150, time: 0, life: 40 }); },
      hint() {
        if (game.leader.name === "navi") return swapHint("laku");
        return Math.abs(game.leader.x - NEST.x) < 260 ? { key: "E", text: "sniff" } : { key: "←", text: game.leader.x > HEDGE.x ? "through the hedge" : "further" };
      },
      talk: [
        ["navi", "Paper! From the butcher!"],
        ["laku", "One sausage. Paid by L, O..."],
        ["navi", "The rest is eaten. L O... LO..."],
        ["navi", "LOTION! The thief is CLEAN!"],
        ["laku", "It is not lotion."],
        ["human", "Laku? Navi? Why are you BROWN?"],
        ["navi", "Uh-oh."],
        ["laku", "Nobody ever asks me."],
      ] },
    { ...ENDING_SCENE, goal: null, start: { leader: "navi", navi: { x: 260, facing: -1 }, laku: { x: 320, facing: -1 } } },
  ],
  refuseSwap: () => null,
  onSniff(dog) {
    if (game.save.scene === "nest" && dog.name === "laku" && Math.abs(dog.x - NEST.x) < 260) yard.isNestFound = true;
  },
  onDug: openHedge,
  // he stops to stare at what he found
  onBurst(pile, dog) {
    if (pile.isBig) Object.assign(dog, { speed: 0, runTime: 0 });
  },
  // everybody stays behind the old dog while he follows the hedgehog
  placeChanges: { followTarget: (dog, leader) => game.save.scene === "follow" && dog.name === "navi" ? leader.x + 70 : null },
  dogLook: (dog) => dog.isMuddy ? "muddy" : null,
  printColour: (dog) => dog.isMuddy ? "rgba(74, 48, 32, 0.75)" : null,
  drawSmells() {
    const strength = scentStrength() * game.calm;
    if (strength <= 0 || !["follow", "nest"].includes(game.save.scene)) return;
    const { laku } = game.dogs, goal = game.save.scene === "nest" ? { x: NEST.x, y: 336 } : { x: yard.hedgehog.x, y: 336 };
    drawScentTrail({ x: laku.x + laku.facing * 40, y: laku.y - 20 }, goal, "255, 110, 90", 0.95 * strength);
    drawScentCurl(goal.x, goal.y, "255, 110, 90", strength, 2);
  },
  drawPhoto(width, height) {
    const corner = { x: 190, y: 246 };
    screen.translate(-corner.x, -corner.y);
    screen.fillStyle = "#3d5e33";
    screen.fillRect(corner.x, corner.y, width, height);
    screen.drawImage(pictures["places/yard"], corner.x, corner.y, width, height, corner.x, corner.y, width, height);
    drawCell(screen, "leaf-piles", 0, 190, corner.x + 130, 368);
    drawPosing("laku", corner.x + 56, 356, "muddy");
    drawPosing("navi", corner.x + 108, 356, "muddy");
    drawCell(screen, "hedgehog", 0, 40, corner.x + 162, 360, -1);
  },
};
