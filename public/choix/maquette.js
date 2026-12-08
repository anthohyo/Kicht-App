// Petit moteur pour faire tourner les maquettes (V1 et V3.1) hors de Claude.
// Il lit le modèle dans <x-dc> (trous {{ x }}, <sc-if>, <sc-for>), exécute la
// classe Component et ne met à jour que ce qui change, pour ne pas relancer les animations.
(function () {
  class DCLogic {
    constructor() { this.state = {}; }
    setState(patch) {
      Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch);
      if (!this._queued) { this._queued = true; queueMicrotask(() => { this._queued = false; draw(); }); }
    }
  }
  window.DCLogic = DCLogic;

  const host = document.querySelector('x-dc');
  const helmet = host.querySelector('helmet');
  if (helmet) { while (helmet.firstChild) document.head.appendChild(helmet.firstChild); helmet.remove(); }
  const tpl = document.createElement('template');
  tpl.innerHTML = host.innerHTML;
  host.innerHTML = '';
  const live = document.createElement('div');
  live.className = 'dc-root';
  host.appendChild(live);

  const code = document.querySelector('script[data-dc-script]').textContent;
  const Component = new Function('DCLogic', code + '\n;return Component;')(DCLogic);
  const comp = new Component({});
  let vals = {};

  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  function look(expr, scope) {
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    return expr.split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
  }
  function single(str) { const m = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/.exec(str || ''); return m && m[1]; }
  function fill(str, scope) { return str.replace(HOLE, (_, e) => { const v = look(e, scope); return v == null ? '' : String(v); }); }

  function build(node, scope, out) {
    if (node.nodeType === 3) { out.push(document.createTextNode(fill(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    if (tag === 'sc-if') {
      if (look(single(node.getAttribute('value')), scope)) node.childNodes.forEach((c) => build(c, scope, out));
      return;
    }
    if (tag === 'sc-for') {
      const list = look(single(node.getAttribute('list')), scope) || [];
      const as = node.getAttribute('as');
      list.forEach((item) => { const sc = Object.create(scope); sc[as] = item; node.childNodes.forEach((c) => build(c, sc, out)); });
      return;
    }
    const el = node.cloneNode(false);
    el.__on = {};
    for (const a of Array.from(node.attributes)) {
      if (/^on[A-Z]/.test(a.name) || /^on[a-z]+$/.test(a.name)) {
        const fn = look(single(a.value), scope);
        el.removeAttribute(a.name);
        if (typeof fn === 'function') el.__on[a.name.slice(2).toLowerCase()] = fn;
      } else if (a.value.includes('{{')) {
        el.setAttribute(a.name, fill(a.value, scope));
      }
    }
    const kids = [];
    (node.content || node).childNodes.forEach((c) => build(c, scope, kids));
    kids.forEach((k) => el.appendChild(k));
    out.push(el);
  }

  function bind(el, on) {
    el.__on = on;
    if (!el.__bound) {
      el.__bound = true;
      ['click', 'input', 'change'].forEach((t) => el.addEventListener(t, (ev) => { const f = el.__on && el.__on[t]; if (f) { ev.stopPropagation(); f(ev); } }));
    }
  }
  function patch(parent, fresh) {
    const old = Array.from(parent.childNodes);
    fresh.forEach((f, i) => {
      const o = old[i];
      if (!o || o.nodeType !== f.nodeType || o.nodeName !== f.nodeName) {
        if (f.nodeType === 1) wire(f);
        o ? parent.replaceChild(f, o) : parent.appendChild(f);
        return;
      }
      if (f.nodeType === 3) { if (o.nodeValue !== f.nodeValue) o.nodeValue = f.nodeValue; return; }
      for (const a of Array.from(o.attributes)) if (!f.hasAttribute(a.name)) o.removeAttribute(a.name);
      for (const a of Array.from(f.attributes)) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
      bind(o, f.__on);
      patch(o, Array.from(f.childNodes));
    });
    for (let i = fresh.length; i < old.length; i++) old[i].remove();
  }
  function wire(el) { bind(el, el.__on || {}); el.querySelectorAll('*').forEach((c) => bind(c, c.__on || {})); }

  function draw() {
    vals = comp.renderVals();
    const out = [];
    tpl.content.childNodes.forEach((c) => build(c, vals, out));
    patch(live, out);
  }
  window.__dc = comp;
  draw();
  if (comp.componentDidMount) comp.componentDidMount();
  // Pour les captures du site : b.html#capture=accueil|aide|notif|calcul fige un état, sans intro.
  const cap = /capture=(\w+)/.exec(location.hash);
  if (cap) {
    document.documentElement.classList.add('capture');
    const etats = { accueil: {}, aide: { sheet: 'apl' }, calcul: { sheet: 'calcul' }, notif: { done: 3, apl: 'route', notif: true }, recu: { done: 3, apl: 'obtenu' } };
    setTimeout(() => comp.setState(Object.assign({ splash: false, phase: 'home', n: 9900 }, etats[cap[1]] || {})), 0);
  }
})();
