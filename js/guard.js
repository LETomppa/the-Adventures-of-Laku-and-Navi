// Chapter 2: Navi and Logan guard the living room window.
const guard = {
  phase: "title", time: 0, shiftIndex: 0, shift: SHIFTS[0], isEndless: false, isRepeating: false,
  visitors: [], focus: null, bag: [], nextVisitorIn: 0, bus: null, busesSeen: 0,
  rating: 0, points: 0, streak: 0, calls: 0, needed: RATING.needed, courage: 0,
  barkTime: Infinity, barkAt: null, isLakuAwake: false, parcelTime: null, navi: null, sleepyBarks: 0,
};

function isGuarding() {
  return game.playMode === "guard" && !["title", "chapters", "album"].includes(game.mode);
}

// Where somebody is, and how tall, so words appear above the head.
function guardSpot(who) {
  if (who === "navi" && guard.navi) return { x: guard.navi.x, y: guard.navi.y, height: 70 };
  return who === "laku" && guard.isLakuAwake ? { ...SEATS.laku, height: 66 } : SEATS[who];
}

// The view rests on the window, and moves down when something happens on the floor.
function guardCameraHeight() {
  const hiddenHeight = STREET.height - view.height;
  if (hiddenHeight <= 0) return hiddenHeight / 2;
  const isFloorShown = ["title", "parcel", "wake", "solved"].includes(guard.phase) || view.height > STREET.height - 130;
  return isFloorShown ? hiddenHeight : STREET.guardView - view.height;
}

function pointGuardCamera(seconds = Infinity) {
  game.camera.x = (STREET.width - view.width) / 2;
  game.camera.y += (guardCameraHeight() - game.camera.y) * (1 - Math.exp(-seconds * 3.5));
}

// ---------- from phase to phase ----------

function goToPhase(phase) {
  guard.phase = phase;
  guard.time = 0;
}

function startGuarding(shiftIndex, isEndless = false) {
  game.mode = game.playMode = "guard";
  Object.assign(game, { bits: [], finds: [], words: [], talk: [], speech: null, answerIn: 0 });
  Object.assign(guard, { isEndless, needed: RATING.needed, isLakuAwake: false, parcelTime: null, navi: null, points: 0 });
  setHearing(false);
  setSong("home");
  if (!isEndless) {
    Object.assign(game.save, { chapter: 2, shift: shiftIndex });
    writeSave();
  }
  prepareShift(shiftIndex);
  if (isEndless) goToPhase("orders");
  else if (shiftIndex === 0) goToPhase("title");
  pointGuardCamera();
}

function prepareShift(shiftIndex) {
  Object.assign(guard, {
    shiftIndex, shift: guard.isEndless ? ENDLESS_SHIFT : SHIFTS[shiftIndex],
    visitors: [], focus: null, bag: [], nextVisitorIn: 0.6, bus: null, busesSeen: 0,
    rating: RATING.start, pointsBefore: guard.points, streak: 0, calls: 0, courage: FINALE.courage,
  });
  if (guard.isEndless) return;
  talk((guard.shift ?? FINALE).talk);
  goToPhase("talk");
}

function requiredRating() {
  return Math.max(0, guard.needed);
}

const GUARD_PHASES = {
  title() {
    if (guard.time > 2.6 || guard.time > 0.2 && pressed.has("confirm")) goToPhase("talk");
  },
  talk() {
    if (!isTalking()) goToPhase(guard.shift ? "orders" : "finale");
  },
  orders() {
    if (guard.time > 0.25 && (pressed.has("confirm") || pressed.has("space"))) goToPhase("shift");
  },
  shift(seconds) {
    updateBus(seconds);
    inviteVisitors(seconds);
    handleGuardButtons();
    const isOver = guard.isEndless ? guard.rating <= 0 : guard.time > guard.shift.seconds && !guard.visitors.length && !guard.bus;
    if (isOver) endShift();
  },
  result() {
    if (guard.time < 0.6 || !pressed.has("confirm") && !pressed.has("space")) return;
    if (guard.isEndless && game.returnToRoaming) return startRoaming(game.save);
    if (guard.isEndless) return startGuarding(0, true);
    if (guard.isPassed) {
      game.save.shift = guard.shiftIndex + 1;
      writeSave();
      return prepareShift(guard.shiftIndex + 1);
    }
    // every new try is a little easier
    guard.needed -= RATING.easierBy;
    guard.points = guard.pointsBefore;
    prepareShift(guard.shiftIndex);
    game.talk = [];
    goToPhase("orders");
  },
  finale(seconds) {
    inviteHiders(seconds);
    handleGuardButtons();
    if (guard.courage > 0) return;
    guard.visitors = [{ ...makeVisitor("postman", 1), x: guard.lastHider.x, state: "fleeing", speed: 210, isHandled: true }];
    guard.focus = null;
    talk(FINALE.won);
    goToPhase("won");
  },
  won() {
    if (isTalking()) return;
    guard.parcelTime = 0;
    playEffect("land");
    throwBits(PARCEL.x, PARCEL.y - 2, ["#c08a50", "#e9d3a4"], 10, 110);
    talk(FINALE.parcel);
    goToPhase("parcel");
  },
  parcel() {
    if (isTalking()) return;
    if (pressed.has("voice")) barkFromSeat();
    if (!pressed.has("lick")) return;
    guard.navi = { ...SEATS.navi, facing: 1, animation: "jump", fall: -LEAP.rise, distance: 0 };
    playEffect("jump");
    goToPhase("wake");
  },
  wake: wakeLaku,
  solved(seconds) {
    walkNaviTo(SEATS.laku.x - 104, seconds);
    if (isTalking()) return;
    Object.assign(game.save, { isGuardFinished: true, isGuardOpen: true });
    game.save.finished = [...new Set([...game.save.finished ?? [], 2])];
    showPhoto(2);
  },
};

// Trots there, then sits down and looks at the old dog. Tells when he has arrived.
function walkNaviTo(place, seconds) {
  const { navi } = guard, distance = place - navi.x, step = DOGS.navi.topSpeed * 0.75 * seconds;
  if (Math.abs(distance) < 0.5) {
    Object.assign(navi, { animation: "sit", facing: 1 });
    return true;
  }
  navi.x += Math.max(-step, Math.min(step, distance));
  navi.distance += Math.min(step, Math.abs(distance));
  Object.assign(navi, { animation: "trot", facing: Math.sign(distance) });
  return false;
}

// Navi jumps down from the window, trots over to the old dog and licks his ear.
function wakeLaku(seconds) {
  const { navi } = guard;
  if (navi.y < STREET.floor) {
    navi.x += LEAP.speed * seconds;
    navi.y += navi.fall * seconds + 0.5 * LEAP.gravity * seconds * seconds;
    navi.fall += LEAP.gravity * seconds;
    guard.time = 0;
    if (navi.y < STREET.floor) return;
    navi.y = STREET.floor;
    playEffect("land");
    throwBits(navi.x, navi.y - 1, ["#a56d48", "#e8d9b8"], 8, 90);
  }
  if (navi.animation !== "lick" && !walkNaviTo(SEATS.laku.x - 15, seconds)) {
    guard.time = 0;
    return;
  }
  navi.animation = "lick";
  if (Math.floor(guard.time / 0.24) !== Math.floor((guard.time - seconds) / 0.24)) {
    playEffect("lick");
    say("♥", SEATS.laku.x + 26 + Math.random() * 12, SEATS.laku.y - 60, { colour: "#f08a92", life: 0.9 });
  }
  if (guard.time < 1.3) return;
  guard.isLakuAwake = true;
  talk(FINALE.solved);
  goToPhase("solved");
}

function saveBestPoints() {
  game.save.best = Math.max(game.save.best, guard.points);
  writeSave();
}

function endShift() {
  guard.isPassed = guard.rating >= requiredRating();
  guard.focus = null;
  guard.visitors = [];
  if (guard.isEndless) {
    guard.isRecord = guard.points > game.save.best;
    saveBestPoints();
  }
  playEffect(guard.isPassed || guard.isRecord ? "finish" : "nothing");
  goToPhase("result");
}

function updateGuard(seconds) {
  guard.time += seconds;
  guard.barkTime += seconds;
  if (guard.parcelTime !== null) guard.parcelTime += seconds;
  if (guard.phase !== "title") updateTalk(seconds);
  for (const visitor of guard.visitors) moveVisitor(visitor, seconds);
  guard.visitors = guard.visitors.filter((visitor) => !visitor.isGone);
  if (game.answerIn > 0) {
    game.answerIn -= seconds;
    if (game.answerIn <= 0) {
      playEffect("farBark");
      say("WOOF.", SEATS.logan.x - 6, SEATS.logan.y - 170, { size: 2 });
    }
  }
  GUARD_PHASES[guard.phase](seconds);
}

// ---------- visitors ----------

function makeVisitor(kind, direction) {
  return {
    kind, direction, ...VISITORS[kind], state: "walking", time: 0, distance: Math.random() * 40, lift: 0,
    x: direction > 0 ? STREET.left - 10 : STREET.right + 10, y: STREET.path + Math.round(Math.random() * 4),
  };
}

function shiftProgress() {
  return Math.min(1, guard.time / (guard.shift.hardestAfter ?? guard.shift.seconds));
}

// Everybody in the cast comes once before anybody comes again.
function pickKind() {
  if (!guard.bag.length) guard.bag = [...guard.shift.cast].sort(() => Math.random() - 0.5);
  // the first visitors of the first shift explain the buttons
  if (guard.shiftIndex === 0 && !guard.isEndless && guard.calls === 0 && !guard.visitors.length) return "postman";
  return guard.bag.pop();
}

function inviteVisitors(seconds) {
  const { shift } = guard, [first, last] = shift.every, progress = shiftProgress();
  guard.nextVisitorIn -= seconds;
  if (guard.nextVisitorIn > 0 || guard.time > shift.seconds || guard.visitors.length >= 5) return;
  guard.nextVisitorIn = (first + (last - first) * progress) * (0.85 + Math.random() * 0.3);
  const visitor = makeVisitor(pickKind(), Math.random() < 0.5 ? 1 : -1);
  visitor.speed *= shift.pace * (0.92 + Math.random() * 0.16) * (guard.isEndless ? 1 + progress * 0.5 : 1);
  if (visitor.kind === "pigeon") Object.assign(visitor, { state: "arriving", from: visitor.x, to: 466 + Math.random() * 160, lift: 110 });
  guard.visitors.push(visitor);
}

const VISITOR_MOVES = {
  walking(visitor, seconds) {
    if (visitor.kind === "pigeon") {
      // short walks, pecking in between
      visitor.isPecking = visitor.time % 1.5 > 0.9;
      if (visitor.time > 6.5) return leaveUnnoticed(visitor);
      if (visitor.isPecking) return;
    }
    step(visitor, visitor.speed * visitor.direction * seconds);
  },
  arriving(visitor) {
    const progress = Math.min(1, visitor.time / 1.1);
    visitor.x = visitor.from + (visitor.to - visitor.from) * progress;
    visitor.lift = 110 * (1 - progress) ** 2;
    if (progress === 1) setState(visitor, "walking");
  },
  flying(visitor, seconds) {
    visitor.x += visitor.direction * 130 * seconds;
    visitor.lift += 120 * seconds;
    if (visitor.lift > 190) visitor.isGone = true;
  },
  fleeing(visitor, seconds) {
    if (visitor.time > 0.28) step(visitor, visitor.speed * visitor.direction * seconds);
  },
  shocked(visitor) {
    if (visitor.time > 1.1) setState(visitor, "walking");
  },
  greeted(visitor) {
    if (visitor.time > 1.2) setState(visitor, "walking");
  },
  // up from behind something, and down again
  hiding(visitor) {
    const left = visitor.stay - visitor.time;
    visitor.rise = Math.max(0, Math.min(1, visitor.time / 0.16, left / 0.16));
    if (left > 0) return;
    visitor.isGone = true;
    if (visitor.isSuspicious && !visitor.isHandled) say("Hihihi!", visitor.x, visitor.spot.top - 50, { hasPlate: true });
  },
};

function setState(visitor, state) {
  visitor.state = state;
  visitor.time = 0;
}

function step(visitor, distance) {
  visitor.x += distance;
  visitor.distance += Math.abs(distance);
  if (visitor.x > STREET.left - 14 && visitor.x < STREET.right + 14) return;
  visitor.isGone = true;
  if (visitor.isSuspicious && !visitor.isHandled && !guard.bus && guard.phase !== "finale") countMistake(visitor, "missed", "MISSED!");
}

function leaveUnnoticed(pigeon) {
  setState(pigeon, "flying");
  if (pigeon.isHandled) return;
  pigeon.isHandled = true;
  if (!guard.bus && guard.phase !== "finale") countMistake(pigeon, "missed", "MISSED!");
}

function moveVisitor(visitor, seconds) {
  visitor.time += seconds;
  VISITOR_MOVES[visitor.state](visitor, seconds);
}

// It drives in, waits at the stop and drives on. People get off behind it.
function updateBus(seconds) {
  const { bus, shift } = guard;
  if (!bus) {
    if (guard.time < (shift.bus[guard.busesSeen] ?? Infinity)) return;
    guard.busesSeen++;
    guard.bus = { x: STREET.left - 450, time: 0, hasStopped: false };
    playEffect("bus");
    return;
  }
  bus.time += seconds;
  const stop = STREET.left + 30, start = STREET.left - 450, arrival = Math.min(1, bus.time / 1.8), departure = Math.max(0, bus.time - 3);
  bus.x = start + (stop - start) * (1 - (1 - arrival) ** 2) + 170 * departure ** 2;
  if (arrival === 1 && !bus.hasStopped) {
    bus.hasStopped = true;
    for (const [x, direction] of [[500, -1], [600, 1]]) {
      const visitor = makeVisitor(pickKind(), direction);
      if (visitor.kind === "pigeon") Object.assign(visitor, makeVisitor("other-dog", direction));
      guard.visitors.push(Object.assign(visitor, { x }));
    }
    playEffect("choose");
  }
  if (bus.x > STREET.right + 20) guard.bus = null;
}

function isBehindBus(visitor) {
  return guard.bus && visitor.x > guard.bus.x - 10 && visitor.x < guard.bus.x + 450;
}

// Now and then a friend looks out from the hiding places too.
function inviteHiders(seconds) {
  guard.nextVisitorIn -= seconds;
  if (guard.nextVisitorIn > 0) return;
  const progress = 1 - guard.courage / FINALE.courage;
  const [longest, shortest] = FINALE.stay, stay = longest + (shortest - longest) * progress;
  const taken = guard.visitors.map(({ spot }) => spot);
  const free = FINALE.spots.filter((spot) => !taken.includes(spot) && spot !== guard.lastSpot).sort(() => Math.random() - 0.5);
  const isPair = progress > 0.3 && Math.random() < 0.45;
  const suspect = Math.random() < 0.4 ? "sneaky-postman" : "postman";
  const kinds = isPair ? [suspect, "grandma"] : [Math.random() < 0.25 ? "grandma" : suspect];
  kinds.forEach((kind, index) => {
    const spot = free[index];
    if (!spot) return;
    guard.lastSpot = spot;
    guard.visitors.push({ ...makeVisitor(kind, spot.x < CROSSING.x ? 1 : -1), x: spot.x, spot, stay, rise: 0, state: "hiding" });
  });
  guard.nextVisitorIn = stay + 0.35 + Math.random() * 0.5;
}

// ---------- looking, barking and saying hello ----------

function canLookAt(visitor) {
  // people behind a curtain or fully hidden cannot be judged
  const isInSight = visitor.spot ? visitor.rise > 0.6 : visitor.x > STREET.left + 54 && visitor.x < STREET.right - 54;
  return !visitor.isHandled && isInSight && !isBehindBus(visitor) && ["walking", "hiding"].includes(visitor.state);
}

// Left and right move to the next visitor on that side.
function updateFocus() {
  const choices = guard.visitors.filter(canLookAt), direction = Number(pressed.has("right")) - Number(pressed.has("left"));
  if (!choices.includes(guard.focus)) guard.focus = null;
  if (guard.focus && direction) {
    const { x } = guard.focus;
    guard.focus = choices.filter((visitor) => (visitor.x - x) * direction > 0)
      .sort((first, second) => Math.abs(first.x - x) - Math.abs(second.x - x))[0] ?? guard.focus;
  }
  guard.focus ??= choices.sort((first, second) => Math.abs(first.x - CROSSING.x) - Math.abs(second.x - CROSSING.x))[0] ?? null;
}

function handleGuardButtons() {
  updateFocus();
  const { focus } = guard, trick = Object.keys(TRICKS).find((name) => pressed.has(name));
  if (guard.barkTime < BARK_PAUSE) return;
  if (pressed.has("voice")) {
    barkFromSeat(focus);
    if (focus) judgeBark(focus);
  } else if (trick) {
    playEffect(trick);
    guard.barkTime = 0.44;
    sayFromSeat(TRICKS[trick].word, GOLD);
    if (focus) judgeGreeting(focus);
  }
}

// New words replace the last ones, so quick barks do not pile up.
function sayFromSeat(text, colour) {
  game.words = game.words.filter((word) => !word.isFromSeat);
  say(text, SEATS.navi.x, SEATS.navi.y - 124, { colour, hasPlate: true, isFromSeat: true });
}

function barkFromSeat(target = null) {
  guard.barkTime = 0;
  guard.barkAt = target && { x: target.x, y: target.y - 40 };
  playEffect("sharpBark");
  if (!isTalking()) sayFromSeat("YAP YAP!", PAPER);
  game.shake = 0.12;
  // the colleague always agrees a moment later
  if (!isTalking()) game.answerIn = 1;
  if (!guard.isLakuAwake && ++guard.sleepyBarks % 9 === 0 && !isTalking()) sayAloud("laku", "Mmh... is it dinner?");
}

function headTop(visitor) {
  const top = visitor.spot ? visitor.spot.top - 40 : visitor.y - visitor.box[1] - 14;
  // words rise, so they start well below the panels
  return Math.max(game.camera.y + 80, top);
}

function judgeBark(visitor) {
  visitor.isHandled = true;
  guard.calls++;
  if (!visitor.isSuspicious) {
    if (visitor.state === "hiding") visitor.stay = visitor.time + 0.8;
    else setState(visitor, "shocked");
    if (guard.phase === "finale") guard.courage = Math.min(FINALE.courage, guard.courage + 1);
    return countMistake(visitor, "wrongBark", visitor.shocked);
  }
  const isAtCrossing = !visitor.spot && Math.abs(visitor.x - CROSSING.x) < CROSSING.reach;
  countSuccess(visitor, isAtCrossing ? "atCrossing" : "caught", isAtCrossing ? 200 : 100);
  throwBits(visitor.x, headTop(visitor) + 40, visitor.kind.includes("postman") ? ["#fbf6e6", "#dfe7ee"] : ["#8f9bb0", GOLD], 10, 170);
  if (visitor.state === "hiding") {
    visitor.stay = visitor.time + 0.3;
    guard.lastHider = visitor;
    guard.courage--;
  } else if (visitor.kind === "pigeon") {
    setState(visitor, "flying");
    playEffect("flutter");
  } else {
    if (visitor.kind === "sneaky-postman") visitor.kind = "postman";
    visitor.direction *= -1;
    visitor.speed = 210;
    setState(visitor, "fleeing");
  }
}

function judgeGreeting(visitor) {
  visitor.isHandled = true;
  guard.calls++;
  if (visitor.isSuspicious) {
    if (visitor.state === "hiding") visitor.stay = visitor.time + 0.5;
    else if (visitor.width === 72) setState(visitor, "greeted");
    return countMistake(visitor, "wrongPaw", `A ${visitor.title}!`);
  }
  if (visitor.state === "hiding") visitor.stay = visitor.time + 0.8;
  else setState(visitor, "greeted");
  countSuccess(visitor, "greeted", 50);
  say("♥", visitor.x, headTop(visitor) - 16, { colour: "#f08a92" });
}

function changeRating(reason) {
  guard.rating = Math.max(0, Math.min(100, guard.rating + RATING[reason]));
}

function countSuccess(visitor, reason, points) {
  guard.streak++;
  const earned = points * Math.min(5, guard.streak);
  guard.points += earned;
  changeRating(reason);
  playEffect("goodCall", guard.streak);
  const words = reason === "greeted" ? visitor.greeted : reason === "atCrossing" ? `${visitor.title}! DOUBLE` : `${visitor.title}!`;
  say(words, visitor.x, headTop(visitor), { colour: GOLD, life: 1.3, hasPlate: true });
  say(`+${earned}`, visitor.x, headTop(visitor) + 11, { life: 1.3, hasPlate: true });
}

function countMistake(visitor, reason, words) {
  guard.streak = 0;
  if (guard.phase === "shift") changeRating(reason);
  playEffect("nothing");
  const x = Math.max(STREET.left + 70, Math.min(STREET.right - 70, visitor.x));
  say(words, x, headTop(visitor), { colour: "#f59a8f", life: 1.4, hasPlate: true });
}
