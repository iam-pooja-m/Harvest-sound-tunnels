"use strict";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const states = ["title", "playing", "levelClear", "win", "lose"];
const allowedTransitions = {
  title: ["playing"],
  playing: ["levelClear", "win", "lose", "title"],
  levelClear: ["playing", "win", "title"],
  win: ["playing", "title"],
  lose: ["playing", "title"]
};
let gameState = "title";

function setState(nextState) {
  if (states.includes(nextState) && allowedTransitions[gameState].includes(nextState)) {
    gameState = nextState;
  }
}

let previousFrame = 0;

function update(dt) {
  void dt;
}

function draw() {
  ctx.fillStyle = "#0b1c2a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#79e4d4";
  ctx.font = "16px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  const titles = {
    title: "A quiet frequency waits to be found.",
    playing: "Guide the signal through the sound.",
    levelClear: "Chamber delivered.",
    win: "The signal found its way home.",
    lose: "The signal has faded."
  };
  ctx.fillText(titles[gameState], canvas.width / 2, canvas.height / 2);
}

function frame(timestamp) {
  const dt = previousFrame === 0 ? 0 : Math.min((timestamp - previousFrame) / 1000, 0.05);
  previousFrame = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
