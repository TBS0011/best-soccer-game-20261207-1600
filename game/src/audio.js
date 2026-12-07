// Every sound is synthesised in the browser with Web Audio. No audio files,
// no network, nothing to download: oscillators for whistles and kicks, filtered
// noise for the crowd and for tackles.
var FC = window.FC || (window.FC = {});

FC.createAudio = function () {
  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var muted = false;

  function engine() {
    if (muted) return null;
    if (!ctx) {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) { muted = true; return null; }
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      var len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // A tone that slides from one pitch to another and fades out.
  function blip(from, to, secs, shape, vol) {
    var c = engine();
    if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = shape || 'sine';
    o.frequency.setValueAtTime(from, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, to), c.currentTime + secs);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + secs);
    o.connect(g);
    g.connect(master);
    o.start();
    o.stop(c.currentTime + secs + 0.02);
  }

  // A burst of filtered noise (crowd, boot, tackle).
  function burst(secs, vol, freq) {
    var c = engine();
    if (!c || !noiseBuf) return;
    var src = c.createBufferSource();
    var flt = c.createBiquadFilter();
    var g = c.createGain();
    src.buffer = noiseBuf;
    flt.type = 'bandpass';
    flt.frequency.value = freq || 900;
    flt.Q.value = 0.7;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + secs);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start();
    src.stop(c.currentTime + secs);
  }

  return {
    unlock: function () { engine(); },
    kick: function (power) {
      var p = Math.max(0.4, Math.min(1.4, power || 1));
      blip(220 * p, 72, 0.13, 'triangle', 0.20);
      burst(0.055, 0.06, 1600);
    },
    pass: function () { blip(330, 150, 0.09, 'sine', 0.10); },
    tackle: function () { burst(0.12, 0.11, 520); blip(120, 70, 0.1, 'square', 0.05); },
    whistle: function () {
      blip(1850, 2050, 0.42, 'sine', 0.13);
      blip(2480, 2320, 0.38, 'sine', 0.07);
    },
    goal: function () {
      blip(520, 880, 0.28, 'triangle', 0.14);
      setTimeout(function () { blip(660, 1100, 0.35, 'triangle', 0.12); }, 110);
      burst(1.05, 0.17, 700);
    },
    crowd: function (level) { burst(0.35, 0.025 + 0.055 * (level || 0), 620); },
    // A short rising swell for a shot: the crowd holds its breath.
    swell: function () { burst(0.5, 0.09, 480); }
  };
};
