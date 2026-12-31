// Ice physics: friction, curl from the turn on the handle, stone-on-stone hits.
// Units are canvas pixels and seconds. The sheet runs left to right.

export const SHEET = {
  left: 36, right: 1244, top: 148, bottom: 624,
  hackX: 150, hogX: 796, backX: 1198,
  houseX: 1036, houseY: 386,
  rings: [148, 98, 54, 21],
  stoneR: 17,
};

const FRICTION = 150;       // px/s^2, plain ice. Draw weight stops near the button.
const SWEPT_FRICTION = 88;  // sweeping really does carry it further
const RESTITUTION = 0.93;   // granite on granite, nearly elastic
const STOP_SPEED = 6;

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0, spin: 0,
    moving: false, gone: false, touched: false,
    angle: Math.random() * Math.PI * 2,
  };
}

export function speedOf(s) {
  return Math.hypot(s.vx, s.vy);
}

// One physics step. `sweeping` only helps the stone that was just thrown.
export function stepStones(stones, dt, sweeping, thrown) {
  for (const s of stones) {
    if (s.gone || !s.moving) continue;
    const sp = speedOf(s);
    if (sp <= STOP_SPEED) { s.vx = 0; s.vy = 0; s.moving = false; continue; }

    const swept = sweeping && s === thrown;
    const decel = swept ? SWEPT_FRICTION : FRICTION;

    // Curl: the turn bites harder as the stone slows down.
    if (s.spin !== 0 && sp > 1) {
      const bite = Math.max(0.12, 1 - sp / 720);
      const curl = s.spin * 38 * bite * (swept ? 0.35 : 1);
      // Cache both parts first, or the vy line reads the vx we just changed
      // and the push stops being square to the stone's direction.
      const vx0 = s.vx, vy0 = s.vy;
      s.vx += (-vy0 / sp) * curl * dt;
      s.vy += (vx0 / sp) * curl * dt;
    }

    const drop = Math.min(sp, decel * dt);
    s.vx -= (s.vx / sp) * drop;
    s.vy -= (s.vy / sp) * drop;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;

    // Side boards: a dead bounce, nobody banks one in off the boards here.
    if (s.y < SHEET.top + SHEET.stoneR) { s.y = SHEET.top + SHEET.stoneR; s.vy = Math.abs(s.vy) * 0.35; }
    if (s.y > SHEET.bottom - SHEET.stoneR) { s.y = SHEET.bottom - SHEET.stoneR; s.vy = -Math.abs(s.vy) * 0.35; }
    if (s.x < SHEET.left + SHEET.stoneR) { s.x = SHEET.left + SHEET.stoneR; s.vx = Math.abs(s.vx) * 0.35; }
    // Out the back is out. No bouncing back into the house off the boards.
    if (s.x - SHEET.stoneR > SHEET.right) { s.gone = true; s.moving = false; s.vx = 0; s.vy = 0; }
  }

  collide(stones);
}

function collide(stones) {
  const min = SHEET.stoneR * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.gone) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.gone) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d, ny = dy / d;
      // Push them apart first so they don't stick and jitter.
      const push = (min - d) / 2 + 0.05;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Equal mass: swap the along-the-line part of the velocity, keep the rest.
      const avn = a.vx * nx + a.vy * ny;
      const bvn = b.vx * nx + b.vy * ny;
      const rel = avn - bvn;
      if (rel <= 0) continue;
      const impulse = rel * RESTITUTION;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.touched = true; b.touched = true;
      if (speedOf(a) > STOP_SPEED) a.moving = true;
      if (speedOf(b) > STOP_SPEED) b.moving = true;
      a.hitFlash = 1; b.hitFlash = 1;
      a.lastHit = rel; b.lastHit = rel;
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => !s.gone && s.moving && speedOf(s) > STOP_SPEED);
}

// After everything stops: hog line and back line take stones out of play.
export function clearDeadStones(stones) {
  const removed = [];
  for (const s of stones) {
    if (s.gone) continue;
    const shortOfHog = s.x + SHEET.stoneR < SHEET.hogX && !s.touched;
    const pastBack = s.x - SHEET.stoneR > SHEET.backX;
    if (shortOfHog || pastBack) { s.gone = true; s.moving = false; removed.push(s); }
  }
  return removed;
}

// Who is counting right now, and how many. Plain curling scoring.
export function countShot(stones) {
  const inHouse = stones
    .filter((s) => !s.gone)
    .map((s) => ({ s, d: Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY) }))
    .filter((e) => e.d <= SHEET.rings[0] + SHEET.stoneR)
    .sort((a, b) => a.d - b.d);
  if (inHouse.length === 0) return { team: null, count: 0, closest: null };
  const team = inHouse[0].s.team;
  let count = 0;
  for (const e of inHouse) {
    if (e.s.team !== team) break;
    count++;
  }
  return { team, count, closest: inHouse[0].s };
}
