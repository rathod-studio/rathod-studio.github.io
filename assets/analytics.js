/* Visitor analytics: Google Tag Manager container GTM-MSCSZ8JV.
   - Skips the owner's own browser (set by visiting /analytics/).
   - Tags visits from ?ref=<name> links and counts case study slides
     (dataLayer events "ref_visit" and "slide_viewed"). */
(function () {
  var GTM = 'GTM-MSCSZ8JV';
  try { if (localStorage.getItem('rs_owner') === '1') return; } catch (e) {}

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  gtag('js', new Date());

  // Official GTM loader
  (function (w, d, s, l, i) {
    w[l] = w[l] || []; w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var f = d.getElementsByTagName(s)[0], j = d.createElement(s), dl = l != 'dataLayer' ? '&l=' + l : '';
    j.async = true; j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
    f.parentNode.insertBefore(j, f);
  })(window, document, 'script', 'dataLayer', GTM);

  // ?ref=acme on the link you send with an application
  var m = location.search.match(/[?&]ref=([^&#]+)/);
  if (m) dataLayer.push({ event: 'ref_visit', ref: decodeURIComponent(m[1]).slice(0, 60) });

  // Case study slides: the slider writes #slide-N into the address
  var lastSlide = null, timer;
  function slideCheck() {
    var s = location.hash.match(/^#slide-(\d+)$/);
    if (!s || s[1] === lastSlide) return;
    lastSlide = s[1];
    dataLayer.push({ event: 'slide_viewed', slide: +s[1], page_path: location.pathname });
  }
  var rs = history.replaceState;
  history.replaceState = function () {
    var r = rs.apply(this, arguments);
    clearTimeout(timer); timer = setTimeout(slideCheck, 600);
    return r;
  };
  window.addEventListener('hashchange', slideCheck);
})();
