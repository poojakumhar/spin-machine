// Pulls 6 real spins on the LOCAL kiosk (real API and database) and checks they follow the Casino 1 script.
// Refuses any non-localhost URL: pulling adds to the spin history.
// Usage: node scripts/audit_casino1.mjs [http://localhost:3100]
import { chromium } from "playwright";
const BASE = process.argv[2] ?? "http://localhost:3100";
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(BASE)) throw new Error("Local only: pulling spins writes spin history.");
const WANT = [["PARADHINTA", "TIRYANCH", "BULLOCK"], ["PARIGRAH", "TIRYANCH", "DOG"], ["MAAN", "ELEPHANT", "TIRYANCH"],
  ["TIRYANCH", "MONKEY", "CHANCHALTA"], ["LOBH", "MOUSE", "TIRYANCH"], ["TIRYANCH", "SNAKE", "HINSA"]];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
const results = []; p.on("response", async (r) => { if (r.url().endsWith("/api/spin")) results.push((await r.json()).result.map((c) => c.label.toUpperCase())); });
await p.goto(BASE); await p.waitForSelector(".pull span:not(:has-text('…'))"); await p.waitForTimeout(1000);
let ok = true;
for (let k = 0; k < 6; k++) {
  await p.keyboard.press("Space");
  await p.waitForFunction(() => document.querySelector(".pull span").textContent === "SPIN AGAIN", null, { timeout: 20000 });
  await p.waitForTimeout(1200);
  const shown = await p.evaluate(() => [...document.querySelectorAll(".word,.name")].filter((e) => e.closest(".cyl").style.opacity !== "0" && e.closest(".cyl").style.visibility !== "hidden").map((e) => e.textContent.toUpperCase() + " " + getComputedStyle(e).fontSize + " " + getComputedStyle(e).fontWeight));
  const imgs = await p.evaluate(() => [...document.querySelectorAll("img.scene,img.animal")].filter((e) => e.closest(".cyl").style.opacity !== "0" && e.closest(".cyl").style.visibility !== "hidden").map((e) => e.complete && e.naturalWidth > 0));
  const good = JSON.stringify(results[k]) === JSON.stringify(WANT[k]) && WANT[k].every((w) => shown.some((s) => s.startsWith(w + " "))) && imgs.length === 1 && imgs[0];
  ok &&= good;
  console.log(`spin ${k + 1}: ${shown.join(" | ")}  ${good ? "OK" : `MISMATCH (shown ${shown.join(",")}, picture loaded ${imgs})`}`);
  await p.screenshot({ path: `shots/casino1-local-${k + 1}.png` });
  await p.waitForTimeout(1800);
}
console.log("page errors:", errs.length ? errs : "none");
await b.close();
process.exit(ok && !errs.length ? 0 : 1);
