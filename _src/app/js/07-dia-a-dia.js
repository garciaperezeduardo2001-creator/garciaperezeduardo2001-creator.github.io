/* ==F25-START== */

/* ================= día a día: tarjeta «Hoy», pendientes, borrador, ficha rápida, notas, WhatsApp y Excel para el club ================= */
const DL = (es, en) => LANG === 'en' ? en : es;
const skipKey = tid => 'mt-skip-' + (tid || store.team || 'main');
function skipDays(tid) { try { return JSON.parse(localStorage.getItem(skipKey(tid)) || '[]'); } catch (_) { return []; } }
function skipDay(d) { try { const xs = skipDays().filter(x => x > d - 60); xs.push(d); localStorage.setItem(skipKey(), JSON.stringify(xs)); } catch (_) {} }
function goRegistrar(date, sid) { UI.editSession = sid || null; UI.newDate = sid ? null : date; if (location.hash === '#registrar') route(); else location.hash = 'registrar'; }
function rawDoc(col, id) { const d = (MODEL.docs[col] || []).find(x => x.id === id); if (!d) return null; const o = JSON.parse(JSON.stringify(d)); delete o.id; return o; }

/* ---- pendientes: días de entreno o partido sin sesión y altas previstas superadas ---- */
function pendingDays(M, tid) {
  const cfg = M.cfg, today = todaySerial(), skip = new Set(skipDays(tid));
  const first = M.sessions.length ? M.sessions[0].date : today;
  const out = [];
  for (let d = Math.max(first, today - 14, cfg.start); d < today; d++) {
    if (skip.has(d) || M.sessions.some(s => s.date === d)) continue;
    const k = ((d - cfg.start) % 7 + 7) % 7, w = Math.floor((d - cfg.start) / 7) + 1;
    const m = M.matches.find(x => x.date === d && x.played);
    const pd = M.planDocs['w' + w], ov = pd && pd.targets ? pd.targets[k] : undefined;
    if (m) out.push({ d, m });
    else if (cfg.trainDays.includes(k) && ov !== 0) out.push({ d });
  }
  return out;
}
function overdueInj(M) { const t = todaySerial(); return M.injuries.filter(x => x.open && x.prevista != null && x.prevista < t); }
function todayCard(M) {
  if (!M || !canEdit() || store.fromSnap) return null;
  const cfg = M.cfg, today = todaySerial(), k = ((today - cfg.start) % 7 + 7) % 7, w = Math.floor((today - cfg.start) / 7) + 1;
  const md = M.mdOf(today), match = M.matches.find(x => x.date === today);
  const ses = M.sessions.filter(s => s.date === today);
  let day = null; try { day = planWeek(M, w)[k]; } catch (_) {}
  const train = cfg.trainDays.includes(k) || (day && day.plan > 0);
  const injNow = M.players.filter(p => p.estado !== 'Baja' && injuredOn(M, p.name, today));
  const rows = [];
  if (match) rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, '⚽'),
    h('span', { class: 'td-tx' }, h('b', null, DL(`Partido J${match.j}`, `Match R${match.j}`) + (match.rival ? ' · ' + match.rival : '')), match.campo ? h('small', null, ' ' + (match.campo === 'Visitante' ? DL('fuera', 'away') : DL('en casa', 'home'))) : null),
    h('button', { class: 'btn sm primary', type: 'button', onclick: () => { UI.live = match.j; UI.j = match.j; if (location.hash === '#partidos') route(); else location.hash = 'partidos'; } }, DL('⏱ Directo', '⏱ Live'))));
  else rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, train ? '🏃' : '🛋️'),
    h('span', { class: 'td-tx' }, train ? h('b', null, DL('Entreno', 'Training') + (md ? ' ' + md : '')) : h('b', null, DL('Día de descanso', 'Rest day')),
      train && day && day.plan ? h('small', null, DL(' · carga prevista ', ' · planned load ') + fmt0(day.plan) + ' UA' + (day.det && day.det.rpe != null && day.det.min != null ? ` (RPE ${fmt1(day.det.rpe)} × ${day.det.min}')` : '')) : null)));
  if (ses.length) rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic ok' }, '✓'),
    h('span', { class: 'td-tx' }, DL('Sesión registrada', 'Session logged') + ' · ' + ses[0].nPl + DL(' jugadores', ' players') + (ses[0].rpeAvg != null ? ' · RPE ' + fmt1(ses[0].rpeAvg) : '')),
    h('button', { class: 'btn sm', type: 'button', onclick: () => goRegistrar(today, ses[0].id) }, DL('Editar', 'Edit'))));
  else if (train || match) rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, '✍️'), h('span', { class: 'td-tx' }, DL('Aún sin registrar', 'Not logged yet')),
    h('button', { class: 'btn sm primary', type: 'button', onclick: () => goRegistrar(today) }, DL('Registrar la sesión de hoy', "Log today's session"))));
  const resp = h('div', { class: 'td-row', hidden: true });
  rows.push(resp);
  if (injNow.length) rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, '🩹'),
    h('span', { class: 'td-tx' }, h('b', null, injNow.length + DL(injNow.length > 1 ? ' lesionados: ' : ' lesionado: ', injNow.length > 1 ? ' injured: ' : ' injured: ')),
      injNow.map(p => { const x = rtpActive(M, p), f = x && rtpPhaseOn(x, today); return p.name + (f ? ' (' + rtpLabel(f).toLowerCase() + ')' : ''); }).join(', '))));
  // pendientes
  const pend = pendingDays(M), od = overdueInj(M);
  const pendEl = pend.length || od.length ? h('div', { class: 'td-pend' }, h('div', { class: 'td-ph' }, DL('Pendiente', 'To do')),
    ...pend.slice(-5).map(x => h('div', { class: 'td-row' }, h('span', { class: 'td-ic warn' }, '!'),
      h('span', { class: 'td-tx' }, x.m ? DL(`Falta el RPE del partido J${x.m.j} (${DOW_LONG[((x.d - cfg.start) % 7 + 7) % 7].toLowerCase()} ${ddmm(x.d)})`, `Missing match RPE for R${x.m.j} (${ddmm(x.d)})`)
        : DL(`Te falta registrar el ${DOW_LONG[((x.d - cfg.start) % 7 + 7) % 7].toLowerCase()} ${ddmm(x.d)}`, `Session on ${ddmm(x.d)} not logged`)),
      h('span', { class: 'td-bt' }, h('button', { class: 'btn sm primary', type: 'button', onclick: () => goRegistrar(x.d) }, DL('Registrar', 'Log')),
        h('button', { class: 'btn sm', type: 'button', title: DL('No hubo sesión ese día', 'No session that day'), onclick: () => { skipDay(x.d); route(); } }, DL('No hubo', 'None'))))),
    ...od.map(x => h('div', { class: 'td-row' }, h('span', { class: 'td-ic warn' }, '🩹'),
      h('span', { class: 'td-tx' }, DL(`${x.name} tenía el alta prevista el ${ddmm(x.prevista)}`, `${x.name} was expected back on ${ddmm(x.prevista)}`)),
      h('span', { class: 'td-bt' }, h('button', { class: 'btn sm primary', type: 'button', onclick: async () => {
        const d = rawDoc('injuries', x.id); if (!d) return;
        try { await writeDoc('injuries', x.id, { ...d, alta: today }); toast(DL(`Alta de ${x.name} guardada`, `${x.name} cleared`)); route(); } catch (e) { toast(errText(e), true); }
      } }, DL('Alta hoy', 'Clear today')),
        h('button', { class: 'btn sm', type: 'button', onclick: () => { const go = () => { UI.editInj = x.id; UI.editing = true; route(); }; if (location.hash === '#lesiones') go(); else { addEventListener('hashchange', () => setTimeout(go, 0), { once: true }); location.hash = 'lesiones'; } } }, DL('Cambiar fecha', 'Change date')))))) : null;
  const card = h('div', { class: 'panel td-card section-gap', 'data-noi18n': '' },
    h('div', { class: 'td-h' }, h('h3', { style: 'margin:0' }, DL('Hoy', 'Today')), h('span', { class: 'sub' }, DOW_LONG[k] + ' ' + ddmm(today)), md ? h('span', { class: 'pill td-md' }, md) : null),
    ...rows, pendEl);
  // respuestas recibidas en el buzón
  const nk = typeof nubeOn === 'function' && nubeOn() ? nubeKeys() : null;
  if (nk && (train || match)) (nubeCache && nubeCache.w === nk.w && Date.now() - nubeCache.at < 60000 ? Promise.resolve(nubeCache.docs) : nubeList(nk)).then(docs => {
    const ymd = nubeYmd(today), act = M.players.filter(p => p.estado !== 'Baja' && !injuredOn(M, p.name, today));
    const n = docs.filter(x => x.id.endsWith('-' + ymd)).length;
    resp.hidden = false;
    resp.replaceChildren(h('span', { class: 'td-ic' }, '📲'), h('span', { class: 'td-tx' }, DL(`Han respondido ${n} de ${act.length}`, `${n} of ${act.length} answered`)),
      h('button', { class: 'btn sm', type: 'button', onclick: () => goRegistrar(today, ses[0] && ses[0].id) }, DL('Ver', 'View')));
  }).catch(() => {});
  return card;
}
// «Hoy» se abre desde la cabecera (features26)

/* ---- borrador automático al registrar ---- */
const draftKey = () => 'mt-draft-' + (store.team || 'main');
const DRAFT_RX = /^(s-(date|md|dur|content)|r-|w-|au-|fm-|fx-|fn-)/;
function draftGet() { try { return JSON.parse(localStorage.getItem(draftKey()) || 'null'); } catch (_) { return null; } }
function draftClear() { try { localStorage.removeItem(draftKey()); } catch (_) {} }
function draftFields() { return [...document.querySelectorAll('#main input[id], #main select[id], #main textarea[id]')].filter(e => DRAFT_RX.test(e.id)); }
let draftT = 0, draftLive = false;
function draftSave() {
  if (location.hash !== '#registrar' || !draftLive) return;
  const vals = {}; draftFields().forEach(e => { vals[e.id] = e.value; });
  try { localStorage.setItem(draftKey(), JSON.stringify({ sid: UI.editSession || null, at: Date.now(), vals })); } catch (_) {}
}
['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
  if (!e.isTrusted && !(e.target && e.target.closest && e.target.closest('.rc-pad'))) return;
  if (location.hash !== '#registrar' || !e.target || !DRAFT_RX.test(e.target.id || '')) return;
  draftLive = true; clearTimeout(draftT); draftT = setTimeout(draftSave, 400);
}, true));
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('button');
  if (b && b.closest('.rc-pad') && location.hash === '#registrar') { draftLive = true; clearTimeout(draftT); draftT = setTimeout(draftSave, 400); }
  if (b && location.hash === '#registrar' && /^(Cancelar|Cancel)$/.test(b.textContent.trim()) && b.closest('.bar-actions')) draftClear();
}, true);
const writeDoc25 = writeDoc;
writeDoc = async function (col, id, doc) { const r = await writeDoc25(col, id, doc); if (col === 'sessions') { draftClear(); draftLive = false; } return r; };
function draftBanner() {
  const dft = draftGet(); if (!dft || !dft.vals) return;
  if (Date.now() - dft.at > 3 * 864e5 || (dft.sid || null) !== (UI.editSession || null)) return;
  const diff = Object.entries(dft.vals).some(([id, v]) => { const e = document.getElementById(id); return e && e.value !== v; });
  if (!diff) return;
  const nR = Object.entries(dft.vals).filter(([id, v]) => /^r-/.test(id) && v !== '').length;
  const t = new Date(dft.at), when = pad2(t.getDate()) + '/' + pad2(t.getMonth() + 1) + ' ' + pad2(t.getHours()) + ':' + pad2(t.getMinutes());
  const head = document.querySelector('#main > .view-head'); if (!head || document.getElementById('draftBox')) return;
  const box = h('div', { id: 'draftBox', class: 'info draft-box', 'data-noi18n': '' },
    h('span', null, '📝 ', h('b', null, DL('Tienes una sesión a medias', 'You have an unfinished session')), ' ', h('span', { class: 'sub' }, DL(`(${when}${nR ? ' · ' + nR + ' RPE' : ''})`, `(${when}${nR ? ' · ' + nR + ' RPE' : ''})`))),
    h('span', { class: 'controls' },
      h('button', { class: 'btn sm primary', type: 'button', onclick: () => {
        const ord = Object.keys(dft.vals).sort((a, b) => (a.startsWith('s-') ? 0 : 1) - (b.startsWith('s-') ? 0 : 1));
        ord.forEach(id => { const e = document.getElementById(id); if (!e) return; if (e.value === dft.vals[id]) return; e.value = dft.vals[id]; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
        draftLive = true; box.remove(); toast(DL('Recuperado: revisa y pulsa «Guardar sesión»', 'Restored: check it and tap “Save session”'));
      } }, DL('Seguir', 'Resume')),
      h('button', { class: 'btn sm', type: 'button', onclick: () => { draftClear(); box.remove(); } }, DL('Descartar', 'Discard'))));
  head.after(box);
}
const vReg25 = VIEWS.registrar;
VIEWS.registrar = function (main) { draftLive = false; vReg25(main); setTimeout(draftBanner, 60); };

/* ---- notas por jugador ---- */
function playerNotes(p) { const d = (MODEL.docs.players || []).find(x => x.id === p.id); return (d && Array.isArray(d.notas) ? d.notas : []).slice().sort((a, b) => b.d - a.d || (b.id > a.id ? 1 : -1)); }
async function notesWrite(p, fn) {
  const d = rawDoc('players', p.id); if (!d) return;
  d.notas = fn(Array.isArray(d.notas) ? d.notas : []);
  await writeDoc('players', p.id, d);
}
function notesBox(p, opts = {}) {
  const box = h('div', { class: 'nt-box' });
  const ta = h('input', { type: 'text', class: 'nt-in', maxlength: 240, placeholder: DL('Nota rápida: molestias en el aductor, llegó tarde…', 'Quick note: adductor discomfort, late…'), 'aria-label': DL('Nueva nota', 'New note') });
  const fam = h('input', { type: 'checkbox' });
  const draw = () => {
    const xs = playerNotes(p), lim = opts.limit || 999;
    box.replaceChildren(
      canEdit() && !store.fromSnap ? h('div', { class: 'nt-add' }, ta, h('button', { class: 'btn sm primary', type: 'button', onclick: add }, DL('Añadir', 'Add')),
        h('label', { class: 'sub nt-fam' }, fam, DL('Se puede enseñar a la familia', 'OK to share with family'))) : null,
      xs.length ? h('div', { class: 'nt-list' }, xs.slice(0, lim).map(n => h('div', { class: 'nt-it' }, h('span', { class: 'nt-d' }, ddmm(n.d)), h('span', { class: 'nt-t' }, n.t, n.fam ? h('span', { class: 'nt-tag' }, DL('familia', 'family')) : null),
        canEdit() && !store.fromSnap ? h('button', { class: 'nt-x', type: 'button', 'aria-label': DL('Borrar nota', 'Delete note'), onclick: async () => { await notesWrite(p, a => a.filter(y => y.id !== n.id)); route(); } }, '×') : null)),
        xs.length > lim ? h('div', { class: 'sub' }, DL(`+${xs.length - lim} más en su ficha`, `+${xs.length - lim} more on their page`)) : null)
        : h('div', { class: 'muted', style: 'padding:4px 0' }, DL('Sin notas todavía.', 'No notes yet.')));
  };
  async function add() {
    const t = ta.value.trim(); if (!t) { toast(DL('Escribe primero la nota', 'Type the note first'), true); ta.focus(); return; }
    const n = { id: Date.now().toString(36), d: todaySerial(), t, fam: fam.checked };
    try { await notesWrite(p, a => a.concat(n)); ta.value = ''; fam.checked = false; toast(DL('Nota guardada', 'Note saved')); if (opts.onSave) opts.onSave(); else route(); } catch (e) { toast(errText(e), true); }
  }
  ta.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  draw();
  box.redraw = draw;
  return box;
}
function notesPanel(p) {
  return h('div', { class: 'panel section-gap', id: 'notas', 'data-noi18n': '' }, h('h3', null, DL('Notas', 'Notes')),
    h('div', { class: 'sub', style: 'margin:-6px 0 10px' }, DL('Solo las ves tú. Las marcadas «familia» puedes añadirlas al informe para la familia.', 'Only you see them. Those marked “family” can be added to the family report.')),
    notesBox(p));
}
const vJug25 = VIEWS.jugador;
VIEWS.jugador = function (main) {
  vJug25(main);
  const M = MODEL, p = M && M.players.find(x => x.name === UI.player); if (!p) return;
  const pn = notesPanel(p), k = main.querySelector(':scope > .kpis');
  const after = main.querySelector(':scope > .panel.rtp') || k;
  if (after) after.after(pn); else main.append(pn);
};
// informe para la familia: añadir las notas marcadas
const familyBox25 = familyBox;
familyBox = function (M, p, P, has) {
  const el = familyBox25(M, p, P, has);
  const ta = el.querySelector('textarea'), bar = el.querySelector('.bar-actions');
  const xs = playerNotes(p).filter(n => n.fam && (P.d0 == null || n.d >= P.d0)).reverse();
  if (ta && bar && xs.length) bar.prepend(h('button', { class: 'btn', type: 'button', onclick: () => {
    const add = xs.map(n => n.t.replace(/[.\s]+$/, '') + '.').join(' ');
    ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + add; ta.dispatchEvent(new Event('input'));
  } }, DL(`Añadir mis notas (${xs.length})`, `Add my notes (${xs.length})`)));
  return el;
};

/* ---- ficha rápida: mantener pulsado un jugador ---- */
function quickSheet(p) {
  const M = MODEL, st = M.stats.find(x => x.p.name === p.name) || {}, wk = M.pw[p.name] || [];
  const cw = Math.max(1, Math.floor((todaySerial() - M.cfg.start) / 7) + 1);
  const lastW = [...wk].reverse().find(x => x.n > 0), cur = wk[cw - 1];
  const hoo = [...wk].reverse().find(x => x.hooper != null);
  const inj = rtpActive(M, p);
  const close = () => sh.remove();
  const bars = (() => {
    const xs = wk.slice(-6); if (!xs.length) return null;
    const mx = Math.max(1, ...xs.map(x => x.load)), W = 600, H = 90, bw = W / xs.length;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H + 20}`, class: 'qs-bars', role: 'img', 'aria-label': DL('Carga de las últimas semanas', 'Load of recent weeks') });
    xs.forEach((x, i) => { const hh = x.load / mx * H; svg.append(s('rect', { x: i * bw + bw * .2, y: H - hh, width: bw * .6, height: Math.max(hh, x.load ? 2 : 0), rx: 3, style: 'fill:' + (x.zone && x.zone.k === 'bad' ? 'var(--z-bad)' : x.zone && x.zone.k === 'warn' ? 'var(--z-warn)' : 'var(--accent)') })); svg.append(s('text', { x: i * bw + bw / 2, y: H + 17, 'text-anchor': 'middle', style: 'font-size:15px;fill:var(--ink-3)' }, 'S' + x.w)); });
    return svg;
  })();
  const notes = notesBox(p, { limit: 3, onSave: () => notes.redraw() });
  const sh = h('div', { class: 'lv-pick qs', role: 'dialog', 'aria-modal': 'true', 'aria-label': p.name, onclick: e => { if (e.target === sh) close(); } },
    h('div', { class: 'lv-pick-in', 'data-noi18n': '' },
      h('div', { class: 'qs-h' }, typeof miniShirt === 'function' ? miniShirt(p.dorsal ?? '', p.pos === 'POR', 30) : null,
        h('div', { style: 'flex:1;min-width:0' }, h('b', { style: 'font-size:1.15rem' }, p.name + (p.ap ? ' ' + p.ap : '')), h('div', { class: 'sub' }, [p.pos, p.estado].filter(Boolean).join(' · '))),
        inj ? rtpPill(inj) : null, h('button', { class: 'btn sm', type: 'button', onclick: close }, DL('Cerrar', 'Close'))),
      h('div', { class: 'kpis qs-k' },
        kpi('ACWR', lastW && lastW.acwr != null ? zonePill({ ...lastW.zone, t: fmt2(lastW.acwr) }) : '—'),
        kpi(DL('Esta semana', 'This week'), h('span', null, fmt0(cur ? cur.load : 0), h('small', null, ' UA'))),
        kpi('Hooper', hoo ? h('span', { style: hoo.hooper >= M.cfg.hooper ? 'color:var(--z-bad)' : '' }, fmt1(hoo.hooper)) : '—'),
        kpi(DL('Minutos', 'Minutes'), h('span', null, st.min ?? 0, h('small', null, st.pctMin != null ? ' · ' + pct(st.pctMin) : '')))),
      bars, h('h3', { style: 'margin:12px 0 6px' }, DL('Notas', 'Notes')), notes,
      h('div', { class: 'bar-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { close(); UI.player = p.name; if (location.hash === '#jugador') route(); else location.hash = 'jugador'; scrollTo(0, 0); } }, DL('Abrir ficha completa', 'Open full profile')))));
  document.body.append(sh);
}
(function longPress() {
  const main = document.getElementById('main'); let t = 0, st = null, fired = false;
  const SEL = 'td.name, .rc-name, .lv-row, .mc-title, .alerts > div > span:first-child, .ins-name, .fc-name';
  const findP = el => {
    const M = MODEL; if (!M) return null;
    const host = el.closest(SEL); if (!host || host.closest('.qs')) return null;
    const txt = ' ' + host.textContent.replace(/\s+/g, ' ') + ' ';
    return M.players.slice().sort((a, b) => b.name.length - a.name.length).find(p => new RegExp('(^|[\\s·(])' + p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[\\s·),])').test(txt)) || null;
  };
  main.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.target.closest('input, select, textarea, button, a')) return;
    const p = findP(e.target); if (!p) return;
    fired = false; st = { x: e.clientX, y: e.clientY };
    clearTimeout(t); t = setTimeout(() => { fired = Date.now(); if (navigator.vibrate) navigator.vibrate(15); quickSheet(p); }, 520);
  });
  const cancel = e => { if (!st) return; if (e.type === 'pointermove' && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 10) return; clearTimeout(t); st = null; };
  ['pointerup', 'pointercancel', 'pointermove'].forEach(ev => main.addEventListener(ev, cancel));
  main.addEventListener('click', e => { if (fired && Date.now() - fired < 700) { e.preventDefault(); e.stopPropagation(); } fired = false; }, true);
  main.addEventListener('contextmenu', e => { if ((fired && Date.now() - fired < 1500) || findP(e.target)) e.preventDefault(); });
})();

/* ---- convocatoria: texto listo para WhatsApp ---- */
const convocaSharePanel25 = convocaSharePanel;
convocaSharePanel = function (M, j) {
  const el = convocaSharePanel25(M, j);
  const bar = el.querySelector('.bar-actions') || el;
  const b = h('button', { class: 'btn', type: 'button', onclick: async () => {
    const v = k => { const i = el.querySelector(`[data-k="${k}"]`); return i ? i.value.trim() : ''; };
    const pmap = Object.fromEntries(M.players.map(p => [p.id, p]));
    const xs = $$('input[data-conv]').filter(i => i.checked).map(i => pmap[i.dataset.conv]).filter(Boolean)
      .sort((a, b) => (a.pos === 'POR' ? 0 : 1) - (b.pos === 'POR' ? 0 : 1) || (a.dorsal ?? 99) - (b.dorsal ?? 99));
    if (!xs.length) { toast(DL('Marca al menos un jugador', 'Select at least one player'), true); return; }
    try { citaSet(j, { hora: v('hora'), cita: v('cita'), lugar: v('lugar'), nota: v('nota') }); } catch (_) {}
    const m = M.matches.find(x => x.j === j) || {}, away = m.campo === 'Visitante';
    const kit = (() => { try { const k = kitCurrent(); if (!k) return ''; return away && k.away && k.away.on ? DL('2ª equipación', 'Away kit') : DL('1ª equipación', 'Home kit'); } catch (_) { return ''; } })();
    const dd = m.date != null ? DOW_LONG[((m.date - M.cfg.start) % 7 + 7) % 7] + ' ' + ddmm(m.date) : '';
    const L = [
      `⚽ *${DL('CONVOCATORIA', 'SQUAD LIST')} · J${j}*`,
      m.rival ? `🆚 ${m.rival}${m.campo ? ' (' + (away ? DL('fuera', 'away') : DL('en casa', 'home')) + ')' : ''}` : '',
      dd || v('hora') ? `📅 ${[dd, v('hora')].filter(Boolean).join(' · ')}` : '',
      v('cita') || v('lugar') ? `⏰ ${DL('Cita', 'Meet')}: ${[v('cita'), v('lugar')].filter(Boolean).join(' · ')}` : '',
      kit ? `👕 ${kit}` : '', v('nota') ? `📝 ${v('nota')}` : '', '',
      ...xs.map(p => `${p.dorsal != null ? p.dorsal + '. ' : '• '}${p.name}${p.ap ? ' ' + p.ap : ''}${p.pos === 'POR' ? ' (POR)' : ''}`)].filter((x, i, a) => x !== '' || (i > 0 && a[i - 1] !== ''));
    const txt = L.join('\n');
    if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(txt); toast(DL('Texto copiado: pégalo en WhatsApp', 'Text copied: paste it in WhatsApp')); } catch (_) {}
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  } }, DL('💬 Texto para WhatsApp', '💬 Text for WhatsApp'));
  bar.append(b);
  return el;
};

/* ---- Excel ordenado para el club ---- */
async function clubXlsx(btn) {
  const M = MODEL, cfg = M.cfg;
  const dl = await window.claude?.use?.('downloads');
  if (!dl) { toast(DL('La descarga no está disponible en esta vista', 'Download is not available here'), true); return; }
  if (typeof XLSX === 'undefined') { toast(DL('No se pudo cargar el generador de Excel. Conéctate a internet y vuelve a probar.', 'Could not load the Excel generator. Connect to the internet and try again.'), true); return; }
  const t0 = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = DL('Generando…', 'Generating…'); }
  try {
    const D = d => d == null ? '' : ddmmyy(d), R = (v, k = 0) => v == null || isNaN(v) ? '' : +(+v).toFixed(k);
    const wb = XLSX.utils.book_new();
    const add = (name, head, rows, widths) => { const ws = XLSX.utils.aoa_to_sheet([head, ...rows]); ws['!cols'] = head.map((hd, i) => ({ wch: (widths && widths[i]) || Math.max(10, String(hd).length + 2) })); ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: head.length - 1 } }) }; XLSX.utils.book_append_sheet(wb, ws, name); };
    const wk = w => [D(cfg.start + (w - 1) * 7), D(cfg.start + (w - 1) * 7 + 6)];
    add(DL('Semanas', 'Weeks'), [DL('Semana', 'Week'), DL('Desde', 'From'), DL('Hasta', 'To'), DL('Sesiones', 'Sessions'), DL('Carga equipo (UA)', 'Team load (AU)'), 'ACWR', DL('Monotonía', 'Monotony'), DL('Partido', 'Match')],
      M.tw.map(x => [x.w, ...wk(x.w), x.n, R(x.load), R(x.acwr, 2), R(x.mono, 2), x.match ? 'J' + x.match.j + ' ' + (x.match.rival || '') : '']), [8, 11, 11, 9, 16, 8, 11, 24]);
    const act = M.players.filter(p => p.estado !== 'Baja');
    add(DL('Carga por jugador', 'Load by player'), [DL('Jugador', 'Player'), DL('Posición', 'Position'), DL('Semana', 'Week'), DL('Sesiones', 'Sessions'), DL('Carga (UA)', 'Load (AU)'), DL('RPE medio', 'Mean RPE'), 'ACWR', DL('Zona', 'Zone'), 'Hooper', DL('Min. partido', 'Match min')],
      act.flatMap(p => (M.pw[p.name] || []).map(x => [p.name, p.pos || '', x.w, x.n, R(x.load), R(x.rpe, 1), R(x.acwr, 2), x.n ? x.zone.t : '', R(x.hooper, 1), x.minPartido || 0])), [16, 9, 8, 9, 11, 10, 8, 13, 9, 11]);
    add(DL('Sesiones', 'Sessions'), [DL('Fecha', 'Date'), 'MD', DL('Tipo', 'Type'), DL('Duración', 'Duration'), DL('Jugadores', 'Players'), DL('RPE medio', 'Mean RPE'), DL('sRPE medio (UA)', 'Mean sRPE (AU)'), DL('Contenido', 'Content')],
      M.sessions.map(s => [D(s.date), s.md, s.tipo, s.dur, s.nPl, R(s.rpeAvg, 1), R(s.loadAvg), s.content]), [11, 7, 13, 9, 10, 10, 15, 60]);
    const nameId = Object.fromEntries(M.players.map(p => [p.name, p.id]));
    add(DL('RPE por sesión', 'RPE by session'), [DL('Fecha', 'Date'), 'MD', DL('Jugador', 'Player'), 'RPE', DL('Estimado', 'Estimated'), DL('Carga (UA)', 'Load (AU)')],
      M.sessions.flatMap(s => Object.keys(s.rpe).map(n => [D(s.date), s.md, n, s.rpe[n], (s.doc.rpeEst || {})[nameId[n]] ? DL('Sí (media del equipo)', 'Yes (team average)') : '', R(s.load[n])])), [11, 7, 16, 6, 20, 11]);
    add(DL('Partidos', 'Matches'), ['J', DL('Fecha', 'Date'), DL('Rival', 'Opponent'), DL('Campo', 'Venue'), DL('Goles a favor', 'Goals for'), DL('Goles en contra', 'Goals against'), DL('Resultado', 'Result')],
      M.matches.map(m => { const gf = m.played ? (m.gf1 || 0) + (m.gf2 || 0) : '', gc = m.played ? (m.gc1 || 0) + (m.gc2 || 0) : ''; return [m.j, D(m.date), m.rival, m.campo, gf, gc, m.played ? (gf > gc ? DL('Victoria', 'Win') : gf < gc ? DL('Derrota', 'Loss') : DL('Empate', 'Draw')) : DL('Pendiente', 'Pending')]; }), [5, 11, 24, 11, 13, 15, 11]);
    add(DL('Minutos y goles', 'Minutes & goals'), [DL('Jugador', 'Player'), DL('Posición', 'Position'), DL('Convocatorias', 'Call-ups'), DL('Titular', 'Starts'), DL('Minutos', 'Minutes'), DL('% minutos', '% minutes'), DL('Goles', 'Goals'), DL('Asistencias', 'Assists'), DL('Amarillas', 'Yellows'), DL('Rojas', 'Reds'), DL('Entrenos', 'Sessions'), DL('% asistencia', '% attendance')],
      M.stats.filter(st => st.p.estado !== 'Baja').map(st => [st.p.name, st.p.pos || '', st.conv, st.tit, st.min, st.pctMin == null ? '' : R(st.pctMin * 100), st.goals, st.ast, st.ya, st.rc, st.ent, st.pctEnt == null ? '' : R(st.pctEnt * 100)]), [16, 9, 13, 8, 9, 10, 7, 11, 10, 7, 9, 12]);
    add(DL('Lesiones', 'Injuries'), [DL('Jugador', 'Player'), DL('Tipo', 'Type'), DL('Zona', 'Area'), DL('Mecanismo', 'Mechanism'), DL('Fecha', 'Date'), DL('Readaptación', 'Reconditioning'), DL('Con el grupo', 'With group'), DL('Alta', 'Cleared'), DL('Días', 'Days'), DL('Alta prevista', 'Expected')],
      M.injuries.map(x => [x.name, x.tipo || '', x.zona || '', x.mecanismo || '', D(x.date), D(x.fr), D(x.fg), x.alta != null ? D(x.alta) : DL('Sigue de baja', 'Still out'), x.days, D(x.prevista)]), [16, 14, 14, 14, 11, 13, 13, 14, 7, 13]);
    if (M.tests.length) add('Tests', [DL('Fecha', 'Date'), DL('Jugador', 'Player'), ...TEST_FIELDS.map(f => f[1] + (f[2] ? ' (' + f[2] + ')' : ''))],
      M.tests.flatMap(t => Object.entries(t.res).map(([n, r]) => [D(t.date), n, ...TEST_FIELDS.map(f => r[f[0]] ?? '')])), [11, 16]);
    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const d = new Date(), stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
    await dl.save({ filename: `Informe_club_${(cfg.team || 'equipo').replace(/[^\w]+/g, '_')}_${stamp}.xlsx`, data: buf });
    toast(DL('Excel descargado', 'Excel downloaded'));
  } catch (e) { if (!e || e.code !== 'declined') { console.error(e); toast(DL('No se pudo generar el Excel', 'Could not create the Excel file'), true); } }
  finally { if (btn) { btn.disabled = false; btn.textContent = t0; } }
}
const vPlant25 = VIEWS.plantilla;
VIEWS.plantilla = function (main) {
  vPlant25(main);
  if (!MODEL) return;
  const pan = [...main.querySelectorAll('.panel')].find(p => { const t = p.querySelector('h3'); return t && /^Excel$/.test(t.textContent.trim()); });
  const b = h('button', { class: 'btn primary', type: 'button', 'data-noi18n': '', onclick: e => clubXlsx(e.currentTarget) }, DL('📊 Informe en Excel para el club', '📊 Excel report for the club'));
  if (pan) { const bar = pan.querySelector('.bar-actions'); (bar || pan).prepend(b); pan.querySelector('p') && pan.querySelector('p').append(' ', DL('El informe para el club va ordenado por pestañas (semanas, carga por jugador, sesiones, RPE, partidos, minutos, lesiones y tests) y se abre en Excel o Google Sheets.', 'The club report is organised in tabs and opens in Excel or Google Sheets.')); }
};

(function css() {
  document.head.append(h('style', { id: 'f25-css' }, `
.td-card { border-left: 4px solid var(--accent); }
.td-h { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
.td-md { margin-left: auto; }
.td-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--line-2); flex-wrap: wrap; }
.td-row[hidden] { display: none; }
.td-h + .td-row { border-top: 0; }
.td-ic { width: 26px; height: 26px; flex: none; display: grid; place-items: center; font-size: 1rem; border-radius: 8px; background: var(--line-2); }
.td-ic.ok { background: color-mix(in srgb, var(--z-ok) 18%, var(--panel)); color: var(--z-ok); font-weight: 800; }
.td-ic.warn { background: color-mix(in srgb, var(--z-warn) 22%, var(--panel)); color: var(--ink); font-weight: 800; }
.td-tx { flex: 1 1 180px; min-width: 0; }
.td-tx small { color: var(--ink-3); font-size: .85rem; }
.td-bt { display: flex; gap: 6px; flex: none; }
.td-pend { margin-top: 6px; padding-top: 6px; border-top: 1px dashed var(--line); }
.td-ph { font-size: .78rem; font-weight: 700; color: var(--ink-3); text-transform: uppercase; letter-spacing: .04em; margin-top: 4px; }
.td-pend .td-row:first-of-type { border-top: 0; }
.draft-box { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: space-between; margin-bottom: 14px; }
.nt-add { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 8px; }
.nt-in { flex: 1 1 220px; min-width: 0; padding: 9px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--ink); font: inherit; }
.nt-fam { display: inline-flex; gap: 6px; align-items: center; flex-basis: 100%; }
.nt-list { display: flex; flex-direction: column; }
.nt-it { display: flex; gap: 10px; align-items: baseline; padding: 7px 0; border-top: 1px solid var(--line-2); }
.nt-it:first-child { border-top: 0; }
.nt-d { color: var(--ink-3); font-size: .82rem; font-variant-numeric: tabular-nums; flex: none; width: 42px; }
.nt-t { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.nt-tag { margin-left: 6px; font-size: .7rem; font-weight: 700; padding: 1px 6px; border-radius: 99px; background: color-mix(in srgb, var(--accent) 14%, var(--panel)); color: var(--accent); }
.nt-x { border: 0; background: none; color: var(--ink-3); font-size: 1.2rem; line-height: 1; cursor: pointer; padding: 0 4px; }
.qs .lv-pick-in { max-height: 88vh; }
.qs-h { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.qs-k { margin: 6px 0 8px; }
.qs-bars { width: 100%; height: auto; max-height: 110px; display: block; }
td.name, .rc-name, .lv-row, .mc-title { -webkit-touch-callout: none; }
`));
})();

/* ==F25-END== */
