/* Tiny runtime for pages exported from Claude Design (.dc.html).
   Renders the <template id="dc-tpl"> with {{ path }}, <sc-for list= as=> and onClick="{{ fn }}",
   and re-renders (with a small DOM morph, so CSS transitions still play) on setState. */
(function () {
  var app, tpl, comp, handlers = [];
  window.DCLogic = function (props) { this.props = props || {}; this.state = {}; };
  DCLogic.prototype.setState = function (u) {
    Object.assign(this.state, typeof u === 'function' ? u(this.state) : u);
    render();
  };
  function get(path, scope) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, scope);
  }
  function esc(v) {
    return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }
  function closeOf(s, from, tag) { // index of the matching </tag>
    var depth = 1, re = new RegExp('<' + tag + '[\\s>]|</' + tag + '>', 'g'), m;
    re.lastIndex = from;
    while ((m = re.exec(s))) { depth += m[0].charAt(1) === '/' ? -1 : 1; if (!depth) return m.index; }
    return -1;
  }
  function proc(s, scope) {
    var out = '', i = 0, m, re = /<sc-for\s+list="\{\{\s*([\w.$]+)\s*\}\}"\s+as="(\w+)"[^>]*>|<sc-if\s+value="\{\{\s*([\w.$!]+)\s*\}\}"[^>]*>/g;
    while ((m = re.exec(s))) {
      out += fill(s.slice(i, m.index), scope);
      var tag = m[1] ? 'sc-for' : 'sc-if', start = m.index + m[0].length, end = closeOf(s, start, tag), inner = s.slice(start, end);
      if (m[1]) {
        (get(m[1], scope) || []).forEach(function (it, k) {
          var sc = Object.create(scope); sc[m[2]] = it; sc.$index = k; out += proc(inner, sc);
        });
      } else if (get(m[3], scope)) out += proc(inner, scope);
      i = end + tag.length + 3; re.lastIndex = i;
    }
    return out + fill(s.slice(i), scope);
  }
  function fill(s, scope) {
    s = s.replace(/\bon([a-z]\w*)="\{\{\s*([\w.$]+)\s*\}\}"/gi, function (_, ev, p) {
      var f = get(p, scope); if (typeof f !== 'function') return '';
      handlers.push(f); return 'data-dc-' + ev.toLowerCase() + '="' + (handlers.length - 1) + '"';
    });
    return s.replace(/\{\{\s*([\w.$]+)\s*\}\}/g, function (_, p) { var v = get(p, scope); return v == null || typeof v === 'function' ? '' : esc(v); });
  }
  function morph(a, b) { // make live node a look like b
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.parentNode.replaceChild(b.cloneNode(true), a); return; }
    if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.nodeType !== 1) return;
    var i, at;
    for (i = a.attributes.length - 1; i >= 0; i--) { at = a.attributes[i].name; if (!b.hasAttribute(at)) a.removeAttribute(at); }
    for (i = 0; i < b.attributes.length; i++) { at = b.attributes[i]; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
    var ac = a.childNodes, bc = b.childNodes;
    for (i = 0; i < bc.length; i++) { if (i < ac.length) morph(ac[i], bc[i]); else a.appendChild(bc[i].cloneNode(true)); }
    while (ac.length > bc.length) a.removeChild(a.lastChild);
  }
  function render() {
    handlers = [];
    var scope = Object.create(comp.renderVals());
    var html = proc(tpl, scope), next = document.createElement('div');
    next.innerHTML = html;
    if (!app.firstChild) { app.innerHTML = html; return; }
    morph(app, next);
  }
  ['click', 'input', 'change', 'wheel', 'mouseenter', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var el = e.target && e.target.closest && e.target.closest('[data-dc-' + ev + ']');
      if (el && app.contains(el)) { var f = handlers[+el.getAttribute('data-dc-' + ev)]; if (f) f(e); }
    }, ev === 'wheel' ? { passive: true } : false);
  });
  window.dcBoot = function (Component) {
    app = document.getElementById('dc-app');
    tpl = document.getElementById('dc-tpl').innerHTML;
    comp = new Component({});
    render();
  };
})();
