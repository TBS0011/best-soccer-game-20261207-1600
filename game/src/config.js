// Harbor Cup tuning, identity and pitch geometry.
// Everything here is data: team colours and names, the field, the clock and the
// physics numbers the simulation reads. No assets, no network.
var FC = window.FC || (window.FC = {});

FC.CONFIG = {
  W: 1280,
  H: 720,
  STEP: 1 / 60,
  MATCH_SECONDS: 180,
  kickoffDelay: 1.25,
  goalDelay: 2.8,

  field: { left: 96, right: 1184, top: 126, bottom: 654, cx: 640, cy: 390 },
  goal: { top: 282, bottom: 498, depth: 34, crossbar: 48 },

  teams: [
    { name: 'HARBOR TIDE', short: 'TIDE', primary: '#22d3b6', secondary: '#eafffb', accent: '#0a6f68', attack: 1, gk: '#b8f7ff' },
    { name: 'SOLAR FC', short: 'SOLAR', primary: '#ffb43c', secondary: '#fff2cf', accent: '#a64a12', attack: -1, gk: '#ffd98a' }
  ],
  roles: ['GK', 'DEF', 'DEF', 'MID', 'MID', 'FWD'],

  physics: {
    gravity: 620,
    passSpeed: 620,
    shotSpeed: 960,
    controlRadius: 20,
    keeperRadius: 30,
    playerSpeed: 228,
    sprintSpeed: 292,
    accelerate: 1500,
    friction: 5.4,
    ballDrag: 0.68,
    groundBounce: 0.5
  },

  colors: {
    ink: '#06131d',
    chalk: '#f3fff7',
    grassA: '#1f8d62',
    grassB: '#197d57',
    grassEdge: '#0f5f43',
    crowdA: '#243b52',
    crowdB: '#314f68'
  }
};

// One-shot event bits the simulation hands to the sound / announcement layer.
FC.EVENT_GOAL = 1;
FC.EVENT_WHISTLE = 2;
FC.EVENT_KICK = 4;
FC.EVENT_TACKLE = 8;
FC.EVENT_THROW = 16;
