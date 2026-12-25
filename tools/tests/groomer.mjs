// Chapter 5: two bow ties, a pool and a photo shoot.
import { openGame } from "./browser.mjs";
import { chapterSave, expectScene, skipTalk } from "./chapters.mjs";

const game = await openGame({ width: 960, height: 540, save: chapterSave(5) });
await game.waitFor("journey.titleTime <= 0", 5);
await skipTalk(game);
const napOn = async (x) => {
  await game.playAs("laku");
  await game.walkTo(x);
  await game.waitFor("Math.abs(game.leader.speed) < 3", 2);
  await game.tap("ArrowDown", 30);
  await game.pause(300);
};
await napOn(440);
await game.picture("groomer-pedal");
game.expect("the sleeping dog starts the dryer", await game.read("isBlowing(DRYERS[0])"));
await game.playAs("navi");
await game.press("ArrowRight");
await game.waitFor("game.leader.x > 585", 5);
await game.release("ArrowRight");
await game.waitFor("game.leader.y < 140", 4);
await game.picture("groomer-fly");
await game.press("ArrowRight");
await expectScene(game, "door", 6);
await game.release("ArrowRight");
await skipTalk(game);
await napOn(790);
await game.playAs("navi");
await game.walkTo(905, 20, 8);
await game.waitFor("game.leader.y < 100", 5);
await game.press("ArrowRight");
await game.waitFor("game.leader.x > 1060", 5);
await game.release("ArrowRight");
await game.waitFor("game.leader.onGround && game.leader.y === 352", 4);
await game.walkTo(1130);
await game.picture("groomer-button");
await game.tap("Digit1");
await expectScene(game, "red", 5);
await skipTalk(game);
await napOn(1204);
await game.playAs("navi");
// from dryer to dryer in the rhythm of the snoring
let tries = 0;
for (; tries < 6 && await game.read("game.leader.x < 1720"); tries++) {
  await game.walkTo(1272, 6, 6);
  await game.waitFor("isBlowing(DRYERS[2]) && salon.snore < 0.4", 6);
  await game.press("ArrowRight");
  await game.waitFor("game.leader.x > 1345", 3);
  await game.release("ArrowRight");
  await game.waitFor("game.leader.y < 235 && isBlowing(DRYERS[3])", 4);
  if (!tries) await game.picture("groomer-pool");
  await game.press("ArrowRight");
  await game.waitFor("game.leader.x > 1485", 3);
  await game.release("ArrowRight");
  await game.waitFor("game.leader.y < 235 && isBlowing(DRYERS[4]) || game.leader.x < 1290", 4);
  await game.press("ArrowRight");
  await game.waitFor("game.leader.x > 1625 || game.leader.x < 1290", 3);
  await game.waitFor("game.leader.x > 1730 && game.leader.onGround || game.leader.x < 1290", 3);
  await game.release("ArrowRight");
}
game.expect("Navi flies over the pool", tries <= 3, `${tries} tries`);
await game.walkTo(1740);
await game.jump("ArrowRight", 260);
await game.walkTo(1803, 10, 5);
await expectScene(game, "pool", 5);
await skipTalk(game);
await game.walkTo(1872);
await game.tap("Digit1");
await expectScene(game, "photo", 5);
await game.pause(300);
await game.picture("groomer-covered");
await skipTalk(game);
await game.playAs("laku");
await game.walkTo(2010);
game.expect("the shoot starts when both are there", await game.waitFor("salon.shoot !== null", 12));
for (const start = Date.now(); Date.now() - start < 40000 && await game.read("game.save.scene === 'photo'");) {
  const pose = await game.read("salon.shoot && !salon.shoot.isOver && salon.shoot.wait <= 0 ? salon.shoot.poses[salon.shoot.index] : null");
  if (pose) {
    if (pose === "paw") await game.picture("groomer-pose");
    await game.playAs(pose === "nap" ? "laku" : "navi");
    await game.tap({ paw: "Digit1", speak: "Digit2", bark: "KeyF", sit: "ArrowDown", nap: "ArrowDown" }[pose], 30);
  }
  await game.pause(150);
}
await expectScene(game, "ending", 3);
await game.pause(1500);
await game.picture("groomer-list");
await skipTalk(game);
game.expect("the chapter ends with a photo", await game.waitFor("game.mode === 'photo'", 8));
await game.pause(700);
await game.picture("groomer-photo");
await game.finish();
