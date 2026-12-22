/* Home "Latest work": a stack of case study cards. The arrows, keyboard and a swipe bring the
   next card to the front. The open card is remembered so coming back shows the same one. */
(function () {
  var root = document.getElementById('hst');
  if (!root) return;
  var cs = [].slice.call(root.querySelectorAll('.hs')), N = cs.length, cur = 0;
  var dots = [].slice.call(document.querySelectorAll('#work .hst-dots i')), num = document.querySelector('#work .hst-n');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function lay() {
    cs.forEach(function (c, i) {
      var p = (i - cur + N) % N;
      c.dataset.pos = p;
      if (p) { c.setAttribute('aria-hidden', 'true'); c.inert = true; } else { c.removeAttribute('aria-hidden'); c.inert = false; }
    });
    dots.forEach(function (d, i) { d.classList.toggle('on', i === cur); });
    if (num) num.textContent = pad(cur + 1) + ' / ' + pad(N);
    try { sessionStorage.setItem('hstCur', cur); } catch (e) {}
  }
  function go(n) {
    if (n === cur) return;
    var old = cs[cur];
    cur = (n + N) % N;
    old.dataset.pos = -1;
    setTimeout(lay, 10);
  }
  document.querySelectorAll('#work .hst-b').forEach(function (b) {
    b.addEventListener('click', function () { go(cur + (+b.dataset.d)); });
  });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { go(cur + 1); } else if (e.key === 'ArrowLeft') { go(cur - 1); }
  });
  // swipe on touch screens
  var sx = null, sy = 0;
  root.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  root.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });
  // nav-grow.js asks for this before it shrinks back into a card
  window.__restoreNav = function () {
    var k = 0; try { k = +sessionStorage.getItem('hstCur') || 0; } catch (e) {}
    if (k !== cur && k >= 0 && k < N) {
      cs.forEach(function (c) { c.style.transition = 'none'; });
      cur = k; lay(); root.getBoundingClientRect();
      cs.forEach(function (c) { c.style.transition = ''; });
    }
  };
  var k0 = 0; try { k0 = +sessionStorage.getItem('hstCur') || 0; } catch (e) {}
  cur = k0 >= 0 && k0 < N ? k0 : 0;
  lay();
})();
