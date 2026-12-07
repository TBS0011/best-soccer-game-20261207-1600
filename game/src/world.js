// Match state, physics, possession, scoring and the fixed-step simulation.
// This file owns the rules; ai.js only chooses targets and actions.
var FC = window.FC || (window.FC = {});

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function hypot(x, y) { return Math.sqrt(x * x + y * y); }
FC.clamp = clamp;

FC.playerById = function (state, id) {
  for (var i = 0; i < state.players.length; i++) if (state.players[i].id === id) return state.players[i];
  return null;
};

FC.teamPlayers = function (state, team) {
  return state.players.filter(function (p) { return p.team === team; });
};

FC.otherTeam = function (team) { return team === 0 ? 1 : 0; };

function formation(team) {
  var f = FC.CONFIG.field;
  var at = function (d) { return team === 0 ? f.left + d : f.right - d; };
  return [
    { x: at(44), y: f.cy },
    { x: at(174), y: f.cy - 112 },
    { x: at(174), y: f.cy + 112 },
    { x: at(352), y: f.cy - 64 },
    { x: at(352), y: f.cy + 64 },
    { x: at(526), y: f.cy }
  ];
}

function makePlayer(team, index, spot) {
  var cfg = FC.CONFIG;
  var dir = cfg.teams[team].attack;
  return {
    id: team * 10 + index,
    team: team,
    number: index + 1,
    role: cfg.roles[index],
    x: spot.x, y: spot.y,
    homeX: spot.x, homeY: spot.y,
    vx: 0, vy: 0,
    facing: dir,
    stamina: 1,
    cooldown: 0,
    pressure: 0,
    controlled: team === 0 && index === 5
  };
}

FC.createWorld = function (seed) {
  var cfg = FC.CONFIG;
  var state = {
    seed: seed >>> 0,
    rng: FC.createRandom(seed),
    players: [],
    ball: { x: cfg.field.cx, y: cfg.field.cy, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, owner: null, lastTouch: 0, lastPlayer: -1, kickLock: 0 },
    score: [0, 0],
    timeLeft: cfg.MATCH_SECONDS,
    elapsed: 0,
    phase: 'kickoff',
    phaseTimer: cfg.kickoffDelay,
    kickoffTeam: 0,
    paused: false,
    help: false,
    activeId: 5,
    events: 0,
    comment: '',
    commentTimer: 0,
    crowdHype: 0.28,
    momentum: [0, 0],
    feed: [],
    tactics: [0, 0],
    moments: [],
    grace: 0,
    shake: 0,
    flash: 0,
    particles: [],
    passes: [0, 0],
    shots: [0, 0],
    tackles: [0, 0],
    winner: null,
    lastScorer: null
  };
  for (var t = 0; t < 2; t++) {
    var spots = formation(t);
    for (var i = 0; i < spots.length; i++) state.players.push(makePlayer(t, i, spots[i]));
  }
  FC.resetKickoff(state, 0);
  return state;
};

FC.resetKickoff = function (state, team) {
  var cfg = FC.CONFIG;
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    var spot = formation(p.team)[p.number - 1];
    p.x = spot.x; p.y = spot.y; p.homeX = spot.x; p.homeY = spot.y;
    p.vx = 0; p.vy = 0; p.cooldown = 0; p.pressure = 0;
    p.facing = cfg.teams[p.team].attack;
    p.stamina = clamp(p.stamina + 0.22, 0, 1);
  }
  var kicker = FC.playerById(state, team * 10 + 5);
  var dir = cfg.teams[team].attack;
  kicker.x = cfg.field.cx - dir * 20;
  kicker.y = cfg.field.cy;
  var b = state.ball;
  b.x = cfg.field.cx; b.y = cfg.field.cy; b.z = 0;
  b.vx = 0; b.vy = 0; b.vz = 0; b.spin = 0;
  b.owner = kicker.id; b.lastTouch = team; b.lastPlayer = kicker.id; b.kickLock = 0;
  state.phase = 'kickoff';
  state.phaseTimer = cfg.kickoffDelay;
  state.kickoffTeam = team;
  state.comment = 'KICK OFF';
  state.commentTimer = 1.1;
  state.crowdHype = Math.max(state.crowdHype, 0.35);
  if (FC.commentaryEvent) FC.commentaryEvent(state, 'kickoff', { team: team });
};

function setComment(state, text, time) {
  state.comment = text;
  state.commentTimer = time || 1.1;
}

FC.switchPlayer = function (state) {
  var active = FC.playerById(state, state.activeId);
  var f = FC.CONFIG.field;
  var candidates = FC.teamPlayers(state, 0).filter(function (p) { return p.role !== 'GK' && p.id !== active.id; });
  candidates.sort(function (a, b) {
    return hypot(a.x - state.ball.x, a.y - state.ball.y) - hypot(b.x - state.ball.x, b.y - state.ball.y);
  });
  var next = candidates[0];
  if (!next) return;
  active.controlled = false;
  next.controlled = true;
  state.activeId = next.id;
  setComment(state, 'PLAYER SWITCH', 0.8);
};

FC.passBall = function (state, player, target) {
  var cfg = FC.CONFIG;
  if (!target) {
    var mates = FC.teamPlayers(state, player.team).filter(function (p) { return p.id !== player.id && p.role !== 'GK'; });
    var best = null, bestScore = -1e9;
    for (var i = 0; i < mates.length; i++) {
      var m = mates[i];
      var dir = cfg.teams[player.team].attack;
      var ahead = (m.x - player.x) * dir;
      var score = ahead * 1.4 - hypot(m.x - player.x, m.y - player.y) * 0.35 + m.stamina * 40;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    target = best;
  }
  if (!target) return false;
  var tx = target.x + target.vx * 0.18;
  var ty = target.y + target.vy * 0.18;
  var dx = tx - player.x, dy = ty - player.y;
  var len = Math.max(1, hypot(dx, dy));
  var b = state.ball;
  b.owner = null;
  b.x = player.x + dx / len * 15;
  b.y = player.y + dy / len * 15;
  b.z = 3;
  b.vx = dx / len * cfg.physics.passSpeed * (0.85 + player.stamina * 0.22);
  b.vy = dy / len * cfg.physics.passSpeed * (0.85 + player.stamina * 0.22);
  b.vz = 64;
  b.spin = (state.rng.next() - 0.5) * 0.5;
  b.lastTouch = player.team;
  b.lastPlayer = player.id;
  b.kickLock = 0.24;
  player.cooldown = 0.38;
  player.facing = dx / len;
  state.passes[player.team]++;
  if (FC.commentaryEvent) FC.commentaryEvent(state, 'pass', { team: player.team, count: state.passes[player.team] });
  state.events |= FC.EVENT_KICK;
  setComment(state, cfg.teams[player.team].short + ' PASS', 0.85);
  return true;
};

FC.shootBall = function (state, player, aimY) {
  var cfg = FC.CONFIG;
  var dir = cfg.teams[player.team].attack;
  var goalX = dir > 0 ? cfg.field.right + 6 : cfg.field.left - 6;
  var keeper = null;
  var foes = FC.teamPlayers(state, FC.otherTeam(player.team));
  for (var i = 0; i < foes.length; i++) if (foes[i].role === 'GK') keeper = foes[i];
  if (aimY === undefined) {
    if (keeper && keeper.y < cfg.field.cy) aimY = cfg.goal.bottom - 26;
    else aimY = cfg.goal.top + 26;
    aimY += (state.rng.next() - 0.5) * 26;
  }
  aimY = clamp(aimY, cfg.goal.top + 8, cfg.goal.bottom - 8);
  var dx = goalX - player.x, dy = aimY - player.y;
  var len = Math.max(1, hypot(dx, dy));
  var b = state.ball;
  b.owner = null;
  b.x = player.x + dx / len * 17;
  b.y = player.y + dy / len * 17;
  b.z = 4;
  b.vx = dx / len * cfg.physics.shotSpeed * (0.88 + player.stamina * 0.16);
  b.vy = dy / len * cfg.physics.shotSpeed * (0.88 + player.stamina * 0.16);
  b.vz = 190 + state.rng.next() * 60;
  b.spin = (state.rng.next() - 0.5) * 0.55;
  b.lastTouch = player.team;
  b.lastPlayer = player.id;
  b.kickLock = 0.32;
  player.cooldown = 0.55;
  player.stamina = clamp(player.stamina - 0.07, 0, 1);
  player.facing = dx / len;
  state.shots[player.team]++;
  if (FC.momentumEvent) FC.momentumEvent(state, 'shot', player.team);
  if (FC.commentaryEvent) FC.commentaryEvent(state, 'shot', { team: player.team, player: player });
  if (FC.highlightEvent) FC.highlightEvent(state, 'shot', { team: player.team, player: player });
  state.events |= FC.EVENT_KICK;
  setComment(state, cfg.teams[player.team].short + ' SHOOT!', 0.9);
  return true;
};

FC.playerPress = function (state, player) {
  if (player.cooldown > 0) return false;
  var cfg = FC.CONFIG;
  player.cooldown = 0.62;
  player.stamina = clamp(player.stamina - 0.11, 0, 1);
  state.tackles[player.team]++;
  var owner = state.ball.owner !== null ? FC.playerById(state, state.ball.owner) : null;
  if (owner && owner.team !== player.team) {
    var d = hypot(owner.x - player.x, owner.y - player.y);
    if (d < 38) {
      var chance = 0.42 + player.stamina * 0.34 - owner.stamina * 0.14;
      if (state.rng.next() < chance) {
        state.ball.owner = player.id;
        state.ball.lastTouch = player.team;
        state.ball.lastPlayer = player.id;
        state.ball.kickLock = 0.18;
        player.facing = owner.x < player.x ? -1 : 1;
        state.events |= FC.EVENT_TACKLE;
        setComment(state, 'BIG PRESS!', 1.0);
        if (FC.commentaryEvent) FC.commentaryEvent(state, 'press', { team: player.team });
        if (FC.highlightEvent) FC.highlightEvent(state, 'press', { team: player.team });
        state.crowdHype = Math.max(state.crowdHype, 0.55);
        return true;
      }
    }
  }
  state.events |= FC.EVENT_TACKLE;
  setComment(state, 'PRESS', 0.6);
  return false;
};

FC.scoreGoal = function (state, team, scorer) {
  var cfg = FC.CONFIG;
  state.score[team]++;
  state.lastScorer = scorer ? scorer.number : null;
  state.goalTeam = team;
  state.kickoffTeam = FC.otherTeam(team);
  state.phase = 'goal';
  state.phaseTimer = cfg.goalDelay;
  state.crowdHype = 1;
  if (FC.momentumEvent) FC.momentumEvent(state, 'goal', team);
  if (FC.commentaryEvent) FC.commentaryEvent(state, 'goal', { team: team, scorer: scorer });
  if (FC.highlightEvent) FC.highlightEvent(state, 'goal', { team: team, scorer: scorer });
  state.shake = 18;
  state.flash = 1;
  var dir = cfg.teams[team].attack;
  var b = state.ball;
  b.owner = null; b.vx = 0; b.vy = 0; b.vz = 0; b.z = 16;
  b.x = dir > 0 ? cfg.field.right + cfg.goal.depth * 0.55 : cfg.field.left - cfg.goal.depth * 0.55;
  b.y = clamp(scorer ? scorer.y : cfg.field.cy, cfg.goal.top + 12, cfg.goal.bottom - 12);
  setComment(state, 'GOAL! ' + cfg.teams[team].short, 2.4);
  state.events |= FC.EVENT_GOAL;
  for (var i = 0; i < 90; i++) {
    var a = state.rng.next() * Math.PI * 2;
    var sp = 90 + state.rng.next() * 280;
    state.particles.push({
      x: b.x, y: b.y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
      life: 1.1 + state.rng.next() * 1.2,
      max: 2.3,
      size: 3 + state.rng.next() * 4,
      color: state.rng.pick([cfg.teams[team].primary, cfg.teams[team].secondary, '#ffffff', '#ffe97a']),
      grav: 280
    });
  }
};

function finishMatch(state) {
  state.phase = 'fulltime';
  state.paused = false;
  state.timeLeft = 0;
  state.winner = state.score[0] > state.score[1] ? 0 : (state.score[0] < state.score[1] ? 1 : -1);
  state.crowdHype = Math.max(state.crowdHype, 0.8);
  if (FC.commentaryEvent) FC.commentaryEvent(state, 'fulltime', {});
  setComment(state, 'FULL TIME', 10);
  state.events |= FC.EVENT_WHISTLE;
}

FC.movePlayer = function (state, p, dt, tx, ty, sprint) {
  var cfg = FC.CONFIG.physics;
  var dx = tx - p.x, dy = ty - p.y;
  var len = Math.hypot(dx, dy);
  if (len > 4) {
    var scale = Math.min(1, len / 70);
    var speed = (sprint ? cfg.sprintSpeed : cfg.playerSpeed) * (0.58 + p.stamina * 0.42) * scale;
    if (FC.momentumBonus) speed *= FC.momentumBonus(state, p.team);
    p.vx += (dx / len * speed - p.vx) * Math.min(1, cfg.accelerate * dt / Math.max(1, speed));
    p.vy += (dy / len * speed - p.vy) * Math.min(1, cfg.accelerate * dt / Math.max(1, speed));
  } else {
    p.vx -= p.vx * Math.min(1, cfg.friction * dt);
    p.vy -= p.vy * Math.min(1, cfg.friction * dt);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  var f = FC.CONFIG.field;
  p.x = clamp(p.x, f.left + 8, f.right - 8);
  p.y = clamp(p.y, f.top + 10, f.bottom - 10);
  if (Math.hypot(p.vx, p.vy) > 18) p.facing = p.vx >= 0 ? 1 : -1;
};

function separatePlayers(state) {
  var ps = state.players;
  for (var i = 0; i < ps.length; i++) {
    for (var j = i + 1; j < ps.length; j++) {
      var a = ps[i], b = ps[j];
      var dx = b.x - a.x, dy = b.y - a.y;
      var d = Math.hypot(dx, dy);
      if (d > 0.1 && d < 23) {
        var push = (23 - d) * 0.5;
        a.x -= dx / d * push; a.y -= dy / d * push;
        b.x += dx / d * push; b.y += dy / d * push;
      }
    }
  }
}

function nearestOpponent(state, p) {
  var best = null, bd = 1e9;
  for (var i = 0; i < state.players.length; i++) {
    var o = state.players[i];
    if (o.team === p.team) continue;
    var d = hypot(o.x - p.x, o.y - p.y);
    if (d < bd) { bd = d; best = o; }
  }
  return { player: best, distance: bd };
}

function updateBall(state, dt) {
  var cfg = FC.CONFIG;
  var b = state.ball;
  var f = cfg.field;
  if (b.owner !== null) {
    var p = FC.playerById(state, b.owner);
    if (p) {
      var tx = clamp(p.x + p.facing * 16, f.left + 3, f.right - 3);
      var ty = clamp(p.y + Math.sin(state.elapsed * 9) * 2, f.top + 3, f.bottom - 3);
      b.x += (tx - b.x) * Math.min(1, 18 * dt);
      b.y += (ty - b.y) * Math.min(1, 18 * dt);
      b.z = 0; b.vz = 0; b.spin = 0;
      b.vx = p.vx; b.vy = p.vy;
      return;
    }
    b.owner = null;
  }

  b.kickLock = Math.max(0, b.kickLock - dt);
  var oldVy = b.vy;
  b.vx += -oldVy * b.spin * dt;
  b.vy += b.vx * b.spin * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  b.vz -= cfg.physics.gravity * dt;
  if (b.z <= 0) {
    b.z = 0;
    if (b.vz < -70) b.vz = -b.vz * cfg.physics.groundBounce;
    else b.vz = 0;
    var drag = Math.exp(-cfg.physics.ballDrag * dt);
    b.vx *= drag; b.vy *= drag;
  }
  if (Math.hypot(b.vx, b.vy) > 620 && state.rng.next() < dt * 20) {
    state.particles.push({
      x: b.x, y: b.y + b.z * 0.25, vx: -b.vx * 0.08, vy: -b.vy * 0.08,
      life: 0.26, max: 0.26, size: 2, color: '#dfffff', grav: 0
    });
  }

  var g = cfg.goal;
  var inMouth = b.y > g.top && b.y < g.bottom;
  if (state.phase === 'play' && ((b.x <= f.left + 2 && inMouth && b.z < g.crossbar) || (b.x >= f.right - 2 && inMouth && b.z < g.crossbar))) {
    var scoring = b.x <= f.left + 2 ? 1 : 0;
    var scorer = b.lastPlayer >= 0 ? FC.playerById(state, b.lastPlayer) : null;
    if (scorer && scorer.team !== scoring) scorer = null;
    FC.scoreGoal(state, scoring, scorer);
    return;
  }

  var out = false;
  if (b.x < f.left) { b.x = f.left; b.vx = Math.abs(b.vx) * 0.46; out = true; }
  else if (b.x > f.right) { b.x = f.right; b.vx = -Math.abs(b.vx) * 0.46; out = true; }
  if (b.y < f.top) { b.y = f.top; b.vy = Math.abs(b.vy) * 0.46; out = true; }
  else if (b.y > f.bottom) { b.y = f.bottom; b.vy = -Math.abs(b.vy) * 0.46; out = true; }
  if (out) {
    b.vz = Math.max(b.vz, 40);
    state.events |= FC.EVENT_THROW;
    setComment(state, 'THROW-IN', 0.7);
    return;
  }

  var catcher = null, cd = 1e9;
  for (var i = 0; i < state.players.length; i++) {
    var pl = state.players[i];
    if (b.kickLock > 0 && pl.id === b.lastPlayer) continue;
    var radius = pl.role === 'GK' ? cfg.physics.keeperRadius : cfg.physics.controlRadius;
    var d = hypot(pl.x - b.x, pl.y - b.y);
    if (d < radius && b.z < (pl.role === 'GK' ? 26 : 15) && d < cd) { cd = d; catcher = pl; }
  }
  if (catcher) {
    var completedPass = catcher.team === b.lastTouch && b.lastPlayer >= 0 && b.lastPlayer !== catcher.id;
    b.owner = catcher.id;
    b.lastTouch = catcher.team;
    b.lastPlayer = catcher.id;
    b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0; b.spin = 0;
    catcher.cooldown = Math.max(catcher.cooldown, catcher.role === 'GK' ? 0.5 : 0.12);
    if (completedPass && FC.momentumEvent) FC.momentumEvent(state, 'pass', catcher.team);
  }
}

function updateParticles(state, dt) {
  for (var i = state.particles.length - 1; i >= 0; i--) {
    var q = state.particles[i];
    q.life -= dt;
    if (q.life <= 0) { state.particles.splice(i, 1); continue; }
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += q.grav * dt;
    q.vx *= 0.99;
  }
  state.crowdHype = Math.max(0.12, state.crowdHype - dt * 0.24);
  state.shake = Math.max(0, state.shake - dt * 26);
  state.flash = Math.max(0, state.flash - dt * 2.2);
  state.commentTimer = Math.max(0, state.commentTimer - dt);
  for (var j = 0; j < state.players.length; j++) {
    var p = state.players[j];
    p.cooldown = Math.max(0, p.cooldown - dt);
    var foe = nearestOpponent(state, p);
    p.pressure = clamp(1 - foe.distance / 120, 0, 1);
    if (p.role === 'GK') p.stamina = clamp(p.stamina + dt * 0.30, 0, 1);
    else if (foe.distance < 34 && Math.hypot(p.vx, p.vy) > 120) p.stamina = clamp(p.stamina - dt * 0.10, 0, 1);
    else p.stamina = clamp(p.stamina + dt * 0.13, 0, 1);
  }
}

FC.stepWorld = function (state, dt, input) {
  state.events = 0;
  if (state.paused || state.phase === 'fulltime') { updateParticles(state, dt); return 0; }

  state.elapsed += dt;

  if (state.phase === 'goal') {
    state.phaseTimer -= dt;
    state.ball.z = Math.max(4, state.ball.z - dt * 22);
    updateParticles(state, dt);
    if (state.phaseTimer <= 0) FC.resetKickoff(state, state.kickoffTeam || 0);
    return state.events;
  }

  if (state.phase === 'kickoff') {
    state.phaseTimer -= dt;
    var kicker = FC.playerById(state, state.kickoffTeam * 10 + 5);
    for (var i = 0; i < state.players.length; i++) FC.movePlayer(state, state.players[i], dt, state.players[i].homeX, state.players[i].homeY, false);
    if (kicker) { kicker.x = FC.CONFIG.field.cx - FC.CONFIG.teams[kicker.team].attack * 20; kicker.y = FC.CONFIG.field.cy; }
    updateParticles(state, dt);
    if (state.phaseTimer <= 0) {
      state.phase = 'play';
      state.grace = 1.5;
      setComment(state, 'PLAY!', 0.9);
      state.events |= FC.EVENT_WHISTLE;
    }
    return state.events;
  }

  state.timeLeft -= dt;
  if (FC.momentumTick) FC.momentumTick(state, dt);
  if (FC.tacticsTick) FC.tacticsTick(state, dt);
  state.grace = Math.max(0, state.grace - dt);
  if (state.timeLeft <= 0) { finishMatch(state); return state.events; }

  var manual = input && input.direction ? input.direction() : { x: 0, y: 0, active: false };
  var sprinting = input && input.sprint ? input.sprint() : false;
  var actions = input && input.takeActions ? input.takeActions() : 0;

  FC.updateAI(state, dt, manual, sprinting);
  if (manual.active) {
    var active = FC.playerById(state, state.activeId);
    if (active) FC.movePlayer(state, active, dt, active.x + manual.x * 100, active.y + manual.y * 100, sprinting);
  }
  separatePlayers(state);

  var owner = state.ball.owner !== null ? FC.playerById(state, state.ball.owner) : null;
  var activePlayer = FC.playerById(state, state.activeId);
  if (actions & FC.ACTION_SWITCH) FC.switchPlayer(state);
  if (actions & FC.ACTION_PRESS) FC.playerPress(state, activePlayer);
  if (actions & FC.ACTION_PASS) {
    if (owner && owner.team === 0) FC.passBall(state, owner, owner.id === activePlayer.id ? null : activePlayer);
    else if (owner && owner.team === 1) setComment(state, 'MARK UP', 0.6);
    else if (hypot(state.ball.x - activePlayer.x, state.ball.y - activePlayer.y) < 30) FC.passBall(state, activePlayer, null);
  }
  if (actions & FC.ACTION_SHOOT) {
    if (owner && owner.team === 0 && owner.id === activePlayer.id) FC.shootBall(state, owner);
    else if (owner && owner.team === 0) FC.passBall(state, owner, activePlayer);
    else if (hypot(state.ball.x - activePlayer.x, state.ball.y - activePlayer.y) < 32) FC.shootBall(state, activePlayer);
  }

  updateBall(state, dt);
  updateParticles(state, dt);
  return state.events;
};
