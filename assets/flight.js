/* One continuous particle system (desktop only).
   Home: the particles are the portrait. Scroll to Latest work: they take off as a murmuring
   flock and land as the "Latest work." title. Then the same particles become "About me.",
   and finally "Contact me." plus the Contact portrait. Scroll back up and they fly back.
   The mouse scatters them wherever they are ("wave at me"). */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FOLDS = ['top', 'work', 'about', 'contact'], MAXP = 200000, STEP = 0.79;
  var img, buf, BW, BH, folds, cv, ctx, dpr, VW, VH, n = 0, S = [], px, py, vx, vy, lag, ph, fox, foy;
  var q = 0, last = 0, t0 = 0, mouse = { x: -1e4, y: -1e4 }, hide;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function ramp(x, zero, one) { return clamp((x - zero) / (one - zero)); }
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  function rel(el, fold) { var a = el.getBoundingClientRect(), b = fold.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }

  function portrait(img, fold, fade) {
    var r = rel(img, fold), W = Math.round(r.w), H = Math.round(r.h), c = document.createElement('canvas'); c.width = W; c.height = H;
    var x2 = c.getContext('2d'); x2.drawImage(img, 0, 0, W, H);
    var d = x2.getImageData(0, 0, W, H).data, pts = [];
    for (var y = 0; y < H; y += STEP) for (var x = 0; x < W; x += STEP) {
      var i = ((y | 0) * W + (x | 0)) * 4, a = d[i + 3] / 255; if (a < 0.25) continue;
      var lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; if (lum > 0.82) continue;
      var f = fade(x / W, y / H) * a * (1 - lum * 0.6); if (f < 0.06) continue;
      var s = Math.round(20 + lum * 90);
      pts.push({ x: r.x + x + Math.random() * 0.6, y: r.y + y + Math.random() * 0.6, a: Math.min(1, f * 1.4), c: [s, s, s] });
    }
    return pts;
  }
  function words(title, fold) {
    var r = title.getBoundingClientRect(), W = Math.ceil(r.width), H = Math.ceil(r.height), o = rel(title, fold);
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x2 = c.getContext('2d'), cols = [];
    title.querySelectorAll('span').forEach(function (sp, k) {
      var cs = getComputedStyle(sp), m = /rgba?\([^)]*\)|#[0-9a-f]{3,6}/i.exec(cs.backgroundImage || ''); cols.push(m ? m[0] : '#3A3A3C');
      x2.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      if ('letterSpacing' in x2) x2.letterSpacing = cs.letterSpacing;
      x2.fillStyle = 'rgb(' + (k * 40 + 1) + ',0,0)';
      var range = document.createRange(); range.selectNodeContents(sp);
      var rr = range.getBoundingClientRect(), mt = x2.measureText(sp.textContent);
      var asc = mt.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.9, desc = mt.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.25;
      x2.fillText(sp.textContent, rr.left - r.left, rr.top - r.top + (rr.height - asc - desc) / 2 + asc);
    });
    var d = x2.getImageData(0, 0, W, H).data, pts = [];
    for (var y = 0; y < H; y += STEP) for (var x = 0; x < W; x += STEP) {
      var i = ((y | 0) * W + (x | 0)) * 4; if (d[i + 3] < 128) continue;
      pts.push({ x: o.x + x + 0.5, y: o.y + y + 0.5, a: 0.95, c: hex(cols[Math.round((d[i] - 1) / 40)] || cols[0]) });
    }
    return pts;
  }
  function hex(c) {
    var m = /(\d+)\D+(\d+)\D+(\d+)/.exec(c); if (m) return [+m[1], +m[2], +m[3]];
    c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&');
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  }
  function shuffle(a) { for (var k = a.length - 1; k > 0; k--) { var j = Math.random() * (k + 1) | 0, t = a[k]; a[k] = a[j]; a[j] = t; } return a; }

  function setup() {
    var heroImg = document.querySelector('img[src$="hero-portrait.png"]'), conImg = document.querySelector('img[src$="contact-portrait.png"]');
    var shapes = [
      portrait(heroImg, folds[0], function (u, v) { return ramp(v, 0.94, 0.62) * ramp(u, 0.08, 0.42); }),
      words(document.getElementById('work-title'), folds[1]),
      words(document.getElementById('about-title'), folds[2]),
      words(document.getElementById('contact-title'), folds[3]).concat(portrait(conImg, folds[3], function (u, v) { return ramp(v, 0.96, 0.62); }))
    ];
    n = 0; shapes.forEach(function (s) { n = Math.max(n, s.length); }); n = Math.min(n, MAXP);
    S = shapes.map(function (pts) {
      pts = shuffle(pts.slice()).slice(0, n);
      var st = { x: new Float32Array(n), y: new Float32Array(n), a: new Float32Array(n), c: new Uint32Array(n), cx: 0, cy: 0 };
      for (var k = 0; k < n; k++) {
        var p = pts[k % pts.length], dup = k >= pts.length;
        st.x[k] = p.x + (dup ? Math.random() * 2 - 1 : 0); st.y[k] = p.y + (dup ? Math.random() * 2 - 1 : 0);
        st.a[k] = dup ? 0 : p.a; st.c[k] = p.c[0] | (p.c[1] << 8) | (p.c[2] << 16); st.cx += p.x; st.cy += p.y;
      }
      st.cx /= n; st.cy /= n; return st;
    });
    if (!px || px.length !== n) {
      px = new Float32Array(n); py = new Float32Array(n); vx = new Float32Array(n); vy = new Float32Array(n);
      lag = new Float32Array(n); ph = new Float32Array(n); fox = new Float32Array(n); foy = new Float32Array(n);
      var f0 = folds[0].getBoundingClientRect();
      for (var k = 0; k < n; k++) {
        lag[k] = 0.25 * Math.random() + 0.08 * Math.random(); ph[k] = Math.random() * 6.283; fox[k] = gauss() * 150; foy[k] = gauss() * 70;
        var ang = Math.random() * 6.283, rad = reduce ? 0 : (0.5 + Math.random()) * 700;
        px[k] = f0.left + window.scrollX + S[0].x[k] + Math.cos(ang) * rad; py[k] = f0.top + window.scrollY + S[0].y[k] + Math.sin(ang) * rad;
      }
    }
    hide.textContent = 'img[src$="hero-portrait.png"],img[src$="contact-portrait.png"],#work-title>span,#about-title>span,#contact-title>span{opacity:0!important}';
    return true;
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); VW = window.innerWidth; VH = window.innerHeight;
    cv.width = VW * dpr; cv.height = VH * dpr; cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    img = ctx.createImageData(cv.width, cv.height); buf = new Uint32Array(img.data.buffer); BW = cv.width; BH = cv.height;
  }
  function goalStage(sy) { // the fold that fills most of the screen
    var g = 0; for (var i = 1; i < folds.length; i++) if (sy > folds[i].offsetTop - VH * 0.6) g = i; return g;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!n) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    var sx = window.scrollX, sy = window.scrollY, goal = goalStage(sy);
    q = reduce ? goal : q + Math.sign(goal - q) * Math.min(Math.abs(goal - q), dt / 3.6);
    var from = Math.min(Math.floor(q), 2), lq = q - from, to = from + 1, A = S[from], B = S[to];
    var fa = folds[from].getBoundingClientRect(), fb = folds[to].getBoundingClientRect();
    var Ax0 = fa.left + sx, Ay0 = fa.top + sy, Bx0 = fb.left + sx, By0 = fb.top + sy;
    var t = now / 1000, intro = ease((now - t0) / 1400);
    // flock path: leave shape A, loop across the destination screen, land on shape B
    var Ax = Ax0 + A.cx, Ay = Ay0 + A.cy, Bx = Bx0 + B.cx, By = By0 + B.cy;
    var C1x = sx + VW * 0.82, C1y = By0 + VH * 0.3, C2x = sx + VW * 0.42, C2y = By0 + VH * 0.8;
    var rot = 0.9 * Math.sin(t * 0.9) + t * 0.6, cr = Math.cos(rot), sr = Math.sin(rot);
    var stx = 1 + 0.55 * Math.sin(t * 1.7), sty = 0.6 + 0.35 * Math.cos(t * 1.3);
    var flying = lq > 0.001 && lq < 0.999, pull = flying ? 0.075 : 0.012 + 0.05 * intro;
    var mx = mouse.x, my = mouse.y, R = 90, R2 = R * R;
    buf.fill(0); var sz = 1;
    for (var k = 0; k < n; k++) {
      var qq = clamp((lq - lag[k]) / (1 - 0.33)), gx, gy, w = Math.cos(t * 1.3 + ph[k]) * 0.35, w2 = Math.sin(t * 1.1 + ph[k]) * 0.35;
      var Hx = Ax0 + A.x[k] + w, Hy = Ay0 + A.y[k] + w2, Tx = Bx0 + B.x[k] + w, Ty = By0 + B.y[k] + w2;
      if (qq <= 0) { gx = Hx; gy = Hy; }
      else if (qq >= 1) { gx = Tx; gy = Ty; }
      else {
        var u = ease(qq), iu = 1 - u;
        var cx = iu * iu * iu * Ax + 3 * iu * iu * u * C1x + 3 * iu * u * u * C2x + u * u * u * Bx;
        var cy = iu * iu * iu * Ay + 3 * iu * iu * u * C1y + 3 * iu * u * u * C2y + u * u * u * By;
        var ox = fox[k] * stx, oy = foy[k] * sty + 22 * Math.sin(fox[k] * 0.025 + t * 4 + ph[k] * 0.2);
        var Fx = cx + ox * cr - oy * sr, Fy = cy + ox * sr + oy * cr, leave = ease(qq / 0.3), land = ease((qq - 0.7) / 0.3);
        gx = Hx + (Fx - Hx) * leave; gy = Hy + (Fy - Hy) * leave;
        gx += (Tx - gx) * land; gy += (Ty - gy) * land;
      }
      var dx = px[k] - mx, dy = py[k] - my, d2 = dx * dx + dy * dy;
      if (d2 < R2 && !reduce) { var dd = Math.sqrt(d2) || 1, f = (1 - dd / R) * 2.6; vx[k] += dx / dd * f; vy[k] += dy / dd * f; }
      vx[k] = (vx[k] + (gx - px[k]) * pull) * 0.88; vy[k] = (vy[k] + (gy - py[k]) * pull) * 0.88;
      px[k] += vx[k]; py[k] += vy[k];
      var X = px[k] - sx, Y = py[k] - sy;
      if (X < -4 || Y < -4 || X > VW + 4 || Y > VH + 4) continue;
      var aA = A.a[k], aB = B.a[k], e = ease(qq), alpha = aA + (aB - aA) * e;
      if (flying && qq > 0 && qq < 1) alpha = Math.max(alpha, 0.35 * Math.sin(qq * Math.PI));
      if (alpha < 0.02) continue;
      var col = (qq < 0.5 ? A.c[k] : B.c[k]) | ((alpha * 255) << 24) >>> 0, ix = (X * dpr) | 0, iy = (Y * dpr) | 0;
      if (ix < 0 || iy < 0 || ix >= BW - 1 || iy >= BH - 1) continue;
      var o = iy * BW + ix; buf[o] = col; if (sz === 2) { buf[o + 1] = col; buf[o + BW] = col; buf[o + BW + 1] = col; }
    }
    ctx.putImageData(img, 0, 0);
  }

  function start() {
    if (window.innerWidth < 901) return; // phones and tablets keep the plain images
    folds = FOLDS.map(function (id) { return document.getElementById(id); });
    if (folds.some(function (f) { return !f; })) return;
    cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:2';
    ctx = cv.getContext('2d'); document.body.appendChild(cv);
    hide = document.createElement('style'); document.head.appendChild(hide);
    resize();
    window.addEventListener('mousemove', function (e) { mouse.x = e.pageX; mouse.y = e.pageY; }, { passive: true });
    document.addEventListener('mouseleave', function () { mouse.x = mouse.y = -1e4; });
    var imgs = [].slice.call(document.querySelectorAll('img[src$="portrait.png"]'));
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
      return Promise.all(imgs.map(function (im) { return im.complete && im.naturalWidth ? 0 : new Promise(function (r) { im.addEventListener('load', r, { once: true }); }); }));
    }).then(function () { setup(); q = goalStage(window.scrollY); t0 = performance.now(); requestAnimationFrame(frame); });
    var rt; window.addEventListener('resize', function () { resize(); clearTimeout(rt); rt = setTimeout(setup, 300); });
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
