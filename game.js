"use strict";

// Game state is independent of the renderer. Distances are in sprite pixels.
const CRUISE = 86;
const state = { time: 0, distance: 0, speed: CRUISE, paused: false };
const keys = new Set();

function update(dt) {
  const target = keys.has("ArrowDown") ? 30 : keys.has("ArrowUp") ? 126 : CRUISE;
  state.speed += (target - state.speed) * (1 - Math.exp(-2 * dt));
  state.distance += state.speed * 2.5 * dt;
  state.time += dt;
}

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d", { alpha: false });
const drawLandscape = createLandscape();
const drawCar = createCar();
const view = {};

function resize() {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!w || !h) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const scale = Math.min(canvas.width / 224, canvas.height / 270);
  view.width = canvas.width / scale;
  view.height = canvas.height / scale;
  view.floor = Math.round(217 + (view.height - 270) * 0.73);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  render();
}

function render() {
  const { width, height, floor } = view;
  drawLandscape(ctx, width, height, floor, state);
  drawCar(ctx, width * (width < 300 ? 0.48 : 0.46), floor, state);
  speedometer(Math.round(state.speed));
}

let previous, frame;
function loop(now) {
  const dt = Math.min(0.05, (now - (previous ?? now)) / 1000);
  previous = now;
  update(dt);
  engine(state.speed, state.time);
  render();
  frame = requestAnimationFrame(loop);
}

function syncPlayback() {
  cancelAnimationFrame(frame);
  previous = undefined;
  keys.clear();
  setVolume();
  if (!state.paused && !document.hidden) frame = requestAnimationFrame(loop);
}

window.addEventListener("keydown", event => keys.add(event.code));
window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());
window.addEventListener("resize", resize);
resize();
syncPlayback();
