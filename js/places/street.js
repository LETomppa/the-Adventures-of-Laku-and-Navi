// The street in front of the house, with the bus stop.
const street = { walkers: [], wait: 0, bus: null, pigeon: null };

// How people behave when a dog greets or barks. at: middle of the head above the ground.
const WALKERS = {
  postman: { isSuspect: true, speed: 78, stride: 17, height: 220, shocked: "Not again!", greeted: "Eh... hello?" },
  "sneaky-postman": { isSuspect: true, speed: 78, stride: 17, height: 220, shocked: "My disguise!", greeted: "I am Grandma. Really." },
  grandma: { speed: 52, stride: 9, height: 200, shocked: "Oh my!", greeted: "What a good boy!" },
  jogger: { speed: 150, stride: 28, height: 226, shocked: "Whoa!", greeted: "Hi, Navi!" },
  child: { speed: 62, stride: 12, height: 150, shocked: "Loud dog!", greeted: "DOGGY!" },
  "other-dog": { isSuspect: true, speed: 74, stride: 9, height: 100, shocked: "Wuff?!", greeted: "Wuff." },
};
const WALKER_CELL = 180, WALKER_REACH = 170;

function addWalker(name, isFromLeft = Math.random() < 0.5) {
  street.walkers.push({ name, x: isFromLeft ? -90 : 2890, facing: isFromLeft ? 1 : -1, distance: 0, wait: 0, mood: null });
}

function updateWalkers(seconds) {
  for (const walker of street.walkers) {
    const { speed } = WALKERS[walker.name];
    walker.wait -= seconds;
    if (walker.wait > 0) continue;
    const step = speed * (walker.mood === "scared" ? 3.4 : 1) * (journey.activity ? 1 + journey.activity.time / 90 : 1) * seconds;
    walker.x += walker.facing * step;
    walker.distance += step;
  }
  street.walkers = street.walkers.filter((walker) => {
    const isHere = walker.x > -100 && walker.x < 2900;
    if (!isHere) callRule("onLeft", walker);
    return isHere;
  });
}

// The closest person within reach who has not been dealt with yet.
function walkerNear(dog) {
  return street.walkers.filter((walker) => !walker.mood && Math.abs(walker.x - dog.x) < WALKER_REACH)
    .sort((first, second) => Math.abs(first.x - dog.x) - Math.abs(second.x - dog.x))[0] ?? null;
}

function sayWalker(walker, text) {
  const { height } = WALKERS[walker.name];
  walker.words = { text, until: journey.time + 1.7, height };
}

function updateRain(seconds) {
  street.dropTick = (street.dropTick ?? 0) - seconds;
  if (street.dropTick > 0) return;
  street.dropTick = 0.05;
  const x = game.camera.x + Math.random() * view.width;
  throwBits(x, place.room.floor + 6 + Math.random() * 20, ["#c9e6ec", "#8cc4d4"], 2, 50);
}

function drawRain(brush, camera, width) {
  brush.fillStyle = "rgba(60, 74, 104, 0.34)";
  brush.fillRect(camera.x, camera.y, width, 420);
  brush.fillStyle = "rgba(205, 226, 238, 0.6)";
  for (let drop = 0; drop < 170; drop++) {
    const speed = 420 + drop % 5 * 50, fall = (game.time * speed + drop * 131) % 420;
    brush.fillRect(snap(camera.x + (drop * 73 + 400 - fall * 0.12) % (width + 30)), snap(fall), 1, 11);
  }
}

// ---------- the bus ----------

function callBus(door) {
  journey.isLocked = true;
  const width = pictures["places/bus"].width;
  street.bus = { x: door.x + 900, stop: door.x - width / 2, time: 0, door };
  playEffect("bus");
  return true;
}

// It arrives, both dogs step in, and it drives on.
function updateBusRide(seconds) {
  const { bus } = street;
  if (!bus) return;
  bus.time += seconds;
  if (!bus.isLeaving) {
    bus.x += (bus.stop - bus.x) * (1 - Math.exp(-seconds * 3.4));
    if (bus.time < 2) return;
    bus.isLeaving = journey.areDogsHidden = true;
    bus.speed = 0;
    playEffect("bus");
    return;
  }
  bus.speed += 420 * seconds;
  bus.x -= bus.speed * seconds;
  if (bus.time > 3) fadeAndDo(() => goThroughDoor(bus.door));
}

// ---------- the place ----------

PLACES.street = {
  title: "THE STREET", song: "yard",
  room: { width: 2800, height: 400, floor: 352, left: 40, right: 2690 },
  platforms: [{ left: 1534, right: 1662, top: 290, depth: 3 }, { left: 2144, right: 2396, top: 288, depth: 3 }],
  pictures: ["street-far", "pavement", "bus", ...Object.keys(WALKERS)],
  balls: [{ x: 1638, y: 283 }, { x: 2270, y: 281 }, { x: 2678, y: 346 }],
  nap: { x: 1598, name: "In front of the bench" },
  tip: "Buses to the groomer and the forest →",
  doors: [
    { x: 158, to: "house", at: 210, label: "go inside" },
    { x: 2126, to: "groomer", at: 110, label: "bus to the groomer", isBus: true },
    { x: 2384, to: "forest", at: 80, label: "bus to the forest", isBus: true },
  ],
  floorColour: "#a09a90", emptyDig: "Just pavement.",
  prepare() {
    Object.assign(street, { walkers: [], wait: 1, bus: null, pigeon: { x: 1430, y: 350, isAway: false, time: 0 } });
  },
  update(seconds) {
    updateWalkers(seconds);
    updateBusRide(seconds);
    const { pigeon } = street;
    pigeon.time += seconds;
    if (pigeon.isAway) Object.assign(pigeon, { x: pigeon.x + 130 * seconds, y: pigeon.y - 110 * seconds });
    if (pigeon.isAway && pigeon.time > 9) Object.assign(pigeon, { x: 1000 + Math.random() * 1000, y: 350, isAway: false, time: 0 });
  },
  drawBack(brush, camera, width) {
    drawFarLayer(brush, "street-far", camera, width);
    drawLayer(brush, "pavement", camera, width);
  },
  drawThings(brush) {
    drawPigeon(brush, street.pigeon);
    for (const walker of street.walkers) {
      const { stride } = WALKERS[walker.name], frame = walker.wait > 0 ? walker.mood === "happy" ? 8 : 9 : Math.floor(walker.distance / stride) % 8;
      drawBlocks(brush, walker.x, place.room.floor, [["rgba(38, 26, 26, 0.3)", -30, -4, 60, 4]]);
      drawCell(brush, walker.name, frame, WALKER_CELL, walker.x, place.room.floor + 8, walker.facing);
    }
  },
  // the road is in front of everybody
  drawFront(brush) {
    if (street.bus) brush.drawImage(pictures["places/bus"], snap(street.bus.x), 416 - pictures["places/bus"].height);
  },
};

// ---------- free roaming ----------

const PATROL_SECONDS = 60;
const PATROL_CAST = ["postman", "grandma", "sneaky-postman", "jogger", "child", "postman", "grandma", "other-dog", "other-dog"];

PLACES.street.roam = {
  setUp: () => addWalker("postman", false),
  stations: [{ x: 1336, label: "street patrol", start: () => {
    street.walkers = [];
    street.wait = 0;
    startActivity("patrol", { points: 0 });
  } }],
  update(seconds) {
    const { activity } = journey;
    street.wait -= seconds;
    // Navi's enemies: dogs who do not live here
    const enemy = street.walkers.find(({ name, isSeen, x }) => name === "other-dog" && !isSeen && Math.abs(x - game.dogs.navi.x) < 330);
    if (enemy) {
      enemy.isSeen = true;
      if (!activity && !game.speech && !isTalking()) sayAloud("navi", "A STRANGE DOG! On MY street!");
    }
    if (street.wait <= 0 && !street.bus) {
      street.wait = activity ? 3.4 - activity.time / 40 : 5 + Math.random() * 5;
      if (street.walkers.length < 4) addWalker(PATROL_CAST[Math.floor(Math.random() * PATROL_CAST.length)]);
    }
    if (!activity) return;
    activity.time += seconds;
    if (activity.time > PATROL_SECONDS) finishActivity(Math.max(0, activity.points), "PATROL");
  },
  onLeft(walker) {
    if (journey.activity && !walker.mood) countPatrol(walker, -3, "missed");
  },
  onBark(dog) {
    if (!street.pigeon.isAway && Math.abs(street.pigeon.x - dog.x) < 260) {
      Object.assign(street.pigeon, { isAway: true, time: 0 });
      playEffect("flutter");
    }
    const walker = walkerNear(dog);
    if (!walker) return;
    const { isSuspect, shocked } = WALKERS[walker.name];
    sayWalker(walker, shocked);
    if (isSuspect) Object.assign(walker, { mood: "scared", facing: Math.sign(walker.x - dog.x) || 1 });
    else Object.assign(walker, { mood: "shocked", wait: 1.6 });
    countPatrol(walker, isSuspect ? 10 : -5, isSuspect ? "CAUGHT!" : "A friend!");
  },
  onTrick(dog) {
    const walker = walkerNear(dog);
    if (!walker) return;
    const { isSuspect, greeted } = WALKERS[walker.name];
    sayWalker(walker, greeted);
    Object.assign(walker, { mood: "happy", wait: 1.8, facing: Math.sign(dog.x - walker.x) || 1 });
    if (!isSuspect) say("♥", walker.x, place.room.floor - WALKERS[walker.name].height - 26, { colour: "#f08a92", size: 2 });
    countPatrol(walker, isSuspect ? -5 : 10, isSuspect ? "A suspect!" : "GREETED!");
  },
  // faces show who is a suspect
  hidesPanels: () => Boolean(journey.activity),
  goal: () => journey.activity ? "Bark at suspects, paw to friends" : null,
  hint() {
    if (journey.activity) return game.leader.name === "laku" ? swapHint("navi") : journey.activity.time < 8 ? { key: "1 / F", text: "greet or bark" } : null;
    return walkerNear(game.leader) && game.leader.name === "navi" ? { key: "1 / F", text: "greet or bark" } : null;
  },
  drawPanel(right) {
    const { activity } = journey;
    if (activity) drawCounter(right, `${Math.ceil(PATROL_SECONDS - activity.time)} s  ${activity.points} p`);
  },
  drawOver(camera) {
    for (const { x, words, name } of street.walkers) {
      if (words && words.until > journey.time && x > camera.x && x < camera.x + view.width) drawSpeechBubble(name, words.text, x, place.room.floor - words.height, camera);
    }
  },
};

function countPatrol(walker, points, text) {
  if (!journey.activity) return;
  journey.activity.points += points;
  playEffect(...points > 0 ? ["goodCall", 3] : ["nothing"]);
  say(`${text} ${points > 0 ? "+" : ""}${points}`, Math.max(game.camera.x + 60, Math.min(game.camera.x + view.width - 60, walker.x)), 150, { colour: points > 0 ? GOLD : "#f08a92", hasPlate: true, life: 1.4 });
}
