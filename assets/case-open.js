/* "See how I solved it" opens the case study by growing its card to full screen first. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clear() { document.querySelectorAll('.case-open-ov').forEach(function (o) { o.remove(); }); }
  window.addEventListener('pageshow', clear);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href$="transaction-search/"]');
    if (!a || reduce || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var card = a.closest('.h2c, article.card, .pp-mc') || a;
    var r = card.getBoundingClientRect(), cs = getComputedStyle(card);
    var bg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : '#141414';
    e.preventDefault();
    var o = document.createElement('div');
    o.className = 'case-open-ov';
    o.setAttribute('aria-hidden', 'true');
    o.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:' + (cs.borderRadius || '24px') + ';background:' + bg + ';opacity:.0;transition:left .6s cubic-bezier(.32,.72,0,1),top .6s cubic-bezier(.32,.72,0,1),width .6s cubic-bezier(.32,.72,0,1),height .6s cubic-bezier(.32,.72,0,1),border-radius .6s cubic-bezier(.32,.72,0,1),background-color .5s ease .1s,opacity .2s ease';
    document.body.appendChild(o);
    o.getBoundingClientRect();
    o.style.opacity = '1';
    o.style.left = '0px'; o.style.top = '0px'; o.style.width = '100vw'; o.style.height = '100vh';
    o.style.borderRadius = '0px'; o.style.backgroundColor = '#0A0A0B';
    setTimeout(function () { location.href = a.href; }, 640);
  });
})();
