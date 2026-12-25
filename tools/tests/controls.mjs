// Buttons, jumps, response times, menus and tricks.
import { openGame } from "./browser.mjs";

const game = await openGame({ save: { step: "window", isCupboardOpen: true } });
// nothing left to do in the kitchen, so every button is free
await game.read("Object.assign(game.save, { step: 'done', isFinished: true }), 0");
const put = (name, place, height = 352) => game.read(`Object.assign(game.dogs.${name}, { x: ${place}, y: ${height}, speed: 0, fall: 0, onGround: true,
  platform: PLATFORMS.find(({ left, right, top }) => top === ${height} && left < ${place} && right > ${place}) ?? null, action: null }) && 0`);
const follow = (name, milliseconds) => game.read(`new Promise((resolve) => {
  const seen = [], start = performance.now();
  const look = () => {
    const dog = game.dogs.${name}, time = performance.now() - start;
    seen.push({ time, x: dog.x, y: dog.y, speed: dog.speed });
    time < ${milliseconds} ? requestAnimationFrame(look) : resolve(seen);
  };
  look();
})`);
const highest = (seen) => 352 - Math.min(...seen.map(({ y }) => y));

for (const [name, wantedHeight] of [["laku", 48], ["navi", 88]]) {
  await game.playAs(name);
  await put(name, 680);
  await game.press("Space");
  const full = highest(await follow(name, 900));
  await game.release("Space");
  await game.pause(200);
  await game.press("Space");
  setTimeout(() => game.release("Space"), 50);
  const small = highest(await follow(name, 900));
  game.expect(`${name}: a tap jumps lower than a long press`, full > wantedHeight && small < full * 0.75, `${full.toFixed()} and ${small.toFixed()} px`);
  await put(name, 430);
  await game.press("ArrowRight");
  const start = (await follow(name, 700)).find(({ x }) => x > 430.5)?.time;
  await game.release("ArrowRight");
  game.expect(`${name}: answers a key at once`, start < 60, `${start?.toFixed()} ms`);
  const last = (await follow(name, 500)).at(-1);
  game.expect(`${name}: stops when the key is released`, Math.abs(last.speed) < 1);
}

await put("navi", 1412, 271);
await game.pause(1200);
const places = await follow("navi", 600);
game.expect("Navi sits still on the stool", Math.max(...places.map(({ x }) => x)) - Math.min(...places.map(({ x }) => x)) < 0.1);
await put("laku", 850);
await put("navi", 900);
await game.pause(300);
for (const [key, action] of [["Digit1", "paw"], ["Digit2", "speak"], ["KeyF", "bark"], ["KeyE", "dig"], ["KeyR", "lick"]]) {
  await game.tap(key);
  game.expect(`${key} makes Navi ${action}`, await game.read("game.leader.action") === action);
  await game.waitFor("!['paw', 'speak', 'bark', 'dig', 'lick'].includes(game.leader.action)", 3);
}
await put("navi", 1540);
await game.pause(200);
await game.tap("KeyR");
await game.pause(200);
game.expect("Logan can be licked", await game.read("isWatcherTickled()"));
await game.pause(1200);

await game.playAs("laku");
await put("navi", 1200);
await put("laku", 300);
await game.tap("KeyF");
game.expect("Laku's bark calls Navi", await game.waitFor("Math.abs(game.dogs.navi.x - game.dogs.laku.x) < 130", 6));
await game.tap("Escape");
const paused = await game.read("game.mode");
await game.tap("ArrowDown");
await game.tap("Enter");
await game.pause(100);
await game.picture("controls");
const page = await game.read("game.mode");
await game.tap("Escape");
await game.pause(80);
await game.tap("Escape");
await game.pause(80);
game.expect("pause, controls and back", paused === "paused" && page === "controls" && await game.read("game.mode") === "playing");
await game.tap("KeyN");
game.expect("M turns the sound off", !(await game.read("sound.isOn")));
await game.finish();
