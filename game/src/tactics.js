// Team mentality: Balanced, Attacking or Defensive. The human side cycles it
// with T; the AI side picks its own from the score and the clock, so a team
// chasing the game throws players forward and a team protecting a lead sits
// in. Mentality moves the outfield shape up or down the pitch and lets an
// attacking side press with a second man anywhere, not just in its own third.
var FC = window.FC || (window.FC = {});

FC.TACTICS_MODES = ['BALANCED', 'ATTACKING', 'DEFENSIVE'];

FC.TACTICS = {
  attackShift: 70,
  defendShift: -70,
  chaseBy: 2,
  protectBy: 1,
  lateSeconds: 45
};

FC.tacticsMode = function (state, team) {
  if (!state.tactics) return 0;
  return state.tactics[team];
};

FC.tacticsName = function (state, team) {
  return FC.TACTICS_MODES[FC.tacticsMode(state, team)] || 'BALANCED';
};

// How far up the pitch the shape moves: +70 attacking, -70 defensive, 0 balanced.
FC.tacticsShift = function (state, team) {
  var m = FC.tacticsMode(state, team);
  if (m === 1) return FC.TACTICS.attackShift;
  if (m === 2) return FC.TACTICS.defendShift;
  return 0;
};

// The human side cycles its mentality; returns the new mode name for the
// announcement line, and logs the switch on the commentary feed.
FC.cycleTactics = function (state) {
  if (!state.tactics) state.tactics = [0, 0];
  state.tactics[0] = (state.tactics[0] + 1) % FC.TACTICS_MODES.length;
  var name = FC.TACTICS_MODES[state.tactics[0]];
  if (FC.commentaryEvent) FC.commentaryEvent(state, 'tactics', { team: 0, mode: name });
  return name;
};

// AI side: chase when two down late, protect when ahead late, else balanced.
// The guard means the switch fires once per change, never every step.
FC.tacticsTick = function (state, dt) {
  if (!state.tactics) return;
  var diff = state.score[1] - state.score[0];
  var late = state.timeLeft <= FC.TACTICS.lateSeconds;
  var want = 0;
  if (late && diff >= FC.TACTICS.chaseBy) want = 1;
  else if (late && diff <= -FC.TACTICS.protectBy) want = 2;
  if (want !== state.tactics[1]) {
    state.tactics[1] = want;
    if (FC.commentaryEvent) {
      FC.commentaryEvent(state, 'tactics', { team: 1, mode: FC.TACTICS_MODES[want] });
    }
  }
};
