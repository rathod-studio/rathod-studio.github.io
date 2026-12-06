/* Visitor analytics (PostHog, US). Anonymous visits only.
   - Skips the owner's own browser (set by visiting /analytics/).
   - Masks every input and the contact message box in replays.
   - Tags visits from ?ref=<name> links and counts case study slides. */
(function () {
  var KEY = 'phc_teM4xtxXXeGdSp6tuXphU2JwPzjhojbmdh3TotrPQA7i';
  var ls;
  try { ls = window.localStorage; ls.getItem('x'); } catch (e) { ls = null; }
  function get(k) { return ls ? ls.getItem(k) : null; }

  if (get('rs_owner') === '1') return;            // owner's own visits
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
    api_host: 'https://us.i.posthog.com',
    ui_host: 'https://us.posthog.com',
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

})();
