// Rare situations: damaged saves, licking at walls, wide water, a lost gamepad, points that must be kept.
import { openGame } from "./browser.mjs";
import { chapterSave } from "./chapters.mjs";

const game = await openGame({ width: 960, height: 540, save: chapterSave(8, null, { isStoryFinished: true, hasSeenList: true }), menuIndex: 0 });
const load = async (save) => {
  await game.read(`writeSave = () => {}, localStorage.setItem(SAVE_NAME, ${JSON.stringify(JSON.stringify(save))}), 0`);
  await game.load();
};
const choose = async (label) => {
  await game.read(`chooseMenuItem(currentItems().findIndex((item) => item.label.startsWith("${label}"))), 0`);
  await game.pause(250);
};
const whole = chapterSave(8, null, { isStoryFinished: true, hasSeenList: true });

await load(whole);
await choose("CHAPTERS");
await choose("THE CREDITS");
await game.read("quitToTitle(), 0");
await choose("CONTROLS");
game.expect("controls open after the credits", await game.read("game.mode === 'controls'"));

for (const [name, damage] of Object.entries({ "no treats": { dug: null, highFound: null, hiding: null }, "no balls": { balls: null, cases: null }, "unknown place": { roamPlace: { place: "moon", x: 5 } }, "no hearts": { finished: null } })) {
  await load({ ...whole, ...damage });
  await choose("FREE ROAM");
  await game.pause(300);
  game.expect(`a save with ${name} still works`, await game.read("isJourney() && journey.placeName !== ''"));
}

const story = () => game.read("`${readSave().chapter} ${readSave().scene} ${readSave().finished}`");
await load(chapterSave(3, "nest"));
const before = await story();
for (const number of [5, 3, 1]) {
  await game.read(`playChapter(${number}), 0`);
  await game.pause(200);
  game.expect(`playing chapter ${number} keeps the story`, await story() === before, await story());
}
await game.read("playChapter(3), startChapter(4), 0");
game.expect("passing the story moves it on", (await story()).startsWith("4 "), await story());

await load({ ...whole, roamPlace: null });
await choose("FREE ROAM");
await game.read("goThroughDoor({ to: 'yard', at: 500 }), 0");
await game.pause(700);
await game.read("place.walls.push({ x: 700, top: -999 }), Object.assign(game.dogs.laku, { x: 699, facing: 1, speed: 0 }), Object.assign(game.dogs.navi, { x: 660 }), lick(game.dogs.navi, game.dogs.laku), 0");
await game.pause(400);
game.expect("no licking through walls", await game.read("game.dogs.navi.x < 700"));
await game.pause(1500);
await game.read("Object.assign(game.dogs.laku, { x: place.room.left, facing: -1, speed: 0, action: null }), Object.assign(game.dogs.navi, { x: place.room.left + 40, action: null }), lick(game.dogs.navi, game.dogs.laku), 0");
await game.pause(400);
game.expect("no licking outside the room", await game.read("game.dogs.navi.x > place.room.left + 40"));
await game.picture("edge-lick");

for (const leader of ["laku", "navi"]) {
  await game.read(`goThroughDoor({ to: "groomer", at: 500 }), place.pits = [POOL], game.leader = game.dogs.${leader}, game.follower = game.dogs.${leader === "laku" ? "navi" : "laku"}, game.leader.x = POOL.right + 120, game.follower.x = POOL.left - 90, 0`);
  await game.read("game.splashes = 0, playEffect = ((play) => (name, ...rest) => { if (name === 'splash') game.splashes++; return play(name, ...rest); })(playEffect), 0");
  await game.pause(4000);
  const splashes = await game.read("game.splashes");
  game.expect(`nobody hops into the pool behind ${leader}`, splashes === 0, String(splashes));
}

await game.read("navigator.getGamepads = () => [{ axes: [1, 0], buttons: [] }], 0");
await game.pause(300);
await game.read("navigator.getGamepads = () => [null], 0");
await game.pause(200);
game.expect("a lost gamepad pauses the game", await game.read("game.mode === 'paused' && !held.right"));
await game.tap("Enter");
await game.read("navigator.getGamepads = () => [{ axes: [0, 0], buttons: [{ pressed: true }] }], 0");
await game.pause(200);
await game.read("dispatchEvent(new Event('blur')), 0");
await game.pause(300);
game.expect("a held button does not end the pause", await game.read("game.mode") === "paused");

await game.read("navigator.getGamepads = () => [], 0");
await game.pause(200);
await game.read("game.returnToRoaming = true, startGuarding(0, true), guard.points = 700, setHearing(true), 0");
await game.tap("Escape");
await choose("MAIN MENU");
game.expect("points are kept when leaving", await game.read("game.save.best >= 700 && !game.returnToRoaming"));
await game.finish();
