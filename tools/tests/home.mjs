// Chapter 7: three lights, one question, and the credits.
import { openGame } from "./browser.mjs";
import { chapterSave, expectScene, skipTalk } from "./chapters.mjs";

const game = await openGame({ width: 960, height: 540, save: chapterSave(7) });
await game.waitFor("journey.titleTime <= 0", 5);
await game.pause(500);
await game.picture("home-start");
await skipTalk(game);
// noise is noticed
await game.tap("KeyF");
await game.pause(500);
await game.tap("KeyF");
await game.pause(500);
await game.tap("KeyF");
game.expect("too much noise is heard", await game.waitFor("kitchen.alarm > 0", 3));
await game.pause(300);
await game.picture("home-noise");
await game.waitFor("!journey.isLocked", 4);
const climb = async (steps) => {
  for (const [stand, direction, top] of steps) {
    for (let attempt = 0; attempt < 4 && await game.read("game.leader.platform?.top ?? 352") !== top; attempt++) {
      await game.walkTo(stand, 6, 6);
      await game.jump(direction, 330);
      await game.pause(200);
    }
  }
};
await climb([[380, "ArrowLeft", 288], [340, "ArrowLeft", 218]]);
await game.walkTo(259, 10, 5);
await game.tap("Digit1");
await expectScene(game, "lamp", 5);
await game.pause(1200);
await game.picture("home-bear");
await skipTalk(game);
await game.tap("ArrowDown");
await game.pause(500);
await climb([[715, "ArrowRight", 271], [775, "ArrowRight", 232]]);
await game.walkTo(915, 10, 5);
await game.tap("Digit1");
await expectScene(game, "fridge", 5);
await game.pause(1200);
await game.picture("home-dragon");
await skipTalk(game);
await game.playAs("laku");
await game.walkTo(1322, 10, 20);
await game.tap("KeyE");
await expectScene(game, "answer", 5);
await game.pause(500);
await game.picture("home-fridge");
await skipTalk(game);
await game.pause(300);
await game.picture("home-question");
await game.tap("Enter");
await game.pause(400);
await skipTalk(game);
game.expect("a wrong answer is crossed out", await game.read("kitchen.wrong.join()") === "0");
await game.tap("ArrowUp");
await game.picture("home-wrong");
await game.tap("Enter");
await expectScene(game, "ending", 5);
await game.pause(900);
await game.picture("home-solved");
await skipTalk(game);
game.expect("the case ends with a photo", await game.waitFor("game.mode === 'photo'", 8));
await game.pause(1200);
await game.picture("home-photo");
await game.tap("Enter");
await game.pause(1400);
await game.picture("home-credits");
game.expect("the credits run", await game.read("game.mode") === "credits");
await game.tap("Enter");
await game.pause(100);
game.expect("Enter shows the next name", await game.read("credits.time > 2.3 && credits.time < 5"));
await game.tap("Escape");
await game.pause(5200);
await game.picture("home-secret");
await game.tap("Enter");
await game.pause(400);
await game.picture("home-menu");
game.expect("the credits lead back to the menu", await game.read("game.mode") === "title");
await game.finish();
