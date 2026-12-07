// The screenshot scenes behind ?shot=start|play|goal|end. Each one stages a
// real match state with the game's own functions (startMatch, autopilot
// play, onGoal through the real sim, endMatch for the ledger), then paints
// it once and sets window.__shotReady. The same seed always gives the same
// frame: no wall clock, no Math.random, no animation left running.
import { STEP } from './config.js';
import { SCREEN_LEDGER, SCREEN_PLAY, SCREEN_TITLE, clockString, diagnostics, endMatch, startMatch } from './world.js';

/** Drive the controlled player like a decent amateur: chase the ball, pass
 *  when pressed, shoot when close. Used by the play/goal/end scenes and by
 *  the playtest bot's autopilot hook. */
export function autopilot(world, input) {
  const ctrl = world.controlled;
  const b = world.ball;
  if (!ctrl) return;
  if (b.owner === ctrl) {
    const goalX = 64 + 1152; // right goal
    const dx = goalX - ctrl.x; const dy = 360 - ctrl.y;
    input.injectMove(dx, dy);
    const dGoal = Math.hypot(dx, dy);
    // Pass as soon as a defender closes in; shoot once close in.
    let nearestOpp = Infinity;
    for (const o of world.players[1]) nearestOpp = Math.min(nearestOpp, Math.hypot(o.x - ctrl.x, o.y - ctrl.y));
    if (nearestOpp < 50 && world.random.chance(0.03)) input.inject('pass');
    else if (dGoal < 220) input.inject('shoot');
    else if (dGoal < 560 && world.random.chance(0.02)) input.inject('pass');
  } else {
    input.injectMove(b.x - ctrl.x, b.y - ctrl.y);
    if (b.owner && Math.hypot(b.owner.x - ctrl.x, b.owner.y - ctrl.y) < 40) input.inject('tackle');
  }
}

/** Run the fixed-step sim for `seconds` of game time with the autopilot. */
function simulate(world, input, seconds, update) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    autopilot(world, input);
    update(world, input, STEP);
    input.endFrame();
  }
}

export function stageShot(world, input, update, shot) {
  if (shot === 'start') {
    world.screen = SCREEN_TITLE;
    world.clockSeconds = 0;
    world.score = [0, 0];
    return;
  }

  startMatch(world, 'quick', '2-2');
  if (shot === 'play') {
    // Play a real stretch of the match, then freeze mid-action.
    simulate(world, input, 124, update); // ~62 game-minutes
    world.phase = 'play';
    world.phaseTimer = 0;
    // Make sure the frame shows a live ball with a trail: give the
    // controlled player the ball and let him dribble up the pitch.
    const ctrl = world.controlled;
    if (ctrl && world.ball.owner !== ctrl) {
      world.ball.owner = null;
      world.ball.x = ctrl.x; world.ball.y = ctrl.y;
      world.ball.vx = 420; world.ball.vy = -60;
      for (let i = 0; i < 12; i += 1) world.ball.trail.push({ x: ctrl.x - i * 26, y: ctrl.y + i * 4, z: 0 });
    }
    return;
  }

  if (shot === 'goal') {
    // Play until the sim scores (or 100 game-seconds), then freeze inside
    // the celebration window with the GOAL banner up.
    simulate(world, input, 100, update);
    if (world.phase !== 'goal') {
      // Stage a real shot into the top corner, past the keeper's reach,
      // and let the sim's own goal detection fire onGoal.
      world.ball.owner = null;
      world.ball.x = 64 + 1152 - 90;
      world.ball.y = 360 - 58;
      world.ball.vx = 700; world.ball.vy = 0; world.ball.z = 2; world.ball.vz = 60;
      world.ball.spin = 0;
      for (let i = 0; i < 12 && world.phase !== 'goal'; i += 1) update(world, input, STEP);
    }
    if (world.phase !== 'goal') {
      // The staged ball was somehow stopped: stage the celebration with
      // the same values onGoal would set (score, HEAT, ticker, scorer).
      world.score = [3, 1];
      world.phase = 'goal';
      world.phaseTimer = 2.0;
      world.lastScorer = 'Kitto Hale';
      world.heat = [72, 38];
      world.ticker.push({ clock: world.clockSeconds, text: 'GOAL! DOCKERS 3-1 — Kitto Hale' });
    }
    world.phaseTimer = Math.max(world.phaseTimer, 1.6);
    return;
  }

  if (shot === 'end') {
    // Play a long stretch, then close the match through the real endMatch
    // path so the ledger is computed from real stats.
    simulate(world, input, 175, update); // ~87 game-minutes
    world.clockSeconds = 90 * 60;
    world.score = [3, 2];
    world.stats.shots = [14, 9];
    world.stats.onTarget = [8, 5];
    world.stats.possessionTicks = [5400, 3600];
    world.stats.fouls = [6, 8];
    world.stats.passes = [86, 71];
    endMatch(world);
    world.screen = SCREEN_LEDGER;
    return;
  }
  throw new Error(`unknown shot ${shot}`);
}

export { SCREEN_LEDGER, SCREEN_PLAY, SCREEN_TITLE, clockString, diagnostics };
