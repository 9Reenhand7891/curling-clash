"use strict";
/* Curling Clash — config.js: Sheet geometry, teams, difficulty, seeded RNG and small helpers. */
/* =====================================================================
   CURLING CLASH — a complete offline curling game.
   No libraries, no images, no network: canvas rendering, a small
   rigid-body simulation (friction, curl, elastic collisions), a
   shot-planning AI, synthesized sound, and full match flow
   (ends, hammer, scoring, extra end, rematch).
   ===================================================================== */

/* ---------------- constants: sheet geometry (logical pixels) ------- */
const W = 1280, H = 620;
const SHEET = { x: 28, y: 64, w: 1224, h: 492 };          // playing surface
const CENTRE_Y = SHEET.y + SHEET.h / 2;                    // 310
const HACK_X = 132;                                        // release point
const HOUSE = { x: 1032, y: CENTRE_Y, r: 150 };            // the rings
const HOG_X = 722;                                         // far hog line
const BACK_X = HOUSE.x + HOUSE.r;                          // back line (1182)
const TEE_X = HOUSE.x;
const STONE_R = 22;
const STONES_PER_END = 4;
const FRICTION = 85;                                       // px / s^2 deceleration
const RESTITUTION = 0.93;                                  // stone-on-stone bounciness
const TEAMS = {
  red:    { key:"red",    label:"Red",    handle:"#e01f36", handleLight:"#ff6b7a", jacket:"#c21830" },
  yellow: { key:"yellow", label:"Yellow", handle:"#f5a623", handleLight:"#ffd94d", jacket:"#d98a06" }
};
const DIFFICULTY = {           // AI aim noise (angle deg / power %) and sweep smarts
  rookie: { angle: 0.85, power: 3.4, label: "Rookie" },
  club:   { angle: 0.45, power: 1.9, label: "Club" },
  skip:   { angle: 0.22, power: 1.0, label: "Skip" }
};

/* ---------------- deterministic RNG (seedable for tests) ----------- */
let rngState = (Math.random() * 0xffffffff) >>> 0;
function rand() {                       // mulberry32
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function gauss(sd) {                    // Box–Muller
  let u = 0, v = 0;
  while (!u) u = rand();
  while (!v) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sd;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

