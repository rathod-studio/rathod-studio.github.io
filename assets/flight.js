/* One continuous particle system (desktop only).
   Home: the particles are the portrait. Scroll to Latest work: they take off as a murmuring
   flock and land as the "Latest work." title. Then the same particles become "About me.",
   and finally "Contact me.". Scroll back up and they fly back.
   The mouse scatters them wherever they are ("wave at me"). */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return; // reduced motion: no particles, the still portrait and titles stay
  var FOLDS = ['top', 'work', 'about', 'contact'], MAXP = 320000, STEP = 0.8;
  var img, buf, BW, BH, folds, cv, ctx, dpr, VW, VH, n = 0, S = [], px, py, vx, vy, lag, ph, fox, foy;
  var prevFrom = -1, prevAy0 = 0, prevBy0 = 0, FL = null, wasFlying = false, prevQ = 0, dir = 1, lastType = -1, hist = [], DELAY = 400, q = 0, last = 0, t0 = 0, mouse = { x: -1e4, y: -1e4 }, hide;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function ramp(x, zero, one) { return clamp((x - zero) / (one - zero)); }
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  function anc(f) { return f.querySelector('.wk-pin') || f; } // a pinned fold: particles follow its pinned frame
  function rel(el, fold) { var a = el.getBoundingClientRect(), b = fold.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }

  function portrait(img, fold, fade) {
    var r = rel(img, fold), W = Math.round(r.w), H = Math.round(r.h), c = document.createElement('canvas'); c.width = W; c.height = H;
    var x2 = c.getContext('2d'); x2.imageSmoothingQuality = 'high'; x2.drawImage(img, 0, 0, W, H);
    var d = x2.getImageData(0, 0, W, H).data, pts = [];
    for (var y = 0; y < H; y += STEP) for (var x = 0; x < W; x += STEP) {
      var i = ((y | 0) * W + (x | 0)) * 4, a = d[i + 3] / 255; if (a < 0.04) continue;
      var f = fade(x / W, y / H) * a; if (f < 0.03) continue;
      if (d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245) continue; // white paper adds nothing on a white page
      pts.push({ x: r.x + x, y: r.y + y, a: f, c: [d[i], d[i + 1], d[i + 2]] });
    }
    return pts;
  }
  function words(title, fold) {
    var r = title.getBoundingClientRect(), W = Math.ceil(r.width), H = Math.ceil(r.height), o = rel(title, fold);
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x2 = c.getContext('2d'), cols = [];
    title.querySelectorAll('span').forEach(function (sp, k) {
      var cs = getComputedStyle(sp), m = /rgba?\([^)]*\)|#[0-9a-f]{3,6}/i.exec(cs.backgroundImage || ''); cols.push(m ? m[0] : (cs.color || '#3A3A3C'));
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
    var heroImg = document.querySelector('img[src$="hero-portrait.png"]');
    var shapes = [
      portrait(heroImg, folds[0], heroImg.closest('.hm-photo') ? function (u, v) { return ramp(u, 0, 0.16) * ramp(u, 1, 0.92) * ramp(v, 0, 0.08) * ramp(v, 0.82, 0.56); } : function (u, v) { return ramp(v, 0.94, 0.62) * ramp(u, 0.24, 0.48); }),
      words(document.getElementById('work-title'), anc(folds[1])),
      words(document.getElementById('about-title'), folds[2]),
      words(document.getElementById('contact-title'), folds[3])
    ];
    n = 0; shapes.forEach(function (s) { n = Math.max(n, s.length); }); n = Math.min(n, MAXP);
    S = shapes.map(function (pts) {
      pts = shuffle(pts.slice()).slice(0, n);
      var st = { x: new Float32Array(n), y: new Float32Array(n), a: new Float32Array(n), c: new Uint32Array(n), cx: 0, cy: 0 };
      for (var k = 0; k < n; k++) {
        var p = pts[k % pts.length], dup = k >= pts.length;
        st.x[k] = p.x; st.y[k] = p.y;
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
  // Murmuration: every flight gets a new flock shape, path and spin, so no two glides look alike.
  function newFlock(d) {
    var type; do { type = Math.floor(Math.random() * 6); } while (type === lastType); lastType = type;
    var r = Math.random() * 6.283;
    for (var k = 0; k < n; k++) {
      var u = Math.random() * 2 - 1, a = Math.random() * 6.283, side = k % 2 ? -1 : 1, x, y;
      if (type === 0) { x = gauss() * 150; y = gauss() * 70; }                                        // cloud
      else if (type === 1) { x = u * 330; y = Math.sin(u * 3.4 + r) * 70 + gauss() * 14; }            // ribbon
      else if (type === 2) { var rr = 115 + gauss() * 20; x = Math.cos(a) * rr * 1.5; y = Math.sin(a) * rr * 0.7; } // ring
      else if (type === 3) { var c = Math.pow(Math.random(), 1.6); x = 170 - c * 420; y = gauss() * (8 + c * 80); } // comet
      else if (type === 4) { x = side * 170 + gauss() * 70; y = side * 35 + gauss() * 45; }            // two flocks
      else { x = u * 290; y = Math.sin(u * 6 + r) * 40 + gauss() * 26; }                               // wave sheet
      fox[k] = x; foy[k] = y;
    }
    FL = { c1x: 0.55 + Math.random() * 0.35, c1y: 0.1 + Math.random() * 0.35, c2x: 0.2 + Math.random() * 0.45, c2y: 0.55 + Math.random() * 0.35,
           spin: (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.6), rot0: Math.random() * 6.283,
           sx: 0.4 + Math.random() * 0.5, sy: 0.25 + Math.random() * 0.4, wave: 12 + Math.random() * 22, dir: d };
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); VW = window.innerWidth; VH = window.innerHeight;
    cv.width = VW * dpr; cv.height = VH * dpr; cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    img = ctx.createImageData(cv.width, cv.height); buf = new Uint32Array(img.data.buffer); BW = cv.width; BH = cv.height;
  }
  function scrollStage(sy) { // scroll position -> 0..3; the shape is fully formed a little before its fold lands
    var T = folds.map(function (f) { return f.getBoundingClientRect().top + sy; }); T[0] = 0;
    // a pinned fold (Latest work stack) holds its shape until its pinned part has scrolled by
    var H = folds.map(function (f) { return anc(f) !== f ? Math.max(0, f.offsetHeight - VH) : 0; });
    for (var i = 0; i < T.length - 1; i++) if (sy < T[i + 1]) return i + clamp((sy - T[i] - H[i]) / ((T[i + 1] - T[i] - H[i]) * 0.72));
    return T.length - 1;
  }
  function goalStage(sy) { // the fold that fills most of the screen
    var g = 0; for (var i = 1; i < folds.length; i++) if (sy > folds[i].offsetTop - VH * 0.6) g = i; return g;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!n) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    var sx = window.scrollX, sy = window.scrollY, goal = goalStage(sy);
    var want = reduce ? goal : scrollStage(sy);
    // the particles react 400 ms after the scroll
    hist.push(now, want); while (hist.length > 4 && hist[2] <= now - DELAY) hist.splice(0, 2);
    if (!reduce && hist[0] <= now - DELAY) want = hist[1]; q += (want - q) * (1 - Math.exp(-dt * 4.5)); if (Math.abs(want - q) < 0.0005) q = want;
    var from = Math.min(Math.floor(q), 2), lq = q - from, to = from + 1, A = S[from], B = S[to];
    var fa = anc(folds[from]).getBoundingClientRect(), fb = anc(folds[to]).getBoundingClientRect();
    var Ax0 = fa.left + sx, Ay0 = fa.top + sy, Bx0 = fb.left + sx, By0 = fb.top + sy;
    // while a fold is pinned its frame moves with the page: carry the settled particles with it
    var dAy = 0, dBy = 0;
    if (from === prevFrom) { dAy = Ay0 - prevAy0; dBy = By0 - prevBy0; }
    prevFrom = from; prevAy0 = Ay0; prevBy0 = By0;
    var t = now / 1000, intro = ease((now - t0) / 1400);
    // flock path: leave shape A, loop across the destination screen, land on shape B
    var Ax = Ax0 + A.cx, Ay = Ay0 + A.cy, Bx = Bx0 + B.cx, By = By0 + B.cy;
    var flying = lq > 0.001 && lq < 0.999;
    // a new flock for every flight, both down and up; turning back mid-flight starts a new one too
    if (Math.abs(q - prevQ) > 0.0002) dir = q > prevQ ? 1 : -1; prevQ = q;
    if (!FL || (flying && (!wasFlying || dir !== FL.dir))) newFlock(dir); wasFlying = flying;
    // the loop happens on the screen you are heading to: the lower fold going down, the upper fold going up
    var Ly = FL.dir > 0 ? By0 : Ay0;
    var C1x = sx + VW * FL.c1x, C1y = Ly + VH * FL.c1y, C2x = sx + VW * FL.c2x, C2y = Ly + VH * FL.c2y;
    var rot = FL.rot0 + 0.7 * Math.sin(t * 0.9) + t * FL.spin, cr = Math.cos(rot), sr = Math.sin(rot);
    var stx = 1 + FL.sx * Math.sin(t * 1.7), sty = 0.75 + FL.sy * Math.cos(t * 1.3);
    // no spring: each particle eases straight onto its spot (exponential, frame-rate independent), so it never overshoots
    var rate = flying ? 8 : t0 && now - t0 < 1400 ? 0.8 + 4.5 * intro : 8;
    var pull = 1 - Math.exp(-dt * rate), fr = dt * 60, keep = Math.exp(-dt * 7);
    var mx = mouse.x, my = mouse.y, R = 90, R2 = R * R;
    buf.fill(0); var sz = Math.max(1, Math.ceil(STEP * dpr));
    for (var k = 0; k < n; k++) {
      var qq = clamp((lq - lag[k]) / (1 - 0.33)), gx, gy, w = 0, w2 = 0;
      var Hx = Ax0 + A.x[k] + w, Hy = Ay0 + A.y[k] + w2, Tx = Bx0 + B.x[k] + w, Ty = By0 + B.y[k] + w2;
      if (qq <= 0) { gx = Hx; gy = Hy; }
      else if (qq >= 1) { gx = Tx; gy = Ty; }
      else {
        var u = ease(qq), iu = 1 - u;
        var cx = iu * iu * iu * Ax + 3 * iu * iu * u * C1x + 3 * iu * u * u * C2x + u * u * u * Bx;
        var cy = iu * iu * iu * Ay + 3 * iu * iu * u * C1y + 3 * iu * u * u * C2y + u * u * u * By;
        var ox = fox[k] * stx, oy = foy[k] * sty + FL.wave * Math.sin(fox[k] * 0.025 + t * 4 + ph[k] * 0.2);
        var Fx = cx + ox * cr - oy * sr, Fy = cy + ox * sr + oy * cr, leave = ease(qq / 0.3), land = ease((qq - 0.7) / 0.3);
        gx = Hx + (Fx - Hx) * leave; gy = Hy + (Fy - Hy) * leave;
        gx += (Tx - gx) * land; gy += (Ty - gy) * land;
      }
      var dx = px[k] - mx, dy = py[k] - my, d2 = dx * dx + dy * dy;
      if (d2 < R2 && !reduce) { var dd = Math.sqrt(d2) || 1, f = (1 - dd / R) * 1.2 * fr; vx[k] += dx / dd * f; vy[k] += dy / dd * f; }
      if (qq <= 0) py[k] += dAy; else if (qq >= 1) py[k] += dBy;
      px[k] += vx[k] * fr; py[k] += vy[k] * fr; vx[k] *= keep; vy[k] *= keep;
      px[k] += (gx - px[k]) * pull; py[k] += (gy - py[k]) * pull;
      var X = px[k] - sx, Y = py[k] - sy;
      if (X < -4 || Y < -4 || X > VW + 4 || Y > VH + 4) continue;
      var aA = A.a[k], aB = B.a[k], e = ease(qq), alpha = aA + (aB - aA) * e;
      if (flying && qq > 0 && qq < 1) alpha = Math.max(alpha, 0.35 * Math.sin(qq * Math.PI));
      if (alpha < 0.02) continue;
      var col = (qq < 0.5 ? A.c[k] : B.c[k]) | ((alpha * 255) << 24) >>> 0, ix = (X * dpr) | 0, iy = (Y * dpr) | 0;
      if (ix < 0 || iy < 0 || ix > BW - sz || iy > BH - sz) continue;
      for (var yy = 0, o = iy * BW + ix; yy < sz; yy++, o += BW) for (var xx = 0; xx < sz; xx++) buf[o + xx] = col;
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
    }).then(function () { setup(); q = scrollStage(window.scrollY); t0 = performance.now(); requestAnimationFrame(frame); });
    var rt; window.addEventListener('resize', function () { resize(); clearTimeout(rt); rt = setTimeout(setup, 300); });
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
