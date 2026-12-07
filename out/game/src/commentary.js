// Live match commentary: a rolling feed of the moments that matter, stamped
// with the match minute. The feed is only a story the renderer draws; it
// never decides anything about the game, so it cannot change a result.
var FC = window.FC || (window.FC = {});

FC.COMMENTARY = {
  maxEntries: 6,
  passMilestone: 5
};

// A three-minute match stands in for ninety: the minute on the feed is the
// clock scaled up, so the story reads like a real match report.
FC.commentaryMinute = function (state) {
  var total = FC.CONFIG.MATCH_SECONDS || 180;
  var m = Math.floor((state.elapsed / total) * 90) + 1;
  if (m < 1) m = 1;
  if (m > 90) m = 90;
  return m;
};

FC.commentaryPush = function (state, text) {
  if (!state.feed) state.feed = [];
  state.feed.push({ minute: FC.commentaryMinute(state), text: text });
  while (state.feed.length > FC.COMMENTARY.maxEntries) state.feed.shift();
};

function shortName(team) {
  return FC.CONFIG.teams[team].short;
}

function scorerTag(player) {
  if (!player) return '';
  return ' #' + player.number;
}

// One entry point for every moment worth remembering. Routine passes are
// thinned to every fifth so the feed stays readable instead of flooding.
FC.commentaryEvent = function (state, kind, data) {
  data = data || {};
  var home = FC.CONFIG.teams[0];
  var away = FC.CONFIG.teams[1];
  if (kind === 'kickoff') {
    FC.commentaryPush(state, shortName(data.team) + ' get us under way.');
  } else if (kind === 'pass') {
    if (!data.count || data.count % FC.COMMENTARY.passMilestone !== 0) return;
    FC.commentaryPush(state, shortName(data.team) + ' string ' + data.count + ' passes together.');
  } else if (kind === 'shot') {
    FC.commentaryPush(state, shortName(data.team) + scorerTag(data.player) + ' shoots — over the bar? No, on target!');
  } else if (kind === 'press') {
    FC.commentaryPush(state, shortName(data.team) + ' win it back with a big press.');
  } else if (kind === 'goal') {
    FC.commentaryPush(state, 'GOAL! ' + shortName(data.team) + scorerTag(data.scorer) +
      ' scores — ' + home.short + ' ' + state.score[0] + '-' + state.score[1] + ' ' + away.short + '.');
  } else if (kind === 'tactics') {
    FC.commentaryPush(state, shortName(data.team) + ' switch to ' + data.mode + '.');
  } else if (kind === 'fulltime') {
    var winner = state.winner;
    var line = 'Full time: ' + home.short + ' ' + state.score[0] + '-' + state.score[1] + ' ' + away.short + '. ';
    if (winner === -1) line += 'Honours even.';
    else line += FC.CONFIG.teams[winner].short + ' take the points.';
    FC.commentaryPush(state, line);
  }
};

// Lines the renderer draws, oldest first: "34' GOAL! TIDE #9 scores".
FC.commentaryLines = function (state) {
  var out = [];
  var feed = state.feed || [];
  for (var i = 0; i < feed.length; i++) out.push(feed[i].minute + "' " + feed[i].text);
  return out;
};

// Post-match report in plain words: who had the better of it on the numbers
// and which moment swung the game. Used by the full-time panel.
FC.commentaryReport = function (state) {
  var shots = state.shots || [0, 0];
  var passes = state.passes || [0, 0];
  var tackles = state.tackles || [0, 0];
  var teams = FC.CONFIG.teams;
  var parts = [];
  var shotLead = shots[0] === shots[1] ? -1 : (shots[0] > shots[1] ? 0 : 1);
  if (shotLead === -1) parts.push('Neither side edged the shot count (' + shots[0] + '-' + shots[1] + ')');
  else parts.push(teams[shotLead].short + ' had the better chances, ' + shots[0] + '-' + shots[1] + ' on shots');
  var passLead = passes[0] === passes[1] ? -1 : (passes[0] > passes[1] ? 0 : 1);
  if (passLead !== -1) parts.push(teams[passLead].short + ' kept the ball better, ' + passes[0] + '-' + passes[1] + ' passes');
  var tackleLead = tackles[0] === tackles[1] ? -1 : (tackles[0] > tackles[1] ? 0 : 1);
  if (tackleLead !== -1) parts.push(teams[tackleLead].short + ' pressed harder, ' + tackles[0] + '-' + tackles[1] + ' tackles');
  var best = state.moments && state.moments.length ? FC.momentOfMatch(state) : null;
  if (best) parts.push('The game turned at ' + best.minute + "' — " + best.text + '.');
  return parts.join(' ');
};
