const SAVE_NAME = "laku-and-navi";

const game = {
  mode: "title", playMode: "playing", menuIndex: 0, time: 0, photo: 1,
  dogs: {}, leader: null, follower: null, save: null,
  watcher: { x: WATCHER_X, y: ROOM.floor, facing: 1, speed: 0, onGround: true, action: null, lickedLine: 0 },
  camera: { x: 0, y: 0 }, calm: 1, shake: 0,
  scent: { time: Infinity, x: 0, y: 0, target: null, foundPlate: false },
  pigeon: { ...PIGEON_PERCH, isAway: false, time: 0 },
  bits: [], finds: [], words: [], speech: null, watcherQuiet: 0, watcherLine: 0, refusals: 0, answerIn: 0,
  talk: [], stepTime: 0, openingTime: 0, photoTime: 0,
};

// A new story keeps these, and a replayed chapter changes nothing else.
const COLLECTIONS = { best: 0, isGuardOpen: false, isStoryFinished: false, balls: [], naps: [], records: {}, finished: [], roamPlace: null, cases: {}, openCase: null };

function blankSave() {
  const order = PILES.map((_, index) => index).sort(() => Math.random() - 0.5);
  return { ...structuredClone(COLLECTIONS), scene: null, chapter: 1, shift: 0, isGuardFinished: false, hiding: order.slice(0, HIDDEN_TREATS), sniffed: [], dug: [], highFound: [], lessons: [], step: STORY[0].name, isCupboardOpen: false, isFinished: false };
}

function newSave() {
  const kept = Object.entries(readSave() ?? {}).filter(([name]) => name in COLLECTIONS);
  return { ...blankSave(), ...Object.fromEntries(kept) };
}

function readSave() {
  try {
    const save = JSON.parse(localStorage.getItem(SAVE_NAME));
    if (!STORY.some((step) => step.name === save?.step)) return null;
    const blank = blankSave(), full = { ...blank, ...save };
    // damaged fields start from the beginning
    for (const [name, value] of Object.entries(blank)) {
      if (value !== null && (full[name] === null || typeof full[name] !== typeof value || Array.isArray(full[name]) !== Array.isArray(value))) full[name] = value;
    }
    if (!PLACES[full.roamPlace?.place]) full.roamPlace = null;
    // a chapter that is over continues with the next one
    if (full.chapter === 1 && full.isFinished) Object.assign(full, { chapter: 2, shift: 0 });
    if (full.chapter === 2 && full.isGuardFinished) full.chapter = 3;
    const passed = Array.from({ length: Math.min(full.chapter - 1, LAST_CHAPTER) }, (_, index) => index + 1);
    full.finished = [...new Set([...full.finished, ...passed])];
    return full;
  } catch {
    return null;
  }
}

function writeSave() {
  let saved = game.save.isReplay ? readSave() : null;
  // a replay that passes the story becomes the story
  if (saved && game.save.replayFrom <= saved.chapter && game.save.chapter > saved.chapter) {
    game.save.isReplay = false;
    saved = null;
  }
  const save = saved ? { ...saved, ...Object.fromEntries(Object.keys(COLLECTIONS).map((name) => [name, game.save[name]])) } : game.save;
  try {
    localStorage.setItem(SAVE_NAME, JSON.stringify(save));
  } catch {
    // private windows may refuse to store anything
  }
}

function treatsFound() {
  return game.save.highFound.length + game.save.dug.filter((index) => game.save.hiding.includes(index)).length;
}

function placeDogs() {
  place = KITCHEN;
  setSong("home");
  const { laku, navi } = game.dogs = { laku: makeDog("laku"), navi: makeDog("navi") };
  game.leader = navi;
  game.follower = laku;
  if (isStepBefore("sniff")) Object.assign(laku, { x: SLEEPING_PLACE, action: "sleep" });
  else Object.assign(laku, { x: 860 });
  navi.x = 940;
  if (game.save.step === STORY[0].name) {
    const platform = PLATFORMS.find((place) => place.isWindowSill);
    Object.assign(navi, { x: 560, y: platform.top, platform, action: "sit" });
  }
  Object.assign(game.scent, { time: Infinity, target: null, waiting: [], foundPlate: false });
  Object.assign(payWatcher, { count: 0, wait: 0 });
  Object.assign(game, { bits: [], finds: [], words: [], talk: [], speech: null, nextRefusal: 0, stepTime: 0, answerIn: 0 });
}

function startPlaying(save) {
  game.save = save;
  placeDogs();
  writeSave();
  setHearing(false);
  if (save.chapter > 2) startChapter(save.chapter, save.scene);
  else if (save.chapter === 2 && !save.isGuardFinished) startGuarding(save.shift);
  else if (save.step === STORY[0].name) startOpening();
  else game.mode = game.playMode = "playing";
}

function quitToTitle() {
  if (guard.isEndless && game.playMode === "guard") saveBestPoints();
  writeSave();
  setHearing(false);
  setSong("home");
  Object.assign(game, { mode: "title", menuIndex: 0, returnToRoaming: false });
}

function menuItems() {
  const soundItem = { label: `SOUND: ${sound.isOn ? "ON" : "OFF"}`, choose: toggleSound };
  const controlsItem = { label: "CONTROLS", choose: () => { game.returnMode = game.mode; game.mode = "controls"; } };
  if (game.mode === "paused") {
    const listItems = [{ label: "THINGS TO DO", choose: () => { game.mode = "list"; } }, { label: "MAP", choose: () => { game.mode = "map"; } }];
    // coming in again puts everything back
    const stopItem = { label: "STOP THIS GAME", choose: () => {
      game.mode = "journey";
      goThroughDoor({ to: journey.placeName, at: game.leader.x });
    } };
    return [
      { label: "RESUME", choose: () => { game.mode = game.playMode; } },
      ...journey.isRoaming && game.playMode === "journey" ? [...journey.activity ? [stopItem] : [], ...listItems] : [],
      ...game.playMode === "guard" && game.returnToRoaming ? [{ label: "STOP GUARDING", choose() {
        saveBestPoints();
        startRoaming(game.save);
      } }] : [], controlsItem, soundItem,
      { label: "MAIN MENU", choose: quitToTitle },
    ];
  }
  const saved = readSave();
  const isUnderWay = saved && saved.chapter <= LAST_CHAPTER && saved.step !== STORY[0].name;
  const items = [
    { label: game.isAsked === "story" ? "ERASE OLD STORY?" : saved ? "REPLAY STORY" : "NEW GAME", choose() {
      if (isUnderWay && game.isAsked !== "story") game.isAsked = "story";
      else startPlaying(newSave());
    } },
    { label: "CHAPTERS", choose: () => { game.mode = "chapters"; } },
    { label: "FREE ROAM", choose: () => startRoaming(saved ?? newSave()) },
    // erases free roam too
    ...saved ? [{ label: game.isAsked === "everything" ? "ERASE EVERYTHING?" : "NEW GAME", choose() {
      if (game.isAsked !== "everything") {
        game.isAsked = "everything";
        return;
      }
      localStorage.removeItem(SAVE_NAME);
      startPlaying(newSave());
    } }] : [],
    controlsItem, soundItem,
  ];
  if (saved && saved.chapter <= LAST_CHAPTER) items.unshift({ label: "CONTINUE STORY", choose: () => startPlaying(saved) });
  return items;
}

// Any chapter can be played at any time.
function chapterItems() {
  const items = CHAPTER_TITLES.map((title, index) => ({ label: `${index + 1} ${title}`, number: index + 1, choose: () => playChapter(index + 1) }));
  return [...items, { label: "PHOTO ALBUM", choose: () => Object.assign(game, { mode: "album", photo: 1, photoTime: 2 }) },
    ...readSave()?.isStoryFinished ? [{ label: "THE CREDITS", choose: startCredits }] : [],
    { label: "GUARD DUTY: ENDLESS", choose: () => { game.save = readSave() ?? newSave(); game.returnToRoaming = false; startGuarding(0, true); } },
    { label: "BACK", choose: () => { game.mode = "title"; } }];
}

function playChapter(number) {
  const save = newSave(), saved = readSave();
  Object.assign(save, { isReplay: Boolean(saved && (saved.chapter > 1 || saved.step !== STORY[0].name)), replayFrom: number });
  if (number > 1) Object.assign(save, { step: "done", isFinished: true, isCupboardOpen: true, chapter: number, shift: 0, isGuardFinished: number > 2 });
  startPlaying(save);
}

function toggleSound() {
  setSoundOn(!sound.isOn);
}

function currentItems() {
  return game.mode === "chapters" ? chapterItems() : menuItems();
}

function chooseMenuItem(index) {
  const item = currentItems()[index], modeBefore = game.mode;
  playEffect("choose");
  item.choose();
  if (game.mode !== modeBefore) Object.assign(game, { menuIndex: 0, isAsked: false });
}

function learn(name) {
  if (game.save.lessons.includes(name)) return;
  game.save.lessons.push(name);
  writeSave();
}

function say(text, x, y, options = {}) {
  // the same words never pile up
  game.words = game.words.filter((word) => word.text !== text);
  game.words.push({ text, x, y, time: 0, life: 1.1, ...options });
}

function throwBits(x, y, colours, amount, force) {
  for (let count = 0; count < amount; count++) {
    game.bits.push({
      x, y, size: 1 + Math.floor(Math.random() * 3), colour: colours[count % colours.length], time: 0,
      speed: (Math.random() - 0.5) * force, fall: -Math.random() * force * 0.9 - 30,
    });
  }
}

function swapDogs() {
  if (!isJourney() && isStepBefore("sniff")) {
    say("Laku is asleep.", game.leader.x, game.leader.y - 78);
    return;
  }
  [game.leader, game.follower] = [game.follower, game.leader];
  game.leader.isFollowing = game.leader.isCalled = false;
  setHearing(game.leader.name === "laku");
  playEffect("swap");
  say(game.leader.title, game.leader.x, game.leader.y - 78, { colour: GOLD });
  learn("swap");
}

function sniff(dog) {
  startAction(dog, "sniff");
  playEffect("sniff");
  if (isJourney()) return sniffHere(dog);
  const { save, scent } = game;
  const distanceTo = (index) => Math.abs(PILES[index].x - dog.x);
  const waiting = save.hiding.filter((index) => !save.dug.includes(index)).sort((first, second) => distanceTo(first) - distanceTo(second));
  Object.assign(scent, {
    time: 0, x: dog.x + dog.facing * 38, y: dog.y - 20, target: waiting[0] ?? null,
    waiting: waiting.filter((index) => distanceTo(index) < SNIFF_REACH && !save.sniffed.includes(index)),
    foundPlate: Math.abs(PLATE.x - dog.x) < SNIFF_REACH,
  });
}

// The closest pile within reach, or -1.
function pileNear(dog) {
  const distanceTo = (index) => Math.abs(PILES[index].x - dog.x);
  return PILES.map((_, index) => index)
    .filter((index) => !game.save.dug.includes(index) && dog.y === ROOM.floor && distanceTo(index) < 58)
    .sort((first, second) => distanceTo(first) - distanceTo(second))[0] ?? -1;
}

function dig(dog) {
  startAction(dog, "dig");
  if (isJourney()) {
    dog.digSpot = digSpotNear(dog);
    if (dog.digSpot && Math.abs(dog.digSpot.x - dog.x) > 8) dog.facing = Math.sign(dog.digSpot.x - dog.x);
    return;
  }
  dog.pile = pileNear(dog);
  if (dog.pile >= 0 && Math.abs(PILES[dog.pile].x - dog.x) > 8) dog.facing = Math.sign(PILES[dog.pile].x - dog.x);
}

function keepDigging(dog, seconds) {
  const pile = isJourney() ? dog.digSpot : PILES[dog.pile];
  dog.digTick = (dog.digTick ?? 0) - seconds;
  if (dog.digTick <= 0) {
    dog.digTick = 0.09;
    playEffect("dig");
    throwBits(dog.x + dog.facing * 26, dog.y - 6, pile ? [pile.dirt, "#33272a"] : [place.floorColour ?? "#b84e3a"], pile ? 5 : 1, pile ? 190 : 80);
  }
  if (!pile && dog.actionTime > 0.5) {
    startAction(dog, null);
    say(isJourney() && isAtNap(dog) ? "Laku's napping spot." : place.emptyDig ?? "Just floor.", dog.x, dog.y - 74);
  }
  if (!pile || dog.actionTime < DIG_SECONDS) return;
  if (isJourney()) return finishDigging(dog);
  startAction(dog, null);
  game.save.dug.push(dog.pile);
  const isTreat = game.save.hiding.includes(dog.pile);
  throwBits(pile.x, ROOM.floor - 14, [pile.dirt, "#33272a", PAPER], 26, 260);
  game.finds.push({ kind: isTreat ? "treat" : "sock", x: pile.x, y: ROOM.floor - 20, fall: -250, time: 0, life: 1.3 });
  if (!isTreat) {
    playEffect("nothing");
    say(EMPTY_FINDS[game.save.dug.length % EMPTY_FINDS.length], pile.x, ROOM.floor - 96, { life: 1.6 });
  } else {
    celebrateTreat(pile.x, ROOM.floor - 96);
  }
  writeSave();
}

function celebrateTreat(x, y) {
  playEffect("treat");
  say(`TREAT ${treatsFound()}/${TREAT_COUNT}`, x, y, { colour: GOLD, life: 1.5 });
  writeSave();
}

// The closest friend whose ear is within reach, if any.
function friendToLick(dog) {
  if (dog.name !== "navi" || !dog.onGround) return null;
  const distanceTo = (friend) => Math.abs(friend.x - dog.x);
  const isNeeded = (friend) => Number(game.save.step === "sneak" && friend === game.watcher);
  const others = isJourney() ? [...callRule("friends") ?? [], ...scenery().friends?.() ?? []] : [game.watcher];
  return [game.dogs.laku, ...others]
    .filter((friend) => friend.onGround && Math.abs(friend.speed) < 5 && Math.abs(friend.y - dog.y) < 2 && distanceTo(friend) < 86)
    .sort((first, second) => isNeeded(second) - isNeeded(first) || distanceTo(first) - distanceTo(second))[0] ?? null;
}

function lick(dog, friend) {
  const wasAsleep = friend.action === "sleep";
  startAction(dog, "lick");
  dog.speed = dog.hopProgress = 0;
  dog.licked = friend;
  dog.isReactionDue = true;
  dog.lickSeconds = LICK_SECONDS;
  dog.lickTick = 0;
  if (isTall(friend)) {
    const isOnLeft = dog.x < friend.x;
    dog.facing = isOnLeft ? 1 : -1;
    dog.glideTo = Math.max(place.room.left, Math.min(place.room.right, friend.x + (isOnLeft ? -56 : 44)));
    dog.lickTick = LICK_SECONDS / LICK_HOPS * 0.4;
    if (game.save.step === "sneak") dog.lickSeconds = TICKLE_SECONDS;
    return;
  }
  // a friend with his nose at a wall turns around first
  if (!wasAsleep && !isFreeWay(dog.x, friend.x + friend.facing * 60)) friend.facing *= -1;
  // step to the right spot so the tongue meets the ear
  dog.glideTo = wasAsleep ? friend.x - friend.facing * 15 : friend.x + friend.facing * 60;
  dog.facing = wasAsleep ? friend.facing : -friend.facing;
}

// A labrador is licked with a hop.
function isTall(friend) {
  return friend === game.watcher || friend.name === "logan";
}

function keepLicking(dog, seconds) {
  const friend = dog.licked, isHighUp = isTall(friend);
  dog.x += (dog.glideTo - dog.x) * (1 - Math.exp(-seconds * 16));
  if (isHighUp) {
    dog.hopProgress = dog.actionTime / LICK_SECONDS * LICK_HOPS % 1;
    dog.lift = LICK_HOP_HEIGHT * 4 * dog.hopProgress * (1 - dog.hopProgress);
  }
  dog.lickTick -= seconds;
  if (dog.lickTick <= 0) {
    dog.lickTick = isHighUp ? LICK_SECONDS / LICK_HOPS : 0.24;
    playEffect("lick");
    const ear = isHighUp ? { x: friend.x - dog.facing * 16, y: friend.y - 104 } : { x: friend.x + friend.facing * 24, y: friend.y - 62 };
    say("♥", ear.x + Math.random() * 12 - 6, ear.y, { colour: "#f08a92", life: 0.9 });
  }
  if (dog.actionTime + seconds < dog.lickSeconds || !dog.isReactionDue) return;
  dog.isReactionDue = false;
  if (isJourney()) callRule("onLicked", friend);
  if (isHighUp) {
    if (!isTalking()) sayAloud("logan", LICKED_LINES[friend.lickedLine++ % LICKED_LINES.length]);
  } else if (friend.action === "sleep") {
    startAction(friend, "wake");
    say("Good morning!", friend.x, friend.y - 82);
  }
}

function doTrick(dog, name) {
  if (dog.name === "laku") {
    playEffect("grumble");
    return say("I am retired.", dog.x, dog.y - 80, { life: 1.5 });
  }
  startAction(dog, name);
  dog.speed = 0;
  playEffect(name);
  say(TRICKS[name].word, dog.x + dog.facing * 34, dog.y - 76, { colour: GOLD });
  learn(name);
  if (isJourney()) {
    scenery().onTrick?.(dog, name);
    callRule("onTrick", dog, name);
  }
}

function bark(dog) {
  startAction(dog, "bark");
  const mouth = dog.x + dog.facing * 46;
  if (dog.name === "laku") {
    playEffect("deepBark");
    if (!isTalking()) say("WOOF!", mouth, dog.y - 78, { size: 2 });
    game.shake = 0.25;
    if (game.follower === game.dogs.navi) {
      startAction(game.follower, null);
      game.follower.isCalled = game.follower.isFollowing = true;
    }
  } else {
    playEffect("sharpBark");
    if (!isTalking()) say("YAP YAP!", mouth, dog.y - 74);
    const friend = game.dogs.laku;
    if (friend.action === "sleep" && Math.abs(friend.x - dog.x) < 200) say("...", friend.x, friend.y - 54, { life: 1.6 });
  }
  if (isJourney()) {
    scenery().onBark?.(dog);
    callRule("onBark", dog);
    return;
  }
  const canPigeonHear = dog.name === "laku" || Math.abs(dog.x - 570) < 160;
  if (canPigeonHear && !game.pigeon.isAway) {
    Object.assign(game.pigeon, { isAway: true, time: 0 });
    playEffect("flutter");
    // the colleague always agrees a moment later
    game.answerIn = 1;
  }
}

function updateLeader(seconds) {
  const { leader } = game, isLocked = isJourney() && (journey.isLocked || journey.fadeGoal === 1 || isTalking());
  const wishes = {
    direction: isLocked ? 0 : Number(held.right) - Number(held.left),
    jump: !isLocked && pressed.has("jump"), jumpHeld: held.jump, down: !isLocked && pressed.has("down"),
  };
  const isFree = !isLocked && leader.onGround && !["sniff", "dig", "lick", "wake", "sleep"].includes(leader.action) && !(leader.action in TRICKS);
  const trick = Object.keys(TRICKS).find((name) => pressed.has(name));
  if ((leader.action === "dig" || leader.action in TRICKS || isWatcherTickled() && leader.name === "navi") && (wishes.direction || wishes.jump)) startAction(leader, null);
  if (leader.action === "sleep" && (pressed.has("skill") || pressed.has("voice"))) startAction(leader, "wake");
  if (isFree && pressed.has("skill") && isJourney() && (journey.isRoaming ? useSpot(leader) : callRule("skill", leader))) return;
  if (isFree && pressed.has("skill") && canOpenCupboard(leader)) openCupboard();
  else if (isFree && pressed.has("skill")) (leader.name === "laku" ? sniff : dig)(leader);
  else if (isFree && pressed.has("voice")) bark(leader);
  else if (isFree && pressed.has("lick") && friendToLick(leader)) lick(leader, friendToLick(leader));
  else if (isFree && trick) doTrick(leader, trick);
  if (wishes.down && isFree && !leader.platform && !wishes.direction) {
    startAction(leader, leader.name === "laku" ? "sleep" : "sit");
    if (leader.name === "laku") learn("nap");
  }
  const wasOnGround = leader.onGround;
  moveDog(leader, wishes, seconds);
  if (leader.distance > 120) learn("walk");
  if (wasOnGround && leader.fall < 0) learn("jump");
}

function updateBits(seconds) {
  for (const bit of game.bits) {
    bit.time += seconds;
    bit.x += bit.speed * seconds;
    bit.y += bit.fall * seconds;
    bit.fall += 620 * seconds;
  }
  const ground = isGuarding() ? STREET.floor : ROOM.floor;
  game.bits = game.bits.filter((bit) => bit.y < (isJourney() ? place.room.floor : ground) + 14 && bit.time < 2);
  for (const find of game.finds) {
    find.time += seconds;
    find.y += find.fall * seconds;
    find.fall += 480 * seconds;
    // everything but socks stays up to be looked at
    if (find.kind !== "sock" && find.fall > 0) find.fall = 0;
  }
  game.finds = game.finds.filter((find) => find.time < find.life && find.y < ROOM.floor);
  for (const word of game.words) word.time += seconds;
  game.words = game.words.filter((word) => word.time < word.life);
}

function updatePigeon(seconds) {
  const { pigeon } = game;
  pigeon.time += seconds;
  if (!pigeon.isAway) return;
  if (pigeon.time < 4) {
    pigeon.x += 95 * seconds;
    pigeon.y -= 62 * seconds;
  } else if (pigeon.time > 12) {
    Object.assign(pigeon, PIGEON_PERCH, { isAway: false, time: 0 });
  }
}

function updateWatcher(seconds) {
  game.watcherQuiet -= seconds;
  if (game.answerIn > 0) {
    game.answerIn -= seconds;
    if (game.answerIn <= 0) {
      playEffect("farBark");
      say("WOOF.", WATCHER_X, ROOM.floor - 116, { size: 2 });
    }
  }
  const lines = currentStep().idle;
  if (lines && !game.speech && !isTalking() && game.watcherQuiet < 0 && Math.abs(game.leader.x - WATCHER_X) < 120) {
    sayAloud("logan", lines[game.watcherLine++ % lines.length]);
  }
}

function updateScent(seconds) {
  const { scent, save } = game;
  scent.time += seconds;
  const reach = scent.time * SNIFF_REACH / 1.3;
  for (const index of scent.waiting ?? []) {
    if (save.sniffed.includes(index) || Math.abs(PILES[index].x - scent.x) > reach) continue;
    save.sniffed.push(index);
    playEffect("choose");
    writeSave();
  }
}

function collectHighTreats() {
  HIGH_TREATS.forEach((treat, index) => {
    if (game.save.highFound.includes(index)) return;
    for (const dog of Object.values(game.dogs)) {
      if (Math.abs(dog.x - treat.x) > 30 || dog.y < treat.y - 30 || dog.y > treat.y + 12) continue;
      if (game.save.highFound.includes(index)) return;
      game.save.highFound.push(index);
      throwBits(treat.x, treat.y - 8, [GOLD, PAPER], 14, 150);
      celebrateTreat(treat.x, treat.y - 74);
    }
  });
}

function addRunningDust(dog, seconds) {
  if (dog.landedHard) throwBits(dog.x, dog.y - 1, ["#d9a58c", "#b06a55"], 6, 90);
  dog.landedHard = false;
  dog.dustTick = (dog.dustTick ?? 0) - seconds * Math.abs(dog.speed);
  if (!dog.onGround || Math.abs(dog.speed) < 30 || dog.dustTick > 0) return;
  dog.dustTick = dog.name === "navi" ? 32 : 24;
  playEffect("step");
  if (dog.isZooming) throwBits(dog.x - dog.facing * 26, dog.y - 1, ["#e9c3ae", "#c98d77"], 3, 80);
}

function moveCamera(seconds) {
  const { camera, leader } = game, { room } = place;
  const lookAhead = leader.facing * 34 + leader.speed * 0.22;
  const hiddenHeight = room.height - view.height, target = isJourney() && callRule("cameraTarget");
  const { viewLeft = 0, viewRight = room.width } = room;
  let middle = target ? target.x : leader.x + lookAhead;
  if (isJourney() && isTalking() && !journey.areDogsHidden) {
    // nobody who talks is cut by the edge of the picture
    const listeners = [game.dogs.laku.x, game.dogs.navi.x], reach = view.width / 2 - 62;
    if (Math.max(...listeners) - Math.min(...listeners) < reach * 2) middle = Math.max(Math.max(...listeners) - reach, Math.min(Math.min(...listeners) + reach, middle));
  }
  // a room narrower than the screen stands in the middle
  const isNarrow = viewRight - viewLeft < view.width;
  const wantedX = isNarrow ? (viewLeft + viewRight - view.width) / 2 : Math.max(viewLeft, Math.min(viewRight - view.width, middle - view.width / 2));
  // up to the face of a person who talks, as long as the dogs stay in the picture
  const speaker = isJourney() ? tallSpeaker() : null;
  const faceY = speaker ? Math.max(leader.y + 14 - view.height, speaker.y - speaker.height - 40) : Infinity;
  const wantedY = hiddenHeight > 0 ? Math.max(0, Math.min(hiddenHeight, faceY, (target?.y ?? leader.y) - 118)) : hiddenHeight / 2;
  const ease = 1 - Math.exp(-seconds * 4.5);
  camera.x += (wantedX - camera.x) * ease;
  camera.y += (wantedY - camera.y) * ease;
}

// Both dogs walk and do what they are doing.
function moveDogs(seconds) {
  const { leader, follower } = game, modeBefore = game.mode;
  updateLeader(seconds);
  if (game.mode !== modeBefore) return;
  moveDog(follower, followLeader(follower, leader), seconds);
  for (const dog of [leader, follower]) {
    if (dog.action === "dig") keepDigging(dog, seconds);
    if (dog.action === "lick") keepLicking(dog, seconds);
    updateActions(dog, seconds, dog === leader);
    addRunningDust(dog, seconds);
  }
  // a waiting follower looks at the leader
  if (!follower.isFollowing && !follower.action && Math.abs(leader.x - follower.x) > 20) follower.facing = Math.sign(leader.x - follower.x);
}

function playFrame(seconds) {
  if (pressed.has("swap")) return swapDogs();
  moveDogs(seconds);
  if (game.mode !== "playing") return;
  collectHighTreats();
  updateScent(seconds);
  updateWatcher(seconds);
  updateStory(seconds);
}

function leavePhoto() {
  if (game.photo === 1) return startGuarding(0);
  if (game.photo < LAST_CHAPTER) return startChapter(game.photo + 1);
  startCredits();
}

function isQuestionOpen() {
  return isJourney() && game.mode === "journey" && kitchen.isAsking && !isTalking();
}

function handleMenus() {
  if (pressed.has("sound")) toggleSound();
  if (game.mode === game.playMode) {
    if (pressed.has("pause")) Object.assign(game, { mode: "paused", menuIndex: 0 });
  } else if (game.mode === "controls") {
    if (pressed.has("pause") || pressed.has("confirm") || pressed.has("jump")) game.mode = game.returnMode;
  } else if (game.mode === "list" || game.mode === "map") {
    if (["pause", "confirm", "space", "list", "map"].some((button) => pressed.has(button))) game.mode = "journey";
  } else if (game.mode === "credits") {
    // the credits read their own buttons
  } else if (game.mode === "album") {
    const step = Number(pressed.has("right")) - Number(pressed.has("left"));
    if (step) playEffect("choose");
    game.photo = (game.photo - 1 + step + LAST_CHAPTER) % LAST_CHAPTER + 1;
    if (["pause", "confirm", "space"].some((button) => pressed.has(button))) Object.assign(game, { mode: "chapters", menuIndex: LAST_CHAPTER });
  } else if (game.mode === "photo") {
    if (game.photoTime > 1 && (pressed.has("confirm") || pressed.has("space"))) leavePhoto();
  } else if (game.mode === "opening") {
    // the opening reads its own buttons
  } else {
    const items = currentItems(), step = Number(pressed.has("down")) - Number(pressed.has("jump") && !pressed.has("space"));
    if (step) {
      playEffect("choose");
      game.isAsked = false;
    }
    game.menuIndex = (game.menuIndex + step + items.length) % items.length;
    if (pressed.has("pause") && game.mode === "chapters") Object.assign(game, { mode: "title", menuIndex: 0 });
    else if (pressed.has("pause") && game.mode === "paused") game.mode = game.playMode;
    else if (pressed.has("confirm") || pressed.has("space")) chooseMenuItem(game.menuIndex);
  }
}

function update(seconds) {
  game.time += seconds;
  const modeBefore = game.mode;
  handleMenus();
  if (modeBefore === "playing" && game.mode === "playing") playFrame(seconds);
  if (modeBefore === "guard" && game.mode === "guard") updateGuard(seconds);
  if (modeBefore === "journey" && game.mode === "journey") updateJourney(seconds);
  if (game.mode === "credits") updateCredits(seconds);
  if (game.mode === "opening") updateOpening(seconds);
  if (game.mode === "photo") game.photoTime += seconds;
  if (!["paused", "controls", "list", "map"].includes(game.mode)) {
    updateBits(seconds);
    updatePigeon(seconds);
    game.shake = Math.max(0, game.shake - seconds * 1.6);
  }
  if (["title", "chapters", "album"].includes(game.mode)) {
    const wantedX = (ROOM.width - view.width) * (0.5 - 0.5 * Math.cos(game.time * 0.05 + 0.7));
    Object.assign(game.camera, { x: wantedX, y: Math.max(0, ROOM.height - view.height) });
    game.calm = 0;
  } else if (game.mode === "opening") {
    game.calm = 0;
  } else if (isGuarding()) {
    game.calm = 0;
    pointGuardCamera(seconds);
  } else {
    moveCamera(seconds);
    const wantedCalm = game.leader.name === "laku" ? 1 : 0;
    game.calm += (wantedCalm - game.calm) * (1 - Math.exp(-seconds * 6));
  }
  for (const dog of Object.values(game.dogs)) dog.frame = currentFrame(dog, game.mode === "paused" ? 0 : seconds);
  pressed.clear();
}

const creditsLink = document.getElementById("credits-link");
let previousTime = 0;
function runFrame(now) {
  const seconds = Math.min(0.05, Math.max(0, (now - previousTime) / 1000));
  previousTime = now;
  requestAnimationFrame(runFrame);
  fitToWindow();
  readGamepad();
  update(seconds);
  updateMusic();
  drawFrame();
  creditsLink.hidden = game.mode !== "title";
}

loadPictures().then(() => {
  document.getElementById("loading").remove();
  game.save = readSave() ?? newSave();
  placeDogs();
  // draw everything once behind the title, so nothing stutters the first time it appears
  fitToWindow();
  for (const size of [1, 2, 3, 4]) drawText("ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 abcdefghijklmnopqrstuvwxyz !?.,/♥", 0, 0, PAPER, { size });
  for (const picture of Object.values(pictures)) screen.drawImage(picture, 0, 0);
  requestAnimationFrame((now) => {
    previousTime = now;
    runFrame(now);
  });
});
