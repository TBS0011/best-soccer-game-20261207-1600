// Canvas renderer: stadium, markings, kits, ball, scoreboard, clock and celebration overlays.
// Everything is drawn from code; the game ships no images, fonts or sounds.
var FC = window.FC || (window.FC = {});

FC.createRenderer = function (canvas) {
  var cfg = FC.CONFIG;
  var f = cfg.field;
  var g = cfg.goal;
  var ctx = canvas.getContext('2d');
  canvas.width = cfg.W;
  canvas.height = cfg.H;

  function round(x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function hash(n) {
    var x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function label(text, x, y, size, color, align, weight) {
    ctx.font = (weight || '700') + ' ' + size + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function drawStands(state) {
    var W = cfg.W, H = cfg.H;
    ctx.fillStyle = '#071018';
    ctx.fillRect(0, 0, W, H);

    // Concrete terraces around the pitch.
    ctx.fillStyle = '#172a39';
    round(8, 14, W - 16, 100, 10); ctx.fill();
    round(8, 662, W - 16, 46, 10); ctx.fill();
    round(8, 118, 78, 538, 8); ctx.fill();
    round(W - 86, 118, 78, 538, 8); ctx.fill();

    var hype = state.crowdHype;
    var t = state.elapsed;
    var i, x, y, wave, c;
    for (i = 0; i < 250; i++) {
      x = 14 + hash(i * 3.1 + 1) * (W - 28);
      y = 20 + hash(i * 5.7 + 2) * 88;
      wave = 0.5 + 0.5 * Math.sin(t * (2.6 + hype * 4) + i * 0.7);
      c = hash(i * 9.3 + 3) > 0.5 ? cfg.teams[0].primary : cfg.teams[1].primary;
      ctx.globalAlpha = 0.32 + wave * (0.22 + hype * 0.42);
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x, y - wave * hype * 5, 2.1 + hype * 1.4, 0, 6.283); ctx.fill();
    }
    for (i = 0; i < 110; i++) {
      x = 14 + hash(i * 7.7 + 11) * (W - 28);
      y = 668 + hash(i * 4.4 + 12) * 34;
      wave = 0.5 + 0.5 * Math.sin(t * (2.2 + hype * 3.4) + i * 0.9);
      ctx.globalAlpha = 0.30 + wave * (0.25 + hype * 0.4);
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : (i % 2 ? cfg.teams[0].primary : cfg.teams[1].primary);
      ctx.beginPath(); ctx.arc(x, y - wave * hype * 4, 1.9 + hype * 1.2, 0, 6.283); ctx.fill();
    }
    for (i = 0; i < 120; i++) {
      y = 126 + hash(i * 2.9 + 21) * 524;
      x = (i % 2 ? 14 : W - 24) + hash(i * 6.1 + 22) * 62;
      ctx.globalAlpha = 0.22 + 0.35 * Math.abs(Math.sin(t * 1.8 + i));
      ctx.fillStyle = i % 2 ? cfg.teams[0].primary : cfg.teams[1].primary;
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floodlights and their soft cones.
    var lights = [[44, 34], [W - 44, 34], [44, 686], [W - 44, 686]];
    for (i = 0; i < lights.length; i++) {
      var lx = lights[i][0], ly = lights[i][1];
      var glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 110);
      glow.addColorStop(0, 'rgba(210,255,248,0.30)');
      glow.addColorStop(1, 'rgba(210,255,248,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, ly, 110, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#dff7ff';
      round(lx - 10, ly - 4, 20, 8, 3); ctx.fill();
    }
  }

  function drawPitch(state) {
    ctx.save();
    round(f.left - 36, f.top - 12, f.right - f.left + 72, f.bottom - f.top + 24, 14);
    ctx.clip();

    var grad = ctx.createLinearGradient(0, f.top, 0, f.bottom);
    grad.addColorStop(0, '#1a7555');
    grad.addColorStop(0.5, cfg.colors.grassA);
    grad.addColorStop(1, '#166c4d');
    ctx.fillStyle = grad;
    ctx.fillRect(f.left - 36, f.top - 12, f.right - f.left + 72, f.bottom - f.top + 24);

    var stripes = 12;
    var sw = (f.right - f.left) / stripes;
    for (var i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(f.left + i * sw, f.top, sw, f.bottom - f.top);
    }
    // Soft vignette keeps the eye on the play.
    var vg = ctx.createRadialGradient(f.cx, f.cy, 160, f.cx, f.cy, 660);
    vg.addColorStop(0, 'rgba(255,255,255,0.03)');
    vg.addColorStop(1, 'rgba(0,20,12,0.30)');
    ctx.fillStyle = vg;
    ctx.fillRect(f.left - 36, f.top - 12, f.right - f.left + 72, f.bottom - f.top + 24);

    ctx.strokeStyle = 'rgba(238,255,242,0.86)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(f.left, f.top, f.right - f.left, f.bottom - f.top);
    ctx.beginPath(); ctx.moveTo(f.cx, f.top); ctx.lineTo(f.cx, f.bottom); ctx.stroke();

    ctx.beginPath(); ctx.arc(f.cx, f.cy, 82, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.arc(f.cx, f.cy, 3.5, 0, 6.283); ctx.fillStyle = 'rgba(238,255,242,0.9)'; ctx.fill();

    var boxH = 168, smallH = 104, boxW = 148, smallW = 62;
    var leftBox = { x: f.left, y: f.cy - boxH / 2, w: boxW, h: boxH };
    var rightBox = { x: f.right - boxW, y: f.cy - boxH / 2, w: boxW, h: boxH };
    var leftSmall = { x: f.left, y: f.cy - smallH / 2, w: smallW, h: smallH };
    var rightSmall = { x: f.right - smallW, y: f.cy - smallH / 2, w: smallW, h: smallH };
    ctx.strokeRect(leftBox.x, leftBox.y, leftBox.w, leftBox.h);
    ctx.strokeRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
    ctx.strokeRect(leftSmall.x, leftSmall.y, leftSmall.w, leftSmall.h);
    ctx.strokeRect(rightSmall.x, rightSmall.y, rightSmall.w, rightSmall.h);
    ctx.beginPath(); ctx.arc(f.left + 106, f.cy, 3, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(f.right - 106, f.cy, 3, 0, 6.283); ctx.fill();

    ctx.beginPath(); ctx.arc(f.left, f.top, 22, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(f.left, f.bottom, 22, -Math.PI / 2, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(f.right, f.top, 22, Math.PI / 2, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(f.right, f.bottom, 22, Math.PI, Math.PI * 1.5); ctx.stroke();

    // Penalty arcs, clipped to the area outside each box.
    ctx.save();
    ctx.beginPath(); ctx.rect(f.left + boxW, f.cy - 150, 120, 300); ctx.clip();
    ctx.beginPath(); ctx.arc(f.left + 106, f.cy, 58, -1.05, 1.05); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(f.right - boxW - 120, f.cy - 150, 120, 300); ctx.clip();
    ctx.beginPath(); ctx.arc(f.right - 106, f.cy, 58, Math.PI - 1.05, Math.PI + 1.05); ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawGoal(team) {
    var dir = cfg.teams[team].attack;
    var xLine = dir > 0 ? f.right : f.left;
    var xBack = xLine + dir * g.depth;
    var top = g.top, bottom = g.bottom;
    var col = cfg.teams[team].primary;

    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(4,18,24,0.62)';
    ctx.fillRect(Math.min(xLine, xBack), top, g.depth, bottom - top);

    ctx.strokeStyle = 'rgba(215,245,255,0.42)';
    ctx.lineWidth = 1;
    for (var y = top; y <= bottom; y += 11) {
      ctx.beginPath(); ctx.moveTo(Math.min(xLine, xBack), y); ctx.lineTo(Math.max(xLine, xBack), y); ctx.stroke();
    }
    for (var x = Math.min(xLine, xBack); x <= Math.max(xLine, xBack); x += 11) {
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
    }

    ctx.strokeStyle = '#f4ffff';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(xLine, top); ctx.lineTo(xLine, bottom); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(xBack, top); ctx.lineTo(xBack, bottom); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xLine, top); ctx.lineTo(xBack, top); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xLine, bottom); ctx.lineTo(xBack, bottom); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(xLine, top, 4.5, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(xLine, bottom, 4.5, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  function drawPlayers(state) {
    var i;
    for (i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      var tcfg = cfg.teams[p.team];
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + 7, 14, 7, 0, 0, 6.283); ctx.fill();
    }
    for (i = 0; i < state.players.length; i++) {
      p = state.players[i];
      tcfg = cfg.teams[p.team];
      var kit = p.role === 'GK' ? tcfg.gk : (p.number % 2 ? tcfg.primary : tcfg.secondary);
      var ink = p.role === 'GK' ? '#24404a' : tcfg.accent;

      // Direction wedge / shoulders.
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(p.x + p.facing * 10, p.y, 7, -1.2, 1.2);
      ctx.fill();

      ctx.fillStyle = kit;
      ctx.strokeStyle = 'rgba(5,18,25,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, 6.283); ctx.fill(); ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      ctx.beginPath(); ctx.arc(p.x - 3.5, p.y - 4, 4, 0, 6.283); ctx.fill();

      label(String(p.number), p.x, p.y + 0.5, 11, '#08222a', 'center', '800');

      if (p.id === state.activeId) {
        var pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 7);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 + pulse * 0.4) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, 18 + pulse * 2, 0, 6.283); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 25); ctx.lineTo(p.x - 5, p.y - 33); ctx.lineTo(p.x + 5, p.y - 33);
        ctx.closePath(); ctx.fill();
        // Stamina ring.
        ctx.strokeStyle = p.stamina > 0.35 ? '#8dffd9' : '#ffcf68';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 22, -Math.PI / 2, -Math.PI / 2 + p.stamina * 6.283); ctx.stroke();
      }
      if (p.cooldown > 0.12 && p.role !== 'GK') {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 16, -Math.PI / 2, -Math.PI / 2 + (1 - p.cooldown / 0.62) * 6.283); ctx.stroke();
      }
    }
  }

  function drawBall(state) {
    var b = state.ball;
    var lift = Math.min(28, b.z);
    var shadowR = 8 - lift * 0.09;
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.ellipse(b.x + lift * 0.32, b.y + 6 + lift * 0.2, shadowR, shadowR * 0.48, 0, 0, 6.283); ctx.fill();

    var speed = Math.hypot(b.vx, b.vy);
    if (speed > 430) {
      ctx.strokeStyle = 'rgba(235,255,255,0.35)';
      ctx.lineWidth = 2;
      for (var i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(b.x - b.vx / speed * i * 9, b.y - b.vy / speed * i * 9 - lift * 0.1);
        ctx.lineTo(b.x - b.vx / speed * (i * 9 + 7), b.y - b.vy / speed * (i * 9 + 7) - lift * 0.1);
        ctx.stroke();
      }
    }
    var by = b.y - lift * 0.58;
    var r = 7 + lift * 0.035;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#12313a';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(b.x, by, r, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#16333c';
    var spots = [[0, -3], [4, 1], [-4, 1], [0, 4]];
    for (var j = 0; j < spots.length; j++) {
      ctx.beginPath(); ctx.arc(b.x + spots[j][0] * r / 7, by + spots[j][1] * r / 7, 1.6, 0, 6.283); ctx.fill();
    }
  }

  function drawParticles(state) {
    for (var i = 0; i < state.particles.length; i++) {
      var q = state.particles[i];
      ctx.globalAlpha = Math.min(1, q.life / 0.5);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x, q.y, q.size, q.size * 0.7);
    }
    ctx.globalAlpha = 1;
  }

  function clockText(seconds) {
    var s = Math.max(0, Math.ceil(seconds));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function drawHUD(state) {
    var x = 350, y = 12, w = 580, h = 98;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(5,18,27,0.88)';
    round(x, y, w, h, 14); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(150,240,230,0.34)';
    ctx.lineWidth = 1.5; ctx.stroke();

    ctx.fillStyle = cfg.teams[0].primary;
    round(x + 8, y + 8, 5, h - 16, 3); ctx.fill();
    ctx.fillStyle = cfg.teams[1].primary;
    round(x + w - 13, y + 8, 5, h - 16, 3); ctx.fill();

    label(cfg.teams[0].name, x + 24, y + 30, 17, '#eafffb', 'left', '800');
    label(cfg.teams[1].name, x + w - 24, y + 30, 17, '#fff3d6', 'right', '800');

    ctx.font = '800 44px Consolas, "Courier New", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(state.score[0]), x + 206, y + 68);
    ctx.fillText(String(state.score[1]), x + w - 206, y + 68);

    label('CLOCK', x + w / 2, y + 26, 10, '#89b6bd', 'center', '700');
    label(clockText(state.timeLeft), x + w / 2, y + 66, 34, state.timeLeft < 20 ? '#ffcf6b' : '#f3ffff', 'center', '800');

    // Possession strip under the scoreboard.
    var touch = state.ball.lastTouch;
    ctx.fillStyle = 'rgba(5,18,27,0.7)';
    round(510, 112, 260, 7, 4); ctx.fill();
    ctx.fillStyle = cfg.teams[0].primary;
    round(510, 112, touch === 0 ? 164 : 80, 7, 4); ctx.fill();
    ctx.fillStyle = cfg.teams[1].primary;
    round(510 + (touch === 0 ? 164 : 80), 112, touch === 0 ? 96 : 180, 7, 4); ctx.fill();

    // Momentum bars: form built from passes, shots and goals.
    var mm = state.momentum || [0, 0];
    ctx.fillStyle = 'rgba(3,14,20,0.72)';
    round(14, 52, 168, 46, 8); ctx.fill();
    label('MOMENTUM', 24, 63, 9, '#9fd7d5', 'left', '700');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    round(24, 70, 148, 6, 3); ctx.fill();
    round(24, 82, 148, 6, 3); ctx.fill();
    if (mm[0] > 0.2) {
      ctx.fillStyle = cfg.teams[0].primary;
      round(24, 70, 148 * mm[0] / 10, 6, 3); ctx.fill();
    }
    if (mm[1] > 0.2) {
      ctx.fillStyle = cfg.teams[1].primary;
      round(24, 82, 148 * mm[1] / 10, 6, 3); ctx.fill();
    }

    // Live commentary: the last few moments, stamped with the match minute.
    var feed = FC.commentaryLines ? FC.commentaryLines(state) : [];
    if (feed.length > 0) {
      ctx.fillStyle = 'rgba(3,14,20,0.72)';
      round(14, 106, 300, 20 + feed.length * 16, 8); ctx.fill();
      label('COMMENTARY', 24, 121, 9, '#9fd7d5', 'left', '700');
      for (var fi = 0; fi < feed.length; fi++) {
        label(feed[fi], 24, 139 + fi * 16, 11, '#e6f7f5', 'left', '600');
      }
    }

    label('HARBOR CUP', 18, 24, 15, '#dff9ff', 'left', '800');
    label('OFFLINE • 6 A SIDE', 18, 42, 10, '#8fb6c2', 'left', '700');

    if (state.comment && state.commentTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.commentTimer * 2.2);
      ctx.font = '800 17px "Segoe UI", Arial, sans-serif';
      var tw = ctx.measureText(state.comment).width + 34;
      ctx.fillStyle = 'rgba(5,20,28,0.82)';
      round(f.cx - tw / 2, 124, tw, 30, 15); ctx.fill();
      label(state.comment, f.cx, 139, 17, '#f5ffff', 'center', '800');
      ctx.globalAlpha = 1;
    }

    label('WASD / ARROWS MOVE   SHIFT SPRINT   SPACE PASS   J SHOOT   K PRESS   Q/E SWITCH   P PAUSE   H HELP',
      18, 697, 12, 'rgba(220,242,246,0.74)', 'left', '700');
    label('SHOTS ' + state.shots[0] + '-' + state.shots[1] + '   PASSES ' + state.passes[0] + '-' + state.passes[1],
      cfg.W - 18, 697, 12, 'rgba(220,242,246,0.74)', 'right', '700');
    label('TACTICS ' + (FC.tacticsName ? FC.tacticsName(state, 0) : 'BALANCED') + '  •  PRESS T TO CHANGE',
      cfg.W - 18, 673, 12, 'rgba(220,242,246,0.74)', 'right', '700');
    if (FC.windReadout) {
      label(FC.windReadout(state), cfg.W - 18, 649, 12, 'rgba(220,242,246,0.74)', 'right', '700');
    }

    var active = FC.playerById(state, state.activeId);
    if (active) {
      label('PLAYER ' + active.number, 18, 673, 11, '#9fd7d5', 'left', '700');
      ctx.fillStyle = 'rgba(3,14,20,0.75)';
      round(92, 667, 120, 11, 5); ctx.fill();
      ctx.fillStyle = active.stamina > 0.35 ? '#6ff0cb' : '#ffbe5c';
      round(92, 667, 120 * active.stamina, 11, 5); ctx.fill();
    }
    ctx.restore();
  }

  function centerPanel(text, sub, accent) {
    ctx.fillStyle = 'rgba(3,14,22,0.60)';
    round(360, 258, 560, 190, 22); ctx.fill();
    ctx.strokeStyle = accent || '#ffffff';
    ctx.lineWidth = 3; ctx.stroke();
    label(text, f.cx, 320, 62, '#ffffff', 'center', '900');
    if (sub) label(sub, f.cx, 380, 20, '#d8f6f5', 'center', '700');
  }

  function drawOverlays(state) {
    if (state.phase === 'kickoff') {
      var n = Math.max(1, Math.ceil(state.phaseTimer));
      centerPanel('KICK OFF', cfg.teams[state.kickoffTeam].name + '  •  ' + n, cfg.teams[state.kickoffTeam].primary);
    } else if (state.phase === 'goal') {
      var scoring = state.score[0] > state.score[1] ? 0 : 1;
      // Use the last kickoff's opponent only as a fallback; the banner is driven by the latest score change.
      var team = state.goalTeam !== undefined ? state.goalTeam : scoring;
      centerPanel('GOAL!', cfg.teams[team].name + ' SCORES', cfg.teams[team].primary);
    } else if (state.phase === 'fulltime') {
      ctx.fillStyle = 'rgba(3,12,19,0.62)';
      ctx.fillRect(0, 0, cfg.W, cfg.H);
      var w = state.winner;
      var title = w === -1 ? 'DRAW' : cfg.teams[w].name + ' WIN';
      centerPanel('FULL TIME', title + '   ' + state.score[0] + ' — ' + state.score[1], w === -1 ? '#ffffff' : cfg.teams[w].primary);
      label('PRESS R OR ENTER FOR A NEW MATCH', f.cx, 480, 17, '#d9f6f6', 'center', '700');
      var moments = FC.highlightLines ? FC.highlightLines(state) : [];
      if (moments.length > 0) {
        label('KEY MOMENTS', f.cx, 512, 13, '#9fd7d5', 'center', '700');
        for (var mi = 0; mi < moments.length; mi++) {
          label(moments[mi], f.cx, 534 + mi * 20, 14, '#e6f7f5', 'center', '600');
        }
      }
    } else if (state.paused) {
      centerPanel('PAUSED', 'PRESS P OR ENTER TO RESUME', '#ffffff');
    }
    if (state.help) {
      ctx.fillStyle = 'rgba(3,14,22,0.90)';
      round(250, 190, 780, 340, 20); ctx.fill();
      ctx.strokeStyle = '#7ce9d8'; ctx.lineWidth = 2; ctx.stroke();
      label('HOW TO PLAY', f.cx, 232, 30, '#ffffff', 'center', '900');
      var lines = [
        'MOVE ............ WASD or arrow keys',
        'SPRINT .......... hold Shift (uses stamina)',
        'PASS ............ Space — give-and-go with a team-mate',
        'SHOOT ........... J — aim away from the keeper, ball rises',
        'PRESS / TACKLE .. K — win the ball back with well-timed pressure',
        'SWITCH .......... Q or E — choose the nearest outfield player',
        'PAUSE / HELP .... P / H     RESTART .... R     TACTICS .... T'
      ];
      for (var i = 0; i < lines.length; i++) label(lines[i], 300, 285 + i * 30, 16, '#d7f4f2', 'left', '700');
      label('Press H to close', f.cx, 500, 14, '#8fcac8', 'center', '700');
    }
  }

  return {
    draw: function (state) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cfg.W, cfg.H);
      var sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      var sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      ctx.save();
      ctx.translate(sx, sy);
      drawStands(state);
      drawPitch(state);
      drawGoal(0);
      drawGoal(1);
      drawPlayers(state);
      drawBall(state);
      drawParticles(state);
      drawHUD(state);
      drawOverlays(state);
      ctx.restore();
      if (state.flash > 0) {
        ctx.fillStyle = 'rgba(255,255,255,' + (state.flash * 0.28) + ')';
        ctx.fillRect(0, 0, cfg.W, cfg.H);
      }
    }
  };
};
