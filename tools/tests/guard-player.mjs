// Plays guard duty like a careful person: waits for the crossing, barks at suspects, greets friends.
const LOOK = `({ phase: guard.phase, talking: isTalking(), courage: guard.courage, rating: guard.rating, isHiding: Boolean(guard.focus?.spot),
  focus: guard.focus && { kind: guard.focus.kind, isSuspicious: Boolean(guard.focus.isSuspicious), side: (guard.focus.x - CROSSING.x) * guard.focus.direction, distance: Math.abs(guard.focus.x - CROSSING.x) } })`;

export async function guardUntilOver(game, { seconds = 75, picturesOf = "" } = {}) {
  const start = Date.now(), seen = new Set();
  while (Date.now() - start < seconds * 1000) {
    const { phase, focus, isHiding } = await game.read(LOOK);
    if (!["shift", "finale"].includes(phase)) break;
    if (picturesOf && focus && !seen.has(focus.kind)) {
      seen.add(focus.kind);
      await game.picture(`${picturesOf}-${focus.kind}`);
    }
    if (picturesOf && !seen.has("bus") && await game.read("guard.bus?.hasStopped")) {
      seen.add("bus");
      await game.picture(`${picturesOf}-bus`);
    }
    if (focus && !focus.isSuspicious) await game.tap("Digit1");
    else if (focus && (isHiding || focus.kind === "pigeon" || focus.distance < 40 || focus.side > 0)) {
      await game.tap("KeyF", 30);
      if (picturesOf && !seen.has(`${focus.kind}-scared`)) {
        seen.add(`${focus.kind}-scared`);
        await game.pause(160);
        await game.picture(`${picturesOf}-${focus.kind}-scared`);
      }
    }
    await game.pause(110);
  }
}

export const chapterTwo = (shift) => ({ step: "done", isFinished: true, isCupboardOpen: true, chapter: 2, shift });
