// STARFORGE — small deterministic random number generator (mulberry32).
// The game uses it for spawning and effects; the screenshot mode seeds it so
// a staged scene is identical every time it is captured.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function chance(rng, p) {
  return rng() < p;
}

// An integer in [min, max], used for whole counts such as gem drops.
export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
