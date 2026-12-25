// From New game to the deal with Logan.
import { openGame } from "./browser.mjs";

const game = await openGame();
const step = () => game.read("game.save.step");
await game.picture("title");
await game.tap("Enter");
game.expect("the opening starts", await game.waitFor("game.mode === 'opening' && game.openingTime > 0.3", 2));
for (const [moment, name] of [[1.4, "night"], [4.2, "dark"], [5.4, "morning"], [7.8, "alarm"], [9.8, "chapter-title"]]) {
  await game.waitFor(`game.openingTime > ${moment}`, 14);
  await game.picture(`opening-${name}`);
}
game.expect("the opening ends by itself", await game.waitFor("game.mode === 'playing'", 5));
await game.pause(400);
await game.picture("step-plate");
await game.tap("Tab");
game.expect("Laku cannot be played while asleep", await game.read("game.leader.name") === "navi");

await game.walkTo(1412);
await game.jump();
await game.jump();
await game.walkTo(1600);
game.expect("the plate is checked", await game.waitFor("game.save.step === 'wake'", 3), await step());
await game.pause(500);
await game.picture("talk-plate");
await game.listen();
await game.walkTo(1040);
await game.tap("KeyF");
await game.pause(700);
game.expect("barking does not wake Laku", await game.read("game.dogs.laku.action") === "sleep");
await game.picture("step-wake");
await game.tap("KeyR");
game.expect("an ear lick wakes Laku", await game.waitFor("game.save.step === 'sniff'", 4), await step());
await game.pause(800);
await game.picture("talk-wake");
await game.listen();

await game.playAs("laku");
await game.walkTo(1290);
await game.tap("KeyE");
await game.pause(900);
await game.picture("step-sniff");
game.expect("the trail is smelled", await game.waitFor("game.save.step === 'ask'", 3), await step());
await game.listen();
await game.walkTo(1510);
game.expect("Navi comes along by himself", await game.waitFor("Math.abs(game.dogs.navi.x - game.leader.x) < 140", 3), await game.read("Math.round(game.dogs.navi.x)"));
game.expect("Logan is questioned", await game.waitFor("game.save.step === 'treats'", 3), await step());
await game.pause(600);
await game.picture("talk-ask");
await game.tap("Enter");
await game.pause(200);
game.expect("Enter skips a line", await game.read("game.talk.length") < 4, await game.read("game.talk.length"));
await game.listen();
await game.pause(300);
await game.picture("step-treats");
await game.finish();
