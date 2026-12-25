// Detective cases of free roaming: somebody asks, Laku smells the trail, and both bring the thing back.
// how: "dig" is buried, "high" lies where only Navi gets, "sniff" is found by the nose alone.
const CASES = [
  { name: "sock", title: "The lost sock", who: "pekka", place: "house", item: { place: "yard", x: 910, how: "dig" },
    ask: [["pekka", "Where is my other sock?"], ["navi", "A THEFT! We take the case!"], ["laku", "It smells of the yard."], ["laku", "And of you, Navi."]],
    found: [["navi", "Somebody BURIED it! A monster!"], ["laku", "Small paws. Black hair."]],
    thanks: [["pekka", "My sock! Clever dogs!"], ["laku", "He buried it himself."], ["navi", "That was a security storage."]] },
  { name: "duck", title: "The brave duck", who: "logan", place: "kitchen", item: { place: "groomer", x: 790, y: 184, how: "high" },
    ask: [["logan", "My white duck is gone. Soft. Very brave."], ["navi", "Where did you see it last?"], ["logan", "At the groomer. I was wet. I was weak."], ["laku", "Plush. And drool. Up high."]],
    found: [["navi", "Got it! QUACK!"], ["laku", "Do not eat the witness."]],
    thanks: [["logan", "DUCK! You came back."], ["logan", "I ate while I waited. To stay strong."], ["laku", "Of course you did."]] },
  { name: "blanket", title: "A bed for the winter", who: "hedgehog", place: "yard", item: { place: "forest", x: 2866, how: "dig" },
    ask: [["hedgehog", "Snff. Brrr."], ["laku", "It says the winter is cold."], ["navi", "You speak HEDGEHOG?"], ["laku", "I speak tired."], ["laku", "Something soft lies at the hollow log. In the forest."]],
    found: [["navi", "A small warm blanket!"], ["laku", "Exactly one hedgehog wide."]],
    thanks: [["hedgehog", "Snff!"], ["navi", "What did it say?"], ["laku", "Good night."]] },
  { name: "letter", title: "The lost letter", who: "postman", place: "street", item: { place: "kitchen", x: 960, y: 226, how: "high" },
    ask: [["postman", "I lost a letter. Please do not bark."], ["navi", "SUSPICIOUS. But fine."], ["laku", "Paper and glue. It smells of our kitchen."]],
    found: [["navi", "Evidence! It says... TO LAKU."], ["laku", "To me?"]],
    thanks: [["postman", "But then it has arrived! Read it!"], ["laku", "Dear Laku. How are you?"], ["laku", "Finally. Somebody asks."]] },
  { name: "feather", title: "WHO took it?", who: "owl", place: "forest", item: { place: "street", x: 2560, how: "sniff" },
    ask: [["owl", "WHO took my feather?"], ["navi", "WHO indeed!"], ["laku", "The wind did. It smells of our street."]],
    found: [["laku", "Here. Under the leaves."], ["navi", "I KNEW it was not the pigeon."]],
    thanks: [["owl", "WHO found it?"], ["laku", "A nose."], ["owl", "WHO is a good boy?"], ["navi", "ME! And Laku."]] },
  { name: "glasses", title: "Grandma sees nothing", who: "grandma", place: "street", item: { place: "forest", x: 2480, how: "sniff" },
    ask: [["grandma", "My glasses! I cannot see a thing."], ["laku", "I know the feeling."], ["grandma", "I was in the forest, for the mushrooms."]],
    found: [["laku", "Between two mushrooms. Of course."], ["navi", "I look very CLEVER in these."]],
    thanks: [["grandma", "Thank you, dear children!"], ["grandma", "Oh! You are DOGS!"], ["navi", "We are SECURITY."]] },
];
const CASE_REACH = 74, WAITING_FRAME = 10;
// People who wait for help on the street, and how to name everybody.
const WAITING_PEOPLE = { postman: { x: 1036, height: 226 }, grandma: { x: 1945, height: 206 }, owl: { ...CLEARING.owl, height: 58 } };
const CASE_NAMES = { pekka: "Pekka", logan: "Logan", hedgehog: "the hedgehog", postman: "the postman", owl: "the owl", grandma: "Grandma" };
const CASE_PLACES = { yard: "in the yard", groomer: "at the groomer", forest: "in the forest", kitchen: "in the kitchen", street: "on the street" };

const DRAW_ITEM = {
  sock: (brush, x, y) => drawBlocks(brush, x, y, [["#b9b4c4", -9, -14, 12, 15], ["#b9b4c4", -9, -6, 20, 9], ["#26242b", -8, -13, 10, 13], ["#26242b", -8, -5, 18, 7], ["#45424d", -8, -13, 10, 3], ["#45424d", 7, -5, 3, 7]]),
  duck: (brush, x, y) => brush.drawImage(pictures.duck, snap(x) - 20, snap(y) - 33),
  blanket: (brush, x, y) => drawBlocks(brush, x, y, [["#2a1c26", -15, -13, 30, 15], ["#5b9a8b", -14, -12, 28, 13], ["#e8d9b8", -14, -9, 28, 2], ["#e8d9b8", -14, -4, 28, 2], ["#3f7266", 8, -12, 6, 13]]),
  letter: (brush, x, y) => drawBlocks(brush, x, y, [["#2a1c26", -12, -15, 24, 17], ["#fbf6e6", -11, -14, 22, 15], ["#c9302c", 5, -13, 5, 5], ["#8a8094", -8, -6, 11, 1], ["#8a8094", -8, -3, 8, 1]]),
  feather: (brush, x, y) => drawFeather(brush, x, y - 6),
  glasses: (brush, x, y) => drawBlocks(brush, x, y, [["#d9a520", -14, -9, 12, 10], ["#d9a520", 2, -9, 12, 10], ["#cfe8f0", -12, -7, 8, 6], ["#cfe8f0", 4, -7, 8, 6], ["#d9a520", -2, -6, 4, 2], ["#ffffff", -11, -6, 3, 2], ["#ffffff", 5, -6, 3, 2]]),
};

const caseState = ({ name }) => game.save.cases[name] ?? "new";
const solvedCount = () => CASES.filter((entry) => caseState(entry) === "solved").length;

function setCaseState({ name }, state) {
  game.save.cases[name] = state;
  writeSave();
}

// Everybody who has a case in this place gets a spot to stand on.
function prepareCases() {
  journey.closedCase = null;
  for (const entry of CASES) {
    const { who, item, name } = entry, isOpen = caseState(entry) === "asked";
    const isWaiting = who === "owl" || caseState(entry) !== "solved";
    if (entry.place === journey.placeName && WAITING_PEOPLE[who] && isWaiting) journey.people[who] ??= { y: place.room.floor, ...WAITING_PEOPLE[who] };
    if (isOpen && item.place === journey.placeName && item.how === "dig") hideCaseItem(entry);
  }
}

function hideCaseItem({ name, item }) {
  place.digSpots = [...place.digSpots ?? [], { x: item.x, dirt: "#4a3020", isDug: false, isHidden: true, caseName: name }];
}

function hasSomethingToSay(entry) {
  return ["new", "found"].includes(caseState(entry)) && entry.place === journey.placeName && Boolean(journey.people[entry.who]);
}

function caseNear(dog) {
  if (journey.activity || !dog.onGround || dog.platform) return null;
  return CASES.find((entry) => hasSomethingToSay(entry) && Math.abs(journey.people[entry.who].x - dog.x) < CASE_REACH) ?? null;
}

function talkAboutCase(dog) {
  const entry = caseNear(dog);
  if (!entry) return false;
  const isNew = caseState(entry) === "new";
  setCaseState(entry, isNew ? "asked" : "solved");
  playEffect(isNew ? "goodCall" : "finish", 3);
  talk(isNew ? entry.ask : entry.thanks);
  if (isNew) game.save.openCase = entry.name;
  else journey.closedCase = entry;
  return true;
}

function findCaseItem(entry) {
  setCaseState(entry, "found");
  game.save.openCase = entry.name;
  playEffect("finish");
  const { x, y = place.room.floor - 26 } = entry.item;
  throwBits(x, y, [GOLD, PAPER], 18, 170);
  talk(entry.found);
}

const openItemsHere = (how) => CASES.filter((entry) => caseState(entry) === "asked" && entry.item.place === journey.placeName && entry.item.how === how);

function sniffForCases(dog) {
  if (dog.name !== "laku" || journey.activity) return;
  for (const spot of place.digSpots ?? []) if (spot.caseName && Math.abs(spot.x - dog.x) < SNIFF_REACH) spot.isHidden = false;
  const near = openItemsHere("sniff").find(({ item }) => Math.abs(item.x - dog.x) < 70);
  if (near) findCaseItem(near);
}

// Who has been helped walks away, out of the picture.
function sendHome(who) {
  const { x } = journey.people[who];
  if (who === "hedgehog") Object.assign(yard.hedgehog, { isResting: false, isLeaving: true, facing: -1 });
  if (journey.placeName !== "street") return;
  street.walkers.push({ name: who, x, facing: Math.sign(x - game.leader.x) || 1, distance: 0, wait: 1.2, mood: "happy" });
  delete journey.people[who];
}

function updateCases() {
  if (journey.closedCase && !isTalking()) {
    const count = solvedCount();
    announce(count === CASES.length ? "MASTER DETECTIVES!" : "CASE CLOSED", count === CASES.length ? "Every case is solved. They asked Laku." : `${journey.closedCase.title}  ${count}/${CASES.length}`, 4);
    sendHome(journey.closedCase.who);
    journey.closedCase = null;
  }
  for (const entry of openItemsHere("high")) {
    const { x, y } = entry.item;
    if (Object.values(game.dogs).some((dog) => Math.abs(dog.x - x) < 32 && dog.y > y - 34 && dog.y < y + 40)) findCaseItem(entry);
  }
}

// ---------- words for the panels ----------

function currentCase() {
  const isUnderWay = (entry) => ["asked", "found"].includes(caseState(entry));
  return CASES.find((entry) => entry.name === game.save.openCase && isUnderWay(entry)) ?? CASES.find(isUnderWay) ?? null;
}

function caseGoal() {
  const entry = currentCase();
  if (!entry || journey.activity) return null;
  if (caseState(entry) === "asked") return `Find the ${entry.name} ${CASE_PLACES[entry.item.place]}`;
  return `Bring the ${entry.name} to ${CASE_NAMES[entry.who]}`;
}

function caseMark() {
  const entry = currentCase();
  if (!entry || journey.activity || caseState(entry) !== "found" || entry.place !== journey.placeName) return null;
  const { x, y, height, room = null } = journey.people[entry.who];
  return room === journey.room ? { x, y: y - height - 40 } : null;
}

function caseHint() {
  const entry = caseNear(game.leader);
  if (entry) return { key: "E", text: caseState(entry) === "new" ? `help ${CASE_NAMES[entry.who]}` : `give the ${entry.name}` };
  const spot = digSpotNear(game.leader);
  if (spot?.caseName) return game.leader.name === "navi" ? { key: "E", text: "dig" } : swapHint("navi");
  return null;
}

// ---------- drawing ----------

function drawCases(brush) {
  for (const who of ["postman", "grandma"]) {
    const person = journey.people[who];
    if (journey.placeName !== "street" || !person || journey.activity) continue;
    drawBlocks(brush, person.x, place.room.floor, [["rgba(38, 26, 26, 0.3)", -30, -4, 60, 4]]);
    drawCell(brush, who, WAITING_FRAME, WALKER_CELL, person.x, place.room.floor + 8, Math.sign(game.leader.x - person.x) || 1);
  }
  for (const { name, item } of openItemsHere("high")) {
    DRAW_ITEM[name](brush, item.x, item.y);
    drawSparkle(brush, item.x + 12, item.y - 16, journey.time);
  }
}

// Signs above heads, and the things the dogs carry in the corner. Always sharp, also for Laku.
function drawCaseSigns(camera) {
  const carried = journey.activity ? [] : CASES.filter((entry) => caseState(entry) === "found");
  carried.forEach(({ name }, index) => {
    const left = Math.floor(view.width) - 64 - index * 60;
    drawPanel(left, 9, 56, 47, GOLD);
    screen.save();
    screen.translate(left + 28, 38);
    if (name === "duck") DRAW_ITEM.duck(screen, 0, 10);
    else {
      screen.scale(1.5, 1.5);
      DRAW_ITEM[name](screen, 0, 3);
    }
    screen.restore();
  });
  if (journey.activity || isTalking()) return;
  for (const entry of CASES) {
    if (!hasSomethingToSay(entry)) continue;
    const { x, y, height, room = null } = journey.people[entry.who];
    if (room !== journey.room) continue;
    const left = Math.round(x - camera.x) + (height > 180 ? -44 : 0), top = Math.round(Math.max(62, y - height - 30 - camera.y) + Math.sin(game.time * 4) * 2);
    drawPanel(left - 9, top, 18, 20, GOLD);
    drawText(caseState(entry) === "new" ? "?" : "!", left, top + 6, GOLD, { align: "center" });
  }
}
