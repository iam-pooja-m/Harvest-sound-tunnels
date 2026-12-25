"use strict";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

function draw() {
  ctx.fillStyle = "#0b1c2a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#79e4d4";
  ctx.font = "16px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("A quiet frequency waits to be found.", canvas.width / 2, canvas.height / 2);
}

draw();
