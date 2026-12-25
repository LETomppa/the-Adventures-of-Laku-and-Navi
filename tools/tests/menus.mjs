// Menus, the album, replays that leave the story alone, and a gamepad.
import { openGame } from "./browser.mjs";
import { chapterSave } from "./chapters.mjs";

const game = await openGame({ width: 960, height: 540, save: chapterSave(5, "door", { finished: [1, 2, 3, 4], balls: ["yard-0"] }) });
const stored = () => game.read("(({ chapter, scene, balls }) => `${chapter} ${scene} ${balls.length}`)(readSave())");
await game.pause(300);
game.expect("the story continues in its scene", await game.read("game.save.scene") === "door");
await game.load();
await game.tap("ArrowDown");
await game.tap("Enter");
await game.pause(100);
game.expect("a new story asks first", await game.read("game.mode === 'title' && game.isAsked"));
await game.picture("menu-sure");
await game.tap("ArrowDown");
game.expect("moving on forgets the question", !(await game.read("game.isAsked")));
await game.tap("Enter");
await game.tap("ArrowDown");
await game.tap("ArrowDown");
await game.tap("Enter");
await game.pause(500);
game.expect("chapter 3 is played again", await game.read("game.save.chapter") === 3);
await game.read("game.save.balls.push('yard-1'), writeSave()");
game.expect("the story stays where it was, balls are kept", await stored() === "5 door 2", await stored());
await game.load();
for (let step = 0; step < 2; step++) await game.tap("ArrowDown");
await game.tap("Enter");
for (let step = 0; step < 7; step++) await game.tap("ArrowDown");
await game.tap("Enter");
await game.pause(200);
for (const page of [1, 2, 3, 4, 5]) {
  if (page !== 2) await game.picture(`album-${page}`);
  await game.tap("ArrowRight");
}
game.expect("the album turns pages", await game.read("game.mode === 'album' && game.photo") === 6);
await game.tap("Escape");
await game.tap("Escape");
await game.pause(100);
game.expect("back to the title", await game.read("game.mode") === "title");

// free roam is open to everybody and leaves the story alone
const roamWith = async (name, save, steps) => {
  await game.read(`writeSave = () => {}, ${save ? `localStorage.setItem(SAVE_NAME, JSON.stringify({ ...newSave(), ...${JSON.stringify(save)} }))` : "localStorage.removeItem(SAVE_NAME)"}, 0`);
  await game.load();
  for (let step = 0; step < steps; step++) await game.tap("ArrowDown");
  await game.tap("Enter");
  await game.pause(300);
  await game.tap("Enter");
  await game.pause(900);
  for (const place of ["kitchen", "yard", "street", "groomer", "forest", "house"]) {
    await game.read(`goThroughDoor({ to: "${place}", at: 500 }), 0`);
    await game.tap("Tab");
    await game.tap("KeyE");
    await game.pause(1300);
    if (!save) await game.picture(`roam-new-${place}`);
  }
  const seen = await game.read("`${journey.isRoaming} ${readSave().chapter} ${readSave().step} ${readSave().scene} ${readSave().shift}`");
  game.expect(`free roam ${name}`, seen === `true ${save?.chapter ?? 1} ${save?.step ?? (await game.read("STORY[0].name"))} ${save?.scene ?? null} ${save?.shift ?? 0}`, seen);
};
await roamWith("without any story", null, 2);
await roamWith("in the middle of chapter 1", { step: "treats", chapter: 1 }, 3);
await roamWith("in the middle of chapter 2", { step: "done", isFinished: true, chapter: 2, shift: 1 }, 3);
await game.read("writeSave = () => {}, 0");
await game.read(`localStorage.setItem(SAVE_NAME, JSON.stringify({ ...newSave(), ...${JSON.stringify(chapterSave(5, "door"))} })), 0`);
await game.load();

// a pretended gamepad
await game.read(`window.pad = { axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) }, navigator.getGamepads = () => [window.pad], 0`);
const padTap = async (button) => {
  await game.read(`pad.buttons[${button}].pressed = true, 0`);
  await game.pause(60);
  await game.read(`pad.buttons[${button}].pressed = false, 0`);
  await game.pause(60);
};
await padTap(0);
await game.pause(500);
game.expect("A chooses in the menu", await game.read("game.mode") === "journey");
const before = await game.read("game.leader.x");
await game.read("pad.axes[0] = 1, 0");
await game.pause(500);
await game.read("pad.axes[0] = 0, 0");
game.expect("the stick walks", await game.read("game.leader.x") > before + 10);
await padTap(3);
game.expect("Y swaps the dogs", await game.read("game.leader.name") === "navi");
await padTap(9);
game.expect("Start pauses", await game.read("game.mode") === "paused");
await game.finish();
