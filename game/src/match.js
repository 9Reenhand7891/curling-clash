"use strict";
/* Curling Clash — match.js: Match flow: ends, turns, throwing, banners, particles and confetti. */
/* ---------------- match flow --------------------------------------- */
function startGame(mode) {
  G.mode = mode;
  G.scores = { red: 0, yellow: 0 };
  G.history = [];
  G.end = 1; G.extraEnd = false;
  G.hammer = "red";
  els.menu.classList.add("hidden");
  els.gameOver.classList.add("hidden");
  els.endBanner.classList.add("hidden");
  els.whoRed.textContent = mode === "ai" ? "You" : "Player 1";
  els.whoYellow.textContent = mode === "ai" ? "AI · " + DIFFICULTY[G.difficulty].label : "Player 2";
  toast(mode === "ai" ? "Match on — you are Red. Yellow throws first, you hold the hammer!" :
                        "Two-player match — Red holds the hammer. Yellow throws first!");
  startEnd();
}
function startEnd() {
  G.stones = [];
  G.throwIndex = 0;
  G.thrown = null; G.sweeping = false;
  setupTurn();
  updateHud();
}
function setupTurn() {
  const team = currentTeam();
  G.preview = makeStone(team, HACK_X, CENTRE_Y);
  G.thrown = null; G.sweeping = false;
  if (isHumanTurn()) {
    G.phase = "aiming";
    setAim(-1.1, 46, 30);
    setHint(`<b>${TEAMS[team].label} to throw</b> — stone ${stonesThrown(team) + 1} of ${STONES_PER_END}. ` +
            `Aim with the mouse, set weight &amp; curl, then click the ice or press <b>Space</b>.`);
  } else {
    G.phase = "aiAiming";
    G.aiPlan = planAiShot();
    G.aiFrom = { ...G.aim };
    G.aiTimer = 0;
    setHint(`<b>Yellow (AI) is reading the ice…</b> ${{draw:"drawing to the house",guard:"laying a guard",takeout:"lining up a takeout"}[G.aiPlan.type]}.`);
  }
  updateHud();
}
function throwStone() {
  if (G.phase !== "aiming" && G.phase !== "aiAiming") return;
  ensureAudio();
  const s = G.preview;
  const rad = G.aim.angle * Math.PI / 180, speed = powerToSpeed(G.aim.power);
  s.vx = Math.cos(rad) * speed; s.vy = Math.sin(rad) * speed;
  s.spin = G.aim.curl / 100;
  s.angVel = s.spin * 1.6;
  s.touched = false;
  G.stones.push(s);
  G.thrown = s;
  G.preview = null;
  G.phase = "moving";
  if (isHumanTurn()) {
    setHint(`Stone away! <b>Hold SWEEP</b> (or Space / hold the ice) to sweep — farther and straighter.`);
  } else {
    setHint(`Yellow's stone is travelling…`);
  }
  updateHud();
}
function resolveThrow() {
  const s = G.thrown;
  // hog-line rule: must cross the hog line unless it touched another stone
  if (s && s.active && s.x < HOG_X && !s.touched) {
    s.active = false;
    toast(`Hogged! ${TEAMS[s.team].label}'s stone never crossed the hog line — removed.`);
  } else if (s && !s.active) {
    toast(`${TEAMS[s.team].label}'s stone is out of play.`);
  }
  G.thrown = null; G.sweeping = false;
  G.throwIndex++;
  if (G.throwIndex >= STONES_PER_END * 2) finishEnd();
  else setupTurn();
  updateHud();
}
function finishEnd() {
  const result = scoreEnd();
  G.lastEndResult = result;
  const entry = { red: 0, yellow: 0 };
  if (result.team) {
    entry[result.team] = result.points;
    G.scores[result.team] += result.points;
    G.hammer = other(result.team);        // loser gets the hammer
  } // blank end: hammer stays
  G.history.push(entry);
  G.phase = "endBanner";
  const isFinal = G.end >= G.totalEnds && G.scores.red !== G.scores.yellow;
  els.endBanner.querySelector("#endKicker").textContent =
    (G.extraEnd ? "EXTRA END" : "END " + G.end) + " COMPLETE";
  els.endBanner.querySelector("#endTitle").textContent = result.team
    ? `${TEAMS[result.team].label} scores ${result.points}` : "Blank end — no score";
  els.endBanner.querySelector("#endDetail").textContent =
    `Score: Red ${G.scores.red} — ${G.scores.yellow} Yellow. ` +
    (isFinal ? "That decides the match!" :
      G.end >= G.totalEnds ? "Scores are tied — one extra end will decide it!" :
      `${TEAMS[G.hammer].label} holds the hammer next end and throws last.`);
  els.endBanner.querySelector("#nextEndBtn").textContent = isFinal ? "See final result 🏆" : "Next end →";
  els.endBanner.classList.remove("hidden");
  chime(!!result.team);
  updateHud();
}
function nextEnd() {
  els.endBanner.classList.add("hidden");
  if (G.end >= G.totalEnds && G.scores.red !== G.scores.yellow) { finishMatch(); return; }
  if (G.end >= G.totalEnds) { G.extraEnd = true; G.totalEnds++; toast("Extra end — winner takes the match!"); }
  G.end++;
  startEnd();
}
function finishMatch() {
  G.phase = "gameOver";
  const winner = G.scores.red > G.scores.yellow ? "red" : "yellow";
  const humanWon = G.mode === "2p" || winner === "red";
  $("winnerTitle").textContent = `🏆 ${TEAMS[winner].label} wins ${G.scores[winner]}–${G.scores[other(winner)]}!`;
  $("winnerDetail").textContent = G.mode === "ai"
    ? (winner === "red" ? "You out-curled the AI. The skip's broom is yours." :
                           "The AI takes this one — run it back and steal an end or two.")
    : `${TEAMS[winner].label} takes the bragging rights. Rematch?`;
  let rows = "<tr><th>END</th>" + G.history.map((_, i) => `<th>${i + 1}</th>`).join("") + "<th>TOTAL</th></tr>";
  for (const t of ["red", "yellow"]) {
    rows += `<tr><td style="color:${TEAMS[t].handleLight}">${TEAMS[t].label.toUpperCase()}</td>` +
      G.history.map(h => `<td>${h[t] || "·"}</td>`).join("") +
      `<td>${G.scores[t]}</td></tr>`;
  }
  $("scoreTable").innerHTML = rows;
  els.gameOver.classList.remove("hidden");
  chime(humanWon);
  if (humanWon) spawnConfetti();
  setHint(`Match complete. <b>Rematch</b> for another go, or head back to the menu.`);
  updateHud();
}
function toMenu() {
  G.phase = "menu";
  els.gameOver.classList.add("hidden");
  els.endBanner.classList.add("hidden");
  els.menu.classList.remove("hidden");
  setupDemo();
  setHint(`Pick a mode above to start. <b>Tip:</b> the dotted line is the stone's planned path — collisions will happily ruin the plan.`);
  updateHud();
}
function setupDemo() {
  // a handsome frozen moment behind the menu (also the screenshot)
  G.stones = [];
  const demo = [
    ["red", HOUSE.x - 18, HOUSE.y - 30], ["yellow", HOUSE.x + 44, HOUSE.y + 26],
    ["red", HOUSE.x - 96, HOUSE.y + 62], ["yellow", HOUSE.x - 196, HOUSE.y - 122],
    ["red", HOUSE.x + 8, HOUSE.y + 96], ["yellow", HOG_X + 120, CENTRE_Y - 88]
  ];
  for (const [team, x, y] of demo) G.stones.push(makeStone(team, x, y));
  G.preview = makeStone("red", HACK_X, CENTRE_Y);
  setAim(-1.1, 46, 30);
}

/* ---------------- particles & confetti ----------------------------- */
function spawnSpray(x, y, n) {
  for (let i = 0; i < Math.min(26, n); i++) {
    const a = rand() * Math.PI * 2, v = 26 + rand() * 90;
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 22,
                       life: 0.45 + rand() * 0.4, age: 0, r: 1 + rand() * 2.4 });
  }
}
function spawnConfetti() {
  const colours = ["#ff4757", "#ffc312", "#38d6ff", "#2ed573", "#ffffff"];
  for (let i = 0; i < 170; i++) {
    G.confetti.push({ x: rand() * W, y: -20 - rand() * 260, vx: (rand() - 0.5) * 60,
                      vy: 90 + rand() * 130, rot: rand() * 6.28, vr: (rand() - 0.5) * 9,
                      w: 6 + rand() * 7, h: 4 + rand() * 5, c: colours[i % colours.length] });
  }
}
function stepParticles(dt) {
  for (const p of G.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; }
  G.particles = G.particles.filter(p => p.age < p.life);
  for (const c of G.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; }
  G.confetti = G.confetti.filter(c => c.y < H + 30);
  if (G.sweeping && G.thrown && G.thrown.active && Math.hypot(G.thrown.vx, G.thrown.vy) > 60) {
    spawnSpray(G.thrown.x - 14, G.thrown.y + (rand() < 0.5 ? -16 : 16), 2);
  }
}

