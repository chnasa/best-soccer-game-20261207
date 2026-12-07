// Seeded random numbers, so a match staged for a screenshot is the same
// every time it runs. One tiny mulberry32 generator; no Math.random anywhere
// in the game or the bots, so a seed fully decides a run.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** Float in [min, max). */
    range(min, max) { return min + next() * (max - min); },
    /** Integer in [min, max]. */
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    /** Pick one element of an array. */
    pick(list) { return list[Math.floor(next() * list.length)]; },
    /** True with probability p (0..1). */
    chance(p) { return next() < p; },
  };
}
