// The family: everybody is at home, walks through doors, and answers the dogs.
import { openGame } from "./browser.mjs";
import { chapterSave } from "./chapters.mjs";

const save = chapterSave(8, null, { isStoryFinished: true, hasSeenList: true, cases: {}, roamPlace: { place: "house", x: 640 } });
const game = await openGame({ width: 1024, height: 576, save, menuIndex: 2 });
const visit = async (name, home, at, side) => {
  await game.read(`goThroughDoor({ to: "${home}", at: ${at} }), 0`);
  await game.pause(500);
  await game.read(`Object.assign(journey.people.${name}, { wait: 60 }), 0`);
  await game.playAs("navi");
  await game.walkTo(await game.read(`journey.people.${name}.x`) + side, 10, 6);
  game.expect(`${name} says hello`, await game.waitFor(`game.speech?.who === "${name}" || journey.people.${name}.greeted`, 6));
  await game.pause(700);
  await game.picture(`family-${name}-1`);
  await game.waitFor("!game.speech", 5);
  await game.picture(`family-${name}-2`);
  await game.tap("Digit1");
  await game.pause(900);
  game.expect(`${name} likes tricks`, await game.read(`game.speech?.who`) === name);
  await game.picture(`family-${name}-3`);
};
await visit("tomi", "house", 860, -60);
await visit("viivi", "house", 1760, -60);
await visit("pekka", "house", 1180, -60);
await visit("zhanna", "kitchen", 1330, -60);
await game.read("goThroughDoor({ to: 'house', at: 310 }), Object.assign(journey.people.tomi, { x: 900, goal: 520, wait: 0 }), 0");
game.expect("people open doors", await game.waitFor("house.doorSwings[2] > 0.5", 8));
await game.pause(500);
await game.picture("family-door");
game.expect("doors fall shut again", await game.waitFor("journey.people.tomi.room === 0 && journey.people.tomi.x < 700 && house.doorSwings.every((swing) => swing === 0)", 14));

// Logan brings a toy when he is called, Navi plays with it, and Logan takes it home.
await game.read("game.save.cases.duck = 'solved', goThroughDoor({ to: 'kitchen', at: 1200 }), 0");
await game.pause(600);
await game.playAs("navi");
await game.tap("KeyF");
game.expect("Logan comes when he is called", await game.waitFor("journey.people.logan.isWalking", 3));
await game.pause(700);
await game.picture("toy-coming");
game.expect("he puts his toy down", await game.waitFor("kitchen.toy?.state === 'loose' && kitchen.toy.y > place.room.floor", 9));
await game.picture("toy-loose");
await game.walkTo(await game.read("kitchen.toy.x - 45"), 8, 5);
await game.tap("KeyE");
game.expect("Navi throws it", await game.waitFor("kitchen.toy.y < place.room.floor - 50", 2));
await game.picture("toy-thrown");
game.expect("Logan takes it home", await game.waitFor("kitchen.toy === null && Math.abs(journey.people.logan.x - WATCHER_X) < 3", 40));
const toys = await game.read(`(() => { const names = new Set(); for (let call = 0; call < 400; call++) { kitchen.toy = null; callLogan(); names.add(String(kitchen.toy.name)); } kitchen.toy = null; return [...names].sort().join(); })()`);
game.expect("Logan never comes without a toy", toys === "duck,ring,rope", toys);
await game.finish();
