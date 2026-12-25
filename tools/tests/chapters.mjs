// A saved game that starts at any scene of chapters 3 to 7.
export function chapterSave(chapter, scene = null, more = {}) {
  return { chapter, scene, step: "done", isFinished: true, isGuardFinished: true, isGuardOpen: true, isCupboardOpen: true, lessons: ["walk", "jump", "swap"], ...more };
}

// Waits for a scene of the story and tells how it went.
export async function expectScene(game, name, seconds = 20) {
  const isThere = await game.waitFor(`game.save.scene === "${name}"`, seconds);
  game.expect(`the story reaches "${name}"`, isThere, isThere ? "" : await game.read("JSON.stringify([game.save.scene, game.mode, game.leader.name, Math.round(game.leader.x), Math.round(game.leader.y)])"));
  if (!isThere) {
    await game.picture(`stuck-before-${name}`);
    await game.finish();
  }
}

// Presses through everything that is said.
export async function skipTalk(game) {
  for (let line = 0; line < 60; line++) {
    await game.pause(90);
    if (!await game.read("isTalking() || journey.titleTime > 0")) break;
    await game.tap("Enter", 30);
  }
}
