/* Baby Monitor - procedural tutorial music (Web Audio, no files).
 * A 3/4 music-box lullaby in F major, 92 bpm, 12-bar loop (8-bar theme + 4-bar variation).
 * API: window.TutorialMusic = { start(), stop(), toggle(), isOn(), ding() }
 */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;
  var BPM = 92, E = 60 / BPM / 2;           // one eighth note, seconds
  var BAR = 6, LEVEL = 0.25;                // 6 eighths per 3/4 bar; master gain
  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  // Melody: [midi or 0 = rest, length in eighths]; each bar sums to 6.
  var MEL = [
    [72,2],[69,1],[72,1],[77,2],  [76,2],[74,1],[72,1],[69,2],
    [70,2],[74,1],[70,1],[67,2],  [69,4],[72,2],
    [72,2],[69,1],[72,1],[77,2],  [79,2],[77,1],[76,1],[74,2],
    [72,2],[69,1],[70,1],[67,2],  [65,6],
    [81,2],[79,1],[77,1],[72,2],  [74,2],[77,1],[74,1],[72,2],   // variation
    [70,1],[72,1],[74,1],[76,1],[79,2],  [77,4],[0,2]
  ];
  // Chords per bar: bass note + three arpeggio tones.
  var F = [41, 57, 60, 65], C = [48, 55, 60, 64], Gm = [43, 55, 58, 62],
      C7 = [48, 55, 58, 64], Bb = [46, 58, 62, 65];
  var CHORDS = [F, C, Gm, F, F, C, C7, F, F, Bb, C7, F];
  var LOOP = CHORDS.length * BAR;           // 72 eighths, ~23.5 s

  var MELMAP = {};                          // eighth index -> [midi, len]
  (function () { var s = 0; MEL.forEach(function (n) { if (n[0]) MELMAP[s] = n; s += n[1]; }); })();

  // ---- instruments ----------------------------------------------------
  function tone(ctx, out, freq, t, gain, decay, type) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + decay + 0.05);
  }
  // Music box / celesta: fundamental + bright, quickly-fading partials.
  function bell(ctx, out, midi, t, v) {
    var f = mtof(midi);
    tone(ctx, out, f, t, v, 1.6);
    tone(ctx, out, f * 2, t, v * 0.28, 0.6);
    tone(ctx, out, f * 3.01, t, v * 0.1, 0.3);
    tone(ctx, out, f * 5.4, t, v * 0.035, 0.12); // tiny metallic tine
  }
  // Soft marimba-like bass.
  function bass(ctx, out, midi, t, v) {
    var f = mtof(midi);
    tone(ctx, out, f, t, v, 0.9);
    tone(ctx, out, f * 4, t, v * 0.12, 0.08);
  }
  // Warm pad: two detuned triangles through a lowpass, slow swell.
  function pad(ctx, out, notes, t, dur, v) {
    var lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.3);
    lp.connect(g); g.connect(out);
    notes.forEach(function (m, i) {
      var o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.value = mtof(m); o.detune.value = i % 2 ? 6 : -6;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.4);
    });
  }

  // Everything that sounds at eighth-note `step` (0..LOOP-1), at time t.
  function playStep(ctx, bus, step, t) {
    var bar = Math.floor(step / BAR), pos = step % BAR, ch = CHORDS[bar];
    var m = MELMAP[step];
    if (m) bell(ctx, bus, m[0], t, 0.22);
    if (pos === 0) {
      bass(ctx, bus, ch[0], t, 0.3);
      pad(ctx, bus, [ch[1], ch[2], ch[3]], t, BAR * E, 0.018);
    }
    if (pos >= 2) bell(ctx, bus, ch[[1, 2, 3, 2][pos - 2]], t, 0.07); // waltz arpeggio
    if (step === 0 || step === 8 * BAR) bell(ctx, bus, 89, t + 0.02, 0.05); // sparkle F6
    if (pos === 4 && (bar === 7 || bar === 11)) {                          // little glissando
      [84, 88, 91, 96].forEach(function (n, i) { bell(ctx, bus, n, t + i * 0.07, 0.035); });
    }
  }

  // Signal chain: bus -> (dry + reverb) -> master gain -> compressor -> out.
  function buildGraph(ctx) {
    var bus = ctx.createGain(), master = ctx.createGain(), comp = ctx.createDynamicsCompressor();
    var rev = ctx.createConvolver(), wet = ctx.createGain();
    var len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = ir.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    rev.buffer = ir; wet.gain.value = 0.22;
    comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
    master.gain.value = 0;
    bus.connect(master); bus.connect(rev); rev.connect(wet); wet.connect(master);
    master.connect(comp); comp.connect(ctx.destination);
    return { bus: bus, master: master };
  }

  // ---- live engine ----------------------------------------------------
  var ctx = null, g = null, wanted = false, playing = false, timer = 0, step = 0, nextT = 0;
  var EVENTS = ['pointerdown', 'keydown', 'touchend'];

  function tick() {
    if (!ctx) return;
    while (nextT < ctx.currentTime + 0.2) {
      playStep(ctx, g.bus, step % LOOP, nextT);
      step++; nextT += E;
    }
  }
  function begin() {
    if (playing || !wanted || !ctx || ctx.state !== 'running') return;
    playing = true; step = 0; nextT = ctx.currentTime + 0.08;
    var p = g.master.gain; p.cancelScheduledValues(ctx.currentTime);
    p.setValueAtTime(0.0001, ctx.currentTime);
    p.linearRampToValueAtTime(LEVEL, ctx.currentTime + 1.5);
    tick(); timer = setInterval(tick, 25);
  }
  function onGesture() {
    disarm();
    if (!wanted || !ctx) return;
    try { ctx.resume().then(begin, function () {}); } catch (e) {}
  }
  function arm() { EVENTS.forEach(function (e) { document.addEventListener(e, onGesture, true); }); }
  function disarm() { EVENTS.forEach(function (e) { document.removeEventListener(e, onGesture, true); }); }

  function start() {
    if (wanted) return;
    wanted = true;
    try {
      if (!AC) return;
      ctx = new AC(); g = buildGraph(ctx);
    } catch (e) { ctx = null; return; }
    if (ctx.state === 'running') return begin();
    arm();                                    // autoplay blocked: wait for first gesture
    try { ctx.resume().then(function () { disarm(); begin(); }, function () {}); } catch (e) {}
  }
  function stop(fade) {
    fade = fade == null ? 0.8 : fade;
    wanted = false; playing = false; disarm(); clearInterval(timer);
    if (!ctx) return;
    var c = ctx, m = g.master; ctx = null; g = null;
    var close = function () { try { c.close().catch(function () {}); } catch (e) {} };
    if (c.state !== 'running') return close();
    try {
      m.gain.cancelScheduledValues(c.currentTime);
      m.gain.setValueAtTime(m.gain.value, c.currentTime);
      m.gain.linearRampToValueAtTime(0, c.currentTime + fade);
    } catch (e) {}
    setTimeout(close, fade * 1000 + 150);
  }
  function ding() {
    if (!wanted || !playing || !ctx || ctx.state !== 'running') return;
    var t = ctx.currentTime + 0.01;
    bell(ctx, g.bus, 84, t, 0.09);            // C6
    bell(ctx, g.bus, 89, t + 0.09, 0.09);     // F6
  }

  document.addEventListener('visibilitychange', function () {
    if (!ctx || !playing) return;
    try { document.hidden ? ctx.suspend() : ctx.resume(); } catch (e) {}
  });

  window.TutorialMusic = {
    start: start,
    stop: function () { stop(0.8); },
    toggle: function () { wanted ? stop(0.25) : start(); return wanted; },
    isOn: function () { return wanted; },
    ding: ding
  };
  // Test hook: render `seconds` of the loop offline (returns Promise<AudioBuffer>).
  Object.defineProperty(window.TutorialMusic, '_render', { value: function (seconds) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var oc = new OAC(2, Math.ceil(44100 * seconds), 44100), gr = buildGraph(oc);
    gr.master.gain.value = LEVEL;
    for (var s = 0, t = 0.05; t < seconds; s++, t += E) playStep(oc, gr.bus, s % LOOP, t);
    return oc.startRendering();
  } });
})();
