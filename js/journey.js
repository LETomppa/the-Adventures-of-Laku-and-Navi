// Walking through places: chapters 3 to 7, and free roaming.
const PLACES = {};   // every file in js/places adds one
const CHAPTERS = {}; // chapters 3 to 7, by number

const TITLE_SECONDS = 2.6;
const PRINT_LIMIT = 150;
const DOOR_SECONDS = 0.35;

const journey = {
  placeName: "", number: 0, rules: {}, isRoaming: false, isLocked: false,
  time: 0, titleTime: 0, prints: [], people: {}, activity: null, fade: 0, fadeGoal: 0, afterFade: null, notice: null, family: [], familyBefore: [], room: null,
};

function isJourney() {
  const shown = game.mode === "controls" ? game.returnMode : game.mode;
  return game.playMode === "journey" && !["title", "chapters", "album", "credits"].includes(shown);
}

// Runs a rule of the current chapter or of free roaming, if there is one.
function callRule(name, ...details) {
  return journey.rules[name]?.(...details);
}

function scenery() {
  return PLACES[journey.placeName];
}

// ---------- starting ----------

function enterPlace(name, rules, starts) {
  journey.familyBefore = journey.isRoaming && journey.placeName === name ? journey.family : [];
  journey.placeName = name;
  journey.rules = rules;
  Object.assign(journey, { isLocked: false, areDogsHidden: false, prints: [], people: {}, family: [], activity: null, time: 0, room: starts.room ?? null });
  const parts = PLACES[name];
  place = { ...parts, ...rules.placeChanges, walls: parts.walls?.map((wall) => ({ ...wall })) ?? [], room: { ...parts.room } };
  Object.assign(game, { bits: [], finds: [], words: [], talk: [], speech: null, answerIn: 0, stepTime: 0 });
  Object.assign(game.scent, { time: Infinity, x: 0, y: 0, target: null, waiting: [], foundPlate: false });
  const { laku, navi } = game.dogs = { laku: makeDog("laku"), navi: makeDog("navi") };
  const { leader = "navi" } = starts;
  for (const dog of [laku, navi]) {
    const { x, facing = 1, action = null } = starts[dog.name];
    Object.assign(dog, { x, y: place.room.floor, facing, action });
  }
  game.leader = game.dogs[leader];
  game.follower = leader === "navi" ? laku : navi;
  setHearing(leader === "laku");
  game.calm = leader === "laku" ? 1 : 0;
  setSong(rules.song ?? parts.song);
  parts.prepare?.();
  callRule("setUp");
  moveCamera(Infinity);
}

function startChapter(number, sceneName = null) {
  const chapter = CHAPTERS[number], scene = chapter.steps.find(({ name }) => name === sceneName) ?? chapter.steps[0];
  Object.assign(game.save, { chapter: number, scene: scene.name });
  writeSave();
  game.mode = game.playMode = "journey";
  Object.assign(journey, { number, isRoaming: false, fade: 1, fadeGoal: 0, afterFade: null, notice: null });
  // everything that already happened is in place again
  const passed = chapter.steps.slice(0, chapter.steps.indexOf(scene));
  const lastStart = [...passed, scene].filter(({ start }) => start).at(-1).start;
  enterPlace(scene.place ?? chapter.place, chapter, scene.start ?? lastStart);
  for (const step of passed) step.done?.();
  Object.assign(game, { finds: [], words: [] });
  scene.enter?.();
  journey.titleTime = passed.length ? 0 : TITLE_SECONDS;
  if (!passed.length) talk(chapter.intro ?? []);
}

function currentScene() {
  return CHAPTERS[journey.number].steps.find(({ name }) => name === game.save.scene);
}

function goToScene(name) {
  const { steps } = CHAPTERS[journey.number];
  game.save.scene = name;
  game.stepTime = 0;
  writeSave();
  steps.find((step) => step.name === name).enter?.();
}

function finishChapter() {
  const { save } = game;
  save.finished = [...new Set([...save.finished ?? [], journey.number])];
  if (journey.number === LAST_CHAPTER) Object.assign(save, { isStoryFinished: true, chapter: LAST_CHAPTER + 1, scene: null });
  showPhoto(journey.number);
}

// Fades to black, does something, and fades in again.
function fadeAndDo(deed) {
  if (journey.afterFade) return;
  journey.fadeGoal = 1;
  journey.afterFade = deed;
}

// ---------- every frame ----------

function updateJourney(seconds) {
  journey.time += seconds;
  updateFade(seconds);
  if (journey.titleTime > 0) {
    journey.titleTime -= seconds;
    if (pressed.has("confirm") && journey.titleTime < TITLE_SECONDS - 0.2) journey.titleTime = 0;
    if (journey.titleTime > 0) return;
    pressed.delete("confirm");
  }
  if (pressed.has("swap") && !journey.isLocked) {
    const refusal = callRule("refuseSwap");
    if (refusal) say(refusal, game.leader.x, game.leader.y - 78, { hasPlate: true });
    else return swapDogs();
  }
  moveDogs(seconds);
  if (!isJourney()) return;
  for (const dog of [game.leader, game.follower]) {
    leavePrints(dog);
    if (dog.onGround && !dog.platform && !isOverPit(dog.x)) dog.groundX = dog.x;
    if (dog.y > place.room.floor + 26) fallInWater(dog);
  }
  collectBalls();
  game.scent.time += seconds;
  scenery().update?.(seconds);
  callRule("update", seconds);
  updateTalk(seconds);
  if (journey.notice && (journey.notice.time += seconds) > journey.notice.life) journey.notice = null;
  if (journey.isRoaming) updateRoaming();
  else updateScenes(seconds);
}

function updateFade(seconds) {
  const change = seconds / DOOR_SECONDS;
  journey.fade += Math.max(-change, Math.min(change, journey.fadeGoal - journey.fade));
  if (journey.fade < 1 || !journey.afterFade) return;
  const deed = journey.afterFade;
  journey.afterFade = null;
  journey.fadeGoal = 0;
  deed();
}

function updateScenes(seconds) {
  if (isTalking() || journey.afterFade) return;
  game.stepTime += seconds;
  const scene = currentScene(), { steps } = CHAPTERS[journey.number];
  if (!scene.test()) return;
  scene.done?.();
  const next = steps[steps.indexOf(scene) + 1];
  playEffect("treat");
  if (next.place && next.place !== journey.placeName) {
    fadeAndDo(() => {
      enterPlace(next.place, CHAPTERS[journey.number], next.start);
      talk(scene.talk ?? []);
      goToScene(next.name);
    });
    return;
  }
  talk(scene.talk ?? []);
  goToScene(next.name);
}

// The last scene of every chapter: wait for the talk to end, then take the photo.
const ENDING_SCENE = { name: "ending", test: () => (finishChapter(), false) };

// ---------- paws, water and tennis balls ----------

function leavePrints(dog) {
  const colour = callRule("printColour", dog);
  if (!colour || !dog.onGround || dog.platform) return;
  dog.printTick = (dog.printTick ?? 0) + Math.abs(dog.distance - (dog.printedAt ?? dog.distance));
  dog.printedAt = dog.distance;
  if (dog.printTick < 15) return;
  dog.printTick = 0;
  dog.printSide = -(dog.printSide ?? 1);
  journey.prints.push({ x: dog.x - dog.facing * 14, y: place.room.floor + 1 + dog.printSide, colour });
  if (journey.prints.length > PRINT_LIMIT) journey.prints.shift();
}

function fallInWater(dog) {
  const pit = place.pits.find(({ left, right }) => dog.x > left - 20 && dog.x < right + 20);
  playEffect("splash");
  throwBits(dog.x, place.room.floor + 4, ["#9cc9dc", "#dff1f4", "#5c93ad"], 22, 230);
  // back to the side it came from
  const isFromLeft = (dog.groundX ?? pit.left) <= pit.left + 8;
  Object.assign(dog, { x: isFromLeft ? pit.left - 40 : pit.right + 40, y: place.room.floor, speed: 0, fall: 0, onGround: true, platform: null, action: null, isClimbing: false });
  callRule("onSplash", dog);
}

function collectBalls() {
  const { balls = [], } = scenery(), found = game.save.balls ??= [];
  balls.forEach((ball, index) => {
    const name = `${journey.placeName}-${index}`;
    if (found.includes(name)) return;
    for (const dog of [game.leader, game.follower]) {
      if (Math.abs(dog.x - ball.x) > 30 || dog.y < ball.y - 34 || dog.y - dog.lift > ball.y + 40 || found.includes(name)) continue;
      found.push(name);
      playEffect("treat");
      throwBits(ball.x, ball.y - 6, ["#d8e34a", PAPER], 14, 150);
      say(`TENNIS BALL ${found.length}/${ballCount()}`, ball.x, ball.y - 74, { colour: GOLD, life: 1.6, hasPlate: true });
      if (found.length === ballCount()) announce("ALL TENNIS BALLS!", "Bow ties for ever. You earned them.", 5);
      writeSave();
    }
  });
}

function ballCount() {
  return Object.values(PLACES).reduce((sum, { balls = [] }) => sum + balls.length, 0);
}

// ---------- things dogs do, used by the shared dog buttons ----------

function sniffHere(dog) {
  Object.assign(game.scent, { time: 0, x: dog.x + dog.facing * 38, y: dog.y - 20 });
  scenery().onSniff?.(dog);
  callRule("onSniff", dog);
  if (journey.isRoaming) sniffForCases(dog);
}

// Places have dig spots: { x, dirt, isDug, isHidden }.
function digSpotNear(dog) {
  const spots = (place.digSpots ?? []).filter((spot) => !spot.isDug && !spot.isHidden && dog.y === place.room.floor && Math.abs(spot.x - dog.x) < 58);
  return spots.sort((first, second) => Math.abs(first.x - dog.x) - Math.abs(second.x - dog.x))[0] ?? null;
}

function finishDigging(dog) {
  startAction(dog, null);
  const spot = dog.digSpot;
  spot.isDug = true;
  if (spot.caseName) return findCaseItem(CASES.find(({ name }) => name === spot.caseName));
  throwBits(spot.x, place.room.floor - 10, [spot.dirt, "#33272a"], 26, 260);
  callRule("onDug", spot, dog);
}

// ---------- Logan, wherever he is visiting ----------

function makeLogan(x) {
  return { name: "logan", x, y: place.room.floor, height: 98, facing: 1, speed: 0, onGround: true, action: null, lickedLine: 0 };
}

// A person, not a dog or a hedgehog.
function tallSpeaker() {
  const speaker = game.speech ? journey.people[game.speech.who] : null;
  return speaker?.height > 180 ? speaker : null;
}

// ---------- words for the panels ----------

function sceneGoal() {
  if (journey.isRoaming) return roamGoal();
  const { goal, mark } = currentScene();
  return { goal: typeof goal === "function" ? goal() : goal, mark: typeof mark === "function" ? mark() : mark };
}

function sceneHint() {
  if (journey.isLocked) return null;
  return journey.isRoaming ? roamHint() : currentScene().hint?.() ?? null;
}

// Shows a short text in the middle of the screen, for records and names of places.
function announce(text, detail = "", life = 2.4) {
  // a dog high up is not covered
  const isLow = game.leader.y - game.camera.y < 190;
  journey.notice = { text, detail, life, isLow, time: 0 };
}
