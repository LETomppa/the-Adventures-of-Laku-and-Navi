// The kitchen: chapter 7 at night, and the treat hunt of free roaming.
const NIGHT_LIGHTS = {
  washer: { x: 259, y: 283, radius: 260 },
  lamp: { x: 920, y: 150, radius: 330 },
  fridge: { x: 1326, y: 250, radius: 430 },
};
const FRIDGE_X = 1326;
const LAMP = { x: 920 };
const NOISE = { running: 0.34, landing: 0.14, bark: 0.45, fading: 0.13 };
const THIEF_X = 1530;

// What the shadow on the wall looks like in every light, and what it looks like to Navi.
const SHADOWS = {
  washer: { x: 420, scale: 1.9, animation: "sit-looking-at-you" },
  lamp: { x: 1130, scale: 2, animation: "walk" },
};

const ANSWERS = [
  { text: "THE PIGEON", reply: [["logan", "The pigeon! I always said so."], ["laku", "Mmm. No."]] },
  { text: "THE POSTMAN", reply: [["navi", "He WAS on our street!"], ["laku", "He is always on our street."]] },
  { text: "THE HEDGEHOG", reply: [["logan", "Those needles. Very guilty."], ["laku", "It ate a snail. Once."]] },
  { text: "THE SHAMPOO", reply: [["navi", "It smelled like a criminal!"], ["laku", "It smelled like peach."]] },
  { text: "A LOG", reply: [["logan", "Yes. A log. Take it away."], ["laku", "It is a tree."]] },
  { text: "MISTER LOGA", reply: [["logan", "Never met him. Bad man."], ["laku", "Turn. The blanket. Around."]] },
  { text: "ASK LAKU", isRight: true },
];

const kitchen = { hunt: null, toy: null, piles: [], lights: [], noise: 0, alarm: 0, answer: 0, wrong: [], isAsking: false, isLoganSeen: false };

// ---------- the place ----------

PLACES.kitchen = {
  title: "THE KITCHEN", song: "home",
  room: { ...ROOM }, platforms: PLATFORMS,
  pictures: ["zhanna"],
  balls: [{ x: 1106, y: 189 }, { x: 830, y: 226 }, { x: 288, y: 212 }],
  nap: { x: 1145, name: "His own bed" },
  doors: [{ x: 96, to: "yard", at: 2497, label: "to the yard" }, { x: 1806, to: "house", at: 42, label: "to the hall" }],
  prepare() {
    Object.assign(kitchen, { hunt: null, toy: null, lights: [], noise: 0, alarm: 0, answer: 0, wrong: [], isAsking: false, isSolved: false, isLoganSeen: false, shadow: null });
    kitchen.piles = PILES.map((pile, index) => ({ ...pile, index, isDug: false, isTreat: false, isSmelled: false }));
    journey.people.logan = null;
  },
  drawBack: drawRoom,
  drawThings(brush) {
    const { floor } = place.room;
    for (const pile of journey.isRoaming ? kitchen.piles : []) {
      brush.drawImage(pictures.piles, pile.index * 72, pile.isDug ? 60 : 0, 72, 60, pile.x - 36, floor - 56, 72, 60);
    }
    HIGH_TREATS.forEach((treat, index) => {
      if (!kitchen.hunt || kitchen.hunt.high.includes(index)) return;
      drawBone(brush, treat.x, treat.y - 6);
      drawSparkle(brush, treat.x + 9, treat.y - 14, journey.time + index);
    });
    if (journey.people.logan && !journey.isRoaming) drawLogan(brush, journey.people.logan);
  },
  drawFront: (brush, camera, width) => {
    const left = Math.max(0, Math.floor(camera.x)), span = Math.min(ROOM.width - left, Math.ceil(width) + 1);
    if (span > 0) brush.drawImage(pictures["kitchen-front"], left, 0, span, ROOM.height, left, 0, span, ROOM.height);
  },
  friends: () => journey.people.logan && !journey.people.logan.isWalking && (journey.isRoaming || kitchen.isLoganSeen) ? [journey.people.logan] : [],
};

// ---------- free roaming ----------

// Logan always brings a toy along when he is called.
function callLogan() {
  const { logan } = journey.people, isDuckDay = game.save.cases.duck === "solved" && Math.random() < 0.6;
  if (!logan || kitchen.toy) return;
  const toys = TOYS.filter(({ name }) => (name === "duck") === isDuckDay);
  const side = Math.sign(logan.x - game.leader.x) || 1;
  kitchen.toy = { ...toys[Math.floor(Math.random() * toys.length)], x: logan.x, y: logan.y, speed: 0, fall: 0, state: "coming", goal: Math.max(160, Math.min(1700, game.leader.x + side * 96)), restTime: 0 };
}

function updateToy(seconds) {
  const { toy } = kitchen, { logan } = journey.people, { floor } = place.room;
  if (!toy) return;
  if (toy.state !== "loose") {
    const goal = toy.state === "coming" ? toy.goal : toy.state === "fetching" ? toy.x : WATCHER_X, gap = goal - logan.x, step = TOY.loganSpeed * seconds;
    logan.isWalking = Math.abs(gap) > step;
    if (logan.isWalking) {
      logan.facing = Math.sign(gap);
      logan.x += logan.facing * step;
      logan.distance = (logan.distance ?? 0) + step;
    }
    // the toy hangs from his mouth
    if (toy.state !== "fetching") Object.assign(toy, { x: logan.x + logan.facing * 42, y: floor - 54 });
    if (logan.isWalking) return;
    if (toy.state === "fetching") toy.state = "leaving";
    else if (toy.state === "leaving") kitchen.toy = null;
    else {
      Object.assign(toy, { state: "loose", fall: 0 });
      sayAloud("logan", toy.line);
    }
    return;
  }
  toy.fall += TOY.gravity * seconds;
  toy.y = Math.min(floor + 4, toy.y + toy.fall * seconds);
  toy.x += toy.speed * seconds;
  if (toy.x < 60 || toy.x > place.room.right) toy.speed *= -1;
  toy.x = Math.max(60, Math.min(place.room.right, toy.x));
  toy.restTime += seconds;
  if (toy.y < floor + 4) return;
  toy.fall = toy.fall > 120 ? toy.fall * -0.45 : 0;
  toy.speed *= Math.exp(-seconds * 3);
  const player = Object.values(game.dogs).find((dog) => dog.onGround && !dog.platform && Math.abs(dog.x - toy.x) < TOY.reach && Math.abs(dog.speed) > 30);
  if (player) hitToy(player.speed * 1.5, -170 - Math.random() * 90);
  else if (toy.restTime > TOY.patience && !isTalking()) {
    toy.state = "fetching";
    sayAloud("logan", "Enough. Mine.");
  }
}

function hitToy(speed, fall) {
  const { toy } = kitchen;
  Object.assign(toy, { speed, fall, y: toy.y - 5, restTime: 0 });
  playEffect("paw");
  say("SQUEAK!", toy.x, place.room.floor - 70, { colour: GOLD, life: 0.7 });
}

const isToyNear = (dog) => kitchen.toy?.state === "loose" && dog.name === "navi" && dog.onGround && !dog.platform && Math.abs(dog.x - kitchen.toy.x) < 60;

function startHunt() {
  kitchen.toy = null;
  Object.assign(journey.people.logan, { x: WATCHER_X, isWalking: false });
  const order = kitchen.piles.map((_, index) => index).sort(() => Math.random() - 0.5);
  for (const pile of kitchen.piles) Object.assign(pile, { isDug: false, isSmelled: false, isTreat: order.indexOf(pile.index) < HIDDEN_TREATS });
  kitchen.hunt = { found: 0, high: [] };
  startActivity("treats");
  sayAloud("logan", "I hid eight treats. Go!");
}

function countTreat(x, y) {
  const { hunt } = kitchen;
  hunt.found++;
  playEffect("treat");
  say(`TREAT ${hunt.found}/${TREAT_COUNT}`, x, y, { colour: GOLD, life: 1.5 });
}

PLACES.kitchen.roam = {
  setUp() {
    journey.people.logan = makeLogan(WATCHER_X);
    putFamily({ zhanna: 1476 });
    place.digSpots = kitchen.piles;
  },
  stations: [{ x: 1570, hasNoSign: true, label: "treat hunt", start: startHunt }],
  onBark(dog) {
    barkAtFamily(dog);
    if (!journey.activity && !isTalking()) callLogan();
  },
  onTrick: showTrickToFamily,
  // Navi throws the toy in the air
  skill(dog) {
    if (!isToyNear(dog)) return false;
    hitToy(dog.facing * 70, -430);
    return true;
  },
  // Logan and his toy are in front of the people
  drawThings(brush) {
    drawFamily(brush);
    drawLogan(brush, journey.people.logan);
    if (!kitchen.toy) return;
    const { x, y, name, blocks } = kitchen.toy;
    if (blocks) drawOutlined(brush, x, y, blocks);
    else DRAW_ITEM[name](brush, x, y);
  },
  update(seconds) {
    const { activity } = journey, { hunt } = kitchen;
    updateFamily(seconds);
    updateToy(seconds);
    if (!activity) return;
    activity.time += seconds;
    HIGH_TREATS.forEach((treat, index) => {
      if (hunt.high.includes(index) || !Object.values(game.dogs).some((dog) => Math.abs(dog.x - treat.x) < 30 && dog.y > treat.y - 30 && dog.y < treat.y + 12)) return;
      hunt.high.push(index);
      throwBits(treat.x, treat.y - 8, [GOLD, PAPER], 14, 150);
      countTreat(treat.x, treat.y - 74);
    });
    if (hunt.found < TREAT_COUNT) return;
    kitchen.hunt = null;
    finishActivity(Math.round(activity.time * 10) / 10, "TREAT HUNT");
  },
  onSniff(dog) {
    if (dog.name !== "laku") return;
    for (const pile of kitchen.piles) if (pile.isTreat && !pile.isDug && Math.abs(pile.x - dog.x) < SNIFF_REACH) pile.isSmelled = true;
  },
  onDug(pile) {
    const isTreat = kitchen.hunt && pile.isTreat;
    game.finds.push({ kind: isTreat ? "treat" : "sock", x: pile.x, y: ROOM.floor - 20, fall: -250, time: 0, life: 1.3 });
    if (isTreat) return countTreat(pile.x, ROOM.floor - 96);
    playEffect("nothing");
    // guessing costs time, the nose does not
    if (kitchen.hunt) {
      journey.activity.time += 3;
      say("+3 s", pile.x, ROOM.floor - 122, { colour: "#f08a92", life: 1.6 });
    }
    say(EMPTY_FINDS[pile.index % EMPTY_FINDS.length], pile.x, ROOM.floor - 96, { life: 1.6 });
  },
  drawSmells() {
    if (!kitchen.hunt) return;
    for (const { x, isSmelled, isDug, index } of kitchen.piles) {
      if (!isSmelled || isDug) continue;
      drawGlow(x, ROOM.floor - 22, 46, "255, 200, 70", 0.2 + 0.32 * game.calm);
      drawScentCurl(x, ROOM.floor - 26, "255, 214, 90", 0.55 + 0.4 * game.calm, index);
    }
  },
  goal: () => journey.activity ? `Find the treats ${kitchen.hunt.found}/${TREAT_COUNT}` : null,
  hint() {
    if (isToyNear(game.leader)) return { key: "E", text: "throw the toy" };
    const isLoganNear = !kitchen.toy && Math.abs(game.leader.x - journey.people.logan.x) < 330;
    if (!journey.activity) return pawHint() ?? (isLoganNear && !stationNear(game.leader) && !doorNear(game.leader) ? { key: "F", text: "call Logan" } : null);
    const isSmelling = kitchen.piles.some((pile) => pile.isSmelled && !pile.isDug);
    return isSmelling ? game.leader.name === "laku" ? swapHint("navi") : null : game.leader.name === "laku" ? { key: "E", text: "sniff" } : null;
  },
  drawPanel(right) {
    if (journey.activity) drawCounter(right, `${journey.activity.time.toFixed(1)} s`);
  },
};

// ---------- chapter 7 ----------

function turnOn(name) {
  if (kitchen.lights.includes(name)) return;
  kitchen.lights.push(name);
  playEffect("swap");
  playEffect("creak");
  if (!SHADOWS[name]) return;
  kitchen.shadow = { name, time: 0 };
}

function isNear(dog, x, top, reach = 40) {
  return Math.abs(dog.x - x) < reach && dog.y === top && dog.onGround;
}

// Running, landing and barking are loud at night.
function updateNoise(seconds) {
  const { leader } = game;
  if (kitchen.alarm > 0) {
    kitchen.alarm -= seconds;
    if (kitchen.alarm > 0) return;
    journey.isLocked = false;
    if (!kitchen.isWarned) sayAloud("laku", "Quietly. Walk like me.");
    kitchen.isWarned = true;
    return;
  }
  kitchen.noise = Math.max(0, kitchen.noise - NOISE.fading * seconds);
  if (leader.onGround && Math.abs(leader.speed) > 110) kitchen.noise += NOISE.running * Math.abs(leader.speed) / 190 * seconds;
  if (leader.onGround && !kitchen.wasOnGround) kitchen.noise += leader.name === "navi" ? NOISE.landing : 0.03;
  kitchen.wasOnGround = leader.onGround;
  if (kitchen.noise < 1) return;
  // everybody holds their breath for a moment
  Object.assign(kitchen, { noise: 0.25, alarm: 2 });
  journey.isLocked = true;
  for (const dog of Object.values(game.dogs)) if (dog.onGround) startAction(dog, "sit");
  playEffect("nothing");
  sayAloud("???", ["Who is there?", "Hello? Nobody eats here.", "It was the wind. Munch."][game.refusals++ % 3]);
}

function nightHint(name, x, buttonText) {
  return () => {
    const { leader } = game, wanted = name === "fridge" ? "laku" : "navi";
    if (leader.name !== wanted) return swapHint(wanted);
    if (name === "washer" && leader.platform?.top !== 218) return Math.abs(leader.x - 346) < 70 ? { key: "SPACE", text: "basket, then up" } : walkHint(346);
    if (name === "lamp" && leader.platform?.top !== 232) return leader.x > 690 && leader.x < 1140 ? { key: "SPACE", text: "chair, then table" } : walkHint(771);
    return Math.abs(leader.x - x) < 46 ? buttonText : walkHint(x);
  };
}

const PAW_HINT = { key: "1", text: "paw" };

CHAPTERS[7] = {
  place: "kitchen", song: "night",
  intro: [
    ["navi", "Munching! In OUR kitchen!"],
    ["laku", "I know who it is."],
    ["navi", "Shh! We need LIGHT. And no noise."],
    ["laku", "No running, then. Finally."],
  ],
  setUp() {
    // nobody dares to go closer before the light is on
    place.room.right = 1420;
    journey.people["???"] = { x: THIEF_X, y: ROOM.floor, height: 100 };
  },
  steps: [
    { name: "washer", goal: "Navi: switch on the washing machine", mark: { x: 259, y: 150 }, start: { leader: "navi", navi: { x: 560 }, laku: { x: 490 } },
      test: () => kitchen.lights.includes("washer"),
      done: () => turnOn("washer"),
      hint: nightHint("washer", 259, PAW_HINT),
      talk: [["navi", "A shadow! It is a BEAR!"], ["laku", "It is not a bear."], ["navi", "MORE LIGHT!"]] },
    { name: "lamp", goal: "Navi: switch on the lamp", mark: { x: LAMP.x, y: 176 }, start: { leader: "navi", navi: { x: 620 }, laku: { x: 560 } },
      test: () => kitchen.lights.includes("lamp"),
      done: () => turnOn("lamp"),
      hint: nightHint("lamp", LAMP.x, PAW_HINT),
      talk: [["navi", "It has a TAIL! A DRAGON!"], ["laku", "Dragons do not wag."], ["laku", "Let me do the last one. The big one."]] },
    { name: "fridge", goal: "Laku: open the fridge", mark: { x: FRIDGE_X, y: 210 }, start: { leader: "laku", laku: { x: 980 }, navi: { x: 920 } },
      test: () => kitchen.lights.includes("fridge"),
      done() {
        turnOn("fridge");
        showLogan();
      },
      hint: nightHint("fridge", FRIDGE_X, { key: "E", text: "open the fridge" }),
      talk: [
        ["navi", "Since WHEN can you do that?"],
        ["laku", "Fifteen years. Nobody ever asked."],
        ["navi", "LOGAN! You are here! Did you catch him?", "bark"],
        ["logan", "Mmmf. Yes. Almost."],
        ["navi", "Good. I have all the clues. The thief is..."],
      ] },
    { name: "answer", goal: null, start: { leader: "navi", navi: { x: 1400 }, laku: { x: 1326 } },
      enter() { kitchen.isAsking = true; },
      test: () => kitchen.isSolved,
      done() { Object.assign(kitchen, { isAsking: false, isSolved: true }); },
      talk: [
        ["navi", "Laku... WHO did it?"],
        ["laku", "..."],
        ["laku", "Thank you for asking."],
        ["laku", "Sausage. And labrador. Since Monday."],
        ["navi", "L... LO... LOG... LOGA..."],
        ["navi", "LOGAN!!!", "bark"],
        ["logan", "I was hungry. I am always hungry."],
        ["logan", "Then I felt bad. So I ordered a new one."],
        ["logan", "The parcel. For all of us."],
        ["laku", "Cut it in three."],
        ["navi", "Case closed. And Laku?"],
        ["navi", "From now on I ask you EVERY day."],
        ["laku", "Hmm. Maybe not every day.", "munch"],
      ] },
    { ...ENDING_SCENE, goal: null, start: { leader: "navi", navi: { x: 1420 }, laku: { x: 1350 } } },
  ],
  placeChanges: {
    // sneaking together: nobody runs ahead
    followTarget: (dog, leader) => kitchen.alarm > 0 ? dog.x : dog.name === "navi" ? leader.x - leader.facing * 60 : leader.x,
  },
  skill(dog) {
    if (game.save.scene !== "fridge" || dog.name !== "laku" || Math.abs(dog.x - FRIDGE_X) > 52) return false;
    turnOn("fridge");
    return true;
  },
  onTrick(dog, name) {
    if (name !== "paw") return;
    if (game.save.scene === "washer" && isNear(dog, 259, 218, 60)) turnOn("washer");
    if (game.save.scene === "lamp" && isNear(dog, LAMP.x, 232, 90)) turnOn("lamp");
  },
  onBark() {
    if (!isTalking() && ["washer", "lamp", "fridge"].includes(game.save.scene)) kitchen.noise += NOISE.bark;
  },
  update(seconds) {
    if (kitchen.shadow) kitchen.shadow.time += seconds;
    if (["washer", "lamp", "fridge"].includes(game.save.scene) && !isTalking()) updateNoise(seconds);
    if (kitchen.isAsking) updateQuestion();
    if (game.save.scene === "answer" && !isTalking() && !kitchen.isSolved) kitchen.isAsking = true;
  },
  drawThings(brush) {
    drawThiefShadow(brush);
    if (kitchen.lights.includes("fridge")) drawOpenFridge(brush);
  },
  drawOver(camera) {
    drawDarkness(camera, "10, 12, 38", kitchen.lights.includes("fridge") ? 0.62 : 0.86, [
      { x: 572, y: 130, radius: 170, strength: 0.6 },
      ...kitchen.lights.map((name) => ({ ...NIGHT_LIGHTS[name], strength: name === "washer" ? 0.85 : 1 })),
      ...Object.values(game.dogs).map((dog) => ({ x: dog.x, y: dog.y - 30, radius: 86, strength: 0.6 })),
      ...kitchen.shadow ? [{ x: SHADOWS[kitchen.shadow.name].x, y: 230, radius: 210, strength: 0.75 }] : [],
      ...kitchen.isLoganSeen ? [{ x: THIEF_X, y: 290, radius: 150, strength: 0.7 }] : [],
    ]);
  },
  drawPanel(right) {
    if (["washer", "lamp", "fridge"].includes(game.save.scene)) drawMeter(right, "NOISE", kitchen.noise, kitchen.noise > 0.7 ? "#f0675a" : GOLD);
    if (kitchen.isAsking) drawQuestion();
  },
  cameraTarget: () => kitchen.isLoganSeen ? { x: 1440, y: ROOM.floor } : null,
  isStylish: () => true,
  isNight: () => true,
  drawPhoto(width, height) {
    const corner = { x: 824, y: 250 };
    screen.translate(-corner.x, -corner.y);
    screen.drawImage(pictures.kitchen, corner.x, corner.y, width, height, corner.x, corner.y, width, height);
    drawPosing("logan", 921, 346);
    drawPosing("laku", 868, 350);
    drawPosing("navi", 972, 350);
    for (const [x, y] of [[868, 358], [921, 360], [972, 358]]) drawSausage(screen, x, y);
  },
};

function showLogan() {
  kitchen.isLoganSeen = true;
  place.room.right = ROOM.right;
  // sharp eyes for the big moment
  const { laku, navi } = game.dogs;
  [game.leader, game.follower] = [navi, laku];
  setHearing(false);
  journey.people.logan = makeLogan(THIEF_X);
}

// The same labrador every time, only larger.
function drawThiefShadow(brush) {
  const { shadow } = kitchen;
  if (!shadow || kitchen.isLoganSeen) return;
  const { x, scale, animation } = SHADOWS[shadow.name], { width, ground } = ANIMATIONS.logan[animation], sprite = dirtyPicture(`logan/${animation}`, width, "shadow");
  const frame = animation === "walk" ? 0 : Math.floor(journey.time / 0.26) % 8;
  brush.save();
  brush.globalAlpha = Math.min(0.75, shadow.time);
  brush.translate(x, 318);
  brush.scale(scale, scale);
  brush.drawImage(sprite, frame * width, 0, width, sprite.height, -width / 2, -ground, width, sprite.height);
  brush.restore();
}

function drawOpenFridge(brush) {
  drawBlocks(brush, 1284, 252, [["#fdf6d8", 0, 0, 84, 76], ["#e8dcae", 0, 26, 84, 2], ["#e8dcae", 0, 52, 84, 2], ["#5b9a4b", 8, 12, 14, 14], ["#c9302c", 28, 16, 10, 10], ["#f2c230", 50, 40, 22, 12], ["#8fc7c0", 12, 36, 10, 16], ["#b5482f", 30, 66, 30, 8],
    ["#6f747e", -16, -2, 16, 84], ["#cfd4dc", -14, 0, 12, 80]]);
}

// ---------- the question ----------

function updateQuestion() {
  if (isTalking() || kitchen.isSolved) return;
  journey.isLocked = true;
  const step = Number(pressed.has("down")) - Number(pressed.has("jump") && !pressed.has("space"));
  if (step) playEffect("choose");
  kitchen.answer = (kitchen.answer + step + ANSWERS.length) % ANSWERS.length;
  if (pressed.has("confirm") || pressed.has("space")) giveAnswer(kitchen.answer);
}

function giveAnswer(index) {
  const { isRight, reply } = ANSWERS[index];
  if (kitchen.wrong.includes(index)) return playEffect("nothing");
  if (isRight) {
    playEffect("finish");
    kitchen.isSolved = true;
    kitchen.isAsking = journey.isLocked = false;
    return;
  }
  playEffect("nothing");
  kitchen.wrong.push(index);
  talk(reply);
}

function questionTop() {
  return Math.round(view.height / 2) - 78;
}

function answerAt(x, y) {
  const index = Math.floor((y - questionTop() - 26) / 19);
  return Math.abs(x - view.width / 2) < 84 && index >= 0 && index < ANSWERS.length ? index : -1;
}

function drawQuestion() {
  if (isTalking() || game.mode === "paused") return;
  const middle = Math.round(view.width / 2), top = questionTop();
  screen.fillStyle = "rgba(24, 14, 24, 0.55)";
  screen.fillRect(0, 0, view.width, view.height);
  drawText("WHO ATE THE SAUSAGE?", middle, top, GOLD, { size: 2, align: "center", shadow: INK });
  ANSWERS.forEach(({ text }, index) => {
    const isChosen = index === kitchen.answer, isWrong = kitchen.wrong.includes(index), y = top + 26 + index * 19;
    drawPanel(middle - 84, y, 168, 17, isChosen ? GOLD : "#6d5a6e");
    drawText(text, middle, y + 5, isWrong ? DIM : isChosen ? GOLD : PAPER, { align: "center" });
    if (isWrong) {
      screen.fillStyle = "#f08a92";
      screen.fillRect(middle - text.length * 4 - 4, y + 8, text.length * 8 + 8, 2);
    }
  });
  drawKeyHint("↑ ↓", "ENTER to accuse", middle, top + 164);
  if (kitchen.wrong.length < 3) return;
  // a small sigh from the side
  const row = top + 26 + (ANSWERS.length - 1) * 19;
  screen.fillStyle = INK;
  screen.fillRect(middle + 93, row - 1, 133, 19);
  screen.fillStyle = PAPER;
  screen.fillRect(middle + 94, row, 131, 17);
  drawText("Nobody asks me.", middle + 100, row + 5, INK);
}
