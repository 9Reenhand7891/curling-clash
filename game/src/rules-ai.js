"use strict";
/* Curling Clash — rules-ai.js: End scoring and the AI's shot planning (draw / guard / takeout). */
/* ---------------- scoring ------------------------------------------ */
function houseStones() {
  return G.stones
    .filter(s => s.active && Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.r + STONE_R)
    .map(s => ({ stone: s, d: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
    .sort((a, b) => a.d - b.d);
}
function scoreEnd() {
  const ranked = houseStones();
  if (!ranked.length) return { team: null, points: 0, shot: null };
  const winner = ranked[0].stone.team;
  const bestOther = ranked.find(r => r.stone.team !== winner);
  const limit = bestOther ? bestOther.d : Infinity;
  const points = ranked.filter(r => r.stone.team === winner && r.d < limit).length;
  return { team: winner, points, shot: ranked[0].stone };
}

/* ---------------- AI shot planning --------------------------------- */
/* The AI picks a shot type from the position — draw, guard or takeout —
   then solves for weight and line, compensating for its own curl,
   and adds skill-based noise. It also sweeps its draws. */
function curlDrift(spin, distance) {
  // approximate lateral drift of a draw over `distance` px
  const v = Math.sqrt(2 * FRICTION * distance);
  const t = v / FRICTION;
  return spin * 7.6 * 0.72 * t * t / 2;
}
function planAiShot() {
  const me = currentTeam(), foe = other(me);
  const ranked = houseStones();
  const myLeft = STONES_PER_END - stonesThrown(me);
  const foeShot = ranked.length && ranked[0].stone.team === foe ? ranked[0] : null;
  const myShot = ranked.length && ranked[0].stone.team === me ? ranked[0] : null;
  let type = "draw", target = { x: HOUSE.x, y: HOUSE.y }, extraSpeed = 0;

  if (foeShot && (myLeft <= 2 || rand() < 0.72)) {
    type = "takeout";
    target = { x: foeShot.stone.x, y: foeShot.stone.y };
    extraSpeed = 235;                       // arrive with authority
  } else if (myShot && rand() < 0.62) {
    type = "guard";
    target = { x: myShot.stone.x - 175, y: myShot.stone.y + gauss(14) };
    target.x = clamp(target.x, HOG_X + 55, HOUSE.x - 120);
  } else if (foeShot && rand() < 0.5) {
    type = "draw";                          // draw around / beside theirs
    target = { x: HOUSE.x + gauss(26), y: HOUSE.y + (foeShot.stone.y <= HOUSE.y ? 58 : -58) };
  } else {
    type = "draw";
    target = { x: HOUSE.x + gauss(20), y: HOUSE.y + gauss(20) };
  }

  const spin = (rand() < 0.5 ? -1 : 1) * (type === "takeout" ? 0.12 + rand() * 0.2 : 0.3 + rand() * 0.45);
  const distance = Math.hypot(target.x - HACK_X, target.y - CENTRE_Y);
  const aimY = target.y - curlDrift(spin, distance) * (type === "takeout" ? 0.45 : 1);
  const skill = DIFFICULTY[G.difficulty];
  const angle = Math.atan2(aimY - CENTRE_Y, target.x - HACK_X) * 180 / Math.PI + gauss(skill.angle);
  const arrive = Math.sqrt(2 * FRICTION * distance + extraSpeed * extraSpeed);
  const power = speedToPower(arrive) + gauss(skill.power);
  return {
    type,
    angle: clamp(angle, -7, 7),
    power: clamp(power, 18, 100),
    curl: clamp(spin * 100, -100, 100)
  };
}
function aiWantsSweep() {
  if (!G.thrown || !G.aiPlan || G.phase !== "moving") return false;
  if (G.aiPlan.type === "takeout") return false;
  const s = G.thrown, speed = Math.hypot(s.vx, s.vy);
  if (speed < 60 || s.x > HOUSE.x - 60) return false;
  // sweep in bursts when the projected stop looks short of the house front
  const projectedStop = s.x + (speed * speed) / (2 * FRICTION);
  const burst = Math.sin(G.time * 7) > -0.25;
  return burst && projectedStop < HOUSE.x + 30;
}

