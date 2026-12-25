// All music and effects are made here from simple waves, there are no sound files.
// Every song is 64 notes and 8 bass notes long.
const TUNE = [
  "D5", "", "B4", "G4", "A4", "B4", "", "", "C5", "", "A4", "F#4", "G4", "A4", "", "",
  "B4", "", "G4", "E4", "F#4", "G4", "", "D4", "E4", "G4", "F#4", "A4", "G4", "", "", "",
  "E5", "", "C5", "G4", "A4", "C5", "", "", "D5", "", "B4", "G4", "A4", "B4", "", "",
  "C5", "B4", "A4", "G4", "F#4", "A4", "C5", "F#5", "G5", "", "D5", "B4", "G4", "", "", "",
];
const BASS = ["G2", "D3", "E3", "C3", "C3", "G2", "D3", "G2"];
const SONGS = {
  home: { tune: TUNE, bass: BASS, pace: 1 },
  yard: { pace: 1.05, bass: ["C3", "G2", "A2", "F2", "C3", "G2", "F2", "C3"], tune: [
    "C5", "", "E5", "G5", "E5", "", "C5", "", "D5", "", "B4", "G4", "B4", "", "", "", "A4", "C5", "E5", "", "D5", "C5", "", "", "A4", "", "F4", "A4", "C5", "", "", "",
    "G5", "", "E5", "C5", "E5", "G5", "", "", "D5", "", "G4", "B4", "D5", "", "", "", "F5", "E5", "D5", "C5", "A4", "", "B4", "", "C5", "", "G4", "E4", "C4", "", "", ""] },
  sneak: { pace: 0.92, bass: ["A2", "A2", "D3", "A2", "F2", "E2", "A2", "E2"], tune: [
    "A4", "", "", "C5", "", "", "B4", "", "A4", "", "", "E4", "", "", "", "", "D4", "", "", "F4", "", "", "E4", "", "C4", "", "", "A3", "", "", "", "",
    "F4", "", "", "A4", "", "", "G#4", "", "B4", "", "", "G#4", "", "E4", "", "", "A4", "", "C5", "", "E5", "", "C5", "", "B4", "", "G#4", "", "A4", "", "", ""] },
  waltz: { pace: 1, bass: ["F2", "C3", "D3", "A#2", "F2", "C3", "A#2", "F2"], tune: [
    "F5", "", "A4", "", "C5", "", "A4", "", "E5", "", "G4", "", "C5", "", "", "", "D5", "", "F4", "", "A4", "", "F4", "", "A#4", "", "D5", "", "F5", "", "", "",
    "A5", "G5", "F5", "", "C5", "", "A4", "", "G5", "F5", "E5", "", "C5", "", "", "", "D5", "F5", "A#4", "", "D5", "", "C5", "", "F5", "", "C5", "", "F4", "", "", ""] },
  forest: { pace: 0.8, bass: ["D3", "A2", "A#2", "F2", "G2", "D3", "A2", "D3"], tune: [
    "D4", "", "", "F4", "A4", "", "", "", "G4", "", "E4", "", "C#4", "", "", "", "D4", "", "F4", "", "A#4", "", "A4", "", "F4", "", "", "", "", "", "", "",
    "G4", "", "A#4", "", "D5", "", "", "", "A4", "", "F4", "", "D4", "", "", "", "E4", "", "G4", "", "A4", "", "C#5", "", "D5", "", "A4", "", "D4", "", "", ""] },
  night: { pace: 0.72, bass: ["G2", "E3", "C3", "D3", "G2", "C3", "D3", "G2"], tune: [
    "D4", "", "", "", "G4", "", "B4", "", "E4", "", "", "", "G4", "", "", "", "C5", "", "", "", "B4", "", "A4", "", "F#4", "", "", "", "A4", "", "", "",
    "B4", "", "", "", "D5", "", "B4", "", "C5", "", "", "", "E4", "", "", "", "A4", "", "G4", "", "F#4", "", "A4", "", "G4", "", "", "", "", "", "", ""] },
};
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// the highest pitch each dog hears well
const MUFFLED = 480, CLEAR = 12000;
// everyone hears their own voice better than the rest of the world
const OWN_VOICE_MUFFLED = 2600;

const SOUND_NAME = "laku-and-navi-sound";
const sound = {
  context: null,
  isOn: readSoundChoice(),
  isCalm: true,
  song: SONGS.home,
  nextStep: 0,
  nextStepTime: 0,
};

function noteFrequency(note) {
  const steps = NOTE_NAMES.indexOf(note.slice(0, -1)) + Number(note.slice(-1)) * 12 - 57;
  return 440 * 2 ** (steps / 12);
}

// Browsers only allow sound after a key press or a click.
function startSound() {
  if (sound.context) {
    sound.context.resume();
    return;
  }
  const context = new AudioContext();
  sound.context = context;
  sound.volume = new GainNode(context, { gain: sound.isOn ? 0.5 : 0 });
  sound.hearing = new BiquadFilterNode(context, { type: "lowpass", frequency: MUFFLED });
  sound.voice = new BiquadFilterNode(context, { type: "lowpass", frequency: OWN_VOICE_MUFFLED });
  sound.voice.connect(sound.volume);
  sound.music = new GainNode(context, { gain: 0.2 });
  sound.music.connect(sound.hearing);
  sound.hearing.connect(sound.volume).connect(context.destination);
  sound.noise = new AudioBuffer({ length: context.sampleRate, sampleRate: context.sampleRate });
  const samples = sound.noise.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  sound.barks = Object.fromEntries(Object.entries(BARKS).map(([name, recordings]) => [name, recordings.map(readRecording)]));
  sound.nextStepTime = context.currentTime + 0.1;
}

// Recordings are stored as text, because a page opened from a folder may not read sound files.
function readRecording(text) {
  const bytes = Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
  const samples = Float32Array.from(new Int16Array(bytes.buffer), (sample) => sample / 32768);
  const recording = new AudioBuffer({ length: samples.length, sampleRate: BARK_SAMPLE_RATE });
  recording.copyToChannel(samples, 0);
  return recording;
}

// Never the same recording twice in a row, and never at quite the same pitch.
function playBark(name, { start = 0, volume, output = sound.voice }) {
  const choices = sound.barks[name].filter((recording) => recording !== sound.lastBark);
  sound.lastBark = choices[Math.floor(Math.random() * choices.length)] ?? sound.barks[name][0];
  const bark = new AudioBufferSourceNode(sound.context, { buffer: sound.lastBark, playbackRate: 0.95 + Math.random() * 0.1 });
  bark.connect(new GainNode(sound.context, { gain: volume })).connect(output);
  bark.start(sound.context.currentTime + start);
}

function readSoundChoice() {
  try {
    return localStorage.getItem(SOUND_NAME) !== "off";
  } catch {
    return true;
  }
}

function setSoundOn(isOn) {
  sound.isOn = isOn;
  try {
    localStorage.setItem(SOUND_NAME, isOn ? "on" : "off");
  } catch {
    // private windows may refuse to store anything
  }
  if (sound.context) sound.volume.gain.setTargetAtTime(isOn ? 0.5 : 0, sound.context.currentTime, 0.03);
}

// Laku hears everything muffled and slowly, Navi hears it clear and at double speed.
function setHearing(isCalm) {
  sound.isCalm = isCalm;
  if (!sound.context) return;
  sound.hearing.frequency.setTargetAtTime(isCalm ? MUFFLED : CLEAR, sound.context.currentTime, 0.15);
  sound.voice.frequency.setTargetAtTime(isCalm ? OWN_VOICE_MUFFLED : CLEAR, sound.context.currentTime, 0.02);
}

function setSong(name = "home") {
  if (sound.song === SONGS[name]) return;
  sound.song = SONGS[name];
  sound.nextStep = 0;
}

function playTone({ wave = "square", from, to = from, start = 0, length, volume, output = sound.hearing }) {
  if (!sound.context) return;
  const begin = Math.max(sound.context.currentTime, 0) + start;
  const tone = new OscillatorNode(sound.context, { type: wave, frequency: from });
  const loudness = new GainNode(sound.context, { gain: 0 });
  tone.frequency.setValueAtTime(from, begin);
  tone.frequency.exponentialRampToValueAtTime(to, begin + length);
  loudness.gain.setValueAtTime(0, begin);
  loudness.gain.linearRampToValueAtTime(volume, begin + 0.008);
  loudness.gain.exponentialRampToValueAtTime(0.0008, begin + length);
  tone.connect(loudness).connect(output);
  tone.start(begin);
  tone.stop(begin + length + 0.02);
}

function playNoise({ pitch, start = 0, length, volume }) {
  if (!sound.context) return;
  const begin = sound.context.currentTime + start;
  const noise = new AudioBufferSourceNode(sound.context, { buffer: sound.noise, loop: true });
  const colour = new BiquadFilterNode(sound.context, { type: "bandpass", frequency: pitch, Q: 1.2 });
  const loudness = new GainNode(sound.context, { gain: volume });
  loudness.gain.setValueAtTime(volume, begin);
  loudness.gain.exponentialRampToValueAtTime(0.0008, begin + length);
  noise.connect(colour).connect(loudness).connect(sound.hearing);
  noise.start(begin, Math.random() * 0.5);
  noise.stop(begin + length + 0.02);
}

// A throat that buzzes and a mouth that shapes the buzz into vowels.
// pitch: [moment 0-1, Hz], mouth: [moment 0-1, strongest frequencies of the vowel]
function playVoice({ start = 0, length, volume, pitch, mouth, rasp = 0, breath = 0.2 }) {
  if (!sound.context) return;
  const { context } = sound, begin = context.currentTime + start, end = begin + length;
  const glide = (setting, points, column) => points.forEach((point, index) => {
    if (index) setting.exponentialRampToValueAtTime(point[column], begin + point[0] * length);
    else setting.setValueAtTime(point[column], begin);
  });
  const buzz = new OscillatorNode(context, { type: "sawtooth" });
  const air = new AudioBufferSourceNode(context, { buffer: sound.noise, loop: true });
  const wobble = new OscillatorNode(context, { type: "square", frequency: 34 });
  const throat = new GainNode(context, { gain: 1 - rasp });
  const loudness = new GainNode(context, { gain: 0 });
  glide(buzz.frequency, pitch, 1);
  buzz.connect(throat);
  air.connect(new GainNode(context, { gain: breath })).connect(throat);
  wobble.connect(new GainNode(context, { gain: rasp })).connect(throat.gain);
  for (let vowel = 1; vowel < mouth[0].length; vowel++) {
    const resonance = new BiquadFilterNode(context, { type: "bandpass", Q: 3.5 });
    glide(resonance.frequency, mouth, vowel);
    throat.connect(resonance).connect(new GainNode(context, { gain: 1 / vowel ** 0.7 })).connect(loudness);
  }
  loudness.gain.setValueAtTime(0, begin);
  loudness.gain.linearRampToValueAtTime(volume, begin + 0.012);
  loudness.gain.setValueAtTime(volume, begin + length * 0.6);
  loudness.gain.exponentialRampToValueAtTime(0.0008, end);
  loudness.connect(sound.voice);
  for (const source of [buzz, air, wobble]) {
    source.start(begin);
    source.stop(end + 0.02);
  }
}

// no two barks are exactly alike
function scaledPitch(points) {
  const scale = 0.94 + Math.random() * 0.12;
  return points.map(([moment, frequency]) => [moment, frequency * scale]);
}

const EFFECTS = {
  deepBark() {
    playBark("laku", { volume: 1 });
    EFFECTS.grumble(0.42);
  },
  grumble(start = 0) {
    playVoice({
      start, length: 0.22, volume: 0.6, rasp: 0.45, breath: 0.3, pitch: scaledPitch([[0, 185], [0.4, 170], [1, 125]]),
      mouth: [[0, 380, 900], [0.4, 480, 1050], [1, 330, 800]],
    });
  },
  sharpBark() {
    for (const start of [0, 0.22]) playBark("navi", { start, volume: 0.7 });
  },
  speak() {
    for (const start of [0, 0.4]) playBark("awaa", { start, volume: 0.75 });
  },
  paw() {
    playNoise({ pitch: 700, start: 0.22, length: 0.06, volume: 0.35 });
    ["D5", "G5"].forEach((note, index) => playTone({ from: noteFrequency(note), start: 0.26 + index * 0.09, length: 0.14, volume: 0.1 }));
  },
  farBark() { playBark("logan", { volume: 0.8, output: sound.hearing }); },
  // quiet versions, heard when a dog talks
  lakuMutter() { EFFECTS.grumble(); },
  naviMutter() { playBark("awaa", { volume: 0.22 }); },
  loganMutter() { playBark("logan", { volume: 0.25, output: sound.hearing }); },
  munch() { for (const start of [0, 0.07]) playNoise({ pitch: 1300 - start * 6000, start, length: 0.06, volume: 0.5 }); },
  creak() {
    playTone({ wave: "sawtooth", from: 190, to: 420, length: 0.4, volume: 0.07 });
    playNoise({ pitch: 300, start: 0.38, length: 0.09, volume: 0.6 });
  },
  shutter() {
    for (const start of [0, 0.09]) playNoise({ pitch: 3200, start, length: 0.035, volume: 0.5 });
    EFFECTS.finish();
  },
  jump() { playTone({ from: 260, to: 560, length: 0.13, volume: 0.1 }); },
  hop() { playTone({ wave: "triangle", from: 170, to: 260, length: 0.12, volume: 0.22 }); },
  land() { playNoise({ pitch: 240, length: 0.07, volume: 0.35 }); },
  step() { playNoise({ pitch: 2600, length: 0.025, volume: 0.07 }); },
  sniff() { for (const start of [0, 0.17, 0.34]) playNoise({ pitch: 1500, start, length: 0.1, volume: 0.35 }); },
  dig() { playNoise({ pitch: 900, length: 0.07, volume: 0.3 }); },
  lick() { playTone({ wave: "sine", from: 420, to: 860, length: 0.09, volume: 0.22 }); },
  swap() {
    playTone({ from: 520, length: 0.06, volume: 0.09 });
    playTone({ from: 780, start: 0.06, length: 0.09, volume: 0.09 });
  },
  choose() { playTone({ from: 660, length: 0.05, volume: 0.09 }); },
  nothing() { playTone({ wave: "triangle", from: 240, to: 150, length: 0.25, volume: 0.25 }); },
  treat() {
    ["G5", "B5", "D6"].forEach((note, index) => playTone({ from: noteFrequency(note), start: index * 0.07, length: 0.16, volume: 0.13 }));
  },
  finish() {
    ["G4", "B4", "D5", "G5", "B5", "G5", "B5", "D6"].forEach((note, index) =>
      playTone({ from: noteFrequency(note), start: index * 0.12, length: 0.3, volume: 0.14 }));
  },
  // rises with every good call in a row
  goodCall(streak) {
    const pitch = noteFrequency("G4") * 2 ** (Math.min(streak, 8) * 2 / 12);
    playTone({ from: pitch, length: 0.08, volume: 0.12 });
    playTone({ from: pitch * 1.5, start: 0.07, length: 0.14, volume: 0.12 });
  },
  humanMutter() {
    playVoice({ length: 0.34, volume: 0.3, rasp: 0.1, breath: 0.15, pitch: scaledPitch([[0, 190], [0.4, 235], [1, 170]]),
      mouth: [[0, 420, 1100], [0.4, 640, 1300], [1, 380, 1000]] });
  },
  hedgehogMutter() { for (const start of [0, 0.09, 0.2]) playNoise({ pitch: 3400, start, length: 0.06, volume: 0.3 }); },
  owlMutter() {
    for (const [start, length] of [[0, 0.16], [0.24, 0.42]]) playTone({ wave: "sine", from: 392, to: 340, start, length, volume: 0.3 });
  },
  thunder() {
    playNoise({ pitch: 90, length: 2.2, volume: 1.4 });
    playNoise({ pitch: 200, start: 0.05, length: 0.7, volume: 0.9 });
  },
  snore() { playNoise({ pitch: 260, length: 0.9, volume: 0.35 }); },
  blow() { playNoise({ pitch: 700, length: 0.8, volume: 0.22 }); },
  whistle() { playTone({ wave: "sine", from: 1500, to: 2300, length: 0.3, volume: 0.14 }); },
  splash() {
    playNoise({ pitch: 900, length: 0.3, volume: 0.6 });
    playNoise({ pitch: 2200, start: 0.05, length: 0.35, volume: 0.35 });
  },
  rustle() { for (const start of [0, 0.04, 0.09, 0.15]) playNoise({ pitch: 2600 + start * 9000, start, length: 0.12, volume: 0.4 }); },
  bus() {
    playTone({ wave: "sawtooth", from: 46, to: 74, length: 1.9, volume: 0.2 });
    playNoise({ pitch: 220, length: 1.9, volume: 0.35 });
    playNoise({ pitch: 4200, start: 1.7, length: 0.5, volume: 0.12 });
  },
  doorbell() {
    playTone({ wave: "sine", from: 988, length: 0.7, volume: 0.3 });
    playTone({ wave: "sine", from: 784, start: 0.42, length: 1, volume: 0.3 });
  },
  flutter() { for (let flap = 0; flap < 6; flap++) playNoise({ pitch: 1100, start: flap * 0.07, length: 0.04, volume: 0.25 }); },
};

function playEffect(name, ...options) {
  if (sound.context && sound.isOn) EFFECTS[name](...options);
}

// Called every frame. Notes are planned slightly ahead so the rhythm stays even.
function updateMusic() {
  if (!sound.context || sound.context.state !== "running") return;
  const now = sound.context.currentTime;
  if (sound.nextStepTime < now - 0.3) sound.nextStepTime = now + 0.05;
  while (sound.nextStepTime < now + 0.15) {
    const step = sound.nextStep, start = sound.nextStepTime - now;
    const { tune, bass, pace } = sound.song, length = (sound.isCalm ? 0.34 : 0.17) / pace;
    if (tune[step]) {
      playTone({ wave: sound.isCalm ? "triangle" : "square", from: noteFrequency(tune[step]), start, length: length * 1.8,
        volume: sound.isCalm ? 0.75 : 0.24, output: sound.music });
    }
    if (step % 4 === 0) {
      const root = noteFrequency(bass[step >> 3]);
      playTone({ wave: "triangle", from: step % 8 ? root * 1.5 : root, start, length: length * 3, volume: 0.7, output: sound.music });
    }
    sound.nextStep = (step + 1) % tune.length;
    sound.nextStepTime += length;
  }
}
