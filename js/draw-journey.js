// Drawing for all walking places: layers, dogs with dirty paws, panels and pages.
const dirtyPictures = {};

// Mud or water on the lower half of a dog. Made once for each strip.
function dirtyPicture(key, width, look) {
  const name = `${key}/${look}`;
  if (dirtyPictures[name]) return dirtyPictures[name];
  const picture = pictures[key], { width: length, height } = picture;
  const brush = new OffscreenCanvas(length, height).getContext("2d");
  brush.drawImage(picture, 0, 0);
  brush.globalCompositeOperation = "source-atop";
  for (let start = 0; start < length; start += width) {
    if (look === "shadow") {
      brush.fillStyle = "#120c1c";
      brush.fillRect(start, 0, width, height);
      continue;
    }
    // the same pattern in every frame
    if (look === "muddy") {
      for (let column = 0; column < width; column += 2) {
        const reach = 24 + Math.sin(column * 0.35) * 5 + Math.sin(column * 1.3) * 5;
        for (const [part, strength] of [[1, 0.42], [0.72, 0.4], [0.4, 0.5]]) {
          brush.fillStyle = `rgba(66, 42, 27, ${strength})`;
          brush.fillRect(start + column, Math.round(height - reach * part), 2, height);
        }
      }
      for (let splash = 0; splash < 26; splash++) {
        brush.fillStyle = "rgba(66, 42, 27, 0.75)";
        brush.fillRect(start + (splash * 47 + splash * splash * 13) % width, Math.round(height - 24 - splash * 29 % 26), 1 + splash % 3, 1 + splash % 2);
      }
      continue;
    }
    for (let splash = 0; splash < 120; splash++) {
      brush.fillStyle = ["rgba(40, 70, 95, 0.35)", "rgba(200, 232, 245, 0.55)"][splash % 2];
      brush.fillRect(start + (splash * 47 + splash * splash * 13) % width, Math.round(height * (0.15 + (splash * 29 % 100) / 125)), 1, 2);
    }
  }
  return dirtyPictures[name] = brush.canvas;
}

// A layer wider than the view slides slower than the room, exactly as far as it reaches.
function drawFarLayer(brush, name, camera, width) {
  const picture = pictures[`places/${name}`], way = place.room.width - width;
  const slide = way > 0 ? Math.max(0, Math.min(1, camera.x / way)) : 0;
  brush.drawImage(picture, snap(camera.x - slide * Math.max(0, picture.width - width)), 0);
}

function drawLayer(brush, name, camera, width) {
  const picture = pictures[`places/${name}`], left = Math.max(0, Math.floor(camera.x)), span = Math.min(picture.width - left, Math.ceil(width) + 1);
  if (span > 0) brush.drawImage(picture, left, 0, span, picture.height, left, 0, span, picture.height);
}

function drawPlace(brush, camera, width) {
  const parts = scenery();
  parts.drawBack(brush, camera, width);
  for (const print of journey.prints) {
    brush.fillStyle = print.colour;
    brush.fillRect(snap(print.x), print.y, 4, 2);
  }
  parts.drawThings?.(brush, camera, width);
  if (journey.isRoaming) journey.rules.stations?.forEach(({ x, hasNoSign }) => hasNoSign || drawStation(brush, x));
  callRule("drawThings", brush, camera, width);
  if (journey.isRoaming) drawCases(brush);
  drawBalls(brush);
  if (!journey.areDogsHidden) drawDogs(brush, (dog) => callRule("dogLook", dog) ?? null);
  parts.drawFront?.(brush, camera, width);
  callRule("drawFront", brush, camera, width);
  drawBits(brush);
  for (const find of game.finds) DRAW_FIND[find.kind]?.(brush, find.x, find.y);
}

// One cell of a strip in art/places, standing on y.
function drawCell(brush, name, column, width, x, y, facing = 1) {
  const picture = pictures[`places/${name}`];
  brush.save();
  brush.translate(snap(x), snap(y) - picture.height);
  brush.scale(facing, 1);
  brush.drawImage(picture, column * width, 0, width, picture.height, -width / 2, 0, width, picture.height);
  brush.restore();
}

function drawLogan(brush, logan) {
  const { navi } = game.dogs, isEnjoying = navi.action === "lick" && navi.licked === logan;
  for (const layer of ["/shadow", ""]) {
    if (logan.isWalking) drawSprite(brush, "logan", "walk", Math.floor(logan.distance / ANIMATIONS.logan.walk.stride) % 8, logan.x, logan.y, logan.facing, layer);
    else drawSprite(brush, "logan", "sit-looking-at-you", isEnjoying ? 2 : Math.floor(journey.time / 0.26) % 8, logan.x, logan.y, 1, layer);
  }
}

// A sign with a paw shows where something can be started.
function drawStation(brush, x) {
  const { floor } = place.room, ink = journey.activity ? "#8d7a8e" : "#5c2210";
  drawBlocks(brush, x, floor - 14, [["#2a1c26", -3, -34, 6, 46], ["#8a5a24", -2, -33, 4, 44], ["#2a1c26", -17, -62, 34, 30], ["#c79a63", -16, -61, 32, 28], ["#e0bd86", -16, -61, 32, 2]]);
  drawBlocks(brush, x, floor - 60, [[ink, -5, 0, 10, 7], [ink, -6, 2, 12, 4], [ink, -10, -4, 4, 5], [ink, -5, -8, 4, 5], [ink, 1, -8, 4, 5], [ink, 6, -4, 4, 5]]);
}

function drawBalls(brush) {
  (scenery().balls ?? []).forEach((ball, index) => {
    if (game.save.balls?.includes(`${journey.placeName}-${index}`)) return;
    drawBall(brush, ball.x, ball.y);
    drawSparkle(brush, ball.x + 8, ball.y - 12, journey.time + index);
  });
}

// A ball that lies on y.
function drawBall(brush, x, y) {
  drawBlocks(brush, x, y - 5, [["#5b6420", -4, -5, 8, 11], ["#5b6420", -5, -4, 10, 9], ["#c3d13a", -4, -4, 8, 9], ["#c3d13a", -3, -5, 6, 11],
    ["#e8f07a", -3, -4, 3, 3], ["#fbf6e6", 1, -3, 1, 3], ["#fbf6e6", 0, 0, 1, 2], ["#fbf6e6", -2, 2, 2, 1]]);
}

function drawPlaceSmells() {
  const { scent } = game;
  if (game.calm > 0.01 && scent.time < 1.6) {
    screen.strokeStyle = `rgba(255, 226, 140, ${0.5 * Math.max(0, 1 - scent.time / 1.6)})`;
    screen.lineWidth = 3;
    screen.beginPath();
    screen.arc(scent.x, scent.y, scent.time * SNIFF_REACH / 1.3, 0, Math.PI * 2);
    screen.stroke();
  }
  drawClues();
  scenery().drawSmells?.();
  callRule("drawSmells");
  if (journey.isRoaming && !journey.activity) drawTreasureSmells();
}

// The nose finds tennis balls and good places to sleep.
function drawTreasureSmells() {
  const strength = scentStrength() * game.calm, { balls, nap } = scenery(), { floor } = place.room;
  if (strength < 0.03) return;
  const spots = balls.filter((_, index) => !game.save.balls.includes(`${journey.placeName}-${index}`)).map(({ x, y }) => [x, y - 4, "195, 230, 70", "BALL"]);
  if (!game.save.naps.includes(journey.placeName)) spots.push([nap.x, floor - 14, "130, 190, 255", "NAP"]);
  for (const { name, item } of CASES) {
    if (game.save.cases[name] === "asked" && item.place === journey.placeName) spots.push([item.x, item.y ?? floor - 14, "255, 140, 80", "CLUE"]);
  }
  spots.forEach(([x, y, colour, label], index) => {
    if (Math.abs(x - game.scent.x) > game.scent.time * SNIFF_REACH / 1.1) return;
    drawGlow(x, y, 40, colour, 0.35 * strength);
    drawScentCurl(x, y - 8, colour, strength, index * 3);
    // words and their shadows fade together; below the things that are high up
    screen.globalAlpha = Math.min(1, strength);
    drawText(label, x, y - 58 < game.camera.y + 62 ? y + 18 : y - 58, `rgb(${colour})`, { align: "center", shadow: INK });
    const { camera } = game, edge = x < camera.x ? camera.x + 12 : x > camera.x + view.width ? camera.x + view.width - 12 : null;
    if (edge !== null) drawText(x < camera.x ? "←" : "→", edge - 4, Math.min(y, floor - 30) - index * 12, `rgb(${colour})`, { shadow: INK });
    screen.globalAlpha = 1;
  });
}

// How strong the last sniff still is, from 1 to 0.
function scentStrength() {
  return Math.max(0, Math.min(1, (SCENT_SECONDS - game.scent.time) / 2));
}

// ---------- the dark ----------

const darkness = document.createElement("canvas").getContext("2d");

// Covers the screen except around lights: { x, y, radius, strength } in the room.
function drawDarkness(camera, colour, strength, lights) {
  const width = Math.ceil(view.width), height = Math.ceil(view.height);
  if (darkness.canvas.width !== width || darkness.canvas.height !== height) Object.assign(darkness.canvas, { width, height });
  darkness.globalCompositeOperation = "copy";
  darkness.fillStyle = `rgba(${colour}, ${strength})`;
  darkness.fillRect(0, 0, width, height);
  darkness.globalCompositeOperation = "destination-out";
  for (const { x, y, radius, strength: power = 1 } of lights) {
    if (radius < 2 || power <= 0) continue;
    const across = x - camera.x, down = y - camera.y;
    const light = darkness.createRadialGradient(across, down, 0, across, down, radius);
    light.addColorStop(0, `rgba(0, 0, 0, ${power})`);
    light.addColorStop(0.55, `rgba(0, 0, 0, ${power * 0.72})`);
    light.addColorStop(1, "rgba(0, 0, 0, 0)");
    darkness.fillStyle = light;
    darkness.fillRect(across - radius, down - radius, radius * 2, radius * 2);
  }
  screen.drawImage(darkness.canvas, 0, 0);
}

// ---------- panels ----------

function drawJourneyPanels(camera) {
  drawFloatingWords(camera);
  if (journey.titleTime > 0) {
    drawTitleBand(`CHAPTER ${journey.number}`, CHAPTER_TITLES[journey.number - 1]);
  } else {
    if (journey.isRoaming) drawCaseSigns(camera);
    drawJourneyLickHint(camera);
    if (game.speech) drawSpeech(game.speech, camera);
    // nothing covers a face that talks
    const isFaceShown = isTalking() || Boolean(tallSpeaker());
    if (!journey.isLocked && !isFaceShown && !callRule("hidesPanels")) {
      drawDogPanel(game.dogs.laku, 8, game.leader === game.dogs.laku);
      drawDogPanel(game.dogs.navi, 140, game.leader === game.dogs.navi);
    }
    callRule("drawPanel", Math.floor(view.width) - 8, camera);
    drawNotice();
    if (game.mode !== "paused") drawGoal(camera);
  }
  if (journey.fade > 0) {
    screen.fillStyle = `rgba(12, 8, 18, ${journey.fade})`;
    screen.fillRect(0, 0, view.width, view.height);
  }
  if (game.mode === "list") return drawActivityList();
  if (game.mode === "map") return drawMap();
  if (game.mode === "paused") drawPause();
}

function drawJourneyLickHint(camera) {
  const { leader } = game, friend = friendToLick(leader);
  const isWaiting = Math.abs(leader.speed) < 5 && (!leader.action || leader.action === "sit");
  if (!isWaiting || isTalking() || journey.isLocked || !friend || friend.name === "laku" && friend.action !== "sleep") return;
  drawKeyHint("R", "lick", leader.x - camera.x - Math.sign(friend.x - leader.x || 1) * 46, leader.y - camera.y - 86);
}

function drawTitleBand(small, large) {
  const top = Math.round(view.height * 0.4);
  screen.fillStyle = "rgba(24, 14, 24, 0.78)";
  screen.fillRect(0, top, view.width, 72);
  drawText(small, view.width / 2, top + 12, PAPER, { size: 2, align: "center", shadow: INK });
  drawText(large, view.width / 2, top + 36, GOLD, { size: 3, align: "center", shadow: INK });
}

// ---------- the map ----------

function mapPosition(dog) {
  const { y, path } = MAP[journey.placeName], [first, last] = ROOMS[journey.room]?.inside ?? [-Infinity, Infinity], x = Math.max(first, Math.min(last, dog.x));
  const next = Math.max(1, path.findIndex(([point]) => point >= x)), [[from, mapFrom], [to, mapTo]] = [path[next - 1], path[next]];
  const part = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return { x: mapFrom + (mapTo - mapFrom) * part, y };
}

function drawDogsOnMap(left, top) {
  for (const dog of [game.follower, game.leader]) {
    const { x, y } = mapPosition(dog), column = Math.round(left + x) - 3, row = Math.round(top + y) - 3;
    screen.fillStyle = dog === game.leader ? GOLD : PAPER;
    screen.fillRect(column - 1, row - 1, 7, 7);
    screen.fillStyle = dog.name === "laku" ? "#c9985c" : "#17131a";
    screen.fillRect(column, row, 5, 5);
  }
}

// A piece of the map around the dog you play.
function drawMap() {
  const { width, height } = pictures.map, left = Math.round((view.width - width) / 2), top = Math.round((view.height - height) / 2) + 9;
  screen.fillStyle = "rgba(24, 14, 24, 0.7)";
  screen.fillRect(0, 0, view.width, view.height);
  drawPanel(left - 3, top - 23, width + 6, height + 26, GOLD);
  drawText("MAP", left + 6, top - 14, GOLD);
  drawText("M back", left + width - 6, top - 14, DIM, { align: "right" });
  drawText(PLACES[journey.placeName].title, view.width / 2, top - 14, PAPER, { align: "center" });
  screen.drawImage(pictures.map, left, top);
  drawDogsOnMap(left, top);
  // a hopping arrow over the dog who leads
  const { x, y } = mapPosition(game.leader), row = Math.round(top + y - 15 - Math.abs(Math.sin(game.time * 4)) * 5);
  for (const [colour, grow] of [["#17131a", 1], [GOLD, 0]]) for (let step = 0; step < 6; step++) {
    screen.fillStyle = colour;
    screen.fillRect(Math.round(left + x) - 5 + step - grow, row + step - grow, 11 - step * 2 + grow * 2, 1 + grow * 2);
  }
}

function drawNotice() {
  const { notice } = journey;
  if (!notice || isTalking() || game.mode === "paused") return;
  const shown = Math.min(1, notice.time * 5, (notice.life - notice.time) * 4), width = Math.max(notice.text.length * 16, notice.detail.length * 8) + 28;
  screen.globalAlpha = Math.max(0, shown);
  const top = notice.isLow ? Math.round(view.height) - 86 : 66, left = Math.round((view.width - width) / 2);
  drawPanel(left, top, width, notice.detail ? 42 : 28, GOLD);
  drawText(notice.text, view.width / 2, top + 7, GOLD, { size: 2, align: "center" });
  if (notice.detail) drawText(notice.detail, view.width / 2, top + 28, PAPER, { align: "center" });
  screen.globalAlpha = 1;
}

// A bar in the top right corner with a name.
function drawMeter(right, title, part, colour) {
  drawPanel(right - 126, 8, 126, 30);
  drawText(title, right - 119, 13);
  screen.fillStyle = "#4a3a4e";
  screen.fillRect(right - 119, 26, 112, 6);
  screen.fillStyle = colour;
  screen.fillRect(right - 119, 26, Math.round(112 * Math.max(0, Math.min(1, part))), 6);
}

function drawCounter(right, text) {
  const width = text.length * 8 + 15;
  drawPanel(right - width, 8, width, 22);
  drawText(text, right - width + 8, 15, GOLD);
}

// ---------- pages ----------

function chaptersTop() {
  return Math.round(view.height / 2) - (chapterItems().length > 10 ? 86 : 72);
}

function drawChapters() {
  const middle = view.width / 2, top = chaptersTop(), { finished = [] } = readSave() ?? {};
  screen.fillStyle = "rgba(24, 14, 24, 0.6)";
  screen.fillRect(0, 0, view.width, view.height);
  drawText("CHAPTERS", middle, top - 32, GOLD, { size: 2, align: "center", shadow: INK });
  chapterItems().forEach((item, index) => {
    const isChosen = index === game.menuIndex, y = top + index * 19;
    drawPanel(Math.round(middle) - 130, y, 260, 17, isChosen ? GOLD : "#6d5a6e");
    drawText(item.label, middle - 120, y + 5, isChosen ? GOLD : PAPER);
    if (finished.includes(item.number)) drawText("♥", middle + 112, y + 5, "#f08a92");
  });
}

function drawPaw(brush, x, y, colour) {
  drawBlocks(brush, x, y, [[colour, -3, 0, 6, 4], [colour, -5, -3, 2, 3], [colour, -2, -5, 2, 3], [colour, 1, -5, 2, 3], [colour, 4, -3, 2, 3]]);
}

function drawActivityList() {
  const { left, top } = drawCard(420, 236, "THINGS TO DO"), { balls = [], naps = [] } = game.save;
  ACTIVITIES.forEach((activity, index) => {
    const y = top + 44 + index * 15;
    drawText(activity.place, left + 16, y, FRAME);
    drawText(activity.title, left + 110, y);
    const medals = medalCount(activity);
    for (let medal = 0; medal < 3; medal++) drawPaw(screen, left + 262 + medal * 15, y + 4, medal < medals ? GOLD : "#4a3a4e");
    drawText(recordText(activity), left + 404, y, GOLD, { align: "right" });
  });
  const napCount = Object.values(PLACES).filter((parts) => parts.nap).length;
  drawText("Detective cases (? above a head)", left + 16, top + 202);
  drawText(`${solvedCount()}/${CASES.length}`, left + 404, top + 202, GOLD, { align: "right" });
  drawText("Tennis balls", left + 16, top + 172);
  drawText(`${balls.length}/${ballCount()}`, left + 404, top + 172, GOLD, { align: "right" });
  drawText("Naps in special places (Laku)", left + 16, top + 187);
  drawText(`${naps.length}/${napCount}`, left + 404, top + 187, GOLD, { align: "right" });
  drawText("Groomer and forest: bus on the street", left + 16, top + 220, DIM);
  drawText("ENTER back", left + 404, top + 220, DIM, { align: "right" });
}

function drawPlacePhoto(left, top, width, height) {
  screen.translate(left, top);
  CHAPTERS[game.photo].drawPhoto(width, height);
}
