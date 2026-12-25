// Every detective case from the question to the thanks. Names as arguments play only those.
import { openGame } from "./browser.mjs";
import { chapterSave, skipTalk } from "./chapters.mjs";

const save = chapterSave(8, null, { isStoryFinished: true, hasSeenList: true, records: {}, balls: [], naps: ["house", "kitchen", "yard", "street", "groomer", "forest"] });
const game = await openGame({ width: 960, height: 540, save, menuIndex: 2 });
const names = process.argv.slice(2);
const cases = (await game.read("CASES")).filter(({ name }) => !names.length || names.includes(name));
const moveTo = async (name, x) => {
  await game.waitFor("journey.fade === 0", 3);
  await game.read(`goThroughDoor({ to: "${name}", at: ${x} }), 0`);
  await game.pause(500);
};
const meet = async ({ who, place }) => {
  await moveTo(place, 900);
  const x = await game.read(`journey.people.${who}.x`);
  await moveTo(place, x + (who === "logan" ? -100 : 90));
  await game.walkTo(await game.read(`journey.people.${who}.x`) + (who === "logan" ? -62 : 50), 14, 5);
  await game.pause(200);
};
for (const entry of cases) {
  const { name, item } = entry, state = () => game.read(`game.save.cases.${name}`);
  await meet(entry);
  await game.picture(`case-${name}-1`);
  await game.tap("KeyE");
  await game.pause(500);
  game.expect(`${name}: somebody asks`, await state() === "asked", await state());
  await game.picture(`case-${name}-2`);
  await skipTalk(game);
  if (item.how === "high") {
    await moveTo(item.place, item.x);
    await game.read(`Object.assign(game.leader, { x: ${item.x} - 90, y: ${item.y}, onGround: false }), 0`);
    await game.pause(200);
    await game.picture(`case-${name}-3`);
    await game.walkTo(item.x, 8, 6);
  } else {
    await moveTo(item.place, item.x - 100);
    await game.playAs("laku");
    await game.walkTo(item.x - 30, 12, 8);
    await game.tap("KeyE");
    await game.pause(1200);
    await game.picture(`case-${name}-3`);
    if (item.how === "dig") {
      await game.playAs("navi");
      await game.walkTo(item.x, 14, 6);
      await game.tap("KeyE");
    }
  }
  game.expect(`${name}: it is found`, await game.waitFor(`game.save.cases.${name} === "found"`, 4));
  await game.pause(500);
  await game.picture(`case-${name}-4`);
  await skipTalk(game);
  await meet(entry);
  await game.tap("KeyE");
  await game.pause(200);
  game.expect(`${name}: it is brought back`, await state() === "solved", await state());
  await skipTalk(game);
  await game.pause(500);
  await game.picture(`case-${name}-5`);
  if (["postman", "grandma"].includes(entry.who)) {
    const from = await game.read(`street.walkers.find(({ mood, name }) => mood === "happy" && name === "${entry.who}")?.x ?? null`);
    game.expect(`${entry.who} waits no more`, from !== null && await game.read(`!journey.people.${entry.who}`));
    game.expect(`${entry.who} walks away`, await game.waitFor(`!street.walkers.some(({ mood, name, x }) => mood === "happy" && name === "${entry.who}" && Math.abs(x - ${from}) < 100)`, 9));
    await game.picture(`case-${name}-6`);
  }
  if (entry.who === "hedgehog") game.expect("the hedgehog walks away", await game.waitFor("yard.hedgehog.isGone", 9));
}
await game.finish();
