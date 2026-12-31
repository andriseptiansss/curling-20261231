// House Call Curling: four ends against the CPU skip, top-down on one sheet.
// Mouse aims, hold to charge the weight, sweep while it slides.

import { SHEET, makeStone, stepStones, anyMoving, clearDeadStones, countShot, speedOf } from './physics.js';
import { drawGame } from './render.js';
import { planCpuThrow } from './ai.js';
import { clack, releaseSound, startSweep, stopSweep, scoreSound, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');

const STONES_PER_END = 4;
const ENDS_TOTAL = 4;
const MIN_SPEED = 250;
const MAX_SPEED = 820;

const g = {
  phase: 'intro',           // intro | aim | charge | sliding | cpuWait | endSummary | matchOver
  stones: [],
  end: 1,
  endsTotal: ENDS_TOTAL,
  hammer: 'you',
  nextHammer: 'cpu',
  score: { you: 0, cpu: 0 },
  endScores: [],
  stonesLeft: { you: STONES_PER_END, cpu: STONES_PER_END },
  turn: 'you',
  aimAngle: 0,
  spin: 1,
  weight: 0,
  chargeDir: 1,
  thrown: null,
  sweeping: false,
  trail: [],
  message: 'Welcome to the rink.',
  time: 0,
  cpuTimer: 0,
  cpuPlan: null,
  hitCooldown: 0,
};

function resetMatch() {
  g.end = 1;
  g.hammer = Math.random() < 0.5 ? 'you' : 'cpu';
  g.score = { you: 0, cpu: 0 };
  g.endScores = [];
  startEnd();
  g.phase = 'intro';
  g.message = 'Four ends. Closest stone to the button scores.';
}

function startEnd() {
  g.stones = [];
  g.trail = [];
  g.thrown = null;
  g.sweeping = false;
  g.stonesLeft = { you: STONES_PER_END, cpu: STONES_PER_END };
  // Whoever doesn't have the hammer throws first, hammer throws last.
  g.turn = g.hammer === 'you' ? 'cpu' : 'you';
  g.aimAngle = 0;
  g.spin = 1;
  g.weight = 0;
  nextTurn();
}

function nextTurn() {
  if (g.stonesLeft.you <= 0 && g.stonesLeft.cpu <= 0) {
    finishEnd();
    return;
  }
  // Alternate, but skip a team that is out of stones.
  if (g.stonesLeft[g.turn] <= 0) g.turn = other(g.turn);
  if (g.turn === 'you') {
    g.phase = 'aim';
    g.weight = 0;
    g.message = g.stonesLeft.you === 1 && g.hammer === 'you'
      ? 'Last rock, hammer in hand. Make it count.'
      : 'Your throw. Aim with the mouse, hold SPACE for weight.';
  } else {
    g.phase = 'cpuWait';
    g.cpuTimer = 1.1;
    g.cpuPlan = planCpuThrow(g.stones, g.stonesLeft.cpu);
    g.message = `CPU is calling it: ${g.cpuPlan.call}.`;
  }
}

function other(team) { return team === 'you' ? 'cpu' : 'you'; }

function throwStone(team, angle, weight, spin) {
  const s = makeStone(team, SHEET.hackX, SHEET.houseY);
  const speed = MIN_SPEED + weight * (MAX_SPEED - MIN_SPEED);
  s.vx = Math.cos(angle) * speed;
  s.vy = Math.sin(angle) * speed;
  s.spin = spin;
  s.moving = true;
  g.stones.push(s);
  g.thrown = s;
  g.stonesLeft[team]--;
  g.phase = 'sliding';
  g.message = team === 'you'
    ? 'Away it goes. Hold S or the mouse to sweep.'
    : 'CPU stone is running. Watch the line.';
  releaseSound();
}

function finishEnd() {
  const shot = countShot(g.stones);
  const line = { you: 0, cpu: 0 };
  if (shot.team) line[shot.team] = shot.count;
  g.endScores[g.end - 1] = line;
  g.score.you += line.you;
  g.score.cpu += line.cpu;
  // Loser of the end gets the hammer. Blank end, hammer stays put.
  g.nextHammer = shot.team ? other(shot.team) : g.hammer;
  g.phase = 'endSummary';
  g.message = shot.team
    ? `End ${g.end}: ${shot.team === 'you' ? 'you score' : 'cpu scores'} ${shot.count}.`
    : `End ${g.end}: blank.`;
  scoreSound(shot.team === 'you');
}

function advanceAfterEnd() {
  if (g.end >= g.endsTotal) {
    g.phase = 'matchOver';
    g.message = 'Match over.';
    return;
  }
  g.end++;
  g.hammer = g.nextHammer;
  startEnd();
}

// ---- input ----

const keys = new Set();
let mouseDown = false;
let mouse = { x: SHEET.houseX, y: SHEET.houseY };

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (canvas.width / r.width),
    y: (e.clientY - r.top) * (canvas.height / r.height),
  };
}

canvas.addEventListener('mousemove', (e) => {
  mouse = canvasPos(e);
  if (g.phase === 'aim' || g.phase === 'charge') {
    const dx = mouse.x - SHEET.hackX;
    const dy = mouse.y - SHEET.houseY;
    if (dx > 30) g.aimAngle = Math.max(-0.22, Math.min(0.22, Math.atan2(dy, dx)));
  }
});

canvas.addEventListener('mousedown', (e) => {
  mouseDown = true;
  pressAction();
  e.preventDefault();
});
window.addEventListener('mouseup', () => {
  if (mouseDown) releaseAction();
  mouseDown = false;
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Space') { pressAction(); e.preventDefault(); }
  if (e.code === 'Enter') confirmAction();
  if (e.code === 'KeyM') {
    g.message = toggleMute() ? 'Sound off.' : 'Sound on.';
  }
  if (e.code === 'KeyR') resetMatch();
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
    if (g.phase === 'aim') g.spin = Math.max(-1, g.spin - 1);
  }
  if (e.code === 'KeyD' || e.code === 'ArrowRight') {
    if (g.phase === 'aim') g.spin = Math.min(1, g.spin + 1);
  }
  if (e.code === 'ArrowUp' && g.phase === 'aim') g.aimAngle -= 0.004;
  if (e.code === 'ArrowDown' && g.phase === 'aim') g.aimAngle += 0.004;
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space') releaseAction();
});

function pressAction() {
  if (g.phase === 'intro' || g.phase === 'endSummary' || g.phase === 'matchOver') {
    confirmAction();
    return;
  }
  if (g.phase === 'aim') {
    g.phase = 'charge';
    g.weight = 0;
    g.chargeDir = 1;
  }
}

function releaseAction() {
  if (g.phase === 'charge') {
    throwStone('you', g.aimAngle, Math.max(0.05, g.weight), g.spin);
  }
}

function confirmAction() {
  if (g.phase === 'intro') {
    g.phase = 'aim';
    nextTurn();
  } else if (g.phase === 'endSummary') {
    advanceAfterEnd();
  } else if (g.phase === 'matchOver') {
    resetMatch();
    g.phase = 'aim';
    nextTurn();
  }
}

// ---- main loop ----

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  g.time += dt;
  update(dt);
  drawGame(ctx, g);
  requestAnimationFrame(frame);
}

function update(dt) {
  // Weight meter fills and bounces back if you hold too long.
  if (g.phase === 'charge') {
    g.weight += g.chargeDir * dt * 0.85;
    if (g.weight >= 1) { g.weight = 1; g.chargeDir = -1; }
    if (g.weight <= 0) { g.weight = 0; g.chargeDir = 1; }
  }

  if (g.phase === 'cpuWait') {
    g.cpuTimer -= dt;
    if (g.cpuTimer <= 0 && g.cpuPlan) {
      throwStone('cpu', g.cpuPlan.angle, g.cpuPlan.weight, g.cpuPlan.spin);
      g.cpuPlan = null;
    }
  }

  // Sweeping only counts while a stone you threw is still running,
  // and the CPU sweeps her own when it looks light.
  const wantSweep = (keys.has('KeyS') || mouseDown) && g.phase === 'sliding';
  const cpuSweeps = g.phase === 'sliding' && g.thrown && g.thrown.team === 'cpu' &&
    speedOf(g.thrown) > 120 && speedOf(g.thrown) < 330 && g.thrown.x < SHEET.houseX - 60;
  // The ?shot=1 preset forces the brushes on; don't let that leak into real throws.
  if (g.phase !== 'sliding') g.forceSweep = false;
  g.sweeping = !!(wantSweep && g.thrown && g.thrown.team === 'you' && g.thrown.moving) || cpuSweeps || !!g.forceSweep;
  if (g.sweeping) startSweep(); else stopSweep();

  if (g.phase === 'sliding') {
    // Sub-step so fast takeouts don't tunnel through stones.
    const steps = 4;
    for (let i = 0; i < steps; i++) stepStones(g.stones, dt / steps, g.sweeping, g.thrown);
    if (g.sweeping && g.thrown && !g.thrown.gone) {
      const s = g.thrown;
      const sp = speedOf(s) || 1;
      g.trail.push({ x: s.x + (s.vx / sp) * 30, y: s.y + (s.vy / sp) * 30, dir: Math.atan2(s.vy, s.vx), life: 1 });
      if (g.trail.length > 90) g.trail.shift();
    }
    // Clack on fresh hits.
    g.hitCooldown -= dt;
    for (const s of g.stones) {
      if (s.hitFlash > 0.92 && g.hitCooldown <= 0) {
        clack(s.lastHit || 200);
        g.hitCooldown = 0.09;
      }
      s.hitFlash = Math.max(0, (s.hitFlash || 0) - dt * 2.4);
    }
    if (!anyMoving(g.stones)) {
      const removed = clearDeadStones(g.stones);
      g.sweeping = false;
      stopSweep();
      if (removed.length > 0) {
        g.message = removed.some((s) => s.x > SHEET.backX)
          ? 'Through the house and out the back. Gone.'
          : 'Did not cross the hog line. That one comes off.';
      }
      g.turn = other(g.turn);
      nextTurn();
    }
  }

  for (const p of g.trail) p.life -= dt * 0.55;
  g.trail = g.trail.filter((p) => p.life > 0);
}

// ---- screenshot setups: ?shot=1..3 parks the game in a real mid-match state ----

function setupShot(n) {
  g.end = 2;
  g.hammer = 'you';
  g.score = { you: 0, cpu: 1 };
  g.endScores = [{ you: 0, cpu: 1 }];
  const put = (team, x, y) => {
    const s = makeStone(team, x, y);
    g.stones.push(s);
    return s;
  };
  if (n === 1) {
    // Mid-end, house busy, your stone running with the brushes on it.
    put('cpu', SHEET.houseX - 8, SHEET.houseY - 34);
    put('you', SHEET.houseX + 40, SHEET.houseY + 18);
    put('cpu', SHEET.houseX - 92, SHEET.houseY + 66);
    put('you', SHEET.houseX - 128, SHEET.houseY - 88);
    put('cpu', SHEET.hogX + 70, SHEET.houseY - 12);
    const run = put('you', 700, SHEET.houseY + 46);
    run.vx = 330; run.vy = -38; run.spin = -1; run.moving = true;
    g.thrown = run;
    g.phase = 'sliding';
    g.sweeping = true;
    g.forceSweep = true;
    g.stonesLeft = { you: 1, cpu: 1 };
    g.message = 'Sweep it in. Hold S or the mouse to sweep.';
    for (let i = 0; i < 26; i++) {
      g.trail.push({ x: 700 - i * 17, y: SHEET.houseY + 46 + i * 2.1, dir: -0.11, life: 1 - i / 30 });
    }
  } else if (n === 2) {
    // Aiming at a house with one blue stone sitting pretty.
    put('cpu', SHEET.houseX - 16, SHEET.houseY + 10);
    put('you', SHEET.houseX - 150, SHEET.houseY - 96);
    put('cpu', SHEET.hogX + 96, SHEET.houseY + 30);
    g.phase = 'aim';
    g.turn = 'you';
    g.aimAngle = -0.045;
    g.spin = 1;
    g.weight = 0.42;
    g.stonesLeft = { you: 2, cpu: 1 };
    g.message = 'Your throw. Aim with the mouse, hold SPACE for weight.';
  } else {
    // End just finished, summary up over a full house.
    put('you', SHEET.houseX - 6, SHEET.houseY - 8);
    put('you', SHEET.houseX + 52, SHEET.houseY + 30);
    put('cpu', SHEET.houseX - 70, SHEET.houseY + 58);
    put('cpu', SHEET.houseX + 96, SHEET.houseY - 44);
    put('you', SHEET.houseX - 140, SHEET.houseY + 20);
    g.stonesLeft = { you: 0, cpu: 0 };
    g.endScores = [{ you: 0, cpu: 1 }, { you: 2, cpu: 0 }];
    g.score = { you: 2, cpu: 1 };
    g.nextHammer = 'cpu';
    g.phase = 'endSummary';
    g.message = 'End 2: you score 2.';
  }
}

resetMatch();
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) setupShot(Number(shotParam) || 1);
requestAnimationFrame(frame);
