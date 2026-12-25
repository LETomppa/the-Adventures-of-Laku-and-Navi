// Chapter 6: three forks by nose, the hollow log, and home through the dark.
import { openGame } from "./browser.mjs";
import { chapterSave, expectScene, skipTalk } from "./chapters.mjs";

const isDarkOnly = process.argv.includes("dark");
const game = await openGame({ width: 960, height: 540, save: chapterSave(6, isDarkOnly ? "log" : null) });
const takePath = async (index) => {
  const x = await game.read(`forest.clearing * CLEARING.width + CLEARING.openings[${index}]`);
  await game.walkTo(x);
  await game.tap("KeyE");
  await game.pause(1300);
  await game.picture(`forest-sniff-${await game.read("forest.clearing")}-${index}`);
  await game.tap("KeyE");
};
const isWalking = "['home', 'halfway'].includes(game.save.scene)";
if (!isDarkOnly) {
  await game.waitFor("journey.titleTime <= 0", 5);
  await game.pause(500);
  await skipTalk(game);
  await takePath(0);
  await game.pause(900);
  game.expect("a wrong path leads back", await game.read("game.save.scene === 'first' && game.leader.x < 300"));
  await skipTalk(game);
  for (const next of ["second", "third", "log"]) {
    await takePath(await game.read("forest.smells.indexOf('sausage')"));
    await expectScene(game, next, 6);
    await skipTalk(game);
  }
  await game.finish();
}
await skipTalk(game);
await game.playAs("navi");
await game.walkTo(2866);
await game.tap("KeyE");
await expectScene(game, "home", 6);
await game.pause(700);
await game.picture("forest-blanket");
await skipTalk(game);
await game.pause(200);
await game.picture("forest-dark");
await game.tap("Tab");
await game.pause(300);
game.expect("Laku leads in the dark", await game.read("game.leader.name === 'laku'"));
let calmed = 0, pictureCount = 0, splashes = 0;
await game.read("game.oldSplash = fallInWater, fallInWater = (dog) => { game.splashes = (game.splashes ?? 0) + (dog === game.leader ? 1 : 0); game.oldSplash(dog); }, 0");
for (const start = Date.now(); Date.now() - start < 85000 && await game.read(isWalking);) {
  const [isScared, gap, isBlocked, scent, isTalkOn] = await game.read("[forest.isNaviScared, game.dogs.navi.x - game.leader.x, isBlockedAhead(game.leader, 1, 34), scentStrength(), isTalking()]");
  if (isTalkOn) await game.tap("Enter", 30);
  else if (isScared) {
    await game.release("ArrowRight");
    if (!calmed) await game.picture("forest-thunder");
    if (Math.abs(gap) > 170) await game.walkTo(await game.read("game.dogs.navi.x") + 60, 20, 6);
    await game.tap("KeyF");
    calmed++;
    await game.pause(500);
  } else if (scent < 0.3) {
    await game.release("ArrowRight");
    await game.pause(150);
    await game.tap("KeyE");
    await game.pause(1200);
    if (pictureCount++ < 2) await game.picture(`forest-sonar-${pictureCount}`);
  } else {
    await game.press("ArrowRight");
    if (isBlocked) await game.tap("Space", 120);
  }
  await game.pause(30);
}
await game.release("ArrowRight");
await expectScene(game, "ending", 2);
splashes = await game.read("game.splashes ?? 0");
game.expect("Laku gets over the streams", splashes < 3, `${splashes} splashes`);
game.expect("Navi was calmed", calmed > 0, calmed);
await game.pause(1000);
await game.picture("forest-lantern");
await skipTalk(game);
game.expect("the chapter ends with a photo", await game.waitFor("game.mode === 'photo'", 8));
await game.pause(700);
await game.picture("forest-photo");
await game.finish();
