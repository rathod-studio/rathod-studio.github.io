/* Visitor analytics (PostHog, EU). Anonymous visits only.
   - Skips the owner's own browser (set by visiting /analytics/).
   - Masks every input and the contact message box in replays.
   - One-line notice: "No thanks" stops tracking for that visitor.
   - Tags visits from ?ref=<name> links and counts case study slides. */
(function () {
  var KEY = 'phc_teM4xtxXXeGdSp6tuXphU2JwPzjhojbmdh3TotrPQA7i';
  var CHOICE = 'rs_track'; // 'yes' | 'no'
  var ls;
  try { ls = window.localStorage; ls.getItem('x'); } catch (e) { ls = null; }
  function get(k) { return ls ? ls.getItem(k) : null; }
  function set(k, v) { if (ls) ls.setItem(k, v); }

  if (get('rs_owner') === '1') return;            // owner's own visits
  if (get(CHOICE) === 'no') return;               // visitor said No thanks
  if (navigator.globalPrivacyControl === true) return;

  // PostHog loader (official snippet, unchanged logic)
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister opt_out_capturing opt_in_capturing has_opted_out_capturing reset identify get_distinct_id startSessionRecording stopSessionRecording".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  function markPrivate() {
    var els = document.querySelectorAll('.cmsg, textarea, input');
    for (var i = 0; i < els.length; i++) els[i].classList.add('ph-no-capture');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markPrivate);
  else markPrivate();

  posthog.init(KEY, {
    api_host: 'https://eu.i.posthog.com',
    ui_host: 'https://eu.posthog.com',
    person_profiles: 'identified_only',
    persistence: 'localStorage',
    capture_pageview: true,
    capture_pageleave: true,
    disable_surveys: true,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: '.cmsg',
      blockSelector: '.ph-no-capture'
    }
  });

  // ?ref=acme on the link you send -> every event in that visit carries ref
  var m = location.search.match(/[?&]ref=([^&#]+)/);
  if (m) posthog.register({ ref: decodeURIComponent(m[1]).slice(0, 60) });

  // Case study slides: the slider writes #slide-N into the address
  var lastSlide = null;
  function slideCheck() {
    var s = location.hash.match(/^#slide-(\d+)$/);
    if (!s || s[1] === lastSlide) return;
    lastSlide = s[1];
    posthog.capture('slide_viewed', { slide: +s[1], page: location.pathname });
  }
  var rs = history.replaceState, timer;
  history.replaceState = function () {
    var r = rs.apply(this, arguments);
    clearTimeout(timer); timer = setTimeout(slideCheck, 600);
    return r;
  };
  window.addEventListener('hashchange', slideCheck);

  // One-line notice, shown until the visitor picks
  if (get(CHOICE)) return;
  function notice() {
    var css = document.createElement('style');
    css.textContent =
      '.rs-note{position:fixed;left:24px;bottom:24px;z-index:9999;display:flex;align-items:center;gap:16px;' +
      'max-width:calc(100% - 48px);padding:16px;border-radius:12px;background:#FFFFFF;' +
      'border:1px solid rgba(20,20,20,.12);box-shadow:0 8px 24px rgba(20,20,20,.08);' +
      'font-family:"DM Sans",system-ui,sans-serif;font-weight:400;font-size:14px;line-height:1.5;color:#515154}' +
      '.rs-note p{margin:0}.rs-note div{display:flex;gap:8px;flex-shrink:0}' +
      '.rs-note button{font:inherit;font-weight:500;color:#141414;min-height:40px;padding:0 16px;border-radius:10px;' +
      'border:1px solid rgba(20,20,20,.18);background:#FFFFFF;cursor:pointer;transition:background .2s,color .2s,border-color .2s}' +
      '.rs-note button:hover,.rs-note button:focus-visible{background:#0303FE;border-color:#0303FE;color:#FFFFFF;outline:none}' +
      '@media (max-width:600px){.rs-note{left:16px;right:16px;bottom:16px;max-width:none;flex-direction:column;align-items:stretch;gap:16px}' +
      '.rs-note div button{flex:1}}';
    document.head.appendChild(css);
    var box = document.createElement('div');
    box.className = 'rs-note ph-no-capture';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Visit counting');
    box.innerHTML = '<p>I count visits to make this site better. No names, nothing you type.</p>' +
      '<div><button type="button" data-v="no">No thanks</button><button type="button" data-v="yes">OK</button></div>';
    box.addEventListener('click', function (e) {
      var v = e.target && e.target.getAttribute('data-v');
      if (!v) return;
      set(CHOICE, v);
      if (v === 'no') { posthog.opt_out_capturing(); posthog.stopSessionRecording(); }
      box.remove();
    });
    document.body.appendChild(box);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice);
  else notice();
})();
