"use strict";
/* Curling Clash — render.js: All canvas rendering: arena, ice sheet, stones, curlers, aim guide. */
/* ---------------- rendering ---------------------------------------- */
// pre-rendered ice texture: streaks + pebble, deterministic
const iceCanvas = document.createElement("canvas");
iceCanvas.width = W; iceCanvas.height = H;
(function paintIce() {
  const c = iceCanvas.getContext("2d");
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  // base: cool vertical falloff with a brighter centre lane
  const grad = c.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.h);
  grad.addColorStop(0, "#f2faff"); grad.addColorStop(0.32, "#e2f2ff");
  grad.addColorStop(0.55, "#d3ebff"); grad.addColorStop(1, "#b7dbf8");
  c.fillStyle = grad;
  c.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  const lane = c.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  lane.addColorStop(0, "rgba(120,175,230,.16)"); lane.addColorStop(0.45, "rgba(255,255,255,.10)");
  lane.addColorStop(0.8, "rgba(255,255,255,.16)"); lane.addColorStop(1, "rgba(110,165,225,.18)");
  c.fillStyle = lane;
  c.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  // broad pools of arena light lying on the ice
  for (const [lx, ly, lr, la] of [[330, 210, 420, .16], [760, 430, 480, .13], [1040, 250, 380, .2], [560, 130, 300, .1]]) {
    const pool = c.createRadialGradient(lx, ly, 0, lx, ly, lr);
    pool.addColorStop(0, `rgba(255,255,255,${la})`); pool.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = pool;
    c.save(); c.translate(lx, ly); c.scale(1, 0.42); c.translate(-lx, -ly);
    c.beginPath(); c.arc(lx, ly, lr, 0, 6.29); c.fill(); c.restore();
  }
  // frosty patches: soft, cloudy, slightly blue
  for (let i = 0; i < 46; i++) {
    const fx = SHEET.x + rnd() * SHEET.w, fy = SHEET.y + rnd() * SHEET.h, fr = 40 + rnd() * 130;
    const frost = c.createRadialGradient(fx, fy, 0, fx, fy, fr);
    const tone = rnd() < 0.6 ? "255,255,255" : "165,205,245";
    frost.addColorStop(0, `rgba(${tone},${0.05 + rnd() * 0.09})`);
    frost.addColorStop(1, `rgba(${tone},0)`);
    c.fillStyle = frost;
    c.save(); c.translate(fx, fy); c.scale(1, 0.38 + rnd() * 0.3); c.translate(-fx, -fy);
    c.beginPath(); c.arc(fx, fy, fr, 0, 6.29); c.fill(); c.restore();
  }
  // long skate / broom streaks, each with a faint blue shadow twin
  for (let i = 0; i < 150; i++) {
    const y = SHEET.y + rnd() * SHEET.h, x = SHEET.x + rnd() * SHEET.w * 0.6;
    const len = 180 + rnd() * 560, dy = (rnd() - 0.5) * 26, w = 1 + rnd() * 5;
    c.strokeStyle = `rgba(110,165,220,${0.05 + rnd() * 0.09})`; c.lineWidth = w;
    c.beginPath(); c.moveTo(x, y + 2.5); c.lineTo(x + len, y + dy + 2.5); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${0.07 + rnd() * 0.15})`;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + dy); c.stroke();
  }
  // fine scratch lines catching the light
  for (let i = 0; i < 220; i++) {
    const y = SHEET.y + rnd() * SHEET.h, x = SHEET.x + rnd() * SHEET.w;
    c.strokeStyle = `rgba(255,255,255,${0.1 + rnd() * 0.22})`; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 24 + rnd() * 90, y + (rnd() - 0.5) * 7); c.stroke();
  }
  // pebbled ice: three layers — shadow grain, body, sparkle
  for (let i = 0; i < 3400; i++) {
    const x = SHEET.x + rnd() * SHEET.w, y = SHEET.y + rnd() * SHEET.h, r = 0.6 + rnd() * 1.6;
    c.fillStyle = "rgba(105,160,215,.30)";
    c.beginPath(); c.arc(x, y + r * 0.55, r, 0, 6.29); c.fill();
    c.fillStyle = rnd() < 0.55 ? "rgba(255,255,255,.62)" : "rgba(150,195,238,.42)";
    c.beginPath(); c.arc(x, y, r, 0, 6.29); c.fill();
  }
  for (let i = 0; i < 420; i++) {           // glints
    const x = SHEET.x + rnd() * SHEET.w, y = SHEET.y + rnd() * SHEET.h;
    c.fillStyle = `rgba(255,255,255,${0.5 + rnd() * 0.5})`;
    c.beginPath(); c.arc(x, y, 0.55 + rnd() * 0.8, 0, 6.29); c.fill();
  }
  // two diagonal sheen bands, like light raking across the sheet
  for (const [a, b, alpha] of [[0.3, 0.47, .2], [0.66, 0.76, .11]]) {
    const sheen = c.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
    sheen.addColorStop(Math.max(0, a - 0.09), "rgba(255,255,255,0)");
    sheen.addColorStop(a, `rgba(255,255,255,${alpha})`);
    sheen.addColorStop(b, "rgba(255,255,255,0)");
    c.fillStyle = sheen;
    c.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  }
  // gentle darkening toward the sheet edges for depth
  const vig = c.createRadialGradient(W / 2, CENTRE_Y, SHEET.h * 0.42, W / 2, CENTRE_Y, SHEET.w * 0.62);
  vig.addColorStop(0, "rgba(30,80,140,0)"); vig.addColorStop(1, "rgba(30,80,140,.16)");
  c.fillStyle = vig;
  c.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
})();

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function drawArena() {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0a1f42"); bg.addColorStop(0.42, "#14335f");
  bg.addColorStop(0.62, "#102a52"); bg.addColorStop(1, "#071830");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // spotlight cones washing down from the rafters
  for (const sx of [240, 640, 1040]) {
    const cone = ctx.createLinearGradient(sx, 0, sx, SHEET.y + SHEET.h);
    cone.addColorStop(0, "rgba(190,228,255,.20)"); cone.addColorStop(1, "rgba(190,228,255,0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(sx - 26, 0); ctx.lineTo(sx + 26, 0);
    ctx.lineTo(sx + 300, SHEET.y + SHEET.h); ctx.lineTo(sx - 300, SHEET.y + SHEET.h);
    ctx.closePath(); ctx.fill();
    const lamp = ctx.createRadialGradient(sx, 2, 0, sx, 2, 90);
    lamp.addColorStop(0, "rgba(255,255,255,.75)"); lamp.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = lamp;
    ctx.beginPath(); ctx.arc(sx, 2, 90, 0, 6.29); ctx.fill();
  }
  // crowd in the dark stands: rows with depth, a few phone lights twinkling
  let seed = 987654;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const crowdColours = ["#7fb2e8", "#e8b4b8", "#f2d492", "#a8d8c8", "#c9c2e8", "#eef4ff", "#f0a8a0"];
  for (let i = 0; i < 640; i++) {
    const top = rnd() < 0.5;
    const depth = rnd();                                   // 0 = far row, 1 = front row
    const x = rnd() * W;
    const y = top ? 4 + depth * 42 : H - 46 + depth * 42;
    ctx.fillStyle = crowdColours[(rnd() * crowdColours.length) | 0];
    ctx.globalAlpha = 0.16 + depth * 0.5 + rnd() * 0.18;
    ctx.beginPath(); ctx.arc(x, y, 1.7 + depth * 2.6 + rnd() * 1.2, 0, 6.29); ctx.fill();
    if (rnd() < 0.035) {                                   // phone light
      const tw = 0.55 + 0.45 * Math.sin(G.time * 3 + i * 1.7);
      ctx.globalAlpha = tw;
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(255,255,255,.9)"; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(x, y - 3, 1.5, 0, 6.29); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  ctx.globalAlpha = 1;
  // advertising boards with a lit top edge and cyan glow strip
  for (const by of [SHEET.y - 15, SHEET.y + SHEET.h + 1]) {
    const board = ctx.createLinearGradient(0, by, 0, by + 14);
    board.addColorStop(0, "#0d2c56"); board.addColorStop(0.5, "#08203f"); board.addColorStop(1, "#051831");
    ctx.fillStyle = board; ctx.fillRect(0, by, W, 14);
    ctx.fillStyle = "rgba(190,228,255,.5)"; ctx.fillRect(0, by, W, 1);
    ctx.fillStyle = "rgba(56,214,255,.55)"; ctx.fillRect(0, by + 13, W, 1);
  }
  ctx.fillStyle = "rgba(175,220,255,.88)";
  ctx.font = "900 10px system-ui, sans-serif"; ctx.textAlign = "center";
  try { ctx.letterSpacing = "3px"; } catch (e) { /* older canvas */ }
  const words = "CURLING CLASH  ·  ICE  ·  ANGLES  ·  NERVE  ·  SWEEP HARD  ·  ";
  ctx.fillText(words.repeat(3), W / 2, SHEET.y - 4.5);
  ctx.fillText(words.repeat(3), W / 2, SHEET.y + SHEET.h + 11);
  try { ctx.letterSpacing = "0px"; } catch (e) { /* older canvas */ }
}
function drawSheet() {
  // sheet shadow, icy glow and border
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 38; ctx.shadowOffsetY = 12;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 20);
  ctx.fillStyle = "#dcefff"; ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 20); ctx.clip();
  ctx.drawImage(iceCanvas, 0, 0);

  // house rings (12ft blue, 8ft white, 4ft red, button), painted under the ice:
  // radial light falloff, a darker rim where each ring meets the next, top gloss
  const rings = [
    [HOUSE.r, "#4a9be0", "#2f7fd1", "#1d5fa8"],
    [104, "#ffffff", "#f2f8ff", "#cfdff2"],
    [60, "#f0526a", "#e63950", "#b81e38"],
    [24, "#ffffff", "#f2f8ff", "#cfdff2"]
  ];
  for (const [r, hi, mid, lo] of rings) {
    const g = ctx.createRadialGradient(HOUSE.x - r * 0.35, HOUSE.y - r * 0.4, r * 0.1, HOUSE.x, HOUSE.y, r);
    g.addColorStop(0, hi); g.addColorStop(0.62, mid); g.addColorStop(1, lo);
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 6.29);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(16,52,96,.4)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r - 2.2, Math.PI * 1.05, Math.PI * 1.75);
    ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2.4; ctx.stroke();
  }
  const button = ctx.createRadialGradient(HOUSE.x - 2, HOUSE.y - 2, 0, HOUSE.x, HOUSE.y, 6);
  button.addColorStop(0, "#3d6ea8"); button.addColorStop(1, "#0e2c50");
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5.5, 0, 6.29);
  ctx.fillStyle = button; ctx.fill();

  // lines: soft under-glow, then a crisp core
  const line = (x, colour, dash, width) => {
    ctx.save();
    ctx.strokeStyle = colour; ctx.setLineDash(dash || []);
    ctx.lineWidth = (width || 3) + 4; ctx.globalAlpha = 0.22;
    ctx.beginPath(); ctx.moveTo(x, SHEET.y + 6); ctx.lineTo(x, SHEET.y + SHEET.h - 6); ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = width || 3;
    ctx.beginPath(); ctx.moveTo(x, SHEET.y + 6); ctx.lineTo(x, SHEET.y + SHEET.h - 6); ctx.stroke();
    ctx.restore();
  };
  line(HOG_X, "rgba(224,38,64,.92)");                 // hog line
  line(BACK_X, "rgba(18,58,102,.7)");                 // back line
  line(TEE_X, "rgba(18,58,102,.38)", [10, 8], 2.5);   // tee line
  line(HACK_X, "rgba(18,58,102,.38)", [10, 8], 2.5);
  ctx.save();                                          // centre line
  ctx.strokeStyle = "rgba(18,58,102,.32)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(SHEET.x + 8, CENTRE_Y); ctx.lineTo(SHEET.x + SHEET.w - 8, CENTRE_Y); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(SHEET.x + 8, CENTRE_Y + 2); ctx.lineTo(SHEET.x + SHEET.w - 8, CENTRE_Y + 2); ctx.stroke();
  ctx.restore();
  // side lines with a bright inner edge
  ctx.strokeStyle = "rgba(47,127,209,.6)"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(SHEET.x + 6, SHEET.y + 6); ctx.lineTo(SHEET.x + SHEET.w - 6, SHEET.y + 6);
  ctx.moveTo(SHEET.x + 6, SHEET.y + SHEET.h - 6); ctx.lineTo(SHEET.x + SHEET.w - 6, SHEET.y + SHEET.h - 6);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(SHEET.x + 6, SHEET.y + 9.5); ctx.lineTo(SHEET.x + SHEET.w - 6, SHEET.y + 9.5);
  ctx.moveTo(SHEET.x + 6, SHEET.y + SHEET.h - 9.5); ctx.lineTo(SHEET.x + SHEET.w - 6, SHEET.y + SHEET.h - 9.5);
  ctx.stroke();
  // hack (starting footholds): bevelled rubber blocks with drop shadows
  for (const hy of [CENTRE_Y - 34, CENTRE_Y + 8]) {
    ctx.save();
    ctx.shadowColor = "rgba(16,48,88,.45)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    const hack = ctx.createLinearGradient(HACK_X - 26, hy, HACK_X - 14, hy + 26);
    hack.addColorStop(0, "#3d648f"); hack.addColorStop(0.5, "#274b73"); hack.addColorStop(1, "#162f4d");
    ctx.fillStyle = hack;
    roundRect(ctx, HACK_X - 26, hy, 12, 26, 4); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.4)";
    roundRect(ctx, HACK_X - 25, hy + 1.5, 10, 3, 1.5); ctx.fill();
  }
  // labels on frosted pills so they stay readable over the ice
  ctx.font = "900 11px system-ui, sans-serif"; ctx.textAlign = "center";
  try { ctx.letterSpacing = "2px"; } catch (e) { /* older canvas */ }
  const label = (text, x, y) => {
    const w = ctx.measureText(text).width + 20;
    ctx.fillStyle = "rgba(240,249,255,.55)";
    roundRect(ctx, x - w / 2, y - 13, w, 19, 9.5); ctx.fill();
    ctx.strokeStyle = "rgba(47,127,209,.35)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "rgba(14,48,88,.78)";
    ctx.fillText(text, x, y + 1);
  };
  label("HOG LINE", HOG_X, SHEET.y + 26);
  label("BACK LINE", BACK_X, SHEET.y + 26);
  label("THE HOUSE", HOUSE.x, HOUSE.y + HOUSE.r + 28);
  label("HACK", HACK_X, CENTRE_Y + 74);
  try { ctx.letterSpacing = "0px"; } catch (e) { /* older canvas */ }
  ctx.restore();
  // crisp rim light around the whole sheet
  ctx.save();
  roundRect(ctx, SHEET.x + 0.75, SHEET.y + 0.75, SHEET.w - 1.5, SHEET.h - 1.5, 20);
  ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 1.5; ctx.stroke();
  roundRect(ctx, SHEET.x + 3, SHEET.y + 3, SHEET.w - 6, SHEET.h - 6, 17);
  ctx.strokeStyle = "rgba(120,180,235,.28)"; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}
function drawStone(s, ghost) {
  const team = TEAMS[s.team];
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.92;
  // layered contact shadow + a soft reflection smear on the ice
  const shadow = ctx.createRadialGradient(s.x + 5, s.y + 10, 2, s.x + 5, s.y + 10, STONE_R * 1.35);
  shadow.addColorStop(0, "rgba(13,42,78,.42)"); shadow.addColorStop(0.65, "rgba(13,42,78,.2)");
  shadow.addColorStop(1, "rgba(13,42,78,0)");
  ctx.save(); ctx.translate(s.x + 5, s.y + 10); ctx.scale(1, 0.62); ctx.translate(-(s.x + 5), -(s.y + 10));
  ctx.beginPath(); ctx.arc(s.x + 5, s.y + 10, STONE_R * 1.35, 0, 6.29);
  ctx.fillStyle = shadow; ctx.fill(); ctx.restore();
  const refl = ctx.createLinearGradient(0, s.y + STONE_R * 0.4, 0, s.y + STONE_R * 2.1);
  refl.addColorStop(0, "rgba(90,140,195,.20)"); refl.addColorStop(1, "rgba(90,140,195,0)");
  ctx.fillStyle = refl;
  ctx.beginPath();
  ctx.ellipse(s.x, s.y + STONE_R * 1.15, STONE_R * 0.82, STONE_R * 0.95, 0, 0, 6.29);
  ctx.fill();
  // granite body with a polished bevel
  const body = ctx.createRadialGradient(s.x - 9, s.y - 10, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, "#ffffff"); body.addColorStop(0.38, "#d3e0ee");
  body.addColorStop(0.68, "#93a9c0"); body.addColorStop(0.9, "#5d748e"); body.addColorStop(1, "#41576f");
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 6.29);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = "rgba(20,42,70,.6)"; ctx.lineWidth = 1.6; ctx.stroke();
  // granite speckle, deterministic per stone so it does not shimmer
  ctx.save();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 1, 0, 6.29); ctx.clip();
  let seed = (s.id * 2654435761) >>> 0;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.29, rr = Math.sqrt(rnd()) * (STONE_R - 2);
    ctx.fillStyle = rnd() < 0.5 ? "rgba(70,95,125,.35)" : "rgba(255,255,255,.5)";
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr, 0.5 + rnd() * 1.1, 0, 6.29);
    ctx.fill();
  }
  // running band: groove shadow above, polished highlight below
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 3.4, 0, 6.29);
  ctx.strokeStyle = "rgba(30,55,85,.38)"; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 6.2, 0, 6.29);
  ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 1.8; ctx.stroke();
  // big soft specular sweep across the top-left
  const spec = ctx.createRadialGradient(s.x - 11, s.y - 13, 0, s.x - 11, s.y - 13, 20);
  spec.addColorStop(0, "rgba(255,255,255,.75)"); spec.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = spec;
  ctx.beginPath(); ctx.arc(s.x - 11, s.y - 13, 20, 0, 6.29); ctx.fill();
  ctx.restore();
  // coloured top disc + handle (rotates with the stone)
  ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.beginPath(); ctx.arc(0, 1.6, 14.5, 0, 6.29);
  ctx.fillStyle = "rgba(20,42,70,.35)"; ctx.fill();              // disc drop shadow
  const top = ctx.createRadialGradient(-5, -6, 2, 0, 0, 15.5);
  top.addColorStop(0, team.handleLight); top.addColorStop(0.55, team.handle); top.addColorStop(1, team.jacket);
  ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, 6.29); ctx.fillStyle = top; ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 12.6, Math.PI * 1.02, Math.PI * 1.72);
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2; ctx.stroke();
  // handle posts
  ctx.fillStyle = "rgba(0,0,0,.32)";
  roundRect(ctx, -12.5, -3.2, 5, 6.4, 2); ctx.fill();
  roundRect(ctx, 7.5, -3.2, 5, 6.4, 2); ctx.fill();
  // handle bar: shaded underside, glossy top, bright centre stripe
  const bar = ctx.createLinearGradient(0, -5.4, 0, 4.6);
  bar.addColorStop(0, "#ffffff"); bar.addColorStop(0.35, "#e8f1fa");
  bar.addColorStop(0.72, "#9db2c8"); bar.addColorStop(1, "#5d748e");
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2.5;
  ctx.fillStyle = bar;
  roundRect(ctx, -12, -5.2, 24, 9.6, 4.8); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,.9)";
  roundRect(ctx, -10.5, -4.4, 21, 3, 1.5); ctx.fill();
  ctx.fillStyle = team.handle;
  roundRect(ctx, -3.4, -5.2, 6.8, 9.6, 3); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.55)";
  roundRect(ctx, -3.4, -5.2, 6.8, 3.2, 1.6); ctx.fill();
  ctx.restore();
}
function drawCurler(x, y, teamKey, pose, flip) {
  // a small stylised sweeper/thrower: shaded jacket, cap, gloves, broom
  const team = TEAMS[teamKey];
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip ? -1 : 1, 1);
  const sh = ctx.createRadialGradient(2, 31, 1, 2, 31, 20);
  sh.addColorStop(0, "rgba(13,42,78,.4)"); sh.addColorStop(1, "rgba(13,42,78,0)");
  ctx.save(); ctx.translate(2, 31); ctx.scale(1, 0.3); ctx.translate(-2, -31);
  ctx.beginPath(); ctx.arc(2, 31, 20, 0, 6.29); ctx.fillStyle = sh; ctx.fill(); ctx.restore();
  const bob = pose === "sweep" ? Math.sin(G.time * 16) * 2.4 : Math.sin(G.time * 2.2) * 1.1;
  const lean = pose === "sweep" ? Math.sin(G.time * 16) * 0.05 : 0;
  ctx.translate(0, bob); ctx.rotate(lean);
  // legs + shoes with a slider sole highlight
  ctx.strokeStyle = "#1d3352"; ctx.lineWidth = 6.5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-2, 12); ctx.lineTo(-9, 28); ctx.moveTo(3, 12); ctx.lineTo(11, 27); ctx.stroke();
  ctx.fillStyle = "#10233e";
  roundRect(ctx, -15, 27, 12, 4.6, 2.3); ctx.fill();
  roundRect(ctx, 6, 26, 12, 4.6, 2.3); ctx.fill();
  ctx.fillStyle = "rgba(200,230,255,.8)";
  ctx.fillRect(-15, 30.6, 12, 1.2); ctx.fillRect(6, 29.6, 12, 1.2);
  // jacket: vertical gradient, side shading, zipper, chest stripe
  const jacket = ctx.createLinearGradient(-10, -18, 12, 14);
  jacket.addColorStop(0, team.handleLight); jacket.addColorStop(0.55, team.handle); jacket.addColorStop(1, team.jacket);
  ctx.save();
  ctx.shadowColor = "rgba(13,42,78,.35)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillStyle = jacket;
  roundRect(ctx, -10, -17, 21, 31, 9); ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, -10, -17, 21, 31, 9); ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(-10, -17, 6, 31);
  ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(6, -17, 5, 31);
  ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fillRect(-10, 3, 21, 4.4);
  ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(0.4, -17, 1.8, 31);
  ctx.restore();
  ctx.strokeStyle = "rgba(0,0,0,.22)"; ctx.lineWidth = 1;
  roundRect(ctx, -10, -17, 21, 31, 9); ctx.stroke();
  // head: skin gradient, rosy cheek, cap with shaded brim
  const skin = ctx.createRadialGradient(-1, -29, 1, 2, -26, 10);
  skin.addColorStop(0, "#ffd9b3"); skin.addColorStop(1, "#e8a878");
  ctx.beginPath(); ctx.arc(2, -26, 9, 0, 6.29); ctx.fillStyle = skin; ctx.fill();
  ctx.beginPath(); ctx.arc(6.5, -23.5, 2.4, 0, 6.29);
  ctx.fillStyle = "rgba(240,120,110,.45)"; ctx.fill();
  const cap = ctx.createLinearGradient(0, -36, 0, -27);
  cap.addColorStop(0, team.handleLight); cap.addColorStop(1, team.jacket);
  ctx.beginPath(); ctx.arc(2, -28.5, 9.2, Math.PI, 0); ctx.fillStyle = cap; ctx.fill();
  ctx.fillStyle = team.jacket;
  roundRect(ctx, 3, -30.5, 13, 3.6, 1.8); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.5)";
  roundRect(ctx, 3, -30.5, 13, 1.4, 0.7); ctx.fill();
  // arms (far arm darker) + gloves gripping the broom
  const sweepSwing = pose === "sweep" ? Math.sin(G.time * 16) * 9 : 0;
  ctx.strokeStyle = team.jacket; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(12, 2 + sweepSwing * 0.3); ctx.stroke();
  ctx.strokeStyle = team.handle;
  ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(19, 3 + sweepSwing * 0.4); ctx.stroke();
  ctx.fillStyle = "#f2f7fd";
  ctx.beginPath(); ctx.arc(19, 3 + sweepSwing * 0.4, 3.6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(12, 2 + sweepSwing * 0.3, 3.2, 0, 6.29); ctx.fill();
  // broom: shaded shaft, brush block with bristles; motion arcs while sweeping
  if (pose === "sweep") {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (const off of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(30, 27 + off * 0.4, 13 + Math.abs(off), -0.7 + sweepSwing * 0.02, 0.55 + sweepSwing * 0.02);
      ctx.stroke();
    }
    ctx.restore();
  }
  const shaft = ctx.createLinearGradient(14, -6, 30, 27);
  shaft.addColorStop(0, "#c98f3d"); shaft.addColorStop(1, "#7c4f1e");
  ctx.strokeStyle = shaft; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(14, -6 + sweepSwing * 0.3); ctx.lineTo(30, 27); ctx.stroke();
  const brush = ctx.createLinearGradient(0, 24, 0, 33);
  brush.addColorStop(0, pose === "sweep" ? "#ffe066" : "#e0aa52");
  brush.addColorStop(1, pose === "sweep" ? "#f5a623" : "#a8732a");
  ctx.save();
  ctx.shadowColor = "rgba(13,42,78,.4)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
  ctx.fillStyle = brush;
  roundRect(ctx, 20, 24.5, 20, 7.5, 3); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(90,55,10,.55)"; ctx.lineWidth = 1.1;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(22.5 + i * 3.1, 31.5); ctx.lineTo(22 + i * 3.1, 34.5); ctx.stroke();
  }
  ctx.restore();
}
function drawAimGuide() {
  if (G.phase !== "aiming" && G.phase !== "aiAiming" && G.phase !== "menu") return;
  const { pts, end, hit } = predictPath();
  const human = G.phase !== "aiAiming";
  const base = human ? "224,31,56" : "245,166,35";
  // soft glowing ribbon under the dots
  if (pts.length > 1) {
    ctx.save();
    ctx.strokeStyle = `rgba(${base},.16)`; ctx.lineWidth = 11;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.stroke(); ctx.restore();
  }
  pts.forEach((p, i) => {
    const t = i / Math.max(1, pts.length - 1);
    const r = 4.8 - t * 2.3;
    ctx.save();
    ctx.shadowColor = `rgba(${base},.8)`; ctx.shadowBlur = 7;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29);
    ctx.fillStyle = `rgba(${base},${0.92 - t * 0.45})`;
    ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29);
    ctx.strokeStyle = "rgba(255,255,255,.92)"; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x - r * 0.32, p.y - r * 0.36, r * 0.34, 0, 6.29);
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fill();
  });
  // predicted stop marker / contact marker: double pulsing ring + ticks
  ctx.save();
  const pulse = Math.sin(G.time * 5) * 2;
  const ringColour = hit ? "#e01f36" : "#0e9f6e";
  ctx.shadowColor = ringColour; ctx.shadowBlur = 12;
  ctx.strokeStyle = ringColour; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R + 6 + pulse, 0, 6.29); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R + 11 + pulse, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = ringColour; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    const r1 = STONE_R + 14 + pulse, r2 = r1 + 7;
    ctx.beginPath();
    ctx.moveTo(end.x + Math.cos(a) * r1, end.y + Math.sin(a) * r1);
    ctx.lineTo(end.x + Math.cos(a) * r2, end.y + Math.sin(a) * r2);
    ctx.stroke();
  }
  if (hit) {
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(hit.x - 12, hit.y - 12); ctx.lineTo(hit.x + 12, hit.y + 12);
    ctx.moveTo(hit.x + 12, hit.y - 12); ctx.lineTo(hit.x - 12, hit.y + 12);
    ctx.stroke();
  }
  ctx.restore();
}
function drawShotMarker() {
  if (G.phase === "menu" || G.phase === "gameOver") return;
  const ranked = houseStones();
  if (!ranked.length) return;
  const s = ranked[0].stone;
  ctx.save();
  ctx.shadowColor = "rgba(255,195,18,.9)"; ctx.shadowBlur = 13;
  ctx.strokeStyle = "rgba(255,203,36,.97)"; ctx.lineWidth = 3.2;
  ctx.setLineDash([7, 6]); ctx.lineDashOffset = -G.time * 26;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 8, 0, 6.29); ctx.stroke();
  ctx.setLineDash([]); ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 12.5, 0, 6.29); ctx.stroke();
  const bobY = Math.sin(G.time * 3.2) * 2.4;
  ctx.font = "16px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillText("👑", s.x, s.y - STONE_R - 13 + bobY);
  ctx.restore();
}
function render() {
  drawArena();
  drawSheet();
  // trails: tapered, fading segments with a soft glow
  for (const s of G.stones) {
    if (!s.active || s.trail.length < 2) continue;
    const base = s.team === "red" ? "224,31,56" : "245,166,35";
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let i = 1; i < s.trail.length; i++) {
      const t = i / (s.trail.length - 1);
      ctx.strokeStyle = `rgba(${base},${0.05 + t * 0.3})`;
      ctx.lineWidth = 2 + t * 6;
      ctx.beginPath();
      ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y);
      ctx.lineTo(s.trail[i].x, s.trail[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawAimGuide();
  drawShotMarker();
  for (const s of G.stones) if (s.active) drawStone(s);
  if (G.preview && (G.phase === "aiming" || G.phase === "aiAiming" || G.phase === "menu")) {
    drawStone(G.preview);
    drawCurler(HACK_X - 46, CENTRE_Y + 6, G.preview.team, "ready", false);
  }
  // sweepers flank the travelling stone
  if (G.phase === "moving" && G.thrown && G.thrown.active &&
      Math.hypot(G.thrown.vx, G.thrown.vy) > 40) {
    const s = G.thrown;
    const pose = G.sweeping ? "sweep" : "ready";
    drawCurler(s.x + 6, s.y - 52, s.team, pose, false);
    drawCurler(s.x + 6, s.y + 52, s.team, pose, false);
    if (G.sweeping) {
      ctx.save();
      const badge = ctx.createLinearGradient(0, s.y - 124, 0, s.y - 96);
      badge.addColorStop(0, "rgba(22,56,102,.94)"); badge.addColorStop(1, "rgba(6,20,40,.94)");
      ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
      ctx.fillStyle = badge;
      roundRect(ctx, s.x - 54, s.y - 124, 122, 27, 13.5); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = "rgba(255,217,77,.75)"; ctx.lineWidth = 1.4;
      roundRect(ctx, s.x - 54, s.y - 124, 122, 27, 13.5); ctx.stroke();
      ctx.fillStyle = "#ffd94d"; ctx.font = "900 13px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.shadowColor = "rgba(255,195,18,.6)"; ctx.shadowBlur = 8;
      ctx.fillText("🧹 SWEEPING!", s.x + 7, s.y - 106);
      ctx.restore();
    }
  }
  // ice spray: soft flakes, the biggest ones sparkle
  for (const p of G.particles) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = fade * fade;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    if (p.r > 2.4) {
      ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1;
      const gl = p.r * 2.1;
      ctx.beginPath();
      ctx.moveTo(p.x - gl, p.y); ctx.lineTo(p.x + gl, p.y);
      ctx.moveTo(p.x, p.y - gl); ctx.lineTo(p.x, p.y + gl);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // confetti with a flutter (foreshortening as each piece tumbles)
  for (const c of G.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(c.rot * 1.7)));
    ctx.fillStyle = c.c; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * 0.38);
    ctx.restore();
  }
  // final light wash: bright centre, gentle vignette, so the sheet feels lit
  const wash = ctx.createRadialGradient(W * 0.54, H * 0.42, H * 0.3, W * 0.54, H * 0.5, W * 0.72);
  wash.addColorStop(0, "rgba(255,255,255,.05)");
  wash.addColorStop(0.62, "rgba(255,255,255,0)");
  wash.addColorStop(1, "rgba(3,12,28,.30)");
  ctx.fillStyle = wash; ctx.fillRect(0, 0, W, H);
}

