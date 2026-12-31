// The other skip. Not a genius, but she can draw and she will hit your shot stone.

import { SHEET, countShot } from './physics.js';

// Returns { angle, weight, spin, call } for the CPU's throw.
// weight is 0..1 on the same meter the player charges.
export function planCpuThrow(stones, stonesLeftForCpu) {
  const shot = countShot(stones);
  const playerCounting = shot.team === 'you' && shot.count > 0;
  const lastStone = stonesLeftForCpu <= 1;

  // Takeout: you're counting, so your closest stone has to go.
  if (playerCounting && shot.closest) {
    const t = shot.closest;
    const guardInWay = stones.some((s) =>
      !s.gone && s !== t &&
      Math.abs(s.y - t.y) < 30 && s.x > SHEET.hogX - 260 && s.x < t.x - 40);
    if (!guardInWay || lastStone) {
      return aimAt(t.x, t.y, 0.86, 'takeout');
    }
  }

  // Draw: sit on the button, or tuck in behind whatever is already there.
  const guard = stones.find((s) => !s.gone && s.team === 'cpu' &&
    s.x > SHEET.hogX - 200 && s.x < SHEET.houseX - 170 && Math.abs(s.y - SHEET.houseY) < 60);
  if (guard && !lastStone) {
    return aimAt(SHEET.houseX - 30, guard.y + (guard.y < SHEET.houseY ? 44 : -44), 0.45, 'draw behind the guard');
  }
  return aimAt(SHEET.houseX + (Math.random() * 36 - 18), SHEET.houseY + (Math.random() * 36 - 18), 0.47, 'draw to the button');
}

function aimAt(tx, ty, weight, call) {
  // She picks a turn and aims off to allow for it, same as you have to.
  const spin = Math.random() < 0.5 ? -1 : 1;
  const curlAllowance = weight > 0.6 ? 14 : 52;
  const aimY = ty - spin * curlAllowance;
  const angle = Math.atan2(aimY - SHEET.houseY, tx - SHEET.hackX);
  // Nobody throws it perfect every time. Her miss is smaller than mine usually is.
  const wobble = (Math.random() + Math.random() - 1) * 0.045;
  const angleWobble = (Math.random() + Math.random() - 1) * 0.006;
  return {
    angle: angle + angleWobble,
    weight: Math.max(0.12, Math.min(1, weight + wobble)),
    spin,
    call,
  };
}
