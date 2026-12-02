/* ==F19-START== */

/* ================= escudos de los equipos rivales ================= */
const CL = (es, en) => LANG === 'en' ? en : es;
const rcKey = name => adNorm(shortRival(name || '')).replace(/[^a-z0-9 ]/g, '').trim();
function rivalCrests() { try { return ((store.cache.config.get('main') || {}).crests) || {}; } catch (_) { return {}; } }
function rivalCrest(name) { const k = rcKey(name); return k ? rivalCrests()[k] || null : null; }
function rivalNames(M) {
  const us = adNorm(M.cfg.team), seen = new Map();
  [...M.matches.map(m => m.rival), ...(M.table || []).filter(r => !r.us).map(r => r.t)].forEach(n => {
    if (!n || adNorm(n) === us) return; const k = rcKey(n); if (k && !seen.has(k)) seen.set(k, n);
  });
  return [...seen.values()].sort((a, b) => shortRival(a).localeCompare(shortRival(b), 'es'));
}
function crestFileToData(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const S = 128, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
      const ctx = cv.getContext('2d'), r = Math.min(S / im.width, S / im.height), w = im.width * r, hh = im.height * r;
      ctx.drawImage(im, (S - w) / 2, (S - hh) / 2, w, hh); URL.revokeObjectURL(url);
      let d = cv.toDataURL('image/webp', .9); if (!/^data:image\/webp/.test(d)) d = cv.toDataURL('image/png');
      res(d);
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    im.src = url;
  });
}
async function saveRivalCrest(name, data) {
  const c = { ...(store.cache.config.get('main') || {}) }, cr = { ...(c.crests || {}) }, k = rcKey(name);
  if (data) cr[k] = data; else delete cr[k];
  await writeDoc('config', 'main', { ...c, crests: cr });
}
function pickRivalCrest(name) {
  const inp = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
  inp.addEventListener('change', async () => {
    const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
    try { await saveRivalCrest(name, await crestFileToData(f)); toast(CL(`Escudo de ${shortRival(name)} guardado`, `${shortRival(name)} crest saved`)); route(); }
    catch (e) { console.error(e); toast(CL('No se pudo leer la imagen', 'Could not read the image'), true); }
  });
  document.body.append(inp); inp.click();
}
// el círculo con iniciales pasa a ser el escudo si lo hay; si no, se puede tocar para subirlo
const crestEl0 = crestEl;
crestEl = function (us, rival, size) {
  if (us) return crestEl0(us, rival, size);
  const src = rivalCrest(rival);
  const el = src ? h('img', { class: 'md-crest md-rimg', src, alt: '', width: size, height: size }) : crestEl0(false, rival, size);
  if (canEdit() && !store.fromSnap) {
    return h('button', { type: 'button', class: 'md-crest-btn', title: src ? CL('Cambiar escudo', 'Change crest') : CL('Añadir escudo', 'Add crest'), 'aria-label': (src ? CL('Cambiar escudo de ', 'Change crest of ') : CL('Añadir escudo de ', 'Add crest of ')) + shortRival(rival), onclick: () => pickRivalCrest(rival) },
      el, src ? null : h('span', { class: 'md-plus', 'aria-hidden': 'true' }, '+'));
  }
  return el;
};
// escudos pequeños junto al nombre de los rivales en tablas, marcadores y racha
function crestDecorate() {
  const M = MODEL; if (!M) return;
  const cr = rivalCrests(); if (!Object.keys(cr).length) return;
  const byKey = k => cr[k];
  $$('#main td, #main .scoreboard .team, #main .rs-r, #main .chip .muted').forEach(el => {
    if (el.querySelector('.rcrest, input, select, button, img') || el.children.length > 2) return;
    const txt = (el.classList.contains('rs-r') ? el.lastChild && el.lastChild.textContent : el.textContent || '').replace(/\s*\((F|A)\)\s*$/, '').trim();
    if (!txt || txt.length > 60) return;
    let src = byKey(rcKey(txt));
    if (!src && adNorm(txt) === adNorm(M.cfg.team) && el.tagName === 'TD') { const c = document.querySelector('.crest'); src = c && c.src; }
    if (!src) return;
    const big = el.classList.contains('team');
    el.prepend(h('img', { class: 'rcrest' + (big ? ' big' : ''), src, alt: '' }));
  });
}
let crT = 0;
new MutationObserver(() => { clearTimeout(crT); crT = setTimeout(crestDecorate, 40); }).observe(document.getElementById('main'), { childList: true, subtree: true });
function rivalCrestsPanel() {
  const M = MODEL; if (!M || !canEdit()) return null;
  const names = rivalNames(M);
  const box = h('div', { class: 'rc-list' });
  if (!names.length) box.append(emptyBox('shield', CL('Aún no hay rivales', 'No opponents yet'), CL('Aparecerán cuando añadas jornadas o la clasificación.', 'They appear once you add rounds or the league table.'), null, { small: true }));
  names.forEach(n => {
    const src = rivalCrest(n);
    box.append(h('div', { class: 'rc-row' },
      src ? h('img', { class: 'rc-img', src, alt: '' }) : (() => { const g = crestEl0(false, n, 36); g.classList.add('rc-img'); return g; })(),
      h('span', { class: 'rc-n' }, n),
      h('button', { class: 'btn sm' + (src ? '' : ' primary'), type: 'button', onclick: () => pickRivalCrest(n) }, src ? CL('Cambiar', 'Change') : CL('Subir escudo', 'Upload crest')),
      src ? h('button', { class: 'btn sm', type: 'button', 'aria-label': CL('Quitar escudo de ', 'Remove crest of ') + n, onclick: async () => { await saveRivalCrest(n, null); route(); } }, CL('Quitar', 'Remove')) : null));
  });
  const done = names.filter(n => rivalCrest(n)).length;
  return h('div', { class: 'panel section-gap', id: 'escudos', 'data-noi18n': '' }, h('h3', null, CL('Escudos de los rivales', 'Opponent crests')),
    h('div', { class: 'sub', style: 'margin:-6px 0 12px' }, CL(`Sube una imagen del escudo de cada rival (sirve una captura o una foto). Se usan en Inicio, Partidos, Clasificación y en las imágenes para WhatsApp. Llevas ${done} de ${names.length}.`,
      `Upload a crest image for each opponent (a screenshot or photo works). They appear on Home, Matches, Table and in the WhatsApp images. ${done} of ${names.length} done.`)),
    box);
}
(function css() {
  document.head.append(h('style', { id: 'f19-css' }, `
.md-crest-btn { position: relative; padding: 0; border: 0; background: none; cursor: pointer; border-radius: 50%; display: inline-grid; }
.md-crest-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.md-plus { position: absolute; right: -4px; bottom: -4px; width: 22px; height: 22px; border-radius: 50%; background: var(--panel); color: var(--accent); border: 1.5px solid var(--accent); display: grid; place-items: center; font-weight: 800; font-size: 15px; line-height: 1; }
.md-rimg { border-radius: 0; object-fit: contain; }
.rcrest { width: 20px; height: 20px; object-fit: contain; vertical-align: -5px; margin-right: 6px; }
.rcrest.big { width: 34px; height: 34px; vertical-align: -9px; margin-right: 8px; }
.rs-r .rcrest { width: 14px; height: 14px; vertical-align: -3px; margin-right: 3px; }
.rc-list { display: flex; flex-direction: column; gap: 6px; }
.rc-row { display: flex; align-items: center; gap: 10px; padding: 6px 4px; border-top: 1px solid var(--line-2); }
.rc-row:first-child { border-top: 0; }
.rc-img { width: 36px; height: 36px; flex: none; object-fit: contain; display: grid; place-items: center; border-radius: 50%; color: #fff; font: 800 .8rem var(--display); }
img.rc-img { border-radius: 0; }
.rc-row .md-crest.rc-img { width: 36px; height: 36px; background: none; }
.rc-n { flex: 1; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`));
})();

/* ==F19-END== */
