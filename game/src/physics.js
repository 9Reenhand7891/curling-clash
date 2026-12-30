"use strict";
/* Curling Clash — physics.js: Stone motion: friction, curl, sweeping, collisions, aim prediction. */
/* ---------------- stones & physics --------------------------------- */
let stoneSeq = 0;
function makeStone(team, x, y) {
  return { id: ++stoneSeq, team, x, y, vx: 0, vy: 0, spin: 0, angle: rand() * 6.28,
           angVel: 0, active: true, touched: false, trail: [] };
}
function powerToSpeed(power) { return 180 + (power / 100) * 460; }   // px/s
function speedToPower(speed) { return clamp(((speed - 180) / 460) * 100, 18, 100); }

/* One fixed physics step. Curl is a lateral acceleration that grows
   as the stone slows (the classic late bend); sweeping cuts friction
   and straightens the line, exactly like the real thing. */
function stepStone(s, dt, sweepingThis) {
  const speed = Math.hypot(s.vx, s.vy);
  if (speed <= 0) return;
  const ux = s.vx / speed, uy = s.vy / speed;
  const late = clamp(1.25 - speed / 520, 0.35, 1.05);
  const curlAccel = s.spin * 7.6 * late * (sweepingThis ? 0.32 : 1);
  s.vx += -uy * curlAccel * dt;
  s.vy += ux * curlAccel * dt;
  const friction = FRICTION * (sweepingThis ? 0.52 : 1);
  const newSpeed = Math.max(0, Math.hypot(s.vx, s.vy) - friction * dt);
  if (newSpeed === 0) { s.vx = 0; s.vy = 0; return; }
  const scale = newSpeed / Math.hypot(s.vx, s.vy);
  s.vx *= scale; s.vy *= scale;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.angle += s.angVel * dt;
  s.angVel *= Math.pow(0.4, dt);
}
function isSweepingStone(s) {
  return G.sweeping && s === G.thrown && s.x < TEE_X && Math.hypot(s.vx, s.vy) > 30;
}
function stepPhysics(dt) {
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of G.stones) if (s.active) stepStone(s, h, isSweepingStone(s));
    // elastic collisions between equal-mass stones
    for (let i = 0; i < G.stones.length; i++) {
      const a = G.stones[i]; if (!a.active) continue;
      for (let j = i + 1; j < G.stones.length; j++) {
        const b = G.stones[j]; if (!b.active) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy, min = STONE_R * 2;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rvn < 0) {
          const impulse = -(1 + RESTITUTION) * rvn / 2;
          a.vx -= impulse * nx; a.vy -= impulse * ny;
          b.vx += impulse * nx; b.vy += impulse * ny;
          // a little spin transfer so stones visibly react
          const tangent = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
          a.angVel += tangent * 0.004; b.angVel -= tangent * 0.004;
          a.touched = b.touched = true;
          if (Math.abs(rvn) > 26) {
            clack(clamp(Math.abs(rvn) / 420, 0.05, 0.6));
            spawnSpray((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(rvn) / 28);
          }
        } else { a.touched = b.touched = true; }
      }
    }
    // out of play: off the side, or fully past the back line
    for (const s of G.stones) {
      if (!s.active) continue;
      if (s.y < SHEET.y + 4 || s.y > SHEET.y + SHEET.h - 4 || s.x - STONE_R > BACK_X) {
        s.active = false; s.vx = s.vy = 0;
        spawnSpray(s.x, clamp(s.y, SHEET.y + 10, SHEET.y + SHEET.h - 10), 8);
      }
    }
  }
  // trails for moving stones
  for (const s of G.stones) {
    if (s.active && Math.hypot(s.vx, s.vy) > 40) {
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 26) s.trail.shift();
    } else if (s.trail.length) s.trail.shift();
  }
}
function allStopped() {
  return G.stones.every(s => !s.active || (s.vx === 0 && s.vy === 0));
}

/* Predicted path for the aim guide: same integrator, no collisions,
   stopping early if it would meet a stone. */
function predictPath() {
  const pts = [];
  const ghost = makeStone(currentTeam(), HACK_X, CENTRE_Y);
  const rad = G.aim.angle * Math.PI / 180, speed = powerToSpeed(G.aim.power);
  ghost.vx = Math.cos(rad) * speed; ghost.vy = Math.sin(rad) * speed;
  ghost.spin = G.aim.curl / 100;
  let hit = null;
  for (let t = 0; t < 9; t += 1 / 60) {
    stepStone(ghost, 1 / 60, false);
    if (Math.round(t * 60) % 9 === 0) pts.push({ x: ghost.x, y: ghost.y });
    for (const s of G.stones) {
      if (s.active && dist2(ghost.x, ghost.y, s.x, s.y) < (STONE_R * 2) ** 2) { hit = s; break; }
    }
    if (hit || (ghost.vx === 0 && ghost.vy === 0)) break;
    if (ghost.y < SHEET.y || ghost.y > SHEET.y + SHEET.h || ghost.x > BACK_X + STONE_R) break;
  }
  return { pts, end: { x: ghost.x, y: ghost.y }, hit };
}

