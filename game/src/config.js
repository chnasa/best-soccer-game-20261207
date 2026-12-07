// HARBOUR DERBY — every tuning number, team, player and formation in one place.
// The pitch is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. All counts here are the
// single source of truth: the start screen, the HUD and the README read them.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// A full match is 90 game-minutes compressed into about 3 real minutes:
// one real second advances the clock 30 game-seconds (0.5 game-minutes).
export const CLOCK_RATE = 30;

// Pitch geometry, in logical pixels. The pitch sits inside the stands;
// the goals open on the left and right edges.
export const PITCH = {
  x: 64, y: 96, w: 1152, h: 528,
  goalDepth: 26, goalHalf: 62,
};

export const BALL = { radius: 9, friction: 0.55, maxSpeed: 980 };

// Player movement tuning (pixels per second at speed stat 70).
export const PLAYER = {
  radius: 15,
  baseSpeed: 235,
  sprintBonus: 62,
  sprintDrain: 26,
  staminaRegen: 9,
  tackleRange: 34,
  tackleCooldown: 1.1,
  passSpeed: 620,
  shotSpeed: 860,
};

// DERBY HEAT: the momentum meter both teams fight over (0..100, starts 50).
export const HEAT = {
  start: 50,
  passChain: 3,      // each completed pass in a chain of 3+
  cleanTackle: 5,
  save: 8,
  goal: 15,
  conceded: -10,
  lostBall: -4,
  hotThreshold: 60,  // above this: sprint +8%, shot error -10%, crowd louder
  coldThreshold: 35,
};

// Wind: a light breeze that bends the ball. Shown as a number + arrow in the HUD.
export const WIND = { maxSpeed: 14 };

// ---------------------------------------------------------------------------
// Teams: 2 teams x 5 named players (4 outfield + 1 keeper), each with
// speed / shooting / passing / stamina stats. Names are original harbour folk.
// ---------------------------------------------------------------------------
export const TEAMS = [
  {
    id: 'dockers', name: 'DOCKERS', short: 'DOC', colour: '#d9392b', trim: '#ffd23e',
    kit: 'red', home: 'Harbour Dockers',
    players: [
      { name: 'Mara Voss', role: 'GK', speed: 62, shooting: 30, passing: 58, stamina: 78 },
      { name: 'Jono Crane', role: 'DF', speed: 74, shooting: 52, passing: 70, stamina: 82 },
      { name: 'Pip Anchor', role: 'MF', speed: 81, shooting: 66, passing: 84, stamina: 88 },
      { name: 'Sable Rigg', role: 'MF', speed: 77, shooting: 71, passing: 79, stamina: 80 },
      { name: 'Kitto Hale', role: 'FW', speed: 88, shooting: 90, passing: 62, stamina: 76 },
    ],
  },
  {
    id: 'sailors', name: 'SAILORS', short: 'SAIL', colour: '#1d5fd6', trim: '#ffffff',
    kit: 'blue', home: 'Harbour Sailors',
    players: [
      { name: 'Finn Marlow', role: 'GK', speed: 60, shooting: 28, passing: 60, stamina: 80 },
      { name: 'Tess Bower', role: 'DF', speed: 76, shooting: 55, passing: 72, stamina: 84 },
      { name: 'Rafi Knot', role: 'MF', speed: 83, shooting: 68, passing: 86, stamina: 86 },
      { name: 'Lena Quay', role: 'MF', speed: 79, shooting: 74, passing: 77, stamina: 82 },
      { name: 'Owen Gale', role: 'FW', speed: 90, shooting: 92, passing: 60, stamina: 74 },
    ],
  },
];

// Cup opponents beyond the two harbour sides (used in Cup mode).
export const CUP_TEAMS = [
  { name: 'FERRY FOLK', short: 'FER', colour: '#0e8a5f', trim: '#ffffff' },
  { name: 'TIDE RIDERS', short: 'TID', colour: '#7a3fd1', trim: '#ffd23e' },
  { name: 'CRANE CREW', short: 'CRN', colour: '#e07b00', trim: '#1d2b3a' },
  { name: 'LIGHTHOUSE XI', short: 'LGT', colour: '#0b7a8a', trim: '#ffd23e' },
];

// ---------------------------------------------------------------------------
// Formations: 3 selectable shapes. Each lists the 4 outfield players as
// fractions of the pitch (x: 0 = own goal, 1 = enemy goal; y: 0 = top).
// The keeper is always at x 0.04. Formations change AI behaviour too:
// 3-1 pushes a midfielder up, 1-2-1 keeps a sweeper back.
// ---------------------------------------------------------------------------
export const FORMATIONS = [
  {
    id: '2-2', name: '2-2 BALANCED', blurb: 'Two at the back, two up front',
    spots: [{ x: 0.30, y: 0.28 }, { x: 0.30, y: 0.72 }, { x: 0.62, y: 0.30 }, { x: 0.62, y: 0.70 }],
  },
  {
    id: '1-2-1', name: '1-2-1 DIAMOND', blurb: 'Sweeper behind, striker ahead',
    spots: [{ x: 0.22, y: 0.50 }, { x: 0.48, y: 0.28 }, { x: 0.48, y: 0.72 }, { x: 0.74, y: 0.50 }],
  },
  {
    id: '3-1', name: '3-1 PRESS', blurb: 'Three press high, one striker',
    spots: [{ x: 0.34, y: 0.22 }, { x: 0.34, y: 0.50 }, { x: 0.34, y: 0.78 }, { x: 0.68, y: 0.50 }],
  },
];

// ---------------------------------------------------------------------------
// Modes: 4 structured ways to play. Cup is a ladder: quarter-final,
// semi-final, final. Penalty Shootout is 5 kicks each. Training is 10
// free kicks at a wall of targets.
// ---------------------------------------------------------------------------
export const MODES = [
  { id: 'quick', name: 'QUICK MATCH', blurb: 'One full 90-minute derby' },
  { id: 'cup', name: 'HARBOUR CUP', blurb: 'Quarter-final, semi-final, final' },
  { id: 'pens', name: 'PENALTY SHOOTOUT', blurb: '5 kicks each, sudden death' },
  { id: 'training', name: 'FREE-KICK TRAINING', blurb: '10 free kicks, hit the targets' },
];

// The six actions the game counts (shown on the start screen and in the HUD).
export const ACTIONS = [
  { key: 'WASD / ARROWS', name: 'DRIBBLE', blurb: 'Move with the ball' },
  { key: 'X', name: 'PASS', blurb: 'Pass to a team-mate' },
  { key: 'C', name: 'SHOOT', blurb: 'Shoot — hold for power' },
  { key: 'V', name: 'TACKLE', blurb: 'Win the ball cleanly' },
  { key: 'SHIFT', name: 'SPRINT', blurb: 'Burn stamina for pace' },
  { key: 'A / D + C', name: 'CURVE SHOT', blurb: 'Bend it round the keeper' },
];

// Match flow: how long each phase lasts (real seconds).
export const FLOW = {
  goalCelebration: 2.4,
  kickoffPause: 1.0,
  halfTime: 2.0,
};

// Crowd: how many little harbour folk fill the stands.
export const CROWD = { rows: 3, perRow: 46 };
