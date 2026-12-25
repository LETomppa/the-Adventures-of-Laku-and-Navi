// Free roaming: every door, the bus, and every activity. "doors" or "activities" runs one half.
import { openGame } from "./browser.mjs";
import { chapterSave } from "./chapters.mjs";

const part = process.argv[2] ?? "doors";
const save = chapterSave(8, null, { isStoryFinished: true, records: {}, balls: [], naps: [] });
const game = await openGame({ width: 960, height: 540, save, menuIndex: 2 });
game.expect("the first visit shows the list", await game.waitFor("game.mode === 'list'", 3));
await game.tap("Enter");
game.expect("roaming starts at home", await game.read("journey.isRoaming && journey.placeName") === "house");
const settle = async () => {
  await game.waitFor("journey.fade === 0 && !journey.afterFade && !journey.isLocked", 9);
  await game.pause(150);
};
const goTo = async (x, name, picture) => {
  await settle();
  await game.walkTo(x, 10, 30);
  await game.tap("KeyE");
  const isThere = await game.waitFor(`journey.placeName === "${name}"`, 9);
  game.expect(`a door leads to: ${name}`, isThere, isThere ? "" : await game.read("journey.placeName + ' ' + game.leader.x"));
  await settle();
  await game.pause(500);
  if (picture) await game.picture(picture);
};
const moveTo = async (name) => {
  await game.read(`goThroughDoor({ to: "${name}", at: PLACES.${name}.roam.stations[0].x }), 0`);
  await game.pause(300);
};

if (part === "doors") {
  await settle();
  await game.picture("roam-house");
  await goTo(204, "street", "roam-street");
  await game.walkTo(2126, 10, 30);
  await game.tap("KeyE");
  await game.pause(1500);
  await game.picture("roam-bus");
  game.expect("the bus drives to the groomer", await game.waitFor("journey.placeName === 'groomer'", 8));
  await settle();
  await game.pause(400);
  await game.picture("roam-groomer");
  await goTo(102, "street");
  await goTo(2384, "forest", "roam-forest");
  await goTo(90, "street");
  await goTo(158, "house");
  await goTo(42, "kitchen", "roam-kitchen");
  await goTo(96, "yard", "roam-yard");
  await goTo(2497, "kitchen");
  await goTo(1806, "house");
  await game.tap("Escape");
  await game.tap("ArrowDown");
  await game.tap("Enter");
  await game.pause(200);
  await game.picture("roam-list");
  game.expect("the list is shown", await game.read("game.mode") === "list");
  await game.load();
  for (let step = 0; step < 2; step++) await game.tap("ArrowDown");
  await game.tap("Enter");
  await game.pause(600);
  game.expect("roaming goes on where it stopped", await game.read("journey.placeName") === "house");
  await game.finish();
}

// ---------- activities ----------
const recordOf = (name) => game.read(`game.save.records?.${name} ?? null`);

await moveTo("yard");
await game.playAs("navi");
await game.walkTo(2340, 8, 8);
await game.tap("KeyE");
await game.walkTo(2500, 20, 8);
for (let turn = 0; turn < 3 && await recordOf("leaves") === null; turn++) {
  await game.press("ArrowLeft");
  await game.waitFor("game.leader.x < 950", 9);
  await game.release("ArrowLeft");
  await game.press("ArrowRight");
  await game.waitFor("game.leader.x > 2500 || journey.activity === null", 9);
  await game.release("ArrowRight");
}
await game.pause(300);
await game.picture("roam-leaves");
game.expect("leaf dash gives a time", await recordOf("leaves") > 0, await recordOf("leaves"));

await moveTo("groomer");
await game.walkTo(1930);
await game.tap("KeyE");
for (let pose = 0; pose < 4;) {
  const name = await game.read("salon.shoot && salon.shoot.wait <= 0 ? salon.shoot.poses[salon.shoot.index] : null");
  if (name) {
    pose++;
    await game.playAs(name === "nap" ? "laku" : "navi");
    await game.tap({ paw: "Digit1", speak: "Digit2", bark: "KeyF", sit: "ArrowDown", nap: "ArrowDown" }[name], 30);
    await game.waitFor("salon.shoot.wait > 0", 6);
  }
  await game.pause(80);
}
await game.picture("roam-photos");
game.expect("three misses end the shoot", await game.waitFor("game.save.records.photos !== undefined", 25), await recordOf("photos"));

await moveTo("forest");
await game.playAs("laku");
await game.walkTo(240);
await game.tap("KeyE");
for (let round = 0; round < 2; round++) {
  await game.pause(300);
  const x = await game.read("CLEARING.openings[forest.smells.indexOf(forest.round.wanted)]");
  await game.walkTo(x, 8, 12);
  await game.tap("KeyE");
  await game.pause(1300);
  if (!round) await game.picture("roam-smells");
  await game.tap("KeyE");
}
game.expect("the owl counts right answers", await game.read("journey.activity?.streak") === 2);
game.expect("time ends the smell test", await game.waitFor("journey.activity === null", 27), await recordOf("smells"));
await game.finish();
