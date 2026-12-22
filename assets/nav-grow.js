/* Page changes grow out of what you clicked, and come back into it.
   Click a card, button or link that opens another page of the site: its container grows to
   full screen, then the next page appears. Close that page (its × or any link back to where
   you came from): the page shrinks back into the same container. The browser Back button
   does the same with a full-screen panel that shrinks into the container. */
(function () {
  window.__navGrow = 1;
  window.__caseOpen = 1; // older pages check this name
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CSEL = '.h2c, article.card, .pp-mc, .tile';
  var EASE = 'cubic-bezier(.65,0,.35,1)', T = 1000;
  var DEST_BG = [[/\/work\/transaction-search\/$/, '#0A0A0B']];
  function destBg(path) { for (var i = 0; i < DEST_BG.length; i++) if (DEST_BG[i][0].test(path)) return DEST_BG[i][1]; return '#FFFFFF'; }
  function read(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function save(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function drop(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  function clear() { document.querySelectorAll('.case-open-ov').forEach(function (o) { o.remove(); }); }
  function overlay(css) {
    var o = document.createElement('div');
    o.className = 'case-open-ov';
    o.setAttribute('aria-hidden', 'true');
    o.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;' + css;
    document.body.appendChild(o);
    return o;
  }
  function bgOf(el, fb) {
    for (; el && el.nodeType === 1; el = el.parentElement) {
      var b = getComputedStyle(el).backgroundColor;
      if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b;
    }
    return fb || '#FFFFFF';
  }
  function trans(p) { return p.map(function (x) { return x + ' ' + T + 'ms ' + EASE; }).join(',') + ',background-color 800ms ease,opacity 300ms ease'; }
  function visible(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; }
  function find(info) {
    if (!info) return null;
    var list = info.k === 'c' ? document.querySelectorAll(CSEL) : document.querySelectorAll('a[href],button');
    return list[info.i] || null;
  }
  function samePage(u) { return u.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, ''); }


  // Go back to the page we came from. In-page #links add history entries, so a plain
  // history.back() can stay on this page (and leave it blank). Find the right entry, and if
  // we are somehow still here a moment later, open the page directly.
  function goBackTo(from) {
    var target = from && from.path;
    var moved = false;
    window.addEventListener('pagehide', function () { moved = true; }, { once: true });
    try {
      if (window.navigation && navigation.entries && navigation.currentEntry) {
        var es = navigation.entries(), ci = navigation.currentEntry.index, key = null;
        for (var i = ci - 1; i >= 0; i--) {
          var u = new URL(es[i].url);
          if (u.pathname !== location.pathname) { if (u.pathname === target) key = es[i].key; break; }
        }
        if (key) navigation.traverseTo(key); else history.back();
      } else {
        var n = 1 + (window.__hashSteps || 0);
        history.go(-n);
      }
    } catch (e) { history.back(); }
    setTimeout(function () {
      if (moved || !target) return;
      try { sessionStorage.setItem('navRestoreY', String(from.sy || 0)); } catch (e) {}
      location.replace(location.origin + target);
    }, 1500);
  }
  window.__navBack = goBackTo;
  // count in-page steps (used where the Navigation API is missing)
  window.__hashSteps = 0;
  window.addEventListener('hashchange', function () { window.__hashSteps++; });

  // ---------- back on the page we left: the full screen shrinks into what was clicked ----------
  function shrinkHere(e) {
    var from = read('navFrom');
    var back = window.__caseBack || null; window.__caseBack = null;
    try { back = back || sessionStorage.getItem('caseBack'); } catch (x) {}
    clear();
    if (!from || from.path !== location.pathname) return;
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var isBack = (e && e.persisted) || (nav && nav.type === 'back_forward');
    if (!isBack) { drop('navFrom'); return; }
    drop('navFrom');
    if (back) return; // the page we closed already shrank itself into the card
    if (reduce) return;
    if (window.__restoreNav) window.__restoreNav(from);
    var o = overlay('left:0;top:0;width:100vw;height:100vh;border-radius:0;background:' + (from.dbg || '#FFFFFF') + ';opacity:1;');
    setTimeout(function () {
      var el = find(from), r = visible(el) ? el.getBoundingClientRect() : null;
      if (!r) r = { left: innerWidth / 2 - 160, top: innerHeight / 2 - 120, width: 320, height: 240 };
      o.style.transition = trans(['left', 'top', 'width', 'height', 'border-radius']);
      o.getBoundingClientRect();
      o.style.left = r.left + 'px'; o.style.top = r.top + 'px';
      o.style.width = r.width + 'px'; o.style.height = r.height + 'px';
      o.style.borderRadius = el ? (getComputedStyle(el).borderRadius || '12px') : '24px';
      o.style.backgroundColor = el ? bgOf(el) : '#FFFFFF';
      setTimeout(function () { o.style.opacity = '0'; }, T - 40);
      setTimeout(function () { o.remove(); }, T + 400);
    }, 40);
  }
  try { var ry = sessionStorage.getItem('navRestoreY'); if (ry !== null) { sessionStorage.removeItem('navRestoreY'); if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; window.scrollTo(0, +ry); requestAnimationFrame(function () { window.scrollTo(0, +ry); }); } } catch (e) {}
  window.addEventListener('pageshow', function (e) {
    if (window.__restoreNav) { var f = read('navFrom'); if (f && f.path === location.pathname) window.__restoreNav(f); }
    shrinkHere(e);
    try { sessionStorage.removeItem('caseBack'); } catch (x) {}
  });

  // ---------- closing this page: shrink it into the container it grew from ----------
  function closeInto(from) {
    var r = from.r, vw = innerWidth, vh = innerHeight;
    var b = document.body, de = document.documentElement, y = scrollY;
    if (!r || reduce || Math.abs((from.vw || vw) - vw) > 2) {
      b.style.transition = 'opacity .4s ease'; b.style.opacity = 0;
      setTimeout(function () { goBackTo(from); }, 400); return;
    }
    document.querySelectorAll('body *').forEach(function (el) {
      if (getComputedStyle(el).position !== 'fixed') return;
      var q = el.getBoundingClientRect();
      Object.assign(el.style, { position: 'absolute', top: (q.top + y) + 'px', left: q.left + 'px', width: q.width + 'px', height: q.height + 'px', right: 'auto', bottom: 'auto' });
    });
    de.style.background = from.pbg || '#FFFFFF'; de.style.overflow = 'hidden';
    b.style.background = from.bg || '#FFFFFF';
    var s = r.w / vw, H = b.scrollHeight, W = b.scrollWidth;
    b.style.transformOrigin = '0 ' + y + 'px';
    b.style.transform = 'translate(0,0) scale(1)';
    b.style.clipPath = 'inset(' + y + 'px 0px ' + (H - y - vh) + 'px 0px round 0px)';
    var kids = [].filter.call(b.children, function (k) { return !/^(SCRIPT|STYLE)$/.test(k.tagName); });
    b.getBoundingClientRect();
    b.style.transition = 'transform ' + T + 'ms ' + EASE + ',clip-path ' + T + 'ms ' + EASE;
    kids.forEach(function (k) { k.style.transition = 'opacity ' + (T * .7) + 'ms ease-in'; k.style.opacity = 0; });
    b.style.transform = 'translate(' + r.l + 'px,' + r.t + 'px) scale(' + s + ')';
    b.style.clipPath = 'inset(' + y + 'px ' + Math.max(0, W - vw) + 'px ' + (H - y - r.h / s) + 'px 0px round ' + ((from.rad || 12) / s) + 'px)';
    try { sessionStorage.setItem('caseBack', '1'); } catch (x) {}
    setTimeout(function () { goBackTo(from); }, T + 40);
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href)) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || /\.(pdf|jpg|png|zip)$/i.test(u.pathname) || samePage(u)) return;

    // a close button, or a link to the page we came from: go back into its container
    var from = read('caseFrom'), ref = null;
    try { ref = new URL(document.referrer); } catch (x) {}
    if (from && ref && ref.origin === location.origin && ref.pathname === from.path && 
        (a.classList.contains('x') || u.pathname === from.path)) {
      e.preventDefault(); closeInto(from); return;
    }

    // otherwise: grow the container (or the link itself) to full screen, then open the page
    var card = a.closest(CSEL), el = card || a;
    var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    var list = card ? document.querySelectorAll(CSEL) : document.querySelectorAll('a[href],button');
    var dbg = destBg(u.pathname);
    var info = {
      path: location.pathname, k: card ? 'c' : 'a', i: [].indexOf.call(list, el),
      r: { l: r.left, t: r.top, w: r.width, h: r.height }, vw: innerWidth, sy: scrollY,
      rad: parseFloat(cs.borderRadius) || (card ? 28 : 12), bg: bgOf(el), pbg: bgOf(el.parentElement), dbg: dbg,
      extra: window.__navExtra ? window.__navExtra() : null
    };
    save('caseFrom', info); save('navFrom', info);
    if (reduce) return;
    e.preventDefault();
    var start = card ? bgOf(el) : '#F2F2F0';
    var o = overlay('left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:' + (card ? (cs.borderRadius || '28px') : '12px') + ';background:' + start + ';opacity:0;transition:' + trans(['left', 'top', 'width', 'height', 'border-radius']));
    o.getBoundingClientRect();
    o.style.opacity = '1';
    o.style.left = '0px'; o.style.top = '0px'; o.style.width = '100vw'; o.style.height = '100vh';
    o.style.borderRadius = '0px'; o.style.backgroundColor = dbg;
    setTimeout(function () { location.href = u.href; }, T + 40);
  });
})();
