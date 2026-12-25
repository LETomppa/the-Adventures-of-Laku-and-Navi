// Keyboard, mouse and gamepad.
const held = { left: false, right: false, jump: false, down: false };
const keysDown = new Set();
const pressed = new Set();

function pressKey(code) {
  const button = KEYS[code];
  pressed.add(button);
  if (code === "Space" || code === "PadA") pressed.add("space");
  if (code === "PadA" && isTalking()) pressed.add("confirm");
  keysDown.add(code);
  if (button in held) held[button] = true;
}

function releaseKey(code) {
  const button = KEYS[code];
  keysDown.delete(code);
  // two keys can share a button
  if (button in held) held[button] = [...keysDown].some((other) => KEYS[other] === button);
}

// The first gamepad works like a second keyboard.
function readGamepad() {
  const pad = navigator.getGamepads?.().find(Boolean);
  if (!pad) {
    const padKeys = [...keysDown].filter((code) => /^(Pad|Stick)/.test(code));
    padKeys.forEach(releaseKey);
    if (padKeys.length) pauseGame();
    return;
  }
  const across = pad.axes[0] ?? 0, down = pad.axes[1] ?? 0;
  const states = PAD_BUTTONS.map((code, index) => [code, Boolean(pad.buttons[index]?.pressed)]);
  states.push(["StickLeft", across < -0.4], ["StickRight", across > 0.4], ["StickDown", down > 0.6], ["StickUp", down < -0.6 && !isWalking()]);
  for (const [code, isDown] of states) {
    if (!code || isDown === keysDown.has(code)) continue;
    if (isDown) startSound();
    (isDown ? pressKey : releaseKey)(code);
  }
}

// The stick moves through menus, but never jumps.
function isWalking() {
  return game.mode === game.playMode && !isQuestionOpen();
}

addEventListener("keydown", (event) => {
  if (!KEYS[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  startSound();
  if (!event.repeat) pressKey(event.code);
});
addEventListener("keyup", (event) => releaseKey(event.code));
addEventListener("blur", () => {
  // the gamepad reports its own buttons
  for (const code of keysDown) if (!/^(Pad|Stick)/.test(code)) keysDown.delete(code);
  for (const button of Object.keys(held)) held[button] = false;
  pauseGame();
});

function pauseGame() {
  if (game.mode === game.playMode) Object.assign(game, { mode: "paused", menuIndex: 0 });
}

function pointerPosition(event) {
  return [event.clientX * devicePixelRatio / view.pixel, event.clientY * devicePixelRatio / view.pixel];
}
addEventListener("pointermove", (event) => {
  if (isQuestionOpen()) {
    const answer = answerAt(...pointerPosition(event));
    if (answer >= 0) kitchen.answer = answer;
    canvas.style.cursor = answer >= 0 ? "pointer" : "default";
  }
  if (!["title", "paused", "chapters"].includes(game.mode)) return;
  const index = menuItemAt(...pointerPosition(event), currentItems());
  if (index >= 0) game.menuIndex = index;
  canvas.style.cursor = index >= 0 ? "pointer" : "default";
});
addEventListener("pointerdown", (event) => {
  startSound();
  if (isQuestionOpen()) {
    const answer = answerAt(...pointerPosition(event));
    if (answer >= 0) giveAnswer(answer);
    return;
  }
  if (["controls", "photo", "opening", "list", "map", "credits", "album"].includes(game.mode)) pressed.add("confirm");
  if (!["title", "paused", "chapters"].includes(game.mode)) return;
  const index = menuItemAt(...pointerPosition(event), currentItems());
  if (index >= 0) chooseMenuItem(index);
});
