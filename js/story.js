// Chapter 1 is a list of steps. Each step has a goal, and a test that tells when it is reached.
const STEP_TESTS = {
  plate: () => game.dogs.navi.platform?.top === PLATE.top && Math.abs(game.dogs.navi.x - PLATE.x) < 60,
  wake: () => !["sleep", "wake"].includes(game.dogs.laku.action),
  sniff: () => game.scent.foundPlate && game.scent.time > 1.3,
  ask: isLeaderByWatcher,
  treats: () => treatsFound() === TREAT_COUNT,
  pay: () => payWatcher.count === TREAT_COUNT,
  sneak: () => game.save.isCupboardOpen,
  window: () => game.dogs.navi.platform?.isWindowSill && game.dogs.navi.action === "sit",
};

function currentStep() {
  return STORY.find((step) => step.name === game.save.step);
}

function isStepBefore(name) {
  const order = STORY.map((step) => step.name);
  return order.indexOf(game.save.step) < order.indexOf(name);
}

function isLeaderByWatcher() {
  return game.leader.y === ROOM.floor && Math.abs(game.leader.x - WATCHER_X) < 115;
}

function isWatcherTickled() {
  const { navi } = game.dogs;
  return navi.action === "lick" && navi.licked === game.watcher;
}

function isCupboardGuarded() {
  return game.mode === "playing" && isStepBefore("window") && !game.save.isCupboardOpen && !isWatcherTickled();
}

// ---------- talking ----------

function talk(lines) {
  game.talk.push(...lines);
  if (!game.speech?.isStory) game.speech = null;
}

function isTalking() {
  return game.talk.length > 0 || Boolean(game.speech?.isStory);
}

function sayAloud(who, text, isStory = false) {
  game.speech = { who, text, time: 0, life: 1.3 + text.length * 0.05, isStory };
}

function updateTalk(seconds) {
  if (game.speech) {
    game.speech.time += seconds;
    if (game.speech.isStory && pressed.has("confirm")) game.speech.time = Infinity;
    if (game.speech.time < game.speech.life) return;
    game.speech = null;
    game.watcherQuiet = 6;
  }
  const line = game.talk.shift();
  if (!line) return;
  const [who, text, deed] = line;
  sayAloud(who, text, true);
  if (deed === "bark" && isGuarding()) barkFromSeat();
  else if (deed === "bark" && game.dogs[who].onGround) bark(game.dogs[who]);
  else if (deed && deed !== "bark") playEffect(deed);
  else playEffect(`${who}Mutter` in EFFECTS ? `${who}Mutter` : "humanMutter");
}

// ---------- steps ----------

function goToStep(name) {
  game.save.step = name;
  game.stepTime = 0;
  writeSave();
}

function updateStory(seconds) {
  updateTalk(seconds);
  keepBehindWatcher(game.leader, seconds);
  keepBehindWatcher(game.follower, seconds);
  if (isTalking()) return;
  const step = currentStep();
  game.stepTime += seconds;
  if (step.name === "done") {
    if (!game.save.isFinished) showPhoto(1);
    return;
  }
  if (step.name === "pay") payWatcher(seconds);
  if (!STEP_TESTS[step.name]()) return;
  goToStep(STORY[STORY.indexOf(step) + 1].name);
  playEffect("treat");
  talk(step.talk);
}

// The treats fly to the labrador one by one.
function payWatcher(seconds) {
  if (payWatcher.count === 0 && !isLeaderByWatcher()) return;
  payWatcher.wait -= seconds;
  if (payWatcher.wait > 0) return;
  payWatcher.wait = PAY_SECONDS;
  payWatcher.count++;
  playEffect("munch");
  throwBits(WATCHER_X - 9, ROOM.floor - 68, ["#e2a85a", "#f8d695", "#a5702f"], 6, 90);
}
Object.assign(payWatcher, { count: 0, wait: 0 });

// Nobody gets past him while his eyes are open.
function keepBehindWatcher(dog, seconds) {
  const limit = WATCHER_X - 34;
  if (!isCupboardGuarded() || dog.y < PLATE.top + 20 || dog.x <= limit) return;
  const wasBehind = dog.x > WATCHER_X;
  dog.x = Math.max(limit, dog.x - 300 * seconds);
  dog.speed = Math.min(0, dog.speed);
  if (dog !== game.leader || isTalking() || game.stepTime < (game.nextRefusal ?? 0)) return;
  game.nextRefusal = game.stepTime + 4;
  sayAloud("logan", wasBehind ? "Nice try, old friend." : REFUSALS[game.refusals++ % REFUSALS.length]);
}

function canOpenCupboard(dog) {
  return !isJourney() && game.save.step === "sneak" && dog.name === "laku" && isWatcherTickled() && dog.x > WATCHER_X - 6;
}

function openCupboard() {
  startAction(game.dogs.laku, "sniff");
  game.save.isCupboardOpen = true;
  startAction(game.dogs.navi, null);
  playEffect("creak");
  throwBits(CUPBOARD.x + 32, ROOM.floor - 40, ["#86694a", "#c79a63", PAPER], 16, 200);
  game.finds.push({ kind: "string", x: CUPBOARD.x - 6, y: ROOM.floor - 40, fall: -380, time: 0, life: 7 });
  game.finds.push({ kind: "feather", x: CUPBOARD.x + 48, y: ROOM.floor - 40, fall: -380, time: 0, life: 7 });
}

// ---------- hints ----------

const walkHint = (x) => ({ key: game.leader.x < x ? "→" : "←", text: "walk" });
const swapHint = (name) => ({ key: "TAB", text: `play as ${DOGS[name].title}` });

const STEP_HINTS = {
  plate() {
    if (game.leader.platform?.top === PLATE.top) return walkHint(PLATE.x);
    if (game.leader.x > 1330) return { key: "SPACE", text: "stool, then counter" };
    return game.save.lessons.includes("walk") ? { key: "SPACE", text: "jump" } : { key: "← →", text: "walk, run" };
  },
  wake: () => friendToLick(game.leader) === game.dogs.laku ? { key: "R", text: "lick his ear" } : walkHint(game.dogs.laku.x),
  sniff() {
    if (game.leader.name === "navi") return swapHint("laku");
    return Math.abs(PLATE.x - game.leader.x) < SNIFF_REACH ? { key: "E", text: "sniff" } : walkHint(PLATE.x);
  },
  ask: () => walkHint(WATCHER_X),
  treats() {
    const { save, leader } = game, smelled = save.sniffed.filter((index) => !save.dug.includes(index));
    if (leader.name === "laku") return smelled.length ? swapHint("navi") : { key: "E", text: "sniff for treats" };
    if (smelled.includes(pileNear(leader))) return { key: "E", text: "dig" };
    if (smelled.length) return { key: "← →", text: "find the glow" };
    return save.hiding.some((index) => !save.dug.includes(index)) ? swapHint("laku") : { key: "SPACE", text: "look up high" };
  },
  pay: () => payWatcher.count ? null : walkHint(WATCHER_X),
  sneak() {
    const { leader } = game;
    if (isWatcherTickled()) {
      if (leader.name === "navi") return swapHint("laku");
      return canOpenCupboard(leader) ? { key: "E", text: "open" } : { key: "→", text: "quick, behind him!" };
    }
    if (leader.name === "laku") return swapHint("navi");
    return friendToLick(leader) === game.watcher ? { key: "R", text: "lick Logan" } : walkHint(WATCHER_X);
  },
  window() {
    if (game.leader.name === "laku") return swapHint("navi");
    return Math.abs(game.leader.x - POUF_X) < 60 ? { key: "SPACE", text: "pouf, then window" } : walkHint(POUF_X);
  },
  done() {
    const lesson = LESSONS.find(({ name }) => !game.save.lessons.includes(name));
    return lesson && (lesson.dog === game.leader.name ? lesson : swapHint(lesson.dog));
  },
};

function currentGoal() {
  return isJourney() ? sceneGoal() : currentStep();
}

function currentHint() {
  if (isTalking()) return { key: "ENTER", text: "next" };
  if (isJourney()) return sceneHint();
  return STEP_HINTS[game.save.step]() ?? null;
}

// ---------- the opening scene ----------

// Moments in seconds when each part of the opening begins.
const OPENING = { dark: 2.6, morning: 4.6, window: 6, alarm: 7, title: 8.6, end: 11 };
const OPENING_SOUNDS = [[2.8, "step"], [3, "step"], [3.2, "step"], [3.4, "sniff"], [3.9, "munch"], [4.1, "munch"], [4.3, "munch"], [7, "sharpBark"], [8.6, "finish"]];

function startOpening() {
  game.playMode = "playing";
  game.mode = "opening";
  game.openingTime = 0;
  pointOpeningCamera();
}

// The plate is shown twice as large.
function openingZoom() {
  return game.mode === "opening" && game.openingTime < OPENING.window ? 2 : 1;
}

function pointOpeningCamera() {
  const zoom = openingZoom(), width = view.width / zoom, height = view.height / zoom;
  const target = zoom > 1 ? { x: PLATE.x, y: PLATE.y } : { x: game.dogs.navi.x + 60, y: 256 };
  const hiddenHeight = ROOM.height - height;
  game.camera.x = Math.max(0, Math.min(ROOM.width - width, target.x - width / 2));
  game.camera.y = hiddenHeight > 0 ? Math.max(0, Math.min(hiddenHeight, target.y - height / 2)) : hiddenHeight / 2;
}

function updateOpening(seconds) {
  const before = game.openingTime;
  game.openingTime += seconds;
  for (const [moment, effect] of OPENING_SOUNDS) if (before < moment && game.openingTime >= moment) playEffect(effect);
  if (before < OPENING.alarm && game.openingTime >= OPENING.alarm) game.shake = 0.4;
  pointOpeningCamera();
  // the press that started the game does not skip
  const isSkipped = before > 0 && ["confirm", "space", "pause"].some((button) => pressed.has(button));
  if (game.openingTime < OPENING.end && !isSkipped) return;
  game.mode = "playing";
  game.talk = [];
}

function showPhoto(chapter) {
  if (chapter === 1) game.save.isFinished = true;
  game.photo = chapter;
  game.photoTime = 0;
  game.mode = "photo";
  writeSave();
  playEffect("shutter");
}
