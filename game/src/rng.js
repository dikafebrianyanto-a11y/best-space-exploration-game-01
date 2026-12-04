// Senja Antariksa — seeded random numbers (mulberry32) so a screenshot
// seed always stages the same sky, and a fresh game still feels new.
'use strict';

/** Build a deterministic generator from any integer seed. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Turn a short string into an integer seed. */
function seedFromString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Small helper bag around one generator: ints, picks, chances. */
function makeRng(seed) {
  const next = mulberry32(typeof seed === 'number' ? seed : seedFromString(String(seed)));
  return {
    next,
    /** Float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** Integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability p (0..1). */
    chance(p) {
      return next() < p;
    },
    /** One element of an array. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** One element weighted by each entry's `weight`. */
    weighted(list) {
      let total = 0;
      for (const item of list) total += item.weight || 1;
      let roll = next() * total;
      for (const item of list) {
        roll -= item.weight || 1;
        if (roll <= 0) return item;
      }
      return list[list.length - 1];
    },
  };
}
