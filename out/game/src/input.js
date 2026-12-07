// Keyboard and mouse input. Movement is sampled every frame; the rest are
// one-shot action bits consumed once by the game loop.
var FC = window.FC || (window.FC = {});

FC.ACTIONS = { PASS: 1, SHOOT: 2, PRESS: 4, SWITCH: 8, PAUSE: 16, CONFIRM: 32, RESTART: 64, HELP: 128, TACTICS: 256 };
FC.ACTION_PASS = FC.ACTIONS.PASS;
FC.ACTION_SHOOT = FC.ACTIONS.SHOOT;
FC.ACTION_PRESS = FC.ACTIONS.PRESS;
FC.ACTION_SWITCH = FC.ACTIONS.SWITCH;
FC.ACTION_PAUSE = FC.ACTIONS.PAUSE;
FC.ACTION_CONFIRM = FC.ACTIONS.CONFIRM;
FC.ACTION_RESTART = FC.ACTIONS.RESTART;
FC.ACTION_HELP = FC.ACTIONS.HELP;
FC.ACTION_TACTICS = FC.ACTIONS.TACTICS;

// code -> action bit for the keys that fire once per press.
var KEY_ACTIONS = {
  Space: FC.ACTIONS.PASS,
  KeyJ: FC.ACTIONS.SHOOT,
  KeyK: FC.ACTIONS.PRESS,
  KeyQ: FC.ACTIONS.SWITCH,
  KeyE: FC.ACTIONS.SWITCH,
  KeyP: FC.ACTIONS.PAUSE,
  Escape: FC.ACTIONS.PAUSE,
  Enter: FC.ACTIONS.CONFIRM,
  KeyR: FC.ACTIONS.RESTART,
  KeyH: FC.ACTIONS.HELP,
  KeyT: FC.ACTIONS.TACTICS
};

// Every key the game owns (so the page never scrolls while playing).
var GAME_KEYS = {};
['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight',
 'KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach(function (c) { GAME_KEYS[c] = true; });
Object.keys(KEY_ACTIONS).forEach(function (c) { GAME_KEYS[c] = true; });

FC.createInput = function (canvas) {
  var held = Object.create(null);
  var queued = 0;
  var pointerUnlock = false;

  window.addEventListener('keydown', function (e) {
    if (GAME_KEYS[e.code]) e.preventDefault();
    held[e.code] = true;
    if (e.repeat) return;
    if (KEY_ACTIONS[e.code]) queued |= KEY_ACTIONS[e.code];
  });
  window.addEventListener('keyup', function (e) { held[e.code] = false; });
  window.addEventListener('blur', function () { held = Object.create(null); });
  canvas.addEventListener('pointerdown', function () { pointerUnlock = true; });

  function axis(neg, pos) {
    return (held[pos] ? 1 : 0) - (held[neg] ? 1 : 0);
  }

  return {
    direction: function () {
      var x = axis('ArrowLeft', 'ArrowRight') + axis('KeyA', 'KeyD');
      var y = axis('ArrowUp', 'ArrowDown') + axis('KeyW', 'KeyS');
      var len = Math.sqrt(x * x + y * y);
      if (len <= 0) return { x: 0, y: 0, active: false };
      return { x: x / len, y: y / len, active: true };
    },
    sprint: function () { return !!(held.ShiftLeft || held.ShiftRight); },
    takeActions: function () { var a = queued; queued = 0; return a; },
    takePointerUnlock: function () { var p = pointerUnlock; pointerUnlock = false; return p; }
  };
};
