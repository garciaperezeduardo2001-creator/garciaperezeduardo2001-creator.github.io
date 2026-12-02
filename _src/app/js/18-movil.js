/* ==MOB11-START== */

/* ================= vista móvil: navegación inferior y tablas convertidas en tarjetas ================= */
const MB = (es, en) => LANG === 'en' ? en : es;
const MOB_MQ = matchMedia('(max-width: 640px)');
const isMob = () => MOB_MQ.matches;
(function mobileCss() {
  const css = `
@media (max-width: 640px) {
  .top { position: relative; top: auto; }
  #tabs, #newSessionBtn, #teamsBtn { display: none !important; }
  body { padding-bottom: calc(78px + env(safe-area-inset-bottom, 0px)); }
  .toast { bottom: calc(86px + env(safe-area-inset-bottom, 0px)) !important; }
    .chart text { font-size: 12px; }
  .tablewrap > table:not(.mc-src) th:first-child, .tablewrap > table:not(.mc-src) td:first-child { position: sticky; left: 0; background: var(--panel); z-index: 1; }
  .mnav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; display: grid; grid-template-columns: repeat(5, 1fr); align-items: end;
    background: var(--panel); border-top: 1px solid var(--line); padding: 6px 4px calc(6px + env(safe-area-inset-bottom, 0px)); box-shadow: 0 -4px 16px rgba(0,0,0,.06); }
  .mnav a, .mnav button { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 4px 0 2px; color: var(--ink-3); text-decoration: none; background: none; border: 0;
    font: 600 .7rem var(--body); letter-spacing: 0; cursor: pointer; min-height: 48px; justify-content: flex-end; }
  .mnav svg { width: 24px; height: 24px; }
  .mnav [aria-current="page"] { color: var(--accent); }
  .mnav .plus span.ic { width: 50px; height: 50px; border-radius: 50%; background: var(--accent); color: #fff; display: grid; place-items: center; margin-top: -22px; box-shadow: 0 4px 12px rgba(0,0,0,.22); border: 3px solid var(--panel); }
  .mnav .plus svg { width: 26px; height: 26px; }
  .mnav .plus[aria-current="page"] { color: var(--accent); }
}
@media (min-width: 641px) { .mnav, .msheet { display: none !important; } }
.msheet { position: fixed; inset: 0; z-index: 40; background: rgba(0,0,0,.38); display: flex; align-items: flex-end; }
.msheet[hidden] { display: none; }
.msheet .in { width: 100%; background: var(--panel); border-radius: 18px 18px 0 0; padding: 10px 14px calc(16px + env(safe-area-inset-bottom, 0px)); max-height: 80vh; overflow: auto; }
.msheet .grab { width: 40px; height: 5px; border-radius: 3px; background: var(--line); margin: 0 auto 10px; }
.msheet h3 { margin: 2px 4px 10px; }
.msheet .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.msheet .grid a { display: flex; align-items: center; gap: 10px; padding: 13px 12px; border-radius: 12px; background: var(--bg); color: var(--ink); text-decoration: none; font-weight: 600; font-size: .95rem; border: 1px solid var(--line); }
.msheet .grid a[aria-current="page"] { border-color: var(--accent); color: var(--accent); }
.msheet .grid svg { width: 20px; height: 20px; flex: none; color: var(--accent); }
/* tarjetas */
.mc-src { display: none !important; }
.mc-tools { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font-size: .85rem; color: var(--ink-3); }
.mc-tools select { flex: 1; min-width: 0; }
.mc-list { display: flex; flex-direction: column; gap: 10px; }
.mc-card { border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px 8px; background: var(--panel); }
.mc-card.mc-new { border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent); }
.mc-card.hi, .mc-card.sel { border-color: var(--accent); box-shadow: inset 3px 0 0 var(--accent); }
.mc-head { display: flex; align-items: center; gap: 8px; min-height: 28px; }
.mc-title { flex: 1; min-width: 0; font-weight: 700; font-size: 1rem; line-height: 1.25; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.mc-title .mc-sub { font-weight: 500; color: var(--ink-3); font-size: .85rem; }
.mc-badge { flex: none; font-weight: 700; font-size: .85rem; max-width: 45%; text-align: right; }
.mc-badge.pill { font-size: 1rem; font-weight: 760; font-stretch: 75%; padding: 3px 10px; font-variant-numeric: tabular-nums; }
.mc-act { flex: none; display: flex; gap: 6px; }
.mc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(66px, 1fr)); gap: 6px 10px; margin-top: 8px; }
.mc-f { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.mc-f[hidden] { display: none; }
.mc-l { font-size: .74rem; font-weight: 500; color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mc-v { font-size: .98rem; font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
.mc-v input, .mc-v select { width: 100%; min-width: 0; }
.mc-v input[type=checkbox], .mc-v input[type=radio] { width: auto; }
.mc-more { margin-top: 4px; }
.mc-more > summary { cursor: pointer; color: var(--accent); font-size: .85rem; font-weight: 600; padding: 4px 0; list-style: none; }
.mc-more > summary::-webkit-details-marker { display: none; }
.mc-more > summary::after { content: ' ▾'; }
.mc-more[open] > summary::after { content: ' ▴'; }
.mc-more .mc-grid { margin-top: 4px; }
.mc-card.cp { padding: 0; }
.mc-card.cp > details > summary { list-style: none; display: flex; align-items: center; gap: 10px; padding: 9px 12px; cursor: pointer; min-height: 52px; }
.mc-card.cp > details > summary::-webkit-details-marker { display: none; }
.mc-card.cp .mc-ttl { flex: 1; min-width: 0; }
.mc-card.cp .mc-title { font-size: .95rem; }
.mc-inl { display: flex; flex-wrap: wrap; gap: 2px 10px; margin-top: 2px; font-size: .8rem; color: var(--ink-3); }
.mc-inl b { color: var(--ink); font-weight: 700; }
.mc-inl span { white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; }
.mc-card.cp .chev { flex: none; color: var(--ink-3); transition: transform .15s; font-size: .8rem; }
.mc-card.cp details[open] .chev { transform: rotate(180deg); }
.mc-card.cp .mc-body { padding: 0 12px 10px; border-top: 1px dashed var(--line); }
.mc-list.cp { gap: 6px; }
.mc-days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-top: 10px; }
.mc-days div { text-align: center; background: var(--bg); border-radius: 8px; padding: 4px 0; font-size: .8rem; font-weight: 700; }
.mc-days small { display: block; font-size: .68rem; color: var(--ink-3); font-weight: 500; }
.mc-days div.z { color: var(--ink-3); font-weight: 500; }
/* registrar: tarjeta por jugador */
.rc-card { border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px 12px; background: var(--panel); }
.rc-card.done { border-color: color-mix(in srgb, var(--accent) 55%, var(--line)); }
.rc-head { display: flex; align-items: center; gap: 8px; }
.rc-head .rc-name { flex: 1; min-width: 0; font-weight: 700; }
.rc-head .rc-rin input { width: 58px; text-align: center; }
.rc-head .loadprev { font-weight: 700; color: var(--accent); min-width: 54px; text-align: right; }
.rc-pad { display: grid; grid-template-columns: repeat(11, minmax(0, 1fr)); gap: 3px; margin-top: 9px; }
.rc-pad button { height: 36px; border-radius: 9px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); font: 700 .9rem var(--body); padding: 0; cursor: pointer; }
.rc-pad button.on { background: var(--accent); border-color: var(--accent); color: #fff; }
.rc-row { display: flex; align-items: center; gap: 8px; margin-top: 9px; font-size: .82rem; color: var(--ink-3); flex-wrap: wrap; }
.rc-row[hidden] { display: none; }
.rc-row select { flex: 1; min-width: 0; }
.rc-well { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)) auto; gap: 6px; align-items: end; width: 100%; }
.rc-well label, .rc-fc label { display: flex; flex-direction: column; gap: 2px; font-size: .74rem; font-weight: 500; color: var(--ink-3); min-width: 0; }
.rc-well input, .rc-fc input { width: 100%; min-width: 0; text-align: center; }
.rc-well .loadprev { font-weight: 800; min-width: 30px; text-align: center; padding-bottom: 8px; }
.rc-well input::placeholder { font-size: .72rem; color: var(--ink-3); }
.rc-well input, .rc-fc input { width: 100% !important; max-width: none !important; padding-left: 2px !important; padding-right: 2px !important; }
.mc-v .pill, .mc-badge.pill { white-space: nowrap; }
.rc-fc { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; width: 100%; }
.rc-aus.off { display: none; }
`;
  document.head.append(h('style', { id: 'mobile-css' }, css));
})();

/* ---------- navegación inferior ---------- */
const MIC = {
  resumen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  carga: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  partidos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/></svg>',
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  item: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'
};
const svgEl = s => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstChild; };
function mobileNav() {
  let nav = document.getElementById('mnav');
  const view = (location.hash || '#resumen').slice(1).split(/[?&]/)[0] || 'resumen';
  const canNew = !$('#newSessionBtn')?.hidden;
  if (!nav) {
    const item = (href, ic, label, cls) => h('a', { href, class: cls || '', 'data-v': href.slice(1) }, h('span', { class: 'ic' }, svgEl(MIC[ic])), h('span', { class: 'lb' }, label));
    const more = h('button', { type: 'button', 'data-v': 'mas', 'aria-haspopup': 'dialog', onclick: openSheet }, h('span', { class: 'ic' }, svgEl(MIC.mas)), h('span', { class: 'lb' }, MB('Más', 'More')));
    nav = h('nav', { class: 'mnav', id: 'mnav', 'aria-label': MB('Navegación principal', 'Main navigation'), 'data-noi18n': '' },
      item('#resumen', 'resumen', MB('Inicio', 'Home')), item('#carga', 'carga', MB('Carga', 'Load')),
      item('#registrar', 'plus', MB('Registrar', 'Log'), 'plus'), item('#partidos', 'partidos', MB('Partidos', 'Matches')), more);
    document.body.append(nav);
  }
  const inBar = ['resumen', 'carga', 'registrar', 'partidos'];
  nav.querySelectorAll('[data-v]').forEach(a => {
    const v = a.dataset.v, cur = v === 'mas' ? !inBar.includes(view) : v === view;
    a.setAttribute('aria-current', cur ? 'page' : 'false');
  });
  const plus = nav.querySelector('.plus');
  plus.style.visibility = canNew ? '' : 'hidden';
  nav.style.gridTemplateColumns = '';
}
function openSheet() {
  let sh = document.getElementById('msheet');
  const view = (location.hash || '#resumen').slice(1) || 'resumen';
  const links = [...$$('#tabs a.tab')].filter(a => !a.hidden && !['#resumen', '#carga', '#partidos'].includes(a.getAttribute('href')));
  const teams = $('#teamsBtn');
  const close = () => { sh.hidden = true; };
  const grid = h('div', { class: 'grid' }, links.map(a => h('a', { href: a.getAttribute('href'), 'aria-current': a.getAttribute('href') === '#' + view ? 'page' : 'false', onclick: close }, svgEl(MIC.item), a.textContent.trim())),
    teams ? h('a', { href: '#equipos', 'aria-current': view === 'equipos' ? 'page' : 'false', onclick: close }, svgEl(MIC.item), teams.textContent.trim()) : null);
  const body = h('div', { class: 'in', role: 'dialog', 'aria-modal': 'true', 'aria-label': MB('Más secciones', 'More sections') }, h('div', { class: 'grab' }), h('h3', null, MB('Secciones', 'Sections')), grid,
    h('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)' }, h('span', { style: 'font-weight:600' }, MB('Tema', 'Theme')), themeSwitch()));
  if (!sh) { sh = h('div', { class: 'msheet', id: 'msheet', hidden: true }); sh.addEventListener('click', e => { if (e.target === sh) close(); }); document.body.append(sh); addEventListener('keydown', e => { if (e.key === 'Escape' && !sh.hidden) close(); }); }
  sh.replaceChildren(body); sh.hidden = false;
  grid.querySelector('a')?.focus();
}

/* ---------- tablas → tarjetas ---------- */
const MC_SPECS = [
  // [nº columnas, cabeceras posibles de la 1ª columna, spec]
  { n: 12, first: ['jugador', 'player'], has: 'acwr', spec: { compact: true, title: [0], badge: 4, zone: 6, main: [2, 3, 9], more: [1, 7, 10, 8, 11, 6] } },            // carga semanal
  { n: 14, first: ['semana', 'week'], spec: { title: [0], badge: 11, zone: 12, days: [1, 7], main: [8, 13, 9], more: [10, 12] } },     // jugador: semana a semana
  { n: 7, first: ['j', 'r'], spec: { compact: true, title: [0, 1], badge: 2, main: [4, 5, 6], more: [3] } },                                                  // jugador: partidos
  { n: 5, first: ['jugador', 'player'], has: 'acwr', spec: { compact: true, title: [0], badge: 4, main: [1, 3], more: [2] } },                                // resumen: semana
  { n: 24, first: ['jugador', 'player'], spec: { compact: true, title: [0, 1], main: [5, 7, 8], more: [4, 2, 3, 6, 17, 18, 23], sort: true } },                            // estadísticas
  { n: 13, first: ['fecha', 'date'], spec: { compact: true, title: [0, 1], badge: 3, act: [12], main: [7, 10], more: [5, 6, 2, 4, 8, 9, 11] } },        // sesiones
  { n: 13, first: ['dorsal', 'no.'], spec: { form: true, title: [0, 1], tail: [12], main: [3, 4], more: [2, 5, 6, 7, 8, 9, 10, 11] } },  // plantilla (Eliminar, dentro de «Más campos» para no pulsarlo sin querer)
  { n: 6, first: ['día', 'day'], spec: { title: [0], badge: 1, main: [2, 3, 4], more: [5] } }                                          // planificación
];
const MC_SKIP_FIRST = ['#', 'local', 'home'];
function mcHeads(t) { const r = t.tHead && t.tHead.rows[t.tHead.rows.length - 1]; return r ? [...r.cells].map(c => c.textContent.replace(/[↓↑]/g, '').trim()) : []; }
function mcSpecFor(t, heads) {
  const f = (heads[0] || '').toLowerCase(), n = heads.length;
  if (MC_SKIP_FIRST.includes(f)) return null;
  // acta del partido: entrada y salida siempre a la vista
  if (t.dataset.mcspec === 'proj') return { compact: true, title: [0, 5], badge: 4, main: [1, 2, 3], more: [] };
  if (t.dataset.mcspec === 'acta') return n >= 13
    ? { form: true, title: [0], main: [1, 2, 3, 4, 7, 8], more: [5, 6, 9, 10, 11, 12] }
    : { form: true, title: [0], main: [1, 2, 3, 4, 5], more: [6, 7, 8, 9] };
  for (const s of MC_SPECS) if (s.n === n && s.first.includes(f) && (!s.has || heads.some(x => x.toLowerCase() === s.has))) return s.spec;
  // matriz (p. ej. titularidades por demarcación): se deja como tabla
  if (n >= 6 && heads.slice(1).every(x => x.length <= 4)) return null;
  const wrap = t.parentElement;
  if (n >= 6 && wrap && t.scrollWidth > wrap.clientWidth + 40) {
    const rest = [...Array(n).keys()].slice(1);
    // en formularios no se esconden campos: se muestran hasta 6 a la vista
    if (t.querySelector('tbody input, tbody select')) return { form: true, title: [0], main: rest.slice(0, 6), more: rest.slice(6) };
    return { title: [0], main: rest.slice(0, 3), more: rest.slice(3) };
  }
  return null;
}
const mcMove = (cell, into) => { if (!cell) return into; while (cell.firstChild) into.append(cell.firstChild); return into; };
// En el móvil el contenido de cada fila se mueve a su tarjeta. El código que busca campos dentro de la fila
// (tr.querySelector…) los sigue encontrando: si la fila ya no los tiene, se buscan en su tarjeta.
(function () {
  const qs = Element.prototype.querySelector, qsa = Element.prototype.querySelectorAll;
  Element.prototype.querySelector = function (s) { const r = qs.call(this, s); return r || !this._mcCard ? r : qs.call(this._mcCard, s); };
  Element.prototype.querySelectorAll = function (s) { const r = qsa.call(this, s); return r.length || !this._mcCard ? r : qsa.call(this._mcCard, s); };
})();
const mcEmpty = cell => !cell || (!cell.querySelector('input,select,button,textarea,svg,img') && !cell.textContent.trim());
function mcField(cell, label) {
  const f = h('div', { class: 'mc-f' + (cell && cell.className ? ' ' + cell.className : '') }, h('span', { class: 'mc-l' }, label), mcMove(cell, h('span', { class: 'mc-v' })));
  if (cell && cell.hidden) f.hidden = true;
  return f;
}
function mcCardify(t, spec, heads) {
  const rows = [...(t.tBodies[0] ? t.tBodies[0].rows : [])];
  if (!rows.length) return;
  if (rows.some(r => [...r.cells].some(c => c.colSpan > 1))) return; // filas especiales: se deja como tabla
  const list = h('div', { class: 'mc-list' });
  const used = new Set([...(spec.title || []), spec.badge, ...(spec.act || []), ...(spec.tail || []), ...(spec.main || []), ...(spec.more || [])].filter(x => x != null));
  if (spec.days) for (let k = spec.days[0]; k <= spec.days[1]; k++) used.add(k);
  const extra = heads.map((_, k) => k).filter(k => !used.has(k));
  // cada fila es una tarjeta; se guarda cómo hacerla para las filas que se añadan después (p. ej., «+ Añadir jugador»)
  const mk = r => {
    const c = [...r.cells];
    const title = h('div', { class: 'mc-title' });
    (spec.title || [0]).forEach((k, i) => { if (!c[k]) return; const s = mcMove(c[k], h('span', { class: i ? 'mc-sub' : '' })); if (s.textContent.trim() || s.querySelector('input,select')) title.append(s); });
    const head = h('div', { class: 'mc-head' }, title);
    if (spec.badge != null && c[spec.badge] && !mcEmpty(c[spec.badge])) {
      const b = mcMove(c[spec.badge], h('span', { class: 'mc-badge' }));
      const z = spec.zone != null && c[spec.zone] && c[spec.zone].querySelector('[class*="z-"]');
      const zc = z && [...z.classList].find(x => /^z-/.test(x));
      if (zc && !b.querySelector('.pill')) b.classList.add('pill', zc);
      head.append(b);
    }
    if (spec.act) { const a = h('div', { class: 'mc-act' }); spec.act.forEach(k => mcMove(c[k], a)); if (a.childNodes.length) head.append(a); }
    if (spec.compact) {
      const inl = h('div', { class: 'mc-inl' });
      (spec.main || []).forEach(k => { if (!c[k] || mcEmpty(c[k])) return; inl.append(h('span', null, heads[k] + ' ', mcMove(c[k], h('b')))); });
      const ttl = h('div', { class: 'mc-ttl' }, title, inl.childNodes.length ? inl : null);
      head.replaceChildren(...[ttl, ...[...head.childNodes].filter(x => x !== title)]);
      const rest = [...(spec.more || []), ...extra].filter(k => c[k] && !mcEmpty(c[k]) && heads[k]);
      const card = h('div', { class: 'mc-card cp ' + (r.className || '') });
      if (rest.length) {
        const mg = h('div', { class: 'mc-grid' }); rest.forEach(k => mg.append(mcField(c[k], heads[k])));
        const sum = h('summary', null, ...head.childNodes, h('span', { class: 'chev', 'aria-hidden': 'true' }, '▾'));
        card.append(h('details', null, sum, h('div', { class: 'mc-body' }, mg)));
      } else { head.style.padding = '9px 12px'; card.append(head); }
      card._row = r; r._mcCard = card; r.dataset.mcd = '1';
      return card;
    }
    const card = h('div', { class: 'mc-card ' + (r.className || '') }, head);
    if (r.title) card.title = r.title;
    if (spec.days) {
      const d = h('div', { class: 'mc-days' });
      for (let k = spec.days[0]; k <= spec.days[1]; k++) {
        const txt = (c[k] ? c[k].textContent.trim() : '') || '·';
        d.append(h('div', { class: txt === '·' || txt === '—' ? 'z' : '' }, h('small', null, heads[k]), txt));
      }
      card.append(d);
    }
    const g = h('div', { class: 'mc-grid' }); (spec.main || []).forEach(k => { if (c[k]) g.append(mcField(c[k], heads[k])); });
    if (g.childNodes.length) card.append(g);
    const moreIdx = [...(spec.more || []), ...extra].filter(k => c[k] && !mcEmpty(c[k]) && heads[k]);
    if (moreIdx.length) {
      const mg = h('div', { class: 'mc-grid' }); moreIdx.forEach(k => mg.append(mcField(c[k], heads[k])));
      const tl = (spec.tail || []).filter(k => c[k] && !mcEmpty(c[k])).map(k => mcMove(c[k], h('div', { class: 'mc-tail' })));
      card.append(h('details', { class: 'mc-more' }, h('summary', null, spec.form ? MB('Más campos', 'More fields') : MB('Más datos', 'More data')), mg, ...tl));
    }
    card._row = r; r._mcCard = card; r.dataset.mcd = '1';
    return card;
  };
  rows.forEach(r => list.append(mk(r)));
  t._mc = { mk, list };
  if (spec.compact) list.classList.add('cp');
  const tools = spec.sort ? mcSortTools(t, heads) : null;
  t.classList.add('mc-src');
  const anchor = t.parentElement && t.parentElement.classList.contains('tablewrap') ? t.parentElement : t;
  anchor.after(...[tools, list].filter(Boolean));
  if (anchor !== t) anchor.classList.add('mc-src');
}
function mcSortTools(t, heads) {
  const ths = [...t.tHead.rows[t.tHead.rows.length - 1].cells];
  const btns = ths.map(th => th.querySelector('button'));
  if (!btns.some(Boolean)) return null;
  const cur = ths.findIndex(th => /[↓↑]/.test(th.textContent));
  const sel = h('select', { 'aria-label': MB('Ordenar por', 'Sort by') }, heads.map((x, k) => btns[k] ? h('option', { value: k, selected: k === cur }, x) : null));
  sel.addEventListener('change', () => { const b = btns[+sel.value]; if (b) b.click(); });
  return h('div', { class: 'mc-tools' }, h('span', null, MB('Ordenar por', 'Sort by')), sel);
}
/* registrar sesión: una tarjeta por jugador con botones de RPE */
function mcRegistrar(t, heads) {
  const rows = [...t.tBodies[0].rows];
  const list = h('div', { class: 'mc-list' });
  rows.forEach(r => {
    const c = [...r.cells];
    const rin = c[1].querySelector('input'), prev = c[1].querySelector('.loadprev');
    if (!rin) return;
    const pad = h('div', { class: 'rc-pad', role: 'group', 'aria-label': 'RPE' });
    for (let v = 0; v <= 10; v++) pad.append(h('button', { type: 'button', 'data-v': v, 'aria-label': 'RPE ' + v, onclick: () => {
      rin.value = String(+rin.value === v && rin.value !== '' ? '' : v); rin.dispatchEvent(new Event('input', { bubbles: true })); mcSyncPads();
    } }, v));
    const ausSel = c[2] && c[2].querySelector('select');
    const ausRow = h('div', { class: 'rc-row rc-aus ' + (c[2].className || '') }, h('span', null, heads[2]), ausSel);
    const wellCells = c.filter(x => x.classList.contains('wellcol'));
    const well = h('div', { class: 'rc-row wellcol' }, h('div', { class: 'rc-well' }, wellCells.map((x, i) => {
      const inp = x.querySelector('input'); const k = c.indexOf(x);
      if (inp) { inp.placeholder = heads[k].split(/[\s.]/)[0]; return h('label', null, inp); }
      return mcMove(x, h('div', { class: 'loadprev', title: heads[k] }));
    })));
    well.hidden = wellCells.length ? wellCells[0].hidden : true;
    const fcCells = c.filter(x => x.classList.contains('fccol'));
    const fc = h('div', { class: 'rc-row fccol' }, h('div', { class: 'rc-fc' }, fcCells.map(x => h('label', null, heads[c.indexOf(x)], x.querySelector('input')))));
    fc.hidden = fcCells.length ? fcCells[0].hidden : true;
    const card = h('div', { class: 'rc-card', 'data-rin': rin.id },
      h('div', { class: 'rc-head' }, mcMove(c[0], h('div', { class: 'rc-name' })), h('div', { class: 'rc-rin' }, rin), prev), pad, ausRow, well, fc);
    list.append(card);
  });
  t.classList.add('mc-src');
  const anchor = t.parentElement.classList.contains('tablewrap') ? t.parentElement : t;
  anchor.after(list); if (anchor !== t) anchor.classList.add('mc-src');
  mcSyncPads();
}
function mcSyncPads() {
  $$('.rc-card').forEach(card => {
    const rin = document.getElementById(card.dataset.rin); if (!rin) return;
    const v = rin.value === '' ? null : +rin.value;
    card.querySelectorAll('.rc-pad button').forEach(b => b.classList.toggle('on', v != null && +b.dataset.v === v));
    card.classList.toggle('done', v != null);
    const aus = card.querySelector('.rc-aus'); if (aus) aus.classList.toggle('off', v != null);
  });
}
let mcRaf = 0;
function mobileAdapt() {
  mcRaf = 0;
  if (!isMob()) return;
  mobileNav();
  $$('#main table').forEach(t => {
    if (t.dataset.mc) {
      // filas nuevas o quitadas después de pasar la tabla a tarjetas
      if (t._mc && t.tBodies[0]) {
        [...t._mc.list.children].forEach(cd => { if (cd._row && !cd._row.isConnected) cd.remove(); });
        [...t.tBodies[0].rows].filter(r => !r.dataset.mcd && r.cells.length > 1 && ![...r.cells].some(x => x.colSpan > 1)).forEach(r => {
          r.dataset.mcd = '1'; const cd = t._mc.mk(r); if (!cd) return; t._mc.list.append(cd);
          if (r.dataset.new) { cd.classList.add('mc-new'); cd.scrollIntoView({ block: 'center', behavior: 'smooth' }); const f = cd.querySelector('input[type=text]:not([data-num])') || cd.querySelector('input'); if (f) setTimeout(() => f.focus(), 250); }
        });
      }
      return;
    }
    t.dataset.mc = '1';
    if (t.closest('[data-nomc]')) return;
    const heads = mcHeads(t); if (!heads.length || !t.tBodies[0]) return;
    try {
      if (t.querySelector('tbody input[id^="r-"]')) return mcRegistrar(t, heads);
      const spec = mcSpecFor(t, heads); if (spec) mcCardify(t, spec, heads);
    } catch (e) { console.error('mobile', e); t.classList.remove('mc-src'); }
  });
}
const mcSchedule = () => { if (!mcRaf) mcRaf = requestAnimationFrame(mobileAdapt); };
new MutationObserver(mcSchedule).observe(document.getElementById('main'), { childList: true, subtree: true });
addEventListener('hashchange', () => setTimeout(() => isMob() && mobileNav(), 0));
MOB_MQ.addEventListener('change', () => { if (typeof route === 'function') { const keep = []; document.querySelectorAll('#main input[id], #main select[id], #main textarea[id]').forEach(el => { if (el.type !== 'file') keep.push([el.id, el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value]); }); route(); keep.forEach(([id, v]) => { const el = document.getElementById(id); if (!el) return; if (typeof v === 'boolean') { if (el.checked !== v) { el.checked = v; el.dispatchEvent(new Event('change', { bubbles: true })); } } else if (el.value !== v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } }); } if (!isMob()) { const n = document.getElementById('mnav'); if (n) n.remove(); } else mobileNav(); });
// los botones de «Aplicar», pegar respuestas, etc. cambian valores sin avisar: se resincronizan los botones de RPE
document.addEventListener('click', () => { if (isMob() && document.querySelector('.rc-card')) setTimeout(mcSyncPads, 0); }, true);
document.addEventListener('input', e => { if (isMob() && e.target && /^r-/.test(e.target.id || '')) mcSyncPads(); }, true);
// mostrar/ocultar bienestar y pulsómetro también en las tarjetas
document.addEventListener('change', e => {
  if (!isMob() || !e.target || !['s-showwell'].includes(e.target.id) && !(e.target.closest && e.target.closest('label') && /Pulsómetro|Heart rate|FC|HR/.test(e.target.closest('label').textContent))) return;
  setTimeout(() => {
    const showW = $('#s-showwell')?.checked;
    const fcLbl = [...$$('label')].find(l => /Pulsómetro|Heart rate/.test(l.textContent)); const showF = fcLbl && fcLbl.querySelector('input')?.checked;
    $$('.rc-row.wellcol').forEach(x => x.hidden = !showW); $$('.rc-row.fccol').forEach(x => x.hidden = !showF);
  }, 0);
}, true);
mcSchedule();

/* ==MOB11-END== */
