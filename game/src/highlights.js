// Key moments: the match's story in a short list, kept for the full-time
// panel. Goals rate highest, then shots, then big presses; the top-rated
// moment is named moment of the match. Pure record-keeping — it never
// touches the simulation, so it cannot change a result.
var FC = window.FC || (window.FC = {});

FC.HIGHLIGHTS = { maxMoments: 8, goalPoints: 3, shotPoints: 2, pressPoints: 1 };

FC.highlightMinute = function (state) {
  var total = FC.CONFIG.MATCH_SECONDS || 180;
  var m = Math.floor((state.elapsed / total) * 90) + 1;
  if (m < 1) m = 1;
  if (m > 90) m = 90;
  return m;
};

FC.highlightPush = function (state, kind, text, points) {
  if (!state.moments) state.moments = [];
  state.moments.push({ minute: FC.highlightMinute(state), kind: kind, text: text, points: points });
  while (state.moments.length > FC.HIGHLIGHTS.maxMoments) state.moments.shift();
};

function highlightScorer(player) {
  return player ? '#' + player.number : '#?';
}

FC.highlightEvent = function (state, kind, data) {
  data = data || {};
  var h = FC.HIGHLIGHTS;
  if (kind === 'goal') {
    FC.highlightPush(state, 'goal', shortTeamName(data.team) + ' ' + highlightScorer(data.scorer) +
      ' scores — ' + state.score[0] + '-' + state.score[1], h.goalPoints);
  } else if (kind === 'shot') {
    FC.highlightPush(state, 'shot', shortTeamName(data.team) + ' ' + highlightScorer(data.player) +
      ' tests the keeper', h.shotPoints);
  } else if (kind === 'press') {
    FC.highlightPush(state, 'press', shortTeamName(data.team) + ' win it back', h.pressPoints);
  }
};

function shortTeamName(team) {
  return FC.CONFIG.teams[team].short;
}

// The highest-rated moment; ties break to the latest one, so a late goal
// beats an early one when both rate the same.
FC.momentOfMatch = function (state) {
  var moments = state.moments || [];
  var best = null;
  for (var i = 0; i < moments.length; i++) {
    if (!best || moments[i].points >= best.points) best = moments[i];
  }
  return best;
};

// Lines for the full-time panel, oldest first: "34' TIDE #9 scores — 1-0".
FC.highlightLines = function (state) {
  var out = [];
  var moments = state.moments || [];
  for (var i = 0; i < moments.length; i++) {
    out.push(moments[i].minute + "' " + moments[i].text);
  }
  return out;
};

// One-line verdict for the full-time panel: who edged the shots, who passed
// more, and the moment of the match.
FC.highlightSummary = function (state) {
  var shots = state.shots || [0, 0];
  var passes = state.passes || [0, 0];
  var teams = FC.CONFIG.teams;
  var shotLead = shots[0] === shots[1] ? -1 : (shots[0] > shots[1] ? 0 : 1);
  var passLead = passes[0] === passes[1] ? -1 : (passes[0] > passes[1] ? 0 : 1);
  var bits = [];
  if (shotLead === -1) bits.push('Shots level at ' + shots[0] + '-' + shots[1]);
  else bits.push(teams[shotLead].short + ' led the shots ' + shots[0] + '-' + shots[1]);
  if (passLead !== -1) bits.push(teams[passLead].short + ' passed more (' + passes[0] + '-' + passes[1] + ')');
  var best = FC.momentOfMatch(state);
  if (best) bits.push('Moment of the match: ' + best.minute + "' " + best.text);
  return bits.join('  •  ');
};
