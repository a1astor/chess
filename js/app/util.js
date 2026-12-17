/* Мелкие помощники интерфейса: DOM, тосты, модальные окна, иконки фигур. */
(function (root) {
  'use strict';
  const LC = root.LC;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      e.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return e;
  }

  function toast(msg, kind, ms) {
    const box = $('#toasts');
    if (!box) return;
    const t = el('div', { class: 'toast ' + (kind || '') }, msg);
    box.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms || 2600);
  }

  /** Модальное окно. actions: [{label, value, primary, danger}]. Возвращает Promise<value|null>. */
  function modal(opts) {
    return new Promise(resolve => {
      const m = $('#modal');
      const box = $('.modal-box', m);
      box.innerHTML = '';
      const close = v => { m.classList.add('hidden'); document.removeEventListener('keydown', onKey); resolve(v); };
      const onKey = e => { if (e.key === 'Escape') close(null); if (e.key === 'Enter' && opts.enterValue !== undefined && e.target.tagName !== 'TEXTAREA') close(typeof opts.enterValue === 'function' ? opts.enterValue() : opts.enterValue); };
      box.appendChild(el('h3', null, opts.title || ''));
      const body = el('div', { class: 'modal-body' });
      if (typeof opts.body === 'string') body.innerHTML = opts.body;
      else if (opts.body) body.appendChild(opts.body);
      box.appendChild(body);
      const act = el('div', { class: 'modal-actions' });
      (opts.actions || [{ label: 'OK', value: true, primary: true }]).forEach(a => {
        act.appendChild(el('button', {
          class: 'btn' + (a.primary ? ' primary' : '') + (a.danger ? ' danger' : ''),
          onclick: () => close(typeof a.value === 'function' ? a.value() : a.value)
        }, a.label));
      });
      box.appendChild(act);
      m.classList.remove('hidden');
      m.onclick = e => { if (e.target === m) close(null); };
      document.addEventListener('keydown', onKey);
      const first = $('input, textarea, select', body);
      if (first) setTimeout(() => first.focus(), 30);
    });
  }

  function confirmBox(title, text, okLabel) {
    return modal({ title, body: el('p', null, text), actions: [{ label: LC.t('ui.cancel'), value: false }, { label: okLabel || LC.t('ui.yes'), value: true, danger: true }] });
  }

  /** Иконка фигуры текущего набора (canvas). */
  function pieceIcon(type, color, px) {
    const dpr = root.devicePixelRatio || 1;
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(px * dpr);
    c.style.width = c.style.height = px + 'px';
    c.className = 'picon';
    c.getContext('2d').drawImage(LC.Sets.image(LC.Sets.current(), color, type, px * dpr), 0, 0);
    return c;
  }

  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const a = el('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsText(file);
    });
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const today = () => { const d = new Date(); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** Запись для базы из объекта партии. */
  function recordFromGame(g, source) {
    const h = g.headers || {};
    const name = LC.Book.nameAt(g);
    return {
      white: h.White || '?', black: h.Black || '?',
      result: LC.PGN.resultOf(g),
      date: h.Date || '', event: h.Event || '', site: h.Site || '',
      eco: h.ECO || (name && name.eco ? name.eco.split(/[–\s/]/)[0] : ''),
      opening: h.Opening || (name ? name.name : ''),
      plies: g.ply,
      pgn: LC.PGN.write(g),
      source: source || 'import',
      added: Date.now()
    };
  }

  LC.UI = { $, $$, el, toast, modal, confirmBox, pieceIcon, download, readFile, sleep, today, esc, recordFromGame };
})(typeof window !== 'undefined' ? window : globalThis);
