/* Particle portraits: each portrait image is redrawn as thousands of particles.
   They fly in and assemble when the portrait comes into view, drift gently, and scatter
   away from the mouse ("wave at me"), then settle back. The original image stays in the
   page (hidden) for layout and for screen readers. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = [
    { sel: 'img[src$="hero-portrait.png"]', fade: function (u, v) { return ramp(v, 0.94, 0.62) * ramp(u, 0.08, 0.42); }, from: 'scatter' },
    { sel: 'img[src$="contact-portrait.png"]', fade: function (u, v) { return ramp(v, 0.96, 0.62); }, from: 'left' }
  ];
  function ramp(x, zero, one) { var t = (x - zero) / (one - zero); return t < 0 ? 0 : t > 1 ? 1 : t; }
  var layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2';
  var mouse = { x: -1e4, y: -1e4 };
  window.addEventListener('mousemove', function (e) { mouse.x = e.pageX; mouse.y = e.pageY; }, { passive: true });
  window.addEventListener('mouseleave', function () { mouse.x = mouse.y = -1e4; });
  var hide = document.createElement('style');
  var portraits = [];

  function build(cfg) {
    var img = document.querySelector(cfg.sel);
    if (!img) return;
    var go = function () {
      var r = img.getBoundingClientRect(); if (!r.width) return;
      var W = Math.round(r.width), H = Math.round(r.height), dpr = Math.min(window.devicePixelRatio || 1, 2);
      var off = document.createElement('canvas'); off.width = W; off.height = H;
      var ox = off.getContext('2d'); ox.drawImage(img, 0, 0, W, H);
      var data; try { data = ox.getImageData(0, 0, W, H).data; } catch (e) { return; }
      var step = 2, pts = [];
      for (var y = 0; y < H; y += step) for (var x = 0; x < W; x += step) {
        var i = (y * W + x) * 4, a = data[i + 3] / 255; if (a < 0.25) continue;
        var lum = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255; if (lum > 0.82) continue;
        var f = cfg.fade(x / W, y / H) * a * (1 - lum * 0.6); if (f < 0.06) continue;
        pts.push(x, y, f, lum);
      }
      var n = pts.length / 4, tx = new Float32Array(n), ty = new Float32Array(n), px = new Float32Array(n), py = new Float32Array(n),
          vx = new Float32Array(n), vy = new Float32Array(n), al = new Float32Array(n), sh = new Uint8Array(n), ph = new Float32Array(n);
      for (var k = 0; k < n; k++) {
        tx[k] = pts[k * 4] + Math.random() * step * 0.6; ty[k] = pts[k * 4 + 1] + Math.random() * step * 0.6;
        al[k] = pts[k * 4 + 2]; sh[k] = Math.round(20 + pts[k * 4 + 3] * 90); ph[k] = Math.random() * 6.283;
        if (cfg.from === 'left') { px[k] = -W * (0.4 + Math.random()); py[k] = ty[k] + (Math.random() - 0.5) * H * 0.6; }
        else { var ang = Math.random() * 6.283, rad = (0.5 + Math.random()) * Math.max(W, H); px[k] = W / 2 + Math.cos(ang) * rad; py[k] = H / 2 + Math.sin(ang) * rad; }
        if (reduce) { px[k] = tx[k]; py[k] = ty[k]; }
      }
      var pad = 160, cv = document.createElement('canvas');
      cv.width = (W + pad * 2) * dpr; cv.height = (H + pad * 2) * dpr;
      cv.style.cssText = 'position:absolute;width:' + (W + pad * 2) + 'px;height:' + (H + pad * 2) + 'px';
      layer.appendChild(cv);
      var fs = new Array(n); for (k = 0; k < n; k++) fs[k] = 'rgba(' + sh[k] + ',' + sh[k] + ',' + sh[k] + ',' + al[k].toFixed(2) + ')';
      var p = { fs: fs, img: img, cv: cv, ctx: cv.getContext('2d'), W: W, H: H, pad: pad, dpr: dpr, n: n, tx: tx, ty: ty, px: px, py: py, vx: vx, vy: vy, al: al, sh: sh, ph: ph, on: false, t0: 0 };
      p.ctx.scale(dpr, dpr);
      portraits.push(p);
      hide.textContent += cfg.sel + '{opacity:0!important}';
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { p.on = e.isIntersecting; if (p.on && !p.t0) p.t0 = performance.now(); }); }, { threshold: 0.15 }).observe(img);
      else { p.on = true; p.t0 = performance.now(); }
    };
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  }

  function frame(now) {
    for (var q = 0; q < portraits.length; q++) {
      var p = portraits[q], r = p.img.getBoundingClientRect();
      var left = r.left + window.scrollX - p.pad, top = r.top + window.scrollY - p.pad;
      p.cv.style.transform = 'translate(' + left + 'px,' + top + 'px)';
      if (!p.on && p.settled) continue;
      var c = p.ctx, mx = mouse.x - left - p.pad, my = mouse.y - top - p.pad, t = now / 1000;
      var arrive = p.t0 ? Math.min(1, (now - p.t0) / 1400) : 0, pull = p.t0 ? 0.012 + 0.05 * arrive : 0;
      c.clearRect(0, 0, p.W + p.pad * 2, p.H + p.pad * 2);
      c.save(); c.translate(p.pad, p.pad);
      var moving = 0, R = 90, R2 = R * R;
      for (var k = 0; k < p.n; k++) {
        var dx = p.px[k] - mx, dy = p.py[k] - my, d2 = dx * dx + dy * dy;
        if (d2 < R2 && !reduce) { var d = Math.sqrt(d2) || 1, f = (1 - d / R) * 2.6; p.vx[k] += dx / d * f; p.vy[k] += dy / d * f; }
        var wob = reduce ? 0 : 0.35;
        var gx = p.tx[k] + Math.cos(t * 1.3 + p.ph[k]) * wob, gy = p.ty[k] + Math.sin(t * 1.1 + p.ph[k]) * wob;
        p.vx[k] = (p.vx[k] + (gx - p.px[k]) * pull) * 0.86; p.vy[k] = (p.vy[k] + (gy - p.py[k]) * pull) * 0.86;
        p.px[k] += p.vx[k]; p.py[k] += p.vy[k];
        if (Math.abs(p.vx[k]) + Math.abs(p.vy[k]) > 0.05) moving++;
        c.fillStyle = p.fs[k];
        c.fillRect(p.px[k], p.py[k], 1.7, 1.7);
      }
      c.restore();
      p.settled = arrive >= 1 && moving < 5;
    }
    requestAnimationFrame(frame);
  }

  function start() {
    document.body.appendChild(layer); document.head.appendChild(hide);
    document.body.style.position = document.body.style.position || 'relative';
    CFG.forEach(build);
    requestAnimationFrame(frame);
    var rt; window.addEventListener('resize', function () {
      clearTimeout(rt); rt = setTimeout(function () { portraits.forEach(function (p) { p.cv.remove(); }); portraits = []; hide.textContent = ''; CFG.forEach(build); }, 250);
    });
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
