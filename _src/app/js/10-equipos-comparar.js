/* ==F28-START== */

/* ================= equipos rápidos, secciones visibles, comparar jugadores e informe de temporada ================= */
const QX = (es, en) => LANG === 'en' ? en : es;

/* ---- resumen del día de cada equipo ---- */
const teamDayCache = new Map();
function dayInfo(M, tid) {
  const cfg = M.cfg, t = todaySerial(), k = ((t - cfg.start) % 7 + 7) % 7, w = Math.floor((t - cfg.start) / 7) + 1;
  const md = M.mdOf ? M.mdOf(t) : '', match = M.matches.find(x => x.date === t), ses = M.sessions.find(s => s.date === t);
  let day = null; try { day = planWeek(M, w)[k]; } catch (_) {}
  const train = cfg.trainDays.includes(k) || (day && day.plan > 0);
  let pend = 0; try { pend = pendingDays(M, tid).length + overdueInj(M).length; } catch (_) {}
  const parts = [];
  if (match) parts.push(QX(`Partido J${match.j}`, `Match R${match.j}`) + (match.rival ? ' vs ' + shortRival(match.rival) : ''));
  else if (train) parts.push(QX('Entreno', 'Training') + (md ? ' ' + md : ''));
  else parts.push(QX('Descanso', 'Rest'));
  if ((train || match) && !ses) parts.push(QX('sin registrar', 'not logged')); else if (ses) parts.push('✓');
  return { txt: parts.join(' · '), pend };
}
async function teamDay(t) {
  const c = teamDayCache.get(t.id); if (c && Date.now() - c.at < 60000) return c.v;
  let v;
  if (t.id === store.team) v = MODEL ? dayInfo(MODEL, t.id) : { txt: '—', pend: 0 };
  else {
    try { const D = await fetchTeamDocs(t.id); v = hasData(D) ? dayInfo(docsToModel(D), t.id) : { txt: QX('Sin datos todavía', 'No data yet'), pend: 0 }; }
    catch (e) { console.error(e); v = { txt: '—', pend: 0 }; }
  }
  teamDayCache.set(t.id, { at: Date.now(), v }); return v;
}
function teamRow(t, cur, onOpen) {
  const info = h('small', null, '…'), badge = h('span', { class: 'tb-badge warn tm-b', hidden: true });
  teamDay(t).then(v => { info.textContent = v.txt; if (v.pend) { badge.hidden = false; badge.textContent = v.pend; badge.title = QX(`${v.pend} pendiente${v.pend > 1 ? 's' : ''}`, `${v.pend} to do`); } });
  return h('button', { type: 'button', class: 'tb-ai tm-row' + (cur ? ' cur' : ''), onclick: () => onOpen(t) },
    h('span', { class: 'tm-dot', style: 'background:' + (t.color || DEFAULT_COLOR) }),
    h('span', { class: 'tb-at' }, h('b', null, t.name + (t.cat === 'F7' ? ' (F7)' : t.cat === 'FS' ? ' (FS)' : '')), info),
    badge, cur ? h('span', { class: 'pill tm-cur' }, QX('Abierto', 'Open')) : h('span', { class: 'tb-go', 'aria-hidden': 'true' }, '›'));
}
const openTeam = t => { tbClose(); if (t.id !== store.team) { teamDayCache.delete(t.id); switchTeam(t.id); location.hash = 'resumen'; } };
function teamsDrop() {
  const list = teamList();
  return h('div', { 'data-noi18n': '' }, h('div', { class: 'tb-dh' }, h('b', null, QX('Tus equipos', 'Your teams')), h('span', { class: 'sub' }, QX('Hoy, ', 'Today, ') + ddmm(todaySerial()))),
    h('div', { class: 'tb-alist' }, list.map(t => teamRow(t, t.id === store.team, openTeam))),
    canEdit() && !store.fromSnap ? h('div', { class: 'tb-acts' }, h('button', { class: 'btn sm', type: 'button', onclick: () => { tbClose(); location.hash = 'equipos'; } }, QX('Gestionar equipos', 'Manage teams'))) : null);
}
const tbRender27 = tbRender;
tbRender = function (which) {
  if (which !== 'teams') {
    tbRender27(which);
    if (which === 'hoy') {
      const d = document.getElementById('tbDrop'), others = teamList().filter(t => t.id !== store.team);
      if (d && others.length && !store.fromSnap) d.append(h('div', { class: 'tm-others', 'data-noi18n': '' }, h('div', { class: 'td-ph' }, QX('Tus otros equipos', 'Your other teams')), ...others.map(t => teamRow(t, false, openTeam))));
    }
    return;
  }
  const old = document.getElementById('tbDrop'); if (old) old.remove();
  const hd = document.querySelector('header.top');
  const d = h('div', { id: 'tbDrop', class: 'tb-drop teams', role: 'dialog', 'aria-label': QX('Tus equipos', 'Your teams') }, teamsDrop());
  d.style.top = (hd ? hd.getBoundingClientRect().bottom : 60) + 6 + 'px';
  document.body.append(d); tbOpen = 'teams';
};
// el nombre del equipo en la cabecera abre el cambio rápido cuando hay más de uno
function teamTitle() {
  const h1 = document.querySelector('header.top .brand h1'); if (!h1) return;
  const many = teamList().length > 1 && isMob();  // en ordenador ya está el selector de equipos de la cabecera
  h1.classList.toggle('tm-switch', many);
  let chev = h1.querySelector('.tm-chev');
  if (many && !chev) { chev = h('span', { class: 'tm-chev', 'aria-hidden': 'true' }); const sm = h1.querySelector('small'); if (sm) sm.before(chev); else h1.append(chev); }
  if (chev) chev.hidden = !many;
  if (many) { h1.setAttribute('role', 'button'); h1.tabIndex = 0; h1.title = QX('Cambiar de equipo', 'Switch team'); h1.setAttribute('aria-haspopup', 'dialog'); }
  else { h1.removeAttribute('role'); h1.removeAttribute('tabindex'); h1.removeAttribute('title'); }
  if (!h1.dataset.tm) {
    h1.dataset.tm = '1';
    const go = e => { if (!h1.classList.contains('tm-switch')) return; e.stopPropagation(); if (tbOpen === 'teams') tbClose(); else tbRender('teams'); };
    h1.addEventListener('click', go); h1.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
  }
}
const tbBadges27 = tbBadges;
tbBadges = function () { tbBadges27(); teamTitle(); hideTabs(); };
document.addEventListener('click', e => { if (tbOpen === 'teams' && !e.target.closest('#tbDrop, header.top .brand h1')) tbClose(); });

/* ---- secciones visibles ---- */
const HIDEABLE = [['plan', 'Planificación', 'Planning'], ['calendario', 'Calendario', 'Calendar'], ['sesiones', 'Sesiones', 'Sessions'], ['lesiones', 'Lesiones', 'Injuries'], ['tests', 'Evaluación física', 'Fitness'],
  ['estadisticas', 'Estadísticas', 'Stats'], ['comparar', 'Comparar', 'Compare'], ['clasificacion', 'Clasificación', 'Table'], ['liga', 'Liga', 'League']];
function hiddenTabs() { try { return ((store.cache.config.get('main') || {}).hiddenTabs) || []; } catch (_) { return []; } }
function hideTabs() {
  const hid = new Set(hiddenTabs());
  document.querySelectorAll('#tabs a.tab').forEach(a => { const v = a.getAttribute('href').slice(1); a.hidden = hid.has(v); });
}
function sectionsPanel() {
  if (!canEdit() || store.fromSnap) return null;
  const hid = new Set(hiddenTabs());
  const box = h('div', { class: 'sec-grid' }, HIDEABLE.map(([v, es, en]) => h('label', { class: 'sec-it' },
    h('input', { type: 'checkbox', checked: !hid.has(v), onchange: async e => {
      const c = { ...(store.cache.config.get('main') || {}) }, s0 = new Set(c.hiddenTabs || []);
      if (e.target.checked) s0.delete(v); else s0.add(v);
      try { await writeDoc('config', 'main', { ...c, hiddenTabs: [...s0] }); hideTabs(); } catch (er) { toast(errText(er), true); }
    } }), QX(es, en))));
  return h('div', { class: 'panel section-gap', id: 'secciones', 'data-noi18n': '' }, h('h3', null, QX('Secciones visibles', 'Visible sections')),
    h('div', { class: 'sub', style: 'margin:-6px 0 12px' }, QX('Quita lo que no uses para que la app sea más sencilla. No se borra nada: si vuelves a marcarla, aparece con todos sus datos. Inicio, Carga, Registrar, Partidos, Jugador y Ajustes siempre están.', 'Hide what you do not use to keep the app simple. Nothing is deleted: tick it again and it comes back with all its data. Home, Load, Log, Matches, Player and Settings are always shown.')),
    box);
}
const themePanel28 = themePanel;
themePanel = function () { const p = themePanel28.apply(this, arguments); if (p) requestAnimationFrame(() => { if (p.isConnected && !document.getElementById('secciones')) { const s0 = sectionsPanel(); if (s0) p.after(s0); } }); return p; };

/* ---- comparar jugadores ---- */
function cmpStats(M, p, P) {
  const r = repStats(M, p, P);
  const wk = (M.pw[p.name] || []).filter(x => x.n > 0), last4 = wk.slice(-4);
  return { name: p.name, p, min: r.min, pctMin: r.pctMin, pj: r.pj, tit: r.tit, goals: r.goals, ast: r.ast, ya: r.ya, ent: r.ent, pctEnt: r.pctEnt, rpe: r.rpe,
    loadW: last4.length ? mean(last4.map(x => x.load)) : null, acwr: wk.length ? wk[wk.length - 1].acwr : null, hooper: r.hooper, tests: lastTests(M, p.name) };
}
function lastTests(M, name) {
  const out = {};
  M.tests.slice().sort((a, b) => a.date - b.date).forEach(t => { const r = t.res && t.res[name]; if (r) TEST_FIELDS.forEach(f => { if (r[f[0]] != null && r[f[0]] !== '') out[f[0]] = +r[f[0]]; }); });
  return out;
}
function cmpAvg(list, label) {
  const avg = k => { const xs = list.map(x => x[k]).filter(v => v != null && !isNaN(v)); return xs.length ? mean(xs) : null; };
  const o = { name: label, avg: true };
  ['min', 'pctMin', 'pj', 'tit', 'goals', 'ast', 'ya', 'ent', 'pctEnt', 'rpe', 'loadW', 'acwr', 'hooper'].forEach(k => o[k] = avg(k));
  o.tests = {}; TEST_FIELDS.forEach(f => { const xs = list.map(x => x.tests[f[0]]).filter(v => v != null); if (xs.length) o.tests[f[0]] = mean(xs); });
  return o;
}
function vComparar(main) {
  const M = MODEL, P = repPeriod(M, { k: 'season' }), act = M.players.filter(p => p.estado !== 'Baja');
  if (!act.length) { main.append(emptyBox('users', QX('Aún no hay jugadores', 'No players yet'), null)); return; }
  const lineOf = p => (M.cfg.lineOf || {})[p.pos] || p.pos || '';
  const a = act.find(p => p.name === UI.cmpA) || act.find(p => p.name === UI.player) || act[0];
  const bSel = UI.cmpB || 'line';
  const A = cmpStats(M, a, P);
  let B;
  if (bSel === 'line') { const same = act.filter(p => p !== a && lineOf(p) === lineOf(a)); B = same.length ? cmpAvg(same.map(p => cmpStats(M, p, P)), QX('Media ', 'Avg ') + (lineOf(a) || QX('de su puesto', 'of position'))) : cmpAvg(act.filter(p => p !== a).map(p => cmpStats(M, p, P)), QX('Media del equipo', 'Team average')); }
  else if (bSel === 'team') B = cmpAvg(act.filter(p => p !== a).map(p => cmpStats(M, p, P)), QX('Media del equipo', 'Team average'));
  else { const pb = act.find(p => p.name === bSel) || act.find(p => p !== a); B = cmpStats(M, pb, P); }
  const selA = h('select', { class: 'f', 'aria-label': QX('Jugador', 'Player'), onchange: e => { UI.cmpA = e.target.value; route(); } }, act.map(p => h('option', { value: p.name, selected: p === a }, (p.dorsal != null ? p.dorsal + ' · ' : '') + p.name)));
  const selB = h('select', { class: 'f', 'aria-label': QX('Comparar con', 'Compare with'), onchange: e => { UI.cmpB = e.target.value; route(); } },
    h('option', { value: 'line', selected: bSel === 'line' }, QX('Media de su puesto', 'Average of position')), h('option', { value: 'team', selected: bSel === 'team' }, QX('Media del equipo', 'Team average')),
    act.filter(p => p !== a).map(p => h('option', { value: p.name, selected: bSel === p.name }, (p.dorsal != null ? p.dorsal + ' · ' : '') + p.name)));
  const rows = [
    [QX('Minutos', 'Minutes'), 'min', fmt0, 1], [QX('% de minutos', '% of minutes'), 'pctMin', v => pct(v), 1], [QX('Partidos jugados', 'Matches played'), 'pj', fmt0, 1], [QX('Titularidades', 'Starts'), 'tit', fmt0, 1],
    [QX('Goles', 'Goals'), 'goals', v => fmt1(v).replace(/,0$/, ''), 1], [QX('Asistencias', 'Assists'), 'ast', v => fmt1(v).replace(/,0$/, ''), 1], [QX('Amarillas', 'Yellow cards'), 'ya', v => fmt1(v).replace(/,0$/, ''), -1],
    [QX('Asistencia a entrenos', 'Training attendance'), 'pctEnt', v => pct(v), 1], [QX('RPE medio', 'Mean RPE'), 'rpe', fmt1, 0], [QX('Carga semanal (últ. 4 sem.)', 'Weekly load (last 4 wk)'), 'loadW', v => fmt0(v) + ' UA', 0],
    ['ACWR', 'acwr', fmt2, 0], ['Hooper', 'hooper', fmt1, -1]];
  TEST_FIELDS.forEach(f => { if (A.tests[f[0]] != null || B.tests[f[0]] != null) rows.push([f[1] + (f[2] ? ' (' + f[2] + ')' : ''), 'T:' + f[0], v => fmt2(v).replace(/,00$/, ''), f[3] === 'low' ? -1 : 1]); });
  const val = (o, k) => k.startsWith('T:') ? o.tests[k.slice(2)] : o[k];
  const line = ([lbl, k, f, better]) => {
    const va = val(A, k), vb = val(B, k); if (va == null && vb == null) return null;
    const mx = Math.max(Math.abs(va || 0), Math.abs(vb || 0)) || 1;
    const win = va == null || vb == null || better === 0 || va === vb ? 0 : (va > vb) === (better > 0) ? 1 : 2;
    return h('div', { class: 'cmp-r' },
      h('span', { class: 'cmp-v l' + (win === 1 ? ' win' : '') }, va == null ? '—' : f(va)),
      h('span', { class: 'cmp-bar l' }, h('i', { style: `width:${Math.round((va || 0) / mx * 100)}%` })),
      h('span', { class: 'cmp-k' }, lbl),
      h('span', { class: 'cmp-bar r' }, h('i', { style: `width:${Math.round((vb || 0) / mx * 100)}%` })),
      h('span', { class: 'cmp-v r' + (win === 2 ? ' win' : '') }, vb == null ? '—' : f(vb)));
  };
  // evolución de la carga semanal de los dos
  const series = [M.pw[a.name] || [], B.p ? (M.pw[B.p.name] || []) : M.tw];
  const chart = (() => {
    const n = Math.max(series[0].length, series[1].length); if (!n) return null;
    const W = 640, H = 170, L = 36, T0 = 10, Bm = 22, mx = niceMax(Math.max(1, ...series.flat().map(x => x.load || 0)) * 1.1);
    const xs = i => L + (W - L - 8) * (n === 1 ? .5 : i / (n - 1)), ys = v => T0 + (H - T0 - Bm) * (1 - v / mx);
    const sv = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cmp-ch', role: 'img', 'aria-label': QX('Carga semanal de los dos', 'Weekly load of both') });
    [0, .5, 1].forEach(f => { const y = ys(mx * f); sv.append(s('line', { x1: L, x2: W - 8, y1: y, y2: y, style: 'stroke:var(--line)' }), s('text', { x: L - 4, y: y + 4, 'text-anchor': 'end', style: 'font-size:10px;fill:var(--ink-3)' }, fmt0(mx * f))); });
    series.forEach((ser, si) => { const pts = ser.map((x, i) => `${xs(i)},${ys(x.load || 0)}`).join(' '); sv.append(s('polyline', { points: pts, style: `fill:none;stroke:${si ? 'var(--ink-3)' : 'var(--accent)'};stroke-width:3;stroke-linejoin:round${si ? ';stroke-dasharray:6 5' : ''}` })); });
    for (let i = 0; i < n; i += Math.ceil(n / 10)) sv.append(s('text', { x: xs(i), y: H - 6, 'text-anchor': 'middle', style: 'font-size:10px;fill:var(--ink-3)' }, 'S' + (i + 1)));
    return h('div', { class: 'chart' }, sv, h('div', { class: 'legendrow' }, h('span', null, h('span', { class: 'sw', style: 'background:var(--accent)' }), A.name), h('span', null, h('span', { class: 'sw', style: 'background:var(--ink-3)' }), B.p ? B.name : QX('Media del equipo', 'Team average'))));
  })();
  main.append(
    h('div', { class: 'view-head' }, h('div', null, h('h2', null, QX('Comparar', 'Compare')), h('div', { class: 'sub' }, QX('Un jugador frente a otro o frente a la media de su puesto. Datos de toda la temporada; carga y ACWR, de las últimas semanas.', 'One player against another or the average of their position. Season data; load and ACWR from recent weeks.')))),
    h('div', { class: 'panel cmp', 'data-noi18n': '' },
      h('div', { class: 'cmp-h' }, h('div', { class: 'cmp-s l' }, selA), h('span', { class: 'cmp-vs' }, 'vs'), h('div', { class: 'cmp-s r' }, selB)),
      h('div', { class: 'cmp-names' }, h('b', { class: 'l' }, A.name), h('b', { class: 'r' }, B.name)),
      ...rows.map(line).filter(Boolean),
      h('div', { class: 'note', style: 'margin-top:8px' }, QX('En verde, quién sale mejor en cada dato (en amarillas y Hooper, menos es mejor). En RPE, carga y ACWR no hay mejor ni peor: depende del momento.', 'Green marks who comes out better (fewer yellows and a lower Hooper are better). RPE, load and ACWR have no better or worse: it depends on the moment.'))),
    chart ? h('div', { class: 'panel section-gap' }, h('h3', null, QX('Carga semanal', 'Weekly load')), chart) : null);
}
VIEWS.comparar = vComparar;
(function cmpTab() {
  const tabs = document.getElementById('tabs'); if (!tabs || tabs.querySelector('a[href="#comparar"]')) return;
  const a = h('a', { class: 'tab', href: '#comparar' }, QX('Comparar', 'Compare'));
  const after = tabs.querySelector('a[href="#jugador"]'); if (after) after.after(a); else tabs.append(a);
  if (location.hash === '#comparar' && typeof route === 'function') setTimeout(route, 0);
})();
const vJug28 = VIEWS.jugador;
VIEWS.jugador = function (main) {
  vJug28(main);
  const ctl = main.querySelector('.view-head .controls'); if (!ctl || !UI.player) return;
  ctl.append(h('button', { class: 'btn', type: 'button', 'data-noi18n': '', onclick: () => { UI.cmpA = UI.player; UI.cmpB = 'line'; location.hash = 'comparar'; } }, QX('⚖️ Comparar', '⚖️ Compare')));
};

/* ---- informe de fin de temporada (PDF) ---- */
async function seasonPdf(btn) {
  const M = MODEL, cfg = M.cfg;
  const dl = await window.claude?.use?.('downloads');
  const t0 = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = QX('Generando…', 'Generating…'); }
  try {
    const lib = await loadJsPdf(); const K = repKit(lib), { doc } = K, z = K.zone;
    const P = repPeriod(M, { k: 'season' });
    const crest = document.querySelector('.crest');
    let tx = K.ML;
    if (crest && /^data:image\/(png|jpe?g)/i.test(crest.src || '')) { try { doc.addImage(crest.src, /png/i.test(crest.src.slice(0, 20)) ? 'PNG' : 'JPEG', K.ML, K.y - 7, 18, 18); tx = K.ML + 22; } catch (_) {} }
    K.text(K.fit(cfg.team.toUpperCase(), 120, { bold: true, size: 16 }), tx, K.y + 1, { bold: true, size: 16 });
    K.text(QX('Informe de temporada', 'Season report'), K.PW - K.MR, K.y, { size: 10, color: K.muted, align: 'right' }); K.y += 8;
    const first = M.sessions.length ? M.sessions[0].date : cfg.start, last = Math.max(...M.sessions.map(s => s.date), ...M.played.map(m => m.date ?? 0), first);
    K.text(QX('Del ', 'From ') + ddmmyy(first) + QX(' al ', ' to ') + ddmmyy(last), tx, K.y, { size: 9.5, color: K.muted }); K.y += 10;
    const pl = M.played, gf = pl.reduce((t, m) => t + (m.gf1 || 0) + (m.gf2 || 0), 0), gc = pl.reduce((t, m) => t + (m.gc1 || 0) + (m.gc2 || 0), 0);
    const ved = pl.reduce((r, m) => { const a = (m.gf1 || 0) + (m.gf2 || 0), b = (m.gc1 || 0) + (m.gc2 || 0); r[a > b ? 0 : a === b ? 1 : 2]++; return r; }, [0, 0, 0]);
    const expT = M.sessions.reduce((t, s) => t + (s.dur || 0) * s.nPl, 0) / 60, expM = M.actas.reduce((t, a) => t + (a.min || 0), 0) / 60;
    const inj = M.injuries, injT = inj.filter(x => !x.match), daysOut = inj.reduce((t, x) => t + (x.days || 0), 0);
    const row = (M.table || []).find(r => r.us);
    K.kpis([
      { l: QX('Sesiones', 'Sessions'), v: String(M.sessions.length), s: fmt0(expT) + QX(' h de entreno en total', ' h of training in total') },
      { l: QX('Partidos', 'Matches'), v: String(pl.length), s: `${ved[0]}V · ${ved[1]}E · ${ved[2]}D` },
      { l: QX('Goles', 'Goals'), v: gf + ' · ' + gc, s: QX('a favor · en contra', 'for · against') },
      { l: QX('Clasificación', 'League'), v: row ? ((row.pos ?? (M.table.indexOf(row) + 1)) + 'º') : '—', s: row ? (row.pts ?? (row.G * 3 + row.E)) + QX(' puntos', ' points') : '' },
      { l: QX('Carga media', 'Avg load'), v: fmt0(mean(M.tw.filter(x => x.n).map(x => x.load))), s: QX('UA por semana y jugador', 'AU per week & player') },
      { l: QX('Lesiones', 'Injuries'), v: String(inj.length), s: daysOut + QX(' días de baja en total', ' days out in total') },
      { l: QX('Incidencia', 'Incidence'), v: expT + expM > 0 ? fmt1(inj.length / (expT + expM) * 1000) : '—', s: QX('lesiones por 1000 h de exposición', 'injuries per 1000 h exposure') },
      { l: QX('Asistencia', 'Attendance'), v: pct(mean(M.stats.filter(st => st.p.estado !== 'Baja' && st.pctEnt != null).map(st => st.pctEnt))), s: QX('media a entrenos', 'average at training') }], 4);
    K.h2(QX('Carga semanal del equipo', 'Team weekly load'), QX('sRPE medio por jugador (UA)', 'mean sRPE per player (AU)'));
    K.bars(M.tw.map(x => ({ label: 'S' + x.w, v: x.load, fill: x.acwr == null ? K.accent : z[x.zone.k] || K.accent })), { legend: QX('Color de cada barra según la zona de ACWR de esa semana (verde óptimo, naranja precaución, rojo riesgo, azul carga baja).', 'Each bar coloured by that week\'s ACWR zone.') });
    K.h2(QX('Resultados', 'Results'));
    K.table(['J', QX('Fecha', 'Date'), QX('Rival', 'Opponent'), QX('Campo', 'Venue'), QX('Resultado', 'Score')],
      pl.map(m => { const a = (m.gf1 || 0) + (m.gf2 || 0), b = (m.gc1 || 0) + (m.gc2 || 0); return [String(m.j), m.date != null ? ddmm(m.date) : '—', m.rival || '', m.campo || '', { t: a + '-' + b, fill: a > b ? z.ok : a < b ? z.bad : z.warn }]; }), [12, 22, 86, 26, 36], ['l', 'l', 'l', 'l', 'r']);
    K.h2(QX('Minutos y producción', 'Minutes & output'));
    K.table([QX('Jugador', 'Player'), 'PJ', QX('Tit.', 'St.'), QX('Min.', 'Min'), '%', QX('Goles', 'G'), QX('Asist.', 'A'), QX('Am.', 'YC'), QX('Roj.', 'RC')],
      M.stats.filter(st => st.p.estado !== 'Baja').sort((a, b) => b.min - a.min).map(st => [st.p.name, String(st.pj ?? ''), String(st.tit ?? ''), fmt0(st.min), pct(st.pctMin), String(st.goals || 0), String(st.ast || 0), String(st.ya || 0), String(st.rc || 0)]), [52, 14, 14, 20, 18, 16, 16, 16, 16]);
    K.h2(QX('Entreno y carga por jugador', 'Training & load by player'));
    K.table([QX('Jugador', 'Player'), QX('Entrenos', 'Sessions'), QX('% asist.', '% att.'), QX('RPE medio', 'Mean RPE'), QX('Carga/sem', 'Load/wk'), QX('ACWR medio', 'Mean ACWR'), QX('Días de baja', 'Days out')],
      M.stats.filter(st => st.p.estado !== 'Baja').map(st => { const wk = (M.pw[st.p.name] || []).filter(x => x.n), ac = wk.map(x => x.acwr).filter(v => v != null), rp = M.sessions.map(s => s.rpe[st.p.name]).filter(v => v != null);
        return [st.p.name, String(st.ent ?? ''), pct(st.pctEnt), rp.length ? fmt1(mean(rp)) : '—', wk.length ? fmt0(mean(wk.map(x => x.load))) : '—', ac.length ? fmt2(mean(ac)) : '—', String(inj.filter(x => x.name === st.p.name).reduce((t, x) => t + (x.days || 0), 0))]; }), [52, 20, 20, 22, 22, 24, 22]);
    if (inj.length) {
      K.h2(QX('Lesiones', 'Injuries'), QX(`${inj.length} lesiones · ${daysOut} días de baja · ${fmt1(inj.length / Math.max(1, expT + expM) * 1000)} por 1000 h`, `${inj.length} injuries · ${daysOut} days out`));
      K.table([QX('Jugador', 'Player'), QX('Tipo', 'Type'), QX('Zona', 'Area'), QX('Fecha', 'Date'), QX('Días', 'Days'), QX('Estado', 'Status')],
        inj.slice().sort((a, b) => a.date - b.date).map(x => [x.name, x.tipo || '—', x.zona || '—', ddmm(x.date), String(x.days ?? ''), x.open ? { t: QX('De baja', 'Out'), fill: z.bad } : { t: QX('Alta', 'Cleared'), fill: z.ok }]), [40, 36, 36, 22, 18, 30], ['l', 'l', 'l', 'l', 'r', 'r']);
      const byZone = {}; inj.forEach(x => { const k = x.zona || QX('Sin zona', 'No area'); byZone[k] = (byZone[k] || 0) + 1; });
      K.para(QX('Por zona: ', 'By area: ') + Object.entries(byZone).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · '), { color: K.muted });
    }
    const tsorted = M.tests.slice().sort((a, b) => a.date - b.date);
    if (tsorted.length >= 2) {
      const f0 = tsorted[0], f1 = tsorted[tsorted.length - 1];
      const fields = TEST_FIELDS.filter(f => Object.values(f0.res || {}).some(r => r[f[0]] != null && r[f[0]] !== '') && Object.values(f1.res || {}).some(r => r[f[0]] != null && r[f[0]] !== ''));
      if (fields.length) {
        K.h2(QX('Tests: primera y última batería', 'Tests: first vs last battery'), ddmm(f0.date) + ' → ' + ddmm(f1.date));
        fields.slice(0, 3).forEach(f => {
          const rows = M.players.filter(p => p.estado !== 'Baja').map(p => { const a = f0.res[p.name] && f0.res[p.name][f[0]], b = f1.res[p.name] && f1.res[p.name][f[0]]; if (a == null || b == null || a === '' || b === '') return null; const d = b - a, good = f[3] < 0 ? d < 0 : d > 0;
            return [p.name, fmt2(+a).replace(/,00$/, ''), fmt2(+b).replace(/,00$/, ''), { t: (d > 0 ? '+' : '') + fmt2(d).replace(/,00$/, ''), fill: d === 0 ? z.none : good ? z.ok : z.bad }]; }).filter(Boolean);
          if (rows.length) { K.text(f[1] + (f[2] ? ' (' + f[2] + ')' : ''), K.ML, K.y, { bold: true, size: 8.5 }); K.y += 4; K.table([QX('Jugador', 'Player'), QX('Inicio', 'Start'), QX('Final', 'End'), 'Δ'], rows, [70, 36, 36, 40]); }
        });
      }
    }
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); K.text(`${cfg.team} · ${QX('Informe de temporada', 'Season report')} · ${i}/${n}`, K.PW / 2, 292, { size: 7, color: K.muted, align: 'center' }); }
    await wrShareOrSave(doc, `Informe_temporada_${(cfg.team || 'equipo').replace(/[^\w]+/g, '_')}.pdf`, false, dl);
  } catch (e) { console.error(e); toast(QX('No se pudo generar el informe', 'Could not create the report'), true); }
  finally { if (btn) { btn.disabled = false; btn.textContent = t0; } }
}
const vStats28 = VIEWS.estadisticas;
VIEWS.estadisticas = function (main) {
  vStats28(main);
  if (!MODEL || !MODEL.sessions.length) return;
  const head = main.querySelector('.view-head'); if (!head) return;
  let ctl = head.querySelector('.controls'); if (!ctl) { ctl = h('div', { class: 'controls' }); head.append(ctl); }
  ctl.append(h('button', { class: 'btn primary', type: 'button', 'data-noi18n': '', onclick: e => seasonPdf(e.currentTarget) }, QX('📘 Informe de temporada (PDF)', '📘 Season report (PDF)')));
};

(function css() {
  document.head.append(h('style', { id: 'f28-css' }, `
header.top .brand h1.tm-switch { cursor: pointer; }
.tm-chev { display: inline-block; width: 8px; height: 8px; margin-left: 10px; border-right: 2.5px solid var(--ink-3); border-bottom: 2.5px solid var(--ink-3); transform: rotate(45deg); vertical-align: 5px; }
.tm-chev[hidden] { display: none; }
@media (max-width: 640px) { #teamSwitch { display: none !important; } }
.tm-row { position: relative; }
.tm-row.cur { background: color-mix(in srgb, var(--accent) 8%, transparent); }
.tm-dot { width: 14px; height: 14px; border-radius: 4px; flex: none; }
.tm-cur { font-size: .72rem; }
.tm-b { position: static; box-shadow: none; }
.tm-others { margin-top: 10px; padding-top: 8px; border-top: 1px dashed var(--line); display: flex; flex-direction: column; }
.tm-others .tm-row { width: 100%; }
.sec-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 8px; }
.sec-it { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; cursor: pointer; font-weight: 600; }
.sec-it input { width: 18px; height: 18px; accent-color: var(--accent); }
.cmp-h { display: grid; grid-template-columns: 1fr auto 1fr; gap: 10px; align-items: center; margin-bottom: 14px; }
.cmp-h select { width: 100%; }
.cmp-vs { font: 800 .9rem var(--display); color: var(--ink-3); }
.cmp-names { display: grid; grid-template-columns: 1fr 1fr; margin-bottom: 6px; }
.cmp-names .l { color: var(--accent); } .cmp-names .r { text-align: right; color: var(--ink-2); }
.cmp-r { display: grid; grid-template-columns: 64px 1fr minmax(110px, 1.3fr) 1fr 64px; align-items: center; gap: 8px; padding: 7px 0; border-top: 1px solid var(--line-2); }
.cmp-k { text-align: center; font-size: .82rem; color: var(--ink-2); font-weight: 600; line-height: 1.2; }
.cmp-v { font: 760 1.05rem var(--display); font-stretch: 78%; font-variant-numeric: tabular-nums; }
.cmp-v.r { text-align: right; }
.cmp-v.win { color: var(--z-ok); }
.cmp-bar { height: 10px; background: var(--line-2); border-radius: 99px; overflow: hidden; display: flex; }
.cmp-bar.l { justify-content: flex-end; }
.cmp-bar i { display: block; height: 100%; border-radius: 99px; }
.cmp-bar.l i { background: var(--accent); } .cmp-bar.r i { background: var(--ink-3); }
.cmp-ch { width: 100%; height: auto; display: block; }
@media (max-width: 640px) { .cmp-r { grid-template-columns: 56px 1fr 1fr 56px; grid-template-areas: "k k k k" "vl bl br vr"; row-gap: 5px; }
  .cmp-v.l { grid-area: vl; } .cmp-bar.l { grid-area: bl; } .cmp-k { grid-area: k; } .cmp-bar.r { grid-area: br; } .cmp-v.r { grid-area: vr; }
  .cmp-h { grid-template-columns: 1fr; } .cmp-vs { text-align: center; } }
`));
})();

/* ==F28-END== */
