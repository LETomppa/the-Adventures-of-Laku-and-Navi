// Dogs come to rest on everything, followers do not fidget, the window view never runs out, and Navi digs the closest pile.
import { openGame } from "./browser.mjs";

const game = await openGame({ save: { step: "window", isCupboardOpen: true } });
// nothing left to do in the kitchen, so every button is free
await game.read("Object.assign(game.save, { step: 'done', isFinished: true }), 0");
const restless = await game.read(`(() => {
  game.mode = "frozen";
  const found = [], still = { direction: 0, jump: false, down: false, jumpHeld: false };
  for (const name of ["laku", "navi"]) for (const place of PLATFORMS) for (const rate of [30, 60, 144, 240])
    for (let start = place.left - 12; start <= place.right + 12; start += 3) for (const speed of [-190, -60, 0, 60, 190]) {
      const dog = Object.assign(makeDog(name), { x: start, y: place.top - 20, speed, fall: 50, onGround: false });
      for (let frame = 0; frame < rate * 2; frame++) moveDog(dog, still, 1 / rate);
      const settled = dog.x;
      let shift = 0;
      for (let frame = 0; frame < rate; frame++) {
        moveDog(dog, still, 1 / rate);
        shift = Math.max(shift, Math.abs(dog.x - settled));
      }
      if (shift > 0.6) found.push([name, place.left, rate, start]);
    }
  return found;
})()`);
game.expect("every landing comes to rest", restless.length === 0, JSON.stringify(restless.slice(0, 5)));

const fidgeting = await game.read(`(() => {
  const found = [];
  for (const [first, second] of [["navi", "laku"], ["laku", "navi"]]) for (const place of PLATFORMS) {
    const leader = Object.assign(makeDog(first), { x: (place.left + place.right) / 2, y: place.top, platform: place });
    const follower = Object.assign(makeDog(second), { x: place.left - 60 });
    let jumps = 0;
    for (let frame = 0; frame < 144 * 10; frame++) {
      const wasOnGround = follower.onGround;
      moveDog(follower, followLeader(follower, leader), 1 / 144);
      if (frame > 144 * 5 && wasOnGround && !follower.onGround) jumps++;
    }
    if (jumps) found.push([second, place.left, jumps]);
  }
  return found;
})()`);
game.expect("followers calm down beside the leader", fidgeting.length === 0, JSON.stringify(fidgeting));

const gaps = await game.read(`(() => {
  const found = [];
  const real = CanvasRenderingContext2D.prototype.drawImage;
  for (const width of [480, 512, 700, 1000]) for (let left = 0; left <= ROOM.width - width; left += 4) {
    CanvasRenderingContext2D.prototype.drawImage = function (picture, x) {
      if (picture === pictures.outside && (x > WINDOW.left || x + picture.width < WINDOW.right)) found.push([width, left]);
    };
    drawRoom(screen, { x: left, y: 0 }, width);
  }
  CanvasRenderingContext2D.prototype.drawImage = real;
  return found;
})()`);
game.expect("the view fills the window from everywhere", gaps.length === 0, JSON.stringify(gaps.slice(0, 5)));

const wrongPiles = await game.read(`(() => {
  const found = [];
  game.save.dug = [];
  for (let place = ROOM.left; place <= ROOM.right; place += 2) {
    const distances = PILES.map(({ x }) => Math.abs(x - place)), closest = Math.min(...distances);
    const chosen = pileNear(Object.assign(makeDog("navi"), { x: place }));
    if (closest < 58 ? distances[chosen] !== closest : chosen !== -1) found.push([place, chosen]);
  }
  return found;
})()`);
game.expect("Navi digs the closest pile", wrongPiles.length === 0, JSON.stringify(wrongPiles.slice(0, 5)));
await game.finish();
