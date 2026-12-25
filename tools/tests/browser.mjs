// Opens the game in a hidden Chrome window and presses real keys.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
// GAME_ADDRESS plays the game from a web server instead
const GAME = process.env.GAME_ADDRESS ?? pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "../../index.html")).href;
const SAVE_NAME = "laku-and-navi";
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// save: start from this saved game instead of the beginning
// menuIndex: which line of the menu to choose after that
export async function openGame({ width = 1280, height = 720, save = null, menuIndex = 0 } = {}) {
  let profile, chrome, tab;
  // Chrome picks a free port and writes it in its own folder, so tests never share a window
  for (let launch = 0; launch < 3 && !tab; launch++) {
    profile = mkdtempSync(join(tmpdir(), "game-test-"));
    chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
      "--mute-audio", `--window-size=${width},${height}`, "about:blank"], { stdio: "ignore" });
    for (let attempt = 0; attempt < 100 && !tab; attempt++) {
      await pause(100);
      const portFile = join(profile, "DevToolsActivePort"), port = existsSync(portFile) ? readFileSync(portFile, "utf8").split("\n")[0] : "";
      if (!port) continue;
      const tabs = await fetch(`http://127.0.0.1:${port}/json`).then((answer) => answer.json()).catch(() => []);
      tab = tabs.find(({ type }) => type === "page");
    }
    if (!tab) chrome.kill();
  }
  process.once("exit", () => chrome.kill());
  for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => process.exit(1));
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve) => { socket.onopen = resolve; });
  const waiting = new Map(), errors = [], problems = [];
  let lastId = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message.result);
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description || JSON.stringify(message.params.exceptionDetails).slice(0, 600));
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    waiting.set(++lastId, resolve);
    socket.send(JSON.stringify({ id: lastId, method, params }));
  });
  await send("Runtime.enable");
  await send("Page.enable");
  // drawing at an impossible place shows nothing, so it is reported as an error
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
    let isTold = false;
    for (const name of ["fillRect", "drawImage", "translate"]) {
      const original = CanvasRenderingContext2D.prototype[name];
      CanvasRenderingContext2D.prototype[name] = function (...values) {
        if (!isTold && values.some((value) => Number.isNaN(value) || value === undefined)) {
          isTold = true;
          const { stack } = new Error("drawn at an impossible place: " + name);
          setTimeout(() => { throw new Error(stack); });
        }
        return original.apply(this, values);
      };
    }
  })()` });
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });

  const game = {
    pause, errors, problems, send,
    async read(code) {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description);
      return result.value;
    },
    press: (code) => send("Input.dispatchKeyEvent", { type: "keyDown", code, key: code }),
    release: (code) => send("Input.dispatchKeyEvent", { type: "keyUp", code, key: code }),
    async tap(code, milliseconds = 60) {
      await game.press(code);
      await pause(milliseconds);
      await game.release(code);
    },
    async load() {
      await send("Page.navigate", { url: GAME });
      await game.waitFor("typeof game === 'object' && game.leader !== null");
      await pause(200);
    },
    async waitFor(code, seconds = 10) {
      for (const start = Date.now(); Date.now() - start < seconds * 1000; await pause(40)) {
        if (await game.read(code).catch(() => false)) return true;
      }
      return false;
    },
    // Lets everybody finish talking.
    listen: () => game.waitFor("!isTalking()", 30),
    async playAs(name) {
      if (await game.read("game.leader.name") !== name) await game.tap("Tab");
      await pause(80);
    },
    async walkTo(place, slack = 8, seconds = 25) {
      let heldKey = null;
      for (const start = Date.now(); Date.now() - start < seconds * 1000;) {
        const [position, speed, braking] = await game.read("[game.leader.x, game.leader.speed, game.leader.braking]");
        const distance = place - position, slide = speed * speed / (2 * braking) + Math.abs(speed) * 0.02;
        const key = Math.abs(distance) <= Math.max(slack, slide) ? null : distance > 0 ? "ArrowRight" : "ArrowLeft";
        if (key !== heldKey) {
          if (heldKey) await game.release(heldKey);
          if (key) await game.press(key);
          heldKey = key;
        }
        if (!key && Math.abs(speed) < 3 && Math.abs(distance) <= slack + 6) break;
      }
      if (heldKey) await game.release(heldKey);
    },
    async jump(direction = null, milliseconds = 350) {
      await game.press("Space");
      if (direction) await game.press(direction);
      await pause(milliseconds);
      if (direction) await game.release(direction);
      await game.release("Space");
      await pause(500);
    },
    expect(what, isRight, seen = "") {
      if (!isRight) problems.push(what);
      console.log(`${isRight ? "ok " : "BAD"} ${what}${seen === "" ? "" : `: ${seen}`}`);
    },
    // Pictures are only taken when a folder is given in PICTURES.
    async picture(name) {
      if (!process.env.PICTURES) return;
      mkdirSync(process.env.PICTURES, { recursive: true });
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(process.env.PICTURES, `${name}.png`), Buffer.from(data, "base64"));
    },
    async finish() {
      game.expect("no errors in the game", errors.length === 0, errors.join(" | "));
      const closed = new Promise((resolve) => chrome.once("exit", resolve));
      chrome.kill();
      await closed;
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
      process.exit(problems.length ? 1 : 0);
    },
  };
  await game.load();
  if (save) {
    await game.read(`localStorage.setItem("${SAVE_NAME}", JSON.stringify({ ...newSave(), ...${JSON.stringify(save)} })) ?? 0`);
    await game.load();
    for (let step = 0; step < menuIndex; step++) await game.tap("ArrowDown");
    await game.tap("Enter");
    await game.waitFor("game.mode !== 'title'");
  }
  return game;
}
