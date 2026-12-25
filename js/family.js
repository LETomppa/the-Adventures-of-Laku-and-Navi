// The people of the house. Tomi and Viivi walk around, Pekka sits, Zhanna cooks with Logan.
const FAMILY = {
  tomi: { title: "Tomi", height: 256, speed: 62, laku: "Hello, old friend.", navi: "Navi! Who is a good boy?", trick: "So clever! Good boy!", bark: "Navi? What is it?" },
  viivi: { title: "Viivi", height: 238, speed: 66, laku: "Laku, you softie.", navi: "Hello, little tornado!", trick: "Look at that! So smart!", bark: "Who is barking here?" },
  pekka: { title: "Pekka", height: 200, laku: "Come, Laku. Let us sit.", navi: "Not the newspaper, Navi.", trick: "Ha! Good dog.", bark: "I am reading, Navi.", secret: "I saw nothing." },
  zhanna: { title: "Zhanna", height: 232, laku: "A mandarin for you, Laku.", navi: "Paws off the table, Navi!", trick: "Clever! Here, some salmon.", bark: "Logan, come here!", snacks: { laku: "mandarin", trick: "salmon" } },
};
const WALKING_GOALS = [330, 520, 660, 950, 1450, 1690, 1880, 2070, 2230];
const FAMILY_REACH = 135;

// Who is already at home stays where he is.
function putFamily(places) {
  const before = journey.familyBefore;
  journey.family = Object.entries(places).map(([name, x], index) => before.find((person) => person.name === name) ?? ({ name, x, y: place.room.floor, height: FAMILY[name].height, facing: index % 2 ? -1 : 1, room: journey.room === null ? null : roomAt(x), doorway: null, presence: 1, goal: x, wait: 1 + index * 2, distance: 0, happyTime: 0, greeted: null }));
  for (const person of journey.family) journey.people[person.name] = person;
}

function updateFamily(seconds) {
  for (const person of journey.family) {
    person.happyTime = Math.max(0, person.happyTime - seconds);
    const close = Object.values(game.dogs).find((dog) => familyNear(dog, 74) === person);
    if (!close) person.greeted = null;
    else if (journey.isRoaming && person.greeted !== close.name && !game.speech && !isTalking() && !journey.activity && !journey.notice) {
      person.greeted = close.name;
      answerDog(person, close, close.name);
    }
    if (isTalking() || person.happyTime > 0 || !FAMILY[person.name].speed) continue;
    person.wait -= seconds;
    if (person.wait > 0) continue;
    // to another room through its door
    const way = person.room === null ? null : ROOM_ENDS.find(({ room, leadsTo }) => room === person.room && Math.sign(leadsTo - room) === Math.sign(roomAt(person.goal) - room));
    const gap = (way?.x ?? person.goal) - person.x, step = FAMILY[person.name].speed * seconds;
    if (Math.abs(gap) > step) {
      person.facing = Math.sign(gap);
      person.x += person.facing * step;
      person.distance += step;
      person.doorway = [way, person.doorway].find((end) => end && Math.abs(end.x - person.x) < 95) ?? null;
      person.presence = person.doorway ? Math.min(1, Math.abs(person.doorway.x - person.x) / 34) : 1;
      continue;
    }
    if (way) {
      const doorway = ROOM_ENDS.find(({ room, leadsTo }) => room === way.leadsTo && leadsTo === way.room);
      Object.assign(person, { room: way.leadsTo, doorway, x: doorway.x, presence: 0 });
      continue;
    }
    // somewhere else, but not where another person is
    const free = WALKING_GOALS.filter((x) => journey.family.every((other) => Math.abs(other.x - x) > 130 && Math.abs(other.goal - x) > 130));
    Object.assign(person, { wait: 3 + Math.random() * 6, goal: free[Math.floor(Math.random() * free.length)] ?? person.goal });
  }
}

function answerDog(person, dog, kind) {
  person.happyTime = 2.2;
  if (FAMILY[person.name].speed) person.facing = Math.sign(dog.x - person.x) || 1;
  sayAloud(person.name, FAMILY[person.name][kind]);
  const snack = FAMILY[person.name].snacks?.[kind];
  if (!snack) return;
  game.finds.push({ kind: snack, x: dog.x + dog.facing * 30, y: dog.y - 90, fall: -160, time: 0, life: 1.3 });
  say("♥", dog.x, dog.y - 76, { colour: "#f08a92", size: 2, life: 1.6 });
}

// Somebody behind a closed door does not notice the dogs.
function familyNear(dog, reach = FAMILY_REACH) {
  return journey.family.filter(({ x, room, presence }) => room === journey.room && presence === 1 && Math.abs(x - dog.x) < reach).sort((first, second) => Math.abs(first.x - dog.x) - Math.abs(second.x - dog.x))[0] ?? null;
}

function showTrickToFamily(dog) {
  const person = familyNear(dog);
  if (!person || isTalking()) return;
  playEffect("treat");
  say("♥", person.x, person.y - 120, { colour: "#f08a92", size: 2 });
  answerDog(person, dog, "trick");
}

function pawHint() {
  const person = familyNear(game.leader, 90);
  return person && game.leader.name === "navi" && !game.speech && !journey.activity ? { key: "1", text: `paw to ${FAMILY[person.name].title}` } : null;
}

// Somebody comes to see why a dog barks.
function barkAtFamily(dog) {
  const person = familyNear(dog, 950);
  if (!person || game.speech || isTalking()) return;
  answerDog(person, dog, "bark");
  const [nearest, farthest] = ROOMS[person.room]?.inside ?? [300, 2250];
  Object.assign(person, { wait: 0, goal: Math.max(nearest, Math.min(farthest, dog.x - Math.sign(dog.x - person.x) * 64)) });
}

// A door opens on both of its sides.
function isPersonAt({ door }) {
  return journey.family.some(({ doorway }) => doorway?.door === door);
}

function drawFamily(brush) {
  for (const { name, x, y, facing, distance, wait, goal, happyTime, room, presence } of journey.family) {
    if (room !== journey.room) continue;
    if (name === "pekka") {
      const hasSock = !journey.isRoaming || game.save.cases.sock === "solved";
      drawCell(brush, name, (happyTime > 0 ? 2 : 0) + (hasSock ? 1 : 0), 150, x, y + 3);
      continue;
    }
    brush.globalAlpha = presence;
    drawBlocks(brush, x, y, [["rgba(38, 10, 10, 0.3)", -26, -1, 54, 4]]);
    const isWalking = FAMILY[name].speed && wait <= 0 && Math.abs(goal - x) > 2 && !isTalking();
    const frame = happyTime > 0 ? 9 : isWalking ? Math.floor(distance / 13) % 8 : name === "zhanna" ? Math.floor(journey.time * 5) % 8 : 8;
    drawCell(brush, name, frame, 130, x + facing * 6, y + 5, facing);
    brush.globalAlpha = 1;
  }
}
