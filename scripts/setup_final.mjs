// Sets up the client's final 21-spin set through the admin API (the same calls the admin page makes):
// uploads the photo cutouts (reference/final), adds the names to their reels, switches off every other item,
// saves the script in the client's order and restarts the sequence at spin 1. Spin history is kept.
// Every spin: left = gati, middle = animal (with its picture when there is one), right = feeling.
// Safe to run again: names already on a reel are reused, not added twice.
// Usage: node --env-file=.env.local scripts/setup_final.mjs <base url>
import { readFileSync } from "node:fs";

const BASE = (process.argv[2] ?? "http://localhost:3100").replace(/\/$/, "");
const PIG = process.argv[3]?.trim() || "ASAKTI";
const USER = process.env.ADMIN_USERNAME, PASS = process.env.ADMIN_PASSWORD;
if (!USER || !PASS) throw new Error("ADMIN_USERNAME / ADMIN_PASSWORD are not set");

// [gati, animal, feeling]. Every gati ends in GATI (DEVGATI is one word). An animal with a picture is [label, cutout file]. Order = the client's list.
const SPINS = [
  ["TIRYANCH GATI", ["ANT", "ant"], "LOBH"],
  ["TIRYANCH GATI", ["SPIDER", "spider"], "PARIGRAH"],
  ["TIRYANCH GATI", ["BIRD", "bird"], "RAAG"],
  ["TIRYANCH GATI", ["CAT", "cat"], "MAYA"],
  ["TIRYANCH GATI", ["MOUSE", "mouse"], "LOBH"],
  ["TIRYANCH GATI", ["BULLOCK", "bullock"], "PARADHINTA"],
  ["TIRYANCH GATI", ["DOG", "dog"], "BHAY"],
  ["NARAK GATI", ["NARKI", "narki"], "BHAY"],
  ["TIRYANCH GATI", ["MONKEY", "monkey"], "CHANCHALTA"],
  ["TIRYANCH GATI", ["ELEPHANT", "elephant-plaque"], "PRIDE"],
  ["TIRYANCH GATI", ["SNAKE", "snake"], "DWESH"],
  ["TIRYANCH GATI", ["HONEYBEE", "honeybee"], "ASAKTI"],
  ["TIRYANCH GATI", ["FISH", "fish"], "BHAY"],
  ["DEVGATI", ["DEV", "dev-nohalo"], "PARIGRAH"],
  ["TIRYANCH GATI", ["LION", "lion"], "PRIDE"],
  ["TIRYANCH GATI", ["DEER", "deer"], "RAAG"],
  ["TIRYANCH GATI", ["BUTTERFLY", "butterfly"], "CHANCHALTA"],
  ["TIRYANCH GATI", ["SCORPION", "scorpion"], "DWESH"],
  ["TIRYANCH GATI", ["PIG", "pig"], PIG],
  ["TIRYANCH GATI", ["TORTOISE", "tortoise"], "BHAY"],
  ["MANUSHYA GATI", ["MANUSHYA", "manushya-cartoon"], "PARIGRAH"],
];

let cookie = "";
async function api(path, opts = {}) {
  const r = await fetch(BASE + path, { ...opts, headers: { ...(opts.headers ?? {}), cookie } });
  const set = r.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${opts.method ?? "GET"} ${path} -> ${r.status} ${JSON.stringify(body)}`);
  return body;
}
const json = (method, body) => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

await api("/api/admin/login", json("POST", { username: USER, password: PASS }));
console.log("signed in to", BASE);

let { items } = await api("/api/admin/items");
const uploaded = {};
async function itemId(reel, entry) {
  const [label, file] = Array.isArray(entry) ? entry : [entry, null];
  const want = label.toUpperCase();
  let it = items.find((i) => i.reel === reel && i.label.trim().toUpperCase() === want);
  let image_url = null;
  if (file) {
    const tag = `final-${file}`;
    image_url = uploaded[file];
    if (!image_url && it?.image_url?.includes(`/${tag}-`)) image_url = it.image_url;   // uploaded on an earlier run
    if (!image_url) {
      const fd = new FormData();
      fd.append("file", new Blob([readFileSync(new URL(`../reference/final/${file}.png`, import.meta.url))], { type: "image/png" }), `${tag}.png`);
      ({ image_url } = await api("/api/admin/upload", { method: "POST", body: fd }));
      console.log("uploaded", file, "->", image_url);
    }
    uploaded[file] = image_url;
  }
  if (!it) {
    ({ item: it } = await api("/api/admin/items", json("POST", { reel, label: want, image_url })));
    items.push(it);
    console.log(`added reel ${reel}: ${want}${image_url ? " (with picture)" : ""}`);
  } else if (!it.active || it.label !== want || (it.image_url ?? null) !== image_url) {
    ({ item: it } = await api(`/api/admin/items/${it.id}`, json("PATCH", { label: want, image_url, active: true })));
    items = items.map((i) => (i.id === it.id ? it : i));
    console.log(`updated reel ${reel}: ${want}`);
  }
  return it.id;
}

const rows = [];
for (const [l, m, r] of SPINS) {
  const note = Array.isArray(m) ? m[0] : m;
  rows.push({ reel1: await itemId(1, l), reel2: await itemId(2, m), reel3: await itemId(3, r), enabled: true, note: note[0] + note.slice(1).toLowerCase() });
}
const keep = new Set(rows.flatMap((r) => [r.reel1, r.reel2, r.reel3]));
for (const it of items.filter((i) => i.active && !keep.has(i.id))) {
  await api(`/api/admin/items/${it.id}`, json("PATCH", { active: false }));
  console.log(`switched off reel ${it.reel}: ${it.label}`);
}
await api("/api/admin/script", json("PUT", { rows }));
await api("/api/admin/reset", json("POST", { action: "position" }));
const s = await api("/api/admin/script");
console.log("script saved:", s.rows.length, "spins; next spin:", s.nextSpin);
