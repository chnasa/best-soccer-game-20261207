// HARBOUR DERBY — the match simulation: players, ball physics, team AI,
// DERBY HEAT momentum, the clock, fouls, penalties, the Cup ladder and the
// full-time ledger. Pure logic, no drawing and no DOM: the renderer paints
// whatever this module says the world is.
import { BALL, CLOCK_RATE, CUP_TEAMS, FLOW, FORMATIONS, HEAT, MODES, PITCH, PLAYER, TEAMS, WIND } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_LEDGER = 'ledger';
export const SCREEN_PENS = 'pens';
export const SCREEN_TRAINING = 'training';

export const PHASE_KICKOFF = 'kickoff';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_HALFTIME = 'halftime';
export const PHASE_FULLTIME = 'fulltime';
export const PHASE_PENALTY = 'penalty';

const CENTRE_Y = PITCH.y + PITCH.h / 2;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

function makePlayer(teamDef, def, index, formationSpot, attackingRight) {
  const x = PITCH.x + formationSpot.x * PITCH.w;
  const y = PITCH.y + formationSpot.y * PITCH.h;
  return {
    id: `${teamDef.id}-${index}`, team: teamDef.id, name: def.name, role: def.role,
    speed: def.speed, shooting: def.shooting, passing: def.passing, staminaStat: def.stamina,
    x, y, vx: 0, vy: 0, homeX: x, homeY: y,
    stamina: 100, facing: attackingRight ? 0 : Math.PI,
    hasBall: false, tackleTimer: 0, shootTimer: 0, passTimer: 0, decideTimer: index * 0.13,
    goals: 0, passes: 0, tackles: 0, targetX: x, targetY: y,
    squash: 0, flash: 0,
  };
}

export function createWorld(random) {
  const world = {
    random,
    screen: SCREEN_TITLE,
    mode: MODES[0],
    formation: FORMATIONS[0],
    phase: PHASE_KICKOFF,
    phaseTimer: 0,
    clockSeconds: 0,
    half: 1,
    score: [0, 0],
    teams: [TEAMS[0], TEAMS[1]],
    players: [[], []],
    ball: { x: PITCH.x + PITCH.w / 2, y: CENTRE_Y, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, owner: null, trail: [], passTarget: null },
    heat: [HEAT.start, HEAT.start],
    passChain: [0, 0],
    teamShotTimer: [0, 0],
    stats: {
      shots: [0, 0], onTarget: [0, 0], fouls: [0, 0],
      possessionTicks: [0, 0], passes: [0, 0], saves: [0, 0],
    },
    wind: { speed: 4 + random.range(0, WIND.maxSpeed - 4), dir: random.chance(0.5) ? 1 : -1 },
    ticker: [],
    particles: [],
    crowdMood: 0.5,
    goalFlash: 0,
    lastScorer: null,
    cup: { round: 0, label: '', results: [], champion: false },
    pens: { round: 0, kicks: [0, 0], taken: [0, 0], phase: 'aim', aim: 0, over: false, winner: -1, log: [] },
    training: { attempt: 0, hits: 0, score: 0, target: 0, phase: 'aim', done: false },
    ledger: null,
    controlled: null,
    time: 0,
    frame: 0,
    pausedForShot: false,
  };
  resetPositions(world, 0);
  return world;
}

/** Place every player on their formation spot; the kicking-off team gets the ball. */
export function resetPositions(world, kickoffTeam) {
  const spots = world.formation.spots;
  world.teams.forEach((teamDef, t) => {
    const attackingRight = t === 0;
    const list = [];
    teamDef.players.forEach((def, i) => {
      let spot;
      if (def.role === 'GK') spot = { x: 0.045, y: 0.5 };
      else spot = spots[i - 1];
      const p = makePlayer(teamDef, def, i, spot, attackingRight);
      if (!attackingRight) { p.x = PITCH.x + PITCH.w - (p.x - PITCH.x); p.homeX = p.x; p.facing = 0; }
      list.push(p);
    });
    world.players[t] = list;
  });
  const b = world.ball;
  b.x = PITCH.x + PITCH.w / 2; b.y = CENTRE_Y; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.spin = 0;
  b.owner = null; b.trail = []; b.passTarget = null;
  const kicker = world.players[kickoffTeam][4];
  giveBall(world, kicker);
  world.controlled = nearestOutfield(world, 0);
}

function giveBall(world, player) {
  if (world.ball.owner) world.ball.owner.hasBall = false;
  world.ball.owner = player;
  player.hasBall = true;
  world.ball.x = player.x + Math.cos(player.facing) * 16;
  world.ball.y = player.y + Math.sin(player.facing) * 16;
  world.ball.vx = 0; world.ball.vy = 0; world.ball.z = 0; world.ball.vz = 0; world.ball.spin = 0;
  world.ball.passTarget = null;
  world.ball.shot = false;
}

function nearestOutfield(world, team) {
  const b = world.ball;
  let best = null; let bestD = Infinity;
  for (const p of world.players[team]) {
    if (p.role === 'GK') continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function addTicker(world, text) {
  world.ticker.push({ clock: world.clockSeconds, text });
  if (world.ticker.length > 4) world.ticker.shift();
}

function addHeat(world, team, amount) {
  world.heat[team] = clamp(world.heat[team] + amount, 0, 100);
}

function heatBonus(world, team) {
  return world.heat[team] >= HEAT.hotThreshold ? 1 : 0;
}

function clockText(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function clockString(world) { return clockText(world.clockSeconds); }

/** Start a match in the chosen mode. */
export function startMatch(world, modeId, formationId) {
  world.mode = MODES.find((m) => m.id === modeId) ?? MODES[0];
  world.formation = FORMATIONS.find((f) => f.id === formationId) ?? FORMATIONS[0];
  world.score = [0, 0];
  world.clockSeconds = 0;
  world.half = 1;
  world.heat = [HEAT.start, HEAT.start];
  world.passChain = [0, 0];
  world.stats = { shots: [0, 0], onTarget: [0, 0], fouls: [0, 0], possessionTicks: [0, 0], passes: [0, 0], saves: [0, 0] };
  world.ticker = [];
  world.particles = [];
  world.ledger = null;
  world.crowdMood = 0.5;
  if (world.mode.id === 'cup') {
    const keepCup = world.cup.continuing === true;
    if (!keepCup) {
      world.cup = { round: 0, label: 'QUARTER-FINAL', results: [], champion: false, continuing: false };
    }
    world.teams[1] = { ...CUP_TEAMS[world.cup.round], players: TEAMS[1].players, kit: 'green' };
    addTicker(world, `HARBOUR CUP — ${world.cup.label} vs ${world.teams[1].name}`);
  } else if (world.mode.id === 'pens') {
    world.teams[1] = TEAMS[1];
    startPens(world);
    return;
  } else if (world.mode.id === 'training') {
    world.teams[1] = TEAMS[1];
    startTraining(world);
    return;
  } else {
    world.teams[1] = TEAMS[1];
  }
  world.screen = SCREEN_PLAY;
  world.phase = PHASE_KICKOFF;
  world.phaseTimer = FLOW.kickoffPause;
  resetPositions(world, 0);
  addTicker(world, `KICK-OFF — ${world.teams[0].name} vs ${world.teams[1].name}`);
  addTicker(world, `Wind ${world.wind.speed.toFixed(0)} km/h ${world.wind.dir > 0 ? '→ east' : '← west'}`);
}

// ---------------------------------------------------------------------------
// Penalties + training (their own small games on the same pitch)
// ---------------------------------------------------------------------------
function startPens(world) {
  world.screen = SCREEN_PENS;
  world.pens = { round: 0, kicks: [0, 0], taken: [0, 0], phase: 'aim', aim: 0, over: false, winner: -1, log: [] };
  resetPositions(world, 0);
  world.ball.x = PITCH.x + PITCH.w * 0.78; world.ball.y = CENTRE_Y;
  world.ball.owner = null;
  addTicker(world, 'PENALTY SHOOTOUT — aim with ◀ ▶, shoot with C');
}

function startTraining(world) {
  world.screen = SCREEN_TRAINING;
  world.training = { attempt: 0, hits: 0, score: 0, target: 0, phase: 'aim', done: false };
  resetPositions(world, 0);
  world.ball.x = PITCH.x + PITCH.w * 0.72; world.ball.y = CENTRE_Y + 60;
  world.ball.owner = null;
  placeTrainingTarget(world);
  addTicker(world, 'FREE-KICK TRAINING — 10 kicks, hit the glowing target');
}

function placeTrainingTarget(world) {
  world.training.target = world.random.int(0, 2); // 0 top-left, 1 top-right, 2 bottom-centre
}

// ---------------------------------------------------------------------------
// Actions: pass, shoot, tackle, sprint — the six skills the game counts.
// ---------------------------------------------------------------------------
export function passBall(world, player) {
  if (!player.hasBall || world.phase !== PHASE_PLAY) return false;
  // One pass per player per 0.8 s: passing is a decision, not a panic button.
  if (player.passTimer > 0) return false;
  player.passTimer = 0.8;
  const team = player.team === world.teams[0].id ? 0 : 1;
  const mates = world.players[team].filter((p) => p !== player && p.role !== 'GK');
  const goalX = team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  let best = null; let bestScore = -Infinity;
  for (const m of mates) {
    const forward = team === 0 ? (m.x - player.x) : (player.x - m.x);
    const d = dist(player.x, player.y, m.x, m.y);
    if (d < 30) continue;
    // Prefer a team-mate ahead of the ball and open (far from opponents).
    let nearestOpp = Infinity;
    for (const o of world.players[1 - team]) nearestOpp = Math.min(nearestOpp, dist(o.x, o.y, m.x, m.y));
    const score = forward * 1.2 + nearestOpp * 0.8 - d * 0.25 + world.random.range(0, 30);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (!best) return false;
  const b = world.ball;
  player.hasBall = false;
  b.owner = null;
  const dx = best.x - player.x; const dy = best.y - player.y;
  const d = Math.hypot(dx, dy) || 1;
  const lead = 0.25;
  // A keeper distributes with a long punt to the farthest open mate.
  const punt = player.role === 'GK' ? 1.4 : 1;
  b.vx = (dx / d) * PLAYER.passSpeed * punt + best.vx * lead;
  b.vy = (dy / d) * PLAYER.passSpeed * punt + best.vy * lead;
  b.passTarget = best;
  b.shot = false;
  b.z = 0;
  player.passes += 1;
  world.stats.passes[team] += 1;
  world.passChain[team] += 1;
  if (world.passChain[team] >= 3) addHeat(world, team, HEAT.passChain);
  return true;
}

export function shootBall(world, player, curveDir = 0) {
  if (!player.hasBall || world.phase !== PHASE_PLAY) return false;
  const team = player.team === world.teams[0].id ? 0 : 1;
  // One shot per player per 1.2 s, one per team per 1.0 s: a shot is a
  // decision, not a machine gun — a rebound is not an instant re-shoot.
  if (player.shootTimer > 0 || world.teamShotTimer[team] > 0) return false;
  player.shootTimer = 1.2;
  world.teamShotTimer[team] = 4.0;
  const goalX = team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = CENTRE_Y + world.random.range(-PITCH.goalHalf * 0.7, PITCH.goalHalf * 0.7);
  const b = world.ball;
  player.hasBall = false;
  b.owner = null;
  const dx = goalX - player.x; const dy = goalY - player.y;
  const d = Math.hypot(dx, dy) || 1;
  // Shot error shrinks with shooting stat and with DERBY HEAT, and grows
  // with distance: a long shot is a hopeful shot.
  const errBase = (100 - player.shooting) / 100 * 60 * (0.6 + d / 600);
  const err = errBase * (heatBonus(world, team) ? 0.9 : 1) * (world.heat[team] < HEAT.coldThreshold ? 1.15 : 1);
  const aimY = goalY + world.random.range(-err, err);
  const ndx = goalX - player.x; const ndy = aimY - player.y;
  const nd = Math.hypot(ndx, ndy) || 1;
  const power = PLAYER.shotSpeed * (0.85 + player.shooting / 400);
  b.vx = (ndx / nd) * power;
  b.vy = (ndy / nd) * power;
  b.z = 2; b.vz = 140 + world.random.range(0, 50); // a shot rises a little, under the bar
  b.spin = curveDir * 160; // curve: the ball bends while it flies
  b.passTarget = null;
  b.shot = true; // only a shot can be saved; a pass near the keeper is not
  b.saveAttempted = false;
  world.stats.shots[team] += 1;
  if (Math.abs(aimY - CENTRE_Y) < PITCH.goalHalf) world.stats.onTarget[team] += 1;
  return true;
}

export function tackleAttempt(world, player) {
  if (player.tackleTimer > 0 || world.phase !== PHASE_PLAY) return false;
  player.tackleTimer = PLAYER.tackleCooldown;
  const team = player.team === world.teams[0].id ? 0 : 1;
  const carrier = world.ball.owner;
  if (!carrier || carrier.team === player.team) return false;
  const d = dist(player.x, player.y, carrier.x, carrier.y);
  if (d > PLAYER.tackleRange + 14) return false;
  // Tackle from behind fouls sometimes; a clean tackle wins the ball + HEAT.
  const behind = Math.abs(Math.atan2(carrier.y - player.y, carrier.x - player.x) - carrier.facing) < 1.1;
  if (behind && world.random.chance(0.35)) {
    world.stats.fouls[team] += 1;
    addTicker(world, `FOUL — ${player.name} late on ${carrier.name}`);
    addHeat(world, team, -2);
    return true;
  }
  const winChance = 0.6 + (player.speed - carrier.speed) / 300;
  if (world.random.chance(winChance)) {
    giveBall(world, player);
    player.tackles += 1;
    addHeat(world, team, HEAT.cleanTackle);
    addTicker(world, `CLEAN TACKLE — ${player.name} wins it back`);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Goals, kick-off, full-time
// ---------------------------------------------------------------------------
function spawnConfetti(world, x, y, colour) {
  for (let i = 0; i < 42; i += 1) {
    world.particles.push({
      x, y,
      vx: world.random.range(-260, 260), vy: world.random.range(-320, 40),
      colour: world.random.pick([colour, '#ffd23e', '#ffffff', '#2ec4b6']),
      life: world.random.range(0.8, 1.6), size: world.random.range(3, 7),
    });
  }
}

function onGoal(world, team) {
  world.score[team] += 1;
  const scorer = world.ball.owner ?? world.players[team][4];
  if (scorer) scorer.goals += 1;
  world.lastScorer = scorer ? scorer.name : '';
  // The ball stops dead in the net: it must never score twice.
  world.ball.vx = 0; world.ball.vy = 0; world.ball.vz = 0; world.ball.spin = 0;
  addHeat(world, team, HEAT.goal);
  addHeat(world, 1 - team, HEAT.conceded);
  world.passChain = [0, 0];
  world.crowdMood = Math.min(1, world.crowdMood + 0.25);
  world.goalFlash = 1;
  spawnConfetti(world, team === 0 ? PITCH.x + PITCH.w - 20 : PITCH.x + 20, CENTRE_Y, world.teams[team].colour);
  addTicker(world, `GOAL! ${world.teams[team].name} ${world.score[0]}-${world.score[1]} — ${world.lastScorer}`);
  world.phase = PHASE_GOAL;
  world.phaseTimer = FLOW.goalCelebration;
}

function computeLedger(world) {
  const [s0, s1] = world.score;
  const totalTicks = world.stats.possessionTicks[0] + world.stats.possessionTicks[1] || 1;
  const poss = [
    Math.round((world.stats.possessionTicks[0] / totalTicks) * 100),
    Math.round((world.stats.possessionTicks[1] / totalTicks) * 100),
  ];
  let best = null; let bestScore = -1;
  for (const team of world.players) {
    for (const p of team) {
      const v = p.goals * 3 + p.passes * 1 + p.tackles * 1;
      if (v > bestScore) { bestScore = v; best = p; }
    }
  }
  const rating = clamp(1 + Math.round((s0 * 1.2 + world.stats.onTarget[0] * 0.4 + poss[0] / 25) / 2), 1, 5);
  return {
    score: [...world.score], shots: [...world.stats.shots],
    onTarget: [...world.stats.onTarget], possession: poss,
    fouls: [...world.stats.fouls], passes: [...world.stats.passes],
    bestPlayer: best ? best.name : '—', bestTeam: best ? best.team : '',
    rating, winner: s0 > s1 ? 0 : s1 > s0 ? 1 : -1,
    mode: world.mode.name, cupLabel: world.cup.label,
  };
}

export function endMatch(world) {
  world.phase = PHASE_FULLTIME;
  if (world.score[0] === world.score[1] && (world.mode.id === 'quick' || world.mode.id === 'cup')) {
    addTicker(world, 'FULL-TIME — level! Straight to penalties');
    startPens(world);
    world.pens.fromMatch = true;
    return;
  }
  world.ledger = computeLedger(world);
  world.screen = SCREEN_LEDGER;
  if (world.mode.id === 'cup') {
    world.cup.results.push({ round: world.cup.label, score: [...world.score] });
    if (world.score[0] > world.score[1]) {
      if (world.cup.round >= 2) { world.cup.champion = true; addTicker(world, 'CHAMPIONS! The Harbour Cup is yours'); }
      else {
        world.cup.round += 1;
        world.cup.label = world.cup.round === 1 ? 'SEMI-FINAL' : 'FINAL';
        world.cup.continuing = true;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// AI: one decision tick per player, staggered so the load spreads.
// ---------------------------------------------------------------------------
function aiDecide(world, player, dt) {
  const team = player.team === world.teams[0].id ? 0 : 1;
  const b = world.ball;
  const goalX = team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  const ownGoalX = team === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const myTeamHasBall = b.owner && b.owner.team === player.team;

  if (player.role === 'GK') {
    // A keeper who caught the ball distributes it upfield.
    if (b.owner === player) { passBall(world, player); player.targetX = player.homeX; player.targetY = player.homeY; return; }
    // The keeper tracks the ball along the goal line and dives at shots —
    // but only once the ball is close: a keeper who reads every shot from
    // midfield would save everything and no match would ever score.
    const distToGoal = Math.abs(b.x - ownGoalX);
    // The keeper holds the centre of the goal and only dives once a shot
    // is close: a keeper who tracks every ball from midfield would save
    // everything and no match would ever score.
    const shotComing = !b.owner && b.shot && Math.abs(b.vx) > 420 && distToGoal < 300 && ((team === 0 && b.vx < 0) || (team === 1 && b.vx > 0));
    const guardX = ownGoalX + (team === 0 ? 14 : -14);
    let ty = CENTRE_Y + (b.y - CENTRE_Y) * 0.3;
    // A dive reads the shot: head for where the ball WILL cross the line,
    // not where it is now.
    if (shotComing) {
      const tGoal = distToGoal / Math.max(1, Math.abs(b.vx));
      ty = clamp(b.y + b.vy * tGoal, CENTRE_Y - PITCH.goalHalf, CENTRE_Y + PITCH.goalHalf);
    }
    player.targetX = guardX; player.targetY = clamp(ty, CENTRE_Y - PITCH.goalHalf - 10, CENTRE_Y + PITCH.goalHalf + 10);
    player.keeperRush = shotComing;
    return;
  }

  if (b.owner === player) {
    // With the ball: shoot when close, pass when pressed, dribble otherwise.
    // A pressed carrier sometimes knocks it past the presser instead of
    // passing, so the AI attack does not die the moment it is touched.
    const dGoal = dist(player.x, player.y, goalX, CENTRE_Y);
    let nearestOpp = Infinity;
    for (const o of world.players[1 - team]) nearestOpp = Math.min(nearestOpp, dist(o.x, o.y, player.x, player.y));
    if (dGoal < 480 && world.random.chance(0.9)) { shootBall(world, player, world.random.pick([-1, 0, 1])); return; }
    if (nearestOpp < 46 && world.random.chance(0.5)) { passBall(world, player); return; }
    // Dribble toward goal, drifting to the open side — and sidestepping a
    // presser who is right on top of the carrier.
    const side = world.random.chance(0.5) ? 1 : -1;
    player.targetX = goalX + (team === 0 ? -40 : 40);
    player.targetY = clamp(player.y + (nearestOpp < 60 ? side * 120 : world.random.range(-90, 90)), PITCH.y + 30, PITCH.y + PITCH.h - 30);
    return;
  }

  if (myTeamHasBall) {
    // Support: push up to the formation spot, shifted toward the ball —
    // but not camped in the box: the shift is small so the defence has
    // room to win the ball back.
    const shift = team === 0 ? 45 : -45;
    player.targetX = clamp(player.homeX + shift * 0.6, PITCH.x + 20, PITCH.x + PITCH.w - 20);
    player.targetY = clamp(player.homeY + (b.y - CENTRE_Y) * 0.25, PITCH.y + 20, PITCH.y + PITCH.h - 20);
    return;
  }

  // Defending: the nearest outfielder presses, the rest fall goal-side —
  // and when the ball is close to our goal, a second defender steps up
  // to cut the shooting lane (a lone presser never stops a good attack).
  const presser = nearestOutfield(world, team);
  if (presser === player) {
    // The presser sprints when the carrier is near our goal.
    const nearGoal = b.owner && Math.abs(b.x - ownGoalX) < 400;
    player.targetX = b.x; player.targetY = b.y;
    player.sprinting = !!nearGoal;
    if (b.owner && dist(player.x, player.y, b.owner.x, b.owner.y) < PLAYER.tackleRange && world.random.chance(0.6)) {
      tackleAttempt(world, player);
    }
    return;
  }
  const ownGoalDist = Math.abs(b.x - ownGoalX);
  if (ownGoalDist < 380 && b.owner) {
    const sorted = [...world.players[team]].filter((p) => p.role !== 'GK').sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y));
    if (sorted[1] === player) {
      // Second defender: stand between the ball and the goal.
      player.targetX = clamp(b.x + (team === 0 ? -70 : 70), PITCH.x + 20, PITCH.x + PITCH.w - 20);
      player.targetY = clamp(b.y + (CENTRE_Y - b.y) * 0.3, PITCH.y + 20, PITCH.y + PITCH.h - 20);
      return;
    }
  }
  const gx = ownGoalX + (team === 0 ? 120 : -120);
  player.targetX = clamp((player.homeX + gx) / 2, PITCH.x + 20, PITCH.x + PITCH.w - 20);
  player.targetY = clamp(player.homeY + (b.y - CENTRE_Y) * 0.3, PITCH.y + 20, PITCH.y + PITCH.h - 20);
}

function movePlayerToward(world, player, tx, ty, dt, sprinting, speedMul = 1) {
  const dx = tx - player.x; const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { player.vx *= 0.8; player.vy *= 0.8; return; }
  let speed = PLAYER.baseSpeed * (0.72 + player.speed / 220) * speedMul;
  if (sprinting && player.stamina > 5) {
    speed += PLAYER.sprintBonus * (heatBonus(world, player.team === world.teams[0].id ? 0 : 1) ? 1.08 : 1);
    player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + PLAYER.staminaRegen * dt);
  }
  if (player.hasBall) speed *= 0.95; // dribbling is nearly as fast as running free
  player.vx = (dx / d) * speed;
  player.vy = (dy / d) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.facing = Math.atan2(player.vy, player.vx);
  player.x = clamp(player.x, PITCH.x - 10, PITCH.x + PITCH.w + 10);
  player.y = clamp(player.y, PITCH.y + 6, PITCH.y + PITCH.h - 6);
}

// ---------------------------------------------------------------------------
// The per-frame update. Fixed step, called from main.js.
// ---------------------------------------------------------------------------
export function update(world, input, dt) {
  // Pause toggles even while paused, and a paused game is fully frozen:
  // no clock, no frames, no particles — the playtest asserts this.
  if (input.pressed('pause') && (world.screen === SCREEN_PLAY || world.screen === SCREEN_PAUSED)) {
    world.screen = world.screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
  }
  if (world.screen === SCREEN_PAUSED) return;

  world.time += dt;
  world.frame += 1;
  for (let t = 0; t < 2; t += 1) world.teamShotTimer[t] = Math.max(0, world.teamShotTimer[t] - dt);
  if (world.goalFlash > 0) world.goalFlash = Math.max(0, world.goalFlash - dt * 0.8);
  for (const p of world.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  if (world.screen === SCREEN_TITLE) {
    updateTitle(world, input);
    return;
  }
  if (world.screen === SCREEN_LEDGER) {
    if (input.pressed('confirm')) {
      // Cup winners go straight to the next round.
      if (world.mode.id === 'cup' && world.cup.continuing && !world.cup.champion) {
        startMatch(world, 'cup', world.formation.id);
      } else world.screen = SCREEN_TITLE;
    }
    return;
  }
  if (world.screen === SCREEN_PENS) { updatePens(world, input, dt); return; }
  if (world.screen === SCREEN_TRAINING) { updateTraining(world, input, dt); return; }
  if (world.screen !== SCREEN_PLAY) return;

  // --- match phases ---
  if (world.phase === PHASE_GOAL || world.phase === PHASE_KICKOFF) {
    world.phaseTimer -= dt;
    if (world.phaseTimer <= 0) {
      if (world.phase === PHASE_GOAL) { resetPositions(world, world.score[0] > world.score[1] ? 1 : 0); }
      world.phase = PHASE_PLAY;
    }
    stepBallLoose(world, dt);
    return;
  }
  if (world.phase === PHASE_HALFTIME) {
    world.phaseTimer -= dt;
    if (world.phaseTimer <= 0) {
      world.half = 2;
      resetPositions(world, 1);
      world.phase = PHASE_PLAY;
      addTicker(world, 'SECOND HALF — underway');
    }
    return;
  }
  if (world.phase !== PHASE_PLAY) return;

  // Clock: 90 game-minutes in ~3 real minutes.
  world.clockSeconds += CLOCK_RATE * dt;
  if (world.clockSeconds >= 45 * 60 && world.half === 1) {
    world.clockSeconds = 45 * 60;
    world.phase = PHASE_HALFTIME;
    world.phaseTimer = FLOW.halfTime;
    addTicker(world, 'HALF-TIME');
    return;
  }
  if (world.clockSeconds >= 90 * 60) {
    world.clockSeconds = 90 * 60;
    endMatch(world);
    return;
  }

  // Possession: whoever owns the ball owns the clock.
  if (world.ball.owner) {
    const t = world.ball.owner.team === world.teams[0].id ? 0 : 1;
    world.stats.possessionTicks[t] += 1;
  }

  // --- player control: team 0 is the player; the controlled player is the
  // nearest outfielder to the ball, switching as play moves. ---
  world.controlled = nearestOutfield(world, 0);
  const ctrl = world.controlled;
  const b = world.ball;
  if (ctrl && b.owner === ctrl) {
    const mx = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    const my = (input.held('down') ? 1 : 0) - (input.held('up') ? 1 : 0);
    const len = Math.hypot(mx, my) || 1;
    const sprinting = input.held('sprint');
    let speed = PLAYER.baseSpeed * (0.72 + ctrl.speed / 220) * 0.95;
    if (sprinting && ctrl.stamina > 5) {
      speed += PLAYER.sprintBonus * (heatBonus(world, 0) ? 1.08 : 1);
      ctrl.stamina = Math.max(0, ctrl.stamina - PLAYER.sprintDrain * dt);
    } else ctrl.stamina = Math.min(100, ctrl.stamina + PLAYER.staminaRegen * dt);
    ctrl.vx = (mx / len) * speed; ctrl.vy = (my / len) * speed;
    if (mx !== 0 || my !== 0) ctrl.facing = Math.atan2(my, mx);
    ctrl.x = clamp(ctrl.x + ctrl.vx * dt, PITCH.x - 10, PITCH.x + PITCH.w + 10);
    ctrl.y = clamp(ctrl.y + ctrl.vy * dt, PITCH.y + 6, PITCH.y + PITCH.h - 6);
    if (input.pressed('pass')) passBall(world, ctrl);
    if (input.pressed('shoot')) {
      const curve = (input.held('left') ? -1 : 0) + (input.held('right') ? 1 : 0);
      shootBall(world, ctrl, curve);
    }
  } else if (ctrl) {
    // Off the ball: chase it; tackle when close.
    movePlayerToward(world, ctrl, b.x, b.y, dt, input.held('sprint'));
    if (input.pressed('tackle')) tackleAttempt(world, ctrl);
    if (input.pressed('pass') && b.owner && b.owner.team !== world.teams[0].id) tackleAttempt(world, ctrl);
  }

  // --- AI for everyone else ---
  for (let t = 0; t < 2; t += 1) {
    for (const p of world.players[t]) {
      if (p === ctrl) continue;
      p.decideTimer -= dt;
      if (p.decideTimer <= 0) { aiDecide(world, p, dt); p.decideTimer = 0.22 + world.random.range(0, 0.1); }
      if (p.role === 'GK') movePlayerToward(world, p, p.targetX, p.targetY, dt, false, p.keeperRush ? 0.85 : 1);
      else movePlayerToward(world, p, p.targetX, p.targetY, dt, p.sprinting === true);
      if (p.tackleTimer > 0) p.tackleTimer -= dt;
      if (p.shootTimer > 0) p.shootTimer -= dt;
      if (p.passTimer > 0) p.passTimer -= dt;
    }
  }
  if (ctrl && ctrl.tackleTimer > 0) ctrl.tackleTimer -= dt;
  if (ctrl && ctrl.shootTimer > 0) ctrl.shootTimer -= dt;
  if (ctrl && ctrl.passTimer > 0) ctrl.passTimer -= dt;

  // Separation: players never pile on top of each other. Two relaxation
  // passes, because a crowd converging on the ball pushes pairs back
  // together after the first pass.
  const all = [...world.players[0], ...world.players[1]];
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < all.length; i += 1) {
      for (let j = i + 1; j < all.length; j += 1) {
        const a = all[i]; const b = all[j];
        const dx = b.x - a.x; const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01 && d < 36) {
          const push = (36 - d) / 2;
          const nx = dx / d; const ny = dy / d;
          a.x = clamp(a.x - nx * push, PITCH.x - 10, PITCH.x + PITCH.w + 10);
          a.y = clamp(a.y - ny * push, PITCH.y + 6, PITCH.y + PITCH.h - 6);
          b.x = clamp(b.x + nx * push, PITCH.x - 10, PITCH.x + PITCH.w + 10);
          b.y = clamp(b.y + ny * push, PITCH.y + 6, PITCH.y + PITCH.h - 6);
        }
      }
    }
  }

  stepBall(world, dt);
}

function stepBallLoose(world, dt) {
  const b = world.ball;
  if (b.owner) {
    b.x = b.owner.x + Math.cos(b.owner.facing) * 16;
    b.y = b.owner.y + Math.sin(b.owner.facing) * 16;
  }
  stepBall(world, dt);
}

function stepBall(world, dt) {
  const b = world.ball;
  // Ball trail: the last positions, drawn as a fading line.
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 14) b.trail.shift();

  if (b.owner) {
    b.x = b.owner.x + Math.cos(b.owner.facing) * 16;
    b.y = b.owner.y + Math.sin(b.owner.facing) * 16;
    return;
  }

  // Wind bends a flying ball; curve spin bends a shot.
  const air = b.z > 0.5 ? 1 : 0.25;
  b.vx += world.wind.speed * world.wind.dir * air * dt * 1.6;
  if (b.spin !== 0) {
    b.vy += b.spin * dt;
    b.spin *= (1 - 1.4 * dt);
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const drag = Math.max(0, 1 - BALL.friction * dt);
  b.vx *= drag; b.vy *= drag;
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 620 * dt; // gravity on a rising shot
    if (b.z <= 0) { b.z = 0; b.vz = 0; b.spin = 0; }
  }

  // Goals: through the mouth, past the line. Only during live play: once
  // the ball is in the net the celebration phase runs, and the same ball
  // must never score twice as it rolls on through the net.
  if (world.phase === PHASE_PLAY) {
    if (b.x > PITCH.x + PITCH.w + PITCH.goalDepth && Math.abs(b.y - CENTRE_Y) < PITCH.goalHalf && b.z < 48) {
      onGoal(world, 0);
      return;
    }
    if (b.x < PITCH.x - PITCH.goalDepth && Math.abs(b.y - CENTRE_Y) < PITCH.goalHalf && b.z < 48) {
      onGoal(world, 1);
      return;
    }
  }

  // Sidelines and end walls bounce the ball back (arcade rules: play flows).
  if (b.y < PITCH.y + BALL.radius) { b.y = PITCH.y + BALL.radius; b.vy = Math.abs(b.vy) * 0.55; }
  if (b.y > PITCH.y + PITCH.h - BALL.radius) { b.y = PITCH.y + PITCH.h - BALL.radius; b.vy = -Math.abs(b.vy) * 0.55; }
  if (b.x < PITCH.x - PITCH.goalDepth) { b.x = PITCH.x - PITCH.goalDepth; b.vx = Math.abs(b.vx) * 0.5; }
  if (b.x > PITCH.x + PITCH.w + PITCH.goalDepth) { b.x = PITCH.x + PITCH.w + PITCH.goalDepth; b.vx = -Math.abs(b.vx) * 0.5; }

  // Pickups: the nearest player to a loose ball takes it; a pass goes to
  // its intended receiver first, and a keeper can save a fast shot.
  const speed = Math.hypot(b.vx, b.vy);
  let best = null; let bestD = Infinity;
  for (let t = 0; t < 2; t += 1) {
    for (const p of world.players[t]) {
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < bestD) { bestD = d; best = p; }
    }
  }
  if (b.passTarget && dist(b.passTarget.x, b.passTarget.y, b.x, b.y) < 26 && speed < 700) {
    const prevOwnerTeam = b.passTarget.team === world.teams[0].id ? 0 : 1;
    giveBall(world, b.passTarget);
    return;
  }
  if (best && bestD < PLAYER.radius + BALL.radius + 4) {
    const team = best.team === world.teams[0].id ? 0 : 1;
    if (best.role === 'GK' && b.shot && speed > 480 && bestD < 20 && !b.saveAttempted) {
      // The keeper gets ONE attempt per shot: the roll happens here and
      // never again for this ball, beaten or saved.
      b.saveAttempted = true;
      if (world.random.chance(0.9)) {
      // A save! Half the time the keeper CATCHES it and keeps it — the
      // attack ends and his team builds from the back. Otherwise he
      // parries it upfield, where it is no longer a shot.
      if (world.random.chance(0.5)) {
        giveBall(world, best);
        world.stats.saves[team] += 1;
        addHeat(world, team, HEAT.save);
        addTicker(world, `CAUGHT! ${best.name} holds the shot`);
        return;
      }
      // A parry clears the ball upfield, not back to the shooter's feet.
      // The parried ball is no longer a shot: it cannot be "saved" twice.
      b.shot = false;
      b.vx = -b.vx * 0.7 + world.random.range(-150, 150);
      b.vy = world.random.range(-380, 380);
      b.z = 4; b.vz = 160;
      world.stats.saves[team] += 1;
      addHeat(world, team, HEAT.save);
      addTicker(world, `SAVE! ${best.name} denies the shot`);
      return;
      }
    }
    if (speed < 520) {
      const prevTeam = b.passTarget ? null : null;
      giveBall(world, best);
      if (b.passTarget) world.passChain[team] = world.passChain[team]; // chain keeps counting
    }
  }

  // Interception: a defender stepping into a pass lane steals it.
  if (b.passTarget && speed > 200) {
    for (let t = 0; t < 2; t += 1) {
      for (const p of world.players[t]) {
        if (p === b.passTarget) continue;
        if (dist(p.x, p.y, b.x, b.y) < 22 && speed < 700) {
          const team = p.team === world.teams[0].id ? 0 : 1;
          giveBall(world, p);
          world.passChain[1 - team] = 0;
          addHeat(world, 1 - team, HEAT.lostBall);
          addTicker(world, `INTERCEPTED — ${p.name} reads the pass`);
          return;
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Title screen: pick a mode and a formation with mouse or keys.
// ---------------------------------------------------------------------------
function updateTitle(world, input) {
  const m = world.mouse;
  if (m && m.clicked) {
    // Mode + formation rows are drawn at y = 344 + i*34 (text baseline);
    // the clickable band runs y 330..480.
    const rowIdx = Math.floor((m.clickY - 330) / 34);
    if (m.clickX > 90 && m.clickX < 590 && rowIdx >= 0 && rowIdx < MODES.length) {
      world.mode = MODES[rowIdx];
    }
    if (m.clickX > 690 && m.clickX < 1190 && rowIdx >= 0 && rowIdx < FORMATIONS.length) {
      world.formation = FORMATIONS[rowIdx];
    }
    if (m.clickX > 490 && m.clickX < 790 && m.clickY > 560 && m.clickY < 616) {
      startMatch(world, world.mode.id, world.formation.id);
    }
  }
  if (input.pressed('confirm')) startMatch(world, world.mode.id, world.formation.id);
}

// ---------------------------------------------------------------------------
// Penalty shootout: aim with left/right, shoot with C. The keeper dives
// on a seeded guess; the player takes 5 kicks, the AI takes 5.
// ---------------------------------------------------------------------------
function updatePens(world, input, dt) {
  const pens = world.pens;
  if (pens.over) {
    if (input.pressed('confirm')) {
      if (pens.fromMatch && world.score[0] !== world.score[1]) {
        world.ledger = computeLedger(world);
        world.screen = SCREEN_LEDGER;
      } else world.screen = SCREEN_TITLE;
    }
    return;
  }
  if (pens.phase === 'aim') {
    if (input.pressed('left')) pens.aim = clamp(pens.aim - 1, -1, 1);
    if (input.pressed('right')) pens.aim = clamp(pens.aim + 1, -1, 1);
    if (input.pressed('shoot')) {
      const keeperDive = world.random.int(-1, 1);
      const scored = keeperDive !== pens.aim || world.random.chance(0.25);
      const kickerIsPlayer = pens.round % 2 === 0;
      const team = kickerIsPlayer ? 0 : 1;
      if (scored) {
        pens.kicks[team] += 1;
        if (kickerIsPlayer) world.score[0] += 1; else world.score[1] += 1;
        addTicker(world, `PENALTY SCORED — ${world.teams[team].name} ${pens.kicks[0]}-${pens.kicks[1]}`);
        spawnConfetti(world, PITCH.x + PITCH.w - 30, CENTRE_Y, world.teams[team].colour);
      } else {
        addTicker(world, `SAVED! The keeper reads it — ${pens.kicks[0]}-${pens.kicks[1]}`);
      }
      pens.taken[team] += 1;
      pens.round += 1;
      pens.phase = 'result';
      pens.timer = 1.4;
      // AI kicks resolve instantly on the next aim phase.
      if (pens.round % 2 === 1 && !pens.over) {
        pens.phase = 'ai';
        pens.timer = 0.9;
      }
      checkPensOver(world);
    }
  } else if (pens.phase === 'ai') {
    pens.timer -= dt;
    if (pens.timer <= 0) {
      const keeperDive = world.random.int(-1, 1);
      const aiAim = world.random.int(-1, 1);
      const scored = keeperDive !== aiAim || world.random.chance(0.2);
      if (scored) {
        pens.kicks[1] += 1;
        world.score[1] += 1;
        addTicker(world, `AI scores its penalty — ${pens.kicks[0]}-${pens.kicks[1]}`);
      } else addTicker(world, `AI penalty SAVED — ${pens.kicks[0]}-${pens.kicks[1]}`);
      pens.taken[1] += 1;
      pens.round += 1;
      pens.phase = 'aim';
      checkPensOver(world);
    }
  } else if (pens.phase === 'result') {
    pens.timer -= dt;
    if (pens.timer <= 0 && !pens.over) pens.phase = 'aim';
  }
}

function checkPensOver(world) {
  const pens = world.pens;
  const left = [5 - pens.taken[0], 5 - pens.taken[1]];
  if (pens.taken[0] >= 5 && pens.taken[1] >= 5) {
    if (pens.kicks[0] !== pens.kicks[1]) { pens.over = true; pens.winner = pens.kicks[0] > pens.kicks[1] ? 0 : 1; }
    // Sudden death continues: rounds keep alternating.
  } else if (pens.kicks[0] > pens.kicks[1] + left[1] || pens.kicks[1] > pens.kicks[0] + left[0]) {
    pens.over = true; pens.winner = pens.kicks[0] > pens.kicks[1] ? 0 : 1;
  }
  if (pens.over) addTicker(world, `${world.teams[pens.winner].name} WIN THE SHOOTOUT ${pens.kicks[0]}-${pens.kicks[1]}`);
}

// ---------------------------------------------------------------------------
// Free-kick training: 10 kicks at a glowing target on the goal.
// ---------------------------------------------------------------------------
function updateTraining(world, input, dt) {
  const tr = world.training;
  if (tr.done) {
    if (input.pressed('confirm')) world.screen = SCREEN_TITLE;
    return;
  }
  if (tr.phase === 'aim') {
    if (input.pressed('left')) tr.aim = clamp((tr.aim ?? 0) - 1, -1, 1);
    if (input.pressed('right')) tr.aim = clamp((tr.aim ?? 0) + 1, -1, 1);
    if (input.pressed('shoot')) {
      const targetZone = tr.target; // 0 left, 1 right, 2 centre-low
      const hit = (tr.aim ?? 0) === (targetZone === 0 ? -1 : targetZone === 1 ? 1 : 0) || world.random.chance(0.15);
      tr.attempt += 1;
      if (hit) {
        tr.hits += 1;
        tr.score += 100 + Math.round(world.random.range(0, 50));
        addTicker(world, `TARGET HIT! ${tr.hits}/${tr.attempt} — ${tr.score} pts`);
        spawnConfetti(world, PITCH.x + PITCH.w - 30, CENTRE_Y, '#ffd23e');
      } else addTicker(world, `Wide of the target — ${tr.hits}/${tr.attempt}`);
      tr.phase = 'result';
      tr.timer = 1.2;
    }
  } else if (tr.phase === 'result') {
    tr.timer -= dt;
    if (tr.timer <= 0) {
      if (tr.attempt >= 10) {
        tr.done = true;
        addTicker(world, `TRAINING DONE — ${tr.hits}/10 targets, ${tr.score} pts`);
      } else {
        placeTrainingTarget(world);
        tr.aim = 0;
        tr.phase = 'aim';
      }
    }
  }
}

/** Diagnostics the playtest bot and the screenshot harness read. */
export function diagnostics(world) {
  return {
    frame: world.frame,
    screen: world.screen,
    phase: world.phase,
    mode: world.mode.id,
    score: [...world.score],
    clock: clockString(world),
    shots: [...world.stats.shots],
    heat: [...world.heat],
    possession: world.stats.possessionTicks,
    ball: { x: Math.round(world.ball.x), y: Math.round(world.ball.y), owner: world.ball.owner ? world.ball.owner.name : null },
    over: world.screen === SCREEN_LEDGER || (world.pens.over && world.screen === SCREEN_PENS) || world.training.done,
    ledger: world.ledger,
  };
}
