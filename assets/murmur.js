/* Flock sound: a soft starling murmuration made with Web Audio (no sound files).
   Off by default. The header button turns it on (browsers only allow audio after a click).
   Scrolling and the particle flights raise a low whoosh; hovering the particles adds wing flutter. */
(function () {
  var btn = document.querySelector('.snd-btn');
  if (!btn || !(window.AudioContext || window.webkitAudioContext)) { if (btn) btn.hidden = true; return; }
  var KEY = 'flockSound', ac = null, master, whoosh, whooshF, flut, flutF, chat, beats = [], on = false;
  var lastY = window.scrollY, speed = 0, raf = 0, lastT = 0, mv = 0, mSpeed = 0, mx = 0, my = 0;
  window.addEventListener('mousemove', function (e) { mv += Math.hypot(e.clientX - mx, e.clientY - my); mx = e.clientX; my = e.clientY; }, { passive: true });

  function noiseBuffer(ctx) {
    // pink-ish noise, 4 s, looped
    var len = ctx.sampleRate * 4, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048;
      d[i] = (b0 + b1 + b2 + w * 0.02) * 0.9;
    }
    return b;
  }
  function src(ctx, buf) { var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 3); return s; }

  function build() {
    var C = window.AudioContext || window.webkitAudioContext;
    ac = new C();
    var buf = noiseBuffer(ac);
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    // whoosh: low band of wind, swells with scroll speed and flights
    whooshF = ac.createBiquadFilter(); whooshF.type = 'bandpass'; whooshF.frequency.value = 500; whooshF.Q.value = 0.7;
    whoosh = ac.createGain(); whoosh.gain.value = 0;
    src(ac, buf).connect(whooshF); whooshF.connect(whoosh); whoosh.connect(master);
    // flutter: many small wings = high band noise, chopped by a few fast, uneven beats
    flutF = ac.createBiquadFilter(); flutF.type = 'bandpass'; flutF.frequency.value = 1600; flutF.Q.value = 0.5;
    flut = ac.createGain(); flut.gain.value = 0; flutF.connect(flut); flut.connect(master);
    // a flock = thousands of wings: 8 noise voices, each chopped by a beat that drifts, spread left to right
    beats = [];
    for (var i = 0; i < 8; i++) {
      var g = ac.createGain(); g.gain.value = 0.2;
      var lfo = ac.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 9 + i * 3.7;
      var depth = ac.createGain(); depth.gain.value = 0.2; lfo.connect(depth); depth.connect(g.gain); lfo.start();
      beats.push(lfo);
      var s0 = src(ac, buf); s0.playbackRate.value = 0.8 + i * 0.06; s0.connect(g);
      if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = -0.7 + i * 0.2; g.connect(p); p.connect(flutF); } else g.connect(flutF);
    }
    // slow swell, like the flock turning
    var swell = ac.createGain(); swell.gain.value = 0.75; master.disconnect(); master.connect(swell); swell.connect(ac.destination);
    var sw = ac.createOscillator(); sw.frequency.value = 0.35; var swd = ac.createGain(); swd.gain.value = 0.25;
    sw.connect(swd); swd.connect(swell.gain); sw.start();
    chat = ac.createGain(); chat.gain.value = 0.05; chat.connect(master);
  }

  // a soft starling chirp: a short whistle that slides up or down
  function chirp(level) {
    var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = 2800 + Math.random() * 2600, d = 0.04 + Math.random() * 0.07;
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (Math.random() < 0.5 ? 0.7 : 1.35), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.6 - 0.8; g.connect(p); p.connect(chat); } else g.connect(chat);
    o.connect(g); o.start(t); o.stop(t + d + 0.02);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    var dt = Math.min(0.1, (now - (lastT || now)) / 1000) || 0.016; lastT = now;
    var y = window.scrollY, v = Math.abs(y - lastY) / dt; lastY = y;
    speed += (Math.min(v, 3000) - speed) * Math.min(1, dt * 6);
    var fl = window.__flock || {}, t = ac.currentTime;
    var sw = Math.min(1, speed / 1800) * 0.55 + (fl.flying ? 0.25 : 0);
    // flutter only while the pointer moves through the particles
    mSpeed += (Math.min(mv / dt, 2500) - mSpeed) * Math.min(1, dt * 8); mv = 0;
    var hov = (fl.hover || 0) > 40 ? Math.min(1, mSpeed / 1200) : 0;
    whoosh.gain.setTargetAtTime(sw * 0.55, t, 0.12);
    whooshF.frequency.setTargetAtTime(380 + sw * 700, t, 0.2);
    flut.gain.setTargetAtTime(hov * 0.32 + sw * 0.12, t, hov > 0 ? 0.05 : 0.25);
    // wings beat faster when the flock is busy; chatter comes and goes with it
    var busy = Math.max(sw, hov);
    for (var i = 0; i < beats.length; i++) beats[i].frequency.setTargetAtTime((9 + i * 3.7) * (1 + busy * 0.6) + Math.sin(now / 900 + i) * 1.5, t, 0.3);
    if (Math.random() < busy * 0.35) chirp(0.2 + Math.random() * 0.4);
  }

  function set(v) {
    on = v; btn.setAttribute('aria-pressed', v ? 'true' : 'false');
    btn.setAttribute('aria-label', v ? 'Turn flock sound off' : 'Turn flock sound on');
    btn.title = v ? 'Sound on' : 'Sound off';
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {}
    if (v) {
      if (!ac) build();
      ac.resume(); master.gain.setTargetAtTime(0.6, ac.currentTime, 0.3);
      if (!raf) { lastT = 0; lastY = window.scrollY; raf = requestAnimationFrame(tick); }
    } else if (ac) {
      master.gain.setTargetAtTime(0, ac.currentTime, 0.15);
      cancelAnimationFrame(raf); raf = 0;
      setTimeout(function () { if (!on) ac.suspend(); }, 600);
    }
  }
  btn.addEventListener('click', function () { set(!on); });
  document.addEventListener('visibilitychange', function () { if (ac && on) { document.hidden ? ac.suspend() : ac.resume(); } });
  set(false);
})();
