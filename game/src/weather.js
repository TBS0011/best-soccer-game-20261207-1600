// Harbor weather: the wind that bends a long ball. Harbor Cup is played on
// an open ground by the water, so every match gets its own breeze — a steady
// drift plus gusts that roll in off the bay, push lofted balls sideways and
// die away again. It never decides a result on its own: the push is small
// next to a shot's pace, but a cross-field pass in a gust will drift.
var FC = window.FC || (window.FC = {});

FC.WEATHER = {
  // Calm air still moves the ball a touch; a full gust stays playable.
  baseMin: 8,
  baseMax: 20,
  gustMin: 28,
  gustMax: 48,
  calmUntil: 15,
  breezeUntil: 30,
  // Seconds between gusts, and how long one lasts.
  gapMin: 12,
  gapMax: 20,
  gustMinSecs: 4,
  gustMaxSecs: 7
};

// Eight compass arrows for the HUD readout, starting east, going clockwise.
var WIND_ARROWS = ['\u2192', '\u2198', '\u2193', '\u2199', '\u2190', '\u2196', '\u2191', '\u2197'];

function windArrow(angle) {
  var step = Math.PI / 4;
  var idx = Math.round(angle / step) % 8;
  if (idx < 0) idx += 8;
  return WIND_ARROWS[idx];
}

// First tick of a match: roll this game's breeze from the match seed so a
// replayed seed always gets the same weather.
function seedWeather(state) {
  var rng = state.rng;
  var angle = rng.next() * Math.PI * 2;
  var strength = FC.WEATHER.baseMin + rng.next() * (FC.WEATHER.baseMax - FC.WEATHER.baseMin);
  state.windAngle = angle;
  state.windBase = strength;
  state.windStrength = strength;
  state.windGust = 0;
  state.gustTimer = FC.WEATHER.gapMin + rng.next() * (FC.WEATHER.gapMax - FC.WEATHER.gapMin);
  state.gustTime = 0;
  state.windSeeded = true;
  state.windX = Math.cos(angle) * strength;
  state.windY = Math.sin(angle) * strength;
  state.windLabel = 'CALM';
}

// Ease the current strength toward a target so gusts swell and fade instead
// of snapping on and off.
function easeStrength(state, target, dt) {
  var rate = target > state.windStrength ? 14 : 9;
  var diff = target - state.windStrength;
  var step = limitStep(diff, rate * dt);
  state.windStrength += step;
}

function limitStep(diff, maxStep) {
  if (diff > maxStep) return maxStep;
  if (diff < -maxStep) return -maxStep;
  return diff;
}

// Advance the weather one tick. Called from the world step while the match
// is live; paused and finished matches leave the wind where it was.
FC.weatherTick = function (state, dt) {
  if (!state.windSeeded) seedWeather(state);
  var W = FC.WEATHER;
  state.gustTimer -= dt;
  if (state.gustTime > 0) {
    // A gust is blowing: hold the strong wind, then let it die away.
    state.gustTime -= dt;
    easeStrength(state, state.windGust, dt);
    if (state.gustTime <= 0) {
      state.windGust = 0;
      state.gustTimer = W.gapMin + state.rng.next() * (W.gapMax - W.gapMin);
    }
  } else if (state.gustTimer <= 0) {
    // A new gust rolls in off the bay: stronger, and veering a little.
    var veer = (state.rng.next() - 0.5) * 0.9;
    state.windAngle += veer;
    state.windGust = W.gustMin + state.rng.next() * (W.gustMax - W.gustMin);
    state.gustTime = W.gustMinSecs + state.rng.next() * (W.gustMaxSecs - W.gustMinSecs);
    easeStrength(state, state.windGust, dt);
    if (FC.commentaryPush) {
      FC.commentaryPush(state, 'The wind picks up across the harbor.');
    }
  } else {
    easeStrength(state, state.windBase, dt);
  }
  state.windX = Math.cos(state.windAngle) * state.windStrength;
  state.windY = Math.sin(state.windAngle) * state.windStrength;
  if (state.windStrength < W.calmUntil) state.windLabel = 'CALM';
  else if (state.windStrength < W.breezeUntil) state.windLabel = 'BREEZE';
  else state.windLabel = 'GUSTING';
};

// One line for the HUD: an arrow for the direction and the strength as a
// number, so a player can read the wind before a long pass or a shot.
FC.windReadout = function (state) {
  if (!state.windSeeded) return 'WIND — CALM';
  var strength = Math.round(state.windStrength);
  return 'WIND ' + windArrow(state.windAngle) + ' ' + strength + '  ' + state.windLabel;
};

// Plain-words summary for the verification snapshot and the full-time panel.
FC.weatherSummary = function (state) {
  if (!state.windSeeded) return 'no wind recorded yet';
  return 'wind ' + state.windLabel.toLowerCase() + ' at ' + Math.round(state.windStrength) +
    ' from ' + windArrow(state.windAngle);
};
