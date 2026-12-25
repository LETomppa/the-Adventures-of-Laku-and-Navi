const pictures = {};
const canvas = document.getElementById("screen");
const screen = canvas.getContext("2d", { alpha: false });
const view = { width: 512, height: 288, pixel: 1 };
// a tiny copy of the scene, enlarged softly to look out of focus
const blurryScene = document.createElement("canvas").getContext("2d");
const blurryView = document.createElement("canvas").getContext("2d");
const BLUR = 14;
const BLUR_MARGIN = 3; // extra blurry pixels outside the screen, so its edges stay clean

const INK = "#241a2a", PAPER = "#fff3d0", GOLD = "#f2c230", FRAME = "#f3dfb4", DIM = "#8d7a8e";
const CLOTHES = ["#c9434a", "#2b86aa", "#e0b32e", "#f0ece2", "#5b9a4b"];

async function loadPictures() {
  const names = ["kitchen", "kitchen-front", "cupboard-open", "outside", "piles", "map", "duck"];
  const streetNames = ["street", "things", "living-room", "bus", "parcel", ...Object.keys(VISITORS).filter((name) => VISITORS[name].width)];
  const paths = names.map((name) => [name, `art/${name}.png`]);
  for (const name of streetNames) paths.push([`street/${name}`, `art/street/${name}.png`]);
  for (const name of Object.values(PLACES).flatMap(({ pictures: names = [] }) => names)) paths.push([`places/${name}`, `art/places/${name}.png`]);
  for (const [dog, strips] of Object.entries(ANIMATIONS)) {
    for (const strip of Object.keys(strips)) {
      paths.push([`${dog}/${strip}`, `sprites/${dog}/${strip}.png`]);
      paths.push([`${dog}/${strip}/shadow`, `sprites/${dog}/shadows/${strip}.png`]);
    }
    paths.push([`${dog}/portrait`, `sprites/${dog}/portrait.png`]);
    if (dog !== "logan") paths.push([`${dog}/portrait-bowtie`, `sprites/${dog}/portrait-bowtie.png`]);
  }
  await Promise.all(paths.map(async ([name, path]) => {
    const image = new Image();
    image.src = path;
    await image.decode();
    pictures[name] = image;
  }));
  await document.fonts.load('8px "Press Start 2P"');
}

// Every game pixel is a whole number of screen pixels, so all pixels are equally big.
function fitToWindow() {
  const width = Math.round(innerWidth * devicePixelRatio), height = Math.round(innerHeight * devicePixelRatio);
  if (canvas.width === width && canvas.height === height) return;
  canvas.width = width;
  canvas.height = height;
  view.pixel = Math.max(1, Math.floor(Math.min(width / SMALLEST_VIEW.width, height / SMALLEST_VIEW.height)));
  view.width = width / view.pixel;
  view.height = height / view.pixel;
  blurryScene.canvas.width = Math.ceil(view.width / BLUR) + BLUR_MARGIN * 2;
  blurryScene.canvas.height = Math.ceil(view.height / BLUR) + BLUR_MARGIN * 2;
  blurryView.canvas.width = Math.ceil(view.width);
  blurryView.canvas.height = Math.ceil(view.height);
}

function snap(value) {
  return Math.round(value * view.pixel) / view.pixel;
}

function drawText(text, x, y, colour = PAPER, { size = 1, align = "left", shadow = null } = {}) {
  screen.font = `${8 * size}px "Press Start 2P"`;
  screen.textBaseline = "top";
  const width = text.length * 8 * size;
  const left = Math.round(align === "center" ? x - width / 2 : align === "right" ? x - width : x);
  if (shadow) {
    screen.fillStyle = shadow;
    screen.fillText(text, left + size, Math.round(y) + size);
  }
  screen.fillStyle = colour;
  screen.fillText(text, left, Math.round(y));
}

function drawPanel(x, y, width, height, border = FRAME) {
  screen.fillStyle = border;
  screen.fillRect(x, y, width, height);
  screen.fillStyle = INK;
  screen.fillRect(x + 1, y + 1, width - 2, height - 2);
}

// A dog in a photo, with the shadow it stands on.
function drawPosing(name, x, y, look = null) {
  for (const layer of ["/shadow", ""]) drawSprite(screen, name, "sit-looking-at-you", name === "logan" ? 2 : 0, x, y, 1, layer, layer ? null : look);
}

function drawSprite(brush, name, animation, frame, x, y, facing = 1, layer = "", look = null) {
  const strip = ANIMATIONS[name][animation], key = `${name}/${animation}${layer}`, picture = look ? dirtyPicture(key, strip.width, look) : pictures[key];
  brush.save();
  brush.translate(snap(x), snap(y) - strip.ground);
  brush.scale(facing, 1);
  brush.drawImage(picture, frame * strip.width, 0, strip.width, picture.height, -strip.width / 2, 0, strip.width, picture.height);
  brush.restore();
}

function drawAirShadow(brush, x, y, height, surface) {
  const reach = Math.round(30 * Math.max(0.4, 1 - height / 180));
  brush.fillStyle = "rgba(38, 10, 10, 0.34)";
  for (const [half, row] of [[reach - 6, -2], [reach, -1], [reach, 0], [reach - 5, 1]]) {
    // a shadow ends where the furniture ends
    const left = Math.max(snap(x) - half, surface.left ?? 0), right = Math.min(snap(x) + half, surface.right ?? place.room.width);
    if (right > left) brush.fillRect(left, y + row, right - left, 1);
  }
}

function drawBone(brush, x, y) {
  const left = snap(x) - 8, top = snap(y) - 5;
  const parts = (grow, colour) => {
    brush.fillStyle = colour;
    for (const [column, row, width, height] of [[0, 0, 4, 4], [0, 5, 4, 4], [12, 0, 4, 4], [12, 5, 4, 4], [3, 2, 10, 5]]) {
      brush.fillRect(left + column - grow, top + row - grow, width + grow * 2, height + grow * 2);
    }
  };
  parts(1, "#4d2f16");
  parts(0, "#e2a85a");
  brush.fillStyle = "#f8d695";
  brush.fillRect(left + 1, top + 1, 2, 1);
  brush.fillRect(left + 4, top + 3, 8, 1);
  brush.fillRect(left + 13, top + 1, 2, 1);
}

function drawSock(brush, x, y) {
  const left = snap(x) - 6, top = snap(y) - 7;
  brush.fillStyle = "#33272a";
  brush.fillRect(left - 1, top - 1, 8, 12);
  brush.fillRect(left - 1, top + 6, 14, 7);
  brush.fillStyle = "#6bbad6";
  brush.fillRect(left, top, 6, 11);
  brush.fillRect(left, top + 7, 12, 5);
  brush.fillStyle = "#f0ece2";
  brush.fillRect(left, top + 2, 6, 2);
  brush.fillRect(left + 9, top + 7, 3, 5);
}

// The dark edge follows the shape, so nothing gets a box behind it.
function drawOutlined(brush, x, y, blocks, edge = "#2a1c26") {
  drawBlocks(brush, x, y, blocks.map(([, column, row, width, height]) => [edge, column - 1, row - 1, width + 2, height + 2]));
  drawBlocks(brush, x, y, blocks);
}

function drawBlocks(brush, x, y, blocks) {
  for (const [colour, column, row, width, height] of blocks) {
    brush.fillStyle = colour;
    brush.fillRect(snap(x) + column, snap(y) + row, width, height);
  }
}

function drawSausage(brush, x, y) {
  drawBlocks(brush, x, y, [
    ["#4d1c14", -14, -5, 28, 7], ["#4d1c14", -12, -6, 24, 9], ["#4d1c14", -17, -3, 34, 3],
    ["#b5482f", -13, -4, 26, 5], ["#b5482f", -11, -5, 22, 7], ["#e07a4e", -10, -4, 19, 2], ["#ffc09a", -7, -4, 6, 1],
  ]);
}

function drawString(brush, x, y) {
  drawBlocks(brush, x, y, [
    ["#5a4630", -9, -5, 12, 3], ["#5a4630", -11, -3, 4, 7], ["#5a4630", 1, -3, 4, 7], ["#5a4630", -8, 2, 18, 3],
    ["#f2e2b8", -8, -4, 10, 1], ["#f2e2b8", -10, -2, 2, 5], ["#f2e2b8", 2, -2, 2, 5], ["#f2e2b8", -7, 3, 16, 1], ["#b5482f", 9, 1, 4, 4],
  ]);
}

function drawFeather(brush, x, y) {
  drawBlocks(brush, x, y, [
    ["#2f3644", 3, -10, 5, 6], ["#2f3644", -1, -7, 8, 7], ["#2f3644", -5, -3, 9, 7], ["#2f3644", -9, 4, 5, 4],
    ["#8f9bb0", 4, -9, 3, 4], ["#8f9bb0", 0, -6, 6, 5], ["#8f9bb0", -4, -2, 7, 5],
    ["#e8edf5", 4, -8, 1, 3], ["#e8edf5", 1, -5, 2, 3], ["#e8edf5", -2, -1, 2, 3], ["#e8edf5", -7, 4, 3, 2],
  ]);
}

const DRAW_FIND = {
  treat: drawBone, sock: drawSock,
  salmon: (brush, x, y) => drawBlocks(brush, x, y, [["#5c2210", -10, -8, 20, 10], ["#f08a6a", -9, -7, 18, 8], ["#fbd0b8", -6, -7, 2, 8], ["#fbd0b8", 0, -7, 2, 8], ["#fbd0b8", 6, -7, 2, 8], ["#8fa5aa", -9, 0, 18, 1]]),
  mandarin: (brush, x, y) => drawBlocks(brush, x, y, [["#7a3a10", -7, -10, 14, 12], ["#f08a24", -6, -9, 12, 10], ["#ffb35c", -4, -8, 4, 3], ["#3f7a3a", -1, -12, 5, 3]]),
};
const DRAW_CLUE = { string: drawString, feather: drawFeather };

function drawEnlarged(draw, x, y) {
  screen.save();
  screen.translate(snap(x), snap(y));
  screen.scale(2, 2);
  draw(screen, 0, 0);
  screen.restore();
}

// Clues are sharp even for poor eyes.
function drawClues() {
  for (const { kind, x, y, time } of game.finds) {
    if (!DRAW_CLUE[kind]) continue;
    drawGlow(x, y, 34, "255, 226, 140", 0.5);
    drawEnlarged(DRAW_CLUE[kind], x, y);
    drawSparkle(screen, x + 18, y - 18, time);
  }
}

function drawSparkle(brush, x, y, time) {
  const reach = 1 + Math.floor((Math.sin(time * 5) + 1) * 1.4);
  brush.fillStyle = "#fff3b0";
  brush.fillRect(snap(x) - reach, snap(y), reach * 2 + 1, 1);
  brush.fillRect(snap(x), snap(y) - reach, 1, reach * 2 + 1);
}

function drawPigeon(brush, pigeon) {
  const { x, y } = pigeon, flap = pigeon.isAway && Math.floor(pigeon.time * 14) % 2;
  const bob = !pigeon.isAway && Math.sin(pigeon.time * 2.2) > 0.75 ? 1 : 0;
  const block = (colour, column, row, width, height) => {
    brush.fillStyle = colour;
    brush.fillRect(snap(x) + column, snap(y) + row, width, height);
  };
  block("#4f5666", -7, -7, 12, 5);
  block("#7d8698", -6, -8, 9, 5);
  block("#4f5666", 2, -12 + bob, 5, 6);
  block("#5f8f7c", 2, -8 + bob, 4, 2);
  block("#e08a3c", 7, -10 + bob, 2, 1);
  block("#1b1820", 5, -11 + bob, 1, 1);
  block("#3c4250", -11, -6, 5, 2);
  if (pigeon.isAway) block("#a4adbd", -5, flap ? -15 : -4, 7, flap ? 8 : 6);
  else block("#c96a4a", -1, -2, 1, 2);
}

function drawWashingDrum(brush, time) {
  brush.save();
  brush.beginPath();
  brush.arc(WASHING_DRUM.x, WASHING_DRUM.y, WASHING_DRUM.radius, 0, Math.PI * 2);
  brush.clip();
  CLOTHES.forEach((colour, index) => {
    const angle = time * 2.4 + index * 1.26, reach = 9 + index % 3 * 3;
    brush.fillStyle = colour;
    brush.fillRect(Math.round(WASHING_DRUM.x + Math.cos(angle) * reach) - 5, Math.round(WASHING_DRUM.y + 4 + Math.sin(angle) * reach) - 4, 11, 8);
  });
  brush.fillStyle = "rgba(120, 170, 210, 0.35)";
  brush.fillRect(WASHING_DRUM.x - 24, WASHING_DRUM.y + 4 + Math.round(Math.sin(time * 3) * 2), 48, 30);
  brush.fillStyle = "rgba(255, 255, 255, 0.5)";
  brush.fillRect(WASHING_DRUM.x - 13, WASHING_DRUM.y - 13, 7, 2);
  brush.fillRect(WASHING_DRUM.x - 15, WASHING_DRUM.y - 11, 2, 6);
  brush.restore();
}

function drawDogShadow(brush, dog) {
  const surface = highestSurfaceBelow(dog.x, dog.y);
  if (surface.top > place.room.floor) return;
  if (!dog.onGround || dog.lift > 1) return drawAirShadow(brush, dog.x, surface.top, surface.top - dog.y + dog.lift, surface);
  brush.save();
  if (surface.top < place.room.floor) {
    // on furniture the shadow stays on its top
    brush.beginPath();
    brush.rect(surface.left, surface.top - (surface.depth ?? 2), surface.right - surface.left, 20);
    brush.clip();
  }
  drawSprite(brush, dog.name, dog.animation, dog.frame, dog.x, dog.y, dog.facing, "/shadow");
  brush.restore();
}

function drawNightSky(brush) {
  brush.fillStyle = "rgba(14, 18, 58, 0.8)";
  brush.fillRect(WINDOW.left, 0, WINDOW.right - WINDOW.left, WINDOW.bottom);
  drawBlocks(brush, 628, 60, [["#f6eec4", -7, -11, 14, 22], ["#f6eec4", -11, -7, 22, 14], ["#f6eec4", -9, -9, 18, 18], ["#e0d49a", -5, -3, 4, 4], ["#e0d49a", 3, 2, 3, 3],
    ["#dfe6ff", -130, -20, 2, 2], ["#dfe6ff", -96, 18, 2, 2], ["#dfe6ff", -70, -34, 2, 2], ["#dfe6ff", -148, 34, 2, 2], ["#dfe6ff", -40, 40, 2, 2]]);
}

// The view behind a window slides slower than the room, exactly as far as the picture reaches.
function drawWindowView(brush, picture, { left, right, top, bottom }, camera, width) {
  const passed = (right - camera.x) / (width + right - left);
  const viewLeft = snap(left - (picture.width - right + left) * Math.max(0, Math.min(1, passed)));
  brush.beginPath();
  brush.rect(left, top, right - left, bottom - top);
  brush.clip();
  brush.drawImage(picture, viewLeft, top);
  return viewLeft;
}

function drawRoom(brush, camera, width) {
  const left = Math.max(0, Math.floor(camera.x)), span = Math.min(ROOM.width - left, Math.ceil(width) + 1);
  if (left < WINDOW.right && left + span > WINDOW.left) {
    brush.save();
    const outsideLeft = drawWindowView(brush, pictures.outside, WINDOW, camera, width);
    drawPigeon(brush, { ...game.pigeon, x: game.pigeon.x + outsideLeft });
    if (isJourney() && callRule("isNight")) drawNightSky(brush);
    brush.restore();
  }
  brush.drawImage(pictures.kitchen, left, 0, span, ROOM.height, left, 0, span, ROOM.height);
  drawWashingDrum(brush, game.time);
  if (game.save.isCupboardOpen) brush.drawImage(pictures["cupboard-open"], CUPBOARD.x, CUPBOARD.y);
}

// The dog you play is in front, except when it leans over a sleeping friend.
function drawDogs(brush, look = () => null) {
  const order = game.leader.action === "lick" ? [game.leader, game.follower] : [game.follower, game.leader];
  for (const dog of order) drawDogShadow(brush, dog);
  for (const dog of order) drawSprite(brush, dog.name, dog.animation, dog.frame, dog.x, dog.y - dog.lift, dog.facing, "", look(dog));
}

function drawBits(brush) {
  for (const bit of game.bits) {
    brush.fillStyle = bit.colour;
    brush.fillRect(snap(bit.x), snap(bit.y), bit.size, bit.size);
  }
}

function drawScene(brush, camera, width) {
  if (isJourney()) return drawPlace(brush, camera, width);
  drawRoom(brush, camera, width);
  PILES.forEach((pile, index) =>
    brush.drawImage(pictures.piles, index * 72, game.save.dug.includes(index) ? 60 : 0, 72, 60, pile.x - 36, ROOM.floor - 56, 72, 60));
  HIGH_TREATS.forEach((treat, index) => {
    if (game.save.highFound.includes(index)) return;
    drawBone(brush, treat.x, treat.y - 6);
    drawSparkle(brush, treat.x + 9, treat.y - 14, game.time + index);
  });
  // eyes closed while an ear is being licked
  const isEnjoying = isWatcherTickled() || game.mode === "opening" && game.openingTime < OPENING.morning;
  for (const layer of ["/shadow", ""]) {
    drawSprite(brush, "logan", "sit-looking-at-you", isEnjoying ? 2 : Math.floor(game.time / 0.26) % 8, WATCHER_X, ROOM.floor, 1, layer);
  }
  if (!["title", "chapters", "album"].includes(game.mode)) drawDogs(brush);
  drawBits(brush);
  if (game.save.step === "pay" && payWatcher.count > 0) {
    const { leader } = game, progress = Math.max(0, Math.min(1, 1 - payWatcher.wait / PAY_SECONDS));
    const from = { x: leader.x + leader.facing * 38, y: leader.y - 36 }, to = { x: WATCHER_X - 9, y: ROOM.floor - 68 };
    drawBone(brush, from.x + (to.x - from.x) * progress, from.y + (to.y - from.y) * progress - Math.sin(progress * Math.PI) * 16);
  }
  for (const find of game.finds) DRAW_FIND[find.kind]?.(brush, find.x, find.y);
  const left = Math.max(0, Math.floor(camera.x)), span = Math.min(ROOM.width - left, Math.ceil(width) + 1);
  brush.drawImage(pictures["kitchen-front"], left, 0, span, ROOM.height, left, 0, span, ROOM.height);
}

// The old dog sees well only up close.
function drawPoorEyesight(camera) {
  const strength = game.calm;
  if (strength < 0.01) return;
  const { leader } = game, reach = 1 / BLUR;
  blurryScene.imageSmoothingEnabled = true;
  blurryScene.imageSmoothingQuality = "high";
  const margin = BLUR * BLUR_MARGIN, around = { x: camera.x - margin, y: camera.y - margin };
  blurryScene.setTransform(1, 0, 0, 1, 0, 0);
  blurryScene.fillStyle = "#2a1710";
  blurryScene.fillRect(0, 0, blurryScene.canvas.width, blurryScene.canvas.height);
  blurryScene.setTransform(reach, 0, 0, reach, -around.x * reach, -around.y * reach);
  drawScene(blurryScene, around, view.width + margin * 2);

  const { width, height } = blurryView.canvas;
  blurryView.globalCompositeOperation = "copy";
  blurryView.imageSmoothingEnabled = true;
  blurryView.drawImage(blurryScene.canvas, BLUR_MARGIN, BLUR_MARGIN, width / BLUR, height / BLUR, 0, 0, width, height);
  blurryView.globalCompositeOperation = "source-atop";
  blurryView.fillStyle = "rgba(196, 176, 150, 0.28)";
  blurryView.fillRect(0, 0, width, height);
  blurryView.globalCompositeOperation = "destination-out";
  const x = leader.x + leader.facing * 22 - camera.x, y = leader.y - 34 - camera.y;
  const clear = blurryView.createRadialGradient(x, y, 34, x, y, 150);
  clear.addColorStop(0, "rgba(0, 0, 0, 1)");
  clear.addColorStop(0.45, "rgba(0, 0, 0, 0.6)");
  clear.addColorStop(1, "rgba(0, 0, 0, 0)");
  blurryView.fillStyle = clear;
  blurryView.fillRect(0, 0, width, height);

  screen.globalAlpha = strength;
  screen.imageSmoothingEnabled = true;
  screen.drawImage(blurryView.canvas, 0, 0);
  screen.imageSmoothingEnabled = false;
  const dusk = screen.createRadialGradient(x, y, 120, x, y, 380);
  dusk.addColorStop(0, "rgba(28, 16, 22, 0)");
  dusk.addColorStop(1, "rgba(28, 16, 22, 0.62)");
  screen.fillStyle = dusk;
  screen.fillRect(0, 0, view.width, view.height);
  screen.globalAlpha = 1;
}

function drawGlow(x, y, size, colour, strength) {
  const glow = screen.createRadialGradient(x, y, 0, x, y, size);
  glow.addColorStop(0, `rgba(${colour}, ${strength})`);
  glow.addColorStop(1, `rgba(${colour}, 0)`);
  screen.fillStyle = glow;
  screen.fillRect(x - size, y - size, size * 2, size * 2);
}

// Smells rise as slow curls of coloured pixels.
function drawScentCurl(x, y, colour, strength, seed) {
  for (let step = 0; step < 16; step++) {
    const rise = (step * 3.2 + game.time * 13 + seed * 7) % 51;
    const sway = Math.sin(rise * 0.13 + game.time * 1.7 + seed + step) * (3 + rise * 0.13);
    screen.fillStyle = `rgba(${colour}, ${strength * (1 - rise / 51)})`;
    screen.fillRect(snap(x + sway), snap(y - rise), 2, 2);
  }
}

function drawScentTrail(from, to, colour, strength) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y), dots = Math.floor(distance / 7);
  for (let dot = 1; dot < dots; dot++) {
    const progress = dot / dots;
    const wave = Math.sin(dot * 0.5 - game.time * 5) * 6;
    const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(dot * 0.35 - game.time * 7));
    screen.fillStyle = `rgba(${colour}, ${strength * pulse})`;
    screen.fillRect(snap(from.x + (to.x - from.x) * progress), snap(from.y + (to.y - from.y) * progress + wave), 3, 3);
  }
}

function drawSmells() {
  const { scent, save } = game;
  const fresh = Math.max(0, Math.min(1, (SCENT_SECONDS - scent.time) / 2));
  if (game.calm > 0.01 && scent.time < 1.6) {
    const reach = scent.time * SNIFF_REACH / 1.3;
    screen.strokeStyle = `rgba(255, 226, 140, ${0.5 * Math.max(0, 1 - scent.time / 1.6)})`;
    screen.lineWidth = 3;
    screen.beginPath();
    screen.arc(scent.x, scent.y, reach, 0, Math.PI * 2);
    screen.stroke();
  }
  for (const index of save.sniffed) {
    if (save.dug.includes(index)) continue;
    const pile = PILES[index];
    drawGlow(pile.x, ROOM.floor - 22, 46, "255, 200, 70", 0.2 + 0.32 * game.calm + Math.sin(game.time * 3) * 0.06);
    drawScentCurl(pile.x, ROOM.floor - 26, "255, 214, 90", 0.55 + 0.4 * game.calm, index);
  }
  if (game.calm > 0.01 && fresh > 0) {
    const nose = { x: game.dogs.laku.x + game.dogs.laku.facing * 40, y: game.dogs.laku.y - 20 };
    const closest = scent.target;
    if (closest !== null && !save.dug.includes(closest)) {
      drawScentTrail(nose, { x: PILES[closest].x, y: ROOM.floor - 20 }, "255, 214, 90", 0.95 * fresh * game.calm);
    }
    if (scent.foundPlate) {
      drawScentCurl(PLATE.x, PLATE.y, "255, 110, 90", fresh * game.calm, 3);
      drawScentTrail(PLATE, { x: WATCHER_X + 4, y: ROOM.floor - 70 }, "255, 110, 90", fresh * game.calm);
    }
  }
}

function drawSpeech({ who, text }, camera) {
  if (isGuarding()) {
    const { x, y, height } = guardSpot(who);
    return drawSpeechBubble(who, text, x, y - height, camera, ["shift", "finale"].includes(guard.phase) ? 60 : 2);
  }
  const other = isJourney() && journey.people[who];
  if (other) return drawSpeechBubble(who, text, other.x, other.y - other.height, camera);
  const dog = game.dogs[who] ?? game.watcher;
  const height = who === "logan" ? 98 : dog.action === "sleep" ? 40 : 64;
  drawSpeechBubble(who, text, dog.x, dog.y - (dog.lift ?? 0) - height, camera);
}

function speakerX(who) {
  return (isJourney() && journey.people[who] || game.dogs[who] || game.watcher).x;
}

function drawSpeechBubble(who, text, x, y, camera, highest = 60) {
  // someone outside the picture is named, so it is clear who talks
  const isSeen = x > camera.x && x < camera.x + view.width && y < camera.y + view.height - 4;
  const words = (isSeen ? text : `${who === "human" ? "TOMI" : who.toUpperCase()}: ${text}`).split(" "), lines = [""];
  for (const word of words) {
    if ((lines.at(-1) + word).length > 18) lines.push("");
    lines[lines.length - 1] += `${word} `;
  }
  const width = Math.max(...lines.map((line) => line.trim().length)) * 8 + 13, height = lines.length * 11 + 9;
  // under the edge of the panels there is no room above a head, so the bubble moves to the side
  const isBeside = !isGuarding() && isSeen && y - camera.y - height - 8 < highest - 6, side = x - camera.x + 58 + width < view.width ? 1 : -1;
  const wantedLeft = isBeside ? x - camera.x + (side > 0 ? 52 : -52 - width) : x - camera.x - width / 2;
  const left = Math.round(Math.max(4, Math.min(view.width - width - 4, wantedLeft)));
  const top = Math.round(Math.max(highest, Math.min(view.height - height - 8, y - camera.y - height - 8))), tail = Math.max(left + 8, Math.min(left + width - 8, Math.round(x - camera.x)));
  screen.fillStyle = INK;
  screen.fillRect(left - 1, top - 1, width + 2, height + 2);
  screen.fillRect(tail - 5, top + height, 10, 3);
  screen.fillRect(tail - 3, top + height + 3, 6, 2);
  screen.fillStyle = PAPER;
  screen.fillRect(left, top, width, height);
  screen.fillRect(tail - 4, top + height, 8, 2);
  screen.fillRect(tail - 2, top + height + 2, 4, 2);
  lines.forEach((line, index) => drawText(line.trim(), left + 7, top + 6 + index * 11, INK));
}

function drawFloatingWords(camera) {
  const taken = [];
  for (const word of game.words) {
    // words leave the picture together with their place
    if (word.x < camera.x - 30 || word.x > camera.x + view.width + 30) continue;
    const size = word.size ?? 1, fade = Math.min(1, (word.life - word.time) * 4);
    screen.globalAlpha = Math.max(0, fade);
    const x = Math.max(word.text.length * 4 * size + 4, Math.min(view.width - word.text.length * 4 * size - 4, word.x - camera.x));
    const width = word.text.length * 8 * size, isInTheWay = (other) => Math.abs(other.x - x) * 2 < other.width + width + 8 && Math.abs(other.y - y) < 9 * Math.max(size, other.size) + 4;
    // below the panels, and never on top of other words
    let y = Math.max(isJourney() ? 62 : 0, word.y - camera.y - word.time * 16);
    while (taken.some(isInTheWay)) y += 6;
    taken.push({ x, y, width, size });
    if (word.hasPlate) {
      screen.fillStyle = INK;
      screen.fillRect(Math.round(x - width / 2) - 3, Math.round(y) - 2, width + 5, 11);
    }
    drawText(word.text, x, y, word.colour ?? PAPER, { size, align: "center", shadow: INK });
    screen.globalAlpha = 1;
  }
  const sleepers = isGuarding() ? (guard.isLakuAwake ? [] : [{ ...SEATS.laku, facing: 1 }]) : Object.values(game.dogs).filter((dog) => dog.action === "sleep");
  for (const dog of sleepers) {
    for (let letter = 0; letter < 3; letter++) {
      const age = (game.time * 0.5 + letter / 3) % 1;
      screen.globalAlpha = Math.sin(age * Math.PI);
      drawText("z", dog.x - camera.x + dog.facing * 36 + age * 14, dog.y - camera.y - 40 - age * 26, PAPER, { shadow: INK });
      screen.globalAlpha = 1;
    }
  }
}

function drawKeyHint(key, text, x, y) {
  const keyWidth = key.length * 8 + 9, width = keyWidth + 8 + text.length * 8 + 9;
  const left = Math.round(x - width / 2), top = Math.round(y);
  drawPanel(left, top, width, 22);
  screen.fillStyle = "#c9b98f";
  screen.fillRect(left + 4, top + 4, keyWidth, 15);
  screen.fillStyle = PAPER;
  screen.fillRect(left + 4, top + 4, keyWidth, 12);
  drawText(key, left + 9, top + 6, INK);
  drawText(text, left + keyWidth + 12, top + 7);
}

function drawDogPanel(dog, x, isPlayed) {
  const hasTricks = isPlayed && dog.name === "navi", panelWidth = hasTricks ? 184 : 126;
  drawPanel(x, 8, panelWidth, 47, isPlayed ? GOLD : "#6d5a6e");
  screen.fillStyle = "#7fb0a4";
  screen.fillRect(x + 1, 9, 46, 45);
  const isStylish = isJourney() && (callRule("isStylish") || journey.isRoaming && game.save.balls?.length === ballCount());
  screen.drawImage(pictures[`${dog.name}/portrait`], 9, 20, 46, 45, x + 1, 9, 46, 45);
  if (!isPlayed) {
    screen.fillStyle = "rgba(36, 26, 42, 0.5)";
    screen.fillRect(x + 1, 9, 46, 45);
  }
  if (isStylish) {
    // a small tie in the corner, never over the face
    const { colour, dark } = dog.name === "laku" ? BOW_TIES.blue : BOW_TIES.red;
    drawOutlined(screen, x + panelWidth - 14, 48, [[colour, -9, -4, 3, 8], [colour, -6, -3, 3, 6], [colour, 3, -3, 3, 6], [colour, 6, -4, 3, 8], [colour, -2, -2, 4, 4],
      [dark, -3, -2, 1, 4], [dark, 2, -2, 1, 4], [dark, -7, 0, 3, 1], [dark, 4, 0, 3, 1], ["rgba(255, 255, 255, 0.5)", -8, -3, 2, 1], ["rgba(255, 255, 255, 0.5)", 6, -3, 2, 1], ["rgba(255, 255, 255, 0.5)", -1, -1, 1, 1]], dark);
  }
  drawText(dog.title, x + 53, 12, isPlayed ? GOLD : DIM);
  drawText(isPlayed ? `E ${dog.skill}` : "TAB", x + 53, 23, isPlayed ? PAPER : DIM);
  drawText(isPlayed ? "F BARK" : dog.action === "sleep" ? "ASLEEP" : "SWAP", x + 53, 33, isPlayed ? PAPER : DIM);
  if (!hasTricks) return;
  drawText("R LICK", x + 53, 43, friendToLick(dog) ? PAPER : DIM);
  drawText("1 PAW", x + 119, 23);
  drawText("2 SPEAK", x + 119, 33);
}

function drawLickHint(camera) {
  const { leader } = game;
  const isWaiting = Math.abs(leader.speed) < 5 && (!leader.action || leader.action === "sit");
  if (!isWaiting || isTalking() || game.save.step === "pay" || !friendToLick(leader)) return;
  drawKeyHint("R", "lick", leader.x - camera.x - leader.facing * 46, leader.y - camera.y - 86);
}

function drawStatus() {
  drawDogPanel(game.dogs.laku, 8, game.leader === game.dogs.laku);
  drawDogPanel(game.dogs.navi, 140, game.leader === game.dogs.navi);
  const right = Math.floor(view.width) - 8;
  if (!isStepBefore("sneak") || isStepBefore("treats")) return;
  drawPanel(right - 62, 8, 62, 22);
  drawBone(screen, right - 47, 18);
  drawText(`${treatsFound() - payWatcher.count}/${TREAT_COUNT}`, right - 6, 15, GOLD, { align: "right" });
}

// What to do now, where to go, and which button helps.
function drawGoal(camera) {
  const { goal, mark } = currentGoal(), top = Math.round(view.height) - 32, hint = currentHint();
  if (hint) {
    const width = hint.key.length * 8 + hint.text.length * 8 + 26;
    drawKeyHint(hint.key, hint.text, goal ? view.width - 8 - width / 2 : view.width / 2, top);
  }
  // on a narrow screen the hint is worth more than the goal
  if (!goal || isTalking() || hint && (goal.length + hint.key.length + hint.text.length) * 8 + 78 > view.width) return;
  const isLeft = mark && mark.x < camera.x + 10, isRight = mark && mark.x > camera.x + view.width - 10;
  const text = `${isLeft ? "← " : ""}${goal}${isRight ? " →" : ""}`;
  drawPanel(8, top, text.length * 8 + 15, 22, GOLD);
  drawText(text, 16, top + 7, PAPER);
  const isCovered = mark && (Math.abs(game.speech ? speakerX(game.speech.who) - mark.x : 999) < 90 || game.words.some((word) => Math.abs(word.x - mark.x) < 70));
  if (!mark || isLeft || isRight || isCovered || mark.y - camera.y < 70 && mark.x - camera.x < 340) return;
  const x = Math.round(mark.x - camera.x), y = Math.round(mark.y - camera.y + Math.sin(game.time * 5) * 3);
  for (const [half, row, colour] of [[7, -9, INK], [6, -8, INK], [5, -6, INK], [4, -4, INK], [3, -2, INK], [2, 0, INK],
    [5, -8, GOLD], [4, -6, GOLD], [3, -4, GOLD], [2, -2, GOLD]]) {
    screen.fillStyle = colour;
    screen.fillRect(x - half, y + row, half * 2, 3);
  }
}

// How much longer the labrador keeps his eyes closed.
function drawTickleTime(camera) {
  const { navi } = game.dogs;
  if (!isWatcherTickled() || navi.lickSeconds < TICKLE_SECONDS) return;
  const x = Math.round(WATCHER_X - camera.x) - 26, y = Math.round(ROOM.floor - camera.y) - 130;
  drawPanel(x, y, 52, 8, INK);
  screen.fillStyle = "#f08a92";
  screen.fillRect(x + 2, y + 2, Math.round(48 * (1 - navi.actionTime / navi.lickSeconds)), 4);
}

function drawOpening(camera) {
  const time = game.openingTime, middle = view.width / 2;
  const night = time < OPENING.morning ? 1 : Math.max(0, 1 - (time - OPENING.morning) * 2.5);
  screen.globalAlpha = night;
  screen.globalCompositeOperation = "multiply";
  screen.fillStyle = "#3c4a8e";
  screen.fillRect(0, 0, view.width, view.height);
  screen.globalCompositeOperation = "source-over";
  if (time < OPENING.dark) {
    const x = (PLATE.x - camera.x) * 2, y = (PLATE.y - camera.y) * 2;
    drawGlow(x, y, 90, "255, 214, 120", 0.4);
    drawEnlarged(drawSausage, x, y);
  }
  // from moonlight to pitch black
  screen.globalAlpha = Math.min(night, Math.max(0, (time - OPENING.dark) * 4));
  screen.fillStyle = "#0c0812";
  screen.fillRect(0, 0, view.width, view.height);
  screen.globalAlpha = Math.max(0, 1 - time * 2);
  screen.fillRect(0, 0, view.width, view.height);
  screen.globalAlpha = 1;
  screen.fillStyle = "#0c0812";
  screen.fillRect(0, 0, view.width, 24);
  screen.fillRect(0, Math.floor(view.height) - 24, view.width, 25);
  const caption = (text, y, colour = PAPER, size = 1) => drawText(text, middle, y, colour, { size, align: "center", shadow: INK });
  if (time > 0.4 && time < OPENING.dark) caption("LAST NIGHT", 40, PAPER, 2);
  if (time > 3.9 && time < OPENING.morning) caption("munch munch", view.height / 2, DIM);
  if (time > OPENING.morning + 0.2 && time < OPENING.window) caption("THIS MORNING", 40, PAPER, 2);
  if (time > OPENING.alarm && time < OPENING.title) drawSpeechBubble("navi", "THE SAUSAGE IS GONE!", game.dogs.navi.x, game.dogs.navi.y - 64, camera);
  if (time > OPENING.title) {
    screen.fillStyle = "rgba(24, 14, 24, 0.78)";
    screen.fillRect(0, Math.round(view.height * 0.56), view.width, 72);
    caption("CHAPTER 1", Math.round(view.height * 0.56) + 12, PAPER, 2);
    caption("THE MISSING SAUSAGE", Math.round(view.height * 0.56) + 36, GOLD, 3);
  }
  drawText("ENTER skip", view.width - 8, view.height - 16, DIM, { align: "right" });
}

function drawPhoto() {
  const { title, caption, next, button } = PHOTOS[game.photo], isAlbum = game.mode === "album";
  const isTaken = !isAlbum || Boolean(readSave()?.finished?.includes(game.photo));
  const middle = Math.round(view.width / 2), top = Math.round(view.height / 2) - 125;
  screen.fillStyle = "rgba(24, 14, 24, 0.72)";
  screen.fillRect(0, 0, view.width, view.height);
  drawText(isAlbum ? "PHOTO ALBUM" : title, middle, top, GOLD, { size: 2, align: "center", shadow: INK });
  const left = middle - 105, frameTop = top + 26, width = 194, height = 118, corner = { x: 824, y: 250 };
  screen.fillStyle = INK;
  screen.fillRect(left - 1, frameTop - 1, 212, 160);
  screen.fillStyle = "#fbf6e6";
  screen.fillRect(left, frameTop, 210, 158);
  screen.save();
  screen.beginPath();
  screen.rect(left + 8, frameTop + 8, width, height);
  screen.clip();
  if (!isTaken) {
    screen.fillStyle = "#4a3a4e";
    screen.fillRect(left + 8, frameTop + 8, width, height);
    drawText("?", middle, frameTop + 50, FRAME, { size: 4, align: "center" });
  } else if (game.photo > 2) {
    drawPlacePhoto(left + 8, frameTop + 8, width, height);
  } else if (game.photo === 2) {
    drawGuardPhoto(left + 8, frameTop + 8);
  } else {
    screen.translate(left + 8 - corner.x, frameTop + 8 - corner.y);
    screen.drawImage(pictures.kitchen, corner.x, corner.y, width, height, corner.x, corner.y, width, height);
    for (const layer of ["/shadow", ""]) {
      drawSprite(screen, "logan", "sit-looking-at-you", 0, 921, 350, 1, layer);
      drawSprite(screen, "laku", "sit-looking-at-you", 0, 868, 354, 1, layer);
      drawSprite(screen, "navi", "sit-looking-at-you", 0, 972, 354, 1, layer);
    }
  }
  screen.restore();
  drawText(isTaken ? caption : "Not taken yet", middle, frameTop + 137, INK, { align: "center" });
  drawText(isAlbum ? `${game.photo} ${CHAPTER_TITLES[game.photo - 1]}` : next, middle, top + 194, PAPER, { align: "center", shadow: INK });
  if (isAlbum) return drawKeyHint("← →", "turn the page", middle, top + 212);
  drawKeyHint("ENTER", button, middle, top + 212);
  // the flash of the camera
  screen.fillStyle = `rgba(255, 255, 255, ${Math.max(0, 1 - game.photoTime * 2.2)})`;
  screen.fillRect(0, 0, view.width, view.height);
}

function drawMenu(title, items) {
  const middle = view.width / 2, top = menuTop();
  if (title) drawText(title, middle, top - 34, GOLD, { size: 2, align: "center", shadow: INK });
  items.forEach((item, index) => {
    const isChosen = index === game.menuIndex, y = Math.round(top + index * 19);
    drawPanel(Math.round(middle) - 76, y, 152, 17, isChosen ? GOLD : "#6d5a6e");
    drawText(item.label, middle, y + 5, isChosen ? GOLD : PAPER, { align: "center" });
  });
}

function menuTop() {
  return game.mode === "title" ? view.height * 0.48 : game.mode === "chapters" ? chaptersTop() : view.height / 2 - 30;
}

function menuItemAt(x, y, items) {
  const index = Math.floor((y - menuTop()) / 19);
  return Math.abs(x - view.width / 2) < (game.mode === "chapters" ? 130 : 76) && index >= 0 && index < items.length ? index : -1;
}

function drawTitle() {
  const middle = Math.round(view.width / 2), sway = Math.floor(game.time / 0.3) % 8;
  screen.fillStyle = "rgba(24, 14, 24, 0.5)";
  screen.fillRect(0, 0, view.width, view.height);
  drawText("THE ADVENTURES OF", middle, 28, PAPER, { align: "center", shadow: INK });
  drawText("LAKU AND NAVI", middle, 46, GOLD, { size: 4, align: "center", shadow: "#7c2a20" });
  screen.save();
  screen.translate(0, Math.round(view.height));
  screen.scale(2, 2);
  drawSprite(screen, "laku", "sit-looking-at-you", sway, (middle - 158) / 2, -6);
  drawSprite(screen, "navi", "sit-looking-at-you", (sway + 3) % 8, (middle + 158) / 2, -6);
  screen.restore();
  const items = menuItems();
  drawMenu("", items);
}

function drawControls() {
  const left = Math.round(view.width / 2) - 150, top = Math.round(view.height / 2) - 128;
  drawPanel(left, top, 300, 256);
  drawText("CONTROLS", view.width / 2, top + 14, GOLD, { size: 2, align: "center" });
  const rows = [["← → / A D", "walk, run"], ["SPACE / ↑", "jump"], ["↓ / S", "nap, sit, drop"], ["TAB / Q", "swap dogs"],
    ["E", "sniff / dig / use"], ["F", "bark"], ["R", "lick an ear (Navi)"], ["1", "give a paw (Navi)"], ["2", "speak (Navi)"], ["N", "sound"], ["L / M", "list / map (free roam)"], ["ESC", "pause"]];
  rows.forEach(([key, text], index) => {
    drawText(key, left + 14, top + 40 + index * 15, PAPER);
    drawText(text, left + 100, top + 40 + index * 15, FRAME);
  });
  drawText("ENTER back", view.width / 2, top + 238, DIM, { align: "center" });
}

function drawFrame() {
  const { camera } = game, pixel = view.pixel, zoom = openingZoom();
  const shake = game.shake > 0 ? Math.round(Math.sin(game.time * 90) * game.shake * 5) : 0;
  const seen = { x: snap(camera.x), y: snap(camera.y + shake) };
  screen.imageSmoothingEnabled = false;
  screen.setTransform(pixel, 0, 0, pixel, 0, 0);
  screen.fillStyle = "#2a1710";
  screen.fillRect(0, 0, view.width, view.height);
  if (isGuarding()) return drawGuardFrame(seen);
  screen.scale(zoom, zoom);
  screen.translate(-seen.x, -seen.y);
  drawScene(screen, seen, view.width / zoom);
  screen.setTransform(pixel, 0, 0, pixel, 0, 0);
  drawPoorEyesight(seen);
  screen.translate(-seen.x, -seen.y);
  if (isJourney()) {
    drawPlaceSmells();
  } else {
    drawSmells();
    drawClues();
  }
  screen.setTransform(pixel, 0, 0, pixel, 0, 0);
  if (game.mode === "title") return drawTitle();
  if (game.mode === "chapters") return drawChapters();
  if (game.mode === "album") return drawPhoto();
  if (game.mode === "credits") return drawCredits();
  if (game.mode === "controls") return drawControls();

  if (game.mode === "opening") return drawOpening(seen);
  if (isJourney()) callRule("drawOver", seen);
  if (game.mode === "photo") return drawPhoto();
  if (isJourney()) return drawJourneyPanels(seen);
  if (game.mode === "playing") drawLickHint(seen);
  drawTickleTime(seen);
  drawFloatingWords(seen);
  if (game.speech) drawSpeech(game.speech, seen);
  drawStatus();
  if (game.mode === "paused") drawPause();
  else drawGoal(seen);
}

function drawPause() {
  screen.fillStyle = "rgba(24, 14, 24, 0.55)";
  screen.fillRect(0, 0, view.width, view.height);
  drawMenu("PAUSED", menuItems());
}
