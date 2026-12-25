// Free roaming: doors between the places, things to do, and records.
const ROAM_START = { place: "house", x: 640 };

// Records are kept in the save. "low" means that a smaller number is better. medals: what one, two and three paws take.
const ACTIVITIES = [
  { name: "treats", place: "KITCHEN", title: "Treat hunt", unit: " s", isLow: true, medals: [70, 48, 32] },
  { name: "guard", place: "HOUSE", title: "Guard duty", unit: " points", medals: [2500, 7000, 14000] },
  { name: "slide", place: "HOUSE", title: "Longest slide", unit: " m", medals: [0.8, 1.2, 1.5] },
  { name: "leaves", place: "YARD", title: "Leaf dash", unit: " s", isLow: true, medals: [15, 9, 6.5] },
  { name: "patrol", place: "STREET", title: "Street patrol", unit: " points", medals: [50, 100, 150] },
  { name: "photos", place: "GROOMER", title: "Photo shoot", unit: " photos", medals: [4, 10, 18] },
  { name: "flight", place: "GROOMER", title: "Longest flight", unit: " s", medals: [2.5, 5, 10] },
  { name: "smells", place: "FOREST", title: "Smell test", unit: " in a row", medals: [2, 4, 7] },
];

function startRoaming(save) {
  game.save = save;
  game.returnToRoaming = false;
  game.mode = game.playMode = "journey";
  Object.assign(journey, { number: 0, isRoaming: true, titleTime: 0, fade: 1, fadeGoal: 0, afterFade: null });
  goThroughDoor({ to: save.roamPlace?.place ?? ROAM_START.place, at: save.roamPlace?.x ?? ROAM_START.x, room: save.roamPlace?.room });
  if (save.hasSeenList) return;
  save.hasSeenList = true;
  writeSave();
  game.mode = "list";
}

// facing -1: they come in at the right end of a room.
function goThroughDoor({ to, at, room, facing = 1 }) {
  const leader = game.leader?.name ?? "navi";
  const starts = { room, leader, laku: { x: at + (leader === "laku" ? 0 : -46), facing }, navi: { x: at + (leader === "navi" ? 0 : 46 * facing), facing } };
  enterPlace(to, PLACES[to].roam ?? {}, starts);
  game.save.roamPlace = { place: to, x: at, room: journey.room };
  prepareCases();
  writeSave();
  const { title, balls } = PLACES[to], found = balls.filter((_, index) => game.save.balls.includes(`${to}-${index}`)).length;
  announce(ROOMS[journey.room]?.title ?? title, PLACES[to].tip ?? `Tennis balls ${found}/${balls.length}`, 2.2);
}

function doorNear(dog) {
  if (!dog.onGround || dog.platform) return null;
  return (scenery().doors ?? []).find(({ x, inRoom = null }) => inRoom === journey.room && Math.abs(x - dog.x) < 44) ?? null;
}

function updateRoaming() {
  updateCases();
  if (pressed.has("list")) game.mode = "list";
  if (pressed.has("map")) game.mode = "map";
  if (game.leader.onGround) game.save.roamPlace.x = Math.round(game.leader.x);
  const { laku } = game.dogs, { nap } = scenery(), naps = game.save.naps ??= [];
  if (nap && laku.action === "sleep" && laku.actionTime > 1.2 && Math.abs(laku.x - nap.x) < 60 && !naps.includes(journey.placeName)) {
    naps.push(journey.placeName);
    playEffect("treat");
    const napCount = Object.values(PLACES).filter((parts) => parts.nap).length;
    if (naps.length === napCount) announce("MASTER OF NAPS!", "Six beds tested. All good.", 5);
    else announce("A GOOD NAP", `${nap.name}. ${naps.length}/${napCount}`);
    writeSave();
  }
}

// ---------- things to do ----------

function startActivity(name, details = {}) {
  journey.activity = { name, time: 0, ...details };
  playEffect("goodCall", 4);
  announce("GO!", "", 1);
}

function finishActivity(value, title) {
  const { name } = journey.activity;
  journey.activity = null;
  announceResult(name, value, title);
}

// Places have stations: { x, label, start, hasNoSign }.
function stationNear(dog) {
  if (!dog.onGround || dog.platform || journey.activity) return null;
  return (journey.rules.stations ?? []).find((station) => Math.abs(station.x - dog.x) < 40) ?? null;
}

// Doors, buses and stations all use the E button.
function useSpot(dog) {
  if (callRule("skill", dog) || talkAboutCase(dog)) return true;
  const station = stationNear(dog);
  if (station) {
    station.start(dog);
    return true;
  }
  const door = journey.activity ? null : doorNear(dog);
  if (!door) return false;
  if (door.isBus) return callBus(door);
  playEffect("creak");
  fadeAndDo(() => goThroughDoor(door));
  return true;
}

function roamGoal() {
  return { goal: callRule("goal") ?? caseGoal(), mark: callRule("mark") ?? caseMark() };
}

// A place where Laku has not slept yet.
function isAtNap(dog) {
  const { nap } = scenery();
  return journey.isRoaming && !journey.activity && nap && dog.onGround && !dog.platform && Math.abs(dog.x - nap.x) < 56 && !(game.save.naps ?? []).includes(journey.placeName);
}

function roamHint() {
  const hint = caseHint() ?? callRule("hint");
  if (hint) return hint;
  const station = stationNear(game.leader);
  if (station) return { key: "E", text: station.label };
  const door = journey.activity ? null : doorNear(game.leader);
  if (door) return { key: "E", text: door.label };
  const { leader, follower } = game;
  if (isAtNap(leader)) return leader.name === "laku" ? { key: "↓", text: "nap here" } : { key: "TAB", text: "Laku can nap here" };
  return leader.name === "navi" && follower.action === "sleep" && Math.abs(leader.x - follower.x) > 160 ? { key: "R", text: "at his ear wakes Laku" } : null;
}

// Returns true when the result is the best so far.
function saveRecord(name, value) {
  const { isLow } = ACTIVITIES.find((activity) => activity.name === name), records = game.save.records ??= {}, best = records[name];
  if (best !== undefined && (isLow ? value >= best : value <= best)) return false;
  records[name] = value;
  writeSave();
  return true;
}

function recordText({ name, unit }) {
  const best = name === "guard" ? game.save.best || undefined : game.save.records?.[name];
  return best === undefined ? "-" : `${Number.isInteger(best) ? best : best.toFixed(1)}${unit}`;
}

function medalCount(activity) {
  const best = activity.name === "guard" ? game.save.best : game.save.records?.[activity.name];
  return best ? activity.medals.filter((goal) => activity.isLow ? best <= goal : best >= goal).length : 0;
}

function announceResult(name, value, title) {
  const activity = ACTIVITIES.find((entry) => entry.name === name), medalsBefore = medalCount(activity), isRecord = value > 0 && saveRecord(name, value), medals = medalCount(activity);
  playEffect(isRecord ? "finish" : "treat");
  const text = `${Number.isInteger(value) ? value : value.toFixed(1)}${activity.unit}`;
  announce(`${title} ${text}`, medals > medalsBefore ? ["", "One paw!", "Two paws!", "Three paws! Perfect!"][medals] : isRecord ? "A new record!" : `Best: ${recordText(activity)}`, 3.4);
}
