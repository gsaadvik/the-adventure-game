"use strict";

// Bitmap numerals keep the dashboard independent of installed fonts.
const digits = [
  [31,17,17,17,17,17,31], [4,12,4,4,4,4,14], [31,1,1,31,16,16,31],
  [31,1,1,15,1,1,31], [17,17,17,31,1,1,1], [31,16,16,31,1,1,31],
  [31,16,16,31,17,17,31], [31,1,2,4,4,8,8], [31,17,17,31,17,17,31],
  [31,17,17,31,1,1,31]
];
const units = [
  [99,102,108,120,112,120,108,102,99],
  [99,119,127,107,107,99,99,99,99],
  [3,3,6,12,12,24,48,96,96],
  [99,99,99,99,127,99,99,99,99]
];
const gauge = document.querySelector("#speed");
const panel = gauge.getContext("2d");
let displayedSpeed;
function speedometer(speed) {
  if (speed === displayedSpeed) return;
  displayedSpeed = speed;
  gauge.setAttribute("aria-label", speed + " kilometers per hour");
  const value = String(speed).padStart(2, "0");
  const marks = [];
  function glyph(rows, x, scale, width = 5) {
    rows.forEach((bits, row) => {
      for (let col = 0; col < width; col++) {
        if (bits & (1 << (width-1-col))) marks.push([x + col * scale, 17 + (row - rows.length) * scale, scale, scale, "#fffdf0"]);
      }
    });
  }
  if (value.length < 3) {
    ["#ff5140", "#ff962d", "#ffdf44"].forEach((color, i) => {
      marks.push([3 + i * 6, 5, 4, 12, color]);
    });
  }
  const start = value.length < 3 ? 24 : 12;
  [...value].forEach((digit, i) => glyph(digits[digit], start + 13 * i, 2));
  units.forEach((rows, i) => glyph(rows, 53 + 9 * i, 1, 7));
  panel.clearRect(0, 0, gauge.width, gauge.height);
  for (const border of [2, 0]) {
    for (const [x, y, w, h, color] of marks) {
      panel.fillStyle = border ? "#142442" : color;
      for (let j = y - border; j < y + h + 2 * border; j++) {
        panel.fillRect(x - border + Math.round((17 - j) / 4), j, w + 2 * border, 1);
      }
    }
  }
}

// Sound is synthesized locally and only initialized by a user gesture.
const sound = document.querySelector("#sound");
const pause = document.querySelector("#pause");
let audio, motor, volume;
function setVolume() {
  if (!audio) return;
  const audible = sound.classList.contains("active") && !state.paused && !document.body.classList.contains("walking") && !document.hidden && !document.querySelector("dialog[open]");
  volume.gain.setTargetAtTime(audible ? 0.048 : 0, audio.currentTime, 0.05);
}

function toggleSound() {
  if (!audio) {
    audio = new AudioContext();
    motor = audio.createOscillator();
    motor.type = "triangle";
    motor.frequency.value = 65;
    volume = audio.createGain();
    volume.gain.value = 0;
    volume.connect(audio.destination);
    motor.connect(volume);
    motor.start();

    const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const tires = audio.createBufferSource();
    tires.buffer = noise;
    tires.loop = true;
    const filter = audio.createBiquadFilter();
    filter.frequency.value = 1100;
    tires.connect(filter).connect(volume);
    tires.start();
  }
  audio.resume();
  const enabled = sound.classList.toggle("active");
  sound.setAttribute("aria-pressed", enabled);
  sound.title = enabled ? "Mute (M)" : "Turn sound on (M)";
  setVolume();
}


function engine(speed, time) {
  if (motor) motor.frequency.value = 32 + 0.39 * speed + 0.7 * Math.sin(time * 4);
}

const pauseKey = document.body.classList.contains("drive") ? "Escape" : "Space";
function togglePause() {
  state.paused = !state.paused;
  pause.classList.toggle("active", state.paused);
  const label = state.paused ? "Play" : "Pause";
  pause.setAttribute("aria-label", label);
  pause.title = label + " ("+pauseKey+")";
  syncPlayback();
}

pause.addEventListener("click", togglePause);
sound.addEventListener("click", toggleSound);
window.addEventListener("keydown", event => {
  if (document.querySelector("dialog[open]") || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.code === pauseKey) {
    event.preventDefault();
    togglePause();
  }
  if (event.code === "KeyM") toggleSound();
});
document.addEventListener("visibilitychange", () => syncPlayback());
