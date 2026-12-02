/* ==REP9-START== */

/* ================= informe individual por periodos (semana · mes · vueltas · temporada) ================= */
const RL = (es, en) => LANG === 'en' ? en : es;
const repName = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
function repVKey(M) { return 'myteam-vuelta-' + repName(M.cfg.team); }
function repVueltaJ(M) {
  try { const v = +localStorage.getItem(repVKey(M)); if (v > 0) return v; } catch (_) {}
  const n = (M.table || []).length;
  if (n >= 3) return n % 2 ? n : n - 1;
  const maxJ = Math.max(0, ...M.matches.map(m => m.j || 0));
  return maxJ >= 2 ? Math.ceil(maxJ / 2) : null;
}
function repSetVueltaJ(M, v) { try { if (v > 0) localStorage.setItem(repVKey(M), String(v)); else localStorage.removeItem(repVKey(M)); } catch (_) {} }
function repBounds(M) {
  const ds = [...M.sessions.map(s => s.date), ...M.matches.filter(m => m.played && m.date != null).map(m => m.date)];
  const first = ds.length ? Math.min(...ds) : M.cfg.start, last = ds.length ? Math.max(...ds) : todaySerial();
  return { first: Math.min(first, M.cfg.start), last, end: Math.max(last, todaySerial()) };
}
function repMonths(M) {
  const set = new Set(), add = d => { const x = sdate(d); set.add(x.getUTCFullYear() + '-' + pad2(x.getUTCMonth() + 1)); };
  M.sessions.forEach(s => add(s.date)); M.played.forEach(m => { if (m.date != null) add(m.date); });
  if (!set.size) add(todaySerial());
  return [...set].sort();
}
const repMonthName = ym => { const [y, m] = ym.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(LOC, { month: 'long', year: 'numeric', timeZone: 'UTC' }); return t[0].toUpperCase() + t.slice(1); };
const repRange = (a, b) => ddmmyy(a) + ' – ' + ddmmyy(b);
function repPeriod(M, sel) {
  const cfg = M.cfg, B = repBounds(M), k = sel.k || 'season';
  if (k === 'week') {
    const w = Math.min(Math.max(1, sel.w || lastWeekWithData()), M.maxW), d0 = cfg.start + (w - 1) * 7;
    return { k, w, d0, d1: d0 + 6, label: RL('Semana ', 'Week ') + w, sub: repRange(d0, d0 + 6), file: RL('semana_', 'week_') + w };
  }
  if (k === 'month') {
    const ms = repMonths(M), ym = ms.includes(sel.m) ? sel.m : ms[ms.length - 1], [y, mo] = ym.split('-').map(Number);
    const d0 = serialOf(`${y}-${pad2(mo)}-01`), d1 = serialOf(mo === 12 ? `${y + 1}-01-01` : `${y}-${pad2(mo + 1)}-01`) - 1;
    return { k, m: ym, d0, d1, label: repMonthName(ym), sub: repRange(d0, d1), file: ym };
  }
  if (k === 'v1' || k === 'v2') {
    const V = repVueltaJ(M);
    if (!V) return { ...repPeriod(M, { k: 'season' }), k, V: null, label: k === 'v1' ? RL('1ª vuelta', 'First half') : RL('2ª vuelta', 'Second half'), noV: true };
    const mv = M.matches.find(m => m.j === V && m.date != null);
    const before = M.matches.filter(m => m.j <= V && m.date != null).map(m => m.date);
    const after = M.matches.filter(m => m.j > V && m.date != null).map(m => m.date);
    const endV1 = mv ? mv.date : before.length ? Math.max(...before) : B.end;
    // la 1ª vuelta llega hasta el día anterior al primer partido de la 2ª (o hasta su último partido si aún no hay calendario)
    const cut = after.length ? Math.max(endV1, Math.min(...after) - 1) : endV1;
    if (k === 'v1') return { k, V, jr: [1, V], d0: B.first, d1: cut, prev: true, label: RL('1ª vuelta', 'First half'), sub: RL(`J1–J${V}`, `R1–R${V}`) + ' · ' + repRange(B.first, cut), file: RL('1a_vuelta', 'first_half') };
    return { k, V, jr: [V + 1, 999], d0: cut + 1, d1: Math.max(B.end, cut + 1), label: RL('2ª vuelta', 'Second half'), sub: RL(`desde J${V + 1}`, `from R${V + 1}`) + ' · ' + repRange(cut + 1, Math.max(B.end, cut + 1)), file: RL('2a_vuelta', 'second_half') };
  }
  return { k: 'season', d0: B.first, d1: B.end, prev: true, label: RL('Temporada completa', 'Full season'), sub: repRange(B.first, B.end), file: RL('temporada', 'season') };
}
function repStats(M, p, P) {
  const n = p.name;
  const inD = d => d != null && d >= P.d0 && d <= P.d1;
  const inM = m => m.played && (P.jr ? m.j >= P.jr[0] && m.j <= P.jr[1] : inD(m.date));
  const played = M.played.filter(inM), js = new Set(played.map(m => m.j));
  const A = M.actas.filter(a => a.name === n && js.has(a.j));
  const ses = M.sessions.filter(s => inD(s.date)), ent = ses.filter(s => s.tipo !== 'Partido');
  const mine = ent.filter(s => s.rpe[n] != null), done = ses.filter(s => s.rpe[n] != null);
  const pv = P.prev ? (M.prev[n] || {}) : {};
  const sum = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
  const missed = ent.filter(s => s.rpe[n] == null);
  // semanas del periodo: en la vista semanal la propia semana; en el resto, las que tienen al menos 4 días dentro
  const ov = x => { const a = M.cfg.start + (x.w - 1) * 7; return Math.min(a + 6, P.d1) - Math.max(a, P.d0) + 1; };
  let wk = (M.pw[n] || []).filter(x => ov(x) >= (P.k === 'week' ? 7 : 4));
  if (!wk.length) wk = (M.pw[n] || []).filter(x => ov(x) > 0);
  const effEnd = Math.min(P.d1, Math.max(todaySerial(), P.d0)), nWeeks = Math.max(1, (effEnd - P.d0 + 1) / 7);
  const wkOn = wk.filter(x => x.n > 0), lastW = wkOn[wkOn.length - 1] || null;
  const wl = (M.wellBy[n] || []).filter(e => inD(e.date));
  const r = { p, P, played, A, ses, ent, wk, lastW,
    conv: new Set(A.map(a => a.j)).size, tit: A.filter(a => a.tit).length, pj: A.filter(a => a.min > 0).length, min: sum(A, a => a.min),
    minPos: sum(played, m => m.dur), goals: sum(A, a => a.goals) + (pv.goals || 0), ast: sum(A, a => a.ast) + (pv.ast || 0),
    ya: sum(A, a => a.ya) + (pv.ya || 0), rc: sum(A, a => a.rc) + (pv.rc || 0), pvAny: !!(pv.goals || pv.ast || pv.ya || pv.rc),
    gc: p.pos === 'POR' ? sum(A, a => a.gc) + (pv.gc || 0) : null, val: mean(A.filter(a => a.val != null).map(a => a.val)),
    ent: mine.length + (P.prev ? (pv.ent || 0) : 0), entTeam: ent.length + (P.prev ? (M.cfg.prevEnt || 0) : 0), nSes: done.length, rpe: mean(mine.map(s => s.rpe[n])), rpeAll: mean(done.map(s => s.rpe[n])),
    load: sum(ses, s => s.load[n]), loadW: sum(ses, s => s.load[n]) / nWeeks, acwr: lastW ? lastW.acwr : null, zone: lastW ? lastW.zone : zoneOf(null, M.cfg),
    acwrMax: wkOn.length ? Math.max(...wkOn.map(x => x.acwr ?? 0)) : null, mono: mean(wkOn.filter(x => x.mono != null).map(x => x.mono)),
    hooper: mean(wl.map(e => e.h)), hooperMax: wl.length ? Math.max(...wl.map(e => e.h)) : null, nWell: wl.length,
    trimp: sum(M.fc.filter(f => f.name === n && inD(f.date)), f => f.trimp),
    ausJ: missed.filter(s => s.aus[n] && s.aus[n] !== 'Sin justificar').length, ausI: missed.filter(s => s.aus[n] === 'Sin justificar').length,
    ausN: missed.filter(s => !s.aus[n]).length, ausList: missed.filter(s => s.aus[n]).map(s => ({ date: s.date, reason: s.aus[n] })),
    injuries: M.injuries.filter(x => x.name === n && x.date <= P.d1 && (x.alta == null || x.alta >= P.d0)),
    tests: M.tests.filter(t => t.res[n] && inD(t.date)), testPrev: M.tests.filter(t => t.res[n] && t.date < P.d0).slice(-1)[0] || null,
    objectives: (M.objectives || []).filter(o => o.pid === p.id) };
  r.pctMin = r.minPos ? r.min / r.minPos : null; r.pctEnt = r.entTeam ? r.ent / r.entTeam : null; r.ga = r.goals + r.ast;
  r.minTit = A.filter(a => a.tit).reduce((t, a) => t + (a.stints && a.stints[0] ? a.stints[0][1] - a.stints[0][0] : 0), 0);
  r.has = r.conv > 0 || r.nSes > 0 || r.pvAny || r.ausList.length > 0 || r.injuries.length > 0 || r.tests.length > 0;
  return r;
}
function repTeam(M, P) {
  const all = M.players.map(p => repStats(M, p, P)), act = all.filter(r => r.has && (r.p.estado !== 'Baja' || r.conv || r.nSes));
  const by = Object.fromEntries(all.map(r => [r.p.name, r]));
  const field = act.filter(r => r.p.pos !== 'POR');
  const metric = (r, get, lowBetter) => {
    const v = get(r); if (v == null) return { v, avg: null, rank: null, of: 0 };
    const pool = act.map(get).filter(x => x != null);
    const better = pool.filter(x => lowBetter ? x < v : x > v).length;
    return { v, avg: mean(pool), rank: better + 1, of: pool.length };
  };
  return { all, act, by, field, metric };
}

/* ---------- panel en la ficha del jugador ---------- */
function playerReportPanel(M, p) {
  const sel = UI.rep = UI.rep || { k: 'season' };
  const P = repPeriod(M, sel), T = repTeam(M, P), r = T.by[p.name];
  const opts = [['week', RL('Semana', 'Week')], ['month', RL('Mes', 'Month')], ['v1', RL('1ª vuelta', 'First half')], ['v2', RL('2ª vuelta', 'Second half')], ['season', RL('Temporada', 'Season')]];
  const set = o => { Object.assign(sel, o); route(); };
  const extra = [];
  if (P.k === 'week') extra.push(h('select', { 'aria-label': RL('Semana', 'Week'), 'data-noi18n': '', onchange: e => set({ w: +e.target.value }) },
    M.weeks.slice().reverse().map(w => h('option', { value: w, selected: w === P.w }, RL('Semana ', 'Week ') + w + ' · ' + weekRange(w)))));
  if (P.k === 'month') extra.push(h('select', { 'aria-label': RL('Mes', 'Month'), 'data-noi18n': '', onchange: e => set({ m: e.target.value }) },
    repMonths(M).reverse().map(m => h('option', { value: m, selected: m === P.m }, repMonthName(m)))));
  if (P.k === 'v1' || P.k === 'v2') {
    const inp = h('input', { type: 'number', min: 1, max: 99, step: 1, value: P.V ?? '', style: 'width:64px', 'aria-label': RL('Última jornada de la 1ª vuelta', 'Last round of the first half'),
      onchange: e => { repSetVueltaJ(M, Math.round(+e.target.value) || 0); route(); } });
    extra.push(h('label', { class: 'sub', style: 'display:inline-flex;align-items:center;gap:6px', 'data-noi18n': '' }, RL('La 1ª vuelta acaba en la J', 'First half ends at R'), inp));
  }
  const pos = (m) => m.rank ? RL(`${m.rank}º de ${m.of}`, `${m.rank} of ${m.of}`) : '—';
  const body = [];
  if (P.noV) body.push(h('div', { class: 'warnbox' }, RL('Indica en qué jornada acaba la 1ª vuelta para separar las dos vueltas.', 'Enter the round where the first half ends to split the season.')));
  else if (!r.has) body.push(h('div', { class: 'muted', style: 'margin-top:10px' }, RL('Sin datos de este jugador en el periodo elegido.', 'No data for this player in the selected period.')));
  else {
    const mMin = T.metric(r, x => x.conv || x.minPos ? x.min : null), mLoad = T.metric(r, x => x.nSes ? x.load : null), mEnt = T.metric(r, x => x.pctEnt);
    body.push(h('div', { class: 'kpis', style: 'margin:12px 0 8px' },
      kpi(RL('Partidos', 'Matches'), h('span', null, r.pj, h('small', null, ' / ' + r.played.length + ' · ' + r.tit + RL(' tit.', ' st.')))),
      kpi(RL('Minutos', 'Minutes'), h('span', null, fmt0(r.min), h('small', null, ' · ' + pct(r.pctMin)))),
      kpi(RL('Goles · Asist.', 'Goals · Assists'), r.goals + ' · ' + r.ast),
      kpi(RL('Tarjetas', 'Cards'), r.ya + (r.rc ? ' + ' + r.rc + ' R' : '')),
      kpi(RL('Entrenos', 'Training'), h('span', null, r.ent, h('small', null, ' / ' + r.entTeam + ' · ' + pct(r.pctEnt)))),
      kpi(RL('Faltas', 'Absences'), h('span', null, r.ausJ + r.ausI + r.ausN, h('small', null, RL(` · ${r.ausI} injust.`, ` · ${r.ausI} unexcused`)))),
      kpi(RL('RPE medio', 'Avg RPE'), fmt1(r.rpe)),
      kpi(RL('Carga total', 'Total load'), h('span', null, fmt0(r.load), h('small', null, RL(' UA', ' AU')))),
      kpi('ACWR', h('span', null, r.acwr == null ? '—' : fmt2(r.acwr), r.acwr == null ? null : h('small', null, ' · ' + (r.lastW ? RL('S', 'W') + r.lastW.w : '')))),
      kpi('Hooper', r.hooper == null ? '—' : fmt1(r.hooper))));
    body.push(h('div', { class: 'note', style: 'margin-top:0' }, RL(`En la plantilla: minutos ${pos(mMin)} · carga ${pos(mLoad)} · asistencia a entrenos ${pos(mEnt)}.`,
      `Within the squad: minutes ${pos(mMin)} · load ${pos(mLoad)} · training attendance ${pos(mEnt)}.`) + (P.prev && r.pvAny ? RL(' Incluye goles y tarjetas de las primeras jornadas sin reparto por partido.', ' Includes goals and cards from early rounds without per-match detail.') : '')));
  }
  const busy = async (e, fn, label) => { const b = e.currentTarget; b.disabled = true; const t0 = b.textContent; b.textContent = RL('Generando…', 'Generating…'); try { await fn(); } finally { b.disabled = false; b.textContent = t0; } };
  return h('div', { class: 'panel', id: 'repPanel', style: 'margin-bottom:14px', 'data-noi18n': '' },
    h('div', { class: 'controls', style: 'justify-content:space-between;align-items:flex-start' },
      h('div', null, h('h3', { style: 'margin:0' }, RL('Informe del jugador', 'Player report')),
        h('div', { class: 'sub' }, P.label + ' · ' + P.sub)),
      h('div', { class: 'controls' },
        h('button', { class: 'btn primary', type: 'button', disabled: P.noV || !r.has, 'data-pdf': 'one', onclick: e => busy(e, () => playerReportPdf([p.name], P)) }, RL('Descargar PDF', 'Download PDF')),
        h('button', { class: 'btn', type: 'button', disabled: P.noV || !T.act.length, title: RL('Un PDF con una página por jugador', 'One PDF with a page per player'), 'data-pdf': 'all', onclick: e => busy(e, () => playerReportPdf(T.act.map(x => x.p.name), P)) }, RL('PDF de toda la plantilla', 'Whole squad PDF')))),
    h('div', { class: 'controls', style: 'margin-top:10px;flex-wrap:wrap' },
      opts.map(([k, l]) => h('button', { class: 'btn sm' + (P.k === k ? ' primary' : ''), type: 'button', 'data-per': k, 'aria-pressed': P.k === k ? 'true' : 'false', onclick: () => set({ k }) }, l)), extra),
    body, familyBox(M, p, P, !!(r && r.has)));
}

/* ---------- PDF ---------- */
function repKit(lib) {
  const doc = new lib.jsPDF({ unit: 'mm', format: 'a4' });
  const col = teamMeta().color || DEFAULT_COLOR;
  const K = { doc, PW: 210, ML: 14, MR: 14, y: 16, ink: [18, 32, 26], muted: [110, 125, 118], line: [226, 232, 228],
    accent: hexToRgb(col).map(v => lum(col) > .35 ? Math.round(v * .6) : v),
    zone: { low: [111, 143, 176], ok: [31, 157, 85], warn: [212, 138, 0], bad: [210, 60, 60], none: [150, 150, 150] } };
  K.CW = K.PW - K.ML - K.MR;
  K.need = hh => { if (K.y + hh > 284) { doc.addPage(); K.y = 16; } };
  K.font = (o = {}) => { doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size || 9); doc.setTextColor(...(o.color || K.ink)); };
  K.fit = (t, w, o = {}) => { K.font(o); t = String(t ?? ''); if (doc.getTextWidth(t) <= w) return t; while (t.length > 1 && doc.getTextWidth(t + '…') > w) t = t.slice(0, -1); return t + '…'; };
  K.text = (t, x, yy, o = {}) => { K.font(o); doc.text(String(t ?? ''), x, yy, o.align ? { align: o.align } : undefined); };
  K.h2 = (t, sub) => { K.need(16); K.y += 4; K.text(t.toUpperCase(), K.ML, K.y, { bold: true, size: 10.5, color: K.accent }); if (sub) K.text(sub, K.PW - K.MR, K.y, { size: 7.5, color: K.muted, align: 'right' }); K.y += 2; doc.setDrawColor(...K.line); doc.line(K.ML, K.y, K.PW - K.MR, K.y); K.y += 5; };
  K.table = (heads, rows, widths, al) => {
    al = al || widths.map((_, k) => k === 0 ? 'l' : 'r');
    const head = () => { let x = K.ML; doc.setFillColor(238, 242, 239); doc.rect(K.ML, K.y - 4, K.CW, 6, 'F');
      heads.forEach((hd, k) => { K.text(K.fit(hd, widths[k] - 2, { bold: true, size: 7.2 }), al[k] === 'l' ? x + 1 : al[k] === 'c' ? x + widths[k] / 2 : x + widths[k] - 1, K.y, { bold: true, size: 7.2, color: K.muted, align: al[k] === 'l' ? undefined : al[k] === 'c' ? 'center' : 'right' }); x += widths[k]; });
      K.y += 5; };
    K.need(14); head();
    rows.forEach(rw => {
      if (K.y + 5.4 > 284) { doc.addPage(); K.y = 20; head(); }
      let x = K.ML;
      rw.forEach((c, k) => {
        const cell = (c && typeof c === 'object') ? c : { t: c }, w = widths[k];
        if (cell.fill) { doc.setFillColor(...cell.fill); doc.roundedRect(x + (al[k] === 'l' ? 0.5 : w - Math.min(w - 1, 18)), K.y - 3.4, Math.min(w - 1, 17.5), 4.6, 1, 1, 'F'); }
        const o = { size: 8, bold: cell.bold, color: cell.fill ? [255, 255, 255] : cell.color };
        const tx = K.fit(cell.t ?? '', (cell.fill ? Math.min(w - 1, 17.5) : w) - 2, o);
        if (cell.fill) K.text(tx, x + (al[k] === 'l' ? 0.5 : w - Math.min(w - 1, 18)) + Math.min(w - 1, 17.5) / 2, K.y, { ...o, align: 'center' });
        else K.text(tx, al[k] === 'l' ? x + 1 : al[k] === 'c' ? x + w / 2 : x + w - 1, K.y, { ...o, align: al[k] === 'l' ? undefined : al[k] === 'c' ? 'center' : 'right' });
        x += w;
      });
      doc.setDrawColor(238, 242, 239); doc.line(K.ML, K.y + 1.6, K.ML + K.CW, K.y + 1.6); K.y += 5.4;
    });
    K.y += 2;
  };
  K.kpis = (list, per) => {
    const kw = K.CW / per;
    list.forEach((it, i) => {
      if (i % per === 0) { if (i) K.y += 16.5; K.need(17); }
      const x = K.ML + (i % per) * kw;
      doc.setFillColor(238, 244, 240); doc.roundedRect(x, K.y - 4, kw - 2.5, 14.5, 2, 2, 'F');
      if (it.fill) { doc.setFillColor(...it.fill); doc.roundedRect(x, K.y - 4, 1.6, 14.5, .8, .8, 'F'); }
      K.text(K.fit(it.l.toUpperCase(), kw - 5, { bold: true, size: 6.2 }), x + 2.8, K.y, { size: 6.2, color: K.muted, bold: true });
      K.text(K.fit(it.v, kw - 5, { bold: true, size: 12 }), x + 2.8, K.y + 6.2, { size: 12, bold: true });
      if (it.s) K.text(K.fit(it.s, kw - 5, { size: 6.4 }), x + 2.8, K.y + 9.4, { size: 6.4, color: K.muted });
    });
    K.y += 17.5;
  };
  K.bars = (data, o = {}) => {
    const gh = 34; K.need(gh + 14);
    const gmax = niceMax(Math.max(1, ...data.map(d => Math.max(d.v || 0, d.ref || 0))) * 1.08), gy = K.y + gh;
    const x0 = K.ML + 8, cw = K.CW - 8, bw = cw / Math.max(data.length, 7);
    doc.setDrawColor(...K.line); [0, .5, 1].forEach(f => { const yy = gy - gh * f; doc.line(x0, yy, x0 + cw, yy); K.text(fmt0(gmax * f), x0 - 1.5, yy + 1, { size: 6, color: K.muted, align: 'right' }); });
    const every = Math.ceil(data.length / 20);
    data.forEach((d, k) => {
      const bh = (d.v || 0) / gmax * gh, bx = x0 + k * bw + bw * .18, ww = bw * .64;
      doc.setFillColor(...(d.fill || K.accent)); if (bh > 0) doc.rect(bx, gy - bh, ww, bh, 'F');
      if (d.ref != null && d.ref > 0) { const ry = gy - d.ref / gmax * gh; doc.setDrawColor(40, 40, 40); doc.setLineWidth(.5); doc.line(bx - bw * .08, ry, bx + ww + bw * .08, ry); doc.setLineWidth(.2); }
      if (k % every === 0) K.text(d.label, bx + ww / 2, gy + 3.8, { size: data.length > 14 ? 5.6 : 6.8, color: K.muted, align: 'center' });
      if (d.top && data.length <= 20) K.text(d.top, bx + ww / 2, gy - Math.max(bh, d.ref ? d.ref / gmax * gh : 0) - 1.6, { size: data.length > 12 ? 5.4 : 6.4, color: K.muted, align: 'center' });
    });
    K.y = gy + 8;
    if (o.legend) { K.text(o.legend, K.ML, K.y - 1, { size: 6.8, color: K.muted }); K.y += 3; }
  };
  K.para = (t, o = {}) => { K.font({ size: o.size || 8, ...o }); doc.splitTextToSize(String(t), K.CW).forEach(line => { K.need(5); K.text(line, K.ML, K.y, { size: o.size || 8, ...o }); K.y += 4; }); };
  return K;
}
function repPlayerPage(K, M, r, T) {
  const { doc } = K, P = r.P, p = r.p, cfg = M.cfg, z = K.zone;
  const crest = document.querySelector('.crest');
  let tx = K.ML;
  if (crest && /^data:image\/(png|jpe?g)/i.test(crest.src || '')) { try { doc.addImage(crest.src, /png/i.test(crest.src.slice(0, 20)) ? 'PNG' : 'JPEG', K.ML, K.y - 7, 15, 15); tx = K.ML + 19; } catch (_) {} }
  K.text(K.fit(cfg.team.toUpperCase(), 110, { bold: true, size: 13 }), tx, K.y, { bold: true, size: 13 });
  K.text(RL('Informe individual', 'Player report'), K.PW - K.MR, K.y, { size: 9, color: K.muted, align: 'right' }); K.y += 8;
  K.text(K.fit((p.dorsal != null ? p.dorsal + ' · ' : '') + p.name + (p.ap ? ' ' + p.ap : ''), K.CW - (tx - K.ML), { bold: true, size: 18 }), tx, K.y, { bold: true, size: 18 }); K.y += 6;
  K.text([p.pos, P.label, P.sub].filter(Boolean).join('  ·  '), tx, K.y, { size: 9.5, color: K.muted }); K.y += 4;
  if (p.injury) { K.y += 2; K.text(RL('Lesionado actualmente', 'Currently injured') + ' · ' + [p.injury.tipo, p.injury.zona].filter(Boolean).join(' · '), tx, K.y, { size: 8.5, bold: true, color: z.bad }); K.y += 2; }
  K.y += 7;
  K.kpis([
    { l: RL('Partidos jugados', 'Matches played'), v: r.pj + ' / ' + r.played.length, s: RL(`${r.conv} conv. · ${r.tit} titular`, `${r.conv} squad · ${r.tit} started`) },
    { l: RL('Minutos', 'Minutes'), v: fmt0(r.min) + "'", s: pct(r.pctMin) + RL(' de los posibles', ' of possible') },
    { l: RL('Goles', 'Goals'), v: String(r.goals), s: r.goals && r.min ? RL(`1 cada ${fmt0(r.min / r.goals)}'`, `1 every ${fmt0(r.min / r.goals)}'`) : '' },
    { l: RL('Asistencias', 'Assists'), v: String(r.ast), s: RL('G+A ', 'G+A ') + r.ga },
    { l: RL('Tarjetas', 'Cards'), v: r.ya + (r.rc ? ' + ' + r.rc + 'R' : ''), s: RL('amarillas', 'yellow') + (r.rc ? RL(' + rojas', ' + red') : '') },
    { l: r.gc != null ? RL('Goles encajados', 'Goals conceded') : RL('Valoración', 'Rating'), v: r.gc != null ? String(r.gc) : fmt1(r.val), s: r.gc != null ? (r.min ? fmt2(r.gc / r.min * 90) + RL(' por 90\'', ' per 90\'') : '') : RL('media del entrenador', "coach's average") },
    { l: RL('Entrenos', 'Training'), v: r.ent + ' / ' + r.entTeam, s: pct(r.pctEnt) + RL(' de asistencia', ' attendance') },
    { l: RL('Faltas', 'Absences'), v: String(r.ausJ + r.ausI + r.ausN), s: RL(`${r.ausJ} just. · ${r.ausI} injust.`, `${r.ausJ} excused · ${r.ausI} unexcused`) + (r.ausN ? RL(` · ${r.ausN} sin motivo`, ` · ${r.ausN} no reason`) : ''), fill: r.ausI ? z.warn : null },
    { l: RL('RPE medio', 'Avg RPE'), v: fmt1(r.rpe), s: RL('en entrenos', 'in training') },
    { l: RL('Carga total', 'Total load'), v: fmt0(r.load), s: RL('UA · ', 'AU · ') + fmt0(r.loadW) + RL(' /sem', ' /wk') },
    { l: 'ACWR', v: r.acwr == null ? '—' : fmt2(r.acwr), s: r.lastW ? RL('S', 'W') + r.lastW.w + ' · ' + RL(r.zone.t, ({ 'Carga baja': 'Low load', 'Óptimo': 'Optimal', 'Precaución': 'Caution', 'Riesgo alto': 'High risk', 'Sin datos': 'No data' })[r.zone.t] || r.zone.t) : '', fill: z[r.zone.k] },
    { l: 'Hooper', v: r.hooper == null ? '—' : fmt1(r.hooper), s: r.hooperMax != null ? RL('máx. ', 'max ') + r.hooperMax + ' · ' + r.nWell + RL(' reg.', ' logs') : '', fill: r.hooperMax != null && r.hooperMax >= cfg.hooper ? z.warn : null }], 6);
  if (P.prev && r.pvAny) K.para(RL('Goles, asistencias y tarjetas incluyen las primeras jornadas registradas sin reparto por partido.', 'Goals, assists and cards include early rounds logged without per-match detail.'), { size: 7, color: K.muted });
  // comparación con la plantilla
  const M2 = (lbl, get, f, low) => { const m = T.metric(r, get, low); return [lbl, { t: m.v == null ? '—' : f(m.v), bold: true }, m.avg == null ? '—' : f(m.avg), m.rank ? RL(`${m.rank}º de ${m.of}`, `${m.rank} of ${m.of}`) : '—']; };
  K.h2(RL('Comparado con la plantilla', 'Compared with the squad'), RL(`${T.act.length} jugadores con datos en el periodo`, `${T.act.length} players with data in the period`));
  K.table([RL('Indicador', 'Metric'), RL('Jugador', 'Player'), RL('Media plantilla', 'Squad average'), RL('Puesto', 'Rank')], [
    M2(RL('Minutos jugados', 'Minutes played'), x => x.min, fmt0),
    M2(RL('Partidos de titular', 'Starts'), x => x.tit, fmt0),
    M2(RL('Goles + asistencias', 'Goals + assists'), x => x.ga, fmt0),
    M2(RL('Asistencia a entrenos', 'Training attendance'), x => x.pctEnt, pct),
    M2(RL('Carga total (UA)', 'Total load (AU)'), x => x.nSes ? x.load : null, fmt0),
    M2(RL('Carga semanal media (UA)', 'Avg weekly load (AU)'), x => x.loadW, fmt0),
    M2(RL('RPE medio en entrenos', 'Avg training RPE'), x => x.rpe, fmt1),
    M2(RL('Hooper medio (menos es mejor)', 'Avg Hooper (lower is better)'), x => x.hooper, fmt1, true),
    M2(RL('Valoración media', 'Avg rating'), x => x.val, fmt1)], [78, 32, 40, 32]);
  // gráfico de carga
  if (P.k === 'week') {
    const x = r.wk[0], tw = M.tw[P.w - 1];
    const dn = LANG === 'en' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    if (x) { K.h2(RL('Carga diaria', 'Daily load'), RL('sRPE en UA · raya = media del equipo', 'sRPE in AU · tick = team average'));
      K.bars(x.days.map((v, d) => ({ label: dn[d] + ' ' + ddmm(cfg.start + (P.w - 1) * 7 + d), v, ref: tw ? tw.days[d] : null, top: v ? fmt0(v) : '' }))); }
  } else if (r.wk.length) {
    K.h2(RL('Carga semanal', 'Weekly load'), RL('sRPE en UA · color = zona ACWR · raya = media del equipo', 'sRPE in AU · colour = ACWR zone · tick = team average'));
    K.bars(r.wk.map(x => ({ label: RL('S', 'W') + x.w, v: x.load, ref: (M.tw[x.w - 1] || {}).load, fill: x.n ? K.zone[x.zone.k] : [200, 205, 202], top: x.acwr != null ? fmt2(x.acwr) : '' })), { legend: r.wk.length <= 20 ? RL('Cifra sobre cada barra: ACWR de esa semana.', 'Figure above each bar: ACWR that week.') : '' });
  }
  // partidos
  if (r.played.length) {
    K.h2(RL('Partidos', 'Matches'), r.played.length + RL(' jugados por el equipo', ' played by the team'));
    K.table([RL('J', 'R'), RL('Fecha', 'Date'), RL('Rival', 'Opponent'), RL('Res.', 'Res.'), RL('Rol', 'Role'), RL('Min.', 'Min.'), 'G', 'A', RL('Tarj.', 'Cards'), RL('Val.', 'Rat.')],
      r.played.map(m => {
        const a = r.A.filter(x => x.j === m.j), conv = a.length > 0, min = a.reduce((t, x) => t + x.min, 0);
        const g = a.reduce((t, x) => t + (x.goals || 0), 0), as = a.reduce((t, x) => t + (x.ast || 0), 0), ya = a.reduce((t, x) => t + (x.ya || 0), 0), rc = a.reduce((t, x) => t + (x.rc || 0), 0);
        const v = a.find(x => x.val != null);
        return [RL('J', 'R') + m.j, m.date != null ? ddmm(m.date) : '—', shortRival(m.rival) + (m.campo === 'Visitante' ? RL(' (F)', ' (A)') : ''), { t: resL(m.res) + ' ' + scoreText(m), color: m.res === 'V' ? K.zone.ok : m.res === 'D' ? K.zone.bad : K.muted, bold: true },
          conv ? (a.some(x => x.tit) ? RL('Titular', 'Starter') : RL('Suplente', 'Sub')) : { t: RL('No conv.', 'Not in squad'), color: K.muted },
          conv ? { t: min + "'", bold: true } : '', g || '', as || '', (ya ? ya + RL('A', 'Y') : '') + (rc ? (ya ? ' ' : '') + rc + 'R' : ''), v ? fmt1(v.val) : ''];
      }), [11, 15, 58, 22, 24, 14, 9, 9, 11, 9], ['l', 'l', 'l', 'l', 'l', 'r', 'r', 'r', 'r', 'r']);
    const notes = r.A.filter(a => a.notes);
    if (notes.length) { K.need(10); K.text(RL('Notas de las actas', 'Match report notes'), K.ML, K.y, { bold: true, size: 8.5 }); K.y += 4.5; notes.forEach(a => K.para(RL('J', 'R') + a.j + ' · ' + a.notes, { size: 7.8 })); K.y += 2; }
  }
  // sesiones (semana y mes) o semanas (vueltas y temporada)
  if (P.k === 'week' || P.k === 'month') {
    if (r.ses.length) {
      K.h2(RL('Sesiones', 'Sessions'), r.nSes + RL(' completadas de ', ' completed of ') + r.ses.length);
      K.table([RL('Fecha', 'Date'), RL('Día', 'Day'), RL('Tipo', 'Type'), 'MD', RL('Dur.', 'Dur.'), 'RPE', RL('Min.', 'Min.'), RL('Carga UA', 'Load AU'), 'Hooper', RL('Ausencia', 'Absence')],
        r.ses.map(s => {
          const n = p.name, on = s.rpe[n] != null, w = s.well && s.well[n];
          const mins = on && s.rpe[n] ? s.load[n] / s.rpe[n] : null;
          return [ddmmyy(s.date), RL(dow(s.date), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][sdate(s.date).getUTCDay()]),
            s.tipo === 'Partido' ? RL('Partido J', 'Match R') + s.match.j : RL(s.tipo, ({ Entreno: 'Training', 'Recuperación': 'Recovery' })[s.tipo] || s.tipo), s.md || '', s.dur ? s.dur + "'" : '',
            on ? fmt1(s.rpe[n]) : '', mins != null ? fmt0(mins) + "'" : '', on ? { t: fmt0(s.load[n]), bold: true } : '', w && w.h != null ? String(w.h) : '',
            on ? '' : { t: s.aus[n] ? RL(s.aus[n], ({ 'Lesión': 'Injury', 'Enfermedad': 'Illness', 'Estudios': 'Studies', 'Trabajo': 'Work', 'Motivo personal': 'Personal', 'Sin justificar': 'Unexcused' })[s.aus[n]] || s.aus[n]) : s.tipo === 'Partido' ? '' : RL('No entrenó', 'Did not train'), color: s.aus[n] === 'Sin justificar' ? K.zone.bad : K.muted }];
        }), [18, 11, 30, 15, 12, 12, 13, 21, 15, 35], ['l', 'l', 'l', 'l', 'r', 'r', 'r', 'r', 'r', 'l']);
    }
  }
  if (P.k !== 'week' && r.wk.length) {
    K.h2(RL('Semana a semana', 'Week by week'));
    const zt = t => RL(t, ({ 'Carga baja': 'Low load', 'Óptimo': 'Optimal', 'Precaución': 'Caution', 'Riesgo alto': 'High risk', 'Sin datos': 'No data' })[t] || t);
    K.table([RL('Semana', 'Week'), RL('Fechas', 'Dates'), RL('Ses.', 'Ses.'), RL('Carga UA', 'Load AU'), RL('Crónica', 'Chronic'), 'ACWR', RL('Zona', 'Zone'), RL('Monot.', 'Monot.'), 'RPE', 'Hooper', RL('Min. partido', 'Match min.')],
      r.wk.map(x => [RL('S', 'W') + x.w, weekRange(x.w), String(x.n), x.n ? { t: fmt0(x.load), bold: true } : '—', fmt0(x.chronic), x.acwr == null ? '—' : { t: fmt2(x.acwr), fill: K.zone[x.zone.k] },
        x.n ? zt(x.zone.t) : '—', x.mono == null ? '—' : fmt2(x.mono), x.rpe == null ? '—' : fmt1(x.rpe), x.hooper == null ? '—' : fmt1(x.hooper), x.minPartido ? x.minPartido + "'" : '—']),
      [14, 22, 10, 18, 17, 20, 22, 15, 12, 14, 18], ['l', 'l', 'r', 'r', 'r', 'r', 'l', 'r', 'r', 'r', 'r']);
  }
  // ausencias
  if (P.k !== 'week' && r.ausList.length) {
    const by = {}; r.ausList.forEach(a => { by[a.reason] = (by[a.reason] || 0) + 1; });
    K.h2(RL('Ausencias a entrenos', 'Missed training'), Object.entries(by).map(([k, v]) => k + ' ' + v).join(' · '));
    K.table([RL('Fecha', 'Date'), RL('Día', 'Day'), RL('Motivo', 'Reason')], r.ausList.map(a => [ddmmyy(a.date), dow(a.date), { t: a.reason, color: a.reason === 'Sin justificar' ? K.zone.bad : undefined }]), [30, 20, 132], ['l', 'l', 'l']);
  }
  // lesiones
  if (r.injuries.length) {
    K.h2(RL('Lesiones', 'Injuries'));
    K.table([RL('Inicio', 'Start'), RL('Lesión', 'Injury'), RL('Mecanismo', 'Mechanism'), RL('Días', 'Days'), RL('Alta', 'Return')], r.injuries.map(x => [ddmmyy(x.date), [x.tipo, x.zona].filter(Boolean).join(' · ') || '—', x.mecanismo || '—', String(x.days),
      x.open ? { t: RL('Activa', 'Active'), color: K.zone.bad, bold: true } : x.alta != null ? ddmmyy(x.alta) : '—']), [24, 70, 44, 18, 26], ['l', 'l', 'l', 'r', 'r']);
  }
  // tests
  const tl = r.tests.length ? r.tests : r.testPrev ? [r.testPrev] : [];
  if (tl.length) {
    K.h2(RL('Tests físicos', 'Fitness tests'), r.tests.length ? '' : RL('Último test anterior al periodo', 'Latest test before the period'));
    const all = M.tests.filter(t => t.res[p.name]);
    K.table([RL('Fecha', 'Date'), ...TEST_FIELDS.map(([, l, u]) => RL(l, ({ Peso: 'Weight', Altura: 'Height' })[l] || l) + (u ? ' (' + u + ')' : ''))], tl.map(t => {
      const rr = t.res[p.name], k = all.indexOf(t), pr = k > 0 ? all[k - 1].res[p.name] : null;
      return [ddmmyy(t.date), ...TEST_FIELDS.map(([key, , , b, dec]) => {
        const v = rr[key]; if (v == null) return '—';
        const pv = pr && pr[key]; let color;
        if (pv != null && b && Math.abs(v - pv) > 1e-9) color = (v - pv) * b > 0 ? K.zone.ok : K.zone.bad;
        return { t: fmtT(v, dec) + (pv != null && Math.abs(v - pv) > 1e-9 ? (v > pv ? ' +' : ' -') : ''), color };
      })];
    }), [22, 22, 22, 22, 24, 22, 22, 26]);
    K.text(RL('+ / - = cambio respecto al test anterior (verde = mejora).', '+ / - = change from the previous test (green = better).'), K.ML, K.y - 1, { size: 6.8, color: K.muted }); K.y += 3;
  }
  // objetivos
  if (r.objectives.length) {
    K.h2(RL('Objetivos individuales', 'Individual goals'));
    K.table([RL('Objetivo', 'Goal'), RL('Estado', 'Status'), RL('Inicial', 'Start'), RL('Actual', 'Current'), RL('Meta', 'Target'), RL('Progreso', 'Progress'), RL('Límite', 'Deadline')],
      r.objectives.map(o => [o.titulo || '—', { t: o.overdue ? RL('Vencido', 'Overdue') : o.estado || RL('En curso', 'In progress'), color: o.estado === 'Conseguido' ? K.zone.ok : o.estado === 'No conseguido' || o.overdue ? K.zone.bad : undefined },
        o.ini ?? '—', o.actual ?? '—', o.target ?? '—', o.prog != null ? Math.round(o.prog * 100) + ' %' : '—', o.limite != null ? ddmmyy(o.limite) : '—']), [64, 26, 16, 16, 16, 20, 24], ['l', 'l', 'r', 'r', 'r', 'r', 'r']);
  }
}
async function playerReportPdf(names, P) {
  const M = MODEL;
  const dl = await window.claude?.use?.('downloads');
  if (!dl) { toast(RL('La descarga no está disponible en esta vista', 'Download is not available here'), true); return; }
  let lib; try { lib = await loadJsPdf(); } catch (e) { toast(RL('No se pudo cargar el generador de PDF. Conéctate a internet una vez y vuelve a probar.', 'Could not load the PDF generator. Connect to the internet once and try again.'), true); return; }
  const T = repTeam(M, P), K = repKit(lib);
  const list = names.map(n => T.by[n]).filter(Boolean);
  list.forEach((r, i) => { if (i) { K.doc.addPage(); K.y = 16; } repPlayerPage(K, M, r, T); });
  const n = K.doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { K.doc.setPage(i); K.text(RL(`Generado el ${new Date().toLocaleDateString(LOC)} · ${M.cfg.team} · página ${i} de ${n}`, `Generated on ${new Date().toLocaleDateString(LOC)} · ${M.cfg.team} · page ${i} of ${n}`), K.PW - K.MR, 292, { size: 7, color: K.muted, align: 'right' }); }
  const fname = list.length === 1 ? `${RL('Informe', 'Report')}_${repName(list[0].p.name)}_${P.file}.pdf` : `${RL('Informe_plantilla', 'Squad_report')}_${P.file}.pdf`;
  try { await dl.save({ filename: fname, data: K.doc.output('arraybuffer') }); toast(RL('Informe descargado', 'Report downloaded')); }
  catch (e) { if (!e || e.code !== 'declined') toast(RL('No se pudo descargar el informe', 'Could not download the report'), true); }
}

/* ==REP9-END== */
/* ---- informe semanal PDF ---- */
let jsPdfLoading = null;
function loadJsPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  if (!jsPdfLoading) jsPdfLoading = new Promise((ok, ko) => {
    const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    sc.onload = () => window.jspdf ? ok(window.jspdf) : ko(new Error('jsPDF')); sc.onerror = () => { jsPdfLoading = null; ko(new Error('No se pudo cargar el generador de PDF')); };
    document.head.appendChild(sc);
  });
  return jsPdfLoading;
}
async function weeklyPdf(w, opts = {}) {
  const M = MODEL, cfg = M.cfg;
  const dl = await window.claude?.use?.('downloads');
  if (!dl && !opts.share) { toast('La descarga no está disponible en esta vista', true); return false; }
  let lib; try { lib = await loadJsPdf(); } catch (e) { toast(e.message, true); return; }
  const doc = new lib.jsPDF({ unit: 'mm', format: 'a4' });
  const PW = 210, ML = 14, MR = 14, CW = PW - ML - MR;
  let y = 16;
  const ink = [18, 32, 26], muted = [110, 125, 118], accent = hexToRgb(teamMeta().color || DEFAULT_COLOR).map((v, k) => lum(teamMeta().color || DEFAULT_COLOR) > .35 ? Math.round(v * .6) : v);
  const zoneRGB = { low: [111, 143, 176], ok: [31, 157, 85], warn: [212, 138, 0], bad: [210, 60, 60], none: [150, 150, 150] };
  const need = hh => { if (y + hh > 285) { doc.addPage(); y = 16; } };
  const text = (t, x, yy, o = {}) => { doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size || 9); doc.setTextColor(...(o.color || ink)); doc.text(String(I18N.tr(t)), x, yy, o.align ? { align: o.align } : undefined); };
  const h2 = t => { need(12); y += 4; text(t.toUpperCase(), ML, y, { bold: true, size: 11, color: accent }); y += 2; doc.setDrawColor(220, 228, 223); doc.line(ML, y, PW - MR, y); y += 5; };
  const table = (heads, rows, widths, opts = {}) => {
    const x0 = ML; need(8);
    let x = x0; doc.setFillColor(238, 242, 239); doc.rect(x0, y - 4, CW, 6, 'F');
    heads.forEach((hd, k) => { text(hd, k === 0 ? x + 1 : x + widths[k] - 1, y, { bold: true, size: 7.5, color: muted, align: k === 0 ? undefined : 'right' }); x += widths[k]; });
    y += 5;
    rows.forEach(r => {
      need(6); x = x0;
      r.forEach((c, k) => {
        const cell = (c && typeof c === 'object') ? c : { t: c };
        if (cell.fill) { doc.setFillColor(...cell.fill); doc.roundedRect(x + widths[k] - 18, y - 3.4, 17, 4.6, 1, 1, 'F'); }
        text(cell.t ?? '', k === 0 ? x + 1 : x + widths[k] - (cell.fill ? 9.5 : 1), y, { size: 8, bold: cell.bold, color: cell.fill ? [255, 255, 255] : cell.color, align: k === 0 ? undefined : cell.fill ? 'center' : 'right' });
        x += widths[k];
      });
      doc.setDrawColor(238, 242, 239); doc.line(x0, y + 1.6, x0 + CW, y + 1.6); y += 5.4;
    });
    y += 2;
  };
  const tw = M.tw[w - 1] || { n: 0, load: 0 }, mt = M.matches.find(m => m.week === w);
  // cabecera
  const crest = document.querySelector('.crest');
  let tx = ML;
  if (crest && crest.src.startsWith('data:image')) { try { doc.addImage(crest.src, 'JPEG', ML, y - 7, 15, 15); tx = ML + 19; } catch (_) {} }
  text(cfg.team.toUpperCase(), tx, y, { bold: true, size: 16 }); text('Informe semanal de carga', PW - MR, y, { size: 9, color: muted, align: 'right' }); y += 6;
  text(`Semana ${w} · ${weekRange(w)}/${String(sdate(cfg.start + (w - 1) * 7 + 6).getUTCFullYear())}` + (mt ? `  ·  J${mt.j} ${mt.rival}${mt.played ? '  ' + scoreText(mt) + ' (' + mt.res + ')' : ''}` : ''), tx, y, { size: 10, color: muted }); y += 8;
  // KPIs
  const kp = [['Sesiones', String(tw.n)], ['Carga equipo', fmt0(tw.load) + ' UA'], ['ACWR equipo', tw.acwr == null ? '—' : fmt2(tw.acwr)], ['Monotonía', tw.mono == null ? '—' : fmt2(tw.mono)], ['Hooper medio', tw.hooper == null ? '—' : fmt1(tw.hooper)]];
  const kw = CW / kp.length;
  kp.forEach(([l, v], k) => { const x = ML + k * kw; doc.setFillColor(238, 244, 240); doc.roundedRect(x, y - 4, kw - 3, 14, 2, 2, 'F'); text(l.toUpperCase(), x + 3, y, { size: 6.5, color: muted, bold: true }); text(v, x + 3, y + 7, { size: 13, bold: true }); });
  y += 16;
  // gráfico últimas 8 semanas
  h2('Carga del equipo · últimas 8 semanas');
  const ws = M.tw.filter(x => x.w <= w).slice(-8), gmax = niceMax(Math.max(1, ...ws.map(x => x.load)) * 1.05), gh = 32;
  need(gh + 10); const gy = y + gh, bw = CW / Math.max(8, ws.length);
  doc.setDrawColor(221, 228, 223); [0, .5, 1].forEach(f => { const yy = gy - gh * f; doc.line(ML, yy, ML + CW, yy); text(fmt0(gmax * f), ML - 1, yy + 1, { size: 6, color: muted, align: 'right' }); });
  ws.forEach((x, k) => { const bh = x.load / gmax * gh, bx = ML + k * bw + bw * .2; doc.setFillColor(...(x.w === w ? accent : [42, 120, 214])); if (bh > 0) doc.rect(bx, gy - bh, bw * .6, bh, 'F');
    text('S' + x.w, bx + bw * .3, gy + 4, { size: 7, color: muted, align: 'center' }); if (x.acwr != null) text(fmt2(x.acwr), bx + bw * .3, gy - bh - 1.5, { size: 6.5, color: muted, align: 'center' }); });
  y = gy + 9; text('Cifra sobre cada barra: ACWR de esa semana.', ML, y - 2, { size: 7, color: muted });
  // plan vs real
  const days = planWeek(M, w);
  if (days.some(d => d.plan || d.real != null)) {
    h2('Plan frente a real');
    table(['Día', 'MD', 'Plan (UA)', 'Real (UA)', 'Desviación'], days.filter(d => d.plan || d.real != null).map(d => [DOW_LONG[d.k] + ' ' + ddmm(d.date), d.md || '—', d.plan ? fmt0(d.plan) : '—', d.real != null ? fmt0(d.real) : '—',
      d.diff == null ? '—' : { t: (d.diff > 0 ? '+' : '') + Math.round(d.diff * 100) + ' %', fill: Math.abs(d.diff) <= .15 ? zoneRGB.ok : d.diff > 0 ? zoneRGB.warn : zoneRGB.low }]), [50, 25, 35, 35, 37]);
  }
  // alertas
  h2('Alertas');
  if (M.alerts.length) M.alerts.forEach(a => { need(6); doc.setFillColor(...(a.sev === 3 ? zoneRGB.bad : a.sev === 2 ? zoneRGB.warn : zoneRGB.low)); doc.circle(ML + 1.5, y - 1.2, 1.2, 'F'); text(a.p.name, ML + 5, y, { bold: true, size: 8.5 }); text(a.t + ' · ' + a.d, ML + 38, y, { size: 8.5, color: muted }); y += 5; });
  else { text('Sin alertas.', ML, y, { color: muted }); y += 5; }
  // compensatorio
  const lastM = mt && mt.played ? mt : M.played.filter(m => m.week <= w).slice(-1)[0];
  if (lastM) { h2(`Compensatorio · J${lastM.j} ${lastM.rival}`); const rr = compSquad(M, lastM);
    if (rr.length) table(['Jugador', 'Partido', 'Ses. semana', 'Carga semana'], rr.map(r => [r.p.name, r.conv ? r.min + "'" : 'No conv.', r.x ? String(r.x.n) : '—', r.x && r.x.n ? fmt0(r.x.load) : '—']), [70, 30, 40, 42]);
    else { text(`Todos los disponibles jugaron ${cfg.compMin}' o más.`, ML, y, { color: muted }); y += 5; } }
  // semáforo
  h2('Semáforo de carga por jugador');
  const rows = M.players.filter(p => p.estado !== 'Baja').map(p => ({ p, x: M.pw[p.name][w - 1] })).filter(r => r.x && (r.x.n || r.p.injury)).sort((a, b) => (b.x.acwr ?? -1) - (a.x.acwr ?? -1));
  table(['Jugador', 'Ses.', 'Aguda', 'Crónica', 'ACWR', 'RPE', 'Hooper', 'Min. partido'], rows.map(r => [r.p.name + (r.p.injury ? ' (les.)' : ''), String(r.x.n), fmt0(r.x.load), fmt0(r.x.chronic),
    r.x.acwr == null ? '—' : { t: fmt2(r.x.acwr), fill: zoneRGB[r.x.zone.k] }, r.x.rpe == null ? '—' : fmt1(r.x.rpe), r.x.hooper == null ? '—' : fmt1(r.x.hooper), r.x.minPartido ? r.x.minPartido + "'" : '—']), [44, 12, 20, 22, 22, 16, 20, 26]);
  // lesionados
  const act = M.injuries.filter(x => x.open);
  if (act.length) { h2('Enfermería'); table(['Jugador', 'Lesión', 'Fase', 'Desde', 'Días', 'Alta prevista'], act.map(x => { const f = rtpPhaseOn(x, todaySerial()); return [x.name, [x.tipo, x.zona].filter(Boolean).join(' · ') || '—', f ? rtpLabel(f) : '—', ddmm(x.date), String(x.days), x.prevista ? ddmm(x.prevista) : '—']; }), [36, 48, 30, 20, 16, 32]); }
  const nxt = planProjection(M, w + 1), hiN = nxt.rows.filter(r => !r.inj && r.acwr != null && r.acwr > cfg.opt).sort((a, b) => b.acwr - a.acwr);
  if (nxt.left.length && nxt.rows.some(r => r.acwr != null)) {
    h2(`Semana ${w + 1}: ACWR previsto con el plan`);
    if (hiN.length) table(['Jugador', 'Carga prevista', 'ACWR previsto', 'Recomendación'], hiN.map(r => [r.p.name, fmt0(r.acute) + ' UA', { t: fmt2(r.acwr), fill: zoneRGB[r.zone.k] }, r.max && !r.max.over ? `Unas ${fmt0(r.max.total - r.done)} UA en lo que queda (-${Math.round((1 - (r.max.total - r.done) / r.plan) * 100)} %)` : 'Semana suave']), [44, 34, 30, 74]);
    else { text(`Con el plan actual, todos acabarían la semana con ACWR ≤ ${fmt1(cfg.opt)}.`, ML, y, { color: muted }); y += 5; }
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); text(`Generado el ${new Date().toLocaleDateString(LOC)} · página ${i} de ${n}`, PW - MR, 292, { size: 7, color: muted, align: 'right' }); }
  return wrShareOrSave(doc, `Informe_semana_${w}_${repName(cfg.team)}.pdf`, !!opts.share, dl);
}

/* ---- export/import de bienestar y ausencias ---- */
function extraSheets2(M, wb) {
  const nameOf = Object.fromEntries(M.players.map(p => [p.id, p.name]));
  const wr = [['Fecha', 'Jugador', 'Sueño', 'Fatiga', 'Estrés', 'Dolor', 'Hooper']], ar = [['Fecha', 'Jugador', 'Motivo']];
  M.sessions.forEach(s => {
    Object.entries(s.doc.well || {}).forEach(([pid, w]) => { if (nameOf[pid]) wr.push([s.date, nameOf[pid], w.sueno ?? null, w.fatiga ?? null, w.estres ?? null, w.dolor ?? null, hooperOf(w)]); });
    Object.entries(s.doc.aus || {}).forEach(([pid, r]) => { if (nameOf[pid] && r) ar.push([s.date, nameOf[pid], r]); });
  });
  for (const [name, rows] of [['BIENESTAR', wr], ['AUSENCIAS', ar]]) {
    const ws = XLSX.utils.aoa_to_sheet([[], [], [], ...rows]);
    for (let r = 4; r < 3 + rows.length; r++) { const a = XLSX.utils.encode_cell({ r, c: 0 }); if (ws[a]) ws[a].z = 'dd/mm/yyyy'; }
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
}
function extraFromWorkbook2(wb, D, CR, lastRow) {
  const pid = Object.fromEntries(D.players.map(p => [p.name, p.id]));
  const ses = d => D.sessions.find(s => s.date === d);
  if (wb.Sheets.BIENESTAR) for (let r = 4; r <= lastRow('BIENESTAR'); r++) {
    const d = toSerial(CR('BIENESTAR', r, 0)), id = pid[str(CR('BIENESTAR', r, 1))], s0 = d != null && ses(d); if (!id || !s0) continue;
    const w = {}; WELL_ITEMS.forEach(([k], c) => { const v = num(CR('BIENESTAR', r, 2 + c)); if (v != null) w[k] = v; });
    (s0.well = s0.well || {})[id] = w;
  }
  if (wb.Sheets.AUSENCIAS) for (let r = 4; r <= lastRow('AUSENCIAS'); r++) {
    const d = toSerial(CR('AUSENCIAS', r, 0)), id = pid[str(CR('AUSENCIAS', r, 1))], s0 = d != null && ses(d), why = str(CR('AUSENCIAS', r, 2)); if (!id || !s0 || !why) continue;
    (s0.aus = s0.aus || {})[id] = why;
  }
}


/* ================= mejoras 3: goles con minuto, EWMA, revisión de datos, borrar jugadores ================= */
const halfOf = (min, dur) => min <= dur / 2 ? 1 : 2;
function onFieldAt(a, t) { return (a.stints || []).some(([x, y]) => t > x && t <= y) || (t === 0 && (a.stints || []).some(([x]) => x === 0)); }

/* ---- EWMA (se aplica sobre la carga diaria ya calculada) ---- */
function applyEwma(M) {
  const cfg = M.cfg;
  if (cfg.acwrMode !== 'ewma' || !M.sessions.length) return;
  const la = 2 / (7 + 1), lc = 2 / (28 + 1);
  const lastIdx = Math.max(...M.sessions.map(s => s.date)) - cfg.start;
  const run = wk => {
    const series = wk.flatMap(x => x.days);
    const seed = mean(series.slice(0, 7)) || 0;
    let a = seed, c = seed; const out = [];
    series.forEach(v => { a = la * v + (1 - la) * a; c = lc * v + (1 - lc) * c; out.push([a, c]); });
    wk.forEach((x, k) => {
      const idx = Math.min(k * 7 + 6, lastIdx, out.length - 1); const [ea, ec] = out[idx] || [0, 0];
      x.chronic = x.n || x.load ? ec * 7 : x.chronic;
      x.acwr = x.n > 0 && ec > 0 ? ea / ec : null; x.zone = zoneOf(x.acwr, cfg);
    });
  };
  M.players.forEach(p => run(M.pw[p.name] || []));
  run(M.tw);
}
const acwrLabel = M => M.cfg.acwrMode === 'ewma' ? 'ACWR EWMA (aguda 7 d / crónica 28 d)' : 'Aguda = carga de la semana · Crónica = media de las últimas 4 semanas';

/* ---- goles por tramos ---- */
function goalsPanel(M) {
  const ms = M.played.filter(m => (m.events || []).length);
  const T = [[0, 15], [15, 30], [30, 45], [45, 60], [60, 75], [75, 999]];
  const lab = ["0-15'", "16-30'", "31-45'", "46-60'", "61-75'", "76-90'"];
  const f = T.map(() => 0), c = T.map(() => 0);
  ms.forEach(m => m.events.forEach(e => { const k = T.findIndex(([a, b]) => e.min > a && e.min <= b) ; const kk = k < 0 ? 0 : k; (e.side === 'c' ? c : f)[kk]++; }));
  if (!ms.length) return h('div', { class: 'panel', style: 'margin-bottom:14px' }, h('h3', null, "Goles por tramos de 15'"), h('div', { class: 'muted' }, 'Aparecerá cuando registres los goles con su minuto en las actas.'));
  const W = chartW(), H = 200, L = 40, R = 8, Tp = 10, B = 28, iw = W - L - R, ih = H - Tp - B, gw = iw / 6, bw = Math.min(30, gw / 2 - 6);
  const max = Math.max(2, ...f, ...c);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Goles por tramo' });
  const g = s('g', { class: 'grid' });
  for (let k = 0; k <= max; k += Math.max(1, Math.ceil(max / 4))) { const y = Tp + ih - ih * k / max; g.append(s('line', { x1: L, x2: W - R, y1: y, y2: y })); svg.append(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, k)); }
  svg.append(g);
  T.forEach((_, k) => {
    const cx = L + gw * k + gw / 2;
    [[f[k], 'var(--z-ok)', -1], [c[k], 'var(--z-bad)', 1]].forEach(([v, col, side]) => {
      if (!v) return; const hh = v / max * ih;
      svg.append(s('rect', { x: side < 0 ? cx - bw - 2 : cx + 2, y: Tp + ih - hh, width: bw, height: hh, rx: 3, style: `fill:${col}` }));
      svg.append(s('text', { x: side < 0 ? cx - bw / 2 - 2 : cx + 2 + bw / 2, y: Tp + ih - hh - 4, 'text-anchor': 'middle', style: 'fill:var(--ink);font-weight:700' }, v));
    });
    svg.append(s('text', { x: cx, y: H - 8, 'text-anchor': 'middle' }, lab[k]));
  });
  return h('div', { class: 'panel', style: 'margin-bottom:14px' }, h('h3', null, "Goles por tramos de 15'"), h('div', { class: 'chart' }, svg),
    h('div', { class: 'legendrow' }, h('span', null, h('span', { class: 'sw', style: 'background:var(--z-ok)' }), `A favor (${f.reduce((x, y) => x + y, 0)})`), h('span', null, h('span', { class: 'sw', style: 'background:var(--z-bad)' }), `En contra (${c.reduce((x, y) => x + y, 0)})`),
      h('span', null, `${ms.length} de ${M.played.length} partidos con minutos de gol registrados`)));
}
function goalsList(M, m) {
  const ev = (m.events || []).slice().sort((a, b) => a.min - b.min);
  if (!ev.length) return null;
  const nm = pid => (M.players.find(p => p.id === pid) || {}).name || '';
  let gf = 0, gc = 0;
  return h('div', { class: 'subs', style: 'margin-top:10px' }, ev.map(e => {
    if (e.side === 'c') gc++; else gf++;
    const home = m.campo !== 'Visitante', sc = home ? `${gf}-${gc}` : `${gc}-${gf}`;
    return h('div', null, h('span', { class: 'm' }, e.min + "'"),
      e.side === 'c' ? h('span', null, h('span', { class: 'out' }, 'Gol rival'), ' ', h('span', { class: 'muted' }, sc))
        : h('span', null, h('span', { class: 'in' }, '⚽ ' + (e.pid ? nm(e.pid) : e.own ? 'Propia puerta' : 'Gol')), e.ast ? h('span', { class: 'muted' }, ' · asist. ' + nm(e.ast)) : null, ' ', h('span', { class: 'muted' }, sc)));
  }));
}
function goalsEditor(M, d0, players) {
  const wrap = h('div', { class: 'panel section-gap' });
  const rows = h('div', { class: 'grid', style: 'gap:8px' });
  const opts = (sel, withOwn) => [h('option', { value: '' }, '—'), withOwn ? h('option', { value: '__own', selected: sel === '__own' }, 'Propia puerta (rival)') : null, ...players.map(p => h('option', { value: p.id, selected: p.id === sel }, p.name))];
  const addRow = e => {
    const side = h('select', { class: 'f g-side', 'aria-label': 'A favor o en contra' }, h('option', { value: 'f', selected: e.side !== 'c' }, 'A favor'), h('option', { value: 'c', selected: e.side === 'c' }, 'En contra'));
    const min = h('input', { type: 'number', inputmode: 'numeric', class: 'n g-min', value: e.min ?? '', placeholder: 'min', 'aria-label': 'Minuto' });
    const sc = h('select', { class: 'f g-pid', 'aria-label': 'Goleador' }, opts(e.own ? '__own' : e.pid, true));
    const as = h('select', { class: 'f g-ast', 'aria-label': 'Asistente' }, opts(e.ast));
    const sync = () => { const c = side.value === 'c'; sc.disabled = c; as.disabled = c; };
    side.addEventListener('change', sync); sync();
    const row = h('div', { class: 'controls g-row' }, side, min, h('span', { class: 'sub' }, 'Goleador'), sc, h('span', { class: 'sub' }, 'Asist.'), as,
      h('button', { class: 'btn sm', type: 'button', 'aria-label': 'Quitar gol', onclick: () => row.remove() }, 'Quitar'));
    rows.append(row);
  };
  (d0.goals || []).slice().sort((a, b) => a.min - b.min).forEach(addRow);
  wrap.append(h('h3', null, 'Goles (minuto a minuto)'),
    h('div', { class: 'note', style: 'margin:0 0 8px' }, 'Opcional. Si registras aquí los goles, se calculan solos los goles por parte, los goles y asistencias de cada jugador y los encajados de cada portero según sus minutos en el campo.'),
    rows, h('div', { class: 'bar-actions' }, h('button', { class: 'btn', type: 'button', onclick: () => addRow({ side: 'f' }) }, '+ Gol a favor'), h('button', { class: 'btn', type: 'button', onclick: () => addRow({ side: 'c' }) }, '+ Gol en contra')));
  wrap.read = () => $$('.g-row', rows).map(r => {
    const side = r.querySelector('.g-side').value, min = num(r.querySelector('.g-min').value), pid = r.querySelector('.g-pid').value, ast = r.querySelector('.g-ast').value;
    if (min == null) return null;
    return side === 'c' ? { side: 'c', min } : { side: 'f', min, pid: pid && pid !== '__own' ? pid : null, own: pid === '__own', ast: ast || null };
  }).filter(Boolean);
  return wrap;
}

/* ---- revisión de datos ---- */
function dataIssues(M) {
  const out = [], cfg = M.cfg, today = todaySerial();
  const nm = pid => (M.players.find(p => p.id === pid) || {}).name || pid;
  for (const s of M.sessions) {
    const lbl = `${dow(s.date)} ${ddmmyy(s.date)}`;
    const openS = () => ({ view: 'registrar', set: () => { UI.editSession = s.id; } });
    if (s.tipo !== 'Partido' && !s.rawDur) out.push({ sev: 2, t: 'Sesión sin duración', d: `${lbl}: la carga sale a 0`, fix: openS() });
    if (s.date > today) out.push({ sev: 1, t: 'Sesión con fecha futura', d: lbl, fix: openS() });
    if (s.tipo !== 'Partido') {
      const md = s.md || M.mdOf(s.date);
      const hi = Object.entries(s.rpe).filter(([, v]) => v >= 9);
      if ((md === 'MD-1' || md === 'MD+1' || s.tipo === 'Recuperación') && hi.length) out.push({ sev: 1, t: 'RPE muy alto en día suave', d: `${lbl} (${md || s.tipo}): ${hi.map(([n, v]) => n + ' ' + v).join(', ')}`, fix: openS() });
      if (s.rawDur && s.rawDur > 150) out.push({ sev: 1, t: 'Duración poco habitual', d: `${lbl}: ${s.rawDur} min`, fix: openS() });
    } else if (s.match) {
      const m = s.match, A = M.actas.filter(a => a.j === m.j), inA = new Set(A.map(a => a.name));
      const noActa = Object.keys(s.rpe).filter(n => !inA.has(n));
      if (A.length && noActa.length) out.push({ sev: 2, t: 'RPE de partido sin estar en el acta', d: `J${m.j}: ${noActa.join(', ')} (su carga usa los ${m.dur}' completos)`, fix: { view: 'partidos', set: () => { UI.editMatch = m.j; } } });
      const noRpe = A.filter(a => a.min > 0 && s.rpe[a.name] == null).map(a => a.name);
      if (noRpe.length) out.push({ sev: 1, t: 'Jugó pero sin RPE', d: `J${m.j}: ${noRpe.join(', ')}`, fix: openS() });
    }
  }
  for (const m of M.matches) {
    const openM = { view: 'partidos', set: () => { UI.editMatch = m.j; } };
    if (m.played && m.date == null) out.push({ sev: 2, t: 'Partido jugado sin fecha', d: `J${m.j} ${m.rival}`, fix: openM });
    const A = M.actas.filter(a => a.j === m.j);
    if (m.played && !A.length) out.push({ sev: 1, t: 'Partido sin acta', d: `J${m.j} ${m.rival}: sin minutos ni convocados`, fix: openM });
    if (m.played && m.date != null && !M.sessions.some(s => s.date === m.date)) out.push({ sev: 1, t: 'Partido sin RPE', d: `J${m.j} ${m.rival}: no hay sesión con RPE ese día`, fix: { view: 'registrar', set: () => { UI.editSession = null; UI.newDate = m.date; } } });
    if (!A.length) continue;
    const tit = A.filter(a => a.tit).length;
    if (m.played && tit !== nXI()) out.push({ sev: 2, t: 'Titulares distintos de ' + nXI(), d: `J${m.j}: ${tit} titulares`, fix: openM });
    let maxOn = 0, at = 0;
    for (let t = 1; t <= m.dur; t++) { const n = A.filter(a => onFieldAt(a, t)).length; if (n > maxOn) { maxOn = n; at = t; } }
    if (!A.some(a => a.manual) && maxOn > nXI()) out.push({ sev: 2, t: 'Más de ' + nXI() + ' en el campo', d: `J${m.j}: ${maxOn} jugadores en el minuto ${at}; revisa los cambios`, fix: openM });
    if (A.some(a => a.manual)) { const tot = A.reduce((t, a) => t + (a.min || 0), 0); if (tot > nXI() * m.dur) out.push({ sev: 2, t: 'Demasiados minutos en el acta', d: `J${m.j}: ${tot}' repartidos y el máximo es ${nXI() * m.dur}' (${nXI()} × ${m.dur}')`, fix: openM }); if (A.some(a => a.min > m.dur)) out.push({ sev: 2, t: 'Minutos por encima de la duración', d: `J${m.j}: ${A.filter(a => a.min > m.dur).map(a => a.name).join(', ')}`, fix: openM }); }
    A.filter(a => !a.tit && a.s != null && a.e == null).forEach(a => out.push({ sev: 2, t: 'Sustitución incompleta', d: `J${m.j}: ${a.name} tiene minuto de salida pero no de entrada`, fix: openM }));
    A.filter(a => a.stints.some(([x, y]) => y < x) || (a.e != null && a.s != null && a.s < a.e)).forEach(a => out.push({ sev: 2, t: 'Minutos al revés', d: `J${m.j}: ${a.name} sale antes de entrar`, fix: openM }));
    if (m.played && !(m.events || []).length) {
      const g = A.reduce((t, a) => t + (a.goals || 0), 0);
      if (g && g !== m.gf) out.push({ sev: 1, t: 'Goles del acta no cuadran', d: `J${m.j}: ${g} goles repartidos y ${m.gf} en el marcador`, fix: openM });
    }
    (m.events || []).filter(e => e.side !== 'c' && e.pid && !A.some(a => a.pid === e.pid)).forEach(e => out.push({ sev: 2, t: 'Goleador no convocado', d: `J${m.j}: ${nm(e.pid)} (${e.min}')`, fix: openM }));
  }
  const names = {}; M.players.forEach(p => { const k = p.name.trim().toLowerCase(); (names[k] = names[k] || []).push(p); });
  Object.values(names).filter(l => l.length > 1).forEach(l => out.push({ sev: 2, t: 'Nombre repetido', d: l.map(p => p.name).join(' / '), fix: { view: 'plantilla', set: () => {} } }));
  M.players.filter(p => p.estado !== 'Baja' && p.estado !== 'Invitado' && !p.pos).forEach(p => out.push({ sev: 1, t: 'Jugador sin posición', d: p.name + ': no se coloca bien en alineaciones ni medias por línea', fix: { view: 'plantilla', set: () => {} } }));
  return out.sort((a, b) => b.sev - a.sev);
}
function issuesPanel(M, compact) {
  const list = dataIssues(M);
  const goFix = f => { location.hash = f.view; setTimeout(() => { f.set(); if (f.view !== 'plantilla') UI.editing = f.view === 'partidos' ? true : UI.editing; route(); }, 60); };
  return h('div', { class: 'panel' + (compact ? '' : ' section-gap') }, h('h3', null, `Revisión de datos (${list.length})`),
    list.length ? h('div', { class: 'alerts' }, (compact ? list.slice(0, 5) : list).map(i => h('div', null,
      h('span', { style: 'min-width:0' }, h('span', { class: 'pill ' + (i.sev === 2 ? 'z-warn' : 'z-low'), style: 'margin-right:8px' }, i.t), h('span', { class: 'muted' }, i.d)),
      canEdit() ? h('button', { class: 'btn sm', type: 'button', onclick: () => goFix(i.fix) }, 'Revisar') : null)))
      : h('div', { class: 'muted' }, 'No se han encontrado datos sospechosos.'),
    compact && list.length > 5 ? h('a', { class: 'note', href: '#plantilla', style: 'display:block' }, `Ver los ${list.length} avisos en Plantilla y datos`) : null);
}

/* ---- borrar jugador ---- */
function playerUsage(M, pid) {
  const D = M.docs;
  return {
    ses: (D.sessions || []).filter(s => ['rpe', 'fc', 'well', 'aus'].some(k => (s[k] || {})[pid] != null)),
    mat: (D.matches || []).filter(m => (m.acta || []).some(a => a.pid === pid) || (m.goals || []).some(g => g.pid === pid || g.ast === pid)),
    inj: (D.injuries || []).filter(x => x.pid === pid),
    tst: (D.tests || []).filter(t => (t.results || {})[pid])
  };
}
async function deletePlayer(M, pid, onProgress) {
  const u = playerUsage(M, pid), strip = ({ id, ...b }) => b;
  const jobs = [];
  u.ses.forEach(s => { const b = strip(JSON.parse(JSON.stringify(s))); ['rpe', 'fc', 'well', 'aus'].forEach(k => { if (b[k]) delete b[k][pid]; }); jobs.push(() => writeDoc('sessions', s.id, b)); });
  u.mat.forEach(m => { const b = strip(JSON.parse(JSON.stringify(m))); b.acta = (b.acta || []).filter(a => a.pid !== pid);
    b.goals = (b.goals || []).map(g => ({ ...g, pid: g.pid === pid ? null : g.pid, ast: g.ast === pid ? null : g.ast })); jobs.push(() => writeDoc('matches', m.id, b)); });
  u.inj.forEach(x => jobs.push(() => deleteDoc('injuries', x.id)));
  u.tst.forEach(t => { const b = strip(JSON.parse(JSON.stringify(t))); delete b.results[pid]; jobs.push(() => writeDoc('tests', t.id, b)); });
  jobs.push(() => deleteDoc('players', pid));
  let n = 0; for (const j of jobs) { await j(); n++; onProgress && onProgress(n, jobs.length); }
}


/* ================= mejoras 4: liga automática, objetivos ================= */
const fv = v => v == null ? '—' : v.toLocaleString(LOC, { maximumFractionDigits: 2 });
const OBJ_CATS = ['Físico', 'Peso / composición', 'Técnico-táctico', 'Readaptación', 'Otro'];
const OBJ_STATES = ['En curso', 'Conseguido', 'No conseguido'];
const OBJ_METRICS = [['', 'Seguimiento manual'], ['peso', 'Peso (kg)'], ['imc', 'IMC'], ['cmj', 'CMJ (cm)'], ['abk', 'Abalakov (cm)'], ['v10', '10 m (s)'], ['v20', '20 m (s)'], ['ift', 'VIFT 30-15 (km/h)']];

function enrichModel3(M) {
  const D = M.docs, cfg = M.cfg, today = todaySerial();
  // ---------- liga ----------
  const base = M.rawRows.map(r => ({ t: r.t, us: r.us, G: r.G, E: r.E, P: r.P, GF: r.GF, GC: r.GC }));
  if (!base.some(r => r.us)) base.unshift({ t: cfg.team, us: true, G: 0, E: 0, P: 0, GF: 0, GC: 0 });
  const tb = (D.table && D.table.baseJ != null) ? D.table.baseJ : Math.max(0, ...base.map(r => r.G + r.E + r.P));
  const usName = cfg.team;
  const leagueDocs = Object.fromEntries((D.league || []).map(x => [x.j, x]));
  const rounds = {};
  for (const [j, d] of Object.entries(leagueDocs)) rounds[j] = (d.games || []).filter(g => g.home && g.away && g.hg != null && g.ag != null).map(g => ({ ...g }));
  for (const m of M.played) {
    const r = rounds[m.j] = rounds[m.j] || [];
    if (r.some(g => g.home === usName || g.away === usName)) continue;
    const home = m.campo === 'Visitante' ? m.rival : usName, away = m.campo === 'Visitante' ? usName : m.rival;
    r.push({ home, away, hg: m.campo === 'Visitante' ? m.gc : m.gf, ag: m.campo === 'Visitante' ? m.gf : m.gc, auto: true });
  }
  M.leagueRounds = rounds;
  const rowsBy = {}; base.forEach(r => { rowsBy[r.t] = r; });
  const unknown = new Set();
  const add = (team, gf, gc) => {
    let r = rowsBy[team];
    if (!r) { r = rowsBy[team] = { t: team, us: team === usName, G: 0, E: 0, P: 0, GF: 0, GC: 0 }; base.push(r); unknown.add(team); }
    r.GF += gf; r.GC += gc; if (gf > gc) r.G++; else if (gf === gc) r.E++; else r.P++;
  };
  const sorted = () => base.map(r => ({ ...r, PJ: r.G + r.E + r.P, Pts: 3 * r.G + r.E, DIF: r.GF - r.GC }))
    .sort((x, y) => y.Pts - x.Pts || y.DIF - x.DIF || y.GF - x.GF || x.t.localeCompare(y.t));
  const posHist = [];
  const js = Object.keys(rounds).map(Number).filter(j => j > tb && rounds[j].length).sort((a, b) => a - b);
  for (const j of js) { rounds[j].forEach(g => { add(g.home, g.hg, g.ag); add(g.away, g.ag, g.hg); }); const s = sorted(); posHist.push({ j, pos: s.findIndex(r => r.us) + 1, pts: (s.find(r => r.us) || {}).Pts }); }
  M.table = sorted();
  M.leagueInfo = { baseJ: tb, lastJ: js.length ? js[js.length - 1] : tb, rounds: js.length, unknown: [...unknown].filter(t => t !== usName), posHist };
  // ---------- objetivos ----------
  const nameOf = Object.fromEntries(M.players.map(p => [p.id, p.name]));
  M.objectives = (D.objectives || []).filter(o => nameOf[o.pid]).map(o => {
    const name = nameOf[o.pid];
    let actual = o.actual ?? null, actualDate = null;
    if (o.metric) {
      const ts = M.tests.filter(t => t.res[name] && t.res[name][o.metric] != null);
      if (ts.length) { const t = ts[ts.length - 1]; actual = t.res[name][o.metric]; actualDate = t.date; }
    }
    let prog = null;
    if (o.ini != null && o.target != null && actual != null && o.target !== o.ini) prog = Math.max(0, Math.min(1, (actual - o.ini) / (o.target - o.ini)));
    const overdue = o.estado === 'En curso' && o.limite != null && o.limite < today;
    return { ...o, name, actual, actualDate, prog, overdue };
  }).sort((a, b) => (a.estado === 'En curso' ? 0 : 1) - (b.estado === 'En curso' ? 0 : 1) || (a.limite ?? 1e9) - (b.limite ?? 1e9));
  M.objectives.filter(o => o.overdue).forEach(o => {
    const p = M.players.find(x => x.id === o.pid);
    if (p && p.estado !== 'Baja') M.alerts.push({ sev: 1, p, t: 'Objetivo vencido', d: `${o.titulo} (límite ${ddmm(o.limite)})` });
  });
  M.alerts.sort((a, b) => b.sev - a.sev || a.p.i - b.p.i);
  return M;
}

/* ---------- vista Liga ---------- */
function vLiga(main) {
  const M = MODEL, edit = canEdit(), info = M.leagueInfo, usName = M.cfg.team;
  const teams = M.table.map(r => r.t).sort((a, b) => a.localeCompare(b));
  const maxJ = Math.max(30, ...M.matches.map(m => m.j));
  if (UI.ligaJ == null) { const withRes = Object.keys(M.leagueRounds).map(Number).filter(j => M.leagueRounds[j].length && j > info.baseJ); UI.ligaJ = withRes.length ? Math.max(...withRes) : Math.min(maxJ, info.baseJ + 1); }
  const j = UI.ligaJ;
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Resultados de liga'),
    h('div', { class: 'sub' }, `Mete los resultados de cada jornada y la clasificación se actualiza sola. La tabla de partida incluye hasta la J${info.baseJ}; se suman las jornadas posteriores.`))));
  main.append(h('div', { class: 'chips', role: 'group', 'aria-label': 'Jornadas' }, Array.from({ length: maxJ }, (_, k) => k + 1).map(x => {
    const n = (M.leagueRounds[x] || []).length, inBase = x <= info.baseJ;
    return h('button', { class: 'chip' + (inBase ? ' dis' : ''), type: 'button', 'aria-pressed': x === j ? 'true' : 'false', onclick: () => { UI.ligaJ = x; route(); } },
      h('span', { class: 'j' }, 'J' + x), h('span', { class: 'sc', style: 'font-size:.8rem' }, inBase ? 'base' : n ? n + ' res.' : '·'), h('span', { class: 'bar' + (n && !inBase ? ' V' : '') }));
  })));
  const ourMatch = M.matches.find(m => m.j === j);
  const doc0 = (M.docs.league || []).find(x => x.j === j) || { j, games: [] };
  const nG = Math.floor(teams.length / 2);
  const ourAuto = ourMatch && ourMatch.played && !(doc0.games || []).some(g => g.home === usName || g.away === usName);
  const games = (doc0.games || []).slice();
  const rowsBox = h('tbody');
  const teamSel = (v, cls) => h('select', { class: 'f ' + cls, disabled: !edit, 'aria-label': cls === 'g-home' ? 'Local' : 'Visitante' }, h('option', { value: '' }, '—'), teams.map(t => h('option', { value: t, selected: t === v }, t)));
  if (ourAuto) {
    const home = ourMatch.campo === 'Visitante' ? ourMatch.rival : usName, away = ourMatch.campo === 'Visitante' ? usName : ourMatch.rival;
    const hg = ourMatch.campo === 'Visitante' ? ourMatch.gc : ourMatch.gf, ag = ourMatch.campo === 'Visitante' ? ourMatch.gf : ourMatch.gc;
    rowsBox.append(h('tr', { style: 'background:var(--accent-soft)' }, h('td', { class: 'l name' }, home), h('td', null, h('b', null, hg)), h('td', null, h('b', null, ag)), h('td', { class: 'l name' }, away),
      h('td', { class: 'l muted' }, 'Desde Partidos')));
  }
  const nRows = Math.max(games.length, nG - (ourAuto || (ourMatch && !ourMatch.played) ? 1 : 0), 1);
  for (let k = 0; k < nRows; k++) {
    const g = games[k] || {};
    rowsBox.append(h('tr', { class: 'g-row' }, h('td', { class: 'l' }, teamSel(g.home, 'g-home')),
      h('td', null, h('input', { type: 'number', inputmode: 'numeric', class: 'n s g-hg', value: g.hg ?? '', disabled: !edit, 'aria-label': 'Goles local', oninput: () => { UI.editing = true; } })),
      h('td', null, h('input', { type: 'number', inputmode: 'numeric', class: 'n s g-ag', value: g.ag ?? '', disabled: !edit, 'aria-label': 'Goles visitante', oninput: () => { UI.editing = true; } })),
      h('td', { class: 'l' }, teamSel(g.away, 'g-away')), h('td', null)));
  }
  main.append(h('div', { class: 'panel section-gap' }, h('h3', null, `Jornada ${j}`),
    j <= info.baseJ ? h('div', { class: 'warnbox', style: 'margin-bottom:10px' }, `La J${j} ya está incluida en la tabla de partida (hasta J${info.baseJ}), así que estos resultados no se suman. Puedes cambiar ese punto de partida en Clasificación → Actualizar tabla.`) : null,
    ourMatch && !ourMatch.played ? h('div', { class: 'info', style: 'margin-bottom:10px' }, `Vuestro partido (${ourMatch.rival}) se añadirá solo cuando metas el resultado en Partidos.`) : null,
    h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null, h('th', { class: 'l' }, 'Local'), h('th', null, 'Goles'), h('th', null, 'Goles'), h('th', { class: 'l' }, 'Visitante'), h('th', null, ''))), rowsBox)),
    edit ? h('div', { class: 'bar-actions' },
      h('button', { class: 'btn', type: 'button', onclick: () => { UI.editing = true; rowsBox.append(h('tr', { class: 'g-row' }, h('td', { class: 'l' }, teamSel('', 'g-home')), h('td', null, h('input', { type: 'number', inputmode: 'numeric', class: 'n s g-hg' })), h('td', null, h('input', { type: 'number', inputmode: 'numeric', class: 'n s g-ag' })), h('td', { class: 'l' }, teamSel('', 'g-away')), h('td', null))); } }, '+ Añadir partido'),
      h('button', { class: 'btn primary', type: 'button', onclick: async e => {
        const out = [], used = new Set();
        for (const tr of $$('tr.g-row', rowsBox)) {
          const hm = tr.querySelector('.g-home').value, aw = tr.querySelector('.g-away').value, hg = num(tr.querySelector('.g-hg').value), ag = num(tr.querySelector('.g-ag').value);
          if (!hm && !aw && hg == null && ag == null) continue;
          if (!hm || !aw) { toast('Falta un equipo en algún partido', true); return; }
          if (hm === aw) { toast(hm + ' no puede jugar contra sí mismo', true); return; }
          if (used.has(hm) || used.has(aw)) { toast('Hay un equipo repetido en la jornada', true); return; }
          used.add(hm); used.add(aw);
          out.push({ home: hm, away: aw, hg, ag });
        }
        e.target.disabled = true;
        try { await writeDoc('league', 'j' + pad2(j), { j, games: out }); toast(`Jornada ${j} guardada`); UI.editing = false; route(); }
        catch (err) { toast(errText(err), true); e.target.disabled = false; }
      } }, 'Guardar jornada')) : null,
    h('div', { class: 'note' }, 'Deja los goles vacíos en los partidos aún no jugados: no cuentan hasta que tengan resultado. Vuestro partido se toma automáticamente de la pestaña Partidos.')));
  main.append(h('div', { class: 'section-gap' }), standingsTable(M, true));
}
function standingsTable(M, compact) {
  const info = M.leagueInfo;
  const tbl = h('table', null, h('thead', null, h('tr', null, ['#', 'Equipo', 'PJ', 'G', 'E', 'P', 'GF', 'GC', 'DIF', 'Pts'].map((t, k) => h('th', { class: k < 2 ? 'l' : '' }, t)))),
    h('tbody', null, M.table.map((t, k) => h('tr', { style: t.us ? 'background:var(--accent-soft)' : '' },
      h('td', null, k + 1), h('td', { class: 'l name', style: t.us ? 'color:var(--accent)' : '' }, t.t), h('td', null, t.PJ), h('td', null, t.G), h('td', null, t.E), h('td', null, t.P),
      h('td', null, t.GF), h('td', null, t.GC), h('td', null, (t.DIF > 0 ? '+' : '') + t.DIF), h('td', null, h('b', null, t.Pts))))));
  return h('div', { class: 'panel' }, h('h3', null, 'Clasificación' + (info.lastJ ? ` · tras la J${info.lastJ}` : '')),
    h('div', { class: 'tablewrap' }, tbl),
    h('div', { class: 'note' }, info.rounds ? `Tabla de partida hasta la J${info.baseJ} + ${info.rounds} jornada(s) de resultados.` : `Tabla introducida a mano (hasta la J${info.baseJ}). Añade resultados en la pestaña Liga para que se actualice sola.`),
    info.unknown.length ? h('div', { class: 'warnbox', style: 'margin-top:8px' }, 'Equipos que no estaban en la tabla de partida (revisa que el nombre coincida): ' + info.unknown.join(', ')) : null);
}
function positionChart(M) {
  const ph = M.leagueInfo.posHist;
  if (ph.length < 2) return null;
  const n = M.table.length;
  const W = chartW(), H = 180, L = 40, R = 8, T = 10, B = 26, iw = W - L - R, ih = H - T - B, step = iw / ph.length;
  const Y = p => T + (p - 1) / Math.max(1, n - 1) * ih, X = k => L + step * (k + .5);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Evolución de la posición' });
  const g = s('g', { class: 'grid' });
  [1, Math.ceil(n / 2), n].forEach(p => { g.append(s('line', { x1: L, x2: W - R, y1: Y(p), y2: Y(p) })); svg.append(s('text', { x: L - 6, y: Y(p) + 4, 'text-anchor': 'end' }, p + 'º')); });
  svg.append(g);
  svg.append(s('path', { d: ph.map((x, k) => (k ? 'L' : 'M') + X(k) + ',' + Y(x.pos)).join(' '), class: 'mline' }));
  ph.forEach((x, k) => { svg.append(s('circle', { cx: X(k), cy: Y(x.pos), r: 4, class: 'dot' })); svg.append(s('text', { x: X(k), y: Y(x.pos) - 9, 'text-anchor': 'middle', style: 'fill:var(--ink);font-weight:700' }, x.pos + 'º'));
    svg.append(s('text', { x: X(k), y: H - 8, 'text-anchor': 'middle' }, 'J' + x.j)); });
  return h('div', { class: 'panel section-gap' }, h('h3', null, 'Evolución de la posición'), h('div', { class: 'chart' }, svg));
}

/* ---------- objetivos (ficha del jugador) ---------- */
function objectivesPanel(M, p) {
  const edit = canEdit(), list = M.objectives.filter(o => o.pid === p.id);
  const panel = h('div', { class: 'panel section-gap' });
  const head = h('div', { class: 'controls', style: 'justify-content:space-between;margin-bottom:10px' }, h('h3', { style: 'margin:0' }, 'Objetivos individuales'),
    edit ? h('button', { class: 'btn sm primary', type: 'button', onclick: () => { UI.editObj = 'new'; UI.editing = true; route(); } }, '+ Añadir objetivo') : null);
  panel.append(head);
  if (UI.editObj && (UI.editObj === 'new' || list.some(o => o.id === UI.editObj))) { panel.append(objectiveForm(M, p, UI.editObj)); return panel; }
  if (!list.length) { panel.append(emptyBox('target', VL('Sin objetivos', 'No goals'), VL('Por ejemplo: bajar a 70 kg antes de diciembre, o subir el VIFT a 19,5 km/h.', 'For example: get down to 70 kg before December, or raise VIFT to 19.5 km/h.'), null, { small: true })); return panel; }
  const unit = m => (OBJ_METRICS.find(x => x[0] === m) || [, ''])[1].replace(/^.*\((.*)\)$/, '$1');
  panel.append(h('div', { class: 'grid', style: 'gap:12px' }, list.map(o => {
    const statePill = o.estado === 'Conseguido' ? 'z-ok' : o.estado === 'No conseguido' ? 'z-bad' : o.overdue ? 'z-warn' : 'z-low';
    const left = o.limite != null ? o.limite - todaySerial() : null;
    return h('div', { style: 'border:1px solid var(--line);border-radius:8px;padding:10px 12px' },
      h('div', { class: 'controls', style: 'justify-content:space-between' },
        h('div', null, h('b', null, o.titulo), ' ', h('span', { class: 'muted' }, o.cat || '')),
        h('div', { class: 'controls' }, h('span', { class: 'pill ' + statePill }, o.overdue ? 'Vencido' : o.estado || 'En curso'),
          edit ? h('button', { class: 'btn sm', type: 'button', onclick: () => { UI.editObj = o.id; UI.editing = true; route(); } }, 'Editar') : null)),
      o.ini != null || o.target != null ? h('div', { style: 'margin-top:8px' },
        h('div', { style: 'height:10px;border-radius:5px;background:var(--line-2);overflow:hidden' }, h('div', { style: `height:100%;width:${Math.round((o.prog ?? 0) * 100)}%;background:${o.prog >= 1 ? 'var(--z-ok)' : 'var(--bar)'}` })),
        h('div', { class: 'sub', style: 'margin-top:4px' }, `Inicial ${fv(o.ini)} → actual ${fv(o.actual)}${o.actualDate ? ' (test ' + ddmm(o.actualDate) + ')' : ''} → objetivo ${fv(o.target)} ${unit(o.metric)}` + (o.prog != null ? ` · ${Math.round(o.prog * 100)} %` : ''))) : null,
      h('div', { class: 'sub', style: 'margin-top:4px' }, [left != null ? (left >= 0 ? `Quedan ${left} días (límite ${ddmmyy(o.limite)})` : `Límite ${ddmmyy(o.limite)}`) : null, o.notas].filter(Boolean).join(' · ')));
  })));
  return panel;
}
function objectiveForm(M, p, id) {
  const d0 = id === 'new' ? null : (M.docs.objectives || []).find(o => o.id === id);
  const o = d0 || { titulo: '', cat: '', metric: '', ini: null, target: null, actual: null, limite: null, estado: 'En curso', notas: '' };
  const close = () => { UI.editObj = null; UI.editing = false; route(); };
  const latest = k => { if (!k) return null; const ts = M.tests.filter(t => t.res[p.name] && t.res[p.name][k] != null); return ts.length ? ts[ts.length - 1].res[p.name][k] : null; };
  const met = h('select', { class: 'f', id: 'o-metric' }, OBJ_METRICS.map(([v, l]) => h('option', { value: v, selected: (o.metric || '') === v }, l)));
  const ini = numIn('o-ini', o.ini, '', { step: 'any' }), act = numIn('o-act', o.actual, '', { step: 'any' });
  const actWrap = h('label', { class: 'f' }, 'Valor actual', act);
  const syncM = () => { const k = met.value; actWrap.hidden = !!k; if (k && ini.value === '') { const v = latest(k); if (v != null) ini.value = Math.round(v * 100) / 100; } };
  met.addEventListener('change', syncM);
  const box = h('div', null,
    h('div', { class: 'formgrid' },
      h('label', { class: 'f wide' }, 'Objetivo', h('input', { type: 'text', id: 'o-tit', value: o.titulo || '', placeholder: 'Bajar a 70 kg, mejorar el CMJ, volver a jugar 90\'…' })),
      h('label', { class: 'f' }, 'Tipo', h('select', { class: 'f', id: 'o-cat' }, h('option', { value: '' }, '—'), OBJ_CATS.map(c => h('option', { value: c, selected: o.cat === c }, c)))),
      h('label', { class: 'f' }, 'Medir con', met),
      h('label', { class: 'f' }, 'Valor inicial', ini),
      h('label', { class: 'f' }, 'Valor objetivo', numIn('o-target', o.target, '', { step: 'any' })),
      actWrap,
      h('label', { class: 'f' }, 'Fecha límite', h('input', { type: 'date', id: 'o-lim', value: isoOf(o.limite) })),
      h('label', { class: 'f' }, 'Estado', h('select', { class: 'f', id: 'o-est' }, OBJ_STATES.map(s0 => h('option', { value: s0, selected: (o.estado || 'En curso') === s0 }, s0)))),
      h('label', { class: 'f wide' }, 'Notas', h('textarea', { id: 'o-notas', rows: 2 }, o.notas || ''))),
    h('div', { class: 'note' }, 'Si lo mides con un test, el valor actual se toma solo del último test del jugador. Con seguimiento manual, actualiza tú el valor actual.'));
  const actions = h('div', { class: 'bar-actions' },
    h('button', { class: 'btn primary', type: 'button', onclick: async e => {
      const out = { pid: p.id, titulo: sval('o-tit'), cat: sval('o-cat'), metric: sval('o-metric'), ini: val('o-ini'), target: val('o-target'), actual: sval('o-metric') ? null : val('o-act'),
        limite: serialOf(sval('o-lim')), estado: sval('o-est') || 'En curso', notas: $('#o-notas').value.trim(), creado: d0 ? (d0.creado ?? todaySerial()) : todaySerial() };
      if (!out.titulo) { toast('Escribe el objetivo', true); return; }
      e.target.disabled = true;
      try { await writeDoc('objectives', d0 ? d0.id : 'o' + todaySerial() + '-' + Math.random().toString(36).slice(2, 6), out); toast('Objetivo guardado'); close(); }
      catch (err) { toast(errText(err), true); e.target.disabled = false; }
    } }, 'Guardar objetivo'),
    h('button', { class: 'btn', type: 'button', onclick: close }, 'Cancelar'));
  if (d0) actions.append(h('button', { class: 'btn danger', type: 'button', onclick: () => actions.replaceChildren(h('div', { class: 'confirm' }, '¿Borrar este objetivo?',
    h('button', { class: 'btn sm danger', type: 'button', onclick: async () => { try { await deleteDoc('objectives', d0.id); toast('Objetivo borrado'); close(); } catch (err) { toast(errText(err), true); } } }, 'Sí, borrar'),
    h('button', { class: 'btn sm', type: 'button', onclick: () => route() }, 'No'))) }, 'Borrar'));
  box.append(actions);
  setTimeout(syncM, 0);
  return box;
}

/* ---------- export/import liga y objetivos ---------- */
function extraSheets3(M, wb) {
  const nameOf = Object.fromEntries(M.players.map(p => [p.id, p.name]));
  const lg = [['Jornada', 'Local', 'Goles local', 'Goles visitante', 'Visitante']];
  (M.docs.league || []).slice().sort((a, b) => a.j - b.j).forEach(d => (d.games || []).forEach(g => lg.push([d.j, g.home, g.hg ?? null, g.ag ?? null, g.away])));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[], [], [], ...lg]), 'LIGA');
  const ob = [['Jugador', 'Objetivo', 'Tipo', 'Métrica', 'Inicial', 'Objetivo (valor)', 'Actual', 'Fecha límite', 'Estado', 'Notas']];
  (M.docs.objectives || []).forEach(o => { if (nameOf[o.pid]) ob.push([nameOf[o.pid], o.titulo, o.cat || null, o.metric || null, o.ini ?? null, o.target ?? null, o.actual ?? null, o.limite ?? null, o.estado || null, o.notas || null]); });
  const ws = XLSX.utils.aoa_to_sheet([[], [], [], ...ob]);
  for (let r = 4; r < 3 + ob.length; r++) { const a = XLSX.utils.encode_cell({ r, c: 7 }); if (ws[a] && typeof ws[a].v === 'number') ws[a].z = 'dd/mm/yyyy'; }
  XLSX.utils.book_append_sheet(wb, ws, 'OBJETIVOS');
}
function extraFromWorkbook3(wb, D, CR, lastRow) {
  const pid = Object.fromEntries(D.players.map(p => [p.name, p.id]));
  if (wb.Sheets.LIGA) {
    const by = {};
    for (let r = 4; r <= lastRow('LIGA'); r++) {
      const j = num(CR('LIGA', r, 0)), hm = str(CR('LIGA', r, 1)), aw = str(CR('LIGA', r, 4)); if (j == null || !hm || !aw) continue;
      (by[j] = by[j] || { id: 'j' + pad2(j), j, games: [] }).games.push({ home: hm, away: aw, hg: num(CR('LIGA', r, 2)), ag: num(CR('LIGA', r, 3)) });
    }
    D.league = Object.values(by);
  }
  if (wb.Sheets.OBJETIVOS) {
    D.objectives = [];
    for (let r = 4; r <= lastRow('OBJETIVOS'); r++) {
      const id = pid[str(CR('OBJETIVOS', r, 0))], t = str(CR('OBJETIVOS', r, 1)); if (!id || !t) continue;
      D.objectives.push({ id: 'o' + r, pid: id, titulo: t, cat: str(CR('OBJETIVOS', r, 2)), metric: str(CR('OBJETIVOS', r, 3)), ini: num(CR('OBJETIVOS', r, 4)), target: num(CR('OBJETIVOS', r, 5)),
        actual: num(CR('OBJETIVOS', r, 6)), limite: toSerial(CR('OBJETIVOS', r, 7)), estado: str(CR('OBJETIVOS', r, 8)) || 'En curso', notas: str(CR('OBJETIVOS', r, 9)) });
    }
  }
}


/* ================= próximo partido ================= */
function teamForm(M, team, beforeJ, n = 3) {
  const out = [];
  const js = Object.keys(M.leagueRounds).map(Number).filter(j => j < beforeJ).sort((a, b) => b - a);
  for (const j of js) {
    const g = M.leagueRounds[j].find(x => x.home === team || x.away === team);
    if (!g) continue;
    const home = g.home === team, gf = home ? g.hg : g.ag, gc = home ? g.ag : g.hg;
    out.push({ j, opp: home ? g.away : g.home, home, gf, gc, res: gf > gc ? 'V' : gf === gc ? 'E' : 'D' });
    if (out.length >= n) break;
  }
  return out;
}
function nextMatchPanel(M) {
  const lastJ = Math.max(0, ...M.played.map(m => m.j));
  const nm = M.matches.filter(m => !m.played && m.j > lastJ && m.rival).sort((a, b) => a.j - b.j)[0];
  if (!nm) return null;
  const us = M.cfg.team, rival = nm.rival, home = nm.campo !== 'Visitante';
  const rowOf = t => { const k = M.table.findIndex(r => r.t === t); return k < 0 ? null : { ...M.table[k], pos: k + 1 }; };
  const rr = rowOf(rival), ur = M.table.find(r => r.us) ? { ...M.table.find(r => r.us), pos: M.table.findIndex(r => r.us) + 1 } : null;
  const formOf = t => teamForm(M, t, nm.j);
  const formBox = (title, t, row) => {
    const f = formOf(t);
    return h('div', { style: 'min-width:0' },
      h('div', { class: 'sub', style: 'font-weight:600;color:var(--ink-2);font-size:.82rem;margin-bottom:6px' }, title),
      row && row.PJ ? h('div', { class: 'controls', style: 'gap:14px;margin-bottom:8px' },
        h('span', null, h('b', { style: 'font:700 1.4rem var(--display)' }, row.pos + 'º'), h('span', { class: 'muted' }, ' en liga')),
        h('span', null, h('b', null, row.Pts), h('span', { class: 'muted' }, ' pts')),
        h('span', { class: 'muted' }, `${row.G}V ${row.E}E ${row.P}D · ${row.GF}-${row.GC}`)) : h('div', { class: 'muted', style: 'margin-bottom:8px' }, 'Sin datos de clasificación'),
      f.length ? h('div', { class: 'grid', style: 'gap:6px' }, f.map(x => h('div', { style: 'display:grid;grid-template-columns:22px 1fr auto;gap:8px;align-items:center;font-size:.86rem' },
        h('span', { class: 'res ' + x.res }, resL(x.res)),
        h('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, h('span', { class: 'muted' }, 'J' + x.j + ' · ' + (x.home ? 'vs ' : 'en ')), shortRival(x.opp) || x.opp),
        h('b', { style: 'font-variant-numeric:tabular-nums' }, x.home ? `${x.gf}-${x.gc}` : `${x.gc}-${x.gf}`))))
        : h('div', { class: 'muted', style: 'font-size:.85rem' }, 'Sin resultados registrados en la pestaña Liga.'));
  };
  const ida = M.played.filter(m => m.rival === rival && m.j < nm.j).slice(-1)[0];
  const daysTo = nm.date != null ? nm.date - todaySerial() : null;
  return h('div', { class: 'panel', style: 'margin-bottom:14px;padding:0;overflow:hidden' },
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px;background:var(--accent);color:var(--on-accent,var(--panel))' },
      h('span', { style: 'font:650 1rem var(--display);letter-spacing:-.005em' }, 'Próximo partido · J' + nm.j),
      h('span', { style: 'font-size:.85rem;font-weight:600' }, nm.date != null ? `${DOW_LONG[(sdate(nm.date).getUTCDay() + 6) % 7]} ${ddmmyy(nm.date)}${daysTo != null && daysTo >= 0 ? (daysTo === 0 ? ' · hoy' : daysTo === 1 ? ' · mañana' : ` · en ${daysTo} días`) : ''}` : 'Fecha por confirmar')),
    h('div', { class: 'scoreboard', style: 'padding:14px 16px 6px' },
      h('div', { class: 'team' + (home ? ' us' : '') }, home ? us : rival),
      h('div', { class: 'score', style: 'font-size:1.4rem' }, 'vs'),
      h('div', { class: 'team r' + (home ? '' : ' us') }, home ? rival : us)),
    h('div', { class: 'meta' }, nm.campo ? h('span', null, home ? 'En casa' : 'Fuera') : h('span', null, 'Campo por confirmar'),
      ida ? h('span', null, 'Ida: ', h('span', { class: 'res ' + ida.res, style: 'margin:0 4px' }, resL(ida.res)), scoreText(ida)) : null),
    h('div', { class: 'grid g2', style: 'padding:6px 16px 16px;gap:18px' },
      formBox('Últimos 3 del rival', rival, rr), formBox('Nuestros últimos 3', us, ur)),
    canEdit() ? h('div', { style: 'padding:0 16px 16px' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { location.hash = 'partidos'; setTimeout(() => { UI.convoca = nm.j; UI.editing = true; route(); }, 60); } }, 'Preparar convocatoria')) : null);
}


/* ================= equipos: varios equipos, fútbol 7, escudo y colores ================= */
const DEFAULT_CREST = (() => { const i = document.querySelector('.crest'); return i ? i.getAttribute('src') : ''; })();
const DEFAULT_COLOR = '#15803d';
const COLOR_PRESETS = [['#15803d', 'Verde césped'], ['#23408e', 'Azul marino'], ['#1e88c8', 'Azul celeste'], ['#0f766e', 'Verde azulado'], ['#c62828', 'Rojo'], ['#8e1b3d', 'Granate'], ['#6a1b9a', 'Morado'], ['#e65100', 'Naranja'], ['#b38600', 'Amarillo oscuro'], ['#263238', 'Negro']];
const CATS = [['F11', 'Fútbol 11'], ['F7', 'Fútbol 7'], ['FS', 'Fútbol sala']];
const catLabel = c => (CATS.find(x => x[0] === c) || CATS[0])[1];
const catDur = c => c === 'FS' ? 40 : c === 'F7' ? 50 : 90;
store.team = (() => { try { return localStorage.getItem('myteam-team') || 'main'; } catch (_) { return 'main'; } })();
store.teams = new Map();
store.unsubs = [];
function colRef(c, tid = store.team) { return tid === 'main' ? store.db.collection(c) : store.db.collection('teams/' + tid + '/' + c); }
async function writeDocT(tid, col, id, data) { await colRef(col, tid).doc(id).set(clean(data)); }
function teamMeta(tid = store.team) {
  if (store.fromSnap) { const t = (store.snapTeams || []).find(x => x.id === tid); return (t && t.docs.meta) || { name: (MODEL && MODEL.cfg.team) || '', cat: 'F11' }; }
  const m = store.teams.get(tid) || {};
  const cfgName = tid === store.team ? ((store.cache.config.get('main') || {}).team) : tid === 'main' ? store.mainName : null;
  if (tid === 'main' && tid === store.team && cfgName) store.mainName = cfgName;
  return { name: m.name || cfgName || (tid === 'main' ? (window.__MYTEAM && !MODEL ? 'My Team' : 'Mi equipo') : 'Equipo'), cat: m.cat || 'F11', crest: m.crest || null, color: m.color || DEFAULT_COLOR };
}
function teamList() {
  if (store.fromSnap) return (store.snapTeams || []).map(t => ({ id: t.id, ...((t.docs && t.docs.meta) || { name: t.id }) }));
  const ids = ['main', ...[...store.teams.keys()].filter(k => k !== 'main')];
  return ids.map(id => ({ id, ...teamMeta(id) }));
}
function hexToRgb(hx) { const v = hx.replace('#', ''); const n = parseInt(v.length === 3 ? v.split('').map(c => c + c).join('') : v, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mixHex(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return '#' + A.map((x, k) => Math.round(x + (B[k] - x) * t).toString(16).padStart(2, '0')).join(''); }
function lum(hx) { return hexToRgb(hx).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((t, v, k) => t + v * [.2126, .7152, .0722][k], 0); }
function applyTheme(meta) {
  const c = /^#[0-9a-f]{6}$/i.test(meta.color || '') ? meta.color : DEFAULT_COLOR;
  const on = lum(c) > .35 ? '#12201a' : '#ffffff';
  const dk = mixHex(c, '#ffffff', .45), dkSoft = mixHex(c, '#000000', .72);
  const dark = c === DEFAULT_COLOR ? '--on-accent:#10161a;' : `--accent:${dk};--accent-soft:${dkSoft};--on-accent:#10161a;--bar:${mixHex(c, '#ffffff', .3)};--bar-hi:${dk};`;
  let st = document.getElementById('teamtheme');
  if (!st) { st = document.createElement('style'); st.id = 'teamtheme'; }
  if (st.parentNode !== document.body || st !== document.body.lastElementChild) document.body.appendChild(st);
  st.textContent = `:root{--accent:${c};--accent-soft:${mixHex(c, '#ffffff', .88)};--on-accent:${on};${c === DEFAULT_COLOR ? '' : `--bar:${c};--bar-hi:${mixHex(c, '#000000', .25)};`}}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${dark}}}:root[data-theme="dark"]{${dark}}`;
  const img = document.querySelector('.crest');
  if (img) { const src = meta.crest || (store.team === 'main' ? DEFAULT_CREST : initialsCrest(meta.name, c)); if (img.getAttribute('src') !== src) img.setAttribute('src', src); }
}
function initialsCrest(name, color) {
  const ini = (name || '?').split(/\s+/).filter(w => w.length > 2 || /^[A-Z0-9]/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${color}"/><text x="32" y="41" font-family="Arial,sans-serif" font-size="24" font-weight="700" text-anchor="middle" fill="${lum(color) > .35 ? '#12201a' : '#fff'}">${ini.replace(/[<&>]/g, '')}</text></svg>`;
  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
}
function renderTeamSwitch() {
  const box = document.getElementById('teamSwitch'); if (!box) return;
  const list = teamList();
  box.replaceChildren();
  if (list.length < 2) return;
  box.append(h('select', { class: 'f', id: 'teamSel', 'aria-label': 'Cambiar de equipo', onchange: e => switchTeam(e.target.value) },
    list.map(t => h('option', { value: t.id, selected: t.id === store.team }, t.name + (t.cat === 'F7' ? ' (F7)' : t.cat === 'FS' ? ' (FS)' : '')))));
}
function subscribeTeam() {
  if (store.team !== 'main' && !store.mainName) colRef('config', 'main').doc('main').get().then(d => { if (d.exists) { store.mainName = d.data().team; renderTeamSwitch(); } }).catch(() => {});
  store.unsubs.forEach(u => { try { u(); } catch (_) {} }); store.unsubs = [];
  store.got = new Set(); COLS.forEach(c => { store.cache[c] = new Map(); });
  store.ready = false; MODEL = null; route();
  for (const col of COLS) {
    store.unsubs.push(colRef(col).onSnapshot(snap => {
      const m = new Map(); snap.docs.forEach(d => { if (d.exists) m.set(d.id, d.data()); });
      store.cache[col] = m; store.got.add(col);
      if (store.got.size === COLS.length) { store.ready = true; rebuild(); }
    }, err => { console.error(col, err); if (err.code === 'revoked') { store.db = null; updateStatus(); } }));
  }
  setTimeout(() => { if (!store.ready) { store.ready = true; rebuild(); } }, 8000);
}
function switchTeam(tid) {
  if (tid === store.team) return;
  store.team = tid; try { localStorage.setItem('myteam-team', tid); } catch (_) {}
  UI.week = UI.j = UI.player = UI.planW = UI.ligaJ = UI.testId = null; UI.editing = false;
  if (store.fromSnap) { const t = store.snapTeams.find(x => x.id === tid); store.local = t ? t.docs : null; applyTheme(teamMeta()); renderTeamSwitch(); rebuild(); return; }
  applyTheme(teamMeta()); renderTeamSwitch();
  subscribeTeam();
}
async function fetchTeamDocs(tid) {
  if (tid === store.team) return currentDocs();
  const out = {};
  for (const c of COLS) {
    const snap = await colRef(c, tid).get();
    const arr = snap.docs.filter(d => d.exists).map(d => ({ ...d.data(), id: d.id }));
    if (c === 'config' || c === 'table') { const d = arr.find(x => x.id === 'main'); if (d) { const { id, ...b } = d; out[c] = b; } else out[c] = c === 'table' ? { rows: [] } : null; }
    else out[c] = arr;
  }
  out.meta = teamMeta(tid);
  return out;
}
async function deleteTeam(tid, onProgress) {
  const jobs = [];
  for (const c of COLS) { const snap = await colRef(c, tid).get(); snap.docs.forEach(d => jobs.push(() => colRef(c, tid).doc(d.id).delete())); }
  jobs.push(() => store.db.collection('teamlist').doc(tid).delete());
  let n = 0; for (const j of jobs) { await j(); n++; onProgress && onProgress(n, jobs.length); }
}
function readCrestFile(file) {
  return new Promise((ok, ko) => {
    if (!file || !/^image\//.test(file.type)) { ko(new Error('Elige una imagen (JPG, PNG…)')); return; }
    const rd = new FileReader();
    rd.onload = () => { const img = new Image(); img.onload = () => {
      const S = 192, cv = document.createElement('canvas'); cv.width = S; cv.height = S; const cx = cv.getContext('2d');
      cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, S, S);
      const k = Math.min(img.width, img.height), sx = (img.width - k) / 2, sy = (img.height - k) / 2;
      cx.drawImage(img, sx, sy, k, k, 0, 0, S, S);
      ok(cv.toDataURL('image/jpeg', .85));
    }; img.onerror = () => ko(new Error('No se pudo leer la imagen')); img.src = rd.result; };
    rd.onerror = () => ko(new Error('No se pudo leer el archivo')); rd.readAsDataURL(file);
  });
}

/* ---------- vista Equipos ---------- */
function vEquipos(main) {
  const edit = canEdit() && !store.fromSnap;
  if (UI.editTeam) return teamEditForm(main, UI.editTeam);
  const list = teamList();
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Equipos'), h('div', { class: 'sub' }, 'Cada equipo tiene su plantilla, sesiones, partidos, liga, tests, escudo y colores. Cambia de equipo aquí o con el selector de arriba.')),
    edit ? h('button', { class: 'btn primary', type: 'button', onclick: () => { UI.editTeam = 'new'; UI.editing = true; route(); } }, '+ Nuevo equipo') : null));
  main.append(h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))' }, list.map(t => {
    const active = t.id === store.team;
    const src = t.crest || (t.id === 'main' ? DEFAULT_CREST : initialsCrest(t.name, t.color || DEFAULT_COLOR));
    return h('div', { class: 'panel', style: active ? 'border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)' : '' },
      h('div', { style: 'display:flex;gap:12px;align-items:center' },
        h('img', { src, alt: '', width: 56, height: 56, style: 'width:56px;height:56px;border-radius:12px;object-fit:cover;flex:none' }),
        h('div', { style: 'min-width:0' }, h('div', { style: 'font:700 1.15rem var(--display);letter-spacing:-.015em' }, t.name),
          h('div', { class: 'controls', style: 'gap:6px;margin-top:4px' }, h('span', { class: 'pill z-none' }, catLabel(t.cat)),
            h('span', { style: `display:inline-block;width:14px;height:14px;border-radius:4px;background:${t.color || DEFAULT_COLOR}` }), active ? h('span', { class: 'pill z-ok' }, 'Abierto') : null))),
      h('div', { class: 'bar-actions' },
        !active ? h('button', { class: 'btn primary', type: 'button', onclick: () => { switchTeam(t.id); location.hash = 'resumen'; } }, 'Abrir') : null,
        edit ? h('button', { class: 'btn', type: 'button', onclick: () => { UI.editTeam = t.id; UI.editing = true; route(); } }, 'Editar') : null));
  })));
}
function teamEditForm(main, id) {
  const isNew = id === 'new', meta = isNew ? { name: '', cat: 'F11', crest: null, color: DEFAULT_COLOR } : teamMeta(id);
  const cfg0 = MODEL ? MODEL.cfg : DEFAULT_CFG;
  let crest = meta.crest || null, color = meta.color || DEFAULT_COLOR;
  const close = () => { UI.editTeam = null; UI.editing = false; route(); };
  const prevImg = h('img', { alt: 'Vista previa del escudo', width: 72, height: 72, style: 'width:72px;height:72px;border-radius:14px;object-fit:cover;flex:none;box-shadow:0 1px 4px rgba(0,0,0,.15)' });
  const nameIn = h('input', { type: 'text', id: 'tm-name', value: meta.name || '', placeholder: 'Infantil B, Cadete A…' });
  const updPrev = () => { prevImg.src = crest || (id === 'main' ? DEFAULT_CREST : initialsCrest(nameIn.value, color)); };
  nameIn.addEventListener('input', updPrev);
  const fileIn = h('input', { type: 'file', accept: 'image/*', id: 'tm-file', hidden: true });
  fileIn.addEventListener('change', async () => { try { crest = await readCrestFile(fileIn.files[0]); updPrev(); } catch (e) { toast(e.message, true); } fileIn.value = ''; });
  const catSel = h('select', { class: 'f', id: 'tm-cat' }, CATS.map(([v, l]) => h('option', { value: v, selected: meta.cat === v }, l)));
  const durIn = numIn('tm-dur', isNew ? 90 : null, '', { min: 10, max: 120 });
  catSel.addEventListener('change', () => { if (isNew) durIn.value = catDur(catSel.value); });
  const colorIn = h('input', { type: 'color', id: 'tm-color', value: color, 'aria-label': 'Color personalizado', style: 'width:44px;height:34px;padding:2px;border:1px solid var(--line);border-radius:8px;background:var(--panel)' });
  const sw = h('div', { class: 'controls', style: 'gap:6px' });
  const paintSw = () => { sw.replaceChildren(...COLOR_PRESETS.map(([hx, l]) => h('button', { type: 'button', title: l, 'aria-label': l, 'aria-pressed': hx.toLowerCase() === color.toLowerCase() ? 'true' : 'false',
    style: `width:30px;height:30px;border-radius:8px;background:${hx};border:2px solid ${hx.toLowerCase() === color.toLowerCase() ? 'var(--ink)' : 'transparent'};cursor:pointer`,
    onclick: () => { color = hx; colorIn.value = hx; paintSw(); updPrev(); previewTheme(); } })), colorIn); };
  const previewTheme = () => { if (id === store.team) applyTheme({ ...meta, color, crest }); };
  colorIn.addEventListener('input', () => { color = colorIn.value; paintSw(); updPrev(); previewTheme(); });
  paintSw(); updPrev();
  main.append(h('div', { class: 'view-head' }, h('h2', null, isNew ? 'Nuevo equipo' : 'Editar equipo')),
    h('div', { class: 'panel' }, h('div', { class: 'formgrid' },
      h('label', { class: 'f' }, 'Nombre del equipo', nameIn),
      h('label', { class: 'f' }, 'Categoría', catSel),
      isNew ? h('label', { class: 'f' }, 'Duración del partido (min)', durIn) : null,
      isNew ? h('label', { class: 'f' }, 'Inicio de temporada (lunes)', h('input', { type: 'date', id: 'tm-start', value: isoOf(cfg0.start) })) : null),
      h('div', { class: 'section-gap' }, h('div', { class: 'sub', style: 'margin-bottom:8px;font-weight:700' }, 'Escudo'),
        h('div', { class: 'controls', style: 'gap:12px' }, prevImg,
          h('button', { class: 'btn', type: 'button', onclick: () => fileIn.click() }, crest ? 'Cambiar escudo' : 'Subir escudo'),
          h('button', { class: 'btn', type: 'button', onclick: () => { crest = null; updPrev(); } }, 'Quitar'), fileIn),
        h('div', { class: 'note' }, 'Se recorta en cuadrado y se reduce automáticamente. Sin escudo se muestran las iniciales del equipo.')),
      h('div', { class: 'section-gap' }, h('div', { class: 'sub', style: 'margin-bottom:8px;font-weight:700' }, 'Color principal de la app'), sw,
        h('div', { class: 'note' }, 'Se usa en botones, pestañas, cabeceras y líneas de los gráficos. En modo oscuro se aclara automáticamente.')),
      h('div', { class: 'note section-gap' }, isNew ? 'Fútbol 7 y fútbol sala: las actas y la revisión de datos cuentan 7 o 5 titulares; la duración y el tiempo de compensatorio se ajustan a la categoría (puedes cambiarlos luego en Ajustes). En fútbol sala los cambios son libres: se apuntan los minutos totales de cada jugador, las posiciones son de sala (cierre, alas, pívot) y se registran las faltas acumuladas.' : 'La duración del partido y los demás parámetros se cambian en Plantilla y datos → Ajustes con este equipo abierto.')));
  const saveBtn = h('button', { class: 'btn primary', type: 'button' }, isNew ? 'Crear equipo' : 'Guardar cambios');
  const actions = h('div', { class: 'bar-actions' }, saveBtn, h('button', { class: 'btn', type: 'button', onclick: () => { if (id === store.team) applyTheme(teamMeta()); close(); } }, 'Cancelar'));
  if (!isNew && id !== 'main') actions.append(h('button', { class: 'btn danger', type: 'button', onclick: () => actions.replaceChildren(h('div', { class: 'confirm' }, `¿Borrar el equipo ${meta.name} con todos sus datos? No se puede deshacer. Descarga antes una copia en Excel si la necesitas.`,
    h('button', { class: 'btn sm danger', type: 'button', onclick: async e => {
      e.target.disabled = true;
      try { if (store.team === id) switchTeam('main'); await deleteTeam(id, (n, t) => { e.target.textContent = `Borrando ${n}/${t}…`; }); toast('Equipo borrado'); close(); }
      catch (err) { toast(errText(err), true); e.target.disabled = false; }
    } }, 'Sí, borrar'),
    h('button', { class: 'btn sm', type: 'button', onclick: () => route() }, 'No'))) }, 'Borrar equipo'));
  main.append(actions);
  saveBtn.addEventListener('click', async () => {
    const name = nameIn.value.trim(); if (!name) { toast('Pon el nombre del equipo', true); return; }
    const cat = catSel.value;
    saveBtn.disabled = true;
    try {
      if (isNew) {
        const tid = 't' + Date.now().toString(36);
        const dur = num(durIn.value) || catDur(cat);
        const start = serialOf(sval('tm-start')) ?? cfg0.start;
        await store.db.collection('teamlist').doc(tid).set(clean({ name, cat, crest, color, created: todaySerial() }));
        await writeDocT(tid, 'config', 'main', { ...DEFAULT_CFG, lo: cfg0.lo, opt: cfg0.opt, risk: cfg0.risk, mono: cfg0.mono, cycle: cfg0.cycle, hooper: cfg0.hooper ?? 18,
          team: name, start, dur, compMin: Math.round(dur / 2), missStreak: cfg0.missStreak ?? 3, lineOf: { ...DEFAULT_LINE }, acwrMode: cfg0.acwrMode || 'rolling' });
        await writeDocT(tid, 'table', 'main', { rows: [{ t: name, us: true }], baseJ: 0 });
        toast('Equipo creado: añade su plantilla'); UI.editTeam = null; UI.editing = false;
        switchTeam(tid); location.hash = 'plantilla';
      } else {
        await store.db.collection('teamlist').doc(id).set(clean({ ...(store.teams.get(id) || {}), name, cat, crest, color }));
        if (id === store.team) { const c = store.cache.config.get('main'); if (c && c.team !== name) await writeDoc('config', 'main', { ...c, team: name }); }
        else { const snap = await colRef('config', id).doc('main').get(); if (snap.exists && snap.data().team !== name) await writeDocT(id, 'config', 'main', { ...snap.data(), team: name }); }
        toast('Equipo guardado'); close();
      }
    } catch (e) { console.error(e); toast(errText(e), true); saveBtn.disabled = false; }
  });
}

const nXI = () => ({ F7: 7, FS: 5 })[teamMeta().cat] || 11;


/* ================= app (APK): copia de seguridad e importación ================= */
const IS_APP = !!window.__APP;
function lsGet(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
async function allTeamsBackup() {
  const all = await allTeamsDocs();
  return { app: 'myteam', v: 1, at: new Date().toISOString(), docs: clean(all.docs), teams: clean(all.teams) };
}
async function exportBackup() {
  const dl = await window.claude?.use?.('downloads');
  if (!dl) { toast('La descarga no está disponible', true); return; }
  try {
    const data = JSON.stringify(await allTeamsBackup());
    const d = new Date(), stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
    await dl.save({ filename: `MyTeam_copia_${stamp}.json`, data });
    lsSet('myteam-backup-at', d.toISOString()); toast('Copia de seguridad descargada'); if (!UI.editing) route();
  } catch (e) { console.error(e); if (!e || e.code !== 'declined') toast('No se pudo crear la copia', true); }
}
function parseBackupText(txt) {
  let o = null;
  const t = txt.trim();
  if (t.startsWith('{')) o = JSON.parse(t);
  else { const m = t.match(/<script type="application\/json" id="snap">([\s\S]*?)<\/script>/); if (m) o = JSON.parse(m[1]); }
  if (!o || !(o.docs || o.teams)) throw new Error('El archivo no contiene datos de My Team');
  const teams = o.teams && o.teams.length ? o.teams : [{ id: 'main', docs: o.docs }];
  return teams.filter(x => x && x.docs);
}
async function importBackup(file, onProgress) {
  const teams = parseBackupText(await file.text());
  const db = store.db; if (!db) throw new Error('Sin base de datos');
  const jobs = [];
  // borrar todo lo actual
  const existing = ['main', ...[...store.teams.keys()].filter(k => k !== 'main')];
  for (const tid of existing) for (const c of COLS) { const snap = await colRef(c, tid).get(); snap.docs.forEach(d => jobs.push(() => colRef(c, tid).doc(d.id).delete())); }
  { const snap = await db.collection('teamlist').get(); snap.docs.forEach(d => jobs.push(() => db.collection('teamlist').doc(d.id).delete())); }
  for (const t of teams) {
    const D = t.docs, tid = t.id || 'main';
    for (const c of COLS) {
      if (c === 'config' || c === 'table') { if (D[c]) jobs.push(() => colRef(c, tid).doc('main').set(clean(D[c]))); continue; }
      for (const d of (D[c] || [])) { const { id, ...b } = d; if (id) jobs.push(() => colRef(c, tid).doc(id).set(clean(b))); }
    }
    if (D.meta) jobs.push(() => db.collection('teamlist').doc(tid).set(clean({ name: D.meta.name, cat: D.meta.cat || 'F11', crest: D.meta.crest || null, color: D.meta.color || DEFAULT_COLOR })));
  }
  let n = 0; for (const j of jobs) { await j(); n++; if (onProgress && n % 20 === 0) onProgress(n, jobs.length); }
  return teams.length;
}
function pickBackupFile(btn) {
  const inp = h('input', { type: 'file', accept: '.json,.txt,.html,.htm,application/json,text/plain,text/html', hidden: true });
  document.body.append(inp);
  inp.addEventListener('change', async () => {
    const f = inp.files[0]; inp.remove(); if (!f) return;
    const txt = btn ? btn.textContent : '';
    try {
      if (btn) btn.disabled = true; UI.editing = true;
      const n = await importBackup(f, (i, t) => { if (btn) btn.textContent = `Importando ${i}/${t}…`; });
      store.team = 'main'; lsSet('myteam-team', 'main');
      toast(n > 1 ? `Importados ${n} equipos` : 'Datos importados');
    } catch (e) { console.error(e); toast(e.message || 'No se pudo importar', true); }
    if (btn) { btn.disabled = false; btn.textContent = txt; }
    UI.editing = false; subscribeTeam();
  });
  inp.click();
}
function appBackupPanel() {
  const at = lsGet('myteam-backup-at');
  const days = at ? Math.floor((Date.now() - Date.parse(at)) / 864e5) : null;
  const confirmBox = h('div');
  const impBtn = h('button', { class: 'btn', type: 'button', onclick: () => {
    confirmBox.replaceChildren(h('div', { class: 'confirm section-gap' }, 'Importar una copia reemplaza TODOS los datos de este móvil (todos los equipos).',
      h('button', { class: 'btn sm danger', type: 'button', onclick: e => { confirmBox.replaceChildren(); pickBackupFile(impBtn); } }, 'Elegir archivo'),
      h('button', { class: 'btn sm', type: 'button', onclick: () => confirmBox.replaceChildren() }, 'Cancelar')));
  } }, 'Importar copia…');
  return h('div', { class: 'panel section-gap' }, h('h3', null, 'Copia de seguridad'),
    h('p', { class: 'sub', style: 'margin:0 0 8px' }, 'Los datos se guardan solo en este móvil. Si desinstalas la app, borras sus datos o cambias de teléfono, se pierden: descarga una copia cada semana y guárdala en Drive o envíatela por WhatsApp.'),
    h('div', { class: days == null || days > 7 ? 'warnbox' : 'info' }, days == null ? 'Todavía no has hecho ninguna copia en este móvil.' : days === 0 ? 'Última copia: hoy.' : `Última copia: hace ${days} día${days === 1 ? '' : 's'}.`),
    h('div', { class: 'bar-actions' }, h('button', { class: 'btn primary', type: 'button', 'data-noi18n': '', onclick: e => shareBackup(e.currentTarget) }, XL('Guardar en Drive o WhatsApp', 'Save to Drive or WhatsApp')), h('button', { class: 'btn', type: 'button', onclick: exportBackup }, 'Descargar copia (.json)'), impBtn),
    confirmBox,
    h('div', { class: 'note' }, window.__MYTEAM ? h('a', { href: 'privacidad.html', target: '_blank', rel: 'noopener' }, 'Política de privacidad') : 'También puedes importar el archivo .html que se descarga desde la versión de Claude («Descargar página»): trae todos los equipos.'));
}
function appSharePanel() {
  const dlBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    const dl = await window.claude?.use?.('downloads');
    try { await dl.save({ filename: 'MyTeam_' + ((MODEL && MODEL.cfg.team) || 'equipo').replace(/[^\w]+/g, '_') + '.html', data: await buildPublicHtml() }); toast('Archivo descargado'); }
    catch (e) { console.error(e); if (!e || e.code !== 'declined') toast('No se pudo descargar', true); }
  } }, 'Descargar página (.html)');
  return h('div', { class: 'panel section-gap' }, h('h3', null, 'Compartir con tu compañero'),
    h('p', { class: 'sub', style: 'margin:0 0 8px' }, 'Descarga una página con una copia de los datos de todos los equipos y mándala por WhatsApp o correo: se abre en cualquier navegador, solo para consultar.'),
    h('div', { class: 'bar-actions', style: 'margin-top:0' }, dlBtn));
}


/* ================= My Team: bienvenida y equipo de ejemplo ================= */
function welcomeView() {
  let color = DEFAULT_COLOR, crest = null;
  const nameIn = h('input', { type: 'text', id: 'w-name', placeholder: 'Cadete A, Juvenil B, Alevín…', autocomplete: 'off' });
  const catSel = h('select', { class: 'f', id: 'w-cat' }, CATS.map(([v, l]) => h('option', { value: v }, l)));
  const today = todaySerial(), dow0 = (sdate(today).getUTCDay() + 6) % 7; // 0 = lunes
  const startIn = h('input', { type: 'date', id: 'w-start', value: isoOf(today - dow0) });
  const prev = h('img', { alt: 'Escudo', width: 64, height: 64, style: 'width:64px;height:64px;border-radius:14px;object-fit:cover;flex:none;box-shadow:0 1px 4px rgba(0,0,0,.15)' });
  const upd = () => { prev.src = crest || initialsCrest(nameIn.value || '?', color); };
  nameIn.addEventListener('input', upd);
  const fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true });
  fileIn.addEventListener('change', async () => { try { crest = await readCrestFile(fileIn.files[0]); upd(); } catch (e) { toast(e.message, true); } fileIn.value = ''; });
  const sw = h('div', { class: 'controls', style: 'gap:6px' });
  const paint = () => sw.replaceChildren(...COLOR_PRESETS.map(([hx, l]) => h('button', { type: 'button', title: l, 'aria-label': l, 'aria-pressed': String(hx === color),
    style: `width:30px;height:30px;border-radius:8px;background:${hx};border:2px solid ${hx === color ? 'var(--ink)' : 'transparent'};cursor:pointer`,
    onclick: () => { color = hx; paint(); upd(); applyTheme({ color, crest }); } })));
  paint(); upd();
  // copia en la nube marcada por defecto al crear el equipo (se puede desmarcar)
  const cloudOk = typeof nubeOn === 'function' && nubeOn() && !cbGet(cbCodeKey);
  const cloudChk = h('input', { type: 'checkbox', id: 'w-cloud', checked: cloudOk });
  const createBtn = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
    const name = nameIn.value.trim(); if (!name) { toast('Escribe el nombre del equipo', true); nameIn.focus(); return; }
    const cat = catSel.value, dur = catDur(cat);
    createBtn.disabled = true;
    try {
      await store.db.collection('teamlist').doc('main').set(clean({ name, cat, crest, color }));
      await writeDoc('table', 'main', { rows: [{ t: name, us: true }], baseJ: 0 });
      await writeDoc('config', 'main', { ...DEFAULT_CFG, team: name, start: serialOf(startIn.value) ?? DEFAULT_CFG.start, dur, compMin: Math.round(dur / 2), hooper: 18, missStreak: 3, acwrMode: 'ewma', trainDays: [0, 2, 4], lineOf: { ...DEFAULT_LINE } });
      if (cloudOk && cloudChk.checked && !cbGet(cbCodeKey)) { cbSet(cbCodeKey, cbNewCode()); cbSet(CB_AUTO, '1'); cbSchedule(15000); }
      toast('Equipo creado'); UI.ad = { step: 'players' }; location.hash = 'aldia';
    } catch (e) { console.error(e); toast(errText(e), true); createBtn.disabled = false; }
  } }, 'Crear mi equipo');
  const demoBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    demoBtn.disabled = true; demoBtn.textContent = 'Preparando ejemplo…';
    try { await loadDemo(); toast('Equipo de ejemplo cargado'); location.hash = 'resumen'; }
    catch (e) { console.error(e); toast('No se pudo cargar el ejemplo', true); demoBtn.disabled = false; demoBtn.textContent = 'Ver un equipo de ejemplo'; }
  } }, 'Ver un equipo de ejemplo');
  return h('div', null,
    h('div', { class: 'panel', style: 'max-width:640px;margin:0 auto' },
      h('h2', null, 'Bienvenido a My Team'),
      h('p', { class: 'sub', style: 'margin:6px 0 14px' }, 'Controla la carga (RPE, ACWR, wellness), los minutos, las actas y los tests de tus equipos de fútbol. Todo se guarda en tu móvil y funciona sin internet.'),
      h('div', { class: 'formgrid' },
        h('label', { class: 'f wide' }, 'Nombre del equipo', nameIn),
        h('label', { class: 'f' }, 'Categoría', catSel),
        h('label', { class: 'f' }, 'Inicio de temporada (lunes)', startIn)),
      h('div', { class: 'section-gap controls', style: 'gap:12px' }, prev,
        h('button', { class: 'btn', type: 'button', onclick: () => fileIn.click() }, 'Subir escudo'), fileIn),
      h('div', { class: 'section-gap' }, h('div', { class: 'sub', style: 'margin-bottom:6px;font-weight:700' }, 'Color de la app'), sw),
      cloudOk ? h('label', { class: 'w-cloud section-gap' }, cloudChk, h('span', null, h('b', null, 'Guardar una copia cifrada en la nube (recomendado)'), h('small', null, 'Si pierdes o cambias de móvil, recuperas todo con tu código. Es gratis y solo tú puedes leerla. Puedes desactivarla cuando quieras en Plantilla → Copia en la nube.'))) : null,
      h('div', { class: 'bar-actions' }, createBtn),
      h('div', { class: 'note' }, 'Podrás añadir más equipos (fútbol 11, fútbol 7 o fútbol sala) desde el botón Equipos.')),
    h('div', { class: 'panel section-gap', style: 'max-width:640px;margin:14px auto 0' },
      h('h3', null, '¿Prefieres verla antes?'),
      h('p', { class: 'sub', style: 'margin:0 0 8px' }, 'Carga un equipo inventado con un mes de sesiones y partidos para ver cómo funciona. Luego podrás borrarlo desde Equipos o importando tu copia.'),
      h('div', { class: 'bar-actions', style: 'margin-top:0' }, demoBtn,
        h('button', { class: 'btn', type: 'button', onclick: e => pickBackupFile(e.target) }, 'Importar copia (.json)'),
        h('button', { class: 'btn', type: 'button', onclick: () => $('#fileIn').click() }, 'Importar Excel'))));
}
async function loadDemo() {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const names = [['Hugo', 'POR'], ['Dani', 'POR'], ['Álex', 'LD'], ['Iker', 'DFC'], ['Pablo', 'DFC'], ['Rubén', 'DFC'], ['Marc', 'LI'], ['Javi', 'LD'], ['Sergio', 'MCD'], ['Adrián', 'MC'], ['Nico', 'MC'], ['Leo', 'MCO'], ['Mateo', 'ED'], ['Izan', 'EI'], ['Lucas', 'DC'], ['Bruno', 'DC'], ['Unai', 'EI'], ['Gonzalo', 'MC']];
  const players = names.map(([n, pos], i) => ({ id: 'p' + pad2(i), i, name: n, ap: '', dorsal: i === 1 ? 13 : i + 1 - (i > 1 ? 1 : 0), pos, estado: 'Activo', fcmax: null, fcrest: null, prev: { goals: 0, ast: 0, ya: 0, rc: 0, gc: 0 } }));
  const today = todaySerial(), dow0 = (sdate(today).getUTCDay() + 6) % 7;
  const start = today - dow0 - 28; // lunes de hace 4 semanas
  const name = LANG === 'en' ? 'Sample team' : 'Equipo de ejemplo';
  const rivals = ['C.D. Atlético Norte', 'U.D. Los Pinos', 'E.F. Río Verde', 'C.F. San Roque', 'A.D. Las Lomas', 'C.D. Puerto Sur', 'U.D. Villanueva'];
  const sessions = [], matches = [];
  const XI = [0, 2, 3, 4, 6, 8, 9, 11, 12, 13, 14], BENCH = [1, 5, 7, 10, 15, 16, 17];
  for (let w = 0; w < 4; w++) {
    const mon = start + 7 * w;
    [[0, 'MD+1', 60, [2, 4], (LANG === 'en' ? 'Active recovery · Rondos · Mobility' : 'Recuperación activa · Rondos · Movilidad')], [2, 'MD-4', 90, [6, 8], (LANG === 'en' ? 'Warm-up · Strength + sprints · Possession 8v8 · Conditioned game' : 'Calentamiento · Fuerza + sprints · Posesión 8x8 · Partido condicionado')], [4, 'MD-2', 75, [4, 6], (LANG === 'en' ? 'Activation · Build-up play · Set pieces · 9v9 game' : 'Activación · Salida de balón · ABP · Partido 9x9')]].forEach(([d, md, dur, [lo, hi], content]) => {
      const rpe = {}; players.forEach(p => { if (rnd() > .1) rpe[p.id] = pick(lo, hi); });
      sessions.push({ id: 's' + (mon + d) + '-1', date: mon + d, dur, md, content, fc: {}, rpe });
    });
    const j = w + 1, mdate = mon + 6, gf1 = pick(0, 2), gf2 = pick(1, 2), gc1 = pick(0, 1), gc2 = pick(0, 1);
    const scorers = []; for (let g = 0; g < gf1 + gf2; g++) scorers.push(XI[pick(6, 10)]);
    const subsOut = [XI[pick(7, 10)], XI[pick(4, 6)], XI[pick(1, 3)]].filter((v, k, a) => a.indexOf(v) === k);
    const subsIn = BENCH.slice(1).sort(() => rnd() - .5).slice(0, subsOut.length);
    const acta = [];
    XI.forEach((pi, k) => acta.push({ pid: players[pi].id, tit: true, dem: players[pi].pos, s: subsOut.includes(pi) ? 60 + 10 * subsOut.indexOf(pi) : null, e: null, re: null, rs: null, goals: scorers.filter(x => x === pi).length, ast: 0, ya: rnd() > .85 ? 1 : 0, rc: 0, gc: pi === 0 ? gc1 + gc2 : 0, val: null, notes: '' }));
    subsIn.forEach((pi, k) => acta.push({ pid: players[pi].id, tit: false, dem: '', s: null, e: 60 + 10 * k, re: null, rs: null, goals: 0, ast: 0, ya: 0, rc: 0, gc: 0, val: null, notes: '' }));
    matches.push({ id: 'j' + pad2(j), j, date: mdate, rival: rivals[w], campo: j % 2 ? 'Visitante' : 'Local', dur: 90, gf1, gf2, gc1, gc2, tf1: pick(3, 8), tf2: pick(3, 8), tc1: pick(2, 6), tc2: pick(2, 6), tabla: null, obs: '', acta });
    const rpe = {}; acta.forEach(a => { rpe[a.pid] = pick(7, 9); });
    sessions.push({ id: 's' + mdate + '-1', date: mdate, dur: 90, md: 'MD', content: '', fc: {}, rpe });
  }
  for (let j = 5; j <= 7; j++) matches.push({ id: 'j' + pad2(j), j, date: start + 7 * (j - 1) + 6, rival: rivals[j - 1], campo: j % 2 ? 'Visitante' : 'Local', dur: 90, gf1: null, gf2: null, gc1: null, gc2: null, tf1: null, tf2: null, tc1: null, tc2: null, tabla: null, obs: '', acta: [] });
  const D = { config: { ...DEFAULT_CFG, team: name, start, dur: 90, compMin: 45, hooper: 18, missStreak: 3, acwrMode: 'ewma', trainDays: [0, 2, 4], lineOf: { ...DEFAULT_LINE } },
    table: { rows: [{ t: name, us: true }, ...rivals.map(t => ({ t, us: false }))], baseJ: 0 },
    players, sessions, matches, injuries: [], tests: [], plan: [], league: [], objectives: [] };
  for (const c of COLS) {
    if (c === 'config' || c === 'table') { await colRef(c).doc('main').set(clean(D[c])); continue; }
    for (const d of D[c]) { const { id, ...b } = d; await colRef(c).doc(id).set(clean(b)); }
  }
  await store.db.collection('teamlist').doc('main').set(clean({ name, cat: 'F11', crest: null, color: '#0f766e' }));
}

