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
const heldKeys = new Set();
const pointer = { x: 0, y: 0, pressed: false, clicked: false };
let mouseTarget = null;
let mousePulse = false;
const player = { x: 118, y: 270, vx: 0, vy: 0, radius: 12, acceleration: 570, maxSpeed: 220 };
const signal = { stability: 100, band: "mid", shieldBand: null };
const bandColors = { low: "#f1ab65", mid: "#79e4d4", high: "#c48cff" };
let dockTimer = 0;
let traversal = null;
let source;
let receiver;
let distortionZones;
let tunnels;
let effects;
let effectSpawnPoints;
let effectSpawnTimer = 7;
let nextEffectSpawn = 0;
let roomTime = 0;
let elapsedTime = 0;
let blockers = [];
let hitCooldown = 0;
const charges = [];
let maxCharges = 2;
let actionRequested = false;
let currentLevelIndex = 0;
let audioContext = null;
let particles = [];
let trailTimer = 0;
const levels = [
  {
    name: "The First Resonance",
    start: { x: 118, y: 270 },
    source: { x: 76, y: 270, radius: 26 },
    receiver: { x: 884, y: 270, radius: 31 },
    stability: 100,
    maxCharges: 2,
    distortionZones: [{ x: 350, y: 90, width: 238, height: 398, band: "high", label: "HIGH HARMONIC" }],
    effects: [
      { x: 280, y: 270, band: "high", lifetime: 24 },
      { x: 652, y: 382, band: "low", lifetime: 30 }
    ],
    spawnPoints: [
      { x: 280, y: 270, band: "high" },
      { x: 652, y: 382, band: "low" },
      { x: 700, y: 170, band: "mid" }
    ],
    spawnCadence: 7,
    spawnLifetime: 22,
    tunnels: [{ id: "chime", entry: { x: 320, y: 270 }, exit: { x: 620, y: 270 }, requiredBand: "high", duration: 8 }],
    blockerPaths: []
  },
  {
    name: "The Split Chord",
    start: { x: 118, y: 270 },
    source: { x: 76, y: 270, radius: 26 },
    receiver: { x: 884, y: 270, radius: 31 },
    stability: 100,
    maxCharges: 2,
    distortionZones: [
      { x: 255, y: 90, width: 150, height: 398, band: "low", label: "LOW RESONANCE" },
      { x: 585, y: 90, width: 155, height: 398, band: "high", label: "HIGH RESONANCE" }
    ],
    effects: [
      { x: 165, y: 178, band: "low", lifetime: 20 },
      { x: 462, y: 270, band: "high", lifetime: 18 }
    ],
    spawnPoints: [
      { x: 165, y: 178, band: "low" },
      { x: 462, y: 270, band: "high" }
    ],
    spawnCadence: 5,
    spawnLifetime: 18,
    tunnels: [
      { id: "undertone", entry: { x: 225, y: 270 }, exit: { x: 435, y: 270 }, requiredBand: "low", duration: 7 },
      { id: "overtone", entry: { x: 545, y: 270 }, exit: { x: 775, y: 270 }, requiredBand: "high", duration: 7 }
    ],
    blockerPaths: [{ x: 495, y: 174, width: 70, height: 15, axis: "y", range: 74, speed: 0.9 }]
  }
];

function loadLevel(index) {
  currentLevelIndex = index;
  const level = levels[index];
  Object.assign(player, level.start, { vx: 0, vy: 0 });
  Object.assign(signal, { stability: level.stability, band: "mid", shieldBand: null });
  source = { ...level.source };
  receiver = { ...level.receiver };
  distortionZones = level.distortionZones.map((zone) => ({ ...zone }));
  tunnels = level.tunnels.map((tunnel) => ({
    ...tunnel,
    entry: { ...tunnel.entry },
    exit: { ...tunnel.exit },
    band: null,
    activeFor: 0
  }));
  effects = level.effects.map((effect) => ({
    ...effect,
    ttl: effect.lifetime,
    maxTtl: effect.lifetime
  }));
  effectSpawnPoints = level.spawnPoints;
  effectSpawnTimer = level.spawnCadence;
  nextEffectSpawn = 0;
  roomTime = 0;
  elapsedTime = 0;
  blockers = level.blockerPaths.map((blocker) => ({ ...blocker, x: blocker.x, y: blocker.y }));
  hitCooldown = 0;
  particles = [];
  trailTimer = 0;
  maxCharges = level.maxCharges;
  charges.length = 0;
  dockTimer = 0;
  traversal = null;
  mouseTarget = null;
  mousePulse = false;
  actionRequested = false;
  player.hitFlash = 0;
}

function burstParticles(x, y, color, count) {
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 90;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.55,
      maxLife: 0.9,
      color
    });
  }
}

loadLevel(0);

function playTone(frequency, duration, type, volume) {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;
  audioContext = audioContext || new AudioContextConstructor();
  if (audioContext.state === "suspended") audioContext.resume();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const startAt = audioContext.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.02);
}

function playBandCue(band, duration, type = "sine", volume = 0.07) {
  const frequencies = { low: 110, mid: 220, high: 440 };
  playTone(frequencies[band], duration, type, volume);
}

function setState(nextState) {
  if (states.includes(nextState) && allowedTransitions[gameState].includes(nextState)) {
    gameState = nextState;
  }
}

function restartLevel() {
  loadLevel(currentLevelIndex);
  heldKeys.clear();
  actionRequested = false;
  pointer.clicked = false;
  mouseTarget = null;
  mousePulse = false;
  setState("playing");
}

function advanceFromOverlay() {
  if (gameState === "title") {
    loadLevel(0);
    setState("playing");
    playBandCue("mid", 0.2);
  } else if (gameState === "levelClear" && currentLevelIndex === 0) {
    loadLevel(1);
    setState("playing");
    playBandCue("high", 0.28);
  } else if (gameState === "levelClear") {
    setState("win");
  } else if (gameState === "win" || gameState === "lose") {
    loadLevel(0);
    setState("playing");
  }
}

function canvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * canvas.width / bounds.width,
    y: (event.clientY - bounds.top) * canvas.height / bounds.height
  };
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (event.repeat && ["e", " ", "r", "enter"].includes(key)) return;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }
  heldKeys.add(key);
  if (key === "e" || key === " ") actionRequested = true;
  if (key === "enter") advanceFromOverlay();
  if (key === "r") restartLevel();
});

window.addEventListener("keyup", (event) => heldKeys.delete(event.key.toLowerCase()));
canvas.addEventListener("pointermove", (event) => Object.assign(pointer, canvasPoint(event)));
canvas.addEventListener("pointerdown", (event) => {
  Object.assign(pointer, canvasPoint(event));
  pointer.pressed = true;
  pointer.clicked = true;
  if (pointer.x >= 820 && pointer.x <= 934 && pointer.y >= 8 && pointer.y <= 32) {
    restartLevel();
  } else if (gameState !== "playing") {
    advanceFromOverlay();
  } else {
    const effect = effects.reduce((closest, candidate) =>
      Math.hypot(candidate.x - pointer.x, candidate.y - pointer.y) <
        (closest ? Math.hypot(closest.x - pointer.x, closest.y - pointer.y) : Infinity) ? candidate : closest, null);
    const tunnel = tunnels.reduce((closest, candidate) => {
      const anchors = [candidate.entry, candidate.exit];
      const anchor = anchors.find((point) => Math.hypot(point.x - pointer.x, point.y - pointer.y) < 30);
      return anchor && (!closest || Math.hypot(anchor.x - pointer.x, anchor.y - pointer.y) <
        Math.hypot(closest.x - pointer.x, closest.y - pointer.y)) ? { ...candidate, target: candidate.entry } : closest;
    }, null);
    if (effect && Math.hypot(effect.x - pointer.x, effect.y - pointer.y) < 30) {
      mouseTarget = { x: effect.x, y: effect.y };
      mousePulse = false;
    } else if (tunnel) {
      mouseTarget = { ...tunnel.target };
      mousePulse = true;
    } else {
      mouseTarget = { x: pointer.x, y: pointer.y };
      mousePulse = false;
    }
  }
});
window.addEventListener("pointerup", () => { pointer.pressed = false; });

let previousFrame = 0;

function update(dt) {
  for (const particle of particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= Math.exp(-2 * dt);
    particle.vy *= Math.exp(-2 * dt);
  }
  particles = particles.filter((particle) => particle.life > 0);
  if (gameState !== "playing") return;
  roomTime += dt;
  elapsedTime += dt;
  trailTimer -= dt;
  if (!traversal && Math.hypot(player.vx, player.vy) > 35 && trailTimer <= 0) {
    burstParticles(player.x, player.y, bandColors[signal.band], 1);
    trailTimer = 0.065;
  }
  for (const effect of effects) effect.ttl -= dt;
  effects = effects.filter((effect) => effect.ttl > 0);
  effectSpawnTimer -= dt;
  if (effectSpawnTimer <= 0) {
    if (effects.length < 2) {
      const spawn = effectSpawnPoints[nextEffectSpawn % effectSpawnPoints.length];
      effects.push({ ...spawn, ttl: levels[currentLevelIndex].spawnLifetime, maxTtl: levels[currentLevelIndex].spawnLifetime });
      nextEffectSpawn += 1;
      effectSpawnTimer = levels[currentLevelIndex].spawnCadence;
    } else {
      effectSpawnTimer = 2;
    }
  }
  if (signal.stability <= 0) {
    signal.stability = 0;
    setState("lose");
    return;
  }
  if (traversal) {
    traversal.progress = Math.min(1, traversal.progress + dt / 1.25);
    const t = traversal.progress;
    const inverse = 1 - t;
    player.x = inverse * inverse * traversal.entry.x + 2 * inverse * t * traversal.control.x + t * t * traversal.exit.x;
    player.y = inverse * inverse * traversal.entry.y + 2 * inverse * t * traversal.control.y + t * t * traversal.exit.y;
    signal.band = traversal.band;
    signal.shieldBand = traversal.band;
    if (t >= 1) {
      player.x = traversal.exit.x;
      player.y = traversal.exit.y;
      burstParticles(player.x, player.y, bandColors[traversal.band], 14);
      traversal = null;
      signal.shieldBand = null;
    }
  } else {
    let dx = 0;
    let dy = 0;
    if (heldKeys.has("a") || heldKeys.has("arrowleft")) dx -= 1;
    if (heldKeys.has("d") || heldKeys.has("arrowright")) dx += 1;
    if (heldKeys.has("w") || heldKeys.has("arrowup")) dy -= 1;
    if (heldKeys.has("s") || heldKeys.has("arrowdown")) dy += 1;
    if (dx === 0 && dy === 0 && mouseTarget) {
      const targetX = mouseTarget.x - player.x;
      const targetY = mouseTarget.y - player.y;
      const distance = Math.hypot(targetX, targetY);
      if (distance <= 18) {
        mouseTarget = null;
        if (mousePulse) actionRequested = true;
        mousePulse = false;
        player.vx = 0;
        player.vy = 0;
      } else {
        dx = targetX / distance;
        dy = targetY / distance;
      }
    }
    const magnitude = Math.hypot(dx, dy) || 1;
    player.vx += dx / magnitude * player.acceleration * dt;
    player.vy += dy / magnitude * player.acceleration * dt;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > player.maxSpeed) {
      player.vx *= player.maxSpeed / speed;
      player.vy *= player.maxSpeed / speed;
    }
    const damping = Math.exp(-4.2 * dt);
    player.vx *= damping;
    player.vy *= damping;
    player.x = Math.max(player.radius + 18, Math.min(canvas.width - player.radius - 18, player.x + player.vx * dt));
    player.y = Math.max(92, Math.min(canvas.height - player.radius - 22, player.y + player.vy * dt));
  }
  for (const tunnel of tunnels) {
    tunnel.activeFor = Math.max(0, tunnel.activeFor - dt);
    if (actionRequested && charges.length > 0 &&
        Math.hypot(player.x - tunnel.entry.x, player.y - tunnel.entry.y) < 46 &&
        charges[0] === tunnel.requiredBand && tunnel.activeFor <= 0) {
      tunnel.band = charges.shift();
      tunnel.activeFor = tunnel.duration;
      playBandCue(tunnel.band, 0.32, "triangle", 0.09);
    }
  }
  if (!traversal) {
    const openTunnel = tunnels.find((tunnel) => tunnel.activeFor > 0 &&
      Math.hypot(player.x - tunnel.entry.x, player.y - tunnel.entry.y) < 22);
    if (openTunnel) {
      traversal = {
        entry: openTunnel.entry,
        exit: openTunnel.exit,
        control: { x: (openTunnel.entry.x + openTunnel.exit.x) / 2, y: openTunnel.entry.y - 90 },
        band: openTunnel.band,
        progress: 0
      };
    }
  }
  for (const zone of distortionZones) {
    const inZone = player.x > zone.x && player.x < zone.x + zone.width &&
      player.y > zone.y && player.y < zone.y + zone.height;
    if (inZone && signal.band !== zone.band && signal.shieldBand !== zone.band) {
      signal.stability = Math.max(0, signal.stability - 3 * dt);
      if (Math.floor(roomTime * 2) !== Math.floor((roomTime - dt) * 2)) {
        playTone(70, 0.08, "sawtooth", 0.018);
      }
    }
  }
  for (const blocker of blockers) {
    const offset = Math.sin(roomTime * blocker.speed) * blocker.range;
    blocker.currentX = blocker.x + (blocker.axis === "x" ? offset : 0);
    blocker.currentY = blocker.y + (blocker.axis === "y" ? offset : 0);
    const nearestX = Math.max(blocker.currentX, Math.min(player.x, blocker.currentX + blocker.width));
    const nearestY = Math.max(blocker.currentY, Math.min(player.y, blocker.currentY + blocker.height));
    const deltaX = player.x - nearestX;
    const deltaY = player.y - nearestY;
    const distance = Math.hypot(deltaX, deltaY);
    if (distance < player.radius) {
      let normalX = distance > 0 ? deltaX / distance : (player.x < blocker.currentX + blocker.width / 2 ? -1 : 1);
      let normalY = distance > 0 ? deltaY / distance : 0;
      if (distance === 0 && Math.abs(player.y - (blocker.currentY + blocker.height / 2)) >
          Math.abs(player.x - (blocker.currentX + blocker.width / 2))) {
        normalX = 0;
        normalY = player.y < blocker.currentY + blocker.height / 2 ? -1 : 1;
      }
      const overlap = player.radius - distance;
      player.x += normalX * overlap;
      player.y += normalY * overlap;
      const velocityIntoSurface = player.vx * normalX + player.vy * normalY;
      if (velocityIntoSurface < 0) {
        player.vx -= 1.5 * velocityIntoSurface * normalX;
        player.vy -= 1.5 * velocityIntoSurface * normalY;
      }
      if (hitCooldown <= 0) {
        signal.stability = Math.max(0, signal.stability - 5);
        hitCooldown = 0.65;
        player.hitFlash = 0.22;
      }
    }
  }
  hitCooldown = Math.max(0, hitCooldown - dt);
  player.hitFlash = Math.max(0, (player.hitFlash || 0) - dt);
  const effectIndex = effects.findIndex((effect) =>
    Math.hypot(player.x - effect.x, player.y - effect.y) < 28 ||
    (pointer.clicked && Math.hypot(pointer.x - effect.x, pointer.y - effect.y) < 26 &&
      Math.hypot(player.x - effect.x, player.y - effect.y) < 110)
  );
  if (effectIndex >= 0 && charges.length < maxCharges &&
      (actionRequested || pointer.clicked || Math.hypot(player.x - effects[effectIndex].x, player.y - effects[effectIndex].y) < 20)) {
    charges.push(effects[effectIndex].band);
    playBandCue(effects[effectIndex].band, 0.18);
    burstParticles(effects[effectIndex].x, effects[effectIndex].y, bandColors[effects[effectIndex].band], 12);
    effects.splice(effectIndex, 1);
  }
  actionRequested = false;
  pointer.clicked = false;
  if (Math.hypot(player.x - receiver.x, player.y - receiver.y) < receiver.radius + 8 && signal.stability > 0) {
    dockTimer += dt;
    if (dockTimer >= 1.2) {
      setState("levelClear");
      burstParticles(receiver.x, receiver.y, "#f1c58c", 28);
    }
  } else {
    dockTimer = 0;
  }
}

function draw() {
  ctx.fillStyle = "#0b1c2a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#173445";
  ctx.fillRect(18, 76, canvas.width - 36, canvas.height - 96);
  ctx.strokeStyle = "rgba(120, 203, 195, 0.15)";
  ctx.lineWidth = 1;
  ctx.strokeRect(18.5, 76.5, canvas.width - 37, canvas.height - 97);

  ctx.beginPath();
  ctx.arc(source.x, source.y, source.radius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(121, 228, 212, 0.1)";
  ctx.fill();
  ctx.strokeStyle = "#79e4d4";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = player.hitFlash > 0 ? "#ffb07a" : "#baf7e6";
  ctx.font = "9px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SOURCE", source.x, source.y + 3);

  ctx.beginPath();
  ctx.arc(receiver.x, receiver.y, receiver.radius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(241, 171, 101, 0.7)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(receiver.x, receiver.y, 15, -0.8, 0.8);
  ctx.strokeStyle = "#f1ab65";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#f1c58c";
  ctx.fillText("DOCK", receiver.x, receiver.y + 48);

  for (const tunnel of tunnels) {
    ctx.setLineDash([4, 8]);
    ctx.strokeStyle = tunnel.activeFor > 0 ? `${bandColors[tunnel.band]}aa` : "rgba(121, 228, 212, 0.2)";
    ctx.lineWidth = tunnel.activeFor > 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(tunnel.entry.x, tunnel.entry.y);
    ctx.quadraticCurveTo((tunnel.entry.x + tunnel.exit.x) / 2, tunnel.entry.y - 90, tunnel.exit.x, tunnel.exit.y);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [anchor, label] of [[tunnel.entry, "IN"], [tunnel.exit, "OUT"]]) {
      const pulse = tunnel.activeFor > 0 ? Math.sin(roomTime * 9) * 3 : 0;
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 18 + pulse, 0, Math.PI * 2);
      ctx.strokeStyle = tunnel.activeFor > 0 ? bandColors[tunnel.band] : "rgba(200, 224, 215, 0.42)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#d7e8df";
      ctx.font = "9px Trebuchet MS, sans-serif";
      ctx.fillText(label, anchor.x, anchor.y + 3);
    }
  }

  for (const zone of distortionZones) {
    ctx.fillStyle = "rgba(196, 140, 255, 0.09)";
    ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
    ctx.strokeStyle = "rgba(196, 140, 255, 0.48)";
    ctx.setLineDash([6, 7]);
    ctx.strokeRect(zone.x + 0.5, zone.y + 0.5, zone.width - 1, zone.height - 1);
    ctx.setLineDash([]);
    ctx.fillStyle = "#d7b9fa";
    ctx.font = "10px Trebuchet MS, sans-serif";
    ctx.fillText(zone.label, zone.x + zone.width / 2, zone.y + 17);
    ctx.strokeStyle = "rgba(196, 140, 255, 0.23)";
    for (let y = zone.y + 36; y < zone.y + zone.height - 12; y += 28) {
      ctx.beginPath();
      for (let x = zone.x + 10; x <= zone.x + zone.width - 10; x += 5) {
        const waveY = y + Math.sin(x * 0.035 + y * 0.01) * 4;
        if (x === zone.x + 10) ctx.moveTo(x, waveY);
        else ctx.lineTo(x, waveY);
      }
      ctx.stroke();
    }
  }

  for (const blocker of blockers) {
    ctx.fillStyle = "rgba(242, 165, 111, 0.2)";
    ctx.fillRect(blocker.currentX, blocker.currentY, blocker.width, blocker.height);
    ctx.strokeStyle = "#f1ab65";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(blocker.currentX + 0.5, blocker.currentY + 0.5, blocker.width - 1, blocker.height - 1);
    ctx.beginPath();
    ctx.moveTo(blocker.currentX + 8, blocker.currentY + blocker.height / 2);
    ctx.lineTo(blocker.currentX + blocker.width - 8, blocker.currentY + blocker.height / 2);
    ctx.stroke();
  }

  for (const effect of effects) {
    const color = bandColors[effect.band];
    const fraction = effect.ttl / effect.maxTtl;
    const warning = effect.ttl <= 1.5;
    const radius = warning ? 12 * Math.max(0.35, effect.ttl / 1.5) : 12;
    ctx.globalAlpha = warning ? Math.max(0.25, effect.ttl / 1.5) : 1;
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fraction);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `${color}33`;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = "bold 10px Trebuchet MS, sans-serif";
    ctx.fillText(effect.band[0].toUpperCase(), effect.x, effect.y + 3.5);
    if (warning) {
      ctx.fillStyle = "#f4d79d";
      ctx.font = "8px Trebuchet MS, sans-serif";
      ctx.fillText("VANISH", effect.x, effect.y - 22);
    }
    ctx.globalAlpha = 1;
  }

  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (currentLevelIndex === 0 && tunnels[0]) {
    const echo = effects.find((effect) => effect.band === tunnels[0].requiredBand);
    if (echo) {
      ctx.save();
      ctx.strokeStyle = "rgba(196, 140, 255, 0.48)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 8]);
      ctx.beginPath();
      ctx.moveTo(echo.x + 16, echo.y);
      ctx.quadraticCurveTo((echo.x + tunnels[0].entry.x) / 2, echo.y - 40, tunnels[0].entry.x - 18, tunnels[0].entry.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#c9a2f0";
      ctx.font = "10px Trebuchet MS, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("HARVEST → FEED INLET", 205, 326);
      ctx.restore();
    }
  }

  ctx.fillStyle = "#d7e8df";
  ctx.font = "12px Trebuchet MS, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`ROOM ${currentLevelIndex + 1}/2`, 26, 50);
  ctx.fillText(`${signal.band.toUpperCase()} BAND`, 140, 50);
  ctx.fillStyle = "rgba(215, 232, 223, 0.15)";
  ctx.fillRect(26, 58, 150, 8);
  ctx.fillStyle = signal.stability > 30 ? bandColors[signal.band] : "#f1ab65";
  ctx.fillRect(26, 58, 150 * signal.stability / 100, 8);
  ctx.strokeStyle = "rgba(215, 232, 223, 0.45)";
  ctx.strokeRect(26.5, 58.5, 149, 7);
  ctx.fillStyle = "#d7e8df";
  ctx.fillText(`STABILITY ${Math.ceil(signal.stability)}%`, 184, 66);
  ctx.fillText(`CHARGES ${charges.length}/${maxCharges}`, 350, 66);
  ctx.textAlign = "right";
  ctx.fillText(`${Math.floor(elapsedTime / 60).toString().padStart(2, "0")}:${Math.floor(elapsedTime % 60).toString().padStart(2, "0")}`, canvas.width - 26, 66);
  ctx.fillStyle = "rgba(121, 228, 212, 0.1)";
  ctx.fillRect(820, 8, 114, 24);
  ctx.strokeStyle = "rgba(121, 228, 212, 0.55)";
  ctx.strokeRect(820.5, 8.5, 113, 23);
  ctx.fillStyle = "#baf7e6";
  ctx.textAlign = "center";
  ctx.font = "10px Trebuchet MS, sans-serif";
  ctx.fillText("RESTART  [R]", 877, 24);
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > 18) {
    const directionX = player.vx / speed;
    const directionY = player.vy / speed;
    const perpendicularX = -directionY;
    const perpendicularY = directionX;
    ctx.strokeStyle = bandColors[signal.band];
    ctx.lineWidth = 1.4;
    for (let index = 1; index <= 3; index += 1) {
      const distance = index * 8;
      const wave = Math.sin(roomTime * 9 - index * 0.8) * 4;
      ctx.globalAlpha = 0.35 - index * 0.07;
      ctx.beginPath();
      ctx.moveTo(
        player.x - directionX * distance + perpendicularX * wave,
        player.y - directionY * distance + perpendicularY * wave
      );
      ctx.quadraticCurveTo(
        player.x - directionX * (distance + 6) + perpendicularX * (wave + 5),
        player.y - directionY * (distance + 6) + perpendicularY * (wave + 5),
        player.x - directionX * (distance + 12) - perpendicularX * wave,
        player.y - directionY * (distance + 12) - perpendicularY * wave
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius + 5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(121, 228, 212, 0.15)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#baf7e6";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(player.x + 3, player.y - 3, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#176a73";
  ctx.fill();

  if (gameState === "title") {
    ctx.fillStyle = "rgba(5, 15, 24, 0.82)";
    ctx.fillRect(200, 170, 560, 200);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f2ead7";
    ctx.font = "bold 28px Trebuchet MS, sans-serif";
    ctx.fillText("THE FIRST RESONANCE", canvas.width / 2, 235);
    ctx.fillStyle = "#9cb8ba";
    ctx.font = "15px Trebuchet MS, sans-serif";
    ctx.fillText("Harvest a high echo. Feed the inlet. Carry the signal home.", canvas.width / 2, 278);
    ctx.fillStyle = "#79e4d4";
    ctx.fillText("Press Enter or click to begin", canvas.width / 2, 322);
  } else if (gameState !== "playing") {
    const message = gameState === "levelClear" ? `LEVEL ${currentLevelIndex + 1} CLEAR` :
      gameState === "win" ? "THE SIGNAL FOUND ITS WAY HOME" : "SIGNAL COLLAPSED";
    ctx.fillStyle = "rgba(5, 15, 24, 0.82)";
    ctx.fillRect(220, 190, 520, 160);
    ctx.textAlign = "center";
    ctx.fillStyle = gameState === "lose" ? "#f1ab65" : "#baf7e6";
    ctx.font = "bold 23px Trebuchet MS, sans-serif";
    ctx.fillText(message, canvas.width / 2, 260);
    ctx.fillStyle = "#9cb8ba";
    ctx.font = "14px Trebuchet MS, sans-serif";
    const detail = gameState === "levelClear" && currentLevelIndex === 0 ? "Press Enter to enter the Split Chord" :
      gameState === "win" ? `Signal delivered at ${Math.ceil(signal.stability)}% stability. Press Enter to replay.` :
      gameState === "lose" ? "Press Enter or R to try the chamber again." : "Press Enter to replay.";
    ctx.fillText(detail, canvas.width / 2, 300);
  } else {
    ctx.textAlign = "right";
    ctx.fillStyle = "#9cb8ba";
    ctx.font = "12px Trebuchet MS, sans-serif";
    ctx.fillText(levels[currentLevelIndex].name.toUpperCase(), canvas.width - 26, 50);
  }
}

function frame(timestamp) {
  const dt = previousFrame === 0 ? 0 : Math.min((timestamp - previousFrame) / 1000, 0.05);
  previousFrame = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
