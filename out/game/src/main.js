// Boot, fixed-step loop, sound on events, and the small test hooks the
// browser verification uses. The game itself lives in world.js / render.js.
var FC = window.FC || (window.FC = {});

(function () {
  var params = new URLSearchParams(window.location.search);
  var seedParam = Number.parseInt(params.get('seed') || '', 10);
  var seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967295);
  var canvas = document.getElementById('pitch');
  var statusLine = document.getElementById('status');
  var renderer = FC.createRenderer(canvas);
  var input = FC.createInput(canvas);
  var audio = FC.createAudio();
  var state = FC.createWorld(seed);
  var accumulator = 0;
  var last = performance.now();

  function announce(text) { statusLine.textContent = text; }

  function restart() {
    state = FC.createWorld(seed);
    accumulator = 0;
    announce('New match. Harbor Cup kicks off.');
  }

  function handleMeta(actions) {
    if (actions & FC.ACTION_HELP) {
      state.help = !state.help;
      announce(state.help ? 'Help shown.' : 'Help hidden.');
    }
    if (actions & FC.ACTION_TACTICS) {
      var mode = FC.cycleTactics ? FC.cycleTactics(state) : null;
      if (mode) announce('Tactics: ' + mode + '.');
    }
    if (actions & FC.ACTION_PAUSE) {
      if (state.phase !== 'fulltime') {
        state.paused = !state.paused;
        announce(state.paused ? 'Paused.' : 'Playing.');
      }
    }
    if (actions & FC.ACTION_RESTART) restart();
    if (actions & FC.ACTION_CONFIRM) {
      if (state.phase === 'fulltime') restart();
      else if (state.paused) { state.paused = false; announce('Playing.'); }
    }
    return actions & ~(FC.ACTION_HELP | FC.ACTION_PAUSE | FC.ACTION_RESTART | FC.ACTION_CONFIRM | FC.ACTION_TACTICS);
  }

  function handleEvents(events) {
    if (events & FC.EVENT_GOAL) {
      audio.goal();
      audio.crowd(1);
      announce('Goal! ' + FC.CONFIG.teams[state.goalTeam].name + ' scores.');
    }
    if (events & FC.EVENT_WHISTLE) audio.whistle();
    if (events & FC.EVENT_TACKLE) audio.tackle();
    if (events & FC.EVENT_KICK) {
      if (state.comment.indexOf('SHOOT') !== -1) { audio.kick(1.25); audio.swell(); }
      else audio.pass();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var delta = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (input.takePointerUnlock()) audio.unlock();

    var remaining = handleMeta(input.takeActions());
    var source = {
      direction: function () { return input.direction(); },
      sprint: function () { return input.sprint(); },
      takeActions: function () { var a = remaining; remaining = 0; return a; }
    };
    if (!state.paused && state.phase !== 'fulltime') {
      accumulator += delta;
      var guard = 0;
      while (accumulator >= FC.CONFIG.STEP && guard < 16) {
        handleEvents(FC.stepWorld(state, FC.CONFIG.STEP, source));
        accumulator -= FC.CONFIG.STEP;
        guard++;
      }
    } else {
      accumulator = 0;
      FC.stepWorld(state, Math.min(delta, 0.05), source);
    }
    renderer.draw(state);
  }

  // Verification hooks: they only set game state; the rules and rendering stay
  // the real game code, so a playtest through them still proves the game.
  window.__soccerTest = {
    get state() { return state; },
    setTimeLeft: function (seconds) { state.timeLeft = Math.max(0, seconds); },
    setScore: function (a, b) { state.score[0] = a; state.score[1] = b; },
    giveBall: function (team, index) {
      var p = FC.teamPlayers(state, team)[index || 5];
      state.ball.owner = p.id;
      state.ball.lastTouch = team;
      state.ball.x = p.x; state.ball.y = p.y; state.ball.z = 0;
      state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
    },
    placeBall: function (x, y, vx, vy) {
      var b = state.ball;
      b.owner = null; b.x = x; b.y = y; b.z = 0;
      b.vx = vx || 0; b.vy = vy || 0; b.vz = 0; b.kickLock = 0;
    },
    forceGoal: function (team) { FC.scoreGoal(state, team, FC.playerById(state, team * 10 + 5)); },
    snapshot: function () {
      var b = state.ball;
      return {
        phase: state.phase, paused: state.paused, score: state.score.slice(),
        timeLeft: Math.round(state.timeLeft * 100) / 100,
        ball: { x: Math.round(b.x), y: Math.round(b.y), z: Math.round(b.z), owner: b.owner },
        activeId: state.activeId, passes: state.passes.slice(), shots: state.shots.slice(),
        tackles: state.tackles.slice(), comment: state.comment,
        crowdHype: Math.round(state.crowdHype * 100) / 100,
        momentum: state.momentum.slice(),
        feed: state.feed ? state.feed.length : 0,
        feedLast: state.feed && state.feed.length ? state.feed[state.feed.length - 1].text : '',
        tactics: state.tactics ? state.tactics.slice() : [0, 0],
        moments: state.moments ? state.moments.length : 0,
        wind: FC.windReadout ? FC.windReadout(state) : '',
        windStrength: state.windStrength ? Math.round(state.windStrength * 10) / 10 : 0
      };
    }
  };

  announce('Harbor Cup. Move with WASD, pass with Space, shoot with J.');
  requestAnimationFrame(frame);
})();
