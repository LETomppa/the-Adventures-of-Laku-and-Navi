// Continuing a saved game from every scene of Chapters 3 to 7. Options: window width and height, then a chapter to test only that.
import { openGame } from "./browser.mjs";
import { chapterSave } from "./chapters.mjs";

const width = Number(process.argv[2] ?? 960), height = Number(process.argv[3] ?? 540);
const onlyChapter = Number(process.argv[4] ?? 0);
const game = await openGame({ width, height, save: chapterSave(3) });
const storeSave = (save) => game.read(`writeSave = () => {}, localStorage.setItem(SAVE_NAME, ${JSON.stringify(JSON.stringify(save))}), 0`);

// saves with nothing but the fields of the first two chapters
const oldSave = { best: 120, isGuardOpen: true, chapter: 2, shift: 2, isGuardFinished: true, hiding: [0, 1, 2, 3, 4], sniffed: [], dug: [], highFound: [], lessons: ["walk"], step: "done", isCupboardOpen: true, isFinished: true };
for (const [name, more, wanted] of [["after chapter 2", {}, "journey 3"], ["in chapter 2", { shift: 1, isGuardFinished: false }, "guard 2"], ["after chapter 1", { chapter: 1, isGuardFinished: false }, "guard 2"]]) {
  await storeSave({ ...oldSave, ...more });
  await game.load();
  await game.picture(`resume-title-${width}`);
  await game.tap("Enter");
  await game.waitFor("game.mode !== 'title'", 3);
  const seen = await game.read("`${game.mode} ${game.save.chapter}`");
  game.expect(`an old save ${name} continues`, seen === wanted, seen);
}

const scenes = await game.read("[3, 4, 5, 6, 7].flatMap((chapter) => CHAPTERS[chapter].steps.map(({ name }) => [chapter, name]))");
for (const [chapter, scene] of scenes.filter(([number]) => !onlyChapter || number === onlyChapter)) {
  await storeSave(await game.read(`({ ...newSave(), ...${JSON.stringify(chapterSave(chapter, scene))} })`));
  await game.load();
  await game.tap("Enter");
  const isStarted = await game.waitFor(scene === "ending" ? "game.mode === 'photo'" : `game.mode === "journey" && game.save.scene === "${scene}" && journey.fade === 0`, 5);
  await game.pause(250);
  const dogs = await game.read("Object.values(game.dogs).every((dog) => dog.x > 0 && dog.x < place.room.width && dog.y <= place.room.floor)");
  if (!isStarted || !dogs) game.expect(`chapter ${chapter} continues at "${scene}"`, false, await game.read("`${game.mode} ${game.save.scene} ${JSON.stringify(Object.values(game.dogs).map(({ x, y }) => [x, y]))}`"));
  await game.picture(`resume-${width}-${chapter}-${scene}`);
}
game.expect(`${scenes.length} scenes were continued`, scenes.length > 20);
await game.finish();
