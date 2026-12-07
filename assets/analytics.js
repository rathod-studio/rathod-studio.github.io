/* Visitor analytics: Google Analytics 4 (G-F56XMBR6GF) via gtag.js.
   - Skips the owner's own browser (set by visiting /analytics/).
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

  // ?ref=acme on the link you send with an application
  var m = location.search.match(/[?&]ref=([^&#]+)/);
  if (m) gtag('event', 'ref_visit', { ref: decodeURIComponent(m[1]).slice(0, 60) });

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
