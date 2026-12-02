/* ==F26-START== */

/* ================= «Hoy» y alertas como desplegables en la cabecera ================= */
const TB = (es, en) => LANG === 'en' ? en : es;
const tbSvg = d => { const s0 = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s0.setAttribute('viewBox', '0 0 24 24'); s0.setAttribute('aria-hidden', 'true'); s0.innerHTML = d; return s0; };
const ICON_BELL = '<path d="M6 9a6 6 0 1 1 12 0c0 4.5 1.6 6.4 2.3 7.1.3.3.1.9-.4.9H4.1c-.5 0-.7-.6-.4-.9C4.4 15.4 6 13.5 6 9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.8 20a2.4 2.4 0 0 0 4.4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
const ICON_CAL = '<rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15" r="1.8" fill="currentColor"/>';
let tbOpen = null;
function tbClose() { const d = document.getElementById('tbDrop'); if (d) d.remove(); tbOpen = null; document.querySelectorAll('.tb-btn').forEach(b => b.setAttribute('aria-expanded', 'false')); }
function alertGroups(M) {
  const g = new Map();
  (M.alerts || []).forEach(a => { if (!g.has(a.t)) g.set(a.t, { t: a.t, sev: a.sev, items: [] }); const x = g.get(a.t); x.items.push(a); x.sev = Math.max(x.sev, a.sev); });
  return [...g.values()].sort((a, b) => b.sev - a.sev || b.items.length - a.items.length);
}
function alertsDrop(M) {
  const groups = alertGroups(M), w = Math.max(1, ...M.sessions.map(s => s.week), 1);
  const goP = a => { tbClose(); UI.player = a.p.name; if (location.hash === '#jugador') route(); else location.hash = 'jugador'; scrollTo(0, 0); };
  const names = xs => { const ns = [...new Set(xs.map(a => a.p.name))]; return ns.length <= 3 ? ns.join(', ') : ns.slice(0, 3).join(', ') + TB(` y ${ns.length - 3} más`, ` and ${ns.length - 3} more`); };
  const box = h('div', { class: 'tb-al', 'data-noi18n': '' },
    h('div', { class: 'tb-dh' }, h('b', null, TB('Alertas', 'Alerts')), h('span', { class: 'sub' }, TB('Semana ', 'Week ') + w), groups.length ? h('span', { class: 'pill tb-n' }, (M.alerts || []).length + TB(' en total', ' total')) : null),
    groups.length ? h('div', { class: 'tb-alist' }, groups.map(g => {
      const d = h('details', { class: 'tb-g' },
        h('summary', null, h('span', { class: 'tb-sev s' + g.sev, 'aria-hidden': 'true' }),
          h('span', { class: 'tb-at' }, h('b', null, g.t), h('small', null, names(g.items))),
          h('span', { class: 'pill ' + SEVCLS[g.sev] + ' tb-cnt' }, g.items.length), h('span', { class: 'tb-chev', 'aria-hidden': 'true' })),
        h('div', { class: 'tb-gl' }, g.items.map(a => h('button', { type: 'button', class: 'tb-ai', onclick: () => goP(a) },
          typeof miniShirt === 'function' ? miniShirt(a.p.dorsal ?? '', a.p.pos === 'POR', 22) : null,
          h('span', { class: 'tb-at' }, h('b', null, a.p.name), h('small', null, a.d)), h('span', { class: 'tb-go', 'aria-hidden': 'true' }, '›')))));
      if (groups.length === 1) d.open = true;
      return d;
    }))
      : emptyBox('shield', TB('Sin alertas esta semana', 'No alerts this week'), null, null, { small: true }),
    h('div', { class: 'note', style: 'margin-top:8px' }, TB(`Criterios: ACWR > ${fmt1(M.cfg.opt)}, subida > 15 %, monotonía > ${fmt1(M.cfg.mono)}, a 1 amarilla del ciclo, ${M.cfg.missStreak}+ entrenos seguidos sin registrar y lesiones abiertas.`,
      `Criteria: ACWR > ${fmt1(M.cfg.opt)}, rise > 15 %, monotony > ${fmt1(M.cfg.mono)}, 1 yellow from suspension, ${M.cfg.missStreak}+ sessions in a row missing and open injuries.`)));
  return box;
}
function tbRender(which) {
  const M = MODEL; if (!M) return;
  const old = document.getElementById('tbDrop'); if (old) old.remove();
  const hd = document.querySelector('header.top');
  const body = which === 'hoy' ? (todayCard(M) || h('div', { class: 'muted' }, TB('Nada para hoy.', 'Nothing for today.'))) : alertsDrop(M);
  const d = h('div', { id: 'tbDrop', class: 'tb-drop ' + which, role: 'dialog', 'aria-label': which === 'hoy' ? TB('Hoy', 'Today') : TB('Alertas', 'Alerts') }, body);
  d.style.top = (hd ? hd.getBoundingClientRect().bottom : 60) + 6 + 'px';
  // cualquier acción dentro cierra el desplegable
  d.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('.nt-add')) setTimeout(tbClose, 0); });
  document.body.append(d);
  tbOpen = which;
  document.querySelectorAll('.tb-btn').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.w === which)));
}
function tbToggle(which) { if (tbOpen === which) tbClose(); else tbRender(which); }
function tbBadges() {
  const M = MODEL, hb = document.getElementById('tbHoy'), ab = document.getElementById('tbBell'); if (!hb || !ab) return;
  const show = !!M && (M.players || []).length > 0;
  hb.hidden = !show || !canEdit() || store.fromSnap; ab.hidden = !show;
  if (!show) return;
  let pend = 0; try { pend = pendingDays(M).length + overdueInj(M).length; } catch (_) {}
  const al = alertGroups(M), top = al.reduce((m, a) => Math.max(m, a.sev), 0);
  const set = (b, n, cls) => { const s0 = b.querySelector('.tb-badge'); s0.textContent = n > 99 ? '99+' : n; s0.hidden = !n; s0.className = 'tb-badge ' + cls; };
  set(hb, pend, 'warn'); set(ab, al.length, top >= 3 ? 'bad' : top === 2 ? 'warn' : 'low');
  hb.title = pend ? TB(`Hoy · ${pend} pendiente${pend > 1 ? 's' : ''}`, `Today · ${pend} to do`) : TB('Hoy', 'Today');
  ab.title = al.length ? TB(`${al.length} tipo${al.length > 1 ? 's' : ''} de alerta`, `${al.length} alert type${al.length > 1 ? 's' : ''}`) : TB('Sin alertas', 'No alerts');
  ab.setAttribute('aria-label', ab.title); hb.setAttribute('aria-label', hb.title);
  if (tbOpen && document.getElementById('tbDrop') && !document.getElementById('tbDrop').contains(document.activeElement)) tbRender(tbOpen);
}
(function mountTop() {
  const ps = document.getElementById('psBtn'), brand = document.querySelector('header.top .brand'); if (!brand || document.getElementById('tbBell')) return;
  const mk = (id, w, icon, label) => h('button', { id, class: 'tb-btn' + (label ? ' wide' : ''), type: 'button', 'data-w': w, 'aria-haspopup': 'dialog', 'aria-expanded': 'false', hidden: true, onclick: e => { e.stopPropagation(); tbToggle(w); } },
    tbSvg(icon), label ? h('span', { class: 'tb-l' }, label) : null, h('span', { class: 'tb-badge', hidden: true }));
  const hoy = mk('tbHoy', 'hoy', ICON_CAL, TB('Hoy', 'Today')), bell = mk('tbBell', 'al', ICON_BELL, null);
  const wrap = h('span', { class: 'tb-wrap' }, hoy, bell);
  if (ps) ps.before(wrap); else brand.append(wrap);
  document.addEventListener('click', e => { if (tbOpen && !e.target.closest('#tbDrop, .tb-btn')) tbClose(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tbOpen) tbClose(); });
  addEventListener('hashchange', tbClose);
  addEventListener('resize', () => { if (tbOpen) tbRender(tbOpen); });
  let tT = 0; new MutationObserver(() => { clearTimeout(tT); tT = setTimeout(tbBadges, 80); }).observe(document.getElementById('main'), { childList: true });
  setTimeout(tbBadges, 0);
})();
(function css() {
  document.head.append(h('style', { id: 'f26-css' }, `
.tb-wrap { display: inline-flex; gap: 6px; align-items: center; flex: none; }
.tb-btn { position: relative; height: 38px; min-width: 38px; padding: 0 9px; border-radius: 10px; border: 1px solid var(--line); background: var(--panel); color: var(--ink-2); display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; font: 650 .85rem var(--body); }
.tb-btn[hidden] { display: none; }
.tb-btn svg { width: 19px; height: 19px; flex: none; }
.tb-btn[aria-expanded="true"] { background: var(--accent); border-color: var(--accent); color: #fff; }
.tb-badge { position: absolute; top: -6px; right: -6px; min-width: 19px; height: 19px; padding: 0 5px; border-radius: 999px; font: 800 .7rem/19px var(--body); text-align: center; color: #fff; background: var(--z-bad); box-shadow: 0 0 0 2px var(--panel); }
.tb-badge[hidden] { display: none; }
.tb-badge.warn { background: #e08a00; } .tb-badge.low { background: var(--ink-3); }
.tb-drop { position: fixed; right: max(8px, calc((100vw - 1180px) / 2)); width: min(440px, calc(100vw - 16px)); max-height: min(72vh, 640px); overflow-y: auto; z-index: 80; background: var(--panel); border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 18px 50px rgba(0,0,0,.22); padding: 14px; animation: tbIn .14s ease-out; overscroll-behavior: contain; }
@keyframes tbIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
.tb-drop .td-card { border: 0; padding: 0; margin: 0; box-shadow: none; background: none; }
.tb-dh { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.tb-dh .tb-n { margin-left: auto; }
.tb-alist { display: flex; flex-direction: column; }
.tb-ai { display: flex; align-items: center; gap: 10px; padding: 9px 4px; border: 0; border-top: 1px solid var(--line-2); background: none; color: var(--ink); text-align: left; cursor: pointer; border-radius: 8px; font: inherit; }
.tb-ai:first-child { border-top: 0; }
.tb-ai:hover, .tb-ai:focus-visible { background: var(--line-2); }
.tb-at { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.tb-at small { color: var(--ink-3); font-size: .8rem; overflow-wrap: anywhere; }
.tb-g { border-top: 1px solid var(--line-2); }
.tb-g:first-child { border-top: 0; }
.tb-g > summary { list-style: none; display: flex; align-items: center; gap: 10px; padding: 10px 4px; cursor: pointer; border-radius: 8px; }
.tb-g > summary::-webkit-details-marker { display: none; }
.tb-g > summary:hover { background: var(--line-2); }
.tb-cnt { min-width: 30px; text-align: center; justify-content: center; }
.tb-chev { width: 8px; height: 8px; border-right: 2px solid var(--ink-3); border-bottom: 2px solid var(--ink-3); transform: rotate(45deg); transition: transform .15s; flex: none; margin: 0 4px 3px 2px; }
.tb-g[open] .tb-chev { transform: rotate(-135deg); margin-bottom: -3px; }
.tb-gl { display: flex; flex-direction: column; margin: 0 0 8px 18px; padding-left: 10px; border-left: 2px solid var(--line); }
.tb-gl .tb-ai { padding: 7px 4px; border-top: 0; }
.tb-go { color: var(--ink-3); font-size: 1.2rem; line-height: 1; }
.tb-sev { width: 9px; height: 9px; border-radius: 50%; flex: none; background: var(--ink-3); }
.tb-sev.s3 { background: var(--z-bad); } .tb-sev.s2 { background: #e08a00; }
@media (max-width: 640px) { .tb-drop { left: 8px; right: 8px; width: auto; } }
`));
})();

/* ==F26-END== */
