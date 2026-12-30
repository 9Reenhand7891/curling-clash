"use strict";
/* Curling Clash — state.js: Central game state G and DOM handles. */
/* ---------------- game state --------------------------------------- */
const G = {
  phase: "menu",              // menu | aiming | aiAiming | moving | endBanner | gameOver
  mode: "ai",                 // ai | 2p
  difficulty: "club",
  totalEnds: 4,
  end: 1,
  extraEnd: false,
  scores: { red: 0, yellow: 0 },
  history: [],                // [{red, yellow}] per end
  hammer: "red",
  throwIndex: 0,              // 0 .. 2*STONES_PER_END-1 within the end
  stones: [],                 // stones on the ice
  preview: null,              // stone sitting in the hack, about to be thrown
  thrown: null,               // stone currently travelling (for hog/sweep rules)
  aim: { angle: -1.1, power: 46, curl: 30 },
  sweeping: false,
  aiPlan: null, aiTimer: 0, aiFrom: null,
  particles: [],
  confetti: [],
  time: 0,
  lastEndResult: null,
  muted: false,
  helpOpen: false
};
const other = t => (t === "red" ? "yellow" : "red");
function currentTeam() {
  const first = other(G.hammer);
  return G.throwIndex % 2 === 0 ? first : G.hammer;
}
function isHumanTurn() { return G.mode === "2p" || currentTeam() === "red"; }
function stonesThrown(team) {
  let n = 0;
  for (let i = 0; i < G.throwIndex; i++) {
    const first = other(G.hammer);
    if ((i % 2 === 0 ? first : G.hammer) === team) n++;
  }
  return n;
}

/* ---------------- DOM handles -------------------------------------- */
const $ = id => document.getElementById(id);
const canvas = $("game"), ctx = canvas.getContext("2d");
const els = {
  menu: $("menu"), endBanner: $("endBanner"), gameOver: $("gameOver"), help: $("help"),
  toast: $("toast"), hint: $("hint"),
  aim: $("aim"), power: $("power"), curl: $("curl"),
  aimOut: $("aimOut"), powerOut: $("powerOut"), curlOut: $("curlOut"),
  throwBtn: $("throwBtn"), sweepBtn: $("sweepBtn"),
  scoreRed: $("scoreRed"), scoreYellow: $("scoreYellow"),
  pipsRed: $("pipsRed"), pipsYellow: $("pipsYellow"),
  teamRed: $("teamRed"), teamYellow: $("teamYellow"),
  whoRed: $("whoRed"), whoYellow: $("whoYellow"),
  endPill: $("endPill"), hammerNote: $("hammerNote")
};

