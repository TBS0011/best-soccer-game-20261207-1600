// Deterministic random numbers (mulberry32): one seed reproduces the same AI
// choices, crowd shimmer and shot scatter every time.
var FC = window.FC || (window.FC = {});

FC.createRandom = function (seed) {
  var a = (seed >>> 0) || 0x6d2b79f5;

  function next() {
    a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), a | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next: next,
    range: function (lo, hi) { return lo + (hi - lo) * next(); },
    pick: function (list) { return list[(next() * list.length) | 0]; },
    chance: function (p) { return next() < p; }
  };
};
