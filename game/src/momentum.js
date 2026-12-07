// Team momentum: form that builds with good play and lifts a team's pace.
// A completed pass, a shot and a goal all push the meter up; it leaks away
// slowly when nothing happens, and a goal hands the whole meter to the scorer.
var FC = window.FC || (window.FC = {});

FC.MOMENTUM = {
  cap: 10,
  passGain: 0.6,
  shotGain: 1.5,
  decayPerSecond: 0.3,
  maxBoost: 0.06
};

FC.momentumEvent = function (state, kind, team) {
  var m = FC.MOMENTUM;
  if (kind === 'goal') {
    state.momentum[team] = m.cap;
    state.momentum[FC.otherTeam(team)] = 0;
    return;
  }
  var gain = kind === 'shot' ? m.shotGain : m.passGain;
  state.momentum[team] = Math.min(m.cap, state.momentum[team] + gain);
};

FC.momentumTick = function (state, dt) {
  var m = FC.MOMENTUM;
  state.momentum[0] = Math.max(0, state.momentum[0] - m.decayPerSecond * dt);
  state.momentum[1] = Math.max(0, state.momentum[1] - m.decayPerSecond * dt);
};

// Pace multiplier for a team: 1.00 with an empty meter, up to 1.06 at full form.
FC.momentumBonus = function (state, team) {
  return 1 + FC.MOMENTUM.maxBoost * (state.momentum[team] / FC.MOMENTUM.cap);
};
