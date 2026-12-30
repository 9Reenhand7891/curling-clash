"use strict";
/* Curling Clash — audio.js: Synthesized WebAudio sound effects (no audio assets). */
/* ---------------- synthesized sound (WebAudio, no assets) ---------- */
let audio = null, sweepGain = null;
function ensureAudio() {
  if (audio || G.muted) return;
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    // looping filtered noise for sweeping, gain ridden by the sweep state
    const len = audio.sampleRate;
    const buf = audio.createBuffer(1, len, audio.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = audio.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = audio.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = 2600; filter.Q.value = 0.7;
    sweepGain = audio.createGain(); sweepGain.gain.value = 0;
    src.connect(filter).connect(sweepGain).connect(audio.destination);
    src.start();
  } catch (e) { audio = null; }
}
function clack(intensity) {
  if (!audio || G.muted) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator(), g = audio.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1900 + intensity * 900, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  g.gain.setValueAtTime(clamp(intensity, 0.05, 0.6), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(g).connect(audio.destination);
  osc.start(t); osc.stop(t + 0.14);
}
function chime(win) {
  if (!audio || G.muted) return;
  const notes = win ? [523, 659, 784, 1047] : [392, 330, 262];
  notes.forEach((f, i) => {
    const t = audio.currentTime + i * 0.13;
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = "sine"; osc.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(g).connect(audio.destination);
    osc.start(t); osc.stop(t + 0.55);
  });
}

