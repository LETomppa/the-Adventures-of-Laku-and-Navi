// The end: everybody walks home, and one last secret.
const CREDITS = [
  ["THE NOSE", "LAKU"], ["SECURITY", "NAVI"], ["THE LABRADOR", "LOGAN"], ["PILE OF TOWELS", "TOMI"], ["THE HEDGEHOG", "ITSELF"], ["WHO?", "THE OWL"],
  ["NOT GUILTY", "THE PIGEON"], ["VERY TIRED", "THE POSTMAN"], ["BIG SOFT BED", "YELLOW PEDAL"], ["BASED ON", "THREE REAL DOGS"],
];
const CREDIT_SECONDS = 2.4;
const SECRET = { start: CREDITS.length * CREDIT_SECONDS + 1, dig: 2.2, find: 3.6, end: 9 };

const credits = { time: 0, walked: 0, hasFound: false };

function startCredits() {
  Object.assign(credits, { time: 0, walked: 0, hasFound: false });
  Object.assign(game, { mode: "credits", playMode: "journey", bits: [], finds: [], words: [] });
  setSong("night");
  setHearing(false);
}

function updateCredits(seconds) {
  const before = credits.time;
  credits.time += seconds;
  credits.walked += seconds * 62;
  const secret = credits.time - SECRET.start;
  if (secret > SECRET.dig && secret < SECRET.find && Math.floor(credits.time * 9) !== Math.floor(before * 9)) playEffect("dig");
  if (secret > SECRET.find && !credits.hasFound) {
    credits.hasFound = true;
    playEffect("finish");
  }
  if (credits.time < 0.5 || !["confirm", "space", "pause"].some((button) => pressed.has(button))) return;
  if (secret > SECRET.find) {
    if (secret > SECRET.find + 1) quitToTitle();
  } else if (secret > 0) credits.time = SECRET.start + SECRET.find;
  else credits.time = pressed.has("pause") ? SECRET.start : Math.min(SECRET.start, (Math.floor(credits.time / CREDIT_SECONDS) + 1) * CREDIT_SECONDS);
}

// Three dogs in the evening light, always walking.
function drawCredits() {
  const secret = credits.time - SECRET.start;
  if (secret > 0) return drawSecret(secret);
  const width = view.width, middle = Math.round(width / 2), ground = Math.round(view.height) - 48, top = ground - 352;
  const far = pictures["places/street-far"], near = pictures["places/yard"];
  const farLeft = credits.walked * 0.3 % far.width;
  for (const left of [0, far.width]) screen.drawImage(far, snap(left - farLeft), top);
  // the fence and the lawn repeat
  const start = 1996 - 475, length = 475, nearLeft = credits.walked % length;
  for (let left = -nearLeft; left < width; left += length) screen.drawImage(near, start, 200, length, 200, snap(left), top + 200, length, 200);
  screen.fillStyle = "rgba(196, 92, 60, 0.28)";
  screen.fillRect(0, 0, width, view.height);
  for (const [name, animation, x, pace] of [["logan", "walk", middle - 130, 9], ["laku", "trot", middle + 10, 4], ["navi", "trot", middle + 116, 4.5]]) {
    const strip = ANIMATIONS[name][animation], frames = pictures[`${name}/${animation}`].width / strip.width, frame = Math.floor(credits.walked / pace) % frames;
    drawSprite(screen, name, animation, frame, x, ground, 1, "/shadow");
    drawSprite(screen, name, animation, frame, x, ground);
  }
  const index = Math.min(CREDITS.length - 1, Math.floor(credits.time / CREDIT_SECONDS)), age = credits.time % CREDIT_SECONDS, [role, name] = CREDITS[index];
  screen.globalAlpha = Math.max(0, Math.min(1, age * 4, (CREDIT_SECONDS - age) * 4));
  drawPanel(middle - 180, 42, 360, 62);
  drawText(role, middle, 54, PAPER, { align: "center" });
  drawText(name, middle, 72, GOLD, { size: 2, align: "center" });
  screen.globalAlpha = 1;
  drawText("ENTER next   ESC skip", width - 8, view.height - 14, PAPER, { align: "right", shadow: INK });
}

function drawSecret(time) {
  const middle = Math.round(view.width / 2), ground = Math.round(view.height) - 56, room = { x: 1000 - middle, y: 352 - ground };
  screen.save();
  screen.translate(-room.x, -room.y);
  screen.drawImage(pictures.kitchen, 0, 0);
  const isDigging = time > SECRET.dig && time < SECRET.find, x = Math.min(980, 700 + time * 130);
  const animation = time < SECRET.dig ? "trot" : isDigging ? "sniff" : "sit-looking-at-you", strip = ANIMATIONS.laku[animation];
  const frames = pictures[`laku/${animation}`].width / strip.width, frame = Math.floor(strip.stride ? time * 130 / strip.stride : time / strip.seconds) % frames;
  for (const layer of ["/shadow", ""]) drawSprite(screen, "laku", animation, frame, x, 352, 1, layer);
  screen.restore();
  drawDarkness({ x: 0, y: 0 }, "10, 12, 38", 0.78, [{ x: x - room.x, y: ground - 30, radius: 150 }]);
  if (time > SECRET.find) {
    const lift = Math.min(1, (time - SECRET.find) * 3);
    drawGlow(middle + 46, ground - 10 * lift, 70, "255, 214, 120", 0.5);
    screen.save();
    screen.translate(middle + 46, ground - 8 * lift);
    screen.scale(2, 2);
    drawSausage(screen, 0, 0);
    screen.restore();
    drawSpeechBubble("laku", "Nobody asked how MANY sausages.", x, 352 - 72, room, 40);
  }
  if (time > SECRET.find + 1.4) {
    drawPanel(middle - 176, 14, 352, 20, GOLD);
    drawText("The end? FREE ROAM waits in the menu.", middle, 20, GOLD, { align: "center" });
    drawKeyHint("ENTER", "the end", middle, view.height - 32);
  }
  if (time < 0.6) {
    screen.fillStyle = `rgba(12, 8, 18, ${1 - time / 0.6})`;
    screen.fillRect(0, 0, view.width, view.height);
  }
}
