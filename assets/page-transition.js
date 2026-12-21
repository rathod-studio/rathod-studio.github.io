/* Site-wide page transition, in the same motion language as the case study card:
   same easing, about 0.6s out and 0.8s in. Pages have no card to grow, so the page
   itself softly recedes and fades, and the next page fades up. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var E = 'cubic-bezier(.65,0,.35,1)', OUT = 600;
  var st = document.createElement('style');
  st.textContent =
    // native cross-page morph (Chrome, Edge, Safari 18.2+): closing a case study shrinks the whole
    // page into its card while the content fades, in one motion
    '@view-transition{navigation:auto}' +
    '::view-transition-old(root),::view-transition-new(root){animation-duration:.6s}' +
    '::view-transition-group(case){animation-duration:1s;animation-timing-function:' + E + '}' +
    '::view-transition-image-pair(case){overflow:hidden;border-radius:24px;animation:vt-r 1s ' + E + ' both}' +
    '@keyframes vt-r{from{border-radius:0}}' +
    '::view-transition-old(case){height:100%;object-fit:cover;object-position:50% 0;animation:vt-o .8s ' + E + ' both}' +
    '::view-transition-new(case){height:100%;object-fit:cover;animation:vt-i .5s ease .5s both}' +
    '@keyframes vt-o{to{opacity:0}}@keyframes vt-i{from{opacity:0}}' +
    'html.pt-out body{opacity:0;transform:scale(.985);transition:opacity ' + OUT + 'ms ' + E + ',transform ' + OUT + 'ms ' + E + ';pointer-events:none}' +
    'body{transform-origin:50% 40vh}' +
    'html.pt-in body{animation:pt-in 800ms ' + E + ' backwards}' +
    '@keyframes pt-in{from{opacity:0}}';
  document.head.appendChild(st);
  var root = document.documentElement;
  root.classList.add('pt-in');
  window.addEventListener('pageshow', function (e) {
    root.classList.remove('pt-out');
    if (e.persisted) { root.classList.remove('pt-in'); void root.offsetWidth; root.classList.add('pt-in'); }
  });
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href)) return;
    if (a.hasAttribute('data-pt-skip')) return;
    if (window.__caseOpen && /transaction-search\/$/.test(a.pathname)) return; // the card opener handles these
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return;
    if (/\.(pdf|jpg|png|zip)$/i.test(u.pathname)) return;
    if (u.pathname === location.pathname && u.search === location.search) return; // same page, maybe a #section
    e.preventDefault();
    root.classList.remove('pt-in');
    root.classList.add('pt-out');
    setTimeout(function () { location.href = u.href; }, OUT);
  });
})();
