// Chapter 4: sneak to Laku, wake him, walk back, and out into the rain.
import { openGame } from "./browser.mjs";
import { chapterSave, expectScene, skipTalk } from "./chapters.mjs";

const isEscapeOnly = process.argv.includes("escape");
const game = await openGame({ width: 960, height: 540, save: chapterSave(4, isEscapeOnly ? "escape" : null) });
if (!isEscapeOnly) {
await game.waitFor("journey.titleTime <= 0", 5);
await game.pause(600);
await game.picture("shower-talk");
await skipTalk(game);

// standing in the open is noticed
await game.walkTo(600);
game.expect("a dog in the open is caught", await game.waitFor("house.human.isCatching", 25));
await game.waitFor("house.human.catchTime > 0.4", 5);
await game.picture("shower-caught");
game.expect("being caught costs only a moment", await game.waitFor("!journey.isLocked && !house.human.isCatching", 6));

// from cover to cover, moving only when nobody looks this way
const isSafe = (goal) => game.read(`(() => { const { human } = house, dog = game.leader; const ahead = (${goal} - human.x) * human.facing;
  return human.noticed === 0 && (human.facing > 0 ? human.x > ${goal} + 60 || human.x > dog.x + 90 && human.x - 60 > ${goal} : human.x < dog.x - 30); })()`);
async function sneakTo(goal) {
  for (const start = Date.now(); Date.now() - start < 50000;) {
    if (await isSafe(goal)) {
      await game.walkTo(goal, 20);
      if (Math.abs(await game.read("game.leader.x") - goal) < 45) return;
    }
    await game.pause(80);
  }
}
await sneakTo(386);
game.expect("among the boots a dog is hidden", await game.read("isHidden(game.leader)"));
await game.picture("shower-coats");
for (const spot of [820, 1204, 1645]) await sneakTo(spot);
await game.picture("shower-hampers");
await game.press("ArrowRight");
await game.waitFor("game.leader.x > 1980", 6);
await game.picture("shower-slide");
await game.waitFor("game.leader.x > 2170", 6);
await game.release("ArrowRight");
await expectScene(game, "wake", 8);
await game.pause(400);
await game.walkTo(2215);
await game.waitFor("Math.abs(game.leader.speed) < 5", 5);
await game.tap("KeyR");
await game.pause(500);
await game.picture("shower-lick");
await expectScene(game, "escape", 8);
await game.finish();
}
await skipTalk(game);
await game.playAs("laku");
let naps = 0;
for (const start = Date.now(); Date.now() - start < 90000 && await game.read("game.save.scene === 'escape'");) {
  const [x, human, facing, action] = await game.read("[game.leader.x, house.human.x, house.human.facing, game.leader.action]");
  const isComing = facing > 0 && human < x + 40 && x - human < 330;
  if (isComing && action !== "sleep") {
    await game.release("ArrowLeft");
    await game.waitFor("Math.abs(game.leader.speed) < 4", 1);
    await game.tap("ArrowDown", 30);
    if (!naps++) {
      const isAdmired = await game.waitFor("house.human.hasAdmired", 6);
      game.expect("the human admires the rug", isAdmired);
      await game.pause(400);
      await game.picture("shower-nap");
    }
  } else if (!isComing) await game.press("ArrowLeft");
  await game.pause(60);
}
await game.release("ArrowLeft");
await expectScene(game, "door", 3);
game.expect("a sleeping dog is left alone", naps > 0, naps);
await skipTalk(game);
await game.walkTo(270);
await game.tap("KeyF");
await game.pause(600);
await game.picture("shower-door");
await expectScene(game, "rain", 8);
await game.pause(1500);
await game.picture("shower-rain");
await skipTalk(game);
game.expect("the chapter ends with a photo", await game.waitFor("game.mode === 'photo'", 8));
await game.pause(700);
await game.picture("shower-photo");
await game.finish();
