// Finding all eight treats and paying Logan.
import { openGame } from "./browser.mjs";

const game = await openGame({ save: { step: "treats", lessons: ["walk", "jump", "swap"] } });
const treats = () => game.read("treatsFound()");
await game.playAs("laku");
for (const place of [1280, 760, 330]) {
  await game.walkTo(place, 12);
  await game.tap("KeyE");
  await game.pause(1500);
}
game.expect("Laku smells every hidden treat", await game.read("game.save.hiding.every((index) => game.save.sniffed.includes(index))"));
await game.picture("treats-smelled");
await game.playAs("navi");
const order = await game.read("game.save.hiding.slice().sort((first, second) => PILES[first].x - PILES[second].x)");
for (const index of order) {
  await game.walkTo(await game.read(`PILES[${index}].x`) - 34, 10);
  await game.tap("KeyE");
  await game.waitFor(`game.save.dug.includes(${index})`, 5);
}
game.expect("Navi digs up five treats", await treats() === 5, await game.read("JSON.stringify({ found: treatsFound(), hiding: game.save.hiding, dug: game.save.dug })"));
await game.walkTo(345);
await game.jump(null, 300);
await game.walkTo(330, 6);
await game.jump("ArrowLeft", 330);
await game.walkTo(272);
game.expect("treat on the washing machine", await treats() === 6, await treats());
await game.walkTo(1069);
await game.jump();
await game.walkTo(1052, 5);
await game.jump("ArrowLeft", 250);
await game.walkTo(1020, 6);
await game.press("ArrowRight");
await game.pause(60);
await game.jump("ArrowRight", 420);
await game.walkTo(1204);
game.expect("treat on the shelf", await treats() === 7, await treats());
await game.walkTo(1412);
await game.jump();
await game.jump();
await game.walkTo(1525);
game.expect("treat on the counter", await treats() === 8, await treats());
await game.listen();
await game.pause(300);
await game.tap("KeyS");
await game.pause(700);
await game.walkTo(1530);
game.expect("Logan is paid", await game.waitFor("payWatcher.count === 4", 6));
await game.picture("step-pay");
game.expect("the last puzzle begins", await game.waitFor("game.save.step === 'sneak'", 6), await game.read("game.save.step"));
await game.finish();
