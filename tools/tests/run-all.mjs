// Runs the tests side by side, a few at a time, and prints what they found.
import { spawn } from "node:child_process";
import { cpus } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const folder = dirname(fileURLToPath(import.meta.url));
// the longest first
const tests = ["roaming-games patrol", "roaming-games", "roaming doors", "forest dark", "groomer", "yard", "shower", "shower escape", "resume", "resume 1280 720", "home", "house", "family", "edges", "cases sock duck", "cases blanket letter", "cases feather glasses", "roaming activities", "forest", "guard-mistakes", "guard-finale", "chapter-treats", "chapter-end", "guard-evening", "guard-afternoon", "chapter-start", "guard-morning", "menus", "new-game", "controls", "furniture"];
const waiting = [...tests], results = [];
const runTest = (name) => new Promise((resolve) => {
  const [file, ...options] = name.split(" ");
  const run = spawn(process.execPath, [join(folder, `${file}.mjs`), ...options]);
  let output = "";
  run.stdout.on("data", (text) => { output += text; });
  run.stderr.on("data", (text) => { output += text; });
  run.on("exit", (code) => resolve({ name, output, isGood: code === 0 }));
});
const runWaiting = async () => {
  while (waiting.length) results.push(await runTest(waiting.shift()));
};
await Promise.all(Array.from({ length: Math.max(3, cpus().length - 2) }, runWaiting));
for (const { name, output, isGood } of results) console.log(`\n== ${name}: ${isGood ? "good" : "PROBLEMS"}\n${output.trim()}`);
process.exit(results.every(({ isGood }) => isGood) ? 0 : 1);
