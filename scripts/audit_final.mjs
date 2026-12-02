// Pulls every spin of the final set on the LOCAL kiosk (real API and database) and checks each follows the script.
// Refuses any non-localhost URL: pulling adds to the spin history.
// Usage: node scripts/audit_final.mjs [http://localhost:3100]
import { chromium } from "playwright";
const BASE = process.argv[2] ?? "http://localhost:3100";
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(BASE)) throw new Error("Local only: pulling spins writes spin history.");
// [gati, animal, feeling, has picture]
const WANT = [["TIRYANCH","ANT","LOBH",0],["TIRYANCH","SPIDER","PARIGRAH",0],["TIRYANCH","BIRD","RAAG",0],["TIRYANCH","CAT","MAYA",0],
  ["TIRYANCH","MOUSE","LOBH",1],["TIRYANCH","BULLOCK","PARADHINTA",0],["TIRYANCH","DOG","BHAY",1],["NARAK","NARKI","BHAY",0],
  ["TIRYANCH","MONKEY","CHANCHALTA",1],["TIRYANCH","ELEPHANT","PRIDE",1],["TIRYANCH","SNAKE","DWESH",1],["TIRYANCH","HONEYBEE","ASAKTI",1],
  ["TIRYANCH","FISH","BHAY",1],["DEVGATI","DEV","PARIGRAH",1],["TIRYANCH","LION","PRIDE",0],["TIRYANCH","DEER","RAAG",1],
  ["TIRYANCH","BUTTERFLY","CHANCHALTA",1],["TIRYANCH","SCORPION","DWESH",1],["TIRYANCH","PIG","ASAKTI",1],["TIRYANCH","TORTOISE","BHAY",0],["MANUSHYA GATI","MANUSHYA","PARIGRAH",0]];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
const results = []; p.on("response", async (r) => { if (r.url().endsWith("/api/spin")) results.push((await r.json()).result.map((c) => c.label.toUpperCase())); });
await p.goto(BASE); await p.waitForSelector(".pull span:not(:has-text('…'))"); await p.waitForTimeout(1000);
let ok = true;
for (let k = 0; k < WANT.length; k++) {
  await p.keyboard.press("Space");
  await p.waitForFunction(() => document.querySelector(".pull span").textContent === "SPIN AGAIN", null, { timeout: 20000 });
  await p.waitForTimeout(1200);
  const vis = (e) => e.closest(".cyl").style.opacity !== "0" && e.closest(".cyl").style.visibility !== "hidden";
  const shown = await p.evaluate(`[...document.querySelectorAll(".word,.name")].filter(${vis}).map((e) => e.textContent.toUpperCase() + " " + getComputedStyle(e).fontSize)`);
  const imgs = await p.evaluate(`[...document.querySelectorAll("img.scene,img.animal")].filter(${vis}).map((e) => e.complete && e.naturalWidth > 0)`);
  const [l, m, r, pic] = WANT[k];
  const good = JSON.stringify(results[k]) === JSON.stringify([l, m, r]) && [l, m, r].every((w) => shown.some((s) => s.startsWith(w + " "))) && imgs.length === pic && imgs.every(Boolean);
  ok &&= good;
  console.log(`spin ${k + 1}: ${shown.join(" | ")}${pic ? " +picture" : ""}  ${good ? "OK" : `MISMATCH (got ${results[k]}, pictures ${imgs})`}`);
  await p.screenshot({ path: `shots/final-local-${k + 1}.png` });
  await p.waitForTimeout(1800);
}
console.log("page errors:", errs.length ? errs : "none");
await b.close();
process.exit(ok && !errs.length ? 0 : 1);
