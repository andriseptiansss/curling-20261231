// Everything drawn on the canvas: ice, house, stones, brush trail, scoreboard.

import { SHEET, countShot } from './physics.js';

export const TEAM = {
  you: { name: 'YOU', color: '#c62828', dark: '#7f1414', light: '#ef5350' },
  cpu: { name: 'CPU', color: '#1565c0', dark: '#0a3670', light: '#42a5f5' },
};

const INK = '#17303e';

export function drawGame(ctx, g) {
  drawRoom(ctx);
  drawSheet(ctx, g);
  drawTrail(ctx, g);
  for (const s of g.stones) if (!s.gone) drawStone(ctx, s, g);
  if (g.phase === 'aim' || g.phase === 'charge') drawAim(ctx, g);
  if (g.sweeping && g.thrown && !g.thrown.gone) drawBrush(ctx, g);
  drawScoreboard(ctx, g);
  drawBottomBar(ctx, g);
  if (g.phase === 'endSummary') drawEndSummary(ctx, g);
  if (g.phase === 'matchOver') drawMatchOver(ctx, g);
  if (g.phase === 'intro') drawIntro(ctx, g);
}

function drawRoom(ctx) {
  ctx.fillStyle = '#10222e';
  ctx.fillRect(0, 0, 1280, 720);
  // Boards round the sheet, the cheap plywood kind.
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(SHEET.left - 14, SHEET.top - 14, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 28);
  ctx.fillStyle = '#795548';
  ctx.fillRect(SHEET.left - 8, SHEET.top - 8, SHEET.right - SHEET.left + 16, SHEET.bottom - SHEET.top + 16);
}

function drawSheet(ctx, g) {
  const { left, right, top, bottom } = SHEET;
  const grad = ctx.createLinearGradient(left, top, right, bottom);
  grad.addColorStop(0, '#eef6f9');
  grad.addColorStop(0.55, '#dcecf2');
  grad.addColorStop(1, '#cfe4ee');
  ctx.fillStyle = grad;
  ctx.fillRect(left, top, right - left, bottom - top);

  // Pebble: little frozen bumps, same spots every frame so it doesn't shimmer.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 260; i++) {
    const px = left + ((i * 173) % (right - left));
    const py = top + ((i * 97) % (bottom - top));
    ctx.beginPath();
    ctx.arc(px, py, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Centre line and the lines that matter.
  ctx.strokeStyle = 'rgba(23,48,62,0.35)';
  ctx.lineWidth = 2;
  line(ctx, left, SHEET.houseY, right, SHEET.houseY);
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 4;
  line(ctx, SHEET.hogX, top, SHEET.hogX, bottom);
  line(ctx, SHEET.backX, top, SHEET.backX, bottom);
  ctx.fillStyle = '#c62828';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogX, top + 22);
  ctx.fillText('BACK LINE', SHEET.backX, top + 22);

  // The house.
  const ringColors = ['#1565c0', '#f7fbfd', '#c62828', '#f7fbfd'];
  SHEET.rings.forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2);
    ctx.fillStyle = ringColors[i];
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,48,62,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.arc(SHEET.houseX, SHEET.houseY, 5, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.fillStyle = 'rgba(23,48,62,0.65)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('TEE', SHEET.houseX, SHEET.houseY - SHEET.rings[0] - 10);

  // Hack: where you push off from.
  ctx.fillStyle = '#37474f';
  ctx.fillRect(SHEET.hackX - 26, SHEET.houseY - 30, 10, 60);
  ctx.fillStyle = 'rgba(23,48,62,0.65)';
  ctx.fillText('HACK', SHEET.hackX - 20, SHEET.houseY + 52);

  // Faint ad boards along the top of the ice, rink-style.
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(21,101,192,0.5)';
  ctx.fillText("MARLENE'S AUTO BODY", 300, top + 26);
  ctx.fillStyle = 'rgba(198,40,40,0.5)';
  ctx.fillText('PEBBLE & SONS HARDWARE', 610, top + 26);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// The brushed path behind a swept stone: pale streaks that fade out.
function drawTrail(ctx, g) {
  for (const p of g.trail) {
    const a = Math.max(0, p.life) * 0.4;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 26, 13, p.dir, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStone(ctx, s, g) {
  const t = TEAM[s.team];
  // Shadow first, granite is heavy and sits on the ice.
  ctx.beginPath();
  ctx.ellipse(s.x + 3, s.y + 5, SHEET.stoneR, SHEET.stoneR * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(23,48,62,0.28)';
  ctx.fill();
  // Body.
  const grad = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, SHEET.stoneR + 2);
  grad.addColorStop(0, '#b0bec5');
  grad.addColorStop(0.7, '#78909c');
  grad.addColorStop(1, '#546e7a');
  ctx.beginPath();
  ctx.arc(s.x, s.y, SHEET.stoneR, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#37474f';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Coloured top with the handle, turned by the spin.
  ctx.beginPath();
  ctx.arc(s.x, s.y, SHEET.stoneR - 5, 0, Math.PI * 2);
  ctx.fillStyle = t.color;
  ctx.fill();
  ctx.strokeStyle = t.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  const hx = Math.cos(s.angle), hy = Math.sin(s.angle);
  ctx.strokeStyle = '#eceff1';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  line(ctx, s.x - hx * 8, s.y - hy * 8, s.x + hx * 8, s.y + hy * 8);
  ctx.lineCap = 'butt';
  if (s.hitFlash > 0) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, SHEET.stoneR + 4 * s.hitFlash, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,213,79,${(s.hitFlash * 0.8).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Ring the shot stone so you can see who's counting at a glance.
  const shot = countShot(g.stones);
  if (shot.closest === s && g.phase !== 'intro') {
    ctx.beginPath();
    ctx.arc(s.x, s.y, SHEET.stoneR + 7, 0, Math.PI * 2);
    ctx.strokeStyle = '#f9a825';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawAim(ctx, g) {
  const sx = SHEET.hackX, sy = SHEET.houseY;
  const dx = Math.cos(g.aimAngle), dy = Math.sin(g.aimAngle);
  // Dotted line of travel, bending the way the turn will take it.
  ctx.fillStyle = 'rgba(23,48,62,0.75)';
  let px = sx, py = sy, vx = dx, vy = dy;
  for (let i = 0; i < 46; i++) {
    const bend = g.spin * 0.0045 * (i / 46 + 0.25);
    const nvx = vx - vy * bend, nvy = vy + vx * bend;
    const n = Math.hypot(nvx, nvy);
    vx = nvx / n; vy = nvy / n;
    px += vx * 21; py += vy * 21;
    if (px > SHEET.right - 10) break;
    ctx.beginPath();
    ctx.arc(px, py, i % 5 === 0 ? 4 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // The stone in your hand.
  drawStone(ctx, { team: g.turn, x: sx, y: sy, angle: g.spin * 0.7, hitFlash: 0 }, g);
  // Turn arrows.
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const turnText = g.spin > 0 ? 'turn: curls DOWN  (A/D to change)' : g.spin < 0 ? 'turn: curls UP  (A/D to change)' : 'turn: none, it runs straight';
  ctx.fillText(turnText, 56, SHEET.bottom - 18);
}

// Two brushes working in front of the stone, scrubbing back and forth.
function drawBrush(ctx, g) {
  const s = g.thrown;
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const fx = s.vx / sp, fy = s.vy / sp;
  const scrub = Math.sin(g.time * 26) * 14;
  for (const side of [-1, 1]) {
    const bx = s.x + fx * 34 - fy * side * 20 + fx * scrub * side;
    const by = s.y + fy * 34 + fx * side * 20 + fy * scrub * side;
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    line(ctx, bx - fx * 34, by - fy * 34 - 16, bx, by);
    ctx.lineCap = 'butt';
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(fy, fx));
    ctx.fillStyle = TEAM[s.team].color;
    ctx.fillRect(-16, -7, 32, 14);
    ctx.fillStyle = '#eceff1';
    for (let i = -14; i <= 14; i += 4) ctx.fillRect(i, 7, 2, 6);
    ctx.restore();
  }
  ctx.fillStyle = '#c62828';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SWEEPING!', s.x, s.y - 44);
}

export function drawScoreboard(ctx, g) {
  // Top bar: end, hammer, score. The three things you check every throw.
  ctx.fillStyle = '#17303e';
  ctx.fillRect(0, 0, 1280, 118);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOUSE CALL CURLING', 28, 42);

  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`END ${Math.min(g.end, g.endsTotal)} of ${g.endsTotal}`, 28, 82);
  const hammerName = g.hammer === 'you' ? 'YOU' : 'CPU';
  ctx.fillStyle = '#ffd54f';
  ctx.fillText(`HAMMER: ${hammerName}`, 230, 82);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(g.hammer === 'you' ? '(you throw last)' : '(cpu throws last)', 452, 82);

  // Per-end table, like the board at a real rink.
  const tx = 640, ty = 18, cw = 52, ch = 30;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let e = 0; e < g.endsTotal; e++) {
    ctx.fillStyle = e + 1 === g.end ? '#ffd54f' : '#90a4ae';
    ctx.fillText(String(e + 1), tx + e * cw + cw / 2, ty + 14);
  }
  ctx.fillStyle = '#ffd54f';
  ctx.fillText('TOTAL', tx + g.endsTotal * cw + 40, ty + 14);
  for (const [row, team] of [[0, 'you'], [1, 'cpu']]) {
    const y = ty + 24 + row * ch;
    ctx.fillStyle = TEAM[team].light;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(TEAM[team].name, tx - 10, y + 20);
    ctx.textAlign = 'center';
    for (let e = 0; e < g.endsTotal; e++) {
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(tx + e * cw + 2, y, cw - 4, ch - 3);
      const v = g.endScores[e] ? g.endScores[e][team] : null;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(v === null || v === undefined ? '·' : String(v), tx + e * cw + cw / 2, y + 20);
    }
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(String(g.score[team]), tx + g.endsTotal * cw + 40, y + 22);
  }

  // Stones still to throw this end, as little pips.
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfd8dc';
  ctx.fillText('stones left:', 28, 108);
  drawPips(ctx, 128, 102, g.stonesLeft.you, 'you');
  drawPips(ctx, 230, 102, g.stonesLeft.cpu, 'cpu');
  const shot = countShot(g.stones);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  if (shot.team) {
    ctx.fillText(`counting: ${TEAM[shot.team].name} x${shot.count}`, 360, 108);
  } else {
    ctx.fillText('counting: nobody yet', 360, 108);
  }
}

function drawPips(ctx, x, y, n, team) {
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 20, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < n ? TEAM[team].color : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawBottomBar(ctx, g) {
  ctx.fillStyle = '#17303e';
  ctx.fillRect(0, 648, 1280, 72);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(g.message, 28, 682);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#b0bec5';
  ctx.fillText('mouse aims · hold SPACE or mouse to charge, let go to throw · A/D turn · hold S or mouse while it slides to sweep · M mute · R restart', 28, 706);

  // Weight meter on the right. The green band is draw weight, roughly.
  const mx = 880, my = 664, mw = 360, mh = 20;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = 'rgba(102,187,106,0.55)';
  ctx.fillRect(mx + mw * 0.3, my, mw * 0.2, mh);
  ctx.fillStyle = 'rgba(239,83,80,0.55)';
  ctx.fillRect(mx + mw * 0.72, my, mw * 0.28, mh);
  if (g.phase === 'charge' || g.phase === 'aim') {
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(mx, my, mw * g.weight, mh);
  }
  ctx.strokeStyle = '#eceff1';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, mw, mh);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WEIGHT', mx + mw / 2, my - 6);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('draw', mx + mw * 0.4, my + mh + 14);
  ctx.fillText('takeout', mx + mw * 0.86, my + mh + 14);
}

function panel(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(16,34,46,0.78)';
  ctx.fillRect(0, 118, 1280, 530);
  ctx.fillStyle = '#f7fbfd';
  const w = 620, h = 120 + lines.length * 34;
  const x = (1280 - w) / 2, y = (720 - h) / 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(title, 640, y + 56);
  ctx.font = '20px system-ui, sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, 640, y + 104 + i * 34));
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#1565c0';
  ctx.fillText(footer, 640, y + h - 24);
}

function drawIntro(ctx, g) {
  panel(ctx, 'House Call Curling', [
    'Four ends, four stones each, you against the CPU skip.',
    'Aim with the mouse. Hold SPACE to charge the weight,',
    'let go and it slides. A/D sets the turn on the handle.',
    'While your stone runs, hold S to sweep: it goes further',
    'and curls less. Closest stone scores, hammer throws last.',
    `End 1: ${g.hammer === 'you' ? 'you have' : 'cpu has'} the hammer.`,
  ], 'click or press ENTER to start');
}

function drawEndSummary(ctx, g) {
  const last = g.endScores[g.end - 1] || { you: 0, cpu: 0 };
  const who = last.you > 0 ? `You take ${last.you}` : last.cpu > 0 ? `CPU takes ${last.cpu}` : 'Blank end, nobody scores';
  panel(ctx, `End ${g.end} done`, [
    `${who}. Score is ${g.score.you} - ${g.score.cpu}.`,
    g.end >= g.endsTotal
      ? 'That was the last end.'
      : `Hammer goes to ${g.nextHammer === 'you' ? 'you' : 'the CPU'} for end ${g.end + 1}.`,
  ], g.end >= g.endsTotal ? 'press ENTER for the result' : 'press ENTER for the next end');
}

function drawMatchOver(ctx, g) {
  const title = g.score.you > g.score.cpu ? 'You win it' : g.score.cpu > g.score.you ? 'CPU takes it' : 'All square';
  panel(ctx, title, [
    `Final score ${g.score.you} - ${g.score.cpu} over ${g.endsTotal} ends.`,
    g.score.you > g.score.cpu
      ? 'Last rock, house full of red. Nice one.'
      : 'She read the ice better today. Run it back?',
  ], 'press ENTER or R to play again');
}
