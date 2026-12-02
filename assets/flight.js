/* The Home portrait is made of particles. When you scroll to Latest work they take off,
   fly as a murmuring flock, and land as the "Latest work." title. Scroll back up and they
   fly home again. Mouse near the particles scatters them ("wave at me"). */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var img, title, cv, ctx, dpr, n = 0, VW, VH;
  var px, py, vx, vy, ax, ay, bx, by, al, fs, fox, foy, lag, ph, extra;
  var q = 0, last = 0, t0 = 0, mouse = { x: -1e4, y: -1e4 }, hide;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function ramp(x, zero, one) { return clamp((x - zero) / (one - zero)); }
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }

  function samplePortrait() {
    var r = img.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x2 = c.getContext('2d'); x2.drawImage(img, 0, 0, W, H);
    var d = x2.getImageData(0, 0, W, H).data, pts = [];
    for (var y = 0; y < H; y += 2) for (var x = 0; x < W; x += 2) {
      var i = (y * W + x) * 4, a = d[i + 3] / 255; if (a < 0.25) continue;
      var lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; if (lum > 0.82) continue;
      var f = ramp(y / H, 0.94, 0.62) * ramp(x / W, 0.08, 0.42) * a * (1 - lum * 0.6); if (f < 0.06) continue;
      pts.push({ x: x + Math.random(), y: y + Math.random(), f: f, s: Math.round(20 + lum * 90) });
    }
    return pts;
  }
  function sampleTitle() {
    var r = title.getBoundingClientRect(), W = Math.ceil(r.width), H = Math.ceil(r.height);
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x2 = c.getContext('2d'), spans = title.querySelectorAll('span'), cols = [];
    x2.textBaseline = 'alphabetic';
    spans.forEach(function (sp, k) {
      var cs = getComputedStyle(sp), m = /rgba?\([^)]*\)|#[0-9a-f]{3,6}/i.exec(cs.backgroundImage || ''), col = m ? m[0] : '#3A3A3C';
      cols.push(col);
      x2.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      if ('letterSpacing' in x2) x2.letterSpacing = cs.letterSpacing;
      x2.fillStyle = 'rgb(' + (k * 40 + 1) + ',0,0)';
      var range = document.createRange(); range.selectNodeContents(sp);
      var rr = range.getBoundingClientRect(), mt = x2.measureText(sp.textContent);
      var asc = mt.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.9, desc = mt.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.25;
      x2.fillText(sp.textContent, rr.left - r.left, rr.top - r.top + (rr.height - asc - desc) / 2 + asc);
    });
    var d = x2.getImageData(0, 0, W, H).data, pts = [];
    for (var y = 0; y < H; y += 2) for (var x = 0; x < W; x += 2) {
      var i = (y * W + x) * 4; if (d[i + 3] < 128) continue;
      var k = Math.round((d[i] - 1) / 40); pts.push({ x: x + 0.5, y: y + 0.5, col: cols[k] || cols[0] });
    }
    return pts;
  }
  function hex(c) { // "rgb(a,b,c)" or "#rrggbb" -> [r,g,b]
    var m = /(\d+)\D+(\d+)\D+(\d+)/.exec(c); if (m) return [+m[1], +m[2], +m[3]];
    c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&');
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  }

  function setup() {
    var P = samplePortrait(), T = sampleTitle(); if (!P.length || !T.length) return false;
    n = P.length; var m = T.length;
    px = new Float32Array(n); py = new Float32Array(n); vx = new Float32Array(n); vy = new Float32Array(n);
    ax = new Float32Array(n); ay = new Float32Array(n); bx = new Float32Array(n); by = new Float32Array(n);
    al = new Float32Array(n); fox = new Float32Array(n); foy = new Float32Array(n); lag = new Float32Array(n); ph = new Float32Array(n);
    extra = new Uint8Array(n); fs = [[], []];
    var order = []; for (var k = 0; k < n; k++) order.push(k);
    for (k = n - 1; k > 0; k--) { var j = Math.random() * (k + 1) | 0, tmp = order[k]; order[k] = order[j]; order[j] = tmp; }
    var ri = img.getBoundingClientRect(), H = ri.height;
    for (k = 0; k < n; k++) {
      var p = P[k], t = T[order[k] % m];
      ax[k] = p.x; ay[k] = p.y; bx[k] = t.x; by[k] = t.y; al[k] = p.f;
      extra[k] = order[k] >= m ? 1 : 0;
      fox[k] = gauss() * 150; foy[k] = gauss() * 70; ph[k] = Math.random() * 6.283;
      lag[k] = 0.25 * (p.y / H) + 0.08 * Math.random(); // top of the head leaves first
      var a = p.f.toFixed(2), tc = hex(t.col);
      fs[0][k] = 'rgba(' + p.s + ',' + p.s + ',' + p.s + ',' + a + ')';
      fs[1][k] = 'rgba(' + tc[0] + ',' + tc[1] + ',' + tc[2] + ',' + (extra[k] ? 0 : 0.95) + ')';
      var ang = Math.random() * 6.283, rad = (0.5 + Math.random()) * 700;
      px[k] = ri.left + window.scrollX + p.x + Math.cos(ang) * rad; py[k] = ri.top + window.scrollY + p.y + Math.sin(ang) * rad;
      if (reduce) { px[k] = ri.left + window.scrollX + p.x; py[k] = ri.top + window.scrollY + p.y; }
    }
    hide.textContent = 'img[src$="hero-portrait.png"],#work-title>span{opacity:0!important}';
    return true;
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); VW = window.innerWidth; VH = window.innerHeight;
    cv.width = VW * dpr; cv.height = VH * dpr; cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!n) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    var ri = img.getBoundingClientRect(), rt = title.getBoundingClientRect(), sx = window.scrollX, sy = window.scrollY;
    var A0x = ri.left + sx, A0y = ri.top + sy, B0x = rt.left + sx, B0y = rt.top + sy;
    var fold = document.getElementById('work'), goal = fold && sy > fold.offsetTop * 0.4 ? 1 : 0;
    q = reduce ? goal : q + Math.sign(goal - q) * Math.min(Math.abs(goal - q), dt / 3.2);
    var t = now / 1000, intro = ease((now - t0) / 1400);
    // flock path: from the portrait, down into the Latest work screen, a loop across it, then in to the title
    var Ax = A0x + ri.width * 0.55, Ay = A0y + ri.height * 0.4, Bx = B0x + rt.width * 0.5, By = B0y + rt.height * 0.5;
    var Ft = fold ? fold.offsetTop : Ay + 500, C1x = sx + VW * 0.82, C1y = Ft + VH * 0.3, C2x = sx + VW * 0.42, C2y = Ft + VH * 0.8;
    var rot = 0.9 * Math.sin(t * 0.9) + t * 0.6, cr = Math.cos(rot), sr = Math.sin(rot);
    var stx = 1 + 0.55 * Math.sin(t * 1.7), sty = 0.6 + 0.35 * Math.cos(t * 1.3);
    var mx = mouse.x, my = mouse.y, R = 90, R2 = R * R, pull = q > 0.001 && q < 0.999 ? 0.16 : 0.012 + 0.05 * intro;
    ctx.clearRect(0, 0, VW, VH);
    for (var k = 0; k < n; k++) {
      var qq = clamp((q - lag[k]) / (1 - 0.33)), gx, gy;
      var Hx = A0x + ax[k] + Math.cos(t * 1.3 + ph[k]) * 0.35, Hy = A0y + ay[k] + Math.sin(t * 1.1 + ph[k]) * 0.35;
      var Tx = B0x + bx[k], Ty = B0y + by[k];
      if (qq <= 0) { gx = Hx; gy = Hy; }
      else if (qq >= 1) { gx = Tx; gy = Ty; }
      else {
        var u = ease(qq), iu = 1 - u;
        var cx = iu * iu * iu * Ax + 3 * iu * iu * u * C1x + 3 * iu * u * u * C2x + u * u * u * Bx;
        var cy = iu * iu * iu * Ay + 3 * iu * iu * u * C1y + 3 * iu * u * u * C2y + u * u * u * By;
        var ox = fox[k] * stx, oy = foy[k] * sty + 22 * Math.sin(fox[k] * 0.025 + t * 4 + ph[k] * 0.2);
        var Fx = cx + ox * cr - oy * sr, Fy = cy + ox * sr + oy * cr;
        var leave = ease(qq / 0.3), land = ease((qq - 0.7) / 0.3);
        gx = Hx + (Fx - Hx) * leave; gy = Hy + (Fy - Hy) * leave;
        gx += (Tx - gx) * land; gy += (Ty - gy) * land;
      }
      var dx = px[k] - mx, dy = py[k] - my, d2 = dx * dx + dy * dy;
      if (d2 < R2 && !reduce) { var dd = Math.sqrt(d2) || 1, f = (1 - dd / R) * 2.6; vx[k] += dx / dd * f; vy[k] += dy / dd * f; }
      vx[k] = (vx[k] + (gx - px[k]) * pull) * 0.84; vy[k] = (vy[k] + (gy - py[k]) * pull) * 0.84;
      px[k] += vx[k]; py[k] += vy[k];
      var X = px[k] - sx, Y = py[k] - sy;
      if (X < -4 || Y < -4 || X > VW + 4 || Y > VH + 4) continue;
      var w = qq < 0.5 ? 0 : 1;
      if (extra[k] && qq > 0.5) { if (qq > 0.85) continue; ctx.globalAlpha = (0.85 - qq) / 0.35; } else ctx.globalAlpha = 1;
      ctx.fillStyle = fs[w][k];
      ctx.fillRect(X, Y, w ? 1.5 : 1.7, w ? 1.5 : 1.7);
    }
    ctx.globalAlpha = 1;
  }

  function start() {
    img = document.querySelector('img[src$="hero-portrait.png"]'); title = document.getElementById('work-title');
    if (!img || !title || window.innerWidth < 901) return; // phones and tablets keep plain images
    cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:2';
    ctx = cv.getContext('2d'); document.body.appendChild(cv);
    hide = document.createElement('style'); document.head.appendChild(hide);
    resize();
    window.addEventListener('mousemove', function (e) { mouse.x = e.pageX; mouse.y = e.pageY; }, { passive: true });
    document.addEventListener('mouseleave', function () { mouse.x = mouse.y = -1e4; });
    var go = function () { if (setup()) { t0 = performance.now(); requestAnimationFrame(frame); } };
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(function () { if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true }); });
    var rt; window.addEventListener('resize', function () { resize(); clearTimeout(rt); rt = setTimeout(function () { if (n) { var keep = q; setup(); q = keep; } }, 300); });
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
