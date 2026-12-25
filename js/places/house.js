// The house: chapter 4, and the hall of free roaming.
// Things on the floor. A dog that stands still among them passes for one of them.
const HIDING_PLACES = [{ left: 314, right: 458, thing: "boot" }, { left: 772, right: 868, thing: "toy" }, { left: 1160, right: 1248, thing: "cushion" }, { left: 1584, right: 1706, thing: "sock" }];
// Walls between the rooms.
const ROOM_WALLS = [756, 1545];
// In free roam one room is seen at a time. inside: the part of the room between its ends.
const ROOMS = [
  { title: "THE HALL", viewLeft: -44, viewRight: 905, inside: [118, 711] },
  { title: "THE LIVING ROOM", viewLeft: 610, viewRight: 1691, inside: [801, 1500] },
  { title: "THE BATHROOM", viewLeft: 1397, viewRight: 2600, inside: [1590, 2360] },
];
// The ends of the rooms in art/places/room-ends.png, each with a door that faces the player.
const ROOM_ENDS = [
  { room: 0, left: -44, x: 42, leadsTo: -1, door: 0 }, { room: 0, left: 733, x: 819, leadsTo: 1, door: 1 },
  { room: 1, left: 610, x: 696, leadsTo: 0, door: 1 }, { room: 1, left: 1519, x: 1605, leadsTo: 2, door: 2 },
  { room: 2, left: 1397, x: 1483, leadsTo: 1, door: 2 },
];
const END_WIDTH = 172, END_DOOR = { left: 29, top: 44, width: 115, height: 287 };
const LIVING_WINDOW = { left: 860, right: 1162, top: 48, bottom: 260 };
const TOWELS_X = 2240;
const FRONT_DOOR_X = 204;
const WET_FLOOR = { left: 1540, right: 2560, mats: [[1734, 1856], [2004, 2126]], grip: 0.14 };
const HUMAN = {
  speed: 62, hurry: 100, sight: 205, noticing: 0.5, turning: 1.3, listening: 2.6, hearing: 950,
  found: ["There you are, stinky!", "Bath time, mister!", "Come here, mud ball!"],
  curious: ["Navi?", "Who barks?", "Hello?"],
  admiring: ["What a nice rug.", "Was this rug always here?", "So soft. And it snores."],
};
const PIXELS_IN_METRE = 145;
// How far inside a hiding place a dog has to stand.
const COVER_MARGIN = 34;

const house = { human: null, logan: null, isDoorOpen: false, doorSwings: [], slide: null };

function hidingPlaceAt(x, margin = COVER_MARGIN) {
  return HIDING_PLACES.find(({ left, right }) => x > left + margin && x < right - margin) ?? null;
}

// A dog that stops near a hiding place takes the last steps into it.
function takeCover(dog, seconds) {
  const cover = hidingPlaceAt(dog.x, -36);
  if (!cover || held.left || held.right || !dog.onGround || dog.platform || Math.abs(dog.speed) > 90 || dog.action === "lick") return;
  const goal = Math.max(cover.left + COVER_MARGIN + 5, Math.min(cover.right - COVER_MARGIN - 5, dog.x)), step = Math.min(Math.abs(goal - dog.x), 130 * seconds);
  dog.x += Math.sign(goal - dog.x) * step;
  dog.distance += step;
}

// Still among the things, or an old dog asleep.
function isHidden(dog) {
  if (dog.name === "laku" && dog.action === "sleep") return true;
  return dog.y === place.room.floor && Math.abs(dog.speed) < 25 && hidingPlaceAt(dog.x) !== null;
}

function roomAt(x) {
  return ROOM_WALLS.filter((wall) => x > wall).length;
}

function isOnWetFloor(dog) {
  return journey.room !== 1 && dog.x > WET_FLOOR.left && dog.x < WET_FLOOR.right && dog.y === place.room.floor
    && !WET_FLOOR.mats.some(([left, right]) => dog.x > left && dog.x < right);
}

// ---------- the human with the towels ----------

function putHuman(x, range, facing = 1) {
  house.human = { x, y: place.room.floor, height: 262, facing, range, distance: 0, wait: 0, noticed: 0, goal: null, isCatching: false, greeted: null };
  journey.people.human = house.human;
}

function updateHuman(seconds) {
  const { human } = house, { leader } = game;
  if (!human || isTalking() && !human.isCatching) return;
  if (human.isCatching) return catchDog(seconds);
  human.wait -= seconds;
  if (human.wait <= 0) {
    const [left, right] = human.range, goal = human.goal ?? (human.facing > 0 ? right : left);
    const gap = goal - human.x, step = (human.goal === null ? HUMAN.speed : HUMAN.hurry) * seconds;
    if (Math.abs(gap) <= step) {
      const wasCurious = human.goal !== null;
      human.goal = null;
      human.wait = wasCurious ? HUMAN.listening : HUMAN.turning;
      human.willTurn = !wasCurious;
    } else {
      if (human.willTurn) human.facing = Math.sign(gap);
      human.willTurn = false;
      human.facing = Math.sign(gap);
      human.x += human.facing * step;
      human.distance += step;
    }
  } else if (human.willTurn && human.wait < 0.35) {
    // turns around just before walking back
    human.facing = human.x > (human.range[0] + human.range[1]) / 2 ? -1 : 1;
    human.willTurn = false;
  }
  if (!callRule("isHunted")) return;
  admireRug();
  const ahead = (leader.x - human.x) * human.facing, isSeen = ahead > -14 && ahead < HUMAN.sight && !isHidden(leader);
  if (isSeen && human.noticed === 0) {
    playEffect("choose");
    say("!", human.x, human.y - 292, { size: 2, colour: GOLD, life: 0.8 });
  }
  human.noticed = isSeen ? human.noticed + seconds : Math.max(0, human.noticed - seconds);
  if (isHidden(leader)) leader.safeX = leader.x;
  if (human.noticed < HUMAN.noticing) return;
  Object.assign(human, { isCatching: true, catchTime: 0 });
  journey.isLocked = true;
  sayAloud("human", HUMAN.found[game.refusals++ % HUMAN.found.length]);
}

// A quick towel rub, and back to the last safe place.
function catchDog(seconds) {
  const { human } = house, { leader } = game, gap = leader.x - human.x;
  human.facing = Math.sign(gap) || human.facing;
  if (Math.abs(gap) > 46 && human.catchTime === 0) {
    human.x += human.facing * 230 * seconds;
    human.distance += 230 * seconds;
    return;
  }
  human.catchTime += seconds;
  human.rubTick = (human.rubTick ?? 0) - seconds;
  if (human.rubTick <= 0) {
    human.rubTick = 0.16;
    playEffect("rustle");
    throwBits(leader.x, leader.y - 40, [PAPER, "#dff1f4", "#8fc7c0"], 7, 160);
  }
  if (human.catchTime < 1.3 || journey.afterFade) return;
  fadeAndDo(() => {
    const [left, right] = human.range, isLeftHalf = leader.safeX < (left + right) / 2;
    Object.assign(leader, { x: leader.safeX, y: place.room.floor, platform: null, onGround: true, speed: 0, fall: 0, action: leader.name === "laku" ? "sleep" : null });
    Object.assign(human, { isCatching: false, noticed: 0, goal: null, wait: 0, x: isLeftHalf ? right : left, facing: isLeftHalf ? -1 : 1 });
    journey.isLocked = false;
    game.speech = null;
  });
}

// "I am a boot." The human believes it.
function pretend(dog) {
  const spot = isHidden(dog) ? hidingPlaceAt(dog.x) : null;
  if (!spot) house.pretended = null;
  if (!spot || game.speech || isTalking()) return;
  if (house.pretended !== spot) {
    house.pretended = spot;
    house.hasPraised = false;
    sayAloud("navi", `I am a ${spot.thing}.`);
  } else if (!house.hasPraised && Math.abs(house.human.x - dog.x) < 70) {
    house.hasPraised = true;
    sayAloud("human", `What a nice ${spot.thing}.`);
  }
}

// Nobody recognises a sleeping old dog.
function admireRug() {
  const { human } = house, { laku } = game.dogs, gap = Math.abs(laku.x - human.x);
  if (gap > 200) human.hasAdmired = false;
  if (laku.action !== "sleep" || gap > 84 || (laku.x - human.x) * human.facing < 0 || human.hasAdmired || human.goal !== null || game.speech) return;
  Object.assign(human, { hasAdmired: true, wait: 2.2 });
  sayAloud("human", HUMAN.admiring[game.refusals++ % HUMAN.admiring.length]);
}

function callHuman(dog) {
  const { human } = house;
  if (!human || human.isCatching || Math.abs(human.x - dog.x) > HUMAN.hearing) return;
  const [left, right] = human.range;
  human.goal = Math.max(left, Math.min(right, dog.x - Math.sign(dog.x - human.x) * 40));
  human.wait = 0.5;
  human.willTurn = false;
  sayAloud("human", HUMAN.curious[game.refusals++ % HUMAN.curious.length]);
}

// ---------- the place ----------

PLACES.house = {
  title: "AT HOME", song: "home",
  room: { width: 2600, height: 400, floor: 352, left: 118, right: 2360, viewLeft: -44 },
  platforms: [{ left: 480, right: 564, top: 292 }, { left: 852, right: 1178, top: 285, depth: 5 }, { left: 1240, right: 1380, top: 289, depth: 4 }],
  pictures: ["house", "house-things", "room-ends", "living-view", "human", "towels", "tomi", "viivi", "pekka"],
  balls: [{ x: 1140, y: 279 }, { x: 1350, y: 283 }, { x: 2345, y: 346 }],
  nap: { x: 1015, name: "The rug under the window" },
  doors: [
    { x: 42, inRoom: 0, to: "kitchen", at: 1806, facing: -1, label: "to the kitchen" },
    { x: FRONT_DOOR_X, inRoom: 0, to: "street", at: 160, label: "go outside" },
    { x: 819, inRoom: 0, to: "house", at: 696, room: 1, label: "to the living room" },
    { x: 696, inRoom: 1, to: "house", at: 819, room: 0, facing: -1, label: "to the hall" },
    { x: 1605, inRoom: 1, to: "house", at: 1483, room: 2, label: "to the bathroom" },
    { x: 1483, inRoom: 2, to: "house", at: 1605, room: 1, facing: -1, label: "to the living room" },
  ],
  floorColour: "#8f5b3a", emptyDig: "Not the floor again.",
  grip: (dog) => dog.name === "navi" && isOnWetFloor(dog) ? WET_FLOOR.grip : 1,
  prepare() {
    Object.assign(house, { human: null, logan: null, isDoorOpen: false, doorIn: 0, doorSwings: ROOM_ENDS.map(() => 0), slide: null });
  },
  update(seconds) {
    ROOM_ENDS.forEach((end, index) => {
      const isDogLeaving = journey.fadeGoal === 1 && end.room === journey.room && Math.abs(game.leader.x - end.x) < 44;
      const change = (isDogLeaving ? 6 : isPersonAt(end) ? 2.6 : -2.6) * seconds;
      house.doorSwings[index] = Math.max(0, Math.min(1, house.doorSwings[index] + change));
    });
    updateFamily(seconds);
    updateHuman(seconds);
  },
  friends: () => house.logan ? [house.logan] : [],
  drawThings(brush) {
    drawFamily(brush);
    if (house.logan) drawLogan(brush, house.logan);
  },
  drawBack(brush, camera, width) {
    brush.save();
    drawWindowView(brush, pictures["places/living-view"], LIVING_WINDOW, camera, width);
    brush.restore();
    drawLayer(brush, "house", camera, width);
    if (house.isDoorOpen) drawOpenDoor(brush);
    if (journey.room === null) {
      drawInnerDoor(brush);
      drawRoomEnd(brush, 0);
      drawLayer(brush, "house-things", camera, width);
    } else {
      ROOM_ENDS.forEach(({ room }, index) => room === journey.room && drawRoomEnd(brush, index));
      const [first = 0, last = place.room.width] = [ROOM_WALLS[journey.room - 1], ROOM_WALLS[journey.room]];
      brush.save();
      brush.beginPath();
      brush.rect(first, 0, last - first, place.room.height);
      brush.clip();
      drawLayer(brush, "house-things", camera, width);
      brush.restore();
    }
    brush.drawImage(pictures["places/towels"], TOWELS_X - 65, place.room.floor - 48);
    // steam over the tub
    for (let puff = 0; puff < 7; puff++) {
      const age = (journey.time * 0.22 + puff / 7) % 1;
      brush.fillStyle = `rgba(255, 255, 255, ${0.4 * Math.sin(age * Math.PI)})`;
      const size = 8 + age * 16;
      brush.fillRect(snap(2420 + puff * 22 + Math.sin(age * 5 + puff) * 8), snap(226 - age * 90), size, size * 0.6);
    }
  },
  drawFront(brush, camera, width) {
    drawHuman(brush);
    // on a very wide screen the other rooms stay dark
    const { viewLeft, viewRight = place.room.width } = place.room;
    brush.fillStyle = "#1b1118";
    brush.fillRect(camera.x - 2, 0, Math.max(0, viewLeft - camera.x + 2), place.room.height);
    brush.fillRect(viewRight, 0, Math.max(0, camera.x + width - viewRight + 2), place.room.height);
  },
};

// The open bathroom door of chapter 4, flat against the wall.
function drawInnerDoor(brush) {
  const { left, top, width, height } = END_DOOR;
  brush.drawImage(pictures["places/room-ends"], 7 * END_WIDTH + left, top, width, height, 1561, top, width, height);
}

function drawRoomEnd(brush, index) {
  const { left: endLeft, door } = ROOM_ENDS[index], { left, top, width, height } = END_DOOR, picture = pictures["places/room-ends"];
  brush.drawImage(picture, index * END_WIDTH, 0, END_WIDTH, place.room.height, endLeft, 0, END_WIDTH, place.room.height);
  // an opening door gets narrower towards its hinges
  const seenWidth = Math.max(8, Math.round(width * Math.cos(house.doorSwings[index] * Math.PI / 2)));
  brush.drawImage(picture, (5 + door) * END_WIDTH + left, top, width, height, endLeft + left, top, seenWidth, height);
}

function drawOpenDoor(brush) {
  const { floor } = place.room;
  brush.fillStyle = "#5d6f86";
  brush.fillRect(147, 44, 115, 287);
  brush.fillStyle = "#a9bccb";
  for (let drop = 0; drop < 38; drop++) {
    const fall = (journey.time * 340 + drop * 97) % 280;
    brush.fillRect(149 + drop * 29 % 110, 46 + fall, 1, 9);
  }
  drawBlocks(brush, 150, floor, [["#5c2210", 0, -308, 14, 292], ["#c9604c", 2, -306, 10, 288]]);
}

function drawHuman(brush) {
  const { human } = house;
  if (!human) return;
  drawBlocks(brush, human.x, place.room.floor, [["rgba(38, 10, 10, 0.3)", -26, -1, 58, 4]]);
  const isWalking = human.isCatching ? human.catchTime === 0 : human.wait <= 0 && !(isTalking() && !human.isCatching);
  if (callRule("isHunted") && !human.isCatching) {
    // the part of the floor that is being looked at
    const reach = HUMAN.sight, shade = brush.createLinearGradient(human.x, 0, human.x + human.facing * reach, 0);
    const colour = human.noticed > 0 ? "255, 110, 80" : "255, 236, 150";
    shade.addColorStop(0, `rgba(${colour}, 0.5)`);
    shade.addColorStop(1, `rgba(${colour}, 0.08)`);
    brush.fillStyle = shade;
    brush.beginPath();
    brush.moveTo(human.x + human.facing * 20, human.y - 190);
    brush.lineTo(human.x + human.facing * reach, human.y - 60);
    brush.lineTo(human.x + human.facing * reach, human.y + 6);
    brush.lineTo(human.x + human.facing * 20, human.y + 6);
    brush.fill();
  }
  const frame = human.isCatching && human.catchTime > 0 ? 9 : isWalking ? Math.floor(human.distance / 9) % 8 : 8;
  drawCell(brush, "human", frame, 130, human.x + human.facing * 6, human.y + 5, human.facing);
}

// ---------- free roaming ----------

PLACES.house.roam = {
  setUp() {
    journey.room ??= roomAt(game.leader.x);
    const { viewLeft, viewRight } = ROOMS[journey.room], { room, platforms } = place;
    Object.assign(room, { viewLeft, viewRight, left: Math.max(viewLeft + 40, 0), right: Math.min(viewRight - 45, room.right) });
    place.platforms = platforms.filter(({ left }) => roomAt(left) === journey.room);
    for (const dog of Object.values(game.dogs)) dog.x = Math.max(room.left, Math.min(room.right, dog.x));
    // the door they came through falls shut behind them
    ROOM_ENDS.forEach((end, index) => { house.doorSwings[index] = end.room === journey.room && Math.abs(end.x - game.leader.x) < 5 ? 1 : 0; });
    putFamily({ tomi: 950, viivi: 1880, pekka: 1310 });
  },
  stations: [{ x: 1076, label: "guard duty", start: () => {
    game.returnToRoaming = true;
    game.save.roamPlace = { place: "house", x: 1015 };
    startGuarding(0, true);
  } }],
  onBark: barkAtFamily,
  onTrick: showTrickToFamily,
  update: measureSlide,
  hint() {
    if (game.leader.name === "navi" && isOnWetFloor(game.leader) && !game.save.records.slide) return { key: "→", text: "run, then let go" };
    return pawHint();
  },
};

// A slide lasts from letting go of the buttons to standing still.
function measureSlide() {
  const { navi } = game.dogs, { slide } = house, isSliding = game.leader === navi && isOnWetFloor(navi) && navi.onGround && !held.left && !held.right && Math.abs(navi.speed) > 8;
  if (isSliding) {
    house.slide ??= { from: navi.x, to: navi.x };
    house.slide.to = navi.x;
    if (Math.random() < 0.5) throwBits(navi.x, navi.y, ["#dff1f4", "#9cc9dc"], 1, 60);
    return;
  }
  house.slide = null;
  const metres = slide ? Math.round(Math.abs(slide.to - slide.from) / PIXELS_IN_METRE * 10) / 10 : 0;
  if (metres >= 0.5) announceResult("slide", metres, "SLIDE");
}

// ---------- chapter 4 ----------

CHAPTERS[4] = {
  place: "house", song: "sneak",
  intro: [
    ["human", "MUD! Everywhere! You first, Laku."],
    ["human", "Good boy. And where is Navi?"],
    ["navi", "LOTION! Laku is in there!"],
    ["navi", "SECURITY will save him. Quietly."],
  ],
  setUp() {
    if (journey.placeName === "street") {
      // calling from the front door
      journey.people.human = { x: 158, y: place.room.floor, height: 190 };
      return;
    }
    putHuman(1000, [470, 1490]);
    house.logan = journey.people.logan = makeLogan(1450);
    putFamily({ pekka: 1310 });
    for (const dog of Object.values(game.dogs)) dog.isMuddy = true;
    game.dogs.navi.safeX = 386;
    game.dogs.laku.safeX = TOWELS_X;
  },
  isHunted: () => ["sneak", "escape"].includes(game.save.scene),
  placeChanges: {
    followTarget(dog, leader) {
      if (journey.placeName !== "house" || game.save.scene === "door") return null;
      if (dog.name === "laku") return dog.x;
      // security moves from cover to cover
      const spots = HIDING_PLACES.map(({ left, right }) => (left + right) / 2);
      return spots.sort((first, second) => Math.abs(first - leader.x) - Math.abs(second - leader.x))[0];
    },
  },
  steps: [
    { name: "sneak", goal: "Navi: sneak to Laku", mark: { x: TOWELS_X, y: 290 }, start: { leader: "navi", navi: { x: 270 }, laku: { x: TOWELS_X, action: "sleep" } },
      test: () => Math.abs(game.dogs.navi.x - TOWELS_X) < 90,
      hint() {
        const { human } = house, { leader } = game;
        const gap = Math.abs(human.x - leader.x), isLeaving = (leader.x - human.x) * human.facing < 0 && human.wait <= 0;
        if (isHidden(leader)) return gap > 560 || isLeaving && (gap > 230 || human.x < leader.x) ? { key: "→", text: "now go" } : { key: "...", text: "wait" };
        return hidingPlaceAt(leader.x, 0) ? { key: "!", text: "stand still" } : { key: "→", text: "hide among things" };
      },
      done() { if (house.human) house.human.range = [470, 1490]; } },
    { name: "wake", goal: "Navi: lick Laku awake", mark: { x: TOWELS_X, y: 290 }, start: { leader: "navi", navi: { x: 2180 }, laku: { x: TOWELS_X, action: "sleep" } },
      test: () => !["sleep", "wake"].includes(game.dogs.laku.action),
      done() { if (game.dogs.laku.action) startAction(game.dogs.laku, null); },
      hint: () => friendToLick(game.leader) ? null : walkHint(TOWELS_X),
      talk: [
        ["laku", "Warm water. Soft towels. Why run?"],
        ["navi", "The SHAMPOO did it! It is full of LOTION!"],
        ["laku", "It was not the shampoo."],
        ["navi", "To the front door!"],
        ["laku", "Fine. If somebody comes, I sleep."],
        ["laku", "Nobody washes a sleeping dog."],
      ] },
    { name: "escape", goal: "Laku: walk to the front door", mark: { x: FRONT_DOOR_X, y: 290 }, start: { leader: "laku", laku: { x: 2200, facing: -1 }, navi: { x: 1960, facing: -1 } },
      enter() { house.human.range = [430, 1980]; },
      test: () => game.dogs.laku.x < 305,
      hint() {
        const { leader } = game, { human } = house;
        if (leader.name === "navi") return isHidden(leader) ? { key: "F", text: "call the human" } : swapHint("laku");
        const isComing = (leader.x - human.x) * human.facing > 0 && Math.abs(leader.x - human.x) < 420;
        if (leader.action === "sleep") return isComing ? { key: "...", text: "you are a rug" } : { key: "←", text: "walk on" };
        return isComing ? { key: "↓", text: "sleep!" } : { key: "←", text: "walk" };
      },
      talk: [["navi", "Closed! I will dig!"], ["laku", "Step aside, young one."]] },
    { name: "door", goal: "Laku: bark at the door", mark: { x: FRONT_DOOR_X, y: 200 }, start: { leader: "laku", laku: { x: 270, facing: -1 }, navi: { x: 330, facing: -1 } },
      enter() { Object.assign(house.human, { range: [470, 1200], goal: null }); },
      test: () => house.isDoorOpen && house.doorIn < -0.9,
      hint: () => game.leader.name === "navi" ? swapHint("laku") : game.leader.x < 350 ? { key: "F", text: "bark" } : { key: "←", text: "to the door" },
      done() { house.isDoorOpen = true; },
      talk: [] },
    { name: "rain", place: "street", goal: "Enjoy the rain", start: { leader: "navi", navi: { x: 420 }, laku: { x: 350 } },
      enter() {
        talk([
          ["navi", "FREE! We escaped the WATER!"],
          ["navi", "..."],
          ["navi", "It is raining."],
          ["laku", "I like the rain."],
          ["human", "Well. That was easy."],
          ["human", "Now you two smell like wet dog. Groomer!"],
          ["navi", "The thief has an APPOINTMENT!"],
          ["laku", "Nobody ever asks me."],
        ]);
      },
      test: () => game.stepTime > 0.5 },
    { ...ENDING_SCENE, place: "street", goal: null, start: { leader: "navi", navi: { x: 420 }, laku: { x: 350 } } },
  ],
  update(seconds) {
    if (journey.placeName === "street") return updateRain(seconds);
    const { logan } = house;
    if (!logan.hasSpoken && !game.speech && !isTalking() && Math.abs(game.leader.x - logan.x) < 90) {
      logan.hasSpoken = true;
      sayAloud("logan", "I am clean. I only smell of sausage.");
    }
    const [pekka] = journey.family;
    if (!pekka.hasSpoken && !game.speech && !isTalking() && Math.abs(game.leader.x - pekka.x) < 60) {
      pekka.hasSpoken = true;
      answerDog(pekka, game.leader, "secret");
    }
    // the bark has to reach the human, then the door opens
    if (game.leader.name === "navi" && this.isHunted() && !journey.isLocked) {
      takeCover(game.leader, seconds);
      pretend(game.leader);
    }
    if (house.isDoorOpen || house.doorIn > 0) house.doorIn -= seconds;
    if (house.doorIn < 0 && !house.isDoorOpen) {
      house.isDoorOpen = true;
      playEffect("creak");
    }
  },
  onBark(dog) {
    if (journey.placeName === "street") return;
    if (game.save.scene === "door" && dog.name === "laku" && dog.x < 390) {
      if (house.doorIn > 0 || house.isDoorOpen) return;
      house.doorIn = 1.3;
      sayAloud("human", "Coming! Who is it?");
    } else if (this.isHunted()) callHuman(dog);
  },
  refuseSwap: () => ["sneak", "wake"].includes(game.save.scene) ? "Laku is asleep." : null,
  dogLook: (dog) => journey.placeName === "street" ? "wet" : dog.isMuddy ? "muddy" : null,
  printColour: (dog) => dog.isMuddy ? "rgba(74, 48, 32, 0.6)" : null,
  drawFront(brush, camera, width) {
    if (journey.placeName === "street") drawRain(brush, camera, width);
  },
  drawSmells() {
    const { human } = house;
    if (!human || !this.isHunted() || game.calm < 0.05) return;
    // the nose always knows where the human is, even behind walls
    const { camera } = game, x = Math.max(camera.x + 14, Math.min(camera.x + view.width - 14, human.x));
    drawScentCurl(x, 300, "214, 160, 240", 0.9 * game.calm, 5);
    drawScentCurl(x + 7, 322, "214, 160, 240", 0.8 * game.calm, 8);
    if (x !== human.x) drawText(x < human.x ? "→" : "←", x - 4, 326, "#e3c2f5", { shadow: INK });
  },
  drawPanel(right) {
    if (journey.placeName === "house" && this.isHunted() && isHidden(game.leader)) drawCounter(right, "HIDDEN");
  },
  drawPhoto(width, height) {
    const corner = { x: 860, y: 252 };
    screen.translate(-corner.x, -corner.y);
    screen.drawImage(pictures["places/street-far"], corner.x, corner.y, width, 60, corner.x, corner.y, width, 60);
    screen.drawImage(pictures["places/pavement"], corner.x, corner.y, width, height, corner.x, corner.y, width, height);
    drawPosing("laku", 920, 360, "wet");
    drawPosing("navi", 984, 360, "wet");
    drawRain(screen, corner, width);
  },
};
