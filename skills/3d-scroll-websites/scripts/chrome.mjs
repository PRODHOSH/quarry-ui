// Shared by the browser scripts. Uses the Chrome that is already installed. Set CHROME=/path/to/chrome if it isn't found.
import fs from "node:fs";
import puppeteer from "puppeteer-core";
const places = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"];
const executablePath = places.find((p) => p && fs.existsSync(p));
if (!executablePath) { console.error("Chrome was not found. Set CHROME=/path/to/chrome"); process.exit(1); }
const gpu = ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])];
export const launch = (webgl = true) => puppeteer.launch({ executablePath, headless: true, args: ["--hide-scrollbars", ...(webgl ? gpu : ["--disable-gpu", "--disable-3d-apis"])] });
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** True once the film has faded in. */
export const ready = (page, timeout = 30000) => page.waitForFunction(() => { const c = document.querySelector("canvas[aria-hidden]"); return c && getComputedStyle(c).opacity === "1"; }, { timeout }).then(() => true, () => false);
/** Jumps to a film position from 0 to 1. */
export const jump = (page, p) => page.evaluate((p) => { const t = document.querySelector("main section"); scrollTo({ top: t.offsetTop + p * (t.offsetHeight - innerHeight), behavior: "instant" }); }, p);
