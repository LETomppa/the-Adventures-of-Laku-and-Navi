// Free roaming: treat hunt, street patrol, sliding, guard duty, naps and tennis balls. "patrol" runs only the patrol.
import { openGame } from "./browser.mjs";
import { chapterSave } from "./chapters.mjs";

const save = chapterSave(8, null, { isStoryFinished: true, cases: { duck: "solved", sock: "solved" }, records: {}, balls: [], naps: [] });
const game = await openGame({ width: 960, height: 540, save, menuIndex: 2 });
const moveTo = async (name, x) => {
  await game.waitFor("journey.fade === 0", 3);
  await game.read(`goThroughDoor({ to: "${name}", at: ${x} }), 0`);
  await game.pause(300);
};
const recordOf = (name) => game.read(`game.save.records?.${name} ?? null`);

await game.tap("Enter");
await game.pause(500);
if (process.argv.includes("patrol")) {
await moveTo("street", 1336);
await game.playAs("navi");
await game.walkTo(1336, 8, 5);
await game.tap("KeyE");
await game.pause(300);
for (const start = Date.now(); Date.now() - start < 64000 && await game.read("journey.activity !== null");) {
  const [x, walker] = await game.read(`(() => { const walker = street.walkers.filter(({ mood }) => !mood).sort((first, second) => Math.abs(first.x - game.leader.x) - Math.abs(second.x - game.leader.x))[0];
    return [game.leader.x, walker ? { x: walker.x, isSuspect: Boolean(WALKERS[walker.name].isSuspect) } : null]; })()`);
  if (walker && Math.abs(walker.x - x) < 140) {
    await game.release("ArrowRight");
    await game.release("ArrowLeft");
    await game.pause(120);
    await game.tap(walker.isSuspect ? "KeyF" : "Digit1", 30);
    await game.pause(500);
    if (Math.random() < 0.3) await game.picture("roam-patrol");
  } else if (walker) {
    await game.release(walker.x > x ? "ArrowLeft" : "ArrowRight");
    await game.press(walker.x > x ? "ArrowRight" : "ArrowLeft");
  }
  await game.pause(60);
}
await game.release("ArrowRight");
await game.release("ArrowLeft");
await game.pause(400);
await game.picture("roam-patrol-over");
game.expect("the patrol gives points", await recordOf("patrol") > 40, await recordOf("patrol"));
await game.finish();
}
await moveTo("house", 1560);
await game.playAs("navi");
await game.walkTo(1250);
await game.press("ArrowRight");
await game.waitFor("game.leader.x > 1880", 6);
await game.release("ArrowRight");
await game.pause(500);
await game.picture("roam-slide");
await game.waitFor("game.save.records.slide !== undefined", 5);
game.expect("a slide is measured", await recordOf("slide") >= 0.5, await recordOf("slide"));

await game.read("goThroughDoor({ to: 'house', at: 900 }), 0");
await game.pause(500);
await game.playAs("laku");
await game.walkTo(1015, 10, 25);
await game.tap("ArrowDown");
game.expect("a nap in a special place counts", await game.waitFor("game.save.naps.includes('house')", 4));
await game.tap("ArrowLeft");
await game.pause(700);
await game.walkTo(1076, 10, 5);
await game.tap("KeyE");
await game.pause(500);
game.expect("guard duty starts at the window", await game.read("isGuarding()"));
await game.tap("Escape");
await game.pause(100);
await game.picture("roam-guard-pause");
await game.tap("ArrowDown");
await game.tap("Enter");
await game.pause(500);
game.expect("and leads back home", await game.read("isJourney() && journey.placeName === 'house'"));

await moveTo("kitchen", 1570);
await game.playAs("navi");
await game.walkTo(1570, 8, 5);
await game.tap("KeyE");
await game.pause(400);
await game.picture("roam-hunt");
game.expect("Logan hides treats", await game.read("kitchen.piles.filter(({ isTreat }) => isTreat).length") === 5);
const [pile] = await game.read("kitchen.piles.filter(({ isTreat }) => isTreat).map(({ x }) => x).sort((first, second) => second - first)");
await game.walkTo(pile, 10, 12);
await game.tap("KeyE");
game.expect("a treat is dug up", await game.waitFor("kitchen.hunt.found === 1", 4));
await game.read("kitchen.hunt.found = 8, 0");
game.expect("eight treats end the hunt", await game.waitFor("game.save.records.treats > 0", 3));

await moveTo("yard", 160);
await game.playAs("navi");
await game.walkTo(55, 8, 6);
game.expect("tennis balls can be collected", await game.read("game.save.balls.length") >= 1);
await game.picture("roam-ball");
await game.finish();
