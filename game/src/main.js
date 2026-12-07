// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between title, play, paused,
// penalty, training and full-time ledger screens.
//
// ?seed=N fixes the match's random draws. ?shot=start|play|goal|end (with
// &seed=N) stages that scene instead of running the loop, paints it once
// and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, diagnostics, update } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { autopilot, stageShot } from './shots.js';
import { createAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const input = createInput();
const renderer = createRenderer(canvas);
const audio = createAudio();
input.attach(canvas);

let autopilotOn = false;
let prevPhase = world.phase;
let prevScore = [...world.score];

function soundForTransition() {
  if (world.phase !== prevPhase) {
    if (world.phase === 'goal') audio.goalCheer(world.heat[0]);
    if (world.phase === 'play' && prevPhase === 'kickoff') audio.whistle();
    if (world.phase === 'fulltime') audio.whistle(true);
    prevPhase = world.phase;
  }
  if (world.score[0] !== prevScore[0] || world.score[1] !== prevScore[1]) prevScore = [...world.score];
}

// Test hooks: the playtest bot and the screenshot harness drive the game
// through these, never by reaching into the world directly.
window.__GAME_DIAGNOSTICS__ = diagnostics(world);
window.__GAME_TEST_HOOKS__ = {
  seed() { return seed; },
  setState(name) {
    if (name === 'title') { world.screen = 'title'; return; }
    if (name === 'play') { stageShot(world, input, update, 'play'); return; }
    throw new Error(`unknown state ${name}`);
  },
  setPausedForScreenshot() { world.pausedForShot = true; },
  autopilot(on) { autopilotOn = on; },
  state() { return diagnostics(world); },
};

if (shot) {
  // Screenshot mode: stage one frozen frame, paint it twice (the second
  // paint is identical — the frame never advances), then signal readiness.
  stageShot(world, input, update, shot);
  renderer.render(world);
  renderer.render(world);
  window.__shotReady = true;
  window.__GAME_DIAGNOSTICS__ = diagnostics(world);
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    while (accumulator >= STEP) {
      world.mouse = input.mouse();
      if (autopilotOn) autopilot(world, input);
      update(world, input, STEP);
      soundForTransition();
      input.endFrame();
      accumulator -= STEP;
    }
    renderer.render(world);
    window.__GAME_DIAGNOSTICS__ = diagnostics(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem('harbour-derby-best') ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
status.textContent = `HARBOUR DERBY — best rating ${readBest()} stars.`;
