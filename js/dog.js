const JUMP_MEMORY = 0.12;   // a jump pressed slightly before landing still counts
const LEDGE_PATIENCE = 0.1; // and so does one pressed just after running off an edge
const PAW_WIDTH = 13;
const EDGE_COMFORT = 25;    // a dog standing closer than this to an edge backs away from it

// Where the dogs are. Chapters bring places of their own.
const KITCHEN = { room: ROOM, platforms: PLATFORMS };
let place = KITCHEN;

function makeDog(name) {
  return {
    name, ...DOGS[name],
    x: DOGS[name].start, y: place.room.floor, speed: 0, fall: 0, facing: 1,
    onGround: true, platform: null, airTime: 0, jumpWish: 0, dropping: 0,
    action: null, actionTime: 0, lift: 0, lickSeconds: LICK_SECONDS, idleTime: 0, runTime: 0, distance: 0,
    animation: "idle", animationTime: 0, isFollowing: false, isCalled: false,
  };
}

function startAction(dog, action) {
  dog.action = action;
  dog.actionTime = 0;
  dog.idleTime = 0;
  dog.lift = 0;
}

function isOverPit(x) {
  return Boolean(place.pits?.some((pit) => x > pit.left + 12 && x < pit.right - 12));
}

function highestSurfaceBelow(x, y) {
  let surface = { top: isOverPit(x) ? place.room.floor + 90 : place.room.floor };
  for (const platform of place.platforms) {
    const isAbove = x > platform.left - PAW_WIDTH && x < platform.right + PAW_WIDTH;
    if (isAbove && platform.top >= y - 0.01 && platform.top < surface.top) surface = platform;
  }
  return surface;
}

function jump(dog) {
  dog.fall = -dog.jumpSpeed;
  dog.onGround = false;
  dog.platform = null;
  dog.jumpWish = 0;
  dog.airTime = LEDGE_PATIENCE;
  dog.isRising = true;
  // the old dog hops over water with some help
  dog.isLeaping = Boolean(dog.leapSpeed) && isBlockedAhead(dog, dog.facing, 46);
  if (dog.action !== "bark") dog.action = null;
  playEffect(dog.name === "navi" ? "jump" : "hop");
}

// Water or a low obstacle right in front of the paws.
function isBlockedAhead(dog, direction, waterReach = 16) {
  const isAhead = (x, reach) => (x - dog.x) * direction > -4 && (x - dog.x) * direction < reach;
  return Boolean(place.pits?.some((pit) => isAhead(direction > 0 ? pit.left : pit.right, waterReach)))
    || Boolean(place.walls?.some((wall) => !wall.isOpen && wall.top > place.room.floor - 60 && dog.y > wall.top && isAhead(wall.x, 26)));
}

// No wall and no end of the room between two spots on the floor.
function isFreeWay(from, to) {
  return to >= place.room.left && to <= place.room.right && !place.walls?.some(({ x, isOpen }) => !isOpen && (x - from) * (x - to) < 0);
}

// Nobody jumps into water that is too wide.
function canJumpOver(dog, { left, right }) {
  return right - left - 24 < 2 * dog.jumpSpeed / dog.gravity * (dog.leapSpeed ?? dog.topSpeed);
}

// Decides which buttons the dog you are not playing "presses".
function followLeader(dog, leader) {
  const wishes = { direction: 0, jump: false, down: false };
  if (dog.action && dog.action !== "sit") return wishes;
  const leaderMoves = Math.abs(leader.speed) > 20;
  if (dog.onGround) dog.isClimbing = false;
  if (dog.isClimbing) {
    if (Math.abs(leader.x - dog.x) > 8) wishes.direction = Math.sign(leader.x - dog.x);
    return wishes;
  }
  // sharing the same furniture is close enough
  if (dog.platform && dog.platform === leader.platform && !leaderMoves) {
    dog.isFollowing = dog.isCalled = false;
    return wishes;
  }
  // the young one runs ahead and waits, the old one stays behind
  const target = place.followTarget?.(dog, leader) ?? (dog.name === "navi" && !dog.isCalled
    ? leader.x + leader.facing * (leaderMoves ? 105 : 62)
    : leader.x);
  // nobody waits in the water
  const pit = place.pits?.find(({ left, right }) => target > left - 22 && target < right + 22);
  const dryTarget = !pit ? target : leader.x < (pit.left + pit.right) / 2 ? pit.left - 24 : pit.right + 24;
  const gap = Math.max(place.room.left, Math.min(isCupboardGuarded() ? WATCHER_X - 60 : place.room.right, dryTarget)) - dog.x;
  if (Math.abs(gap) > dog.followStart) dog.isFollowing = true;
  if (Math.abs(gap) < (dog.isCalled ? 58 : dog.followStop)) dog.isFollowing = dog.isCalled = false;
  if (dog.isFollowing) wishes.direction = Math.sign(gap);
  if (dog.onGround && wishes.direction && isBlockedAhead(dog, wishes.direction)) {
    if (place.pits?.some((water) => Math.abs((water.left + water.right) / 2 - dog.x) < (water.right - water.left) / 2 + 30 && !canJumpOver(dog, water))) wishes.direction = 0;
    else wishes.jump = true;
  }

  const climb = dog.y - leader.y, reach = dog.jumpSpeed ** 2 / (2 * dog.gravity) - 6;
  if (dog.onGround && leader.onGround) {
    if (climb < -10 && !leaderMoves) wishes.down = true;
    if (climb > 10 && climb < reach && leader.platform && dog.x > leader.platform.left - 40 && dog.x < leader.platform.right + 40) {
      wishes.jump = dog.isClimbing = true;
      wishes.direction = Math.sign(leader.x - dog.x);
    }
  }
  return wishes;
}

function moveDog(dog, wishes, seconds) {
  const isBusy = ["sniff", "dig", "lick", "wake"].includes(dog.action) || dog.action in TRICKS;
  const isResting = dog.action === "sleep" || dog.action === "sit";
  if (isResting && (wishes.direction || wishes.jump)) {
    startAction(dog, dog.action === "sleep" ? "wake" : null);
    if (dog.action) return;
  }
  const direction = isBusy ? 0 : wishes.direction;
  if (wishes.jump && !isBusy) dog.jumpWish = JUMP_MEMORY;
  if (direction) dog.facing = direction;

  // running straight for a while builds up to top speed
  const isRunning = direction && Math.sign(dog.speed) === direction && Math.abs(dog.speed) > dog.topSpeed * 0.95;
  dog.runTime = isRunning ? dog.runTime + seconds : direction && !dog.onGround ? dog.runTime : 0;
  dog.isZooming = Boolean(dog.zoomSpeed) && dog.runTime > dog.zoomAfter;
  let wantedSpeed = direction * (dog.isZooming ? dog.zoomSpeed : dog.topSpeed);
  if (dog.isLeaping && !dog.onGround) wantedSpeed = direction * dog.leapSpeed;
  if (!direction && !isBusy && dog.platform && Math.abs(dog.speed) < 60) {
    // on narrow furniture the calm spot is the middle; slowing down on the way there avoids stepping past it
    const { left, right } = dog.platform, comfort = Math.min(EDGE_COMFORT, (right - left) / 2);
    const distance = Math.max(left + comfort, Math.min(right - comfort, dog.x)) - dog.x;
    if (Math.abs(distance) > 0.5) wantedSpeed = Math.max(-55, Math.min(55, distance * 12));
  }
  const isSpeedingUp = direction && dog.speed * direction >= 0 && Math.abs(dog.speed) < Math.abs(wantedSpeed);
  const change = (isSpeedingUp ? dog.acceleration : dog.braking) * (dog.onGround ? place.grip?.(dog) ?? 1 : 1) * seconds;
  dog.speed += Math.max(-change, Math.min(change, wantedSpeed - dog.speed));

  const before = dog.x;
  const { left: leftEnd, right: rightEnd } = place.room;
  dog.x = Math.max(leftEnd, Math.min(rightEnd, dog.x + dog.speed * seconds));
  if (dog.x === leftEnd || dog.x === rightEnd) dog.speed = 0;
  // the old dog never walks into water, he stops and thinks
  if (dog.name === "laku" && dog.onGround && !dog.platform && dog.speed && place.pits?.some((pit) => dog.x > pit.left - 10 && dog.x < pit.right + 10 && Math.sign(pit.left + pit.right - 2 * before) === Math.sign(dog.speed))) Object.assign(dog, { x: before, speed: 0 });
  for (const wall of place.walls ?? []) {
    if (wall.isOpen || dog.y <= wall.top || (before - wall.x) * (dog.x - wall.x) > 0) continue;
    dog.x = wall.x + (before < wall.x ? -1 : 1);
    dog.speed = 0;
  }
  dog.distance += Math.abs(dog.x - before);

  dog.jumpWish -= seconds;
  dog.dropping -= seconds;
  if (dog.onGround && !dog.platform && isOverPit(dog.x)) {
    Object.assign(dog, { onGround: false, airTime: 0, fall: 0 });
  } else if (dog.onGround) {
    const isOverEdge = dog.platform && (dog.x < dog.platform.left - PAW_WIDTH || dog.x > dog.platform.right + PAW_WIDTH);
    if (dog.platform && (isOverEdge || wishes.down)) {
      dog.dropping = wishes.down ? 0.12 : 0;
      dog.airTime = wishes.down ? LEDGE_PATIENCE : 0;
      dog.onGround = false;
      dog.platform = null;
      dog.fall = 0;
      if (dog.action === "sit") dog.action = null;
    }
  } else {
    dog.airTime += seconds;
  }
  if (dog.jumpWish > 0 && (dog.onGround || dog.airTime < LEDGE_PATIENCE)) jump(dog);

  if (!dog.onGround) {
    // letting go of the button early makes a smaller jump
    if (dog.isRising && !dog.isLeaping && wishes.jumpHeld === false && dog.fall < -dog.jumpSpeed * 0.45) dog.fall = -dog.jumpSpeed * 0.45;
    if (dog.fall >= 0) dog.isRising = false;
    const previousY = dog.y;
    dog.y += dog.fall * seconds + 0.5 * dog.gravity * seconds * seconds;
    dog.fall += dog.gravity * seconds;
    const surface = highestSurfaceBelow(dog.x, previousY);
    if (dog.fall > 0 && dog.y >= surface.top && !(dog.dropping > 0 && surface.left)) {
      dog.y = surface.top;
      dog.platform = surface.left ? surface : null;
      if (dog.fall > 140) playEffect("land");
      dog.onGround = true;
      dog.landedHard = dog.fall > 330;
      dog.fall = dog.airTime = 0;
    }
  }
}

function updateActions(dog, seconds, isPlayed) {
  dog.actionTime += seconds;
  const lengths = { wake: 0.45, sniff: 1.1, bark: 0.44, lick: dog.lickSeconds };
  if (dog.actionTime > lengths[dog.action]) startAction(dog, null);
  if (dog.actionTime > TRICKS[dog.action]?.seconds) startAction(dog, "sit");
  const isStill = dog.onGround && Math.abs(dog.speed) < 5 && !dog.action;
  dog.idleTime = !isTalking() && (isStill || dog.action === "sit") ? dog.idleTime + seconds : 0;
  const rests = dog.sitAfter * (isPlayed ? 1.6 : 1);
  if (isStill && dog.platform?.isWindowSill && dog.name === "navi" && dog.idleTime > 0.7) dog.action = "sit";
  if (isStill && dog.idleTime > rests) dog.action = "sit";
  if (dog.action === "sit" && dog.idleTime > dog.sleepAfter) startAction(dog, "sleep");
}

function chooseAnimation(dog) {
  const speed = Math.abs(dog.speed);
  if (!dog.onGround) return dog.name === "navi" ? "jump" : "hop";
  if (speed > 6) return dog.runAbove && speed > dog.runAbove ? "run" : "trot";
  if (dog.action === "wake") return "idle";
  if (dog.action === "sit") return dog.name === "navi" && dog.platform?.isWindowSill ? "guard" : "sit";
  if (dog.action === "lick" && isTall(dog.licked)) return "leap-lick";
  if (dog.action) return dog.action;
  return dog.idleTime > 2.2 ? "look-at-you" : "idle";
}

function currentFrame(dog, seconds) {
  const name = chooseAnimation(dog);
  dog.animationTime = name === dog.animation ? dog.animationTime + seconds : 0;
  dog.animation = name;
  const strip = ANIMATIONS[dog.name][name];
  const frames = pictures[`${dog.name}/${name}`].width / strip.width;
  if (name === "jump" || name === "hop") return dog.fall < -120 ? 0 : dog.fall < 150 ? 1 : 2;
  if (name === "leap-lick") return Math.floor(dog.hopProgress * 3);
  const progress = strip.stride ? dog.distance / strip.stride : dog.animationTime / strip.seconds;
  return Math.floor(progress) % frames;
}
