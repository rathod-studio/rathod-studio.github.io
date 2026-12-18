/* Flock sound: a calm, original soundscape made with Web Audio (no sound files).
   A soft pad drifts through four chords in B major; scrolling swells it and lets the
   flock's wings rush past; moving the pointer through the particles plays gentle chimes.
   Off by default: the header button turns it on (browsers only allow audio after a click). */
(function () {
  var btn = document.querySelector('.snd-btn');
  if (!btn || !(window.AudioContext || window.webkitAudioContext)) { if (btn) btn.hidden = true; return; }
  var ac = null, master, padBus, padF, padVoices = [], wind, windF, verb, on = false;
  var raf = 0, lastT = 0, lastY = window.scrollY, speed = 0, act = 0;
  var mv = 0, mSpeed = 0, mx = 0, my = 0, nextChime = 0, chord = 0, nextChord = 0;
  // B major: B, F#, G#m, E (I, V, vi, IV), as frequencies
  var CHORDS = [[123.47, 185.0, 246.94, 311.13], [92.5, 138.59, 185.0, 233.08], [103.83, 155.56, 207.65, 246.94], [82.41, 123.47, 164.81, 207.65]];
  var PENTA = [493.88, 554.37, 622.25, 739.99, 830.61, 987.77, 1108.73, 1244.51]; // B major pentatonic, high
  window.addEventListener('mousemove', function (e) { mv += Math.hypot(e.clientX - mx, e.clientY - my); mx = e.clientX; my = e.clientY; }, { passive: true });

  function noise(len) {
    var b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0), l = 0;
    for (var i = 0; i < d.length; i++) { l = 0.97 * l + (Math.random() * 2 - 1) * 0.12; d[i] = l; }
    return b;
  }
  function reverb(sec) {
    var len = ac.sampleRate * sec, b = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    var v = ac.createConvolver(); v.buffer = b; return v;
  }

  function build() {
    var C = window.AudioContext || window.webkitAudioContext;
    ac = new C();
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    verb = reverb(3.5); var wet = ac.createGain(); wet.gain.value = 0.55; verb.connect(wet); wet.connect(master);
    // pad: 4 notes, each two soft detuned oscillators, through a lowpass that opens as you scroll
    padF = ac.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 500; padF.Q.value = 0.4;
    padBus = ac.createGain(); padBus.gain.value = 0;
    padF.connect(padBus); padBus.connect(master); padBus.connect(verb);
    for (var i = 0; i < 4; i++) {
      var g = ac.createGain(); g.gain.value = 0.06; g.connect(padF);
      var a = ac.createOscillator(), b = ac.createOscillator();
      a.type = 'triangle'; b.type = 'sawtooth'; a.detune.value = -6; b.detune.value = 7;
      var bg = ac.createGain(); bg.gain.value = 0.25; b.connect(bg); bg.connect(g); a.connect(g);
      a.frequency.value = b.frequency.value = CHORDS[0][i]; a.start(); b.start();
      padVoices.push([a, b]);
    }
    // wings: a soft rush of filtered noise, only while the flock moves
    var n = ac.createBufferSource(); n.buffer = noise(4); n.loop = true; n.start();
    windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 900; windF.Q.value = 0.6;
    wind = ac.createGain(); wind.gain.value = 0;
    n.connect(windF); windF.connect(wind); wind.connect(master); wind.connect(verb);
  }

  function setChord(k, t) {
    for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) padVoices[i][j].frequency.setTargetAtTime(CHORDS[k][i], t, 0.8);
  }
  function chime(level) {
    var t = ac.currentTime, f = PENTA[Math.min(PENTA.length - 1, Math.max(0, Math.floor((1 - my / window.innerHeight) * PENTA.length)))];
    if (Math.random() < 0.4) f = PENTA[(Math.random() * PENTA.length) | 0];
    [1, 2.01].forEach(function (h, i) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f * h;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * (i ? 0.25 : 1), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i ? 0.8 : 2.2));
      o.connect(g); g.connect(master); g.connect(verb); o.start(t); o.stop(t + 2.3);
    });
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    var dt = Math.min(0.1, (now - (lastT || now)) / 1000) || 0.016; lastT = now;
    var y = window.scrollY, v = Math.abs(y - lastY) / dt; lastY = y;
    speed += (Math.min(v, 3000) - speed) * Math.min(1, dt * 5);
    mSpeed += (Math.min(mv / dt, 2500) - mSpeed) * Math.min(1, dt * 8); mv = 0;
    var fl = window.__flock || {}, t = ac.currentTime;
    var scrollAct = Math.min(1, speed / 1500), hov = (fl.hover || 0) > 40 ? Math.min(1, mSpeed / 1000) : 0;
    // activity rises fast and settles slowly, so the music breathes out after you stop
    var target = Math.max(scrollAct, fl.flying ? 0.6 : 0, hov * 0.7);
    act += (target - act) * Math.min(1, dt * (target > act ? 3 : 0.5));
    padBus.gain.setTargetAtTime(0.12 + act * 0.88, t, 0.3);
    padF.frequency.setTargetAtTime(450 + act * 1500, t, 0.4);
    wind.gain.setTargetAtTime(Math.max(scrollAct, fl.flying ? 0.5 : 0) * 0.35, t, 0.2);
    windF.frequency.setTargetAtTime(600 + scrollAct * 900, t, 0.3);
    if (now > nextChord) { chord = (chord + 1) % 4; setChord(chord, t); nextChord = now + 6000; }
    if (hov > 0.05 && now > nextChime) { chime(0.05 + hov * 0.09); nextChime = now + 260 - hov * 140; }
  }

  function set(v) {
    on = v; btn.setAttribute('aria-pressed', v ? 'true' : 'false');
    btn.setAttribute('aria-label', v ? 'Turn flock sound off' : 'Turn flock sound on');
    btn.title = v ? 'Sound on' : 'Sound off';
    if (v) {
      if (!ac) build();
      ac.resume(); master.gain.setTargetAtTime(0.7, ac.currentTime, 0.6);
      if (!raf) { lastT = 0; lastY = window.scrollY; nextChord = performance.now() + 6000; raf = requestAnimationFrame(tick); }
    } else if (ac) {
      master.gain.setTargetAtTime(0, ac.currentTime, 0.2);
      cancelAnimationFrame(raf); raf = 0;
      setTimeout(function () { if (!on) ac.suspend(); }, 800);
    }
  }
  btn.addEventListener('click', function () { set(!on); });
  document.addEventListener('visibilitychange', function () { if (ac && on) { document.hidden ? ac.suspend() : ac.resume(); } });
  set(false);
})();
