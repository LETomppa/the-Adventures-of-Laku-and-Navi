// All distances are game pixels, all times are seconds.
const ROOM = { width: 1892, height: 400, floor: 352, left: 44, right: 1846 };

// The screen shows at least this much of the room.
const SMALLEST_VIEW = { width: 480, height: 270 };

// Places to stand on. A dog can jump up through them from below.
const PLATFORMS = [
  { left: 316, right: 376, top: 288 },   // laundry basket
  { left: 216, right: 302, top: 218 },   // washing machine
  { left: 510, right: 598, top: 311, depth: 7 },   // pouf
  { left: 450, right: 694, top: 231, depth: 5, isWindowSill: true },
  { left: 744, right: 798, top: 271 },   // left chair
  { left: 800, right: 1040, top: 232, depth: 6 },  // table
  { left: 1042, right: 1096, top: 271 }, // right chair
  { left: 1090, right: 1254, top: 195 }, // shelf
  { left: 1388, right: 1438, top: 271 }, // bar stool
  { left: 1366, right: 1666, top: 212 }, // worktop
];

// The order matches the columns of art/piles.png.
const PILES = [
  { x: 90, dirt: "#86694a" },
  { x: 418, dirt: "#e9e4d8" },
  { x: 706, dirt: "#4a2f1d" },
  { x: 930, dirt: "#3f8f8c" },
  { x: 180, dirt: "#e4e0d3" },
  { x: 1229, dirt: "#8763a3" },
  { x: 1318, dirt: "#c79a63" },
  { x: 1482, dirt: "#c69a5b" },
];
const HIDDEN_TREATS = 5;

// Treats in plain sight, but high up.
const HIGH_TREATS = [
  { x: 272, y: 218 },
  { x: 1204, y: 195 },
  { x: 1530, y: 212 },
];
const TREAT_COUNT = HIDDEN_TREATS + HIGH_TREATS.length;

const WASHING_DRUM = { x: 259, y: 283, radius: 20 };
const PLATE = { x: 1618, y: 206, top: 212 };
const CUPBOARD = { x: 1590, y: 214 };
const POUF_X = 552;
const SLEEPING_PLACE = 990;
const WATCHER_X = 1604;
// Logan brings one when he is called. The duck comes first, once it is found.
const TOYS = [
  { name: "duck", line: "My duck. You may look." },
  { name: "rope", line: "I brought my rope.", blocks: [["#e8dcc0", -13, -6, 26, 5], ["#2f62a8", -8, -6, 5, 5], ["#c9434a", 3, -6, 5, 5], ["#e8dcc0", -17, -9, 4, 11], ["#e8dcc0", 13, -9, 4, 11], ["#fbf6e6", -13, -6, 26, 1]] },
  { name: "ring", line: "I brought my ring.", blocks: [["#d8475a", -5, -18, 10, 4], ["#d8475a", -5, -2, 10, 4], ["#d8475a", -9, -14, 4, 12], ["#d8475a", 5, -14, 4, 12], ["#d8475a", -7, -16, 4, 4], ["#d8475a", 3, -16, 4, 4], ["#d8475a", -7, -4, 4, 4], ["#d8475a", 3, -4, 4, 4], ["#f08a92", -5, -17, 6, 1], ["#f08a92", -8, -13, 1, 6]] },
];
const TOY = { reach: 30, patience: 11, gravity: 900, loganSpeed: 82 };
const WINDOW = { left: 462, right: 683, top: 0, bottom: 224 };
const PIGEON_PERCH = { x: 150, y: 136 }; // measured in the outside picture

const DOGS = {
  laku: {
    title: "LAKU", skill: "SNIFF", start: 330,
    topSpeed: 82, acceleration: 420, braking: 700,
    jumpSpeed: 305, gravity: 900, leapSpeed: 110,
    followStart: 82, followStop: 58,
    sitAfter: 5, sleepAfter: 24,
  },
  navi: {
    title: "NAVI", skill: "DIG", start: 240,
    topSpeed: 190, acceleration: 720, braking: 1150,
    jumpSpeed: 452, gravity: 1100,
    zoomSpeed: 275, zoomAfter: 0.8, runAbove: 105,
    followStart: 62, followStop: 14,
    sitAfter: 7, sleepAfter: Infinity,
  },
};

// Sprite strips: frame width, the row the paws stand on, seconds per frame or pixels walked per frame.
const ANIMATIONS = {
  laku: {
    idle: { width: 96, ground: 71, seconds: 0.32 },
    trot: { width: 96, ground: 71, stride: 4 },
    hop: { width: 96, ground: 71 },
    sniff: { width: 96, ground: 71, seconds: 0.17 },
    bark: { width: 96, ground: 71, seconds: 0.11 },
    sit: { width: 96, ground: 70, seconds: 0.42 },
    sleep: { width: 120, ground: 71, seconds: 0.42 },
    "look-at-you": { width: 96, ground: 70, seconds: 0.32 },
    "sit-looking-at-you": { width: 47, ground: 67, seconds: 0.3 },
  },
  navi: {
    idle: { width: 96, ground: 69, seconds: 0.18 },
    trot: { width: 96, ground: 69, stride: 4.5 },
    run: { width: 96, ground: 69, stride: 16 },
    jump: { width: 96, ground: 69 },
    dig: { width: 96, ground: 69, seconds: 0.07 },
    bark: { width: 96, ground: 69, seconds: 0.055 },
    lick: { width: 96, ground: 69, seconds: 0.12 },
    sit: { width: 96, ground: 68, seconds: 0.22 },
    paw: { width: 96, ground: 68, seconds: 0.13 },
    speak: { width: 96, ground: 68, seconds: 0.05 },
    "leap-lick": { width: 96, ground: 69 },
    guard: { width: 66, ground: 77, seconds: 0.3 },
    "guard-from-behind": { width: 68, ground: 111, seconds: 0.22 },
    "look-at-you": { width: 96, ground: 68, seconds: 0.18 },
    "sit-looking-at-you": { width: 36, ground: 62, seconds: 0.18 },
  },
  logan: {
    "sit-looking-at-you": { width: 58, ground: 98, seconds: 0.26 },
    "guard-from-behind": { width: 102, ground: 141, seconds: 0.3 },
    walk: { width: 108, ground: 88, stride: 9 },
    idle: { width: 108, ground: 88, seconds: 0.26 },
  },
};

const SNIFF_REACH = 430;
const SCENT_SECONDS = 9;
const DIG_SECONDS = 1.1;

// Each trick has its own animation, sound and button of the same name.
const TRICKS = {
  paw: { word: "PAW!", seconds: 1.04 },
  speak: { word: "AWAA AWAA!", seconds: 0.8 },
};

const TICKLE_SECONDS = 7;
const PAY_SECONDS = 0.26;

// The story of chapter 1. Lines are spoken when the goal of the step is reached.
const STORY = [
  { name: "plate", goal: "Check the sausage plate", mark: { x: 1618, y: 196 }, talk: [
    ["navi", "Empty! Licked clean!", "bark"],
    ["logan", "Good morning. I saw nothing."],
    ["navi", "This is a case for SECURITY."],
    ["navi", "I need a nose. I need Laku!"],
  ] },
  { name: "wake", goal: "Wake up Laku", mark: { x: SLEEPING_PLACE, y: 300 }, idle: ["Barking? He is half deaf."], talk: [
    ["navi", "Laku! The sausage is GONE!"],
    ["laku", "I know who did it."],
    ["navi", "WHO?"],
    ["laku", "Nobody ever asks me."],
    ["navi", "I am asking you NOW!"],
    ["laku", "First I sniff. Slowly."],
  ] },
  { name: "sniff", goal: "Laku: sniff near the plate", mark: { x: 1500, y: 290 }, talk: [
    ["laku", "Sausage... and labrador."],
    ["logan", "Laku. Old friend. Say nothing."],
  ] },
  { name: "ask", goal: "Question Logan", mark: { x: WATCHER_X, y: 246 }, talk: [
    ["navi", "What is behind you?"],
    ["logan", "Behind me? A cupboard. Boring."],
    ["navi", "Move, please. SECURITY."],
    ["logan", "I might. For eight treats."],
    ["laku", "I sniff. You dig."],
  ] },
  { name: "treats", goal: "Find 8 treats", idle: ["Some treats are up high.", "Eight. I can count to eight."], talk: [
    ["navi", "Eight treats! Hurry!"],
  ] },
  { name: "pay", goal: "Take the treats to Logan", mark: { x: WATCHER_X, y: 246 }, talk: [
    ["logan", "Delicious. Thank you."],
    ["navi", "Now move!"],
    ["logan", "I said I MIGHT. Now I am full."],
    ["laku", "His ears, Navi. Lick his ears."],
  ] },
  { name: "sneak", goal: "Look behind Logan", mark: { x: 1632, y: 246 }, idle: ["Too full to move.", "Please not the ears."], talk: [
    ["laku", "A sausage string."],
    ["navi", "And a FEATHER!"],
    ["logan", "Birds. Terrible animals."],
    ["navi", "To the window!"],
  ] },
  { name: "window", goal: "Navi: look out of the window", mark: { x: 552, y: 146 }, talk: [
    ["navi", "Yard. Fence. And..."],
    ["navi", "THE PIGEON!", "bark"],
    ["laku", "It was not the pigeon."],
    ["navi", "Case closed!"],
    ["laku", "Nobody ever asks me."],
  ] },
  { name: "done", idle: ["I am NOT guarding anything.", "Sausage? What sausage?", "I am sitting here. Professionally."] },
];
const REFUSALS = ["This spot is taken.", "I do not move. I am a labrador.", "Pushing? How rude."];
const LICKED_LINES = ["Hey! I am on duty.", "That tickles. Do not stop.", "The other ear too, please."];

// Licking an ear up high takes hops.
const LICK_SECONDS = 0.98;
const LICK_HOPS = 2;
const LICK_HOP_HEIGHT = 40;

const EMPTY_FINDS = ["A sock.", "Just crumbs.", "Nothing. Suspicious."];

// Shown one after another when the chapter is over.
const LESSONS = [
  { name: "paw", key: "1", text: "give a paw", dog: "navi" },
  { name: "speak", key: "2", text: "speak", dog: "navi" },
  { name: "nap", key: "↓", text: "take a nap", dog: "laku" },
];

const KEYS = {
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  ArrowUp: "jump", KeyW: "jump", Space: "jump",
  ArrowDown: "down", KeyS: "down",
  KeyE: "skill", KeyF: "voice", KeyR: "lick",
  Digit1: "paw", Digit2: "speak",
  Tab: "swap", KeyQ: "swap",
  Enter: "confirm", Escape: "pause", KeyN: "sound", KeyL: "list", KeyM: "map",
  PadA: "jump", PadX: "skill", PadB: "voice", PadY: "swap", PadL: "lick", PadR: "paw", PadR2: "speak", PadStart: "pause", PadSelect: "map",
  PadUp: "jump", PadDown: "down", PadLeft: "left", PadRight: "right", StickUp: "jump", StickDown: "down", StickLeft: "left", StickRight: "right",
};
// In the order browsers number the buttons.
const PAD_BUTTONS = ["PadA", "PadB", "PadX", "PadY", "PadL", "PadR", null, "PadR2", "PadSelect", "PadStart", null, null, "PadUp", "PadDown", "PadLeft", "PadRight"];

// The photo at the end of each chapter.
const PHOTOS = {
  1: { title: "CHAPTER 1 COMPLETE", caption: "Suspect: the pigeon", next: "Next: Guard duty at the window", button: "chapter 2" },
  2: { title: "CHAPTER 2 COMPLETE", caption: "Suspect: a certain L", next: "Next: Leaves in the yard", button: "next chapter" },
  3: { title: "CHAPTER 3 COMPLETE", caption: "Suspect: the hedgehog", next: "Next: Something with lotion", button: "next chapter" },
  4: { title: "CHAPTER 4 COMPLETE", caption: "Suspect: the shampoo", next: "Next: Hair appointment", button: "next chapter" },
  5: { title: "CHAPTER 5 COMPLETE", caption: "Suspect: a log", next: "Next: Into the forest", button: "next chapter" },
  6: { title: "CHAPTER 6 COMPLETE", caption: "Suspect: Mr. Loga", next: "Next: Home, at last", button: "next chapter" },
  7: { title: "CASE CLOSED", caption: "Guilty: Logan. Forgiven.", next: "Thank you for playing", button: "the end" },
};
const CHAPTER_TITLES = ["THE MISSING SAUSAGE", "GUARD DUTY", "THE YARD", "SHOWER TIME", "THE GROOMER", "THE FOREST", "HOME"];
const LAST_CHAPTER = 7;

// ---------- chapter 2 ----------

// The living room window. Visitors walk along the path between the curtains.
const STREET = { width: 1100, height: 460, floor: 447, guardView: 400, left: 300, right: 800, path: 276, lamp: { x: 724, y: 137 } };
const CROSSING = { x: 550, reach: 46 };
const SEATS = {
  navi: { x: 420, y: 362, height: 106 },
  laku: { x: 556, y: 447, height: 46 },
  logan: { x: 712, y: 362, height: 146 },
};
const PARCEL = { x: 648, y: 448 };
// Navi jumps down here from the window seat.
const LEAP = { speed: 105, rise: 190, gravity: 1100 };

// stride: pixels walked per picture. box: the size of the frame that shows where Navi looks.
const VISITORS = {
  postman: { title: "POSTMAN", isSuspicious: true, width: 72, ground: 96, speed: 56, stride: 7, box: [44, 86] },
  "sneaky-postman": { title: "DISGUISED POSTMAN", isSuspicious: true, width: 72, ground: 96, speed: 56, stride: 7, box: [44, 86] },
  pigeon: { title: "PIGEON", isSuspicious: true, speed: 12, box: [32, 24] },
  "other-dog": { title: "OTHER DOG", isSuspicious: true, width: 48, ground: 40, speed: 62, stride: 4.6, box: [54, 48] },
  grandma: { title: "GRANDMA", width: 72, ground: 96, speed: 40, stride: 3.6, box: [48, 78], shocked: "Oh my!", greeted: "Good boy!" },
  jogger: { title: "JOGGER", width: 72, ground: 96, speed: 100, stride: 12, box: [50, 84], shocked: "Whoa!", greeted: "Hi, Navi!" },
  child: { title: "CHILD", width: 72, ground: 96, speed: 46, stride: 5, box: [36, 62], shocked: "Loud dog!", greeted: "Doggy!" },
};

// every: seconds between visitors at the start and at the end. bus: moments when it passes.
const SHIFTS = [
  { title: "MORNING SHIFT", seconds: 30, every: [3, 2.3], pace: 1, bus: [], light: null,
    cast: ["postman", "grandma", "pigeon", "postman", "grandma"],
    tip: "Barking at the crossing counts double.",
    talk: [
      ["navi", "The pigeon will be back."],
      ["logan", "Guarding is sitting. I am good at sitting."],
      ["navi", "We bark at suspects."],
      ["logan", "And Grandma?"],
      ["navi", "NEVER bark at Grandma. Give her a paw."],
    ] },
  { title: "AFTERNOON SHIFT", seconds: 36, every: [2.5, 1.9], pace: 1.12, bus: [15], light: null,
    cast: ["postman", "other-dog", "grandma", "pigeon", "jogger", "other-dog", "child"],
    tip: "The bus hides the whole street.",
    talk: [
      ["logan", "The other dog is out today."],
      ["navi", "The OTHER DOG. On OUR street!"],
    ] },
  { title: "EVENING SHIFT", seconds: 40, every: [2.2, 1.6], pace: 1.25, bus: [10, 27], light: "#c49aa6",
    cast: ["sneaky-postman", "grandma", "pigeon", "other-dog", "sneaky-postman", "jogger", "grandma", "postman", "child"],
    tip: "Somebody wears a disguise. Look closely.",
    talk: [
      ["logan", "It gets dark. And I get hungry."],
      ["navi", "Two Grandmas? Something is wrong."],
    ] },
];
const ENDLESS_SHIFT = { title: "GUARD DUTY", seconds: Infinity, every: [2.6, 0.95], hardestAfter: 110, pace: 1, bus: [18, 45, 72, 99, 126, 153, 180], light: null,
  cast: SHIFTS[2].cast, tip: "It ends when SECURITY is at zero." };

const RATING = { start: 50, needed: 50, easierBy: 20, caught: 7, atCrossing: 10, greeted: 4, wrongBark: -11, missed: -8, wrongPaw: -5 };
const RANKS = [[90, "HEAD OF SECURITY"], [70, "SENIOR GUARD"], [50, "GUARD"], [0, "TRAINEE"]];
const BARK_PAUSE = 0.38;

// The postman hides behind things in art/street/things.png. A spot is the middle and the upper edge of one.
const FINALE = {
  light: "#8f7fae", courage: 6, stay: [2.1, 1.25],
  spots: [{ x: 372, top: 223 }, { x: 482, top: 236 }, { x: 628, top: 223 }],
  talk: [
    ["navi", "The postman is still out there!"],
    ["logan", "He hides. Watch the street."],
  ],
  won: [
    ["navi", "He runs! We WON!"],
    ["logan", "Very good. Dinner?"],
    ["logan", "Oh. The doorbell.", "doorbell"],
  ],
  parcel: [
    ["navi", "A PARCEL! For L.", "bark"],
    ["logan", "L? I know nobody with an L."],
    ["navi", "We need the nose!"],
  ],
  solved: [
    ["laku", "I was not asleep."],
    ["laku", "Sausage. And labrador."],
    ["navi", "But who is L?"],
    ["logan", "Laku?"],
    ["laku", "I never get any mail."],
    ["logan", "Then... Leaves! L for leaves!"],
    ["navi", "LEAVES! To the YARD!", "bark"],
    ["laku", "Nobody ever asks me."],
  ],
};

// Where places are in art/map.png, made by tools/make_map.py.
// y: the line the dogs walk on. path: pairs of a position in the place and on the map.
const MAP = {
  yard: { y: 43, path: [[40, 8], [700, 29], [2497, 87], [2660, 94]] },
  kitchen: { y: 86, path: [[44, 84], [1806, 175]] },
  house: { y: 86, path: [[118, 185], [711, 219], [801, 229], [1500, 269], [1590, 279], [2360, 326]] },
  street: { y: 129, path: [[40, 178], [158, 187], [495, 239], [900, 334], [2126, 404], [2384, 418], [2690, 448]] },
  groomer: { y: 190, path: [[40, 348], [2180, 448]] },
  forest: { y: 24, path: [[40, 196], [4300, 454]] },
};
