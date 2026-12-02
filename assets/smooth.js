/* Smooth scrolling (desktop): the wheel and trackpad move the page with a soft, eased glide
   that follows your hand, with no snapping between folds. */
(function () {
  if (window.innerWidth < 901 || !document.querySelector('section.fold')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement, target = window.scrollY, cur = target, running = false, self = false;
  root.style.scrollSnapType = 'none'; root.style.scrollBehavior = 'auto';
  function max() { return root.scrollHeight - window.innerHeight; }
  var lastT = 0;
  function loop(now) {
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60; lastT = now;
    cur += (target - cur) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(target - cur) < 0.4) { cur = target; running = false; lastT = 0; }
    self = true; window.scrollTo(0, cur);
    if (running) requestAnimationFrame(loop);
  }
  function to(y) { target = Math.max(0, Math.min(max(), y)); if (!running) { running = true; cur = window.scrollY; requestAnimationFrame(loop); } }
  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;
    var el = e.target; // let inner scroll areas scroll themselves
    while (el && el !== document.body) { var cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) return; el = el.parentElement; }
    e.preventDefault();
    var dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
    to((running ? target : window.scrollY) + dy);
  }, { passive: false });
  window.addEventListener('scroll', function () { if (self) { self = false; return; } if (!running) target = cur = window.scrollY; }, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (/input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable) return;
    var h = window.innerHeight, k = e.key, d = k === 'ArrowDown' ? 120 : k === 'ArrowUp' ? -120 : k === 'PageDown' || (k === ' ' && !e.shiftKey) ? h * 0.9 : k === 'PageUp' || (k === ' ' && e.shiftKey) ? -h * 0.9 : 0;
    if (k === 'Home') { e.preventDefault(); to(0); return; }
    if (k === 'End') { e.preventDefault(); to(max()); return; }
    if (d) { e.preventDefault(); to((running ? target : window.scrollY) + d); }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute('href').slice(1); if (id === 'main') return;
    var el = id === 'top' ? null : document.getElementById(id); if (id !== 'top' && !el) return;
    e.preventDefault(); to(el ? el.getBoundingClientRect().top + window.scrollY : 0);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  });
})();
