// The groomer: chapter 5, and the photo shoot of free roaming.
const PEDALS = [{ x: 440, dryers: [0] }, { x: 790, dryers: [1] }, { x: 1204, dryers: [2, 3, 4] }];
// hover: how high a small dog floats.
const DRYERS = [{ x: 612, hover: 168 }, { x: 908, hover: 140 }, { x: 1360, hover: 214 }, { x: 1500, hover: 214 }, { x: 1640, hover: 214 }];
const DRYER_REACH = 46;
const POOL = { left: 1294, right: 1706 };
const CABINET_X = 1012;
const BUTTONS = [{ x: 1130 }, { x: 1872 }];
const BOW_TIES = { blue: { x: 790, y: 172, colour: "#2b86d9", dark: "#174a7c" }, red: { x: 1803, y: 268, colour: "#d9353a", dark: "#7c1a1e" } };
const PHOTO_WALL = { left: 1925, right: 2120 };
const SNORE = { length: 3.4, first: [0, 1.95], second: [1.45, 3.4] };

const salon = { pedal: null, snore: 0, bowTies: [], isDoorOpen: false, isPoolClosed: false, shoot: null, flight: 0, bestFlight: 0 };

// The dryers run as long as somebody heavy sleeps on the pedal.
function updateDryers(seconds) {
  const { laku, navi } = game.dogs;
  const pedal = PEDALS.find(({ x }) => laku.action === "sleep" && Math.abs(laku.x - x) < 52) ?? null;
  if (pedal !== salon.pedal) {
    salon.pedal = pedal;
    salon.snore = 0;
    playEffect("choose");
  }
  const before = salon.snore;
  salon.snore = pedal ? (salon.snore + seconds) % SNORE.length : 0;
  if (pedal && (salon.snore < before || before < SNORE.second[0] && salon.snore >= SNORE.second[0])) {
    playEffect("snore");
    playEffect("blow");
  }
  for (const dryer of DRYERS) {
    if (!isBlowing(dryer)) continue;
    if (Math.random() < seconds * 26) blowBit(dryer);
    if (Math.abs(navi.x - dryer.x) < DRYER_REACH && navi.y > dryer.hover - 40) liftDog(navi, dryer);
  }
  const isFlying = !navi.onGround;
  salon.flight = isFlying ? salon.flight + seconds : 0;
  if (isFlying) salon.bestFlight = Math.max(salon.bestFlight, salon.flight);
}

function isBlowing(dryer) {
  const index = DRYERS.indexOf(dryer), { pedal, snore } = salon;
  if (!pedal?.dryers.includes(index)) return false;
  if (pedal.dryers.length === 1) return true;
  // three dryers take turns in the rhythm of the snoring
  const isSecond = index === pedal.dryers[1], [start, end] = isSecond ? SNORE.second : SNORE.first;
  return snore >= start && snore < end || !isSecond && snore > SNORE.length - 0.25;
}

function liftDog(dog, { hover }) {
  if (dog.onGround) {
    playEffect("jump");
    if (dog.action !== "bark") dog.action = null;
  }
  const goal = hover + Math.sin(journey.time * 5) * 4;
  Object.assign(dog, { onGround: false, platform: null, isRising: false, airTime: 1, fall: Math.max(-300, Math.min(180, (goal - dog.y) * 7)) });
}

function blowBit({ x }) {
  const colours = ["#ffffff", "#f6b9cf", "#dff1f4"];
  game.bits.push({ x: x + (Math.random() - 0.5) * 60, y: place.room.floor - 26, size: 1 + Math.floor(Math.random() * 2), colour: colours[Math.floor(Math.random() * 3)], time: 1.1, speed: 0, fall: -420 });
}

function collectBowTies() {
  const { navi } = game.dogs;
  for (const [name, { x, y }] of Object.entries(BOW_TIES)) {
    if (journey.isRoaming || salon.bowTies.includes(name) || Math.abs(navi.x - x) > 32 || Math.abs(navi.y - 24 - y) > 44) continue;
    salon.bowTies.push(name);
    playEffect("finish");
    throwBits(x, y, [BOW_TIES[name].colour, GOLD, PAPER], 24, 190);
    say(name === "blue" ? "A BLUE BOW TIE!" : "A RED BOW TIE!", x, y - 52, { colour: GOLD, hasPlate: true, life: 2 });
  }
}

function pressButton(dog) {
  const index = BUTTONS.findIndex(({ x }) => Math.abs(x - dog.x) < 62);
  if (index < 0 || dog.y !== place.room.floor) return;
  if (index === 0 ? salon.isDoorOpen : salon.isPoolClosed && !journey.isRoaming) return;
  playEffect("creak");
  game.shake = 0.2;
  if (index === 0) openSalonDoor();
  else if (salon.isPoolClosed) openPool();
  else closePool();
}

function openSalonDoor() {
  salon.isDoorOpen = true;
  place.walls[0].isOpen = true;
}

function openPool() {
  salon.isPoolClosed = false;
  place.pits = [POOL];
}

function closePool() {
  salon.isPoolClosed = true;
  place.pits = [];
}

// ---------- the photo shoot ----------

const POSES = {
  paw: { key: "1", text: "NAVI: PAW", test: () => game.dogs.navi.action === "paw" },
  speak: { key: "2", text: "NAVI: SPEAK", test: () => game.dogs.navi.action === "speak" },
  bark: { key: "F", text: "ANYONE: BARK", test: () => Object.values(game.dogs).some((dog) => dog.action === "bark") },
  sit: { key: "↓", text: "NAVI SITS", dog: "navi", test: () => game.dogs.navi.action === "sit" },
  nap: { key: "↓", text: "LAKU NAPS", dog: "laku", test: () => game.dogs.laku.action === "sleep" },
};
const POSE_NAMES = Object.keys(POSES);

function areAtPhotoWall() {
  return Object.values(game.dogs).every((dog) => dog.x > PHOTO_WALL.left && dog.x < PHOTO_WALL.right && dog.onGround);
}

// The photographer waits until everybody is back.
function isModelMissing() {
  return Object.values(game.dogs).some((dog) => dog.x < PHOTO_WALL.left - 100);
}

function startShoot(poses) {
  salon.shoot = { poses, index: 0, good: 0, missed: 0, time: 0, wait: 1.2, flash: 0, isOver: false };
  announce("SMILE!", "Do the pose in time", 1.1);
}

function poseSeconds(shoot) {
  const pose = POSES[shoot.poses[shoot.index]];
  return (pose.dog && pose.dog !== game.leader.name || !pose.dog && game.leader.name === "laku" && pose.key !== "F" ? 5.2 : 3.4) * Math.max(0.5, 1 - shoot.index * 0.03);
}

function updateShoot(seconds) {
  const { shoot } = salon;
  if (!shoot || shoot.isOver) return;
  shoot.flash = Math.max(0, shoot.flash - seconds * 3);
  if (isModelMissing()) {
    if (shoot.isEndless) shoot.isOver = true;
    return;
  }
  if (shoot.wait > 0) {
    shoot.wait -= seconds;
    if (shoot.wait <= 0) {
      shoot.time = 0;
      shoot.limit = poseSeconds(shoot);
      // a pose has to be done again, holding still is not enough
      for (const dog of Object.values(game.dogs)) if (dog.action === "sit" || dog.action === "sleep") startAction(dog, null);
    }
    return;
  }
  shoot.time += seconds;
  const isDone = POSES[shoot.poses[shoot.index]].test();
  if (!isDone && shoot.time < shoot.limit) return;
  if (isDone) shoot.good++;
  else shoot.missed++;
  shoot.flash = isDone ? 1 : 0;
  playEffect(isDone ? "shutter" : "nothing");
  say(isDone ? "CLICK!" : "Blurry.", 2024, 214, { size: 2, colour: isDone ? GOLD : PAPER });
  shoot.wait = 0.95;
  shoot.index++;
  if (!shoot.isEndless && shoot.index >= shoot.poses.length || shoot.missed >= 3 && shoot.isEndless) shoot.isOver = true;
  else if (shoot.isEndless) shoot.poses.push(randomPose(shoot.poses.at(-1)));
}

function randomPose(previous) {
  const others = POSE_NAMES.filter((name) => name !== previous);
  return others[Math.floor(Math.random() * others.length)];
}

function drawPose() {
  const { shoot } = salon;
  if (!shoot || shoot.isOver) return;
  if (shoot.flash > 0) {
    screen.fillStyle = `rgba(255, 255, 255, ${shoot.flash * 0.7})`;
    screen.fillRect(0, 0, view.width, view.height);
  }
  if (shoot.wait > 0 || isModelMissing()) return;
  const { key, text } = POSES[shoot.poses[shoot.index]], middle = view.width / 2;
  drawKeyHint(key, text, middle, 70);
  drawPanel(Math.round(middle) - 60, 95, 120, 8, INK);
  screen.fillStyle = shoot.time > shoot.limit * 0.7 ? "#f08a92" : GOLD;
  screen.fillRect(Math.round(middle) - 58, 97, Math.round(116 * (1 - shoot.time / shoot.limit)), 4);
}

// ---------- the place ----------

function drawBowTie(brush, x, y, { colour, dark }) {
  const blocks = [];
  // two wings that grow outwards, and a knot
  for (let column = 3; column < 14; column++) {
    const half = Math.round(2.5 + column * 0.42) - (column === 13 ? 1 : 0);
    for (const left of [-column - 1, column]) blocks.push([dark, left, -half - 1, 1, half * 2 + 2], [colour, left, -half, 1, half * 2], [dark, left, 0, 1, column < 9 ? 1 : 0]);
  }
  blocks.push([dark, -15, -7, 1, 14], [dark, 14, -7, 1, 14], [dark, -4, -5, 8, 10], [colour, -3, -4, 6, 8], ["rgba(255, 255, 255, 0.5)", -2, -3, 2, 3], ["rgba(255, 255, 255, 0.35)", -11, -5, 4, 1], ["rgba(255, 255, 255, 0.35)", 7, -5, 4, 1]);
  drawBlocks(brush, x, y, blocks);
}

PLACES.groomer = {
  title: "THE GROOMER", song: "waltz",
  room: { width: 2200, height: 400, floor: 352, left: 44, right: 2076 },
  platforms: [{ left: 690, right: 850, top: 190, depth: 3 }, { left: 978, right: 1046, top: 158, depth: 3 }, { left: 1766, right: 1840, top: 287, depth: 3 }],
  walls: [{ x: CABINET_X, top: 164 }],
  pits: [POOL],
  pictures: ["salon", "salon-door", "dryer", "pedal", "camera"],
  balls: [{ x: 712, y: 184 }, { x: 1012, y: 152 }, { x: 1803, y: 281 }],
  nap: { x: 2024, name: "The famous photo wall" },
  doors: [{ x: 102, to: "street", at: 2126, label: "bus home" }],
  floorColour: "#e2efea", emptyDig: "Tiles. No.",
  prepare() {
    Object.assign(salon, { pedal: null, snore: 0, bowTies: [], isDoorOpen: false, isPoolClosed: false, shoot: null, flight: 0, bestFlight: 0 });
  },
  update(seconds) {
    updateDryers(seconds);
    collectBowTies();
    updateShoot(seconds);
  },
  onTrick(dog, name) {
    if (name === "paw") pressButton(dog);
  },
  drawBack(brush, camera, width) {
    drawLayer(brush, "salon", camera, width);
    const { floor } = place.room;
    if (salon.isDoorOpen) brush.drawImage(pictures["places/salon-door"], 982, 276);
    if (salon.isPoolClosed) {
      brush.fillStyle = "#c98343";
      brush.fillRect(POOL.left - 6, 334, POOL.right - POOL.left + 12, 66);
      for (let edge = POOL.left - 6; edge < POOL.right; edge += 42) drawBlocks(brush, edge, 334, [["#8a5a24", 0, 0, 2, 66], ["#e0a05a", 2, 0, 38, 2]]);
    }
    BUTTONS.forEach(({ x }, index) => {
      const isPressed = index === 0 ? salon.isDoorOpen : salon.isPoolClosed;
      drawBlocks(brush, x, 300, [["#4d535c", -13, -13, 26, 26], ["#cfd4dc", -12, -12, 24, 24], ["#5c2210", -8, -8, 16, 16], [isPressed ? "#5b9a4b" : "#d9353a", -7, isPressed ? -5 : -7, 14, 13], ["rgba(255, 255, 255, 0.5)", -5, isPressed ? -4 : -6, 6, 2]]);
    });
    DRYERS.forEach((dryer, index) => {
      if (index > 1 && salon.isPoolClosed) return;
      const isOn = isBlowing(dryer);
      drawCell(brush, "dryer", isOn ? 1 : 0, 84, dryer.x, index > 1 ? floor + 20 : floor - 2);
      if (isOn) drawWind(brush, dryer);
    });
    for (const pedal of PEDALS) drawCell(brush, "pedal", salon.pedal === pedal ? 1 : 0, 110, pedal.x, floor + 8);
    for (const [name, spot] of Object.entries(BOW_TIES)) {
      if (salon.bowTies.includes(name) || journey.isRoaming) continue;
      const y = spot.y + Math.sin(journey.time * 3) * 3;
      drawBowTie(brush, spot.x, y, spot);
      drawSparkle(brush, spot.x + 14, y - 12, journey.time);
    }
  },
  drawFront(brush) {
    drawCell(brush, "camera", 0, 90, 2158, place.room.floor + 26);
  },
};

function drawWind(brush, { x, hover }) {
  const { floor } = place.room;
  for (let streak = 0; streak < 14; streak++) {
    const rise = (journey.time * 330 + streak * 67) % (floor - hover + 30);
    brush.fillStyle = `rgba(255, 255, 255, ${0.6 * (1 - rise / (floor - hover + 40))})`;
    brush.fillRect(snap(x - 34 + streak * 29 % 68), snap(floor - 24 - rise), 2, 14);
  }
}

// ---------- free roaming ----------

PLACES.groomer.roam = {
  setUp() {
    openSalonDoor();
    closePool();
  },
  stations: [{ x: 1930, label: "photo shoot", start: (dog) => {
    if (isModelMissing()) return say("Both dogs, please!", dog.x, dog.y - 90, { hasPlate: true, life: 1.8 });
    startActivity("photos");
    startShoot([randomPose()]);
    salon.shoot.isEndless = true;
  } }],
  update() {
    const { activity } = journey, { navi } = game.dogs;
    if (activity && salon.shoot?.isOver) {
      const { good } = salon.shoot;
      salon.shoot = null;
      finishActivity(good, "PHOTOS");
    }
    if (!activity && navi.onGround && salon.bestFlight > 2) {
      const seconds = Math.round(salon.bestFlight * 10) / 10;
      announceResult("flight", seconds, "FLIGHT");
    }
    if (navi.onGround) salon.bestFlight = 0;
  },
  onSplash: (dog) => say("SPLASH!", dog.x, 250, { size: 2 }),
  goal: () => journey.activity ? "Do every pose. Three misses end it." : null,
  hint() {
    if (journey.activity || salon.pedal) return null;
    const { leader } = game;
    if (leader.name === "navi" && Math.abs(leader.x - BUTTONS[1].x) < 30) return { key: "1", text: salon.isPoolClosed ? "open the pool" : "close the pool" };
    return leader.name === "laku" && PEDALS.some(({ x }) => Math.abs(x - leader.x) < 52) ? { key: "↓", text: "nap on the pedal" } : null;
  },
  drawOver: drawPose,
  drawPanel(right) {
    if (salon.shoot) drawCounter(right, `${salon.shoot.good} photos`);
  },
};

// ---------- chapter 5 ----------

// Which button helps to get the old dog onto a pedal and the young one into the air.
function pedalHint(pedal, flyText) {
  const { leader } = game;
  if (salon.pedal === pedal) return leader.name === "laku" ? swapHint("navi") : { key: "→", text: flyText };
  if (leader.name === "navi") return swapHint("laku");
  return Math.abs(leader.x - pedal.x) < 46 ? { key: "↓", text: "nap on the pedal" } : walkHint(pedal.x);
}

const isAsleepOn = (pedal) => salon.pedal === pedal;

CHAPTERS[5] = {
  place: "groomer",
  intro: [
    ["navi", "The groomer is out for lunch!"],
    ["navi", "We go UNDERCOVER. As handsome dogs."],
    ["laku", "I am always handsome."],
    ["navi", "We need BOW TIES. Two."],
    ["laku", "I see a yellow bed. Good bed."],
  ],
  steps: [
    { name: "blue", goal: "Get the blue bow tie", mark: () => isAsleepOn(PEDALS[0]) ? { x: BOW_TIES.blue.x, y: BOW_TIES.blue.y - 26 } : { x: PEDALS[0].x, y: 318 }, start: { leader: "laku", laku: { x: 290 }, navi: { x: 230 } },
      test: () => salon.bowTies.includes("blue"),
      done() { if (!salon.bowTies.includes("blue")) salon.bowTies.push("blue"); },
      hint: () => pedalHint(PEDALS[0], "into the wind"),
      talk: [["navi", "I can FLY!"], ["laku", "I can sleep. We are a team."]] },
    { name: "door", goal: "Fly over the cabinet", mark: () => isAsleepOn(PEDALS[1]) ? game.dogs.navi.x > CABINET_X ? { x: BUTTONS[0].x, y: 276 } : { x: CABINET_X, y: 138 } : { x: PEDALS[1].x, y: 318 }, start: { leader: "laku", laku: { x: 640 }, navi: { x: 700 } },
      test: () => salon.isDoorOpen,
      done: openSalonDoor,
      hint() {
        if (game.leader.name === "navi" && game.leader.x > CABINET_X + 20) return Math.abs(game.leader.x - BUTTONS[0].x) < 62 ? { key: "1", text: "paw on the button" } : walkHint(BUTTONS[0].x);
        return pedalHint(PEDALS[1], "wind, then cabinet");
      },
      talk: [["navi", "The door is open! Come, Laku!"], ["laku", "Another bed? I like it here."]] },
    { name: "red", goal: "Get the red bow tie", mark: () => isAsleepOn(PEDALS[2]) ? { x: BOW_TIES.red.x, y: 240 } : { x: PEDALS[2].x, y: 318 }, start: { leader: "laku", laku: { x: 1090 }, navi: { x: 1130 } },
      test: () => salon.bowTies.includes("red"),
      done() { if (!salon.bowTies.includes("red")) salon.bowTies.push("red"); },
      hint: () => pedalHint(PEDALS[2], "fly when it snores"),
      talk: [["navi", "Got it! But Laku cannot fly."], ["laku", "And I do not swim today."]] },
    { name: "pool", goal: "Navi: find a way for Laku", mark: { x: BUTTONS[1].x, y: 276 }, start: { leader: "navi", navi: { x: 1760 }, laku: { x: PEDALS[2].x, action: "sleep" } },
      test: () => salon.isPoolClosed,
      done: closePool,
      hint() {
        if (game.dogs.navi.x < POOL.right) return pedalHint(PEDALS[2], "fly when it snores");
        if (game.leader.name === "laku") return swapHint("navi");
        return Math.abs(game.leader.x - BUTTONS[1].x) < 62 ? { key: "1", text: "paw on the button" } : walkHint(BUTTONS[1].x);
      },
      talk: [["laku", "Service. Finally."], ["navi", "Now a PHOTO. Nobody will suspect us!"]] },
    { name: "photo", goal: () => salon.shoot && isModelMissing() ? "Back to the photo wall" : salon.shoot ? `Do the poses ${salon.shoot.good}/${salon.shoot.poses.length}` : "Bring both to the photo wall", mark: () => salon.shoot && !isModelMissing() ? null : { x: 2024, y: 250 }, start: { leader: "navi", navi: { x: 1790 }, laku: { x: 1740 } },
      enter() { salon.shoot = null; },
      test: () => salon.shoot?.isOver && salon.shoot.wait <= 0.95 && salon.shoot.good >= 4,
      hint() {
        const { laku } = game.dogs;
        if (salon.shoot || areAtPhotoWall()) return null;
        return laku.action === "sleep" && laku.x < 1500 ? game.leader === laku ? walkHint(2024) : swapHint("laku") : walkHint(2024);
      },
      done() { game.finds.push({ kind: "list", x: 1796, y: 250, fall: -110, time: 0, life: 30 }); },
      talk: [
        ["navi", "We are BEAUTIFUL!"],
        ["laku", "Something fell off the wall."],
        ["navi", "The groomer's list! Friday: L, O, G!"],
        ["navi", "A LOG! The thief is a LOG!"],
        ["laku", "It is not a log."],
        ["navi", "Logs live in the FOREST!", "bark"],
        ["laku", "Nobody ever asks me."],
      ] },
    { ...ENDING_SCENE, goal: null, start: { leader: "navi", navi: { x: 2060 }, laku: { x: 1990 } } },
  ],
  placeChanges: {
    // the old dog walks to his beds only when he is played
    followTarget(dog) {
      const scene = game.save.scene;
      if (dog.name === "laku" && ["blue", "door", "red"].includes(scene)) return dog.x;
      if (dog.name === "laku" && scene === "pool") return dog.x;
      // what he has crossed, he does not cross again
      if (dog.name === "navi" && ["red", "pool"].includes(scene) && dog.x > POOL.right || dog.name === "navi" && scene === "door" && dog.x > CABINET_X) return dog.x;
      if (dog.name === "navi" && ["red", "pool"].includes(scene) && dog.x < POOL.left) return Math.min(game.leader.x - 60, POOL.left - 60);
      return null;
    },
  },
  update() {
    if (game.save.scene !== "photo" || isTalking()) return;
    if (!salon.shoot && areAtPhotoWall()) startShoot(["paw", "bark", "speak", "nap", "paw", "sit"]);
    if (salon.shoot?.isOver && salon.shoot.good < 4) {
      sayAloud("laku", "Blurry. Like my eyes. Again.");
      startShoot(["speak", "paw", "bark", "sit", "speak", "nap"]);
    }
  },
  onSplash(dog) {
    say(["SPLASH!", "Clean again."][game.refusals++ % 2], dog.x, 250, { size: 2 });
  },
  isStylish: () => ["photo", "ending"].includes(game.save.scene),
  drawOver: drawPose,
  drawPanel(right) {
    if (salon.shoot) return;
    drawPanel(right - 72, 8, 72, 26);
    Object.entries(BOW_TIES).forEach(([name, spot], index) => {
      const hasIt = salon.bowTies.includes(name);
      drawBowTie(screen, right - 54 + index * 34, 21, hasIt ? spot : { colour: "#4a3a4e", dark: "#3a2c3e" });
    });
  },
  drawPhoto(width, height) {
    const corner = { x: 1938, y: 242 };
    screen.translate(-corner.x, -corner.y);
    screen.drawImage(pictures["places/salon"], corner.x, corner.y, width, height, corner.x, corner.y, width, height);
    screen.drawImage(pictures["laku/portrait-bowtie"], corner.x + 24, corner.y + height - 88);
    screen.drawImage(pictures["navi/portrait-bowtie"], corner.x + 104, corner.y + height - 84);
  },
};

DRAW_CLUE.list = (brush, x, y) => {
  drawBlocks(brush, x, y, [["#2a1c26", -16, -19, 32, 38], ["#fbf6e6", -15, -18, 30, 36], ["#c96a7a", -15, -18, 30, 5], ["#b9ad92", -11, 8, 20, 1], ["#b9ad92", -11, 12, 14, 1]]);
  drawBlocks(brush, x, y, [["#33272a", -12, -9, 2, 12], ["#33272a", -12, 1, 6, 2], ["#33272a", -4, -9, 7, 2], ["#33272a", -4, 1, 7, 2], ["#33272a", -4, -9, 2, 12], ["#33272a", 1, -9, 2, 12],
    ["#33272a", 5, -9, 7, 2], ["#33272a", 5, 1, 7, 2], ["#33272a", 5, -9, 2, 12], ["#33272a", 10, -4, 2, 7], ["#33272a", 8, -4, 4, 2]]);
};
