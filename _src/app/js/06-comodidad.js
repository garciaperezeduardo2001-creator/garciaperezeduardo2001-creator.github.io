/* ==F24-START== */

/* ================= comodidad: RPE medio, secciones, directo, deshacer, buscador y deslizar ================= */
const QL = (es, en) => LANG === 'en' ? en : es;

/* ---- RPE medio del equipo para quien entrenó y no lo rellenó ---- */
const rpeRound = v => Math.round(v * 2) / 2;
function rpeTeamMean(plist) {
  const xs = plist.map(p => document.getElementById('r-' + p.id)).filter(e => e && e.value !== '' && !(e.dataset.est != null && e.dataset.est === e.value)).map(e => +e.value).filter(v => !isNaN(v));
  return xs.length >= 2 ? { v: rpeRound(xs.reduce((t, v) => t + v, 0) / xs.length), n: xs.length } : null;
}
function rpeCandidates(M, plist, date) {
  const m = M.matches.find(x => x.date === date);
  const played = m ? new Set(M.actas.filter(a => a.j === m.j && a.min > 0).map(a => a.name)) : null;
  return plist.filter(p => {
    const e = document.getElementById('r-' + p.id); if (!e || e.value !== '') return false;
    const au = document.getElementById('au-' + p.id); if (au && au.value) return false;
    if (p.estado === 'Invitado' || injuredOn(M, p.name, date)) return false;
    return played ? played.has(p.name) : true;
  });
}
function rpeSetEst(e, v) { e.value = v; e.dataset.est = String(v); e.classList.add('est'); e.title = QL('Media del equipo: no lo rellenó', 'Team average: not filled in'); e.dispatchEvent(new Event('input', { bubbles: true })); }
function rpeAsk(names, mean) {
  return new Promise(res => {
    const close = v => { sh.remove(); res(v); };
    const sh = h('div', { class: 'lv-pick', role: 'dialog', 'aria-modal': 'true', onclick: e => { if (e.target === sh) close(null); } },
      h('div', { class: 'lv-pick-in' },
        h('b', { style: 'font-size:1.05rem' }, QL(`${names.length} jugador${names.length > 1 ? 'es' : ''} sin RPE`, `${names.length} player${names.length > 1 ? 's' : ''} without RPE`)),
        h('div', { class: 'sub', style: 'margin:6px 0 4px' }, names.join(', ')),
        h('div', { style: 'margin:8px 0 14px' }, QL(`No tienen RPE ni motivo de ausencia. Si entrenaron y se les olvidó, se les pone la media del equipo (${fmt1(mean.v)}, de ${mean.n} compañeros) y queda marcado como estimado.`,
          `They have no RPE and no absence reason. If they trained and forgot, they get the team average (${fmt1(mean.v)}, from ${mean.n} teammates), marked as estimated.`)),
        h('div', { class: 'controls', style: 'flex-direction:column;align-items:stretch;gap:8px' },
          h('button', { class: 'btn primary', type: 'button', onclick: () => close('fill') }, QL(`Sí entrenaron: poner la media (${fmt1(mean.v)})`, `They trained: use the average (${fmt1(mean.v)})`)),
          h('button', { class: 'btn', type: 'button', onclick: () => close('skip') }, QL('No vinieron: guardar sin ellos', "They didn't come: save without them")),
          h('button', { class: 'btn', type: 'button', onclick: () => close(null) }, QL('Volver a revisar', 'Go back')))));
    document.body.append(sh);
    sh.querySelector('.btn.primary').focus();
  });
}
async function rpeMeanCheck(M, plist, date) {
  const cands = rpeCandidates(M, plist, date), mean = rpeTeamMean(plist);
  if (!cands.length || !mean) return true;
  const r = await rpeAsk(cands.map(p => p.name), mean);
  if (r == null) return false;
  if (r === 'fill') cands.forEach(p => rpeSetEst(document.getElementById('r-' + p.id), mean.v));
  return true;
}
function rpeMeanLine(plist) {
  const el = h('span', { class: 'sub rpe-mean' });
  const upd = () => { const m = rpeTeamMean(plist); el.textContent = m ? QL(`Media del equipo: ${fmt1(m.v)}`, `Team average: ${fmt1(m.v)}`) : ''; };
  document.addEventListener('input', e => { if (e.target && /^r-/.test(e.target.id || '')) { if (!document.body.contains(el)) return; upd(); } }, true);
  setTimeout(upd, 0);
  return el;
}

/* ---- secciones en móvil: saltos fijos arriba y secciones que se pliegan ---- */
const FOLD_TITLES = ['Plantilla del microciclo', 'Microcycle template', 'Escudos de los rivales', 'Opponent crests'];
const foldKey = t => 'mt-fold-' + t;
function secDecorate() {
  const main = document.getElementById('main'); if (!main) return;
  const mob = typeof isMob === 'function' && isMob();
  const hd = document.querySelector('header.top'); if (hd) document.documentElement.style.setProperty('--hdr', hd.offsetHeight + 'px');
  const panels = [...main.querySelectorAll(':scope > .panel, :scope > .grid > .panel')].filter(p => p.offsetParent !== null);
  panels.forEach(p => {
    const h3 = p.querySelector(':scope > h3, :scope > .controls > h3'); if (!h3) return;
    const t = h3.textContent.trim();
    if (mob && FOLD_TITLES.includes(t) && !p.classList.contains('fold')) {
      let closed = true; try { closed = localStorage.getItem(foldKey(t)) !== 'open'; } catch (_) {}
      p.classList.add('fold'); p.classList.toggle('closed', closed);
      h3.setAttribute('role', 'button'); h3.tabIndex = 0; h3.setAttribute('aria-expanded', String(!closed));
      const tog = () => { const c = p.classList.toggle('closed'); h3.setAttribute('aria-expanded', String(!c)); try { localStorage.setItem(foldKey(t), c ? 'closed' : 'open'); } catch (_) {} };
      h3.addEventListener('click', tog); h3.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
    }
  });
  const old = main.querySelector(':scope > .secnav');
  if (!mob || main.querySelector('.lv')) { if (old) old.remove(); return; }
  if (old) return;
  const items = panels.map(p => ({ p, h3: p.querySelector(':scope > h3, :scope > .controls > h3') })).filter(x => x.h3 && x.h3.textContent.trim());
  if (items.length < 4) return;
  const nav = h('nav', { class: 'secnav', 'aria-label': QL('Ir a una sección', 'Jump to a section'), 'data-noi18n': '' }, items.map(({ p, h3 }) => {
    let t = h3.textContent.trim().replace(/\s*\(.*\)$/, ''); if (t.length > 26) t = t.slice(0, 24) + '…';
    return h('button', { type: 'button', onclick: e => {
      if (p.classList.contains('closed')) h3.click();
      const y = p.getBoundingClientRect().top + scrollY - (hd ? hd.offsetHeight : 0) - nav.offsetHeight - 8;
      scrollTo({ top: y, behavior: 'smooth' });
      nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget));
      e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    } }, t);
  }));
  const head = main.querySelector(':scope > .view-head');
  if (head) head.after(nav); else main.prepend(nav);
}
let secT = 0;
new MutationObserver(() => { clearTimeout(secT); secT = setTimeout(secDecorate, 60); }).observe(document.getElementById('main'), { childList: true });
addEventListener('resize', () => { clearTimeout(secT); secT = setTimeout(secDecorate, 120); });

/* ---- directo: sin barra inferior ni cabecera en el móvil ---- */
new MutationObserver(() => { document.body.classList.toggle('lv-on', !!document.querySelector('#main .lv .lv-top')); }).observe(document.getElementById('main'), { childList: true, subtree: true });

/* ---- deshacer al borrar ---- */
const UNDO_LBL = { sessions: ['Sesión borrada', 'Session deleted'], matches: ['Jornada borrada', 'Round deleted'], injuries: ['Lesión borrada', 'Injury deleted'], tests: ['Batería borrada', 'Test battery deleted'], objectives: ['Objetivo borrado', 'Objective deleted'], plan: ['Semana restablecida', 'Week reset'] };
let undoBatch = [], undoT = 0;
const deleteDoc24 = deleteDoc;
deleteDoc = async function (col, id) {
  let prev = null;
  try { const c = store.cache[col]; const d = c && (c.get ? c.get(id) : c[id]); if (d) { prev = JSON.parse(JSON.stringify(d)); delete prev.id; } } catch (_) {}
  await deleteDoc24(col, id);
  undoBatch.push({ col, id, prev });
  clearTimeout(undoT);
  undoT = setTimeout(() => { const b = undoBatch; undoBatch = []; if (b.length === 1 && b[0].prev && UNDO_LBL[b[0].col]) undoToast(b[0]); }, 400);
};
function undoToast(x) {
  const old = document.getElementById('utoast'); if (old) old.remove();
  const tt = document.getElementById('toast'); if (tt) tt.hidden = true;
  const el = h('div', { id: 'utoast', class: 'utoast', role: 'status' }, h('span', null, QL(...UNDO_LBL[x.col])),
    h('button', { type: 'button', onclick: async () => {
      el.remove();
      try { await writeDoc(x.col, x.id, x.prev); toast(QL('Recuperado', 'Restored')); route(); } catch (e) { toast(errText(e), true); }
    } }, QL('Deshacer', 'Undo')));
  document.body.append(el);
  setTimeout(() => el.remove(), 9000);
}

/* ---- buscador de jugadores ---- */
const qlNorm = v => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function playerSearch() {
  const M = MODEL; if (!M) { toast(QL('Primero crea o importa un equipo.', 'Create or import a team first.')); return; }
  if (!M.players.length) { toast(QL('Todavía no hay jugadores. Añádelos en Plantilla.', 'No players yet. Add them in Roster.')); if (location.hash !== '#plantilla') location.hash = 'plantilla'; return; }
  const list = M.players.filter(p => p.estado !== 'Baja');
  const box = h('div', { class: 'ps-list' });
  const inp = h('input', { type: 'search', class: 'ps-in', placeholder: QL('Buscar jugador: nombre, dorsal o posición', 'Find player: name, number or position'), 'aria-label': QL('Buscar jugador', 'Find player'), autocomplete: 'off' });
  const close = () => sh.remove();
  const open = p => { close(); UI.player = p.name; if (location.hash === '#jugador') route(); else location.hash = 'jugador'; scrollTo(0, 0); };
  const draw = () => {
    const q = qlNorm(inp.value.trim());
    const hits = list.filter(p => !q || qlNorm(p.name).includes(q) || String(p.dorsal ?? '') === q || qlNorm(p.pos).startsWith(q)).slice(0, 30);
    box.replaceChildren(...(hits.length ? hits.map(p => h('button', { type: 'button', class: 'ps-it', onclick: () => open(p) },
      typeof miniShirt === 'function' ? miniShirt(p.dorsal ?? '', /^(POR|GK)/i.test(p.pos || ''), 24) : h('b', null, p.dorsal ?? ''), h('span', null, p.name), h('small', null, [p.pos, p.estado !== 'Disponible' ? p.estado : ''].filter(Boolean).join(' · '))))
      : [h('div', { class: 'muted', style: 'padding:10px' }, QL('Nadie con ese nombre', 'No one by that name'))]));
  };
  inp.addEventListener('input', draw);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = box.querySelector('.ps-it'); if (b) b.click(); } if (e.key === 'Escape') close(); });
  const sh = h('div', { class: 'ps-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': QL('Buscar jugador', 'Find player'), onclick: e => { if (e.target === sh) close(); } },
    h('div', { class: 'ps-in-wrap' }, h('div', { class: 'ps-head' }, inp, h('button', { class: 'btn sm', type: 'button', onclick: close }, QL('Cerrar', 'Close'))), box));
  document.body.append(sh); draw(); setTimeout(() => inp.focus(), 30);
}
(function searchBtn() {
  const brand = document.querySelector('header.top .brand'); if (!brand || document.getElementById('psBtn')) return;
  brand.append(h('button', { id: 'psBtn', class: 'ps-btn', type: 'button', title: QL('Buscar jugador', 'Find player'), 'aria-label': QL('Buscar jugador', 'Find player'), onclick: playerSearch },
    (() => { const s0 = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s0.setAttribute('viewBox', '0 0 24 24'); s0.innerHTML = '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'; return s0; })()));
  document.addEventListener('keydown', e => { if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || ''))) { if (MODEL) { e.preventDefault(); playerSearch(); } } });
})();

/* ---- deslizar entre semanas (Carga semanal) y jugadores (ficha) ---- */
(function swipe() {
  const main = document.getElementById('main'); let s0 = null;
  main.addEventListener('touchstart', e => {
    const v = location.hash.slice(1); if (v !== 'carga' && v !== 'jugador') { s0 = null; return; }
    const t = e.target; if (t.closest('input, select, textarea, .tablewrap, .chart, .lv, .mc-grid, .secnav, button')) { s0 = null; return; }
    const p = e.touches[0]; s0 = { x: p.clientX, y: p.clientY, t: Date.now(), v };
  }, { passive: true });
  main.addEventListener('touchend', e => {
    if (!s0 || !MODEL) return; const p = e.changedTouches[0], dx = p.clientX - s0.x, dy = p.clientY - s0.y, v = s0.v; s0 = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 45 || Math.abs(dx) < Math.abs(dy) * 2) return;
    const step = dx < 0 ? 1 : -1, M = MODEL;
    if (v === 'carga') {
      const w = Math.min(Math.max(1, (UI.week || 1) + step), M.maxW); if (w === UI.week) return;
      UI.week = w; route(); swipeHint(QL('Semana ', 'Week ') + w, step);
    } else {
      const xs = M.players.filter(p => p.estado !== 'Baja' && M.pw[p.name]); const i = xs.findIndex(p => p.name === UI.player);
      const n = xs[(i + step + xs.length) % xs.length]; if (!n || n.name === UI.player) return;
      UI.player = n.name; route(); swipeHint(n.name, step);
    }
  }, { passive: true });
})();
function swipeHint(t, dir) {
  const old = document.getElementById('swhint'); if (old) old.remove();
  const el = h('div', { id: 'swhint', class: 'swhint' + (dir > 0 ? ' r' : ' l') }, (dir > 0 ? '' : '‹ ') + t + (dir > 0 ? ' ›' : ''));
  document.body.append(el); setTimeout(() => el.remove(), 900);
}

(function css() {
  document.head.append(h('style', { id: 'f24-css' }, `
input.est { font-style: italic; border-style: dashed !important; color: var(--ink-3); }
.rpe-mean { font-weight: 600; }
.secnav { position: sticky; top: var(--hdr, 0px); z-index: 4; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: -6px -16px 14px; padding: 8px 16px; background: color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); }
.secnav::-webkit-scrollbar { display: none; }
.secnav button { flex: none; border: 1px solid var(--line); background: var(--panel); color: var(--ink-2); border-radius: 999px; padding: 6px 12px; font: 600 .8rem var(--body); white-space: nowrap; cursor: pointer; }
.secnav button.on { background: var(--accent); border-color: var(--accent); color: #fff; }
.panel.fold > h3, .panel.fold > .controls > h3 { cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.panel.fold > h3::after, .panel.fold > .controls > h3::after { content: ''; width: 9px; height: 9px; border-right: 2px solid var(--ink-3); border-bottom: 2px solid var(--ink-3); transform: rotate(45deg); transition: transform .15s; flex: none; margin-right: 4px; }
.panel.fold.closed > h3, .panel.fold.closed > .controls > h3 { margin-bottom: 0; }
.panel.fold.closed > h3::after, .panel.fold.closed > .controls > h3::after { transform: rotate(-45deg); }
.panel.fold.closed > :not(h3):not(.controls) { display: none !important; }
.utoast { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(24px + env(safe-area-inset-bottom)); z-index: 95; display: flex; align-items: center; gap: 14px; background: var(--ink); color: var(--panel); padding: 10px 10px 10px 16px; border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,.25); font-weight: 600; max-width: calc(100vw - 32px); }
.utoast span { white-space: nowrap; }
.utoast button { white-space: nowrap; background: none; border: 0; color: var(--accent-2, #7fe0c4); font: 800 .9rem var(--body); padding: 6px 8px; cursor: pointer; text-transform: uppercase; letter-spacing: .03em; }
@media (max-width: 640px) { .utoast { bottom: calc(86px + env(safe-area-inset-bottom)); } }
.ps-btn { width: 38px; height: 38px; border-radius: 10px; border: 1px solid var(--line); background: var(--panel); color: var(--ink-2); display: grid; place-items: center; cursor: pointer; flex: none; }
.ps-btn svg { width: 19px; height: 19px; }
.ps-sheet { position: fixed; inset: 0; z-index: 96; background: rgba(0,0,0,.4); display: flex; justify-content: center; align-items: flex-start; padding: calc(10px + env(safe-area-inset-top)) 10px 10px; }
.ps-in-wrap { width: min(560px, 100%); background: var(--panel); border-radius: 16px; padding: 12px; max-height: 80vh; display: flex; flex-direction: column; box-shadow: 0 16px 40px rgba(0,0,0,.25); }
.ps-head { display: flex; gap: 8px; align-items: center; }
.ps-in { flex: 1; min-width: 0; font: 500 1rem var(--body); padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); color: var(--ink); }
.ps-list { overflow-y: auto; margin-top: 8px; display: flex; flex-direction: column; }
.ps-it { display: flex; align-items: center; gap: 10px; padding: 10px 6px; border: 0; border-top: 1px solid var(--line-2); background: none; color: var(--ink); font: 600 .95rem var(--body); text-align: left; cursor: pointer; border-radius: 8px; }
.ps-it:first-child { border-top: 0; }
.ps-it:hover, .ps-it:focus-visible { background: var(--line-2); }
.ps-it span { flex: 1; }
.ps-it small { color: var(--ink-3); font-weight: 500; }
.swhint { position: fixed; top: 45%; z-index: 97; background: var(--ink); color: var(--panel); padding: 8px 14px; border-radius: 999px; font: 700 .9rem var(--body); opacity: .9; pointer-events: none; animation: swfade .9s ease forwards; }
.swhint.r { right: 16px; } .swhint.l { left: 16px; }
@keyframes swfade { 0% { opacity: 0; } 15% { opacity: .92; } 70% { opacity: .92; } 100% { opacity: 0; } }
/* cifras en las cajas: la pastilla de zona se ve como número grande, con su color */
.kpi .v > .pill { background: none !important; border: 0 !important; padding: 0 !important; font: inherit !important; letter-spacing: inherit; }
.kpi .v > .pill::before { display: none !important; }
@media (max-width: 640px) {
  body.lv-on #mnav, body.lv-on header.top { display: none !important; }
  body.lv-on main { padding-top: 10px; padding-bottom: 24px; }
  .lv-stick { position: sticky; top: 0; z-index: 6; background: var(--bg); margin: 0 -16px; padding: 6px 16px 8px; box-shadow: 0 6px 12px -10px rgba(0,0,0,.35); }
  .lv-stick .lv-top { padding: 10px 12px; margin: 0; }
  .lv-stick .lv-score { font-size: 2.1rem; }
  .lv-stick .lv-clock { font-size: 1.7rem; }
  .lv-stick .lv-cl { margin: 4px 0 6px; }
  .lv-stick .lv-acts { margin: 8px 0 0; gap: 6px; }
  .lv-stick .lv-act { min-height: 46px; font-size: .92rem; border-radius: 12px; }
}
`));
})();

/* ==F24-END== */
