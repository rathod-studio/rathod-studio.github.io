/* Smooth fold-by-fold scrolling (desktop). One wheel flick, arrow key or nav click glides
   to the next fold with a slow ease, instead of the browser's quick snap. */
(function () {
  if (window.innerWidth < 901 || !document.querySelector('section.fold')) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = 1300, busy = false, lastWheel = 0, acc = 0, quietUntil = 0;
  function targets() {
    return [0].concat(['work', 'about', 'contact'].map(function (id) { var el = document.getElementById(id); return el ? el.getBoundingClientRect().top + window.scrollY : null; }).filter(function (v) { return v != null; }));
  }
  function usable() { return window.innerHeight > 820 && window.innerWidth >= 901; } // folds fit the screen
  function current(T) { var y = window.scrollY, best = 0; T.forEach(function (t, i) { if (Math.abs(t - y) < Math.abs(T[best] - y)) best = i; }); return best; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function glide(to) {
    var from = window.scrollY, d = to - from; if (Math.abs(d) < 2) return;
    if (reduce) { window.scrollTo(0, to); return; }
    busy = true; var t0 = performance.now();
    (function step(now) {
      var p = Math.min(1, (now - t0) / DUR); window.scrollTo(0, from + d * ease(p));
      if (p < 1) requestAnimationFrame(step); else { busy = false; quietUntil = performance.now() + 450; acc = 0; }
    })(t0);
  }
  function go(dir) { var T = targets(), i = current(T), j = Math.max(0, Math.min(T.length - 1, i + dir)); if (j !== i) glide(T[j]); }
  function apply() { document.documentElement.style.scrollSnapType = usable() ? 'none' : ''; }
  apply(); window.addEventListener('resize', apply);
  window.addEventListener('wheel', function (e) {
    if (!usable() || e.ctrlKey) return;
    e.preventDefault();
    var now = performance.now();
    if (busy || now < quietUntil) { quietUntil = Math.max(quietUntil, now + 120); return; } // swallow trackpad inertia
    if (now - lastWheel > 250) acc = 0; lastWheel = now; acc += e.deltaY;
    if (Math.abs(acc) > 24) { go(acc > 0 ? 1 : -1); acc = 0; }
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (!usable() || /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable) return;
    var k = e.key, dir = (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) ? 1 : (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) ? -1 : 0;
    if (k === 'Home') { e.preventDefault(); if (!busy) glide(0); return; }
    if (k === 'End') { e.preventDefault(); var T = targets(); if (!busy) glide(T[T.length - 1]); return; }
    if (dir) { e.preventDefault(); if (!busy) go(dir); }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || !usable()) return;
    var id = a.getAttribute('href').slice(1), el = id === 'top' || id === '' ? document.body : document.getElementById(id);
    if (!el || id === 'main') return;
    e.preventDefault(); glide(id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  });
})();
