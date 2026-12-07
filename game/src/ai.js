// Team-mate and opponent behaviour: who chases, who marks, who supports.
// The human-controlled player is skipped here while a movement key is held.
// Three behaviours were added in this pass: keepers dive at fast shots, the
// defence holds off for a beat after a kick-off, and forwards make overlapping
// runs when their team carries the ball up the pitch.
var FC = window.FC || (window.FC = {});

function ballDistance(state, p) {
  return Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
}

// The two closest outfield players of a team, nearest first.
function closestChasers(state, team) {
  var list = FC.teamPlayers(state, team).filter(function (p) { return p.role !== 'GK'; });
  list.sort(function (a, b) { return ballDistance(state, a) - ballDistance(state, b); });
  return list;
}

function keeperSpot(state, p) {
  var cfg = FC.CONFIG;
  var dir = cfg.teams[p.team].attack;
  var ownX = dir > 0 ? cfg.field.left + 40 : cfg.field.right - 40;
  var b = state.ball;
  // A shot flying at the keeper's goal: dive for where it will cross the line.
  var headingHome = (dir > 0 && b.vx < -260) || (dir < 0 && b.vx > 260);
  if (headingHome && b.owner === null) {
    var t = Math.abs((ownX - b.x) / b.vx);
    if (t < 0.7) {
      var lineY = b.y + b.vy * t;
      return {
        x: ownX + dir * 8,
        y: FC.clamp(lineY, cfg.goal.top + 10, cfg.goal.bottom - 10),
        dive: true
      };
    }
  }
  var depth = Math.abs(b.x - ownX);
  var rush = FC.clamp((depth - 250) / 8, 0, 44);
  return {
    x: ownX + dir * rush,
    y: FC.clamp(b.y, cfg.goal.top + 16, cfg.goal.bottom - 16),
    dive: false
  };
}

function supportSpot(state, p, owner) {
  var cfg = FC.CONFIG;
  var f = cfg.field;
  var dir = cfg.teams[p.team].attack;
  var bx = owner ? owner.x : state.ball.x;
  var by = owner ? owner.y : state.ball.y;
  // A forward whose team carries the ball into the attacking half runs beyond
  // the last defender instead of drifting back to the ball.
  if (p.role === 'FWD' && owner && owner.team === p.team) {
    var inAttackingHalf = dir > 0 ? owner.x > f.cx : owner.x < f.cx;
    if (inAttackingHalf) {
      var foes = FC.teamPlayers(state, FC.otherTeam(p.team)).filter(function (o) { return o.role !== 'GK'; });
      var deepest = foes[0];
      for (var i = 1; i < foes.length; i++) {
        if (dir > 0 ? foes[i].x > deepest.x : foes[i].x < deepest.x) deepest = foes[i];
      }
      if (deepest) {
        return {
          x: FC.clamp(deepest.x + dir * 70, f.left + 30, f.right - 30),
          y: FC.clamp(by + (p.number % 2 === 0 ? -64 : 64), f.top + 20, f.bottom - 20)
        };
      }
    }
  }
  var push = FC.tacticsShift ? FC.tacticsShift(state, p.team) : 0;
  var ahead = (p.role === 'FWD' ? 124 : (p.role === 'MID' ? 34 : -52)) + push;
  var wide = (p.number % 2 === 0 ? -1 : 1) * (p.role === 'DEF' ? 62 : 36);
  return {
    x: FC.clamp(bx + dir * ahead, f.left + 30, f.right - 30),
    y: FC.clamp(by * 0.48 + p.homeY * 0.52 + wide, f.top + 20, f.bottom - 20)
  };
}

function markSpot(state, p, foe) {
  var cfg = FC.CONFIG;
  var f = cfg.field;
  if (!foe) return { x: p.homeX, y: p.homeY };
  var goalSide = -cfg.teams[p.team].attack;
  return {
    x: FC.clamp(foe.x + goalSide * 26, f.left + 22, f.right - 22),
    y: FC.clamp(foe.y + (p.homeY - f.cy) * 0.18, f.top + 18, f.bottom - 18)
  };
}

function closestRival(state, p) {
  var best = null, bd = 1e9;
  for (var i = 0; i < state.players.length; i++) {
    var o = state.players[i];
    if (o.team === p.team || o.role === 'GK') continue;
    var d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < bd) { bd = d; best = o; }
  }
  return { player: best, distance: bd };
}

FC.updateAI = function (state, dt, manual, sprinting) {
  var cfg = FC.CONFIG;
  var ball = state.ball;
  var owner = ball.owner !== null ? FC.playerById(state, ball.owner) : null;
  var ballTeam = owner ? owner.team : -1;
  var chase0 = closestChasers(state, 0);
  var chase1 = closestChasers(state, 1);
  var pressFor = [chase0, chase1];
  var looseChaser = {
    0: ballTeam === -1 ? chase0[0].id : -1,
    1: ballTeam === -1 ? chase1[0].id : -1
  };

  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    if (p.id === state.activeId && manual && manual.active) continue;

    var dir = cfg.teams[p.team].attack;
    var goalX = dir > 0 ? cfg.field.right : cfg.field.left;
    var target;
    var sprint = false;

    if (p.role === 'GK') {
      var spot = keeperSpot(state, p);
      FC.movePlayer(state, p, dt, spot.x, spot.y, spot.dive);
      continue;
    }

    // Right after a kick-off the side without the ball holds its shape for a
    // beat, so the team kicking off can actually build a move.
    if (state.grace > 0 && owner && owner.team !== p.team) {
      FC.movePlayer(state, p, dt, p.homeX, p.homeY, false);
      continue;
    }

    if (owner && owner.id === p.id) {
      var goalDist = Math.abs(goalX - p.x);
      var foeInfo = closestRival(state, p);
      if (p.cooldown <= 0 && foeInfo.distance < 66 && state.rng.chance(dt * 1.8)) {
        FC.passBall(state, p, null);
      } else if (p.cooldown <= 0 && goalDist < 430 && p.y > cfg.goal.top - 70 && p.y < cfg.goal.bottom + 70 && state.rng.chance(dt * 0.55)) {
        FC.shootBall(state, p);
      }
      target = {
        x: FC.clamp(p.x + dir * 130, cfg.field.left + 24, cfg.field.right - 24),
        y: FC.clamp(p.y * 0.76 + cfg.field.cy * 0.24 + (state.rng.next() - 0.5) * 16, cfg.field.top + 24, cfg.field.bottom - 24)
      };
      sprint = p.stamina > 0.32 && goalDist > 220;
    } else if (owner && owner.team === p.team) {
      target = supportSpot(state, p, owner);
      sprint = dir * (owner.x - p.x) > 150 && p.stamina > 0.45;
    } else if (owner && owner.team !== p.team) {
      var pressing = pressFor[p.team];
      var isFirst = p.id === pressing[0].id;
      var inOwnThird = dir > 0 ? ball.x < cfg.field.cx : ball.x > cfg.field.cx;
      var aggressive = FC.tacticsMode ? FC.tacticsMode(state, p.team) === 1 : false;
      var isSecond = p.id === pressing[1].id && (inOwnThird || aggressive);
      if (isFirst || isSecond) {
        target = { x: ball.x + ball.vx * 0.13, y: ball.y + ball.vy * 0.13 };
        sprint = p.stamina > 0.22;
        if (ballDistance(state, p) < 32 && p.cooldown <= 0 && state.rng.chance(dt * 2.4)) {
          FC.playerPress(state, p);
        }
      } else {
        var mark = closestRival(state, p);
        target = markSpot(state, p, mark.player);
      }
    } else {
      if (p.id === looseChaser[p.team]) {
        target = { x: ball.x + ball.vx * 0.12, y: ball.y + ball.vy * 0.12 };
        sprint = p.stamina > 0.28;
        if (ballDistance(state, p) < 26 && Math.abs(goalX - p.x) < 300 && p.cooldown <= 0) {
          FC.shootBall(state, p);
        }
      } else {
        target = supportSpot(state, p, null);
      }
    }

    FC.movePlayer(state, p, dt, target.x, target.y, sprint || (sprinting && p.team === 0 && p.id === state.activeId));
  }
};
