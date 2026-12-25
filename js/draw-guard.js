// Everything visible in chapter 2.
function drawVisitor(brush, visitor) {
  const { kind, x, y, direction, state } = visitor;
  if (kind === "pigeon") {
    brush.save();
    brush.translate(snap(x), snap(y - visitor.lift));
    brush.scale(direction, 1);
    drawPigeon(brush, { x: 0, y: visitor.isPecking && state === "walking" ? 1 : 0, isAway: visitor.lift > 0, time: visitor.time });
    brush.restore();
    return;
  }
  const picture = pictures[`street/${kind}`], { width, ground, stride } = visitor;
  const isPerson = width === 72;
  const frame = isPerson && (state === "shocked" || state === "fleeing" && visitor.time < 0.28) ? 8
    : isPerson && state === "greeted" ? 9 : Math.floor(visitor.distance / stride) % 8;
  const rise = visitor.spot ? (visitor.box[1] + 8) - visitor.rise * 40 : 0;
  brush.save();
  if (visitor.spot) {
    brush.beginPath();
    brush.rect(visitor.spot.x - 36, 100, 72, visitor.spot.top + 4 - 100);
    brush.clip();
  } else {
    brush.fillStyle = "rgba(40, 30, 40, 0.25)";
    brush.fillRect(snap(x) - width * 0.25, Math.round(y) - 1, width * 0.5, 3);
  }
  const base = visitor.spot ? visitor.spot.top + rise : y;
  brush.translate(snap(x), snap(base) - ground);
  brush.scale(direction, 1);
  const pose = visitor.spot ? (visitor.isHandled ? 8 : 4) : frame;
  brush.drawImage(picture, pose * width, 0, width, picture.height, -width / 2, 0, width, picture.height);
  brush.restore();
}

function drawFallingLeaves(brush) {
  for (let leaf = 0; leaf < 14; leaf++) {
    const fall = (leaf * 53 + game.time * (14 + leaf % 4 * 5)) % 150;
    const x = STREET.left + 20 + (leaf * 137 + game.time * 9) % 460 + Math.sin(game.time * 1.6 + leaf) * 9;
    brush.fillStyle = ["#f0c93f", "#d9a520", "#c77a24"][leaf % 3];
    brush.fillRect(snap(x), snap(134 + fall), leaf % 2 + 2, 2);
  }
}

function drawEveningLight(brush, colour) {
  brush.globalCompositeOperation = "multiply";
  brush.fillStyle = colour;
  brush.fillRect(STREET.left, 96, STREET.right - STREET.left, 244);
  brush.globalCompositeOperation = "source-over";
  const { x, y } = STREET.lamp;
  for (const [middle, height, reach, strength] of [[x, y, 60, 0.75], [x, STREET.path - 20, 90, 0.3]]) {
    const glow = brush.createRadialGradient(middle, height, 0, middle, height, reach);
    glow.addColorStop(0, `rgba(255, 224, 150, ${strength})`);
    glow.addColorStop(1, "rgba(255, 224, 150, 0)");
    brush.fillStyle = glow;
    brush.fillRect(middle - reach, height - reach, reach * 2, reach * 2);
  }
  brush.fillStyle = "#fff0b8";
  brush.fillRect(x - 9, y - 6, 18, 6);
  // somebody is home across the street
  brush.fillStyle = "rgba(255, 210, 110, 0.7)";
  for (const left of [453, 489]) brush.fillRect(left, 167, 14, 16);
}

function currentLight() {
  if (game.photo === 2 && game.mode === "photo" || !guard.shift) return FINALE.light;
  if (!guard.isEndless) return guard.shift.light;
  // in the endless game the evening comes after a while
  return guard.time > 45 && guard.phase === "shift" ? SHIFTS[2].light : null;
}

function drawSeatShadow(brush, x, y, reach) {
  brush.fillStyle = "rgba(10, 30, 40, 0.35)";
  for (const [half, row] of [[reach - 5, -3], [reach, -2], [reach + 1, -1], [reach, 0], [reach - 6, 1]]) brush.fillRect(x - half, y + row, half * 2, 1);
}

function drawStreet(brush, visitors) {
  brush.drawImage(pictures["street/street"], 0, 0);
  for (const visitor of visitors) if (visitor.spot) drawVisitor(brush, visitor);
  brush.drawImage(pictures["street/things"], 0, 0);
  for (const visitor of visitors) if (!visitor.spot) drawVisitor(brush, visitor);
  if (guard.bus) brush.drawImage(pictures["street/bus"], snap(guard.bus.x), 174);
  drawFallingLeaves(brush);
  if (currentLight()) drawEveningLight(brush, currentLight());
  brush.drawImage(pictures["street/living-room"], 0, 0);
}

function drawGuards(brush, { isLakuAwake, navi }) {
  const frameAt = (seconds, frames = 8) => Math.floor(game.time / seconds) % frames;
  const { laku, logan } = SEATS, lakuStrip = isLakuAwake ? "sit" : "sleep";
  drawSeatShadow(brush, logan.x - 2, logan.y, 46);
  drawSprite(brush, "logan", "guard-from-behind", frameAt(0.3), logan.x, logan.y);
  const drawLaku = () => {
    for (const layer of ["/shadow", ""]) drawSprite(brush, "laku", lakuStrip, frameAt(0.42, framesOf("laku", lakuStrip)), laku.x, laku.y, 1, layer);
  };
  if (navi?.animation !== "lick") drawLaku();
  if (navi) {
    drawNaviOnFloor(brush, navi);
  } else {
    // both barks lift him a little
    const hop = guard.barkTime < 0.44 ? Math.round(3 * Math.abs(Math.sin(guard.barkTime / 0.22 * Math.PI))) : 0;
    drawSeatShadow(brush, SEATS.navi.x - 9, SEATS.navi.y, 19);
    drawSprite(brush, "navi", "guard-from-behind", frameAt(0.22), SEATS.navi.x, SEATS.navi.y - hop);
  }
  // he leans over his friend from behind
  if (navi?.animation === "lick") drawLaku();
}

function drawNaviOnFloor(brush, navi) {
  const isBarking = navi.animation === "sit" && guard.barkTime < 0.44, name = isBarking ? "bark" : navi.animation;
  const strip = ANIMATIONS.navi[name];
  const progress = strip.stride ? navi.distance / strip.stride : (isBarking ? guard.barkTime : game.time) / strip.seconds;
  const frame = name === "jump" ? (navi.fall < -120 ? 0 : navi.fall < 150 ? 1 : 2) : Math.floor(progress) % framesOf("navi", name);
  if (navi.y < STREET.floor) drawSeatShadow(brush, Math.round(navi.x), STREET.floor, 18);
  else drawSprite(brush, "navi", name, frame, navi.x, navi.y, navi.facing, "/shadow");
  drawSprite(brush, "navi", name, frame, navi.x, navi.y, navi.facing);
}

function framesOf(name, strip) {
  return pictures[`${name}/${strip}`].width / ANIMATIONS[name][strip].width;
}

function drawParcel(brush) {
  if (guard.parcelTime === null) return;
  const picture = pictures["street/parcel"], bounce = Math.abs(Math.cos(guard.parcelTime * 9)) * 16 * Math.max(0, 1 - guard.parcelTime * 2.2);
  drawSeatShadow(brush, PARCEL.x, PARCEL.y, 21);
  brush.drawImage(picture, PARCEL.x - 22, snap(PARCEL.y - bounce) - picture.height);
}

function drawBarkWaves(brush) {
  if (guard.barkTime > 0.36 || !guard.barkAt) return;
  const from = { x: SEATS.navi.x + 6, y: SEATS.navi.y - 92 }, angle = Math.atan2(guard.barkAt.y - from.y, guard.barkAt.x - from.x);
  brush.lineWidth = 3;
  for (let wave = 0; wave < 3; wave++) {
    const reach = 26 + wave * 13 + guard.barkTime * 160;
    brush.strokeStyle = `rgba(255, 243, 208, ${0.9 - guard.barkTime * 2.4})`;
    brush.beginPath();
    brush.arc(from.x, from.y, reach, angle - 0.35, angle + 0.35);
    brush.stroke();
  }
}

// Four corners around the one Navi looks at.
function drawFocus() {
  const { focus } = guard;
  if (!focus) return;
  const breath = Math.round(Math.sin(game.time * 7) + 1);
  const [width, height] = focus.box, bottom = focus.spot ? focus.spot.top + 2 : focus.y + 3;
  const half = width / 2 + breath, top = bottom - (focus.spot ? 36 : height) - breath, low = bottom + breath;
  for (const [grow, colour] of [[1, INK], [0, GOLD]]) {
    screen.fillStyle = colour;
    for (const side of [-1, 1]) for (const [row, inward] of [[top, 1], [low, -1]]) {
      const x = snap(focus.x) + side * half;
      screen.fillRect(Math.min(x, x - side * 9) - grow, row - 1 - grow, 9 + grow * 2, 2 + grow * 2);
      screen.fillRect(x - 1 - grow, Math.min(row, row + inward * 9) - grow, 2 + grow * 2, 9 + grow * 2);
    }
  }
}

function drawGuardPhoto(left, top) {
  screen.translate(left, top);
  screen.scale(0.5, 0.5);
  screen.translate(-378, -217);
  drawStreet(screen, []);
  drawGuards(screen, { isLakuAwake: false, navi: null });
}

// ---------- panels ----------

function drawGuardStatus() {
  const right = Math.floor(view.width) - 8, { shift, rating, points, streak } = guard;
  drawPanel(8, 8, 184, 47, GOLD);
  screen.fillStyle = "#7fb0a4";
  screen.fillRect(9, 9, 46, 45);
  screen.drawImage(pictures["navi/portrait"], 9, 20, 46, 45, 9, 9, 46, 45);
  drawText("NAVI", 61, 12, GOLD);
  drawText("F BARK", 61, 23);
  drawText("←→ LOOK", 61, 33);
  drawText("1 PAW", 127, 23);
  drawText("2 SPEAK", 127, 33);

  drawPanel(right - 150, 8, 150, 47);
  if (guard.phase === "finale") {
    drawText("HIS COURAGE", right - 142, 14);
    for (let part = 0; part < FINALE.courage; part++) {
      screen.fillStyle = part < guard.courage ? "#5d92d6" : "#4a3a4e";
      screen.fillRect(right - 142 + part * 23, 28, 20, 8);
    }
  } else {
    drawText("SECURITY", right - 142, 14);
    drawText(`${Math.round(rating)}%`, right - 8, 14, PAPER, { align: "right" });
    const isEnough = guard.isEndless ? rating > 25 : rating >= requiredRating();
    screen.fillStyle = "#4a3a4e";
    screen.fillRect(right - 142, 27, 134, 8);
    screen.fillStyle = isEnough ? "#6fbf6a" : "#e2793a";
    screen.fillRect(right - 142, 27, Math.round(134 * rating / 100), 8);
    // the line to reach
    screen.fillStyle = PAPER;
    if (!guard.isEndless) screen.fillRect(right - 142 + Math.round(134 * requiredRating() / 100), 25, 2, 12);
  }
  drawText(String(points), right - 142, 42, PAPER);
  if (streak > 1) drawText(`x${Math.min(5, streak)}`, right - 8, 42, PAPER, { align: "right" });

  if (guard.phase !== "shift" || guard.isEndless) return;
  const middle = Math.round((200 + right - 158) / 2), width = 106;
  drawPanel(middle - width / 2, 8, width, 24);
  drawText(shift.title.split(" ")[0], middle, 13, PAPER, { align: "center" });
  screen.fillStyle = "#4a3a4e";
  screen.fillRect(middle - 45, 24, 90, 4);
  screen.fillStyle = FRAME;
  screen.fillRect(middle - 45, 24, Math.round(90 * shiftProgress()), 4);
}

function drawCard(width, height, title) {
  const left = Math.round((view.width - width) / 2), top = Math.round((view.height - height) / 2);
  screen.fillStyle = "rgba(24, 14, 24, 0.45)";
  screen.fillRect(0, 0, view.width, view.height);
  drawPanel(left, top, width, height, GOLD);
  drawText(title, view.width / 2, top + 14, GOLD, { size: 2, align: "center" });
  return { left, top };
}

function drawOrders() {
  const { shift } = guard, { left, top } = drawCard(452, 210, shift.title);
  const cast = [...new Set(shift.cast)].filter((kind) => kind !== "sneaky-postman");
  const sides = [["F", "bark at suspects", cast.filter((kind) => VISITORS[kind].isSuspicious), "#c98a78"],
    ["1", "say hello to friends", cast.filter((kind) => !VISITORS[kind].isSuspicious), "#8fb58a"]];
  sides.forEach(([key, text, kinds, colour], side) => {
    const start = left + 12 + side * 218;
    screen.fillStyle = PAPER;
    screen.fillRect(start, top + 42, 18, 16);
    drawText(key, start + 5, top + 46, INK);
    drawText(text, start + 25, top + 46);
    screen.fillStyle = colour;
    screen.fillRect(start, top + 62, 210, 98);
    const space = 210 / kinds.length;
    kinds.forEach((kind, index) => {
      const middle = start + space * (index + 0.5);
      const visitor = { ...VISITORS[kind], kind, x: middle, y: top + 154, direction: 1, state: "walking", time: game.time, distance: game.time * 24, lift: 0, isPecking: game.time % 1.6 > 1 };
      drawVisitor(screen, visitor);
    });
  });
  drawText(shift.tip, view.width / 2, top + 168, PAPER, { align: "center" });
  drawKeyHint("ENTER", "start", view.width / 2, top + 182);
}

function drawResult() {
  const { rating, points, isEndless, isPassed } = guard;
  const { top } = drawCard(320, 150, isEndless ? "GOOD NIGHT" : isPassed ? "SHIFT OVER" : "ONCE MORE?");
  const middle = view.width / 2;
  if (isEndless) {
    drawText(`${points} points`, middle, top + 50, PAPER, { align: "center" });
    drawText(guard.isRecord ? "A new record!" : `Your best: ${game.save.best}`, middle, top + 68, FRAME, { align: "center" });
    drawText("ESC for the menu", middle, top + 92, DIM, { align: "center" });
  } else {
    drawText(`Security ${Math.round(rating)}%`, middle, top + 48, PAPER, { align: "center" });
    drawText(isPassed ? `Rank: ${RANKS.find(([needed]) => rating >= needed)[1]}` : `Needed: ${requiredRating()}%`, middle, top + 66, PAPER, { align: "center" });
    drawText(isPassed ? `${points} points` : "Logan has time. And no plans.", middle, top + 84, FRAME, { align: "center" });
  }
  drawKeyHint("ENTER", isEndless && game.returnToRoaming ? "back" : isPassed && !isEndless ? "next" : "again", middle, top + 114);
}

function guardHint() {
  if (guard.phase === "title") return null;
  if (isTalking()) return { key: "ENTER", text: "next" };
  if (guard.phase === "parcel") return { key: "R", text: "lick Laku's ear" };
  if (guard.phase === "finale" && guard.courage === FINALE.courage) return { key: "F", text: "bark when he looks out" };
  // help with the first visitors only
  if (guard.phase !== "shift" || guard.shiftIndex > 0 || guard.isEndless || guard.calls > 4 || !guard.focus) return null;
  return guard.focus.isSuspicious ? { key: "F", text: "bark" } : { key: "1", text: "say hello" };
}

function drawGuardFrame(camera) {
  screen.translate(-camera.x, -camera.y);
  drawStreet(screen, guard.visitors);
  drawGuards(screen, guard);
  drawParcel(screen);
  drawBarkWaves(screen);
  if (game.mode === "guard" && ["shift", "finale"].includes(guard.phase)) drawFocus();
  for (const bit of game.bits) {
    screen.fillStyle = bit.colour;
    screen.fillRect(snap(bit.x), snap(bit.y), bit.size, bit.size);
  }
  screen.setTransform(view.pixel, 0, 0, view.pixel, 0, 0);
  if (game.mode === "controls") return drawControls();
  if (game.mode === "photo") return drawPhoto();
  drawFloatingWords(camera);
  if (game.speech) drawSpeech(game.speech, camera);
  if (guard.phase === "title") {
    const top = Math.round(view.height * 0.4);
    screen.fillStyle = "rgba(24, 14, 24, 0.78)";
    screen.fillRect(0, top, view.width, 72);
    drawText("CHAPTER 2", view.width / 2, top + 12, PAPER, { size: 2, align: "center", shadow: INK });
    drawText("GUARD DUTY", view.width / 2, top + 36, GOLD, { size: 3, align: "center", shadow: INK });
  }
  if (["shift", "finale"].includes(guard.phase)) drawGuardStatus();
  if (game.mode === "paused") return drawPause();
  if (guard.phase === "orders") drawOrders();
  if (guard.phase === "result") drawResult();
  const hint = guardHint();
  if (!hint) return;
  // in the corner, so nothing on the floor is covered
  const width = (hint.key.length + hint.text.length) * 8 + 26;
  drawKeyHint(hint.key, hint.text, 8 + width / 2, Math.round(view.height) - 30);
}
