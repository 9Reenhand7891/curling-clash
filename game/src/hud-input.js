"use strict";
/* Curling Clash — hud-input.js: HUD sync, toasts, and mouse / touch / keyboard input. */
/* ---------------- HUD / controls ----------------------------------- */
function powerWord(p) {
  return p < 34 ? "guard" : p < 43 ? "soft draw" : p < 52 ? "draw" :
         p < 62 ? "firm" : p < 78 ? "takeout" : "PEEL!";
}
function setAim(angle, power, curl) {
  G.aim.angle = clamp(angle, -7, 7);
  G.aim.power = clamp(power, 18, 100);
  G.aim.curl = clamp(curl, -100, 100);
  els.aim.value = G.aim.angle; els.power.value = G.aim.power; els.curl.value = G.aim.curl;
  syncAimLabels();
}
function syncAimLabels() {
  els.aimOut.textContent = G.aim.angle.toFixed(1) + "°";
  els.powerOut.textContent = Math.round(G.aim.power) + "% · " + powerWord(G.aim.power);
  const c = Math.round(G.aim.curl);
  els.curlOut.textContent = (c > 0 ? "+" : "") + c + (c > 4 ? " · bends ↓" : c < -4 ? " · bends ↑" : " · straight");
}
function pips(el, team) {
  const left = G.phase === "menu" ? STONES_PER_END : STONES_PER_END - stonesThrown(team) -
    ((G.phase === "aiming" || G.phase === "aiAiming" || G.phase === "moving") && currentTeam() === team ? 0 : 0);
  el.innerHTML = "";
  for (let i = 0; i < STONES_PER_END; i++) {
    const dot = document.createElement("i");
    if (i < left) dot.className = "left";
    el.appendChild(dot);
  }
}
function updateHud() {
  els.scoreRed.textContent = G.scores.red;
  els.scoreYellow.textContent = G.scores.yellow;
  els.endPill.firstChild.textContent =
    (G.extraEnd ? "EXTRA END" : `END ${Math.min(G.end, G.totalEnds)} / ${G.totalEnds}`) + " ";
  els.hammerNote.textContent = TEAMS[G.hammer].label.toUpperCase() + " HAS HAMMER 🔨";
  const active = (G.phase === "aiming" || G.phase === "aiAiming" || G.phase === "moving") ? currentTeam() : null;
  els.teamRed.classList.toggle("turn", active === "red");
  els.teamYellow.classList.toggle("turn", active === "yellow");
  pips(els.pipsRed, "red"); pips(els.pipsYellow, "yellow");
  const canAim = G.phase === "aiming";
  els.aim.disabled = els.power.disabled = els.curl.disabled = !canAim;
  els.throwBtn.disabled = !canAim;
  els.sweepBtn.disabled = !(G.phase === "moving" && isHumanTurn());
  syncAimLabels();
}
let toastTimer = null;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 3400);
}
function setHint(html) { els.hint.innerHTML = html; }

/* ---------------- input -------------------------------------------- */
function canvasPos(evt) {
  const r = canvas.getBoundingClientRect();
  return { x: (evt.clientX - r.left) / r.width * W, y: (evt.clientY - r.top) / r.height * H };
}
let pointerDown = null;
canvas.addEventListener("pointermove", evt => {
  if (G.phase !== "aiming") return;
  const p = canvasPos(evt);
  if (p.x > HACK_X + 30) {
    const angle = Math.atan2(p.y - CENTRE_Y, p.x - HACK_X) * 180 / Math.PI;
    setAim(clamp(angle, -7, 7), G.aim.power, G.aim.curl);
  }
});
canvas.addEventListener("pointerdown", evt => {
  ensureAudio();
  pointerDown = { x: evt.clientX, y: evt.clientY, t: performance.now(), type: evt.pointerType };
  if (G.phase === "moving" && isHumanTurn()) setSweeping(true);
});
window.addEventListener("pointerup", evt => {
  if (G.phase === "moving") setSweeping(false);
  if (!pointerDown) return;
  const moved = Math.hypot(evt.clientX - pointerDown.x, evt.clientY - pointerDown.y);
  const quick = performance.now() - pointerDown.t < 450;
  const onCanvas = evt.target === canvas;
  // a clean mouse click on the ice throws; touch drags only aim (use THROW)
  if (onCanvas && G.phase === "aiming" && moved < 8 && quick && pointerDown.type === "mouse") throwStone();
  pointerDown = null;
});
function setSweeping(on) {
  G.sweeping = !!on && G.phase === "moving" && isHumanTurn();
  els.sweepBtn.classList.toggle("held", G.sweeping);
}
els.sweepBtn.addEventListener("pointerdown", e => { e.preventDefault(); ensureAudio(); setSweeping(true); });
["pointerup", "pointerleave", "pointercancel"].forEach(ev =>
  els.sweepBtn.addEventListener(ev, () => setSweeping(false)));
els.throwBtn.addEventListener("click", () => { ensureAudio(); throwStone(); });
for (const [el, key] of [[els.aim, "angle"], [els.power, "power"], [els.curl, "curl"]]) {
  el.addEventListener("input", () => { G.aim[key] = parseFloat(el.value); syncAimLabels(); });
}
window.addEventListener("keydown", evt => {
  if (evt.repeat && evt.code !== "Space") {
    // allow held arrows to keep adjusting
    if (!evt.code.startsWith("Arrow")) return;
  }
  const k = evt.code;
  if (k === "Space") {
    evt.preventDefault(); ensureAudio();
    if (G.phase === "aiming") throwStone();
    else if (G.phase === "moving") setSweeping(true);
    else if (G.phase === "menu") startGame("ai");
    else if (G.phase === "endBanner") nextEnd();
  } else if (G.phase === "aiming") {
    if (k === "ArrowLeft") setAim(G.aim.angle - 0.2, G.aim.power, G.aim.curl);
    else if (k === "ArrowRight") setAim(G.aim.angle + 0.2, G.aim.power, G.aim.curl);
    else if (k === "ArrowUp") setAim(G.aim.angle, G.aim.power + 1, G.aim.curl);
    else if (k === "ArrowDown") setAim(G.aim.angle, G.aim.power - 1, G.aim.curl);
    else if (k === "KeyQ") setAim(G.aim.angle, G.aim.power, G.aim.curl - 6);
    else if (k === "KeyE") setAim(G.aim.angle, G.aim.power, G.aim.curl + 6);
    else return;
    evt.preventDefault();
  }
  if (k === "KeyM") toggleMute();
  if (k === "KeyR" && G.phase !== "menu") startGame(G.mode);
  if (k === "Escape" && G.helpOpen) toggleHelp(false);
});
window.addEventListener("keyup", evt => {
  if (evt.code === "Space" && G.phase === "moving") setSweeping(false);
});

/* menu / modal wiring */
function segWire(id, attr, apply) {
  $(id).addEventListener("click", evt => {
    const btn = evt.target.closest("button"); if (!btn) return;
    [...$(id).querySelectorAll("button")].forEach(b => b.classList.toggle("on", b === btn));
    apply(btn.dataset[attr]);
  });
}
segWire("endsSeg", "ends", v => { G.totalEnds = parseInt(v, 10); updateHud(); });
segWire("diffSeg", "diff", v => { G.difficulty = v; });
$("playAiBtn").addEventListener("click", () => { ensureAudio(); startGame("ai"); });
$("play2pBtn").addEventListener("click", () => { ensureAudio(); startGame("2p"); });
$("nextEndBtn").addEventListener("click", nextEnd);
$("rematchBtn").addEventListener("click", () => startGame(G.mode));
$("menuBtn").addEventListener("click", toMenu);
$("restartBtn").addEventListener("click", () => { if (G.phase !== "menu") startGame(G.mode); });
function toggleHelp(force) {
  G.helpOpen = force !== undefined ? force : !G.helpOpen;
  els.help.classList.toggle("hidden", !G.helpOpen);
}
$("helpBtn").addEventListener("click", () => toggleHelp());
$("closeHelpBtn").addEventListener("click", () => toggleHelp(false));
function toggleMute() {
  G.muted = !G.muted;
  $("soundBtn").textContent = G.muted ? "✕" : "♪";
  if (sweepGain) sweepGain.gain.value = 0;
  toast(G.muted ? "Sound off" : "Sound on");
}
$("soundBtn").addEventListener("click", () => { ensureAudio(); toggleMute(); });

