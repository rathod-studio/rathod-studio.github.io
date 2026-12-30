/* Home "Latest work": a deck of case study cards that stacks as you scroll.
   Desktop: the title and deck stay pinned while each next card slides up over the one before,
   which shrinks a little and leaves its top edge showing. Then the page moves on to About me.
   Tablet and phone: each card sticks once you have seen all of it and the next card slides
   up over it. Works for any number of cards. Reduced motion: the cards simply sit in a column. */
(function () {
  var sec = document.getElementById('work'), root = document.getElementById('hst');
  if (!sec || !root) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var pin = sec.querySelector('.wk-pin'), deck = root.querySelector('.hst-deck');
  var cs = [].slice.call(root.querySelectorAll('.hs')), N = cs.length;
  if (N < 2) return;
  var PEEK = 72, GAP = 40, EDGE = 16, SHRINK = 0.04, FADE = 0.6;
  var cardW, desk, VH, lead, step, deckTop, cardH, k, startY, ticking = false;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); } // smooth start and stop, never overshoots
  // state lives on <html>: the page template re-renders #work's own attributes (e.g. on the About photo click)
  var html = document.documentElement;
  html.classList.add('hst-on');

  function measure() {
    desk = window.innerWidth >= 901; VH = window.innerHeight;
    cs.forEach(function (c) { c.style.transform = ''; c.style.top = ''; c.style.zIndex = ''; c.style.opacity = ''; });
    if (desk) {
      lead = Math.round(VH * 0.1); step = Math.round(VH * 0.9);
      html.style.setProperty('--stk-h', (VH + lead + (N - 1) * step + Math.round(VH * 0.25)) + 'px');
      deckTop = deck.getBoundingClientRect().top - pin.getBoundingClientRect().top;
      cardH = cs[0].offsetHeight; cardW = cs[0].offsetWidth;
      // the front card plus the peek of the next one always fit on one screen (shorter laptops scale the cards)
      k = Math.min(1, (VH - deckTop - PEEK - GAP) / cardH);
      startY = cardH * k + GAP; // the next card waits 40px below the front card
    } else {
      html.style.removeProperty('--stk-h');
      cs.forEach(function (c, i) {
        var h = c.offsetHeight;
        c.style.top = Math.min(24, VH - h) + 'px'; // stick once the whole card has been seen
        c.style.zIndex = i + 1;
      });
    }
    update();
  }
  function progress() { // 0 = first card in front, N-1 = last card in front
    var y = -sec.getBoundingClientRect().top - lead;
    return Math.max(0, Math.min(N - 1, y / step));
  }
  function update() {
    ticking = false;
    if (desk) {
      var p = progress();
      cs.forEach(function (c, i) {
        var d = i - p, y, s = 1, op = 1;
        if (d <= 0) {
          // covered cards shrink and fade a little more for each card on top of them
          var a = ease(Math.min(-d, 1)), b = ease(Math.max(0, -d - 1));
          y = i * EDGE * k; s = 1 - SHRINK * (a + b); op = 1 - FADE * a - 0.2 * b;
        } else if (d <= 1) {
          y = i * EDGE * k + (startY - i * EDGE * k) * ease(d);
        } else {
          y = startY + (d - 1) * VH; // later cards wait below the screen
        }
        // cards stay left-aligned with the title; a covered card shrinks towards its own centre
        var x = cardW * k * (1 - s) / 2;
        c.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (k * s).toFixed(4) + ')';
        c.style.zIndex = i + 1;
        c.style.opacity = op.toFixed(3);
      });
    } else {
      for (var i = 0; i < N - 1; i++) { // a card recedes while the next one covers it
        var nt = cs[i + 1].getBoundingClientRect().top, t = clamp((VH - nt) / VH);
        cs[i].style.transform = t ? 'scale(' + (1 - SHRINK * ease(t)).toFixed(4) + ')' : '';
        cs[i].style.opacity = (1 - FADE * ease(t)).toFixed(3);
      }
    }
  }
  function goTo(i) { // scroll so card i is in front
    var top = sec.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, desk ? top + lead + i * step : cs[i].offsetTop + top);
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', req, { passive: true });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(measure, 120); });
  // keyboard: tabbing into a card that is covered or still waiting brings it to the front
  cs.forEach(function (c, i) {
    c.addEventListener('focusin', function () { if (desk && Math.abs(progress() - i) > 0.02) goTo(i); });
    // a click on the edge of a covered card brings it back to the front
    c.addEventListener('click', function (e) {
      if (desk && progress() > i + 0.5 && !e.target.closest('a')) { e.preventDefault(); goTo(i); }
    });
  });
  // the page template can re-render the cards and wipe their inline styles: lay them out again
  if (window.MutationObserver) new MutationObserver(function () {
    if (cs.some(function (c) { return desk ? !c.style.transform : !c.style.top; })) measure();
  }).observe(deck, { attributes: true, attributeFilter: ['style', 'class'], subtree: true, childList: true });
  // nav-grow.js calls this before it shrinks a closed case study back into its card
  window.__restoreNav = function () { measure(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', measure);
  measure();
})();
