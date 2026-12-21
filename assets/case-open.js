/* "See how I solved it" opens the case study by growing its card to full screen first.
   Closing the case study comes back here and shrinks the full screen into the same card. */
(function () {
  window.__caseOpen = 1;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SEL = '.h2c, article.card, .pp-mc';
  var EASE = 'cubic-bezier(.65,0,.35,1)', T = 1000;
  function clear() { document.querySelectorAll('.case-open-ov').forEach(function (o) { o.remove(); }); }
  function overlay(css) {
    var o = document.createElement('div');
    o.className = 'case-open-ov';
    o.setAttribute('aria-hidden', 'true');
    o.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;' + css;
    document.body.appendChild(o);
    return o;
  }
  function bgOf(card) {
    var b = getComputedStyle(card).backgroundColor;
    return b && b !== 'rgba(0, 0, 0, 0)' ? b : '#141414';
  }
  function trans(props) { return props.map(function (p) { return p + ' ' + T + 'ms ' + EASE; }).join(',') + ',background-color 800ms ease,opacity 300ms ease'; }

  // back from the case study: full screen shrinks into the card it came from
  function shrink() {
    var raw = null;
    try { raw = sessionStorage.getItem('caseClose'); sessionStorage.removeItem('caseClose'); } catch (e) {}
    if (!raw) { clear(); return; }
    var info = {};
    try { info = JSON.parse(raw); } catch (e) {}
    clear();
    if (reduce || info.path !== location.pathname) return;
    var o = overlay('left:0;top:0;width:100vw;height:100vh;border-radius:0;background:#0A0A0B;opacity:1;');
    setTimeout(function () {
      var card = document.querySelectorAll(SEL)[info.i];
      var r = card && card.getBoundingClientRect();
      if (!r || !r.width || r.bottom < 0 || r.top > innerHeight) {
        r = { left: innerWidth / 2 - 160, top: innerHeight / 2 - 120, width: 320, height: 240 };
      }
      o.style.transition = trans(['left', 'top', 'width', 'height', 'border-radius']);
      o.getBoundingClientRect();
      o.style.left = r.left + 'px'; o.style.top = r.top + 'px';
      o.style.width = r.width + 'px'; o.style.height = r.height + 'px';
      o.style.borderRadius = card ? (getComputedStyle(card).borderRadius || '24px') : '24px';
      if (card) o.style.backgroundColor = bgOf(card);
      setTimeout(function () { o.style.opacity = '0'; }, T - 40);
      setTimeout(function () { o.remove(); }, T + 400);
    }, 60);
  }
  window.addEventListener('pageshow', function () {
    // page-transition.js takes it first with the native morph when it can
    requestAnimationFrame(function () { setTimeout(shrink, 0); });
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href$="transaction-search/"]');
    if (!a || reduce || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var card = a.closest(SEL) || a;
    var r = card.getBoundingClientRect(), cs = getComputedStyle(card);
    e.preventDefault();
    try {
      var pbg = '#FFFFFF';
      for (var el = card.parentElement; el; el = el.parentElement) { var c = getComputedStyle(el).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') { pbg = c; break; } }
      // where the card sits, so the closing case study can shrink straight back into it
      sessionStorage.setItem('caseFrom', JSON.stringify({ path: location.pathname, i: Array.prototype.indexOf.call(document.querySelectorAll(SEL), card),
        r: { l: r.left, t: r.top, w: r.width, h: r.height }, vw: innerWidth, rad: parseFloat(cs.borderRadius) || 28, bg: bgOf(card), pbg: pbg }));
    } catch (err) {}
    var o = overlay('left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:' + (cs.borderRadius || '24px') + ';background:' + bgOf(card) + ';opacity:0;transition:' + trans(['left', 'top', 'width', 'height', 'border-radius']));
    o.getBoundingClientRect();
    o.style.opacity = '1';
    o.style.left = '0px'; o.style.top = '0px'; o.style.width = '100vw'; o.style.height = '100vh';
    o.style.borderRadius = '0px'; o.style.backgroundColor = '#0A0A0B';
    setTimeout(function () { location.href = a.href; }, T + 40);
  });
})();
