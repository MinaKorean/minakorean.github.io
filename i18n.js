/* Mina Korean language switch (English / 한국어).
   Each page sets window.I18N = { "English text": "한국어", ... } and optionally
   window.I18N_RE = [[/regex/, "replacement"], ...] before loading this file.
   English is the source text in the HTML; Korean is swapped in on text nodes and
   placeholder / aria-label / title attributes, including text drawn later by scripts. */
(() => {
  const KEY = 'mk-lang';
  let lang = 'en';
  try { lang = localStorage.getItem(KEY) || 'en'; } catch (_) {}
  const D = window.I18N || {}, R = window.I18N_RE || [];
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const orig = new WeakMap(), mine = new WeakMap(), aorig = new WeakMap();

  const tr = s => {
    const t = s.trim();
    if (!t) return null;
    if (Object.prototype.hasOwnProperty.call(D, t)) return s.replace(t, D[t]);
    for (const [re, f] of R) if (re.test(t)) return s.replace(t, t.replace(re, f));
    return null;
  };
  const skip = el => !el || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(el.tagName) || el.closest('[data-no-i18n]');

  function text(n) {
    if (skip(n.parentElement)) return;
    if (mine.has(n) && mine.get(n) !== n.data) { orig.delete(n); mine.delete(n); } // script changed it
    const o = orig.has(n) ? orig.get(n) : n.data;
    if (lang === 'ko') {
      const k = tr(o);
      if (k != null) { orig.set(n, o); if (n.data !== k) n.data = k; mine.set(n, k); }
    } else if (orig.has(n)) { if (n.data !== o) n.data = o; orig.delete(n); mine.delete(n); }
  }
  function attrs(el) {
    let m = aorig.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a);
      if (!m) { m = {}; aorig.set(el, m); }
      if (m[a] && m[a].set !== cur) delete m[a];
      const o = m[a] ? m[a].o : cur;
      if (lang === 'ko') { const k = tr(o); if (k != null) { m[a] = { o, set: k }; if (cur !== k) el.setAttribute(a, k); } }
      else if (m[a]) { el.setAttribute(a, o); delete m[a]; }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 || skip(root)) return;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n);
  }

  const css = document.createElement('style');
  css.textContent = '.mk-lang{display:inline-flex;border:2px solid #1d1a12;border-radius:999px;padding:2px;background:#fff;flex:none}' +
    '.mk-lang button{min-height:36px;min-width:44px;padding:0 10px;border:0;border-radius:999px;background:transparent;color:#1d1a12;font:700 14px "Noto Sans KR",system-ui,sans-serif;cursor:pointer}' +
    '.mk-lang button[aria-pressed=true]{background:#1d1a12;color:#fff}' +
    '.mk-lang button:focus-visible{outline:3px solid #1f4fd1;outline-offset:2px}' +
    'html[lang=ko] .ko,html[lang=ko] [data-en-only],html:not([lang=ko]) [data-ko-only]{display:none!important}';
  document.head.appendChild(css);

  function set(l) {
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (_) {}
    document.documentElement.lang = l;
    document.querySelectorAll('.mk-lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
    walk(document.body);
    document.title = l === 'ko' && D['@title'] ? D['@title'] : (D['@title_en'] || document.title);
    dispatchEvent(new CustomEvent('mk-lang', { detail: l }));
  }
  window.mkLang = () => lang;

  function boot() {
    D['@title_en'] = document.title;
    const host = document.querySelector('nav .in') || document.querySelector('nav') || document.body;
    const box = document.createElement('div');
    box.className = 'mk-lang'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Language');
    box.setAttribute('data-no-i18n', '');
    box.innerHTML = '<button type="button" data-l="en" lang="en">EN</button><button type="button" data-l="ko" lang="ko">한국어</button>';
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.l !== lang) set(b.dataset.l); });
    const slot = host.querySelector('[data-lang-slot]');
    slot ? slot.appendChild(box) : host.appendChild(box);
    new MutationObserver(recs => {
      if (lang !== 'ko' && !recs.some(r => r.type === 'characterData')) return;
      for (const r of recs) {
        if (r.type === 'childList') r.addedNodes.forEach(walk);
        else if (r.type === 'characterData') text(r.target);
        else if (r.type === 'attributes') attrs(r.target);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    set(lang);
  }
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', boot) : boot();
})();
