// Going to the window from the kitchen, sleeping on duty, barking at everybody, and the pause menu.
import { openGame } from "./browser.mjs";
import { chapterTwo } from "./guard-player.mjs";

const game = await openGame({ save: { ...chapterTwo(0), chapter: 1 } });
await game.pause(500);
await game.picture("window-goal");
await game.playAs("navi");
await game.walkTo(545);
await game.jump(null, 300);
await game.jump();
await game.pause(300);
await game.picture("window-guard");
await game.tap("KeyE");
game.expect("E on the windowsill starts guard duty", await game.waitFor("game.mode === 'guard'", 2));
await game.pause(300);
await game.tap("Enter");
await game.pause(200);
await game.tap("Escape");
await game.pause(100);
await game.picture("guard-paused");
const paused = await game.read("game.mode");
await game.tap("Escape");
await game.pause(100);
game.expect("pause and back", paused === "paused" && await game.read("game.mode") === "guard");
for (let line = 0; line < 8; line++) {
  await game.tap("Enter");
  await game.pause(80);
  if (await game.read("guard.phase === 'orders'")) break;
}
await game.waitFor("guard.phase === 'orders'", 10);
await game.pause(350);
await game.tap("Enter");
await game.waitFor("guard.phase === 'result'", 60);
game.expect("sleeping on duty is not enough", await game.read("!guard.isPassed"), await game.read("guard.rating"));
await game.pause(700);
await game.picture("guard-failed");
await game.tap("Enter");
await game.pause(400);
game.expect("the next try is easier", await game.read("guard.phase === 'orders' && guard.needed") === 30);
await game.tap("Enter");
await game.waitFor("guard.focus && !guard.focus.isSuspicious", 25);
const before = await game.read("guard.rating");
await game.tap("KeyF");
await game.pause(200);
await game.picture("grandma-shocked");
game.expect("barking at a friend costs rating", await game.read("guard.rating") < before);
await game.finish();
