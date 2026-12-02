/* Gentle parallax (desktop): inside each fold, layers move at slightly different speeds
   while you scroll, so the page feels deep. Titles and portraits are left alone because the
   particle system draws them. Uses the CSS `translate` property, so it never fights other transforms. */
(function () {
  if (window.innerWidth < 901 || !document.querySelector('section.fold')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ids = ['top', 'work', 'about', 'contact'], root = document.documentElement, ticking = false;
  var css = [
    '.hero-left{translate:0 calc(var(--p0) * 90px);opacity:calc(1 + var(--p0) * 1.2)}',
    '#top>p{translate:0 calc(var(--p0) * 150px);opacity:calc(1 + var(--p0) * 1.4)}',
    '.hero-right{translate:0 calc(var(--p0) * 45px);opacity:calc(1 + var(--p0) * 1.1)}',
    '#work>.proj{translate:0 calc(var(--pp1) * 50px)}',
    '#work .phone-col{translate:0 calc(var(--pp1) * 40px)}',
    '#work>div:last-child{translate:0 calc(var(--pp1) * 80px)}',
    '#about>div:nth-child(2)>div:first-child{translate:0 calc(var(--pp2) * 50px)}',
    '#about>div:nth-child(2)>div:nth-child(2){translate:0 calc(var(--pp2) * 25px)}',
    '#about>div:nth-child(2)>div:last-child{translate:0 calc(var(--pp2) * 70px)}',
    '#about>div:nth-child(3){translate:0 calc(var(--pp2) * 90px)}',
    '#contact>div:first-child>p:nth-child(2){translate:0 calc(var(--pp3) * 40px)}',
    '#contact>div:first-child>div:nth-child(3){translate:0 calc(var(--pp3) * 65px)}',
    '#contact>div:first-child>div:nth-child(4){translate:0 calc(var(--pp3) * 90px)}',
    '#contact>div:first-child>p:last-child{translate:0 calc(var(--pp3) * 110px)}'
  ];
  var st = document.createElement('style'); st.textContent = css.join('\n'); document.head.appendChild(st);
  function update() {
    ticking = false;
    var h = window.innerHeight;
    ids.forEach(function (id, i) {
      var el = document.getElementById(id); if (!el) return;
      var p = el.getBoundingClientRect().top / h; p = p < -1 ? -1 : p > 1 ? 1 : p;
      root.style.setProperty('--p' + i, p.toFixed(4)); root.style.setProperty('--pp' + i, (p > 0 ? p : 0).toFixed(4));
    });
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', req);
  update();
})();
