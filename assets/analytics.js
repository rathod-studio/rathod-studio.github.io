/* Visitor analytics: Google Analytics 4 (G-F56XMBR6GF) via gtag.js
   + Microsoft Clarity (zpyi0aqy0h) for heatmaps and session replays.
   - Skips the owner's own browser (set by visiting /analytics/).
   - Clarity masks every form field (contact message box included).
   - Events: "ref_visit" for ?ref=<name> links, "slide_viewed" per case study slide. */
(function () {
  var GA = 'G-F56XMBR6GF';
  try { if (localStorage.getItem('rs_owner') === '1') return; } catch (e) {}

  var j = document.createElement('script');
  j.async = true; j.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
  document.head.appendChild(j);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA);

  // Microsoft Clarity. Mask all form fields (incl. the contact message box) first.
  function maskFields() {
    var f = document.querySelectorAll('input, textarea, select');
    for (var i = 0; i < f.length; i++) f[i].setAttribute('data-clarity-mask', 'True');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maskFields);
  else maskFields();
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', 'zpyi0aqy0h');

  // ?ref=acme on the link you send with an application
  var m = location.search.match(/[?&]ref=([^&#]+)/);
  if (m) {
    var ref = decodeURIComponent(m[1]).slice(0, 60);
    gtag('event', 'ref_visit', { ref: ref });
    clarity('set', 'ref', ref);
  }

  // Case study slides: the slider writes #slide-N into the address
  var lastSlide = null, timer;
  function slideCheck() {
    var s = location.hash.match(/^#slide-(\d+)$/);
    if (!s || s[1] === lastSlide) return;
    lastSlide = s[1];
    gtag('event', 'slide_viewed', { slide: +s[1], page_path: location.pathname });
  }
  var rs = history.replaceState;
  history.replaceState = function () {
    var r = rs.apply(this, arguments);
    clearTimeout(timer); timer = setTimeout(slideCheck, 600);
    return r;
  };
  window.addEventListener('hashchange', slideCheck);
})();
