"use strict";
/* Curling Clash — main.js: Main loop, high-DPI canvas fitting, and the headless test API (?autotest=1). */
/* ---------------- main loop ---------------------------------------- */
let lastTs = performance.now();
function frame(ts) {
  const dt = clamp((ts - lastTs) / 1000, 0, 1 / 30);
  lastTs = ts;
  if (!G.helpOpen) {
    G.time += dt;
    if (G.phase === "aiAiming") {
      G.aiTimer += dt;
      const t = clamp(G.aiTimer / 1.05, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setAim(lerp(G.aiFrom.angle, G.aiPlan.angle, ease),
             lerp(G.aiFrom.power, G.aiPlan.power, ease),
             lerp(G.aiFrom.curl, G.aiPlan.curl, ease));
      if (t >= 1) throwStone();
    }
    if (G.phase === "moving") {
      if (!isHumanTurn()) G.sweeping = aiWantsSweep();
      stepPhysics(dt);
      if (allStopped()) resolveThrow();
    }
    stepParticles(dt);
    if (sweepGain && audio) {
      const target = (G.sweeping && G.phase === "moving" && !G.muted) ? 0.05 : 0;
      sweepGain.gain.setTargetAtTime(target, audio.currentTime, 0.06);
    }
  }
  render();
  requestAnimationFrame(frame);
}

/* ---------------- high-DPI canvas ---------------------------------- */
function fitCanvas() {
  const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", fitCanvas);
fitCanvas();
setupDemo();
updateHud();
requestAnimationFrame(frame);

/* ---------------- test / debug API --------------------------------- */
/* Exposed so the game can be verified headlessly (and so curious
   players can poke it from the console). ?autotest=1 plays a full
   scripted match synchronously and reports PASS/FAIL on screen. */
function fastForward(maxSeconds) {
  let t = 0;
  while (G.phase === "moving" && t < (maxSeconds || 30)) {
    if (!isHumanTurn()) G.sweeping = aiWantsSweep();
    stepPhysics(1 / 60);
    G.time += 1 / 60; t += 1 / 60;
    if (allStopped()) resolveThrow();
  }
  return t;
}
window.__curling = {
  state: () => ({ phase: G.phase, end: G.end, totalEnds: G.totalEnds,
                  scores: { ...G.scores }, history: G.history.map(h => ({ ...h })),
                  hammer: G.hammer, throwIndex: G.throwIndex,
                  stones: G.stones.filter(s => s.active).map(s => ({ team: s.team, x: Math.round(s.x), y: Math.round(s.y) })) }),
  startGame, setAim, throwStone, fastForward, nextEnd, scoreEnd,
  seed: n => { rngState = n >>> 0; }
};
if (new URLSearchParams(location.search).has("autotest")) {
  const log = [];
  const check = (name, ok) => log.push((ok ? "✓ " : "✗ ") + name);
  try {
    window.__curling.seed(20261231);
    G.totalEnds = 2; G.difficulty = "club";
    startGame("ai");
    check("match starts, Yellow throws first (Red hammer)", G.phase === "aiAiming" && currentTeam() === "yellow");
    let guard = 0, throws = 0;
    while (G.phase !== "gameOver" && guard++ < 80) {
      if (G.phase === "aiAiming") { setAim(G.aiPlan.angle, G.aiPlan.power, G.aiPlan.curl); throwStone(); throws++; fastForward(); }
      else if (G.phase === "aiming") { setAim(-1.1, 46, 30); throwStone(); throws++; fastForward(); }
      else if (G.phase === "endBanner") nextEnd();
      else break;
    }
    check("full 2-end match completes (" + throws + " stones thrown)", G.phase === "gameOver" && throws >= 16);
    check("score history recorded for every end", G.history.length >= 2);
    check("total score equals sum of ends",
      G.scores.red === G.history.reduce((a, h) => a + h.red, 0) &&
      G.scores.yellow === G.history.reduce((a, h) => a + h.yellow, 0));
    // scoring unit check with hand-placed stones
    G.stones = [makeStone("red", HOUSE.x + 10, HOUSE.y), makeStone("red", HOUSE.x - 40, HOUSE.y),
                makeStone("yellow", HOUSE.x + 70, HOUSE.y), makeStone("yellow", 300, CENTRE_Y)];
    const s = scoreEnd();
    check("scoring: 2 reds inside best yellow = 2 points", s.team === "red" && s.points === 2);
    // hog-line check
    startGame("2p");
    setAim(0, 20, 0); throwStone(); fastForward();
    check("weak stone is hogged and removed", G.stones.every(st => !st.active));
    // takeout-weight stone crosses the house
    setAim(0, 85, 0); throwStone();
    let maxX = 0;
    while (G.phase === "moving") { stepPhysics(1 / 60); if (G.thrown) maxX = Math.max(maxX, G.thrown.x); if (allStopped()) resolveThrow(); }
    check("takeout weight reaches/passes the house (maxX=" + Math.round(maxX) + ")", maxX > HOUSE.x);
  } catch (err) {
    log.push("✗ exception: " + err.message);
  }
  const pass = log.every(l => l.startsWith("✓"));
  const badge = document.createElement("div");
  badge.id = "autotestBadge";
  badge.textContent = (pass ? "AUTOTEST PASS — " : "AUTOTEST FAIL — ") + log.join("  ·  ");
  $("stage").appendChild(badge);
  document.title = pass ? "AUTOTEST PASS" : "AUTOTEST FAIL";
  console.log(badge.textContent);
}
