// HARBOUR DERBY — everything the player sees: the bright harbour daytime
// scene, the marked pitch, the players, the ball and its trail, the HUD
// (scoreboard, clock, DERBY HEAT, wind, ticker) and every screen. Pure
// drawing from the world state: no logic lives here, so a screenshot is
// exactly what the game looks like at that state.
import { CROWD, FIELD, FORMATIONS, MODES, PITCH, TEAMS } from './config.js';
import { SCREEN_LEDGER, SCREEN_PAUSED, SCREEN_PENS, SCREEN_PLAY, SCREEN_TITLE, SCREEN_TRAINING, clockString } from './world.js';

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_LEDGER };

const CENTRE_Y = PITCH.y + PITCH.h / 2;
const CENTRE_X = PITCH.x + PITCH.w / 2;

// Deterministic pseudo-random from an index, so the crowd never flickers.
function hash01(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
const CROWD_COLOURS = ['#ffffff', '#ffd23e', '#ff8a5c', '#2ec4b6', '#e94f64', '#7fb3ff', '#b8e986'];

function drawBackground(ctx, world) {
  // Bright daytime sky over the harbour.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  sky.addColorStop(0, '#7ec8f2');
  sky.addColorStop(1, '#cfeefc');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, PITCH.y);
  // Sun + clouds.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(1120, 42, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [cx, cy, s] of [[180, 34, 1], [520, 22, 0.8], [840, 48, 1.1]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16 * s, 0, Math.PI * 2);
    ctx.arc(cx + 18 * s, cy + 4, 12 * s, 0, Math.PI * 2);
    ctx.arc(cx - 18 * s, cy + 5, 11 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Harbour skyline: cranes, containers, a ship — the derby's home.
  ctx.fillStyle = '#5b7d9c';
  ctx.fillRect(40, 58, 10, 38); ctx.fillRect(52, 40, 46, 8); ctx.fillRect(90, 48, 6, 48);
  ctx.fillRect(1180, 52, 10, 44); ctx.fillRect(1160, 36, 40, 8);
  ctx.fillStyle = '#e07b00'; ctx.fillRect(240, 74, 54, 22);
  ctx.fillStyle = '#0e8a5f'; ctx.fillRect(300, 74, 54, 22);
  ctx.fillStyle = '#7a3fd1'; ctx.fillRect(354, 74, 54, 22);
  ctx.fillStyle = '#2b4a63';
  ctx.beginPath(); ctx.moveTo(640, 96); ctx.lineTo(700, 70); ctx.lineTo(760, 96); ctx.closePath(); ctx.fill();
  ctx.fillRect(690, 52, 8, 20);
  // Stands: light concrete + a crowd of little harbour folk.
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(0, 0, FIELD.width, 6);
  ctx.fillStyle = '#f4f1e8';
  ctx.fillRect(PITCH.x - 40, 0, PITCH.w + 80, 0); // (kept: top band is sky)
  for (let row = 0; row < CROWD.rows; row += 1) {
    const y = 66 + row * 11;
    for (let i = 0; i < CROWD.perRow; i += 1) {
      const x = 30 + i * ((FIELD.width - 60) / CROWD.perRow);
      const idx = row * 1000 + i;
      const wave = world.crowdMood > 0.7 && hash01(idx + Math.floor(world.time * 2)) > 0.86;
      ctx.fillStyle = CROWD_COLOURS[Math.floor(hash01(idx) * CROWD_COLOURS.length)];
      ctx.beginPath(); ctx.arc(x, y - (wave ? 3 : 0), 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Bottom stand band under the pitch.
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(0, PITCH.y + PITCH.h, FIELD.width, FIELD.height - (PITCH.y + PITCH.h));
  ctx.fillStyle = '#f4f1e8';
  ctx.fillRect(0, PITCH.y + PITCH.h, FIELD.width, 4);
}

function drawPitch(ctx) {
  // Mowing stripes, bright green in daylight.
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#4caf50' : '#43a047';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 12, PITCH.y, PITCH.w / 12, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath(); ctx.moveTo(CENTRE_X, PITCH.y); ctx.lineTo(CENTRE_X, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(CENTRE_X, CENTRE_Y, 72, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(CENTRE_X, CENTRE_Y, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes + six-yard boxes + arcs, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), CENTRE_Y - 150, 150, 300);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), CENTRE_Y - 88, 62, 176);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, CENTRE_Y, 62, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath(); ctx.arc(x0 + dir * 108, CENTRE_Y, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [[PITCH.x, PITCH.y], [PITCH.x + PITCH.w, PITCH.y], [PITCH.x, PITCH.y + PITCH.h], [PITCH.x + PITCH.w, PITCH.y + PITCH.h]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    // Net: white mesh behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(Math.min(x0, x0 + dir * PITCH.goalDepth), CENTRE_Y - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = 'rgba(120,120,120,0.6)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      const gx = x0 + (dir * PITCH.goalDepth * i) / 4;
      ctx.beginPath(); ctx.moveTo(gx, CENTRE_Y - PITCH.goalHalf); ctx.lineTo(gx, CENTRE_Y + PITCH.goalHalf); ctx.stroke();
    }
    for (let i = 1; i < 6; i += 1) {
      const gy = CENTRE_Y - PITCH.goalHalf + (PITCH.goalHalf * 2 * i) / 6;
      ctx.beginPath(); ctx.moveTo(Math.min(x0, x0 + dir * PITCH.goalDepth), gy); ctx.lineTo(Math.max(x0, x0 + dir * PITCH.goalDepth), gy); ctx.stroke();
    }
    // Posts + crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x0, CENTRE_Y - PITCH.goalHalf); ctx.lineTo(x0, CENTRE_Y + PITCH.goalHalf); ctx.stroke();
    ctx.fillStyle = '#d9392b';
    ctx.beginPath(); ctx.arc(x0, CENTRE_Y - PITCH.goalHalf, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x0, CENTRE_Y + PITCH.goalHalf, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  // When owned, the ball is drawn a dribble-step ahead of the carrier's
  // feet (22px along their facing) so it never hides behind the marker
  // (panel R2: the ball was barely visible behind SABLE). Render-only:
  // the sim ball stays glued at +16px; only the picture moves.
  let bx = b.x; let by = b.y - (b.z || 0);
  if (b.owner) {
    bx = b.owner.x + Math.cos(b.owner.facing) * 22;
    by = b.owner.y + Math.sin(b.owner.facing) * 22 - (b.z || 0);
  }
  // Trail: the pass that travels, the shot that rises — readable at a glance.
  if (b.trail.length > 1) {
    for (let i = 1; i < b.trail.length; i += 1) {
      const t = b.trail[i];
      const alpha = (i / b.trail.length) * 0.55;
      ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.lineWidth = 2 + (i / b.trail.length) * 3;
      ctx.beginPath(); ctx.moveTo(b.trail[i - 1].x, b.trail[i - 1].y - (b.trail[i - 1].z || 0)); ctx.lineTo(t.x, t.y - (t.z || 0)); ctx.stroke();
    }
  }
  // Shadow on the grass, then the ball above it by its height.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(bx, by + (b.z || 0) + 4, 10 - Math.min(6, (b.z || 0) * 0.08), 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1d2b3a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#1d2b3a';
  ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bx - 5, by - 4, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bx + 5, by - 4, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bx, by + 6, 1.8, 0, Math.PI * 2); ctx.fill();
  // Pass arrow: from the ball to its intended receiver.
  if (b.passTarget) {
    const t = b.passTarget;
    ctx.strokeStyle = 'rgba(255,210,62,0.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(t.x, t.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(t.x, t.y, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayers(ctx, world) {
  // Pass 1: the markers — kit circle, trim ring, SHIRT NUMBER (1-5 per
  // team, so every player has a visible identity), facing tick.
  for (let t = 0; t < 2; t += 1) {
    const team = world.teams[t];
    world.players[t].forEach((p, i) => {
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
      // Speed lines: a sprinting (or fast) player leaves two short streaks
      // behind them, so a still screenshot still reads as motion (panel R2:
      // "pemain tidak terlihat bergerak"). Render-only, from velocity.
      const spd = Math.hypot(p.vx || 0, p.vy || 0);
      if (p.sprinting === true || spd > 285) {
        const ux = (p.vx || 0) / (spd || 1); const uy = (p.vy || 0) / (spd || 1);
        const px = -uy; const py = ux; // perpendicular
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2.5;
        for (const off of [-7, 7]) {
          const sx = p.x - ux * 20 + px * off; const sy = p.y - uy * 20 + py * off;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - ux * 14, sy - uy * 14); ctx.stroke();
        }
      }
      const squash = p.squash || 0;
      const r = 15 * (1 + squash * 0.12);
      // Controlled player: a bright ring so the eye finds them.
      if (world.controlled === p) {
        ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2); ctx.stroke();
      }
      // Kit: team colour body, trim ring, white shirt number.
      ctx.fillStyle = team.colour;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = team.trim; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r - 1, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), p.x, p.y + 0.5);
      // Facing tick.
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(p.facing) * (r + 5), p.y + Math.sin(p.facing) * (r + 5)); ctx.stroke();
      // Stamina bar under the controlled player.
      if (world.controlled === p) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(p.x - 18, p.y + r + 6, 36, 5);
        ctx.fillStyle = p.stamina > 30 ? '#7CFC00' : '#ff8a5c';
        ctx.fillRect(p.x - 18, p.y + r + 6, 36 * (p.stamina / 100), 5);
      }
      // Ball carrier: a small gold dot at their feet.
      if (p.hasBall) {
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath(); ctx.arc(p.x, p.y + r + 2, 3, 0, Math.PI * 2); ctx.fill();
      }
    });
  }
  // Pass 2 lives in drawPlayerNames (called last, after the HUD and the
  // GOAL banner, so a banner never hides a name).
}

// FIRST NAME above every marker. Short (first name only), bold,
// dark-outlined so it stays readable on the green pitch and at
// contact-sheet size (768x480). The ball carrier's name is gold, so the
// ball is easy to track. Drawn LAST (after HUD, banner, ticker) so no
// element ever hides a name. When two players stand close, their labels
// stack upward instead of printing over each other; labels never go above
// the HUD bar (y 64) or below the marker.
function drawPlayerNames(ctx, world) {
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const labels = [];
  const markers = [];
  const allPlayers = [...world.players[0], ...world.players[1]];
  // Cluster-aware names (panel R2: names piled up near the ball). Players
  // within 80px of each other form a group; in a group of 3+, only the
  // ball carrier and the controlled player keep their name — the rest keep
  // their shirt number on the marker, so no name ever prints over another.
  const parent = allPlayers.map((_, i) => i);
  const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  for (let i = 0; i < allPlayers.length; i += 1) {
    for (let j = i + 1; j < allPlayers.length; j += 1) {
      if (Math.hypot(allPlayers[i].x - allPlayers[j].x, allPlayers[i].y - allPlayers[j].y) < 80) {
        parent[find(i)] = find(j);
      }
    }
  }
  const groupSize = {};
  for (let i = 0; i < allPlayers.length; i += 1) groupSize[find(i)] = (groupSize[find(i)] || 0) + 1;
  for (let t = 0; t < 2; t += 1) {
    for (const p of world.players[t]) {
      const r = 15 * (1 + (p.squash || 0) * 0.12);
      markers.push({ x: p.x, y: p.y, r });
      const idx = markers.length - 1;
      const inBigCluster = groupSize[find(idx)] >= 3;
      const keepName = !inBigCluster || p.hasBall || world.controlled === p;
      labels.push({
        x: p.x, y: p.y - r - 13, own: idx,
        text: p.name.split(' ')[0].toUpperCase(),
        carrier: p.hasBall,
        w: ctx.measureText(p.name.split(' ')[0].toUpperCase()).width + 6,
        hidden: !keepName,
      });
    }
  }
  labels.sort((a, b) => a.y - b.y || a.x - b.x);
  const placed = [];
  for (const lb of labels) {
    if (lb.hidden) continue;
    let y = lb.y;
    for (let guard = 0; guard < 12; guard += 1) {
      const labelClash = placed.find((o) => Math.abs(y - o.y) < 15 && Math.abs(lb.x - o.x) < (lb.w + o.w) / 2);
      const markerClash = markers.some((m, mi) => mi !== lb.own
        && Math.abs(y - m.y) < m.r + 10 && Math.abs(lb.x - m.x) < m.r + lb.w / 2);
      if ((!labelClash && !markerClash) || y - 16 < 64) break;
      y -= 16;
    }
    placed.push({ ...lb, y });
  }
  for (const lb of placed) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.strokeText(lb.text, lb.x, lb.y);
    ctx.fillStyle = lb.carrier ? '#ffd23e' : '#ffffff';
    ctx.fillText(lb.text, lb.x, lb.y);
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// HUD: scoreboard, clock, DERBY HEAT meters, wind, mode — always on top,
// always in the same place, never over the players.
// ---------------------------------------------------------------------------
function drawHud(ctx, world) {
  const w = FIELD.width;
  // Top bar: a light panel across the sky.
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#1d2b3a';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('HARBOUR DERBY', 16, 22);
  // Mode + live stats under the title, left-aligned.
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#5b7d9c';
  ctx.fillText(`${world.mode.name}  ·  SHOTS ${world.stats.shots[0]}–${world.stats.shots[1]}  ·  FOULS ${world.stats.fouls[0]}–${world.stats.fouls[1]}`, 16, 46);
  // Scoreboard: DOC 2 — 1 SAIL · 62:00 · 2nd HALF.
  const cx = w / 2;
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px sans-serif';
  const t0 = world.teams[0]; const t1 = world.teams[1];
  ctx.fillStyle = t0.colour;
  ctx.fillText(t0.short, cx - 150, 30);
  ctx.fillStyle = '#1d2b3a';
  ctx.fillText(`${world.score[0]} — ${world.score[1]}`, cx - 62, 30);
  ctx.fillStyle = t1.colour;
  ctx.fillText(t1.short, cx + 26, 30);
  ctx.fillStyle = '#1d2b3a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(clockString(world), cx + 130, 30);
  // DERBY HEAT meters, one per team, under the scoreboard.
  for (const t of [0, 1]) {
    const x = t === 0 ? cx - 230 : cx + 30;
    const heat = world.heat[t];
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, 44, 200, 10);
    ctx.fillStyle = heat >= 60 ? '#ff7a1a' : heat >= 35 ? '#ffd23e' : '#7fb3ff';
    ctx.fillRect(x, 44, 200 * (heat / 100), 10);
    ctx.strokeStyle = '#1d2b3a'; ctx.lineWidth = 1;
    ctx.strokeRect(x, 44, 200, 10);
    ctx.fillStyle = '#1d2b3a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = t === 0 ? 'right' : 'left';
    ctx.fillText(`HEAT ${Math.round(heat)}`, t === 0 ? x - 6 : x + 206, 49);
  }
  // Half label in the free gap between the two HEAT meters.
  ctx.fillStyle = '#5b7d9c';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.half === 1 ? '1st HALF' : '2nd HALF', cx, 49);
  // Wind: number + arrow, top right.
  const wind = world.wind;  ctx.textAlign = 'right';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#1d2b3a';
  ctx.fillText(`WIND ${wind.speed.toFixed(0)} km/h ${wind.dir > 0 ? '→' : '←'}`, w - 16, 30);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#5b7d9c';
  ctx.fillText('HEAT > 60: +8% sprint, steadier shots', w - 16, 48);
}

function drawTicker(ctx, world) {
  const y = FIELD.height - 8;
  ctx.fillStyle = 'rgba(29,43,58,0.92)';
  ctx.fillRect(0, FIELD.height - 34, FIELD.width, 34);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('DERBY FM', 14, y - 9);
  const last = world.ticker.slice(-2);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px sans-serif';
  last.forEach((item, i) => {
    ctx.fillText(`${clockString({ clockSeconds: item.clock })}  ${item.text}`, 110, y - 18 + i * 13);
  });
  if (last.length === 0) ctx.fillText('Welcome to the Harbour Derby — first to the final whistle wins.', 110, y - 9);
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------
function panel(ctx, x, y, w, h, alpha = 0.96) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#1d2b3a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawTitle(ctx, world) {
  // The whole title is a bright day scene: the pitch behind, panels on top.
  drawBackground(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1d2b3a';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('HARBOUR DERBY', FIELD.width / 2, 96);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#d9392b';
  ctx.fillText('2 TEAMS × 5 PLAYERS · 3 FORMATIONS · 6 SKILLS · 4 MODES', FIELD.width / 2, 132);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#1d2b3a';
  ctx.fillText('Street football on the harbour, in bright daylight. Build DERBY HEAT with passes,', FIELD.width / 2, 160);
  ctx.fillText('tackles and saves — then spend it on faster sprints and steadier shots.', FIELD.width / 2, 182);
  // How to win, in the picture.
  panel(ctx, 90, 208, 1100, 62);
  ctx.fillStyle = '#d9392b';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('HOW TO WIN — score more than the other side before 90:00. Level at full-time? Penalties decide it.', FIELD.width / 2, 232);
  ctx.fillStyle = '#1d2b3a';
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD move · X pass · C shoot (A/D + C curves it) · V tackle · SHIFT sprint · P pause', FIELD.width / 2, 256);
  // Mode picker (left) + formation picker (right).
  panel(ctx, 90, 290, 500, 190);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1d2b3a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('1 · PICK A MODE', 110, 318);
  MODES.forEach((m, i) => {
    const y = 344 + i * 34;
    const sel = world.mode.id === m.id;
    ctx.fillStyle = sel ? '#d9392b' : '#1d2b3a';
    ctx.font = sel ? 'bold 16px sans-serif' : '16px sans-serif';
    ctx.fillText(`${sel ? '▶ ' : '    '}${m.name} — ${m.blurb}`, 110, y);
  });
  panel(ctx, 690, 290, 500, 190);
  ctx.fillStyle = '#1d2b3a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('2 · PICK A FORMATION', 710, 318);
  FORMATIONS.forEach((f, i) => {
    const y = 344 + i * 34;
    const sel = world.formation.id === f.id;
    ctx.fillStyle = sel ? '#1d5fd6' : '#1d2b3a';
    ctx.font = sel ? 'bold 16px sans-serif' : '16px sans-serif';
    ctx.fillText(`${sel ? '▶ ' : '    '}${f.name} — ${f.blurb}`, 710, y);
  });
  // Teams.
  panel(ctx, 90, 496, 1100, 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9392b';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('DOCKERS', 300, 524);
  ctx.fillStyle = '#1d2b3a';
  ctx.font = '16px sans-serif';
  ctx.fillText('Kitto Hale 90 SHO · Pip Anchor 84 PAS · Jono Crane 82 STA', 640, 524);
  ctx.fillStyle = '#1d5fd6';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('SAILORS', 980, 524);
  // Big start button.
  ctx.fillStyle = '#d9392b';
  ctx.fillRect(490, 568, 300, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('KICK OFF  ▶', FIELD.width / 2, 595);
  ctx.fillStyle = '#5b7d9c';
  ctx.font = '13px sans-serif';
  ctx.fillText('Click a mode or formation, then KICK OFF — or press ENTER. Mouse + keyboard.', FIELD.width / 2, 648);
  ctx.fillText('Original game: HARBOUR DERBY, made for the make.fun soccer bounty. No real clubs, no real players.', FIELD.width / 2, 670);
}

function drawGoalBanner(ctx, world) {
  if (world.phase !== 'goal') return;
  const t = 1 - world.phaseTimer / 2.4;
  const scale = t < 0.15 ? 0.6 + (t / 0.15) * 0.4 : 1;
  ctx.save();
  ctx.translate(FIELD.width / 2, 240);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(29,43,58,0.92)';
  ctx.fillRect(-260, -52, 520, 104);
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4;
  ctx.strokeRect(-260, -52, 520, 104);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', 0, -6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${world.lastScorer} — ${world.teams[0].short} ${world.score[0]} : ${world.score[1]} ${world.teams[1].short}`, 0, 34);
  ctx.restore();
}

function drawLedger(ctx, world) {
  const L = world.ledger;
  if (!L) return;
  drawBackground(ctx, world);
  drawPitch(ctx);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1d2b3a';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('FULL-TIME', FIELD.width / 2, 84);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#d9392b';
  ctx.fillText(`${world.teams[0].name}  ${L.score[0]} — ${L.score[1]}  ${world.teams[1].name}`, FIELD.width / 2, 132);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#1d2b3a';
  ctx.fillText(L.winner === 0 ? 'The Dockers take the derby!' : L.winner === 1 ? 'The Sailors take the derby!' : 'Level after 90 minutes — penalties decided it.', FIELD.width / 2, 166);
  panel(ctx, 290, 196, 700, 300);
  const rows = [
    ['SHOTS', `${L.shots[0]}`, `${L.shots[1]}`],
    ['SHOTS ON TARGET', `${L.onTarget[0]}`, `${L.onTarget[1]}`],
    ['POSSESSION', `${L.possession[0]}%`, `${L.possession[1]}%`],
    ['PASSES', `${L.passes[0]}`, `${L.passes[1]}`],
    ['FOULS', `${L.fouls[0]}`, `${L.fouls[1]}`],
  ];
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#1d2b3a';
  ctx.fillText('MATCH LEDGER', FIELD.width / 2, 226);
  ctx.font = '16px sans-serif';
  rows.forEach((r, i) => {
    const y = 262 + i * 32;
    ctx.textAlign = 'left'; ctx.fillText(r[0], 330, y);
    ctx.textAlign = 'center'; ctx.fillText(r[1], 620, y); ctx.fillText(r[2], 700, y);
  });
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`PLAYER OF THE MATCH — ${L.bestPlayer}`, FIELD.width / 2, 442);
  ctx.fillStyle = '#d9392b';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('★'.repeat(L.rating) + '☆'.repeat(5 - L.rating), FIELD.width / 2, 474);
  ctx.fillStyle = '#5b7d9c';
  ctx.font = '15px sans-serif';
  ctx.fillText('Press ENTER for the title screen — or play again and chase a better rating.', FIELD.width / 2, 540);
  ctx.fillText('HARBOUR DERBY · 2 teams × 5 players · 3 formations · 6 skills · 4 modes · DERBY HEAT', FIELD.width / 2, 566);
}

function drawPens(ctx, world) {
  drawBackground(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  const pens = world.pens;
  ctx.textAlign = 'center';
  panel(ctx, 340, 60, 600, 150);
  ctx.fillStyle = '#1d2b3a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('PENALTY SHOOTOUT', FIELD.width / 2, 100);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${world.teams[0].short} ${pens.kicks[0]} — ${pens.kicks[1]} ${world.teams[1].short}`, FIELD.width / 2, 140);
  ctx.font = '16px sans-serif';
  ctx.fillText(pens.over
    ? `${world.teams[pens.winner].name} WIN ${pens.kicks[0]}–${pens.kicks[1]} — press ENTER`
    : 'Aim with ◀ ▶, shoot with C. The keeper guesses a side.', FIELD.width / 2, 172);
  // Aim arrow over the goal.
  if (!pens.over && pens.phase === 'aim') {
    const ax = CENTRE_X + pens.aim * 120;
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(CENTRE_X, PITCH.y + PITCH.h - 120); ctx.lineTo(ax, CENTRE_Y - 40); ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(ax, CENTRE_Y - 40, 10, 0, Math.PI * 2); ctx.fill();
  }
  drawPlayers(ctx, world);
  drawBall(ctx, world);
  drawHud(ctx, world);
  drawTicker(ctx, world);
  drawPlayerNames(ctx, world);
}

function drawTraining(ctx, world) {
  drawBackground(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  const tr = world.training;
  panel(ctx, 340, 60, 600, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1d2b3a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('FREE-KICK TRAINING', FIELD.width / 2, 100);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`TARGETS ${tr.hits}/${tr.attempt}   ·   ${tr.score} PTS`, FIELD.width / 2, 140);
  ctx.font = '16px sans-serif';
  ctx.fillText(tr.done ? `Done — ${tr.hits}/10 targets. Press ENTER.` : 'Aim with ◀ ▶, shoot with C. Hit the glowing target.', FIELD.width / 2, 172);
  // Glowing target on the goal.
  const tz = [[PITCH.x + PITCH.w - 8, CENTRE_Y - 44], [PITCH.x + PITCH.w - 8, CENTRE_Y + 44], [PITCH.x + PITCH.w - 8, CENTRE_Y + 8]][tr.target];
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(tz[0], tz[1], 22 + Math.sin(world.time * 4) * 3, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(tz[0], tz[1], 6, 0, Math.PI * 2); ctx.fill();
  drawPlayers(ctx, world);
  drawBall(ctx, world);
  drawHud(ctx, world);
  drawTicker(ctx, world);
  drawPlayerNames(ctx, world);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    render(world) {
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      if (world.screen === SCREEN_TITLE) { drawTitle(ctx, world); return; }
      if (world.screen === SCREEN_LEDGER) { drawLedger(ctx, world); return; }
      if (world.screen === SCREEN_PENS) { drawPens(ctx, world); return; }
      if (world.screen === SCREEN_TRAINING) { drawTraining(ctx, world); return; }
      drawBackground(ctx, world);
      drawPitch(ctx);
      drawGoals(ctx);
      drawPlayers(ctx, world);
      drawBall(ctx, world); // the ball on top, so it never hides behind a player
      drawParticles(ctx, world);
      drawHud(ctx, world);
      drawGoalBanner(ctx, world);
      drawTicker(ctx, world);
      drawPlayerNames(ctx, world); // names last, so the banner never hides one
      if (world.screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.fillStyle = '#1d2b3a';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', FIELD.width / 2, 330);
        ctx.font = '18px sans-serif';
        ctx.fillText('Press P to resume · ENTER to quit to the title screen', FIELD.width / 2, 372);
      }
    },
  };
}
