// The morning shift of guard duty.
import { openGame } from "./browser.mjs";
import { chapterTwo, guardUntilOver } from "./guard-player.mjs";

const game = await openGame({ width: 960, height: 540, save: chapterTwo(0) });
await game.pause(700);
await game.picture("guard-title");
await game.waitFor("guard.phase === 'talk'", 5);
await game.pause(1400);
await game.picture("guard-talk");
await game.listen();
await game.pause(600);
game.expect("the orders are shown", await game.read("guard.phase") === "orders");
await game.picture("morning-orders");
await game.tap("Enter");
await guardUntilOver(game, { picturesOf: "morning" });
await game.pause(700);
await game.picture("morning-result");
game.expect("careful guarding is rewarded", await game.read("guard.phase === 'result' && guard.isPassed && guard.rating >= 75"), await game.read("`${guard.rating} %, ${guard.points} points, ${guard.calls} calls`"));
await game.tap("Enter");
await game.pause(200);
game.expect("the next shift is saved", await game.read("game.save.shift") === 1);
await game.finish();
