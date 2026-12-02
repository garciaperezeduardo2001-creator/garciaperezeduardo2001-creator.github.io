<script>
/* ================= helpers ================= */
const LANG = (() => { try { const v = localStorage.getItem('myteam-lang'); if (v === 'es' || v === 'en') return v; } catch (_) {} return /^es\b/i.test(navigator.language || 'es') ? 'es' : 'en'; })();
const LOC = LANG === 'en' ? 'en-GB' : 'es-ES';
const resL = r => LANG === 'en' ? ({ V: 'W', E: 'D', D: 'L' })[r] || r : r;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
// iPhone/iPad: los campos numéricos de Safari pierden el valor si se escribe con coma (1,85).
// Allí se usan campos de texto con teclado decimal y la coma se cambia por punto al escribir.
const MT_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
if (MT_IOS) document.addEventListener('input', ev => { const t = ev.target; if (t && t.dataset && t.dataset.num != null && t.value.includes(',')) { const pos = t.selectionStart; t.value = t.value.replace(/,/g, '.'); try { t.setSelectionRange(pos, pos); } catch (_) {} } }, true);
function h(tag, attrs, ...kids) {
  if (MT_IOS && tag === 'input' && attrs && attrs.type === 'number') attrs = { ...attrs, type: 'text', inputmode: attrs.inputmode || 'decimal', autocomplete: 'off', 'data-num': '' };
  const e = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function s(tag, attrs, ...kids) {
  const e = document.createElementNS(SVGNS, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const num = v => (typeof v === 'number' && isFinite(v)) ? v : (typeof v === 'string' && v.trim() !== '' && !isNaN(+v.replace(',', '.')) ? +v.replace(',', '.') : null);
const str = v => v == null ? '' : String(v).trim();
const fmt0 = v => v == null || v === '' ? '—' : Math.round(v).toLocaleString(LOC);
const fmt2 = v => v == null || v === '' ? '—' : v.toLocaleString(LOC, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt1 = v => v == null || v === '' ? '—' : v.toLocaleString(LOC, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pct = v => v == null ? '—' : Math.round(v * 100) + '%';
const D0 = Date.UTC(1899, 11, 30);
const sdate = n => new Date(D0 + n * 864e5);
const ddmm = n => { const d = sdate(n); return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0'); };
const ddmmyy = n => ddmm(n) + '/' + String(sdate(n).getUTCFullYear()).slice(2);
const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const dow = n => DOW[sdate(n).getUTCDay()];
const isoOf = n => n == null ? '' : sdate(n).toISOString().slice(0, 10);
const serialOf = iso => iso ? Math.round((Date.parse(iso + 'T00:00:00Z') - D0) / 864e5) : null;
const todaySerial = () => { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - D0) / 864e5); };
function toSerial(v) {
  if (typeof v === 'number') return Math.round(v);
  if (v instanceof Date) return Math.round((Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()) - D0) / 864e5);
  return null;
}
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const sdp = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const pad2 = n => String(n).padStart(2, '0');
function clean(o) { // JSON-safe: drop undefined, NaN -> null
  if (Array.isArray(o)) return o.map(clean);
  if (o && typeof o === 'object') { const r = {}; for (const [k, v] of Object.entries(o)) if (v !== undefined) r[k] = clean(v); return r; }
  if (typeof o === 'number' && !isFinite(o)) return null;
  return o;
}
const POSITIONS = ['POR', 'LD', 'DFC', 'LI', 'MCD', 'MC', 'MCO', 'ED', 'EI', 'DC'];
const DEFAULT_LINE = { POR: 'POR', LD: 'DF', DFC: 'DF', LI: 'DF', MCD: 'MC', MC: 'MC', MCO: 'MC', ED: 'DL', EI: 'DL', DC: 'DL', CIE: 'DF', ALD: 'MC', ALI: 'MC', UNI: 'MC', PIV: 'DL' };
const POS_FS = ['POR', 'CIE', 'ALD', 'ALI', 'UNI', 'PIV'];
const isFS = () => typeof teamMeta === 'function' && teamMeta().cat === 'FS';
const posList = () => isFS() ? POS_FS : POSITIONS;
const MDS = ['MD-5', 'MD-4', 'MD-3', 'MD-2', 'MD-1', 'MD', 'MD+1', 'MD+2', 'MD+3'];
const ESTADOS = ['Activo', 'Lesionado', 'Baja', 'Invitado'];
const DEFAULT_CFG = { team: 'Mi equipo', start: 46272, rest: 60, a: 1, b: 1.92, dur: 90, lo: .8, opt: 1.3, risk: 1.5, mono: 2, cycle: 5 };

/* ================= Excel -> documents ================= */
function workbookToDocs(wb) {
  for (const n of ['CONFIG', 'PLANTILLA', 'RPE', 'PARTIDOS', 'ACTAS']) if (!wb.Sheets[n]) throw new Error('No encuentro la hoja "' + n + '". ¿Es el Excel de control de carga?');
  const C = (sh, a1) => { const c = wb.Sheets[sh] && wb.Sheets[sh][a1]; return c ? c.v : null; };
  const CR = (sh, r, c) => C(sh, XLSX.utils.encode_cell({ r, c }));
  const lastRow = sh => wb.Sheets[sh] && wb.Sheets[sh]['!ref'] ? XLSX.utils.decode_range(wb.Sheets[sh]['!ref']).e.r : 0;
  const config = {
    team: str(C('CONFIG', 'B4')) || DEFAULT_CFG.team, start: toSerial(C('CONFIG', 'B5')) ?? DEFAULT_CFG.start,
    rest: num(C('CONFIG', 'B6')) ?? 60, a: num(C('CONFIG', 'B7')) ?? 1, b: num(C('CONFIG', 'B8')) ?? 1.92,
    dur: num(C('CONFIG', 'B9')) ?? 90, lo: num(C('CONFIG', 'B10')) ?? .8, opt: num(C('CONFIG', 'B11')) ?? 1.3,
    risk: num(C('CONFIG', 'B12')) ?? 1.5, mono: num(C('CONFIG', 'B13')) ?? 2, cycle: num(C('CONFIG', 'B14')) ?? 5, lineOf: {},
  };
  for (let r = 3; r < 30; r++) { const p = str(CR('CONFIG', r, 4)); if (p) config.lineOf[p] = str(CR('CONFIG', r, 5)); }
  if (!Object.keys(config.lineOf).length) config.lineOf = { ...DEFAULT_LINE };
  const players = [], pidByName = {};
  for (let i = 0; i < 40; i++) {
    const r = 4 + i, name = str(CR('PLANTILLA', r, 1)); if (!name) continue;
    const id = 'p' + pad2(i);
    const pv = c => wb.Sheets.PREVIOS ? (num(CR('PREVIOS', r, c)) || 0) : 0;
    players.push({ id, i, name, dorsal: num(CR('PLANTILLA', r, 0)), ap: str(CR('PLANTILLA', r, 2)), pos: str(CR('PLANTILLA', r, 3)),
      fcmax: num(CR('PLANTILLA', r, 5)), fcrest: num(CR('PLANTILLA', r, 6)), estado: str(CR('PLANTILLA', r, 7)) || 'Activo',
      prev: { goals: pv(1), ast: pv(2), ya: pv(3), rc: pv(4), gc: pv(5) } });
    pidByName[name] = id;
  }
  const matches = [];
  for (let r = 4; r <= Math.max(lastRow('PARTIDOS'), 4); r++) {
    const j = num(CR('PARTIDOS', r, 0)); if (j == null) continue;
    const g = c => num(CR('PARTIDOS', r, c));
    matches.push({ id: 'j' + pad2(j), j, date: toSerial(CR('PARTIDOS', r, 1)), rival: str(CR('PARTIDOS', r, 2)), campo: str(CR('PARTIDOS', r, 3)),
      dur: g(4), gf1: g(5), gf2: g(6), gc1: g(7), gc2: g(8), tf1: g(9), tf2: g(10), tc1: g(11), tc2: g(12), tabla: g(13), obs: str(CR('PARTIDOS', r, 14)), acta: [] });
  }
  const mj = Object.fromEntries(matches.map(m => [m.j, m]));
  let skipped = 0;
  for (let r = 4; r <= lastRow('ACTAS'); r++) {
    const j = num(CR('ACTAS', r, 0)), name = str(CR('ACTAS', r, 1));
    if (j == null || !name) continue;
    if (!mj[j] || !pidByName[name]) { skipped++; continue; }
    const g = c => num(CR('ACTAS', r, c));
    mj[j].acta.push({ pid: pidByName[name], tit: str(CR('ACTAS', r, 2)).toLowerCase().startsWith('s'), e: g(3), s: g(4), re: g(5), rs: g(6),
      goals: g(7) || 0, ast: g(8) || 0, ya: g(9) || 0, rc: g(10) || 0, gc: g(11) || 0, val: g(12), notes: str(CR('ACTAS', r, 13)), dem: str(CR('ACTAS', r, 19)) });
  }
  const sessions = [], seen = {};
  for (let c = 4; c < 4 + 400; c++) {
    const date = toSerial(CR('RPE', 3, c)); if (date == null) continue;
    seen[date] = (seen[date] || 0) + 1;
    const ss = { id: 's' + date + '-' + seen[date], date, md: str(CR('RPE', 4, c)), dur: num(CR('RPE', 5, c)), content: str(CR('RPE', 6, c)), rpe: {}, fc: {} };
    for (const p of players) { const v = num(CR('RPE', 11 + p.i, c)); if (v != null) ss.rpe[p.id] = v; }
    sessions.push(ss);
  }
  if (wb.Sheets.FC) for (let r = 4; r <= lastRow('FC'); r++) {
    const date = toSerial(CR('FC', r, 0)), pid = pidByName[str(CR('FC', r, 1))], m = num(CR('FC', r, 2));
    if (date == null || !pid || m == null) continue;
    const ss = sessions.find(x => x.date === date); if (!ss) { skipped++; continue; }
    ss.fc[pid] = { m, x: num(CR('FC', r, 3)), min: num(CR('FC', r, 4)) };
  }
  const rows = [];
  if (wb.Sheets['CLASIFICACIÓN']) for (let r = 4; r < 20; r++) {
    let t = str(CR('CLASIFICACIÓN', r, 0)); if (r === 4) t = t || config.team; if (!t) continue;
    const g = c => num(CR('CLASIFICACIÓN', r, c));
    rows.push({ t, G: g(1), E: g(2), P: g(3), GF: g(4), GC: g(5), us: r === 4 });
  }
  const out = { config, players, sessions, matches, table: { rows }, skipped };
  extraFromWorkbook(wb, out, CR, lastRow);
  extraFromWorkbook2(wb, out, CR, lastRow);
  extraFromWorkbook3(wb, out, CR, lastRow);
  return out;
}

/* ================= documents -> model ================= */
function zoneOf(acwr, cfg) {
  if (acwr == null) return { k: 'none', t: 'Sin datos' };
  if (acwr < cfg.lo) return { k: 'low', t: 'Carga baja' };
  if (acwr <= cfg.opt) return { k: 'ok', t: 'Óptimo' };
  if (acwr <= cfg.risk) return { k: 'warn', t: 'Precaución' };
  return { k: 'bad', t: 'Riesgo alto' };
}
function docsToModel(D) {
  const cfg = { ...DEFAULT_CFG, ...(D.config || {}) };
  const lineOf = { ...DEFAULT_LINE, ...((D.config && D.config.lineOf) || {}) };
  const players = (D.players || []).slice().sort((a, b) => a.i - b.i).map(p => ({ ...p, line: lineOf[p.pos] || '', estado: p.estado || 'Activo' }));
  const nameOf = Object.fromEntries(players.map(p => [p.id, p.name]));
  const matches = (D.matches || []).slice().sort((a, b) => a.j - b.j).map(d => {
    const m = { ...d, dur: d.dur > 0 ? d.dur : cfg.dur, rival: d.rival || '' };
    m.events = (d.goals || []).filter(e => e && e.min != null);
    if (m.events.length) {
      const fav = m.events.filter(e => e.side !== 'c'), con = m.events.filter(e => e.side === 'c');
      m.gf1 = fav.filter(e => halfOf(e.min, m.dur) === 1).length; m.gf2 = fav.length - m.gf1;
      m.gc1 = con.filter(e => halfOf(e.min, m.dur) === 1).length; m.gc2 = con.length - m.gc1;
    }
    m.played = [m.gf1, m.gf2, m.gc1, m.gc2].some(v => v != null);
    if (m.played) { m.gf = (m.gf1 || 0) + (m.gf2 || 0); m.gc = (m.gc1 || 0) + (m.gc2 || 0); m.res = m.gf > m.gc ? 'V' : m.gf === m.gc ? 'E' : 'D'; m.pts = { V: 3, E: 1, D: 0 }[m.res]; }
    m.week = m.date != null ? Math.floor((m.date - cfg.start) / 7) + 1 : null;
    return m;
  });
  const mByDate = {}; matches.forEach(m => { if (m.date != null && !mByDate[m.date]) mByDate[m.date] = m; });
  const actas = [];
  for (const m of matches) for (const a0 of (m.acta || [])) {
    const name = nameOf[a0.pid]; if (!name) continue;
    const a = { goals: 0, ast: 0, ya: 0, rc: 0, gc: 0, ...a0, j: m.j, name };
    const st = [];
    if (a.tit) st.push([0, a.s ?? m.dur]); else if (a.e != null) st.push([a.e, a.s ?? m.dur]);
    if (a.re != null) st.push([a.re, a.rs ?? m.dur]);
    a.stints = a0.mt != null ? (a0.mt > 0 ? [[0, Math.min(a0.mt, m.dur)]] : []) : st.map(([x, y]) => [x, Math.max(x, y)]);
    a.min = a0.mt != null ? a0.mt : a.stints.reduce((t, [x, y]) => t + (y - x), 0);
    a.manual = a0.mt != null;
    if (m.events.length) {
      a.goals = m.events.filter(e => e.side !== 'c' && e.pid === a0.pid).length;
      a.ast = m.events.filter(e => e.side !== 'c' && e.ast === a0.pid).length;
      const pl = players.find(p => p.id === a0.pid);
      if (!a.manual && (a.dem === 'POR' || (!a.dem && pl && pl.pos === 'POR'))) a.gc = m.events.filter(e => e.side === 'c' && onFieldAt(a, e.min)).length;
    }
    actas.push(a);
  }
  const actaMin = {}; actas.forEach(a => { actaMin[a.j + '|' + a.name] = (actaMin[a.j + '|' + a.name] || 0) + a.min; });
  const sessions = [], fc = [];
  (D.sessions || []).slice().sort((a, b) => a.date - b.date || (a.id < b.id ? -1 : 1)).forEach(d => {
    if (d.date == null) return;
    const m = mByDate[d.date] || null;
    const tipo = m ? 'Partido' : d.md === 'MD+1' ? 'Recuperación' : 'Entreno';
    const durUsed = d.dur > 0 ? d.dur : (m ? m.dur : 0);
    const ss = { id: d.id, n: sessions.length + 1, date: d.date, md: d.md || '', rawDur: d.dur, dur: durUsed, content: d.content || '', tipo, match: m,
      week: Math.floor((d.date - cfg.start) / 7) + 1, rpe: {}, load: {}, doc: d };
    for (const [pid, v] of Object.entries(d.rpe || {})) {
      const name = nameOf[pid]; if (!name || v == null) continue;
      let mins = durUsed; if (m && actaMin[m.j + '|' + name] != null) mins = actaMin[m.j + '|' + name];
      ss.rpe[name] = v; ss.load[name] = v * mins;
    }
    for (const [pid, f] of Object.entries(d.fc || {})) {
      const p = players.find(x => x.id === pid); if (!p || f.m == null) continue;
      const fcx = f.x ?? p.fcmax ?? null, rest = p.fcrest || cfg.rest;
      let mins = f.min; if (mins == null) mins = m ? (actaMin[m.j + '|' + p.name] ?? m.dur) : durUsed;
      const dfc = fcx ? (f.m - rest) / (fcx - rest) : null;
      fc.push({ date: d.date, name: p.name, fcm: f.m, fcx, mins, dfc, line: p.line, week: ss.week, trimp: dfc != null && mins != null ? mins * dfc * cfg.a * Math.exp(cfg.b * dfc) : null });
    }
    const loads = Object.values(ss.load), rpes = Object.values(ss.rpe);
    ss.nPl = rpes.length; ss.rpeAvg = mean(rpes); ss.loadAvg = mean(loads); ss.loadSum = loads.reduce((x, y) => x + y, 0);
    sessions.push(ss);
  });
  const prev = Object.fromEntries(players.map(p => [p.name, { goals: 0, ast: 0, ya: 0, rc: 0, gc: 0, ...(p.prev || {}) }]));
  const rows = ((D.table && D.table.rows) || []).map((r0, k) => {
    const r = { t: r0.us ? (r0.t || cfg.team) : r0.t, G: r0.G || 0, E: r0.E || 0, P: r0.P || 0, GF: r0.GF || 0, GC: r0.GC || 0, us: !!r0.us, k };
    r.PJ = r.G + r.E + r.P; r.Pts = 3 * r.G + r.E; r.DIF = r.GF - r.GC; return r;
  });
  const table = rows.slice().sort((x, y) => y.Pts - x.Pts || y.DIF - x.DIF || y.GF - x.GF || x.k - y.k);
  const M0 = compute({ cfg, lineOf, players, matches, actas, sessions, fc, prev, table, rawRows: rows, docs: D });
  applyEwma(M0);
  return enrichModel3(enrichModel2(enrichModel(M0, D)));
}
function compute(M) {
  const { cfg, players, sessions, matches, actas } = M;
  const maxW = Math.max(1, ...sessions.map(s => s.week));
  M.maxW = maxW; M.weeks = Array.from({ length: maxW }, (_, k) => k + 1);
  M.pw = {};
  for (const p of players) {
    const wk = M.weeks.map(w => {
      const ss = sessions.filter(s => s.week === w && s.rpe[p.name] != null);
      const days = Array.from({ length: 7 }, (_, d) => ss.filter(s => s.date === cfg.start + (w - 1) * 7 + d).reduce((t, s) => t + s.load[p.name], 0));
      const load = days.reduce((x, y) => x + y, 0), sd = sdp(days);
      return { w, n: ss.length, load, days, rpe: mean(ss.map(s => s.rpe[p.name])), mono: ss.length && sd > 0 ? mean(days) / sd : null,
        minPartido: actas.filter(a => a.name === p.name && matches.find(m => m.j === a.j && m.week === w)).reduce((t, a) => t + a.min, 0),
        trimp: M.fc.filter(f => f.name === p.name && f.week === w && f.trimp != null).reduce((t, f) => t + f.trimp, 0) };
    });
    wk.forEach((x, k) => {
      x.chronic = wk.slice(Math.max(0, k - 3), k + 1).reduce((t, y) => t + y.load, 0) / Math.min(4, k + 1);
      x.acwr = x.n > 0 && x.chronic > 0 ? x.load / x.chronic : null;
      x.strain = x.mono != null ? x.load * x.mono : null; x.zone = zoneOf(x.acwr, cfg);
    });
    M.pw[p.name] = wk;
  }
  M.tw = M.weeks.map(w => {
    const ss = sessions.filter(s => s.week === w);
    const days = Array.from({ length: 7 }, (_, d) => ss.filter(s => s.date === cfg.start + (w - 1) * 7 + d).reduce((t, s) => t + (s.loadAvg || 0), 0));
    const load = days.reduce((x, y) => x + y, 0), sd = sdp(days);
    return { w, n: ss.length, days, load, mono: ss.length && sd > 0 ? mean(days) / sd : null, match: matches.find(m => m.week === w) || null };
  });
  M.tw.forEach((x, k) => {
    x.chronic = x.n ? mean(M.tw.slice(Math.max(0, k - 3), k + 1).map(y => y.load)) : null;
    x.acwr = x.n && x.chronic > 0 ? x.load / x.chronic : null; x.strain = x.mono != null ? x.load * x.mono : null; x.zone = zoneOf(x.acwr, cfg);
  });
  const played = matches.filter(m => m.played);
  M.played = played; M.minPos = played.reduce((t, m) => t + m.dur, 0);
  const entrenos = sessions.filter(s => s.tipo !== 'Partido'); M.nEntrenos = entrenos.length;
  M.stats = players.map(p => {
    const A = actas.filter(a => a.name === p.name), pv = M.prev[p.name];
    const st = { p, conv: A.length, tit: A.filter(a => a.tit).length, pj: A.filter(a => a.min > 0).length, min: A.reduce((t, a) => t + a.min, 0),
      goals: A.reduce((t, a) => t + (a.goals || 0), 0) + (pv.goals || 0), ast: A.reduce((t, a) => t + (a.ast || 0), 0) + (pv.ast || 0),
      ya: A.reduce((t, a) => t + (a.ya || 0), 0) + (pv.ya || 0), rc: A.reduce((t, a) => t + (a.rc || 0), 0) + (pv.rc || 0),
      gc: p.pos === 'POR' ? A.reduce((t, a) => t + (a.gc || 0), 0) + (pv.gc || 0) : null,
      val: mean(A.filter(a => a.val != null).map(a => a.val)),
      ent: entrenos.filter(s => s.rpe[p.name] != null).length + (pv.ent || 0), rpe: mean(entrenos.filter(s => s.rpe[p.name] != null).map(s => s.rpe[p.name])),
      load: sessions.reduce((t, s) => t + (s.load[p.name] || 0), 0) };
    st.ga = st.goals + st.ast; st.pctMin = M.minPos ? st.min / M.minPos : null; st.pctEnt = (M.nEntrenos + (cfg.prevEnt || 0)) ? st.ent / (M.nEntrenos + (cfg.prevEnt || 0)) : null;
    st.minGol = st.goals ? st.min / st.goals : null; st.toBan = cfg.cycle - (st.ya % cfg.cycle);
    st.gc90 = st.gc != null && st.min ? st.gc / st.min * 90 : null;
    return st;
  });
  return M;
}

/* ================= model -> Excel (copia de seguridad, mismo formato que el Excel maestro) ================= */
function modelToWorkbook(M) {
  const D = M.docs, wb = XLSX.utils.book_new();
  const put = (aoa, r, c, v) => { while (aoa.length <= r) aoa.push([]); aoa[r][c] = v; };
  const sheet = (name, aoa, dateCells = []) => {
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    for (const a of dateCells) if (ws[a]) ws[a].z = 'dd/mm/yyyy';
    XLSX.utils.book_append_sheet(wb, ws, name);
  };
  const A = (r, c) => XLSX.utils.encode_cell({ r, c });
  const cfg = M.cfg;
  let a = [], dc = [];
  put(a, 0, 0, 'Configuración (copia exportada desde la página)');
  [['Nombre de nuestro equipo', cfg.team], ['Inicio de temporada (lunes semana 1)', cfg.start], ['FC reposo por defecto', cfg.rest], ['Factor a del TRIMP', cfg.a],
    ['Constante b del TRIMP', cfg.b], ['Duración de partido (min)', cfg.dur], ['ACWR bajo', cfg.lo], ['ACWR óptimo hasta', cfg.opt], ['ACWR precaución hasta', cfg.risk],
    ['Monotonía alerta', cfg.mono], ['Amarillas por ciclo', cfg.cycle]].forEach(([k, v], i) => { put(a, 3 + i, 0, k); put(a, 3 + i, 1, v); });
  dc.push('B5'); put(a, 2, 4, 'Posición'); put(a, 2, 5, 'Línea');
  POSITIONS.forEach((p, i) => { put(a, 3 + i, 4, p); put(a, 3 + i, 5, M.lineOf[p] || DEFAULT_LINE[p]); });
  sheet('CONFIG', a, dc);
  a = []; put(a, 3, 0, 'Dorsal'); ['Jugador', 'Apellidos', 'Posición', 'Línea', 'FC máx', 'FC reposo', 'Estado'].forEach((t, k) => put(a, 3, 1 + k, t));
  M.players.forEach(p => { const r = 4 + p.i; put(a, r, 0, p.dorsal ?? null); put(a, r, 1, p.name); put(a, r, 2, p.ap || null); put(a, r, 3, p.pos || null); put(a, r, 4, p.line || null); put(a, r, 5, p.fcmax ?? null); put(a, r, 6, p.fcrest ?? null); put(a, r, 7, p.estado); });
  sheet('PLANTILLA', a);
  a = []; dc = [];
  ['Fecha', 'Día MD', 'Duración (min)', 'Contenido'].forEach((t, k) => put(a, 3 + k, 3, t)); put(a, 10, 1, 'Jugador');
  M.players.forEach(p => { put(a, 11 + p.i, 0, p.dorsal ?? null); put(a, 11 + p.i, 1, p.name); put(a, 11 + p.i, 2, p.pos || null); });
  M.sessions.forEach((ss, k) => {
    const c = 4 + k; put(a, 3, c, ss.date); dc.push(A(3, c)); put(a, 4, c, ss.md || null); put(a, 5, c, ss.rawDur ?? null); put(a, 6, c, ss.content || null);
    for (const [pid, v] of Object.entries(ss.doc.rpe || {})) { const p = M.players.find(x => x.id === pid); if (p) put(a, 11 + p.i, c, v); }
  });
  sheet('RPE', a, dc);
  a = []; dc = [];
  ['Jornada', 'Fecha', 'Rival', 'Campo', 'Duración', 'GF 1ª', 'GF 2ª', 'GC 1ª', 'GC 2ª', 'Tiros fav. 1ª', 'Tiros fav. 2ª', 'Tiros contra 1ª', 'Tiros contra 2ª', 'Posición tabla', 'Crónica'].forEach((t, k) => put(a, 3, k, t));
  (D.matches || []).slice().sort((x, y) => x.j - y.j).forEach((m, k) => {
    const r = 4 + k; [m.j, m.date, m.rival, m.campo, m.dur, m.gf1, m.gf2, m.gc1, m.gc2, m.tf1, m.tf2, m.tc1, m.tc2, m.tabla, m.obs].forEach((v, c) => put(a, r, c, v ?? null));
    if (m.date != null) dc.push(A(r, 1));
  });
  sheet('PARTIDOS', a, dc);
  a = [];
  ['Jornada', 'Jugador', 'Titular', 'Entra', 'Sale', 'Re-entra', 'Re-sale', 'Goles', 'Asist.', 'Amarillas', 'Rojas', 'Goles encajados', 'Valoración', 'Notas'].forEach((t, k) => put(a, 3, k, t));
  put(a, 3, 19, 'Demarcación');
  let r = 4;
  (D.matches || []).slice().sort((x, y) => x.j - y.j).forEach(m => (m.acta || []).forEach(x => {
    const p = M.players.find(q => q.id === x.pid); if (!p) return;
    [m.j, p.name, x.tit ? 'Sí' : 'No', x.e, x.s, x.re, x.rs, x.goals || null, x.ast || null, x.ya || null, x.rc || null, x.gc || null, x.val, x.notes || null].forEach((v, c) => put(a, r, c, v ?? null));
    put(a, r, 19, x.dem || null); r++;
  }));
  sheet('ACTAS', a);
  a = []; dc = []; ['Fecha', 'Jugador', 'FC media', 'FC máx', 'Minutos'].forEach((t, k) => put(a, 3, k, t)); r = 4;
  M.sessions.forEach(ss => Object.entries(ss.doc.fc || {}).forEach(([pid, f]) => {
    const p = M.players.find(q => q.id === pid); if (!p) return;
    put(a, r, 0, ss.date); dc.push(A(r, 0)); put(a, r, 1, p.name); put(a, r, 2, f.m); put(a, r, 3, f.x ?? null); put(a, r, 4, f.min ?? null); r++;
  }));
  sheet('FC', a, dc);
  a = []; ['Jugador', 'Goles', 'Asist.', 'Amarillas', 'Rojas', 'Goles encajados'].forEach((t, k) => put(a, 3, k, t));
  M.players.forEach(p => { const pv = p.prev || {}; const rr = 4 + p.i; put(a, rr, 0, p.name); ['goals', 'ast', 'ya', 'rc', 'gc'].forEach((k, c) => put(a, rr, 1 + c, pv[k] || null)); });
  sheet('PREVIOS', a);
  a = []; ['Equipo', 'G', 'E', 'P', 'GF', 'GC'].forEach((t, k) => put(a, 3, k, t));
  M.rawRows.forEach((t, k) => [t.t, t.G, t.E, t.P, t.GF, t.GC].forEach((v, c) => put(a, 4 + k, c, v)));
  sheet('CLASIFICACIÓN', a);
  extraSheets(M, wb);
  extraSheets2(M, wb);
  extraSheets3(M, wb);
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
}

/* ================= store ================= */
const COLS = ['config', 'players', 'sessions', 'matches', 'table', 'injuries', 'tests', 'plan', 'league', 'objectives'];
const store = { db: null, live: false, canWrite: false, cache: Object.fromEntries(COLS.map(c => [c, new Map()])), got: new Set(), local: null };
let MODEL = null;
const SNAP = (() => { try { const e = document.getElementById('snap'); return e ? JSON.parse(e.textContent) : null; } catch (_) { return null; } })();
const WRAP_HEAD = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n';
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined && k !== 'skipped').sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
const b64dec = b => new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));
async function allTeamsDocs() {
  if (store.fromSnap) return { docs: (store.snapTeams.find(t => t.id === 'main') || store.snapTeams[0]).docs, teams: store.snapTeams };
  const teams = [];
  for (const t of teamList()) { const d = await fetchTeamDocs(t.id); teams.push({ id: t.id, docs: { ...d, meta: { name: t.name, cat: t.cat, crest: t.crest || null, color: t.color } } }); }
  return { docs: teams[0].docs, teams };
}
async function buildPublicHtml() {
  const S = window.__SRC || (window.__SRC_URL ? await fetch(window.__SRC_URL).then(r => r.json()).catch(() => null) : null); if (!S) throw new Error('Falta el código fuente de la página');
  const all = await allTeamsDocs();
  const snap = JSON.stringify({ at: new Date().toISOString(), docs: clean(all.docs), teams: clean(all.teams) }).replace(/</g, '\\u003c');
  return WRAP_HEAD + b64dec(S.pre) + '<script type="application/json" id="snap">' + snap + '<\/script>\n'
    + '<script>window.__SRC={pre:"' + S.pre + '",post:"' + S.post + '"};<\/script>\n' + b64dec(S.post) + '</body></html>';
}
function publicOutdated() {
  if (!SNAP || !SNAP.docs) return true;
  try {
    const st = SNAP.teams || [{ id: 'main', docs: SNAP.docs }];
    if (st.length !== teamList().length) return true;
    const t = st.find(x => x.id === store.team); if (!t) return true;
    const { meta, ...d } = t.docs; const m = teamMeta();
    if (store.team !== 'main' || meta) { if (!meta || meta.name !== m.name || meta.cat !== m.cat || (meta.color || DEFAULT_COLOR) !== m.color || (meta.crest || null) !== (m.crest || null)) return true; }
    return stable(clean(d)) !== stable(clean(currentDocs()));
  } catch (_) { return true; }
}
const fmtAt = iso => { try { const d = new Date(iso); return d.toLocaleDateString(LOC, { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
function currentDocs() {
  if (store.local) return store.local;
  const g = c => Array.from(store.cache[c].entries()).map(([id, d]) => ({ ...d, id }));
  return { config: (store.cache.config.get('main') || null), players: g('players'), sessions: g('sessions'), matches: g('matches'), table: store.cache.table.get('main') || { rows: [] }, injuries: g('injuries'), tests: g('tests'), plan: g('plan'), league: g('league'), objectives: g('objectives') };
}
function hasData(D) { return (D.players && D.players.length) || (D.sessions && D.sessions.length) || !!(D.config && D.config.team); }
let rebuildQueued = false;
function rebuild() {
  if (rebuildQueued) return; rebuildQueued = true;
  queueMicrotask(() => {
    rebuildQueued = false;
    const D = currentDocs();
    try { MODEL = hasData(D) ? docsToModel(D) : null; } catch (e) { console.error(e); MODEL = null; }
    $('#teamName').firstChild.nodeValue = MODEL ? MODEL.cfg.team : teamMeta().name;
    applyTheme(teamMeta()); renderTeamSwitch();
    if (!UI.editing) route();
  });
}
async function writeDoc(col, id, data) {
  if (!store.db) throw { code: 'unavailable', message: 'Sin conexión con la base de datos' };
  try { await colRef(col).doc(id).set(clean(data)); }
  catch (e) {
    if (e && e.code === 'invalid_argument' && !(store.canWriteKnown)) { store.canWrite = false; updateStatus(); }
    throw e;
  }
}
async function deleteDoc(col, id) { await colRef(col).doc(id).delete(); }
function errText(e) {
  const c = e && e.code;
  if (c === 'invalid_argument') return 'No tienes permiso para modificar los datos de esta página.';
  if (c === 'quota_exceeded') return 'Se ha llenado el espacio de datos de la página.';
  if (c === 'resource_exhausted') return 'Demasiados cambios seguidos. Espera unos segundos y vuelve a intentarlo.';
  return 'No se pudo guardar. Revisa la conexión y vuelve a intentarlo.';
}
function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, err ? 6000 : 2600); }
function updateStatus() {
  const st = $('#status');
  const outdated = store.isAdmin && store.ready && MODEL && publicOutdated();
  st.replaceChildren(store.fromSnap ? 'Solo lectura · datos del ' + fmtAt(SNAP.at) : store.local ? 'Vista local del Excel (sin guardar)' : !store.db ? 'Solo lectura' : store.canWrite ? h('span', null, h('b', null, '●'), IS_APP ? ' Guardado en el móvil' : ' Guardado en la nube') : 'Solo lectura',
    ...(outdated ? [h('a', { href: '#plantilla', style: 'margin-left:8px;color:var(--z-warn);font-weight:700' }, '· Vista pública sin actualizar')] : []));
  $('#newSessionBtn').hidden = !(store.db && store.canWrite && MODEL);
}
let canEdit = () => !!(store.db && store.canWrite && !store.local);

/* ================= routing ================= */
const UI = { week: null, j: null, player: null, sort: { k: 'min', d: -1 }, editing: false, editSession: null, editMatch: null, editTable: false };
const VIEWS = { resumen: vResumen, partidos: vPartidos, carga: vCarga, jugador: vJugador, estadisticas: vStats, sesiones: vSesiones, clasificacion: vClasif, plantilla: vPlantilla, registrar: vRegistrar, plan: vPlan, lesiones: vLesiones, tests: vTests, liga: vLiga, equipos: vEquipos };
function route() {
  const k = (location.hash || '#resumen').slice(1);
  const view = VIEWS[k] ? k : 'resumen';
  if (view !== 'registrar') UI.editSession = UI.editSession && view === 'registrar' ? UI.editSession : null;
  $$('.tab').forEach(t => t.setAttribute('aria-current', t.getAttribute('href') === '#' + view ? 'page' : 'false'));
  updateStatus();
  const main = $('#main'); main.replaceChildren();
  if (!store.ready) { main.append(h('div', { class: 'empty' }, 'Cargando datos…')); return; }
  if (!MODEL && view !== 'plantilla' && view !== 'equipos' && view !== 'aldia') { main.append(emptyState()); return; }
  if (MODEL && !MODEL.players.length && !['plantilla', 'equipos', 'liga', 'clasificacion', 'aldia', 'tests'].includes(view)) {
    main.append(h('div', { class: 'panel empty' }, h('h2', { style: 'margin-bottom:8px' }, 'Equipo sin jugadores'),
      h('p', null, canEdit() ? 'Empieza añadiendo la plantilla. Después podrás registrar sesiones, partidos y tests.' : 'Todavía no se ha cargado la plantilla de este equipo.'),
      canEdit() ? h('div', { class: 'bar-actions', style: 'justify-content:center' }, h('a', { class: 'btn primary', href: '#aldia' }, AL('Pasar datos que ya tenía', 'Bring in data I already had')), h('a', { class: 'btn', href: '#plantilla' }, 'Ir a la plantilla'), h('button', { class: 'btn', type: 'button', onclick: () => $('#fileIn').click() }, 'Importar desde Excel')) : null));
    return;
  }
  try { VIEWS[view](main); } catch (e) { console.error(e); main.append(h('div', { class: 'empty' }, 'No se pudo dibujar esta sección: ' + e.message)); }
}
function go(view) { UI.editing = false; if (location.hash === '#' + view) route(); else location.hash = view; }
addEventListener('hashchange', () => { UI.editing = false; UI.editMatch = null; UI.editTable = false; UI.editInj = null; UI.editTest = null; UI.convoca = null; UI.editObj = null; UI.editTeam = null; route(); });
function emptyState() {
  if (window.__MYTEAM && canEdit()) return welcomeView();
  return h('div', { class: 'panel empty' },
    h('h2', { style: 'margin-bottom:8px' }, 'Todavía no hay datos'),
    h('p', null, canEdit() ? 'Carga tu Excel de control de carga para empezar. Después podrás registrar sesiones, partidos y actas desde aquí.' : 'Cuando el responsable cargue los datos aparecerán aquí. También puedes abrir un Excel para verlo en este dispositivo.'),
    h('div', { class: 'bar-actions', style: 'justify-content:center' }, IS_APP ? h('button', { class: 'btn primary', type: 'button', onclick: e => pickBackupFile(e.target) }, 'Importar copia (.json / .html)') : null, h('button', { class: 'btn' + (IS_APP ? '' : ' primary'), type: 'button', onclick: () => $('#fileIn').click() }, canEdit() ? 'Cargar Excel' : 'Ver un Excel aquí')),
    IS_APP ? h('p', { class: 'note' }, 'Para traer tus datos de la versión de Claude: allí, en Plantilla y datos, pulsa «Descargar página (.html)» y luego importa ese archivo aquí.') : null);
}

/* ================= tooltip & charts ================= */
const tip = $('#tip');
function showTip(ev, lines) {
  tip.replaceChildren(...lines.map((l, i) => i === 0 ? h('b', null, l) : h('div', { class: i === 1 ? '' : 'muted' }, l)));
  tip.hidden = false;
  const x = ev.clientX, y = ev.clientY, w = tip.offsetWidth, hh = tip.offsetHeight;
  tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, x + 12)) + 'px';
  tip.style.top = Math.max(8, y - hh - 12) + 'px';
}
const hideTip = () => { tip.hidden = true; };
const focusPt = e => { const r = e.target.getBoundingClientRect(); return { clientX: r.left, clientY: r.top + 40 }; };
function niceMax(v) { if (!v) return 1; const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
function chartW() { return matchMedia('(max-width: 640px)').matches ? 420 : 760; }
function barChart(data, { height = 220, yTitle = '', tipLines } = {}) {
  const W = chartW(), H = height, L = 46, R = 8, T = 12, B = 34;
  const max = niceMax(Math.max(...data.map(d => d.v || 0)) * 1.05);
  const iw = W - L - R, ih = H - T - B, bw = iw / Math.max(1, data.length);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': yTitle });
  const g = s('g', { class: 'grid' });
  for (let k = 0; k <= 4; k++) { const y = T + ih - ih * k / 4; g.append(s('line', { x1: L, x2: W - R, y1: y, y2: y })); svg.append(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, fmt0(max * k / 4))); }
  svg.prepend(g);
  const every = Math.ceil(data.length / (W < 600 ? 8 : 16));
  data.forEach((d, k) => {
    const x = L + k * bw, bh = (d.v || 0) / max * ih, w = Math.max(2, bw - 4);
    if (d.v > 0) {
      const r = Math.min(4, w / 2, bh), y = T + ih - bh, xx = x + 2;
      svg.append(s('path', { d: `M${xx},${T + ih} V${y + r} Q${xx},${y} ${xx + r},${y} H${xx + w - r} Q${xx + w},${y} ${xx + w},${y + r} V${T + ih} Z`, class: 'bar' }));
    }
    const hit = s('rect', { x, y: T, width: bw, height: ih, fill: 'transparent', tabindex: 0 });
    hit.addEventListener('pointermove', e => showTip(e, tipLines(d))); hit.addEventListener('focus', e => showTip(focusPt(e), tipLines(d)));
    hit.addEventListener('pointerleave', hideTip); hit.addEventListener('blur', hideTip);
    svg.append(hit);
    if (k % every === 0) svg.append(s('text', { x: x + bw / 2, y: H - B + 16, 'text-anchor': 'middle' }, d.label));
  });
  svg.append(s('text', { x: L, y: H - 4 }, yTitle));
  return h('div', { class: 'chart' }, svg);
}
function acwrChart(data, cfg, { height = 200, tipLines } = {}) {
  const W = chartW(), H = height, L = 46, R = 8, T = 10, B = 26;
  const vals = data.map(d => d.v).filter(v => v != null);
  const max = Math.max(2, Math.ceil(Math.max(0, ...vals) * 2) / 2);
  const iw = W - L - R, ih = H - T - B, step = iw / Math.max(1, data.length);
  const Y = v => T + ih - v / max * ih, X = k => L + step * (k + .5);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'ACWR' });
  for (const [a, b, c] of [[0, cfg.lo, '--z-low-bg'], [cfg.lo, cfg.opt, '--z-ok-bg'], [cfg.opt, cfg.risk, '--z-warn-bg'], [cfg.risk, max, '--z-bad-bg']])
    svg.append(s('rect', { x: L, width: iw, y: Y(Math.min(b, max)), height: Math.max(0, Y(a) - Y(Math.min(b, max))), style: `fill:var(${c})` }));
  const placed = [];
  for (const v of [cfg.opt, cfg.lo, cfg.risk, 0, max]) { const y = Y(v); if (placed.some(p => Math.abs(p - y) < 12)) continue; placed.push(y); svg.append(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, fmt1(v))); }
  svg.append(s('line', { x1: L, x2: W - R, y1: Y(1), y2: Y(1), style: 'stroke:var(--ink-3);stroke-width:1;stroke-dasharray:2 4;opacity:.6' }));
  let dpath = '', open = false;
  data.forEach((d, k) => { if (d.v == null) { open = false; return; } dpath += (open ? 'L' : 'M') + X(k) + ',' + Y(d.v) + ' '; open = true; });
  svg.append(s('path', { d: dpath, class: 'mline' }));
  const every = Math.ceil(data.length / 16);
  const cross = s('line', { y1: T, y2: T + ih, stroke: 'var(--ink-3)', 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' });
  svg.append(cross);
  data.forEach((d, k) => {
    if (d.v != null) svg.append(s('circle', { cx: X(k), cy: Y(d.v), r: 4, class: 'dot' }));
    if (k % every === 0) svg.append(s('text', { x: X(k), y: H - 8, 'text-anchor': 'middle' }, d.label));
    const hit = s('rect', { x: L + step * k, y: T, width: step, height: ih, fill: 'transparent', tabindex: 0 });
    const on = e => { cross.setAttribute('x1', X(k)); cross.setAttribute('x2', X(k)); cross.setAttribute('visibility', 'visible'); showTip(e, tipLines(d)); };
    const off = () => { cross.setAttribute('visibility', 'hidden'); hideTip(); };
    hit.addEventListener('pointermove', on); hit.addEventListener('focus', e => on(focusPt(e)));
    hit.addEventListener('pointerleave', off); hit.addEventListener('blur', off);
    svg.append(hit);
  });
  return h('div', { class: 'chart' }, svg);
}
const zonePill = z => h('span', { class: 'pill z-' + z.k }, z.t);
function gauge(v, cfg) {
  const max = 2, P = x => Math.min(100, x / max * 100) + '%';
  const g = h('span', { class: 'gauge', 'aria-hidden': 'true' });
  [[0, cfg.lo, '--z-low-bg'], [cfg.lo, cfg.opt, '--z-ok-bg'], [cfg.opt, cfg.risk, '--z-warn-bg'], [cfg.risk, max, '--z-bad-bg']]
    .forEach(([a, b, c]) => g.append(h('i', { style: `left:${P(a)};width:calc(${P(b)} - ${P(a)});background:var(${c})` })));
  if (v != null) g.append(h('b', { style: `left:${P(v)}` }));
  return g;
}
function legendZones(cfg) {
  const it = (c, t) => h('span', null, h('span', { class: 'sw', style: `background:var(--z-${c}-bg);outline:1px solid var(--z-${c})` }), t);
  return h('div', { class: 'legendrow' }, it('low', '< ' + fmt1(cfg.lo) + ' carga baja'), it('ok', fmt1(cfg.lo) + '–' + fmt1(cfg.opt) + ' óptimo'),
    it('warn', fmt1(cfg.opt) + '–' + fmt1(cfg.risk) + ' precaución'), it('bad', '> ' + fmt1(cfg.risk) + ' riesgo'));
}
const weekLabel = w => 'S' + w;
const weekRange = w => ddmm(MODEL.cfg.start + (w - 1) * 7) + '–' + ddmm(MODEL.cfg.start + (w - 1) * 7 + 6);
function scoreText(m) { if (!m.played) return '—'; return m.campo === 'Visitante' ? `${m.gc}-${m.gf}` : `${m.gf}-${m.gc}`; }
function lastWeekWithData() { const ws = MODEL.sessions.map(s => s.week); return ws.length ? Math.max(...ws) : 1; }
function shortRival(r) { return (r || '').replace(/^(C\.D|C\.P|C\.F|A\.D|E\.F|U\.D|S\.D|Atc|PTO)\.?\s+/i, '').replace(/\s+(C\.D|C\.F)\.?$/i, ''); }
function kpi(l, v) { return h('div', { class: 'kpi' }, h('div', { class: 'l' }, l), h('div', { class: 'v' }, v)); }

/* ================= Resumen ================= */
function vResumen(main) {
  const M = MODEL, cfg = M.cfg, P = M.played;
  const V = P.filter(m => m.res === 'V').length, E = P.filter(m => m.res === 'E').length, D = P.filter(m => m.res === 'D').length;
  const usRow = M.table.findIndex(t => t.us);
  const pos = usRow >= 0 && M.table[usRow].PJ > 0 ? (usRow + 1) + 'º' : '—';
  const w = lastWeekWithData();
  const risk = M.players.map(p => ({ p, x: M.pw[p.name][w - 1] })).filter(o => o.x && o.x.acwr != null && o.x.acwr > cfg.opt).sort((a, b) => b.x.acwr - a.x.acwr);
  main.append(
    h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Resumen de temporada'), h('div', { class: 'sub' }, `${M.sessions.length} sesiones registradas · última semana con datos: S${w} (${weekRange(w)})`))),
    ...[nextMatchPanel(M)].filter(Boolean),
    h('div', { class: 'kpis' },
      kpi('Partidos', P.length), kpi(LANG === 'en' ? 'W · D · L' : 'V · E · D', `${V} · ${E} · ${D}`), kpi('Puntos', P.reduce((t, m) => t + m.pts, 0)),
      kpi(LANG === 'en' ? 'Goals for · against' : 'Goles a favor · en contra', `${P.reduce((t, m) => t + m.gf, 0)} · ${P.reduce((t, m) => t + m.gc, 0)}`),
      kpi('Posición', pos), kpi(LANG === 'en' ? 'Clean sheets' : 'Porterías a cero', P.length ? (() => { const n = P.filter(m => !m.gc).length; return `${n} · ${Math.round(n / P.length * 100)}%`; })() : '—')),
    h('div', { class: 'panel', style: 'margin-bottom:14px' }, h('h3', null, 'Últimos resultados'),
      P.length ? h('div', { class: 'chips' }, P.map(m => h('button', { class: 'chip', type: 'button', onclick: () => { UI.j = m.j; go('partidos'); } },
        h('span', { class: 'j' }, 'J' + m.j), h('span', { class: 'sc' }, scoreText(m)), h('span', { class: 'muted', style: 'font-size:.7rem;max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, shortRival(m.rival)), h('span', { class: 'bar ' + m.res }))))
        : emptyBox('ball', VL('Aún no hay partidos jugados', 'No matches played yet'), null, null, { small: true })),
    h('div', { class: 'grid g2' },
      h('div', { class: 'panel' }, h('h3', null, 'Carga semanal del equipo (sRPE medio, UA)'),
        barChart(M.tw.map(x => ({ label: weekLabel(x.w), v: x.load, x })), { yTitle: 'UA por jugador', tipLines: d => [fmt0(d.v) + ' UA', `Semana ${d.x.w} · ${weekRange(d.x.w)}`, `${d.x.n} sesiones` + (d.x.match ? ` · J${d.x.match.j} ${shortRival(d.x.match.rival)}` : '')] })),
      h('div', { class: 'panel' }, h('h3', null, 'ACWR del equipo'),
        acwrChart(M.tw.map(x => ({ label: weekLabel(x.w), v: x.acwr, x })), cfg, { tipLines: d => [d.v == null ? 'Sin datos' : fmt2(d.v), `Semana ${d.x.w}`, d.x.zone.t, 'Crónica ' + fmt0(d.x.chronic) + ' UA'] }),
        legendZones(cfg))),
    h('div', { class: 'section-gap' },
      P.length ? compPanel(M, P[P.length - 1], true) : h('div', { class: 'panel' }, h('h3', null, 'Compensatorio'), emptyBox('ball', VL('Aún no hay partidos jugados', 'No matches played yet'), null, null, { small: true }))),
    h('div', { class: 'grid g2 section-gap' }, h('div', { class: 'panel' }, h('h3', null, 'Goleadores y asistentes'), topTable()),
      canEdit() && dataIssues(M).length ? issuesPanel(M, true) : null));
}
function topTable() {
  const rows = MODEL.stats.filter(s => s.ga > 0).sort((a, b) => b.goals - a.goals || b.ga - a.ga).slice(0, 8);
  if (!rows.length) return emptyBox('trophy', VL('Todavía no hay goles', 'No goals yet'), null, null, { small: true });
  const max = Math.max(...rows.map(r => r.ga));
  return h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Jugador'), h('th', null, 'Goles'), h('th', null, 'Asist.'), h('th', { class: 'l' }, ''))),
    h('tbody', null, rows.map(r => h('tr', null, h('td', { class: 'name' }, r.p.name), h('td', null, r.goals), h('td', null, r.ast), h('td', { class: 'l' }, h('span', { class: 'minibar', style: `width:${r.ga / max * 90}px` })))))));
}

/* ================= Partidos (vista + editor) ================= */
const ROWY = { POR: 91, MCD: 59, MC: 47, MCO: 36 };
const SIDE = { LI: 0, EI: 0, LD: 2, ED: 2, ALI: 0, ALD: 2 };
const ROWKEY = { POR: 'g', LD: 'd', DFC: 'd', LI: 'd', MCD: 'm1', MC: 'm2', MCO: 'm3', ED: 'a', EI: 'a', DC: 'a' };
const FS_XY = { POR: [50, 88], CIE: [50, 66], ALI: [18, 44], ALD: [82, 44], UNI: [50, 46], PIV: [50, 20] };
function layoutFS(xi) {
  const byPos = {}; xi.forEach(a => { const k = FS_XY[a.posUsed] ? a.posUsed : 'UNI'; (byPos[k] = byPos[k] || []).push(a); });
  const out = [];
  for (const [k, list] of Object.entries(byPos)) list.forEach((a, i) => { const [x, y] = FS_XY[k]; const n = list.length; out.push({ a, x: n === 1 ? x : Math.max(10, Math.min(90, x - 14 * (n - 1) / 2 + 14 * i)), y }); });
  return out;
}
function layoutXI(xi) {
  if (isFS()) return layoutFS(xi);
  const rows = {};
  xi.forEach(a => { const k = ROWKEY[a.posUsed] || 'm2'; (rows[k] = rows[k] || []).push(a); });
  const out = [];
  for (const [k, list] of Object.entries(rows)) {
    list.sort((a, b) => (SIDE[a.posUsed] ?? 1) - (SIDE[b.posUsed] ?? 1));
    const n = list.length;
    list.forEach((a, i) => {
      let x = n === 1 ? 50 : 12 + 76 * i / (n - 1);
      if (n === 2) x = 32 + 36 * i; if (n === 3) x = 20 + 30 * i;
      let y = ROWY[a.posUsed] ?? 47;
      if (k === 'd') y = 75; if (k === 'a') y = (a.posUsed === 'DC' && n === 3) ? 13 : 17;
      out.push({ a, x, y });
    });
  }
  return out;
}
function courtSVG() {
  const L = 'stroke:rgba(255,255,255,.85);stroke-width:.5;fill:none';
  return s('svg', { class: 'lines', viewBox: '0 0 68 92', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    s('rect', { x: 4, y: 3, width: 60, height: 86, style: L }), s('line', { x1: 4, y1: 46, x2: 64, y2: 46, style: L }),
    s('circle', { cx: 34, cy: 46, r: 6, style: L }), s('circle', { cx: 34, cy: 46, r: .6, style: 'fill:#fff' }),
    s('path', { d: 'M19 3 A12 12 0 0 0 31 15 L37 15 A12 12 0 0 0 49 3', style: L + ';fill:rgba(255,255,255,.08)' }),
    s('path', { d: 'M19 89 A12 12 0 0 1 31 77 L37 77 A12 12 0 0 1 49 89', style: L + ';fill:rgba(255,255,255,.08)' }),
    s('rect', { x: 30, y: 1, width: 8, height: 2, style: L }), s('rect', { x: 30, y: 89, width: 8, height: 2, style: L }),
    s('circle', { cx: 34, cy: 13, r: .5, style: 'fill:#fff' }), s('circle', { cx: 34, cy: 79, r: .5, style: 'fill:#fff' }),
    s('circle', { cx: 34, cy: 21, r: .5, style: 'fill:#fff' }), s('circle', { cx: 34, cy: 71, r: .5, style: 'fill:#fff' }));
}
function pitchSVG() {
  if (isFS()) return courtSVG();
  const L = 'stroke:var(--chalk);stroke-width:.5;fill:none';
  return s('svg', { class: 'lines', viewBox: '0 0 68 92', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    s('rect', { x: 2, y: 2, width: 64, height: 88, style: L }), s('line', { x1: 2, y1: 46, x2: 66, y2: 46, style: L }),
    s('circle', { cx: 34, cy: 46, r: 7, style: L }), s('circle', { cx: 34, cy: 46, r: .6, style: 'fill:var(--chalk)' }),
    s('rect', { x: 15, y: 2, width: 38, height: 14, style: L }), s('rect', { x: 25, y: 2, width: 18, height: 5, style: L }),
    s('rect', { x: 15, y: 76, width: 38, height: 14, style: L }), s('rect', { x: 25, y: 85, width: 18, height: 5, style: L }),
    s('path', { d: 'M27.5 16 A7 7 0 0 0 40.5 16', style: L }), s('path', { d: 'M27.5 76 A7 7 0 0 1 40.5 76', style: L }),
    s('circle', { cx: 34, cy: 11, r: .5, style: 'fill:var(--chalk)' }), s('circle', { cx: 34, cy: 81, r: .5, style: 'fill:var(--chalk)' }));
}
function vPartidos(main) {
  const M = MODEL;
  const list = M.matches;
  if (UI.editMatch != null) return editMatch(main, UI.editMatch);
  if (UI.convoca != null) return convocaView(main, UI.convoca);
  if (UI.j == null) { const pl = M.played; UI.j = pl.length ? pl[pl.length - 1].j : (list[0] && list[0].j); }
  const m = M.matches.find(x => x.j === UI.j) || list[0];
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Partidos'), h('div', { class: 'sub' }, 'Alineación, cambios y minutos de cada jornada')),
    canEdit() ? h('div', { class: 'controls' },
      m && !m.played ? h('button', { class: 'btn primary', type: 'button', onclick: () => { UI.convoca = m.j; UI.editing = true; route(); } }, 'Preparar convocatoria') : null,
      m ? h('button', { class: 'btn' + (m.played ? ' primary' : ''), type: 'button', onclick: () => { UI.editMatch = m.j; UI.editing = true; route(); } }, 'Editar partido y acta') : null,
      h('button', { class: 'btn', type: 'button', onclick: () => { const nj = Math.max(0, ...M.matches.map(x => x.j)) + 1; UI.editMatch = nj; UI.editing = true; route(); } }, '+ Nueva jornada')) : null));
  if (!m) { main.append(emptyBox('ball', VL('Aún no hay jornadas', 'No rounds yet'), VL('Añade la primera jornada o pasa los resultados que ya tenías apuntados.', 'Add the first round or bring in results you already had.'), canEdit() ? h('div', { class: 'bar-actions', style: 'justify-content:center' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { UI.editMatch = 1; UI.editing = true; route(); } }, VL('+ Nueva jornada', '+ New round')), h('a', { class: 'btn', href: '#aldia' }, VL('Ponerse al día', 'Catch up'))) : null, { panel: true })); return; }
  main.append(h('div', { class: 'chips', role: 'group', 'aria-label': 'Jornadas' }, list.map(x => h('button', {
    class: 'chip' + (x.played ? '' : ' dis'), type: 'button', 'aria-pressed': x.j === m.j ? 'true' : 'false', onclick: () => { UI.j = x.j; route(); }
  }, h('span', { class: 'j' }, 'J' + x.j), h('span', { class: 'sc' }, x.played ? scoreText(x) : (x.date != null ? ddmm(x.date) : '·')), h('span', { class: 'bar ' + (x.res || '') })))));
  const A = M.actas.filter(a => a.j === m.j);
  const pmap = Object.fromEntries(M.players.map(p => [p.name, p]));
  const home = m.campo !== 'Visitante';
  main.append(h('div', { class: 'panel', style: 'margin-top:12px;padding:0' },
    h('div', { class: 'scoreboard' },
      h('div', { class: 'team' + (home ? ' us' : '') }, home ? M.cfg.team : m.rival), h('div', { class: 'score' }, m.played ? scoreText(m) : 'vs'),
      h('div', { class: 'team r' + (home ? '' : ' us') }, home ? m.rival : M.cfg.team)),
    h('div', { class: 'meta' }, h('span', null, 'Jornada ' + m.j), m.date != null ? h('span', null, dow(m.date) + ' ' + ddmmyy(m.date)) : null,
      m.campo ? h('span', null, m.campo) : null, m.res ? h('span', null, h('span', { class: 'res ' + m.res }, resL(m.res))) : null, m.tabla ? h('span', null, m.tabla + 'º en la tabla') : null)));
  if (!A.length) {
    main.append(h('div', { class: 'panel empty section-gap' }, m.played ? 'Esta jornada no tiene acta todavía.' : 'Jornada pendiente de jugar.',
      canEdit() ? h('div', { class: 'bar-actions', style: 'justify-content:center' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { UI.editMatch = m.j; UI.editing = true; route(); } }, 'Rellenar resultado y acta')) : null));
    return;
  }
  const xi = A.filter(a => a.tit).map(a => ({ ...a, posUsed: a.dem || (pmap[a.name] && pmap[a.name].pos) || 'MC' }));
  const pitch = h('div', { class: 'pitch' + (isFS() ? ' court' : ''), role: 'img', 'aria-label': 'Alineación titular' }, pitchSVG());
  for (const { a, x, y } of layoutXI(xi)) {
    const p = pmap[a.name] || {}, evs = [];
    if (a.s != null) evs.push(h('span', { class: 'ev', title: 'Sustituido' }, '▼ ' + a.s + "'"));
    if (a.goals) evs.push(h('span', { class: 'ev g', title: 'Goles' }, '⚽' + (a.goals > 1 ? '×' + a.goals : '')));
    pitch.append(h('div', { class: 'pl' + (a.posUsed === 'POR' ? ' gk' : ''), style: `left:${x}%;top:${y}%` },
      kitToken(p.dorsal ?? '', a.posUsed === 'POR', evs, !home), h('div', { class: 'nm' }, a.name), h('div', { class: 'mn' }, a.posUsed + ' · ' + a.min + "'")));
  }
  const c = { d: 0, m: 0, a: 0 }; xi.forEach(a => { const k = ROWKEY[a.posUsed] || 'm2'; if (k === 'd') c.d++; else if (k[0] === 'm') c.m++; else if (k === 'a') c.a++; });
  const formation = isFS() ? `${xi.filter(a => a.posUsed === 'CIE').length}-${xi.filter(a => ['ALI', 'ALD', 'UNI'].includes(a.posUsed)).length}-${xi.filter(a => a.posUsed === 'PIV').length}` : `${c.d}-${c.m}-${c.a}`;
  const xiTitle = nXI() === 5 ? 'Quinteto inicial · ' : nXI() === 7 ? 'Siete inicial · ' : 'Once inicial · ';
  const byT = {};
  const ev = (t, k, n) => { (byT[t] = byT[t] || { t, ins: [], outs: [] })[k].push(n); };
  A.forEach(a => {
    if (a.tit && a.s != null) ev(a.s, 'outs', a.name);
    if (!a.tit && a.e != null) { ev(a.e, 'ins', a.name); if (a.s != null) ev(a.s, 'outs', a.name); }
    if (a.re != null) { ev(a.re, 'ins', a.name); if (a.rs != null) ev(a.rs, 'outs', a.name); }
  });
  const subsList = Object.values(byT).sort((a, b) => a.t - b.t);
  const bench = A.filter(a => !a.tit && a.min === 0);
  const dur = m.dur;
  const order = [...A].sort((a, b) => (b.tit - a.tit) || (b.min - a.min));
  const tl = h('div', { class: 'tl' });
  tl.append(h('div'), h('div', { class: 'axis' }, (dur <= 50 ? [0, 10, 20, 30, 40, 50] : [0, 15, 30, 45, 60, 75, 90]).filter(v => v <= dur).map(v => h('span', { style: `left:${v / dur * 100}%` }, v + "'"))), h('div'));
  order.forEach(a => {
    const tr = h('div', { class: 'track', title: a.name + ': ' + a.min + ' min' }, h('span', { class: 'half' }));
    a.stints.forEach(([x, y]) => tr.append(h('span', { class: 'seg' + (a.tit && x === 0 ? '' : ' sub'), style: `left:${x / dur * 100}%;width:${(y - x) / dur * 100}%` })));
    tl.append(h('div', { class: 'who' }, a.name, ' ', h('small', null, a.tit ? '' : 'sup.')), tr, h('div', { class: 'min' }, a.min + "'"));
    if (a.manual) tr.title = a.name + ': ' + a.min + ' min (total)';
  });
  const halves = h('div', { class: 'halves' }, h('div', { class: 'h k' }, ''), h('div', { class: 'h' }, '1ª'), h('div', { class: 'h' }, '2ª'), h('div', { class: 'h' }, 'Total'),
    ...[['Goles a favor', m.gf1, m.gf2], ['Goles en contra', m.gc1, m.gc2], ['Tiros a favor', m.tf1, m.tf2], ['Tiros en contra', m.tc1, m.tc2], ...(isFS() ? [['Faltas acumuladas', m.fa1, m.fa2]] : [])]
      .flatMap(([k, a, b]) => [h('div', { class: 'k' }, k), h('div', null, a ?? '—'), h('div', null, b ?? '—'), h('div', null, h('b', null, (a == null && b == null) ? '—' : (a || 0) + (b || 0)))]));
  const fcl = ['DF', 'MC', 'DL'].map(l => [l, mean(M.fc.filter(f => f.date === m.date && f.line === l).map(f => f.fcm))]);
  const cards = A.filter(a => a.ya || a.rc);
  main.append(h('div', { class: 'matchgrid section-gap' },
    h('div', { class: 'panel' }, h('div', { class: 'controls', style: 'justify-content:space-between;align-items:center;margin-bottom:8px' }, h('h3', { style: 'margin:0' }, xiTitle + formation),
        h('div', { class: 'controls', style: 'gap:6px' }, h('button', { class: 'btn sm', type: 'button', 'data-noi18n': '', 'data-once': '', onclick: () => onceImage(m, home) }, XL('📲 Imagen del once', '📲 XI image')),
        canEdit() ? h('button', { class: 'btn sm', type: 'button', 'aria-expanded': UI.kitOpen ? 'true' : 'false', 'data-noi18n': '', onclick: () => { UI.kitOpen = !UI.kitOpen; UI.kitSide = home ? 'home' : 'away'; if (!UI.kitOpen) UI.kitDraft = null; route(); } }, KL('🎨 Equipación', '🎨 Kit')) : null)), pitch,
      h('div', { class: 'legendrow' }, h('span', null, '▼ minuto de sustitución'), h('span', null, '⚽ goles en el partido'), kitCurrent() ? null : h('span', null, 'Amarillo: portero')),
      UI.kitOpen && canEdit() ? kitPanel(route) : null),
    h('div', { class: 'grid' },
      h('div', { class: 'panel' }, h('h3', null, 'Cambios'),
        subsList.length ? h('div', { class: 'subs' }, subsList.map(e => h('div', null, h('span', { class: 'm' }, e.t + "'"),
          h('span', null, e.ins.length ? h('span', { class: 'in' }, '▲ ' + e.ins.join(', ')) : null, e.ins.length && e.outs.length ? '  ' : null, e.outs.length ? h('span', { class: 'out' }, '▼ ' + e.outs.join(', ')) : null))))
          : h('div', { class: 'muted' }, A.some(a => a.manual) ? 'Cambios libres: se registran los minutos totales de cada jugador.' : 'Sin cambios registrados.'),
        h('div', { class: 'note' }, 'Convocados: ' + A.length + (bench.length ? ' · Sin jugar: ' + bench.map(b => b.name).join(', ') : ''))),
      h('div', { class: 'panel' }, h('h3', null, 'Datos del partido'), halves, goalsList(M, m),
        h('div', { class: 'note' }, 'FC media por línea: ' + fcl.map(([l, v]) => l + ' ' + (v ? Math.round(v) : '—')).join(' · ')),
        cards.length ? h('div', { class: 'note' }, 'Tarjetas: ' + cards.map(a => a.name + (a.ya ? ' 🟨' : '') + (a.rc ? ' 🟥' : '')).join(', ')) : null),
      m.obs ? h('div', { class: 'panel' }, h('h3', null, 'Crónica / notas'), h('div', { class: 'cron' }, m.obs)) : null)),
    h('div', { class: 'panel section-gap' }, h('h3', null, 'Minutos en el campo'), tl,
      h('div', { class: 'legendrow' }, h('span', null, h('span', { class: 'sw', style: 'background:var(--bar)' }), 'titular'), h('span', null, h('span', { class: 'sw', style: 'background:var(--z-ok)' }), 'entra desde el banquillo'), h('span', null, 'Línea central = descanso'))));
  if (m.played) main.append(compPanel(M, m));
}
function numIn(id, v, cls = 'n', attrs = {}) { return h('input', { type: 'number', inputmode: 'decimal', class: cls, id, value: v ?? '', ...attrs }); }
const val = id => { const e = document.getElementById(id); return e ? num(e.value) : null; };
const sval = id => { const e = document.getElementById(id); return e ? str(e.value) : ''; };
function editMatch(main, j) {
  const M = MODEL, cfg = M.cfg;
  const d0 = (M.docs.matches || []).find(x => x.j === j) || { id: 'j' + pad2(j), j, acta: [] };
  const acta = Object.fromEntries((d0.acta || []).map(a => [a.pid, a]));
  const close = () => { UI.editMatch = null; UI.editing = false; UI.j = j; route(); };
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Jornada ' + j + ' · editar'), h('div', { class: 'sub' }, 'Los cambios no se guardan hasta pulsar “Guardar partido”.'))));
  const prevC = (M.docs.matches || []).filter(x => x.j < j && x.campo).sort((a, b) => b.j - a.j)[0];
  const campoDef = d0.campo || (prevC ? (((j - prevC.j) % 2 === 0) === (prevC.campo === 'Local') ? 'Local' : 'Visitante') : '');
  const campoSel = h('select', { class: 'f', id: 'm-campo' }, h('option', { value: '' }, '—'), ['Local', 'Visitante'].map(c => h('option', { value: c, selected: campoDef === c }, c)));
  main.append(h('div', { class: 'panel' }, h('h3', null, 'Datos del partido'),
    h('div', { class: 'formgrid' },
      h('label', { class: 'f' }, 'Fecha', h('input', { type: 'date', id: 'm-date', value: isoOf(d0.date) })),
      h('label', { class: 'f' }, 'Rival', h('input', { type: 'text', id: 'm-rival', value: d0.rival || '' })),
      h('label', { class: 'f' }, 'Campo', campoSel),
      h('label', { class: 'f' }, 'Duración (min)', numIn('m-dur', d0.dur ?? cfg.dur, '')),
      h('label', { class: 'f' }, 'Posición en la tabla', numIn('m-tabla', d0.tabla, ''))),
    h('div', { class: 'tablewrap section-gap' }, h('table', null,
      h('thead', null, h('tr', null, h('th', null, ''), h('th', null, '1ª parte'), h('th', null, '2ª parte'))),
      h('tbody', null, [['Goles a favor', 'gf'], ['Goles en contra', 'gc'], ['Tiros a favor', 'tf'], ['Tiros en contra', 'tc'], ...(isFS() ? [['Faltas acumuladas', 'fa']] : [])].map(([l, k]) =>
        h('tr', null, h('td', null, l), h('td', null, numIn('m-' + k + '1', d0[k + '1'])), h('td', null, numIn('m-' + k + '2', d0[k + '2']))))))),
    h('div', { class: 'note' }, 'Deja los goles vacíos mientras el partido no se haya jugado.'),
    h('label', { class: 'f section-gap' }, 'Crónica / observaciones', h('textarea', { id: 'm-obs', rows: 3 }, d0.obs || ''))));
  // acta
  const tb = h('tbody');
  const players = M.players.filter(p => p.estado !== 'Baja' || acta[p.id]);
  players.forEach(p => {
    const a = acta[p.id] || {}, conv = !!acta[p.id];
    const pre = 'a-' + p.id + '-';
    const demSel = h('select', { class: 'f', id: pre + 'dem' }, h('option', { value: '' }, '—'), posList().map(x => h('option', { value: x, selected: (a.dem || '') === x }, x)));
    const row = h('tr', { class: conv ? '' : 'off', 'data-pid': p.id },
      h('td', { class: 'name keep' }, h('label', { style: 'display:flex;gap:8px;align-items:center' }, h('input', { type: 'checkbox', id: pre + 'conv', checked: conv }), p.name, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, p.pos))),
      h('td', null, h('input', { type: 'checkbox', id: pre + 'tit', checked: !!a.tit, 'aria-label': 'Titular' })),
      h('td', null, demSel),
      ...(isFS() ? [h('td', null, numIn(pre + 'mt', a.mt, 'n s', { 'aria-label': 'Minutos jugados' }))] : ['e', 's', 're', 'rs'].map(k => h('td', null, numIn(pre + k, a[k], 'n s')))),
      ...['goals', 'ast', 'ya', 'rc', 'gc'].map(k => h('td', null, numIn(pre + k, a[k] || '', 'n s'))),
      h('td', null, numIn(pre + 'val', a.val, 'n s')));
    row.addEventListener('input', e => { if (e.target.id !== pre + 'conv' && (e.target.value || e.target.checked)) { $('#' + CSS.escape(pre + 'conv')).checked = true; } row.className = $('#' + CSS.escape(pre + 'conv')).checked ? '' : 'off'; countConv(); });
    tb.append(row);
  });
  const counter = h('div', { class: 'note', id: 'convCount' });
  function countConv() { const n = $$('tr[data-pid]', tb).filter(r => r.querySelector('input[id$="-conv"]').checked); const t = n.filter(r => r.querySelector('input[id$="-tit"]').checked).length; counter.textContent = `Convocados: ${n.length} · Titulares: ${t}` + (t > nXI() ? ` (¡más de ${nXI()}!)` : ''); }
  main.append(h('div', { class: 'panel section-gap' }, h('h3', null, 'Acta: convocatoria y minutos'),
    h('div', { class: 'note', style: 'margin:0 0 8px' }, isFS() ? 'Marca los convocados y los 5 titulares. Fútbol sala: cambios ilimitados, así que apunta los minutos totales jugados por cada uno. Dem. = dónde jugó de titular (para dibujar el quinteto).' : 'Marca los convocados. Titular: sale de inicio (no hace falta “Entra”). Entra/Sale en minutos; vacío en “Sale” = juega hasta el final. Re-entra/Re-sale solo si vuelve al campo. Dem. = dónde jugó de titular (para dibujar la alineación).'),
    h('div', { class: 'tablewrap' }, h('table', { 'data-mcspec': 'acta' }, h('thead', null, h('tr', null, ['Convocado', 'Tit.', 'Dem.', ...(isFS() ? ['Min. jugados'] : ['Entra', 'Sale', 'Re-entra', 'Re-sale']), 'Goles', 'Asist.', 'Amar.', 'Rojas', 'GC (POR)', 'Valor.'].map((t, k) => h('th', { class: k === 0 ? 'l' : '' }, t)))), tb)),
    counter));
  countConv();
  const ge = goalsEditor(M, d0, players);
  main.append(ge);
  const saveBtn = h('button', { class: 'btn primary', type: 'button' }, 'Guardar partido');
  const actions = h('div', { class: 'bar-actions' }, saveBtn, h('button', { class: 'btn', type: 'button', onclick: close }, 'Cancelar'));
  if ((M.docs.matches || []).some(x => x.j === j)) actions.append(h('button', { class: 'btn danger', type: 'button', onclick: () => {
    actions.replaceChildren(h('div', { class: 'confirm' }, '¿Borrar la jornada ' + j + ' con su acta?',
      h('button', { class: 'btn sm danger', type: 'button', onclick: async () => { try { await deleteDoc('matches', d0.id); toast('Jornada borrada'); UI.j = null; close(); } catch (e) { toast(errText(e), true); } } }, 'Sí, borrar'),
      h('button', { class: 'btn sm', type: 'button', onclick: () => route() }, 'No')));
  } }, 'Borrar jornada'));
  main.append(actions);
  saveBtn.addEventListener('click', async () => {
    const doc = { j, date: serialOf(sval('m-date')), rival: sval('m-rival'), campo: sval('m-campo'), dur: val('m-dur'), tabla: val('m-tabla'), obs: $('#m-obs').value.trim(), acta: [] };
    for (const k of ['gf1', 'gf2', 'gc1', 'gc2', 'tf1', 'tf2', 'tc1', 'tc2', ...(isFS() ? ['fa1', 'fa2'] : [])]) doc[k] = val('m-' + k);
    if ((doc.gf1 != null || doc.gf2 != null || doc.gc1 != null || doc.gc2 != null)) for (const k of ['gf1', 'gf2', 'gc1', 'gc2']) if (doc[k] == null) doc[k] = 0;
    for (const p of players) {
      const pre = 'a-' + p.id + '-';
      if (!document.getElementById(pre + 'conv').checked) continue;
      const a = { pid: p.id, tit: document.getElementById(pre + 'tit').checked, dem: sval(pre + 'dem') };
      for (const k of (isFS() ? ['mt', 'val'] : ['e', 's', 're', 'rs', 'val'])) a[k] = val(pre + k);
      if (isFS() && a.mt == null) a.mt = a.tit ? (doc.dur || cfg.dur) : 0;
      for (const k of ['goals', 'ast', 'ya', 'rc', 'gc']) a[k] = val(pre + k) || 0;
      doc.acta.push(a);
    }
    const events = ge.read();
    doc.goals = events;
    if (events.length) {
      if (events.some(e => e.min < 0 || e.min > 130)) { toast('Revisa los minutos de los goles', true); return; }
      const miss = events.filter(e => e.side !== 'c' && ((e.pid && !doc.acta.some(a => a.pid === e.pid)) || (e.ast && !doc.acta.some(a => a.pid === e.ast))));
      if (miss.length) { toast('Hay goleadores o asistentes que no están convocados en el acta', true); return; }
      const dur = doc.dur || cfg.dur, fav = events.filter(e => e.side !== 'c'), con = events.filter(e => e.side === 'c');
      doc.gf1 = fav.filter(e => halfOf(e.min, dur) === 1).length; doc.gf2 = fav.length - doc.gf1;
      doc.gc1 = con.filter(e => halfOf(e.min, dur) === 1).length; doc.gc2 = con.length - doc.gc1;
      doc.acta.forEach(a => { a.goals = fav.filter(e => e.pid === a.pid).length; a.ast = fav.filter(e => e.ast === a.pid).length; });
    }
    saveBtn.disabled = true; saveBtn.textContent = 'Guardando…';
    try { await writeDoc('matches', d0.id, doc); toast('Jornada ' + j + ' guardada'); close(); }
    catch (e) { toast(errText(e), true); saveBtn.disabled = false; saveBtn.textContent = 'Guardar partido'; }
  });
}

/* ================= Carga semanal ================= */
function vCarga(main) {
  const M = MODEL, cfg = M.cfg;
  if (UI.week == null) UI.week = lastWeekWithData();
  const w = Math.min(Math.max(1, UI.week), M.maxW);
  const sel = h('select', { id: 'weekSel', 'aria-label': 'Semana', onchange: e => { UI.week = +e.target.value; route(); } },
    M.weeks.map(x => h('option', { value: x, selected: x === w }, `Semana ${x} · ${weekRange(x)}`)));
  const mt = M.matches.find(m => m.week === w);
  main.append(h('div', { class: 'view-head' },
    h('div', null, h('h2', null, 'Carga semanal'), h('div', { class: 'sub' }, acwrLabel(M) + (mt ? ` · J${mt.j} ${shortRival(mt.rival)} ${scoreText(mt)}` : ''))),
    h('div', { class: 'controls' },
      h('button', { class: 'btn', type: 'button', 'aria-label': 'Semana anterior', onclick: () => { UI.week = Math.max(1, w - 1); route(); } }, '‹'), sel,
      h('button', { class: 'btn', type: 'button', 'aria-label': 'Semana siguiente', onclick: () => { UI.week = Math.min(M.maxW, w + 1); route(); } }, '›'),
      h('button', { class: 'btn primary', type: 'button', onclick: async e => { e.target.disabled = true; e.target.textContent = 'Generando…'; try { await weeklyPdf(w); } finally { e.target.disabled = false; e.target.textContent = 'Informe PDF'; } } }, 'Informe PDF'))));
  const rows = M.players.map(p => ({ p, x: M.pw[p.name][w - 1], prev: w > 1 ? M.pw[p.name][w - 2] : null }));
  const counts = { low: 0, ok: 0, warn: 0, bad: 0 }; rows.filter(r => r.x.n > 0).forEach(r => { if (counts[r.x.zone.k] != null) counts[r.x.zone.k]++; });
  const tw = M.tw[w - 1];
  main.append(h('div', { class: 'kpis' },
    kpi('Sesiones', tw.n), kpi('Carga equipo', h('span', null, fmt0(tw.load), h('small', null, ' UA'))), kpi('ACWR equipo', tw.acwr == null ? '—' : fmt2(tw.acwr)),
    kpi('Monotonía', tw.mono == null ? '—' : fmt2(tw.mono)), kpi('Óptimo', counts.ok), kpi('Precaución / riesgo', counts.warn + ' / ' + counts.bad)));
  const sorted = rows.filter(r => r.p.estado !== 'Baja' || r.x.n > 0).sort((a, b) => (b.x.acwr ?? -1) - (a.x.acwr ?? -1) || a.p.i - b.p.i);
  const tb = h('tbody');
  sorted.forEach(({ p, x, prev }) => {
    const d = prev && prev.load ? x.load / prev.load - 1 : null;
    tb.append(h('tr', null,
      h('td', { class: 'name' }, p.name, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, p.pos), p.injury ? h('span', { class: 'pill z-bad', style: 'margin-left:6px' }, 'lesionado') : null),
      h('td', null, x.n || h('span', { class: 'muted' }, '0')), h('td', null, x.n ? fmt0(x.load) : '—'), h('td', null, fmt0(x.chronic)),
      h('td', null, x.acwr == null ? '—' : h('b', null, fmt2(x.acwr))), h('td', { class: 'l' }, gauge(x.acwr, cfg)),
      h('td', { class: 'l' }, x.n ? zonePill(x.zone) : h('span', { class: 'pill z-none' }, 'Sin sesiones')),
      h('td', null, x.rpe == null ? '—' : fmt1(x.rpe)),
      h('td', { style: x.hooper != null && x.hooper >= cfg.hooper ? 'color:var(--z-bad);font-weight:700' : '' }, x.hooper == null ? '—' : fmt1(x.hooper)),
      h('td', { style: d != null && d > .15 ? 'color:var(--z-bad);font-weight:700' : '' }, d == null ? '—' : (d > 0 ? '+' : '') + Math.round(d * 100) + '%'),
      h('td', null, x.minPartido ? x.minPartido + "'" : '—'), h('td', null, x.trimp ? fmt0(x.trimp) : '—')));
  });
  main.append(h('div', { class: 'panel' }, h('div', { class: 'tablewrap' }, h('table', null,
    h('thead', null, h('tr', null, ['Jugador', 'Ses.', 'Aguda', 'Crónica', 'ACWR', '0 – 2', 'Zona', 'RPE', 'Hooper', 'Δ sem. ant.', 'Min. partido', 'TRIMP'].map((t, k) => h('th', { class: [0, 5, 6].includes(k) ? 'l' : '' }, t)))), tb)),
    legendZones(cfg), h('div', { class: 'note' }, 'Δ en rojo: subida de más del 15 % respecto a la semana anterior. En partido, la carga usa los minutos jugados del acta.')));
}

/* ================= Jugador ================= */
function vJugador(main) {
  const M = MODEL, cfg = M.cfg;
  if (!UI.player || !M.pw[UI.player]) UI.player = ((M.stats.slice().sort((a, b) => b.min - a.min)[0] || {}).p || M.players[0]).name;
  const st = M.stats.find(x => x.p.name === UI.player), p = st.p, wk = M.pw[p.name];
  const sel = h('select', { id: 'playerSel', 'aria-label': 'Jugador', onchange: e => { UI.player = e.target.value; route(); } },
    M.players.map(x => h('option', { value: x.name, selected: x.name === p.name }, x.name + (x.pos ? ' · ' + x.pos : ''))));
  main.append(h('div', { class: 'view-head' },
    h('div', null, h('h2', null, (p.dorsal != null ? p.dorsal + ' · ' : '') + p.name), h('div', { class: 'sub' }, [p.ap, p.pos, p.status].filter(Boolean).join(' · '), p.injury ? h('span', { class: 'pill z-bad', style: 'margin-left:8px' }, 'Lesionado · ' + p.injury.days + ' días') : null)),
    h('div', { class: 'controls' }, sel, h('button', { class: 'btn' + (UI.repOpen ? '' : ' primary'), type: 'button', 'aria-expanded': UI.repOpen ? 'true' : 'false', onclick: () => { UI.repOpen = !UI.repOpen; route(); } }, UI.repOpen ? RL('Cerrar informe', 'Close report') : RL('Crear informe', 'Create report')))));
  if (UI.repOpen) main.append(playerReportPanel(M, p));
  { const rtp = rtpPanel(M, p); if (rtp) main.append(rtp); }
  main.append(h('div', { class: 'kpis' },
    kpi('Convocatorias', st.conv), kpi('Titular', st.tit), kpi('Minutos', h('span', null, st.min, h('small', null, ' · ' + pct(st.pctMin)))),
    kpi('Goles · Asist.', st.goals + ' · ' + st.ast), kpi('Tarjetas', st.ya + (st.rc ? ' + ' + st.rc + ' R' : '')),
    kpi('Entrenos', h('span', null, st.ent, h('small', null, ' · ' + pct(st.pctEnt)))), kpi('Faltas', h('span', null, st.ausJ + st.ausI + st.ausN, h('small', null, ` · ${st.ausI} sin justificar`))), kpi('RPE medio', fmt1(st.rpe)), kpi('Carga total', h('span', null, fmt0(st.load), h('small', null, ' UA')))));
  main.append(h('div', { class: 'grid g2' },
    h('div', { class: 'panel' }, h('h3', null, 'Carga semanal (sRPE, UA)'),
      barChart(wk.map(x => ({ label: weekLabel(x.w), v: x.load, x })), { yTitle: 'UA', tipLines: d => [fmt0(d.v) + ' UA', `Semana ${d.x.w} · ${weekRange(d.x.w)}`, `${d.x.n} sesiones · RPE ${fmt1(d.x.rpe)}`] })),
    h('div', { class: 'panel' }, h('h3', null, 'ACWR'),
      acwrChart(wk.map(x => ({ label: weekLabel(x.w), v: x.acwr, x })), cfg, { tipLines: d => [d.v == null ? 'Sin datos' : fmt2(d.v), `Semana ${d.x.w}`, d.x.zone.t] }), legendZones(cfg))));
  const tb = h('tbody');
  [...wk].reverse().forEach(x => {
    if (!x.n && !x.minPartido) return;
    tb.append(h('tr', null, h('td', null, 'S' + x.w + ' ', h('span', { class: 'muted' }, weekRange(x.w))),
      ...x.days.map(v => h('td', { class: v ? '' : 'muted' }, v ? fmt0(v) : '·')),
      h('td', null, h('b', null, fmt0(x.load))), h('td', null, x.mono == null ? '—' : h('span', { style: x.mono > cfg.mono ? 'color:var(--z-bad);font-weight:700' : '' }, fmt2(x.mono))),
      h('td', null, x.strain == null ? '—' : fmt0(x.strain)), h('td', null, x.acwr == null ? '—' : fmt2(x.acwr)), h('td', { class: 'l' }, zonePill(x.zone)),
      h('td', null, x.minPartido ? x.minPartido + "'" : '—')));
  });
  const mt = h('tbody');
  M.played.forEach(m => {
    const a = M.actas.filter(x => x.j === m.j && x.name === p.name), conv = a.length > 0, min = a.reduce((t, x) => t + x.min, 0);
    mt.append(h('tr', null, h('td', null, 'J' + m.j), h('td', { class: 'l' }, shortRival(m.rival)), h('td', null, h('span', { class: 'res ' + m.res }, resL(m.res)), ' ', scoreText(m)),
      h('td', null, conv ? (a.some(x => x.tit) ? 'Titular' : 'Suplente') : h('span', { class: 'muted' }, 'No conv.')),
      h('td', { class: 'l' }, conv ? h('span', null, h('span', { class: 'minibar', style: `width:${min / m.dur * 80}px` }), ' ', min + "'") : ''),
      h('td', null, a.reduce((t, x) => t + (x.goals || 0), 0) || ''), h('td', null, a.reduce((t, x) => t + (x.ast || 0), 0) || '')));
  });
  const pv = M.prev[p.name] || {};
  main.append(h('div', { class: 'grid g2 section-gap' },
    h('div', { class: 'panel' }, h('h3', null, 'Semana a semana (carga diaria en UA)'), h('div', { class: 'tablewrap' }, h('table', null,
      h('thead', null, h('tr', null, ['Semana', ...(LANG === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'X', 'J', 'V', 'S', 'D']), 'Total', 'Monot.', 'Strain', 'ACWR', 'Zona', 'Min.'].map((t, k) => h('th', { class: k === 0 || k === 12 ? 'l' : '' }, t)))), tb))),
    h('div', { class: 'panel' }, h('h3', null, 'Partidos'), h('div', { class: 'tablewrap' }, h('table', null,
      h('thead', null, h('tr', null, ['J', 'Rival', 'Res.', 'Rol', 'Minutos', 'G', 'A'].map((t, k) => h('th', { class: k === 1 || k === 4 ? 'l' : '' }, t)))), mt)),
      (pv.goals || pv.ast || pv.ya) ? h('div', { class: 'note' }, `Además arrastra de las primeras jornadas (sin reparto por partido): ${pv.goals || 0} goles, ${pv.ast || 0} asist., ${pv.ya || 0} amarillas.`) : null)));
  main.append(playerExtras(M, p));
  main.append(wellnessPanel(M, p));
  main.append(objectivesPanel(M, p));
}

/* ================= Estadísticas ================= */
function vStats(main) {
  const M = MODEL;
  const cols = [['name', 'Jugador', s => s.p.name], ['pos', 'Pos', s => s.p.pos], ['conv', 'Conv.'], ['tit', 'Tit.'], ['pj', 'PJ'], ['min', 'Min.'],
    ['pctMin', '% min', s => s.pctMin, pct], ['goals', 'Goles'], ['ast', 'Asist.'], ['ga', 'G+A'], ['minGol', 'Min/gol', s => s.minGol, fmt0],
    ['ya', 'Amar.'], ['rc', 'Rojas'], ['toBan', 'Para sanción'], ['gc', 'GC'], ['gc90', 'GC/90', s => s.gc90, fmt2], ['val', 'Valor.', s => s.val, fmt1],
    ['ent', 'Entrenos'], ['pctEnt', '% asist.', s => s.pctEnt, pct], ['ausJ', 'Faltas just.'], ['ausI', 'Faltas injust.'], ['rpe', 'RPE', s => s.rpe, fmt1], ['hooper', 'Últ. Hooper', s => s.hooperLast ? s.hooperLast.h : null], ['load', 'Carga UA', s => s.load, fmt0]];
  const get = (s, c) => c[2] ? c[2](s) : s[c[0]];
  const { k, d } = UI.sort, col = cols.find(c => c[0] === k) || cols[5];
  const rows = M.stats.filter(s => s.p.estado !== 'Baja' || s.conv || s.ent).sort((a, b) => { const x = get(a, col), y = get(b, col); if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * d || a.p.i - b.p.i; });
  const maxMin = Math.max(1, ...M.stats.map(s => s.min));
  main.append(minutesPanel(M), goalsPanel(M));
  main.prepend(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Estadísticas'),
    h('div', { class: 'sub' }, `${M.played.length} partidos · ${M.minPos} minutos posibles · ${M.nEntrenos} entrenos. Pulsa una cabecera para ordenar.`))));
  const thead = h('tr', null, cols.map((c, i) => h('th', { class: i < 2 ? 'l' : '', 'aria-sort': c[0] === k ? (d < 0 ? 'descending' : 'ascending') : null },
    h('button', { type: 'button', onclick: () => { UI.sort = { k: c[0], d: c[0] === k ? -d : (i < 2 ? 1 : -1) }; route(); } }, c[1] + (c[0] === k ? (d < 0 ? ' ↓' : ' ↑') : '')))));
  const tb = h('tbody', null, rows.map(s => h('tr', null, cols.map((c, i) => {
    const v = get(s, c);
    if (c[0] === 'min') return h('td', null, h('span', { class: 'minibar', style: `width:${s.min / maxMin * 50}px;margin-right:6px` }), v);
    if (c[0] === 'toBan') return h('td', { style: s.ya > 0 && v === 1 ? 'color:var(--z-bad);font-weight:700' : '' }, v);
    return h('td', { class: (i === 0 ? 'name ' : '') + (i < 2 ? 'l' : '') }, v == null || v === '' ? '—' : (c[3] ? c[3](v) : v));
  }))));
  main.append(h('div', { class: 'panel' }, h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, thead), tb)),
    h('div', { class: 'note' }, '“Para sanción” = amarillas que faltan para cumplir ciclo (' + M.cfg.cycle + '). GC solo para porteros.')));
}

/* ================= Sesiones ================= */
function vSesiones(main) {
  const M = MODEL;
  const max = Math.max(1, ...M.sessions.map(s => s.loadAvg || 0));
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Sesiones'), h('div', { class: 'sub' }, M.sessions.length + ' sesiones registradas' + (canEdit() ? ' · pulsa “Editar” para corregir una' : ''))),
    canEdit() ? h('a', { class: 'btn primary', href: '#registrar' }, '+ Registrar sesión') : null));
  const tb = h('tbody');
  [...M.sessions].reverse().forEach(s => tb.append(h('tr', null,
    h('td', null, ddmmyy(s.date)), h('td', { class: 'l' }, dow(s.date)), h('td', null, 'S' + s.week),
    h('td', { class: 'l' }, s.tipo === 'Partido' ? h('span', { class: 'pill', style: 'color:var(--accent);background:var(--accent-soft)' }, 'J' + s.match.j + ' ' + shortRival(s.match.rival)) : h('span', null, s.tipo)),
    h('td', { class: 'l' }, s.md || '—'), h('td', null, s.dur ? s.dur + "'" : '—'), h('td', null, s.nPl),
    h('td', null, fmt1(s.rpeAvg)), h('td', null, s.hooperAvg == null ? '—' : fmt1(s.hooperAvg)), h('td', null, Object.keys(s.aus).length || '·'), h('td', { class: 'l' }, h('span', { class: 'minibar', style: `width:${(s.loadAvg || 0) / max * 70}px;margin-right:6px` }), fmt0(s.loadAvg)),
    h('td', { class: 'l', style: 'white-space:normal;min-width:220px;color:var(--ink-2)' }, s.content || '',
      (s.doc && s.doc.ej && s.doc.ej.length) ? h('div', { class: 'mcchips sm' }, s.doc.ej.map(x => mcChip(x)))
        : (pl => pl && pl.tareas && pl.tareas.length ? h('div', { class: 'sub', 'data-noi18n': '', style: 'margin-top:4px' }, mcL('Plan My Coach: ', 'My Coach plan: '), pl.tareas.map(t => t.n).join(' · ')) : null)(s.tipo !== 'Partido' ? mcPlan()[isoOf(s.date)] : null)),
    canEdit() ? h('td', null, h('button', { class: 'btn sm', type: 'button', onclick: () => { UI.editSession = s.id; location.hash = 'registrar'; } }, 'Editar')) : null)));
  main.append(h('div', { class: 'panel' }, h('div', { class: 'tablewrap' }, h('table', null,
    h('thead', null, h('tr', null, ['Fecha', 'Día', 'Sem.', 'Tipo', 'MD', 'Dur.', 'Jug.', 'RPE', 'Hooper', 'Ausencias', 'sRPE medio', 'Contenido'].concat(canEdit() ? [''] : []).map((t, k) => h('th', { class: [1, 3, 4, 10, 11].includes(k) ? 'l' : '' }, t)))), tb))));
}

/* ================= My Coach: ejercicios de la sesión ================= */
const MC_BASE = '/mycoach/';
const mcL = (es, en) => LANG === 'en' ? en : es;
const MC_INT = { 1: '#22c55e', 2: '#eab308', 3: '#f97316', 4: '#dc2626' };
function mcPlan() { try { const j = JSON.parse(localStorage.getItem('mycoach.planificado') || 'null'); const o = {}; ((j && j.dias) || []).forEach(d => { if (d && d.fecha) o[d.fecha] = d; }); return o; } catch (_) { return {}; } }
let MC_LIB = null;
function mcLib() { // biblioteca de My Coach (misma web) + tareas propias creadas en My Coach
  if (MC_LIB) return MC_LIB;
  MC_LIB = (async () => {
    const out = [];
    try {
      const files = ['helpers', 'tareas-tactico', 'tareas-fisico', 'tareas-prevencion', 'tareas-porteros', 'tareas-juegos', 'tareas-f7'];
      const txt = await Promise.all(files.map(f => fetch(MC_BASE + 'data/' + f + '.js').then(r => r.ok ? r.text() : '').catch(() => '')));
      if (txt[0]) {
        const lib = new Function('window', 'var TAREAS = [];\n' + txt.join('\n;\n').replace('window.TAREAS = [];', '') + '\n;return TAREAS;')({});
        lib.forEach(t => out.push({ id: t.id, n: t.n, tipo: t.tipo, dur: t.dur, int: t.int }));
      }
    } catch (e) { console.warn('My Coach', e); }
    try { (JSON.parse(localStorage.getItem('mc_mis') || '[]') || []).forEach(t => { if (t && t.id && t.n) out.unshift({ id: t.id, n: t.n, tipo: t.tipo || mcL('Tarea propia', 'Own drill'), dur: t.dur, int: t.int, own: true }); }); } catch (_) {}
    if (!out.length) MC_LIB = null;
    return out;
  })();
  return MC_LIB;
}
function mcChipEdit(e, onMin, onRemove) {
  const inp = h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 200, class: 'mcmin', value: e.dur ?? '', 'aria-label': mcL('Minutos reales de ', 'Actual minutes for ') + e.n });
  inp.addEventListener('input', () => onMin(num(inp.value)));
  return h('span', { class: 'mcchip ed', 'data-noi18n': '' },
    h('i', { style: 'background:' + (MC_INT[e.int] || 'var(--ink-3)') }),
    h('a', { href: MC_BASE + '#/t/' + encodeURIComponent(e.id), target: '_blank', rel: 'noopener' }, e.n), inp, h('span', { class: 'muted' }, "'"),
    e.plan != null ? h('span', { class: 'mcplanmin' + (e.plan !== e.dur ? ' diff' : '') }, mcL('plan ', 'plan ') + e.plan + "'") : null,
    h('button', { type: 'button', class: 'x', 'aria-label': mcL('Quitar', 'Remove'), onclick: onRemove }, '×'));
}
function mcChip(e, onRemove) {
  return h('span', { class: 'mcchip', 'data-noi18n': '' },
    h('i', { style: 'background:' + (MC_INT[e.int] || 'var(--ink-3)') }),
    h('a', { href: MC_BASE + '#/t/' + encodeURIComponent(e.id), target: '_blank', rel: 'noopener', title: mcL('Ver en My Coach', 'Open in My Coach') }, e.n),
    e.dur ? h('span', { class: 'muted' }, ' ' + e.dur + "'") : null,
    e.plan != null && e.dur != null && e.plan !== e.dur ? h('span', { class: 'mcplanmin', title: mcL('Minutos planificados en My Coach', 'Minutes planned in My Coach') }, mcL(' (plan ', ' (plan ') + e.plan + "')") : null,
    onRemove ? h('button', { type: 'button', class: 'x', 'aria-label': mcL('Quitar', 'Remove'), onclick: onRemove }, '×') : null);
}
(function mcStyle() {
  if (document.getElementById('mcstyle')) return;
  const st = document.createElement('style'); st.id = 'mcstyle';
  st.textContent = `.mcchips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.mcchips.sm{gap:4px;margin:4px 0 0}
.mcchip{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:4px 10px;font-size:13px;line-height:1.3}
.mcchips.sm .mcchip{padding:2px 8px;font-size:12px}
.mcchip i{width:8px;height:8px;border-radius:50%;flex:none}.mcchip a{color:var(--ink);text-decoration:none;font-weight:600}.mcchip a:hover{text-decoration:underline}
.mcchip .x{border:0;background:none;color:var(--ink-3);font-size:16px;line-height:1;cursor:pointer;padding:0 0 0 2px}
.mcres{display:flex;flex-direction:column;gap:4px;margin-top:6px}.mcopt{text-align:left;border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:8px;padding:8px 10px;cursor:pointer;font:inherit}
.mcopt:hover{border-color:var(--accent)}.mcplan{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.mcplanmin{color:var(--ink-3);font-size:.92em}.mcplanmin.diff{color:var(--z-warn);font-weight:700}
.mcchip.ed{padding:3px 6px 3px 10px}.mcmin{width:52px;padding:3px 4px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);font:inherit;text-align:center}
.mcdur{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}`;
  document.head.appendChild(st);
})();

/* ================= Registrar / editar sesión ================= */
function vRegistrar(main) {
  const M = MODEL, cfg = M.cfg;
  if (!canEdit()) { main.append(h('div', { class: 'panel empty' }, 'Solo quien puede editar la página puede registrar sesiones.')); return; }
  UI.editing = true;
  const d0 = (UI.editSession && (M.docs.sessions || []).find(x => x.id === UI.editSession)) || null;
  const isNew = !d0;
  const doc = d0 || { date: UI.newDate ?? todaySerial(), md: M.mdOf(UI.newDate ?? todaySerial()) || '', dur: 90, content: '', rpe: {}, fc: {} };
  UI.newDate = null;
  const close = () => { UI.editing = false; UI.editSession = null; go('sesiones'); };
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, isNew ? 'Registrar sesión' : 'Editar sesión del ' + ddmmyy(doc.date)),
    h('div', { class: 'sub' }, 'Escribe el RPE (0–10) de cada jugador. Vacío = no entrenó. Se guarda al pulsar “Guardar sesión”.'))));
  const mdSel = h('select', { class: 'f', id: 's-md' }, h('option', { value: '' }, '—'), MDS.map(x => h('option', { value: x, selected: doc.md === x }, x)));
  const info = h('div', { id: 's-info' });
  const showFc = h('input', { type: 'checkbox', id: 's-showfc', checked: Object.keys(doc.fc || {}).length > 0 });
  main.append(h('div', { class: 'panel' },
    h('div', { class: 'formgrid' },
      h('label', { class: 'f' }, 'Fecha', h('input', { type: 'date', id: 's-date', value: isoOf(doc.date) })),
      h('label', { class: 'f' }, 'Día MD', mdSel),
      h('label', { class: 'f' }, 'Duración (min)', numIn('s-dur', doc.dur, '')),
      h('label', { class: 'f wide' }, 'Contenido de la sesión', h('textarea', { id: 's-content', rows: 2, placeholder: LANG === 'en' ? "Warm-up 10' · Rondos 20' · Possession 10v10 20'…" : "Calentamiento 10' · Rondos 20' · Posesión 10x10 20'…" }, doc.content || ''))),
    h('div', { class: 'section-gap' }, info)));
  // ----- Ejercicios de My Coach -----
  let ej = (doc.ej || []).map(x => ({ ...x, plan: x.plan ?? x.dur }));
  const ejSum = () => ej.reduce((a, x) => a + (x.dur || 0), 0);
  let durAuto = isNew || (ej.length > 0 && doc.dur === ejSum());
  const syncDur = () => { if (!durAuto || !ej.length) return; const du = $('#s-dur'); if (du && +du.value !== ejSum()) { du.value = ejSum(); du.dispatchEvent(new Event('input')); } };
  const ejBox = h('div', { 'data-noi18n': '' });
  const mcNorm = v => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const mcQ = h('input', { type: 'search', class: 'f', placeholder: mcL('Buscar en la biblioteca de My Coach: rondo, RSA, nórdicos…', 'Search the My Coach library: rondo, RSA, Nordic…'), style: 'width:100%;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink);font:inherit' });
  const mcRes = h('div', { class: 'mcres' });
  const mcSearch = h('div', { style: 'margin-top:10px' }, mcQ, mcRes);
  mcQ.addEventListener('input', async () => {
    const t = mcNorm(mcQ.value.trim()); if (t.length < 2) { mcRes.replaceChildren(); return; }
    const lib = await mcLib(), ws = t.split(/\s+/);
    const hits = lib.filter(x => !ej.some(y => y.id === x.id) && ws.every(w => mcNorm(x.n + ' ' + x.tipo).includes(w))).slice(0, 8);
    mcRes.replaceChildren(...(hits.length ? hits.map(x => h('button', { type: 'button', class: 'mcopt', onclick: () => { ej.push({ id: x.id, n: x.n, tipo: x.tipo, dur: x.dur, plan: x.dur, int: x.int }); mcQ.value = ''; mcRes.replaceChildren(); renderEj(); syncDur(); } },
      h('b', null, x.n), h('span', { class: 'muted' }, ` · ${x.tipo || ''}${x.dur ? ' · ' + x.dur + "'" : ''}`)))
      : [h('div', { class: 'sub' }, lib.length ? mcL('Sin resultados', 'No results') : mcL('No se ha podido cargar la biblioteca de My Coach. Ábrela una vez con conexión.', "Couldn't load the My Coach library. Open it once while online."))]));
  });
  const includePlan = day => {
    (day.tareas || []).forEach(t => { if (!ej.some(x => x.id === t.id)) ej.push({ id: t.id, n: t.n, tipo: t.tipo, dur: t.dur, plan: t.dur, int: t.int }); });
    const mdE = $('#s-md'), md0 = day.md || day.md_sesion; if (mdE && !mdE.value && md0 && MDS.includes(md0)) mdE.value = md0;
    syncDur();
    const ct = $('#s-content'); if (ct && !ct.value.trim()) ct.value = (day.tareas || []).map(t => t.n + (t.dur ? ' ' + t.dur + "'" : '')).join(' · ');
    renderEj();
  };
  function renderEj() {
    const day = mcPlan()[sval('s-date')], planned = day && Array.isArray(day.tareas) ? day.tareas : [];
    const missing = planned.filter(t => !ej.some(x => x.id === t.id)), tot = ejSum(), totPlan = ej.reduce((a, x) => a + (x.plan || 0), 0);
    ejBox.replaceChildren(...[
      h('div', { class: 'controls', style: 'justify-content:space-between' }, h('h3', { style: 'margin:0' }, mcL('Ejercicios de My Coach', 'My Coach drills')),
        ej.length ? h('span', { class: 'sub' }, ej.length + mcL(' ejercicios · ', ' drills · ') + tot + "'" + (totPlan && totPlan !== tot ? mcL(' (plan ', ' (plan ') + totPlan + "')" : '')) : null),
      missing.length ? h('div', { class: 'info mcplan', style: 'margin:8px 0' },
        h('span', null, mcL(`My Coach tiene planificada «${day.nombre || 'una sesión'}» para este día (${planned.length} ejercicios).`, `My Coach has “${day.nombre || 'a session'}” planned for this day (${planned.length} drills).`)),
        h('button', { class: 'btn sm primary', type: 'button', onclick: () => includePlan(day) }, ej.length ? mcL('Añadir los que faltan', 'Add missing drills') : mcL('Incluir ejercicios', 'Add drills'))) : null,
      ej.length ? h('div', null, h('div', { class: 'mcchips' }, ej.map((x, i) => mcChipEdit(x, v => { x.dur = v; updTot(); syncDur(); }, () => { ej.splice(i, 1); renderEj(); syncDur(); }))),
        h('div', { class: 'mcdur sub', id: 'mc-durline' }))
        : h('div', { class: 'sub', style: 'margin:6px 0' }, mcL('Sin ejercicios. Inclúyelos desde el plan de My Coach o búscalos en su biblioteca. El contenido de arriba se puede seguir escribiendo como siempre.', 'No drills yet. Add them from your My Coach plan or search its library. You can still type the content above as usual.')),
      mcSearch].filter(x => x != null));
    updTot();
  }
  function updTot() {
    const line = document.getElementById('mc-durline'); if (!line) return;
    const tot = ejSum(), du = val('s-dur');
    line.replaceChildren(mcL('Cambia los minutos si acortas o alargas un ejercicio. ', 'Change the minutes if you shorten or extend a drill. '),
      durAuto ? h('span', null, mcL('La duración de la sesión es la suma de los ejercicios (' + tot + "').", 'Session duration = sum of drills (' + tot + "').")) 
        : h('span', null, mcL('Duración de la sesión: ' + (du ?? '—') + "' (suma de ejercicios: " + tot + "'). ", 'Session duration: ' + (du ?? '—') + "' (sum of drills: " + tot + "'). "),
          h('button', { type: 'button', class: 'btn sm', onclick: () => { durAuto = true; syncDur(); updTot(); } }, mcL('Usar la suma', 'Use the sum'))));
  }
  main.append(h('div', { class: 'panel section-gap' }, ejBox));
  if (isNew) {
    const lastOf = () => { const md = sval('s-md'), xs = (M.docs.sessions || []).filter(x => x.date != null).sort((a, b) => b.date - a.date); return (md && xs.find(x => x.md === md)) || xs[0] || null; };
    const cpBtn = h('button', { class: 'btn sm', type: 'button', onclick: () => {
      const x = lastOf(); if (!x) { toast(LANG === 'en' ? 'No sessions to copy yet' : 'Aún no hay sesiones que copiar', true); return; }
      if (x.dur != null) $('#s-dur').value = x.dur; if (x.content) $('#s-content').value = x.content; if (!sval('s-md') && x.md) mdSel.value = x.md;
      ej = (x.ej || []).map(y => ({ ...y, plan: y.plan ?? y.dur })); durAuto = false; renderEj(); updInfo(); $$('[data-prev]').forEach(updPrev);
      toast((LANG === 'en' ? 'Copied the session of ' : 'Copiada la sesión del ') + ddmm(x.date) + (x.md ? ' (' + x.md + ')' : ''));
    } }, LANG === 'en' ? '⧉ Copy last session' : '⧉ Copiar la última sesión');
    mdSel.closest('.panel').prepend(h('div', { class: 'controls', style: 'justify-content:space-between;margin-bottom:10px;flex-wrap:wrap' },
      h('span', { class: 'sub' }, LANG === 'en' ? 'Same as another day? Copy duration, content and drills of the last session of this type.' : '¿Igual que otro día? Copia duración, contenido y ejercicios de la última sesión de este tipo.'), cpBtn));
  }
  const updInfo = () => {
    const d = serialOf(sval('s-date')); const m = M.matches.find(x => x.date === d);
    const others = M.sessions.filter(x => x.date === d && x.id !== doc.id).length;
    info.replaceChildren(...[
      m ? h('div', { class: 'info' }, `Día de partido: J${m.j} ${m.rival}. La carga de cada jugador usará sus minutos del acta.`) : null,
      others ? h('div', { class: 'warnbox', style: 'margin-top:6px' }, 'Ya hay una sesión ese día; se guardará como sesión doble.') : null].filter(Boolean));
    $$('[data-prev]').forEach(updPrev);
  };
  // player table
  const tb = h('tbody');
  const plist = M.players.filter(p => p.estado !== 'Baja' || (doc.rpe || {})[p.id] != null);
  const durNow = () => val('s-dur') || 0;
  function updPrev(el) { const v = num($('#r-' + el.dataset.prev).value); el.textContent = v == null ? '' : fmt0(v * durNow()) + ' UA'; }
  plist.forEach(p => {
    const f = (doc.fc || {})[p.id] || {}, wv = (doc.well || {})[p.id] || {};
    const rin = numIn('r-' + p.id, (doc.rpe || {})[p.id], 'n', { min: 0, max: 10, step: .5, 'aria-label': 'RPE ' + p.name });
    const prev = h('span', { class: 'loadprev', 'data-prev': p.id });
    const ausDef = (doc.aus || {})[p.id] || ((doc.rpe || {})[p.id] == null && injuredOn(M, p.name, doc.date) ? 'Lesión' : '');
    const aus = h('select', { class: 'f', id: 'au-' + p.id, 'aria-label': 'Motivo de ausencia ' + p.name }, h('option', { value: '' }, '—'), AUS_REASONS.map(r => h('option', { value: r, selected: ausDef === r }, r)));
    if ((doc.rpeEst || {})[p.id] && (doc.rpe || {})[p.id] != null) { rin.dataset.est = String(doc.rpe[p.id]); rin.classList.add('est'); rin.title = LANG === 'en' ? 'Team average: not filled in' : 'Media del equipo: no lo rellenó'; }
    rin.addEventListener('input', () => { const e = rin.dataset.est != null && rin.dataset.est === rin.value; rin.classList.toggle('est', e); if (!e) rin.removeAttribute('title'); });
    const syncAus = () => { aus.disabled = rin.value !== ''; };
    rin.addEventListener('input', () => { updPrev(prev); syncAus(); }); syncAus();
    const hoo = h('span', { class: 'loadprev', style: 'min-width:30px' });
    const wins = WELL_ITEMS.map(([k, l]) => numIn('w-' + p.id + '-' + k, wv[k], 'n xs', { min: 1, max: 7, 'aria-label': (LANG === 'en' ? ({ 'Sueño': 'Sleep', 'Fatiga': 'Fatigue', 'Estrés': 'Stress', 'Dolor musc.': 'Muscle soreness' })[l] || l : l) + ' ' + p.name }));
    const updH = () => { const o = {}; WELL_ITEMS.forEach(([k]) => { o[k] = val('w-' + p.id + '-' + k); }); const hv = hooperOf(o); hoo.textContent = hv == null ? '' : hv; hoo.style.color = hv != null && hv >= cfg.hooper ? 'var(--z-bad)' : ''; hoo.style.fontWeight = hv != null && hv >= cfg.hooper ? '700' : ''; };
    wins.forEach(i => i.addEventListener('input', updH));
    tb.append(h('tr', null,
      h('td', { class: 'name' }, (p.dorsal != null ? p.dorsal + ' · ' : '') + p.name, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, p.pos || p.estado), injuredOn(M, p.name, doc.date) ? h('span', { class: 'pill z-bad', style: 'margin-left:6px' }, 'les.') : null),
      h('td', null, h('div', { class: 'rpecell' }, rin, prev)),
      h('td', { class: 'auscol' }, aus),
      ...wins.map(i => h('td', { class: 'wellcol' }, i)), h('td', { class: 'wellcol' }, hoo),
      h('td', { class: 'fccol' }, numIn('fm-' + p.id, f.m, 'n s', { 'aria-label': 'FC media ' + p.name })),
      h('td', { class: 'fccol' }, numIn('fx-' + p.id, f.x, 'n s', { 'aria-label': 'FC máx ' + p.name })),
      h('td', { class: 'fccol' }, numIn('fn-' + p.id, f.min, 'n s', { 'aria-label': 'Minutos ' + p.name }))));
  });
  const fillVal = numIn('s-fill', '', 'n', { min: 0, max: 10, 'aria-label': 'RPE para rellenar' });
  const toggleFc = () => { $$('.fccol').forEach(e => e.hidden = !showFc.checked); $$('.wellcol').forEach(e => e.hidden = !showWell.checked); };
  showFc.addEventListener('change', toggleFc);
  const showWell = h('input', { type: 'checkbox', id: 's-showwell', checked: Object.keys(doc.well || {}).length > 0 || pref('well', true) });
  showWell.addEventListener('change', () => { setPref('well', showWell.checked); toggleFc(); });
  const wa = wellAskPanel(M, plist, () => serialOf(sval('s-date')));
  main.append(h('div', { class: 'panel section-gap' },
    h('div', { class: 'controls', style: 'justify-content:space-between;margin-bottom:10px' },
      h('h3', { style: 'margin:0' }, 'RPE por jugador'),
      h('div', { class: 'controls' },
        rpeMeanLine(plist), h('span', { class: 'sub' }, 'Rellenar vacíos con'), fillVal,
        h('button', { class: 'btn sm', type: 'button', onclick: () => { const v = num(fillVal.value); if (v == null) { toast('Escribe primero el RPE con el que rellenar', true); fillVal.focus(); return; } let n = 0; plist.forEach(p => { const e = $('#r-' + p.id); if (e && e.value === '') { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); n++; } }); $$('[data-prev]').forEach(updPrev); toast(n ? `RPE ${v} puesto a ${n} jugador${n === 1 ? '' : 'es'} sin dato` : 'Todos los jugadores ya tenían RPE'); } }, 'Aplicar'),
        h('label', { class: 'sub', style: 'display:flex;gap:6px;align-items:center' }, showWell, 'Bienestar (Hooper)'), wa.btn,
        h('label', { class: 'sub', style: 'display:flex;gap:6px;align-items:center' }, showFc, 'Pulsómetro (FC)'))),
    wa.box, h('div', { class: 'tablewrap' }, h('table', null,
      h('thead', null, h('tr', null, h('th', null, 'Jugador'), h('th', null, 'RPE · carga'), h('th', { class: 'auscol' }, 'Si no entrena'), ...WELL_ITEMS.map(([, l]) => h('th', { class: 'wellcol' }, l)), h('th', { class: 'wellcol' }, 'Hooper'), h('th', { class: 'fccol' }, 'FC media'), h('th', { class: 'fccol' }, 'FC máx'), h('th', { class: 'fccol' }, 'Min.'))), tb)),
    h('div', { class: 'note' }, 'Carga = RPE × duración (en partido, con los minutos del acta). Bienestar: 1 = muy bien, 7 = muy mal; Hooper = suma de los cuatro (4–28), en rojo desde ' + cfg.hooper + '. “Si no entrena”: motivo de la ausencia; los lesionados se marcan solos. FC máx vacía = la de la ficha.')));
  plist.forEach(p => { const e = document.getElementById('w-' + p.id + '-sueno'); if (e) e.dispatchEvent(new Event('input')); });
  toggleFc();
  ['s-date', 's-dur'].forEach(id => $('#' + id).addEventListener('input', updInfo));
  { let mdAuto = mdSel.value; $('#s-date').addEventListener('input', () => { if (!mdSel.value || mdSel.value === mdAuto) { mdAuto = M.mdOf(serialOf(sval('s-date'))) || ''; mdSel.value = mdAuto; } }); }
  $('#s-date').addEventListener('input', renderEj);
  $('#s-dur').addEventListener('input', e => { if (e.isTrusted) durAuto = false; updTot(); });
  updInfo(); renderEj();
  const saveBtn = h('button', { class: 'btn primary', type: 'button' }, 'Guardar sesión');
  const actions = h('div', { class: 'bar-actions' }, saveBtn, h('button', { class: 'btn', type: 'button', onclick: close }, 'Cancelar'));
  if (!isNew) actions.append(h('button', { class: 'btn danger', type: 'button', onclick: () => {
    actions.replaceChildren(h('div', { class: 'confirm' }, '¿Borrar esta sesión y sus RPE?',
      h('button', { class: 'btn sm danger', type: 'button', onclick: async () => { try { await deleteDoc('sessions', d0.id); toast('Sesión borrada'); close(); } catch (e) { toast(errText(e), true); } } }, 'Sí, borrar'),
      h('button', { class: 'btn sm', type: 'button', onclick: () => { UI.editing = false; route(); } }, 'No')));
  } }, 'Borrar sesión'));
  main.append(actions);
  saveBtn.addEventListener('click', async () => {
    const date = serialOf(sval('s-date'));
    if (date == null) { toast('Pon la fecha de la sesión', true); return; }
    if (!(await rpeMeanCheck(M, plist, date))) return;
    const out = { date, md: sval('s-md'), dur: val('s-dur'), content: $('#s-content').value.trim(), rpe: {}, fc: {} };
    if (ej.length) out.ej = ej.map(x => ({ id: x.id, n: x.n, tipo: x.tipo || '', dur: x.dur ?? null, plan: x.plan ?? null, int: x.int ?? null }));
    let bad = null;
    for (const p of plist) {
      const v = val('r-' + p.id); if (v != null) { if (v < 0 || v > 10) bad = p.name; out.rpe[p.id] = v; const ri = $('#r-' + p.id); if (ri && ri.dataset.est != null && ri.dataset.est === ri.value) (out.rpeEst = out.rpeEst || {})[p.id] = true; }
      const fm = val('fm-' + p.id); if (fm != null) out.fc[p.id] = { m: fm, x: val('fx-' + p.id), min: val('fn-' + p.id) };
      const w = {}; let wbad = false; WELL_ITEMS.forEach(([k]) => { const x = val('w-' + p.id + '-' + k); if (x != null) { if (x < 1 || x > 7) wbad = true; w[k] = x; } });
      if (wbad) bad = p.name + ' (bienestar 1–7)';
      if (Object.keys(w).length) (out.well = out.well || {})[p.id] = w;
      const why = sval('au-' + p.id); if (v == null && why) (out.aus = out.aus || {})[p.id] = why;
    }
    // keep values of hidden (Baja) players untouched
    for (const [pid, v] of Object.entries(doc.rpe || {})) if (!plist.some(p => p.id === pid)) out.rpe[pid] = v;
    if (bad) { toast('Revisa los valores de ' + bad + ': RPE de 0 a 10 y bienestar de 1 a 7', true); return; }
    for (const [pid, w] of Object.entries(doc.well || {})) if (!plist.some(p => p.id === pid)) (out.well = out.well || {})[pid] = w;
    if (!Object.keys(out.rpe).length) { toast('Escribe al menos un RPE', true); return; }
    const id = d0 ? d0.id : 's' + date + '-' + Math.random().toString(36).slice(2, 6);
    saveBtn.disabled = true; saveBtn.textContent = 'Guardando…';
    try { await writeDoc('sessions', id, out); toast('Sesión guardada: ' + Object.keys(out.rpe).length + ' jugadores' + (out.rpeEst ? (LANG === 'en' ? ' (' + Object.keys(out.rpeEst).length + ' with the team average)' : ' (' + Object.keys(out.rpeEst).length + ' con la media del equipo)') : '')); close(); }
    catch (e) { toast(errText(e), true); saveBtn.disabled = false; saveBtn.textContent = 'Guardar sesión'; }
  });
}

/* ================= Clasificación ================= */
function vClasif(main) {
  const M = MODEL, T = M.table;
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Clasificación'), h('div', { class: 'sub' }, 'Se ordena sola por puntos, diferencia y goles a favor')),
    canEdit() && !UI.editTable ? h('div', { class: 'controls' }, h('a', { class: 'btn primary', href: '#liga' }, 'Meter resultados de una jornada'), h('button', { class: 'btn', type: 'button', onclick: () => { UI.editTable = true; UI.editing = true; route(); } }, 'Editar tabla de partida')) : null));
  if (UI.editTable) {
    const rows = M.rawRows.length ? M.rawRows : [{ t: M.cfg.team, us: true }];
    const tb = h('tbody');
    const addRow = (r, k) => tb.append(h('tr', { 'data-k': k, 'data-us': r.us ? '1' : '' },
      h('td', { class: 'l' }, r.us ? h('b', null, M.cfg.team) : h('input', { type: 'text', class: 'tname', value: r.t || '', 'aria-label': 'Equipo', style: 'width:100%;min-width:160px' })),
      ...['G', 'E', 'P', 'GF', 'GC'].map(c => h('td', null, h('input', { type: 'number', inputmode: 'numeric', class: 'n s', 'data-c': c, value: r[c] || '', 'aria-label': c })))));
    rows.forEach(addRow);
    main.append(h('div', { class: 'panel' },
      h('div', { class: 'formgrid', style: 'margin-bottom:12px' }, h('label', { class: 'f' }, 'Esta tabla incluye hasta la jornada', numIn('c-basej', M.leagueInfo.baseJ, '', { min: 0 }))),
      h('div', { class: 'note', style: 'margin:0 0 10px' }, 'Tabla de partida. A partir de esa jornada, la clasificación se calcula sola con los resultados de la pestaña Liga y los vuestros de Partidos. Pon 0 si vas a meter todas las jornadas en Liga.'),
      h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null, ['Equipo', 'G', 'E', 'P', 'GF', 'GC'].map((t, k) => h('th', { class: k ? '' : 'l' }, t)))), tb)),
      h('div', { class: 'bar-actions' },
        h('button', { class: 'btn', type: 'button', onclick: () => addRow({ t: '' }, tb.children.length) }, '+ Añadir equipo'),
        h('button', { class: 'btn primary', type: 'button', onclick: async e => {
          const out = $$('tr', tb).map(tr => {
            const r = { us: tr.dataset.us === '1', t: tr.dataset.us === '1' ? M.cfg.team : str(tr.querySelector('.tname').value) };
            for (const c of ['G', 'E', 'P', 'GF', 'GC']) r[c] = num(tr.querySelector(`[data-c="${c}"]`).value) || 0;
            return r;
          }).filter(r => r.us || r.t);
          e.target.disabled = true;
          try { await writeDoc('table', 'main', { rows: out, baseJ: val('c-basej') ?? 0 }); toast('Clasificación guardada'); UI.editTable = false; UI.editing = false; route(); }
          catch (err) { toast(errText(err), true); e.target.disabled = false; }
        } }, 'Guardar tabla'),
        h('button', { class: 'btn', type: 'button', onclick: () => { UI.editTable = false; UI.editing = false; route(); } }, 'Cancelar'))));
    return;
  }
  main.append(standingsTable(M));
  const pc = positionChart(M); if (pc) main.append(pc);
}

/* ================= Plantilla y datos ================= */
function vPlantilla(main) {
  const M = MODEL, edit = canEdit();
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Plantilla y datos'), h('div', { class: 'sub' }, edit ? 'Edita la ficha de los jugadores y pulsa “Guardar plantilla”. Para una baja cambia el Estado; no se borra para conservar su historial.' : 'Fichas de los jugadores'))));
  if (edit && M) main.append(h('div', { class: 'info section-gap', 'data-aldia': '', 'data-noi18n': '', style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, h('span', { style: 'flex:1 1 240px' }, AL('¿Llevabas la temporada apuntada en otro sitio? Pasa resultados, minutos, goles y asistencia a entrenos en unos minutos.', 'Were you tracking the season somewhere else? Bring in results, minutes, goals and attendance in a few minutes.')), h('a', { class: 'btn sm primary', href: '#aldia' }, AL('Ponerse al día', 'Catch up'))));
  if (M) {
    const tb = h('tbody');
    const delArea = h('div');
    const askDelete = (p, tr) => {
      if (!tr) return;
      if (tr.dataset.new) { tr.remove(); if (tr._mcCard) tr._mcCard.remove(); return; }
      document.querySelectorAll('.mc-card > .confirm').forEach(x => x.remove());
      $$('tr.delrow', tr.parentNode).forEach(r => r.remove());
      const u = playerUsage(M, p.id), tot = u.ses.length + u.mat.length + u.inj.length + u.tst.length;
      const doc0 = (M.docs.players || []).find(x => x.id === p.id);
      const cr = h('tr', { class: 'delrow' });
      const close = () => cr.remove();
      cr.append(h('td', { colspan: 13, style: 'white-space:normal;text-align:left;padding:6px 0' }, h('div', { class: 'confirm', style: 'position:sticky;left:0;max-width:min(640px, calc(100vw - 72px))' },
        h('span', { style: 'flex:1 1 280px' }, tot ? `¿Eliminar a ${p.name}? Tiene ${u.ses.length} sesiones, ${u.mat.length} partidos, ${u.inj.length} lesiones y ${u.tst.length} tests, que se borrarán también. Si solo ya no está en el equipo, mejor dale de baja y conservas su historial.` : `¿Eliminar a ${p.name}? No tiene ningún registro.`),
        h('button', { class: 'btn sm danger', type: 'button', onclick: async e => {
          e.target.disabled = true; UI.editing = true;
          try { await deletePlayer(M, p.id, (n, t) => { e.target.textContent = `Borrando ${n}/${t}…`; }); toast(p.name + ' eliminado'); }
          catch (err) { console.error(err); toast(errText(err), true); }
          UI.editing = false; route();
        } }, tot ? 'Eliminar con sus registros' : 'Sí, eliminar'),
        tot && doc0 && doc0.estado !== 'Baja' ? h('button', { class: 'btn sm', type: 'button', onclick: async () => { const { id, ...bd } = doc0; try { await writeDoc('players', p.id, { ...bd, estado: 'Baja' }); toast(p.name + ' dado de baja'); close(); } catch (err) { toast(errText(err), true); } } }, 'Dar de baja') : null,
        h('button', { class: 'btn sm', type: 'button', onclick: close }, 'Cancelar'))));
      tr.after(cr);
      // en el móvil la plantilla se ve en tarjetas: la confirmación va dentro de la tarjeta del jugador
      const card = tr._mcCard;
      if (card && card.isConnected) { const box = cr.querySelector('.confirm'); box.style.cssText = 'margin-top:10px;flex-wrap:wrap'; card.append(box); cr.remove(); [...box.querySelectorAll('button')].pop().onclick = () => box.remove(); box.querySelector('button').focus(); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
      cr.querySelector('button').focus();
    };
    const rowFor = p => {
      const pv = p.prev || {}, pre = 'pl-' + p.id + '-';
      const pos = h('select', { class: 'f', id: pre + 'pos', disabled: !edit }, h('option', { value: '' }, '—'), posList().map(x => h('option', { value: x, selected: p.pos === x }, x)));
      const est = h('select', { class: 'f', id: pre + 'est', disabled: !edit }, ESTADOS.map(x => h('option', { value: x, selected: (p.estado || 'Activo') === x }, x)));
      return h('tr', { 'data-id': p.id, 'data-i': p.i },
        h('td', null, numIn(pre + 'dorsal', p.dorsal, 'n s', { disabled: !edit, 'aria-label': 'Dorsal' })),
        h('td', { class: 'l' }, h('input', { type: 'text', id: pre + 'name', value: p.name || '', disabled: !edit, style: 'width:130px', 'aria-label': 'Nombre' })),
        h('td', { class: 'l' }, h('input', { type: 'text', id: pre + 'ap', value: p.ap || '', disabled: !edit, style: 'width:130px', 'aria-label': 'Apellidos' })),
        h('td', null, pos), h('td', null, est),
        h('td', null, numIn(pre + 'fcmax', p.fcmax, 'n s', { disabled: !edit, 'aria-label': 'FC máx' })),
        h('td', null, numIn(pre + 'fcrest', p.fcrest, 'n s', { disabled: !edit, 'aria-label': 'FC reposo' })),
        ...['goals', 'ast', 'ya', 'rc', 'gc'].map(k => h('td', null, numIn(pre + 'pv-' + k, pv[k] || '', 'n s', { disabled: !edit }))),
        edit ? h('td', { class: 'stick-r' }, h('button', { class: 'btn sm danger', type: 'button', 'aria-label': 'Eliminar ' + (p.name || 'jugador'), title: 'Eliminar jugador', onclick: e => askDelete(p, e.target.closest('tr') || (e.target.closest('.mc-card') || {})._row) }, isMob() ? 'Eliminar jugador' : 'Eliminar')) : null);
    };
    M.players.forEach(p => tb.append(rowFor(p)));
    const usedI = new Set(M.players.map(p => p.i));
    const addBtn = h('button', { class: 'btn', type: 'button', onclick: () => {
      let i = 0; while (usedI.has(i) && i < 40) i++;
      if (i >= 40) { toast('Máximo 40 jugadores', true); return; }
      usedI.add(i); UI.editing = true;
      const r = rowFor({ id: 'p' + pad2(i), i, name: '', estado: 'Activo', prev: {} }); r.dataset.new = '1'; tb.append(r); r.querySelector('input[type=text]:not([data-num])').focus();
    } }, '+ Añadir jugador');
    const saveBtn = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
      const rows = $$('tr[data-id]', tb), names = new Set(), docs = [];
      for (const tr of rows) {
        const id = tr.dataset.id, pre = 'pl-' + id + '-', name = sval(pre + 'name');
        if (!name) { if (tr.dataset.new) continue; toast('Hay un jugador sin nombre', true); return; }
        if (names.has(name)) { toast('Nombre repetido: ' + name + '. Cada jugador necesita un nombre distinto.', true); return; }
        names.add(name);
        const d = { i: +tr.dataset.i, name, dorsal: val(pre + 'dorsal'), ap: sval(pre + 'ap'), pos: sval(pre + 'pos'), estado: sval(pre + 'est') || 'Activo',
          fcmax: val(pre + 'fcmax'), fcrest: val(pre + 'fcrest'), prev: { ...((((M.docs.players || []).find(x => x.id === id)) || {}).prev || {}), ...Object.fromEntries(['goals', 'ast', 'ya', 'rc', 'gc'].map(k => [k, val(pre + 'pv-' + k) || 0])) } };
        const old = (M.docs.players || []).find(x => x.id === id);
        const nz = v => (v == null || v === '') ? null : v;
        const same = old && ['i', 'name', 'dorsal', 'ap', 'pos', 'estado', 'fcmax', 'fcrest'].every(k => nz(old[k]) === nz(d[k]))
          && ['goals', 'ast', 'ya', 'rc', 'gc'].every(k => ((old.prev || {})[k] || 0) === d.prev[k]);
        if (!same) docs.push([id, d]);
      }
      if (!docs.length) { toast('No hay cambios que guardar'); return; }
      saveBtn.disabled = true;
      try { for (const [id, d] of docs) await writeDoc('players', id, d); toast(docs.length + ' jugador(es) guardados'); UI.editing = false; route(); }
      catch (e) { toast(errText(e), true); saveBtn.disabled = false; }
    } }, 'Guardar plantilla');
    tb.addEventListener('input', () => { UI.editing = true; });
    main.append(h('div', { class: 'panel' }, delArea, h('div', { class: 'tablewrap' }, h('table', null,
      h('thead', null, h('tr', null, ['Dorsal', 'Jugador', 'Apellidos', 'Pos.', 'Estado', 'FC máx', 'FC rep.', 'Goles*', 'Asist.*', 'Amar.*', 'Rojas*', 'GC*'].concat(edit ? [''] : []).map((t, k) => h('th', { class: (k === 1 || k === 2 ? 'l' : '') + (k === 12 ? ' stick-r' : '') }, t)))), tb)),
      h('div', { class: 'note' }, '* Totales previos (J1–J6) que no están repartidos por partido. Si los metes en las actas, pon aquí 0 para no contarlos dos veces.'),
      edit ? h('div', { class: 'bar-actions' }, saveBtn, addBtn) : null));
    // settings
    const cfg = M.cfg;
    const fields = [['team', 'Nombre del equipo', 'text'], ['start', 'Inicio temporada (lunes)', 'date'], ['dur', 'Duración partido (min)'], ['rest', 'FC reposo por defecto'],
      ['lo', 'ACWR: carga baja por debajo de'], ['opt', 'ACWR: óptimo hasta'], ['risk', 'ACWR: precaución hasta'], ['mono', 'Monotonía: alerta por encima de'],
      ['acwrMode', 'Cálculo del ACWR', 'select'], ['cycle', 'Amarillas por ciclo'], ['compMin', 'Compensatorio: menos de (min)'], ['hooper', 'Hooper: alerta desde'], ['missStreak', 'Alerta tras N entrenos sin registrar'], ['a', 'TRIMP: factor a'], ['b', 'TRIMP: constante b']];
    main.append(themePanel());
    if (typeof rivalCrestsPanel === 'function') { const rcp = rivalCrestsPanel(); if (rcp) main.append(rcp); }
    main.append(h('div', { class: 'panel section-gap' }, h('h3', null, 'Ajustes'),
      h('div', { class: 'formgrid' }, fields.map(([k, l, t]) => h('label', { class: 'f' }, l,
        t === 'select' ? h('select', { class: 'f', id: 'c-' + k, disabled: !edit }, [['rolling', 'Media móvil 4 semanas'], ['ewma', 'EWMA (7 d / 28 d)']].map(([v, l]) => h('option', { value: v, selected: (cfg[k] || 'rolling') === v }, l)))
        : t === 'text' ? h('input', { type: 'text', id: 'c-' + k, value: cfg[k], disabled: !edit }) : t === 'date' ? h('input', { type: 'date', id: 'c-' + k, value: isoOf(cfg[k]), disabled: !edit })
          : numIn('c-' + k, cfg[k], '', { disabled: !edit, step: 'any' })))),
      edit ? h('div', { class: 'bar-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: async e => {
        const out = { ...(M.docs.config || {}), lineOf: M.lineOf };
        delete out.id;
        for (const [k, , t] of fields) out[k] = t === 'select' ? (sval('c-' + k) || 'rolling') : t === 'text' ? (sval('c-' + k) || DEFAULT_CFG.team) : t === 'date' ? (serialOf(sval('c-' + k)) ?? cfg.start) : (val('c-' + k) ?? DEFAULT_CFG[k] ?? cfg[k]);
        if (sdate(out.start).getUTCDay() !== 1) { toast('El inicio de temporada debe ser un lunes', true); return; }
        e.target.disabled = true;
        try { await writeDoc('config', 'main', out); toast('Ajustes guardados'); } catch (err) { toast(errText(err), true); } e.target.disabled = false;
      } }, 'Guardar ajustes')) : null));
  }
  if (M) main.append(issuesPanel(M));
  // compartir sin cuenta
  if (IS_APP && !store.fromSnap) main.append(appBackupPanel(), ...(M ? [appSharePanel()] : []));
  if (!IS_APP && M && (store.isAdmin || store.fromSnap)) {
    const outdated = publicOutdated();
    const pubBtn = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
      const art = await window.claude?.use?.('artifact');
      if (!art) { toast('No se puede publicar desde esta vista', true); return; }
      pubBtn.disabled = true; pubBtn.textContent = 'Publicando…';
      try { await art.publish(await buildPublicHtml()); toast('Vista pública actualizada'); }
      catch (e) { const c = e && e.code; toast(c === 'conflict' ? 'Otra persona acaba de publicar; vuelve a intentarlo.' : c === 'not_granted' || c === 'not_writer' ? 'Solo el propietario o un editor puede actualizar la vista pública.' : 'No se pudo publicar.', true); pubBtn.disabled = false; pubBtn.textContent = 'Actualizar vista pública'; }
    } }, 'Actualizar vista pública');
    const dlBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
      const dl = await window.claude?.use?.('downloads');
      if (!dl) { toast('La descarga no está disponible en esta vista', true); return; }
      try { await dl.save({ filename: 'MyTeam_' + (MODEL.cfg.team || 'equipo').replace(/[^\w]+/g, '_') + '.html', data: await buildPublicHtml() }); toast('Archivo descargado'); }
      catch (e) { if (!e || e.code !== 'declined') toast('No se pudo descargar', true); }
    } }, 'Descargar página (.html)');
    if (!store.fromSnap) main.append(h('div', { class: 'panel section-gap' }, h('h3', null, 'Compartir con quien no tiene cuenta de Claude'),
      h('p', { class: 'sub', style: 'margin:0 0 8px' }, 'Quien abre el enlace sin iniciar sesión no puede leer la base de datos, así que ve una copia de los datos guardada dentro de la propia página. Esa copia se actualiza cuando pulsas el botón (no al guardar cada sesión).'),
      h('div', { class: outdated ? 'warnbox' : 'info' }, outdated ? 'La vista pública no tiene los últimos cambios' + (SNAP && SNAP.at ? ' (última actualización: ' + fmtAt(SNAP.at) + ').' : '.') : 'La vista pública está al día (' + fmtAt(SNAP.at) + ').'),
      h('div', { class: 'bar-actions' }, pubBtn, dlBtn),
      h('div', { class: 'note' }, 'Al publicar, la página se recarga en todos los dispositivos que la tengan abierta. El archivo .html es otra opción: se abre en cualquier navegador y puedes mandarlo por WhatsApp o correo.')));
  }
  // data panel
  const importArea = h('div');
  main.append(h('div', { class: 'panel section-gap' }, h('h3', null, 'Excel'),
    h('p', { class: 'sub', style: 'margin:0 0 10px' }, 'Descarga una copia de todos los datos en el mismo formato que tu Excel (hojas PLANTILLA, RPE, PARTIDOS, ACTAS, FC…). ' + (edit ? 'También puedes reemplazar todos los datos de la página por los de un Excel.' : '')),
    h('div', { class: 'bar-actions', style: 'margin-top:0' },
      M ? h('button', { class: 'btn', type: 'button', onclick: exportXlsx }, 'Descargar copia (.xlsx)') : null,
      store.fromSnap ? null : h('button', { class: 'btn' + (M ? '' : ' primary'), type: 'button', onclick: () => $('#fileIn').click() }, edit ? 'Importar Excel…' : 'Ver un Excel en este dispositivo')),
    importArea));
  vPlantilla.importArea = importArea;
}
async function exportXlsx() {
  const dl = await window.claude?.use?.('downloads');
  if (!dl) { toast('La descarga no está disponible en esta vista', true); return; }
  try {
    const buf = modelToWorkbook(MODEL);
    const d = new Date(), stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
    await dl.save({ filename: `Control_Carga_${stamp}.xlsx`, data: buf });
    toast('Copia descargada');
  } catch (e) { if (e && e.code === 'declined') return; toast('No se pudo generar la copia', true); console.error(e); }
}

/* ================= import ================= */
$('#fileIn').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    let D;
    try { D = workbookToDocs(XLSX.read(new Uint8Array(rd.result), { type: 'array' })); }
    catch (err) { console.error(err); toast('No pude leer ese archivo: ' + err.message, true); e.target.value = ''; return; }
    e.target.value = '';
    if (!canEdit()) { store.local = D; rebuild(); toast('Mostrando ' + file.name + ' solo en este dispositivo'); return; }
    if (location.hash !== '#plantilla') { location.hash = 'plantilla'; }
    setTimeout(() => askImport(D, file.name), 120);
  };
  rd.readAsArrayBuffer(file);
});
function askImport(D, fname) {
  const area = vPlantilla.importArea || $('#main');
  const summary = `${D.players.length} jugadores, ${D.sessions.length} sesiones, ${D.matches.filter(m => m.gf1 != null || m.gc1 != null).length} partidos jugados` + (D.skipped ? ` (${D.skipped} filas sin jugador o sesión que se omiten)` : '');
  const hasAny = MODEL && hasData(MODEL.docs);
  area.replaceChildren(h('div', { class: hasAny ? 'confirm section-gap' : 'info section-gap', style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' },
    h('span', null, `${fname}: ${summary}. ` + (hasAny ? 'Esto reemplazará todos los datos actuales de la página.' : '')),
    h('button', { class: 'btn sm primary', type: 'button', onclick: () => doImport(D, area) }, hasAny ? 'Reemplazar datos' : 'Importar'),
    h('button', { class: 'btn sm', type: 'button', onclick: () => area.replaceChildren() }, 'Cancelar')));
}
async function doImport(D, area) {
  const jobs = [['config', 'main', D.config], ['table', 'main', D.table]];
  D.players.forEach(({ id, ...b }) => jobs.push(['players', id, b]));
  D.sessions.forEach(({ id, ...b }) => jobs.push(['sessions', id, b]));
  D.matches.forEach(({ id, ...b }) => jobs.push(['matches', id, b]));
  const keep = { players: new Set(D.players.map(x => x.id)), sessions: new Set(D.sessions.map(x => x.id)), matches: new Set(D.matches.map(x => x.id)) };
  for (const c of ['injuries', 'tests', 'league', 'objectives']) if (D[c]) { D[c].forEach(({ id, ...b }) => jobs.push([c, id, b])); keep[c] = new Set(D[c].map(x => x.id)); }
  const dels = [];
  for (const c of Object.keys(keep)) for (const id of store.cache[c].keys()) if (!keep[c].has(id)) dels.push([c, id]);
  const prog = h('div', { class: 'info section-gap' }, 'Importando… 0 / ' + (jobs.length + dels.length));
  area.replaceChildren(prog);
  UI.editing = true;
  let done = 0;
  try {
    const queue = jobs.map(j => () => writeDoc(...j)).concat(dels.map(([c, id]) => () => deleteDoc(c, id)));
    const worker = async () => { while (queue.length) { const f = queue.shift(); await f(); done++; prog.textContent = `Importando… ${done} / ${jobs.length + dels.length}`; } };
    await Promise.all([worker(), worker(), worker()]);
    UI.editing = false; toast('Datos importados'); rebuild();
  } catch (e) { console.error(e); UI.editing = false; prog.className = 'confirm section-gap'; prog.textContent = errText(e) + ` (${done} guardados). Vuelve a importar para completar.`; }
}


/* ================= mejoras: modelo ================= */
const INJ_TIPOS = ['Muscular', 'Tendinosa', 'Ligamentosa / articular', 'Ósea', 'Contusión', 'Otra'];
const INJ_ZONAS = ['Isquiotibiales', 'Cuádriceps', 'Aductores', 'Gemelo / sóleo', 'Tobillo', 'Rodilla', 'Cadera / pubis', 'Lumbar', 'Hombro', 'Pie', 'Otra'];
const INJ_MECAN = ['Sin contacto', 'Contacto', 'Sobrecarga'];
const INJ_CTX = ['Entreno', 'Partido', 'Fuera del club'];
const TEST_FIELDS = [
  // key, label, unit, better: 1 = más es mejor, -1 = menos es mejor, 0 = neutro, decimals
  ['peso', 'Peso', 'kg', 0, 1], ['altura', 'Altura', 'cm', 0, 0], ['cmj', 'CMJ', 'cm', 1, 1], ['abk', 'Abalakov', 'cm', 1, 1],
  ['v10', '10 m', 's', -1, 2], ['v20', '20 m', 's', -1, 2], ['ift', '30-15 IFT', 'km/h', 1, 1]];
const DOW_LONG = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const imcOf = r => r && r.peso && r.altura ? r.peso / ((r.altura / 100) ** 2) : null;
const armsOf = r => r && r.cmj && r.abk ? (r.abk - r.cmj) / r.cmj : null;

function enrichModel(M, D) {
  const cfg = M.cfg, today = todaySerial();
  cfg.compMin = cfg.compMin ?? 45; cfg.missStreak = cfg.missStreak ?? 3;
  const nameOf = Object.fromEntries(M.players.map(p => [p.id, p.name]));
  // lesiones
  M.injuries = (D.injuries || []).filter(x => nameOf[x.pid] && x.date != null).map(x => {
    const open = x.alta == null || x.alta > today;
    const end = x.alta != null ? Math.min(x.alta, today) : today;
    const w = Math.floor((x.date - cfg.start) / 7) + 1;
    const pw = M.pw[nameOf[x.pid]] || [];
    const before = pw[w - 2] || null, during = pw[w - 1] || null;
    return { ...x, name: nameOf[x.pid], open, days: Math.max(0, end - x.date), prevista: x.dias ? x.date + x.dias : null, week: w,
      acwrPrev: before ? before.acwr : null, acwrWeek: during ? during.acwr : null };
  }).sort((a, b) => b.date - a.date);
  const openBy = {}; M.injuries.filter(x => x.open).forEach(x => { openBy[x.name] = x; });
  M.players.forEach(p => { p.injury = openBy[p.name] || null; p.status = p.injury ? 'Lesionado' : (p.estado === 'Lesionado' ? 'Activo' : p.estado); });
  // tests
  M.tests = (D.tests || []).filter(t => t.date != null).map(t => {
    const res = {};
    for (const [pid, r] of Object.entries(t.results || {})) { const n = nameOf[pid]; if (n) res[n] = { ...r, imc: imcOf(r), arms: armsOf(r) }; }
    return { ...t, res };
  }).sort((a, b) => a.date - b.date);
  // planificación
  M.planDocs = Object.fromEntries((D.plan || []).map(x => [x.id, x]));
  M.mdOf = date => {
    const ds = M.matches.filter(m => m.date != null).map(m => m.date);
    const prev = Math.max(-Infinity, ...ds.filter(d => d < date)), next = Math.min(Infinity, ...ds.filter(d => d >= date));
    if (next === date) return 'MD';
    if (date - prev <= 2) return 'MD+' + (date - prev);
    if (next - date <= 6) return 'MD-' + (next - date);
    if (date - prev <= 3) return 'MD+' + (date - prev);
    return '';
  };
  const byMd = {};
  M.sessions.forEach(s => { const md = s.md || M.mdOf(s.date); if (md && s.loadAvg) (byMd[md] = byMd[md] || []).push(s.loadAvg); });
  M.tplAuto = Object.fromEntries(Object.entries(byMd).map(([k, v]) => [k, Math.round(mean(v) / 10) * 10]));
  M.tpl = { ...M.tplAuto, ...(cfg.planTpl || {}) };
  if (!cfg.trainDays) {
    const cnt = [0, 0, 0, 0, 0, 0, 0], weeks = new Set();
    M.sessions.filter(s => s.tipo !== 'Partido').forEach(s => { cnt[(sdate(s.date).getUTCDay() + 6) % 7]++; weeks.add(s.week); });
    cfg.trainDays = cnt.map((c, k) => c >= Math.max(1, weeks.size * .4) ? k : -1).filter(k => k >= 0);
  }
  M.alerts = computeAlerts(M);
  return M;
}
function planWeek(M, w) {
  const cfg = M.cfg, mon = cfg.start + (w - 1) * 7, doc = M.planDocs['w' + w] || {}, tw = M.tw[w - 1];
  return Array.from({ length: 7 }, (_, k) => {
    const date = mon + k, md = M.mdOf(date);
    const ses = M.sessions.filter(s => s.date === date);
    const real = ses.length ? ses.reduce((t, s) => t + (s.loadAvg || 0), 0) : null;
    const ov = doc.targets && doc.targets[k];
    let plan = ov !== undefined && ov !== null ? ov : ((cfg.trainDays.includes(k) || md === 'MD') && md ? (M.tpl[md] ?? null) : null);
    if (ov === 0) plan = 0;
    return { k, date, md, plan, real, override: ov !== undefined && ov !== null, ses, diff: plan && real != null ? real / plan - 1 : null, det: (doc.det || {})[k] || null };
  });
}
function compSquad(M, m) {
  if (!m) return [];
  const w = m.week;
  return M.players.filter(p => p.estado !== 'Baja' && p.estado !== 'Invitado' && !p.injury).map(p => {
    const a = M.actas.filter(x => x.j === m.j && x.name === p.name);
    const min = a.reduce((t, x) => t + x.min, 0), x = (M.pw[p.name] || [])[w - 1];
    return { p, conv: a.length > 0, min, x };
  }).filter(r => r.min < M.cfg.compMin).sort((a, b) => a.min - b.min || a.p.i - b.p.i);
}
function computeAlerts(M) {
  const cfg = M.cfg, out = [];
  if (!M.sessions.length) return out;
  const w = Math.max(...M.sessions.map(s => s.week));
  const entr = M.sessions.filter(s => s.tipo !== 'Partido').slice().sort((a, b) => b.date - a.date);
  const st = Object.fromEntries(M.stats.map(s => [s.p.name, s]));
  for (const p of M.players) {
    if (p.estado === 'Baja') continue;
    const x = (M.pw[p.name] || [])[w - 1], pr = (M.pw[p.name] || [])[w - 2];
    if (p.injury) {
      const i = p.injury;
      out.push({ sev: 3, p, t: 'Lesionado', d: `${i.tipo || 'Lesión'}${i.zona ? ' · ' + i.zona : ''} · ${i.days} días` + (i.prevista ? ` · alta prevista ${ddmm(i.prevista)}` : '') });
      continue;
    }
    if (x && x.acwr != null && x.acwr > cfg.risk) out.push({ sev: 3, p, t: 'ACWR alto', d: `${fmt2(x.acwr)} esta semana` });
    else if (x && x.acwr != null && x.acwr > cfg.opt) out.push({ sev: 2, p, t: 'ACWR en precaución', d: `${fmt2(x.acwr)} esta semana` });
    if (x && pr && pr.load > 0 && x.n > 0 && x.load / pr.load - 1 > .15) out.push({ sev: 2, p, t: 'Subida de carga', d: `+${Math.round((x.load / pr.load - 1) * 100)} % respecto a la semana anterior` });
    if (x && x.mono != null && x.mono > cfg.mono) out.push({ sev: 2, p, t: 'Monotonía alta', d: `${fmt2(x.mono)} (poca variación entre días)` });
    const s = st[p.name];
    if (s && s.ya > 0 && s.toBan === 1) out.push({ sev: 2, p, t: 'A una amarilla de sanción', d: `${s.ya} amarillas acumuladas` });
    if (p.estado !== 'Invitado') {
      let miss = 0; for (const e of entr) { if (e.rpe[p.name] != null) break; miss++; }
      if (miss >= cfg.missStreak && entr.length >= cfg.missStreak) {
        const last = entr.find(e => e.rpe[p.name] != null);
        out.push({ sev: 1, p, t: 'Sin entrenar', d: `${miss} sesiones seguidas` + (last ? ` · último entreno ${ddmm(last.date)}` : '') });
      }
    }
  }
  return out.sort((a, b) => b.sev - a.sev || a.p.i - b.p.i);
}
const SEVCLS = { 3: 'z-bad', 2: 'z-warn', 1: 'z-low' };

/* ================= Alertas (panel) ================= */
function alertsPanel(M, limit) {
  const list = M.alerts, shown = limit ? list.slice(0, limit) : list;
  const w = Math.max(1, ...M.sessions.map(s => s.week));
  return h('div', { class: 'panel' }, h('h3', null, `Alertas · semana ${w}`),
    list.length ? h('div', { class: 'alerts' }, shown.map(a => h('div', null,
      h('span', { style: 'min-width:0' }, h('b', null, a.p.name), ' ', h('span', { class: 'muted' }, a.d)),
      h('span', { class: 'pill ' + SEVCLS[a.sev] }, a.t))))
      : emptyBox('shield', VL('Sin alertas esta semana', 'No alerts this week'), null, null, { small: true }),
    limit && list.length > limit ? h('div', { class: 'note' }, `Y ${list.length - limit} más.`) : null,
    h('div', { class: 'note' }, `Criterios: ACWR > ${fmt1(cfg_(M).opt)}, subida > 15 %, monotonía > ${fmt1(cfg_(M).mono)}, a 1 amarilla del ciclo, ${cfg_(M).missStreak}+ entrenos seguidos sin registrar y lesiones abiertas.`));
}
const cfg_ = M => M.cfg;
function compPanel(M, m, compact) {
  const rows = compSquad(M, m);
  return h('div', { class: 'panel' + (compact ? '' : ' section-gap') },
    h('h3', null, `Compensatorio · J${m.j} ${shortRival(m.rival)}`),
    h('div', { class: 'note', style: 'margin:0 0 8px' }, `Disponibles que jugaron menos de ${M.cfg.compMin}' (lesionados excluidos).`),
    rows.length ? h('div', { class: 'tablewrap' }, h('table', null,
      h('thead', null, h('tr', null, ['Jugador', 'Partido', 'Ses. semana', 'Carga semana', 'ACWR'].map((t, k) => h('th', { class: k === 0 ? 'l' : '' }, t)))),
      h('tbody', null, rows.map(r => h('tr', null,
        h('td', { class: 'name' }, r.p.name, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, r.p.pos)),
        h('td', null, r.conv ? r.min + "'" : h('span', { class: 'muted' }, 'No conv.')),
        h('td', null, r.x ? r.x.n : '—'), h('td', null, r.x && r.x.n ? fmt0(r.x.load) : '—'),
        h('td', null, r.x && r.x.acwr != null ? zonePill({ ...r.x.zone, t: fmt2(r.x.acwr) }) : '—'))))))
      : h('div', { class: 'muted' }, 'Todos los disponibles superaron ese tiempo.'));
}

/* ================= Planificación ================= */
function vPlan(main) {
  const M = MODEL, cfg = M.cfg;
  const cur = Math.max(1, Math.floor((todaySerial() - cfg.start) / 7) + 1);
  const maxSel = Math.max(M.maxW, cur) + 4;
  if (UI.planW == null) UI.planW = Math.min(cur, maxSel);
  const w = Math.min(Math.max(1, UI.planW), maxSel);
  const sel = h('select', { id: 'planWeek', 'aria-label': 'Semana', onchange: e => { UI.planW = +e.target.value; route(); } },
    Array.from({ length: maxSel }, (_, k) => k + 1).map(x => h('option', { value: x, selected: x === w }, `Semana ${x} · ${weekRange(x)}` + (x === cur ? ' (actual)' : ''))));
  const days = planWeek(M, w);
  const mt = M.matches.find(m => m.week === w);
  main.append(h('div', { class: 'view-head' },
    h('div', null, h('h2', null, 'Planificación semanal'), h('div', { class: 'sub' }, 'Carga objetivo del equipo por día (sRPE medio por jugador, UA) frente a la real' + (mt ? ` · J${mt.j} ${shortRival(mt.rival)}` : ''))),
    h('div', { class: 'controls' },
      h('button', { class: 'btn', type: 'button', 'aria-label': 'Semana anterior', onclick: () => { UI.planW = Math.max(1, w - 1); route(); } }, '‹'), sel,
      h('button', { class: 'btn', type: 'button', 'aria-label': 'Semana siguiente', onclick: () => { UI.planW = Math.min(maxSel, w + 1); route(); } }, '›'))));
  const tp = days.reduce((t, d) => t + (d.plan || 0), 0), tr = days.reduce((t, d) => t + (d.real || 0), 0);
  const done = days.filter(d => d.plan && d.real != null);
  main.append(h('div', { class: 'kpis' },
    kpi('Plan semana', h('span', null, fmt0(tp), h('small', null, ' UA'))), kpi('Real semana', h('span', null, fmt0(tr), h('small', null, ' UA'))),
    kpi('Cumplimiento', tp ? pct(tr / tp) : '—'), kpi('Días en rango ±15 %', done.length ? done.filter(d => Math.abs(d.diff) <= .15).length + ' / ' + done.length : '—')));
  // chart: plan (contorno) vs real (relleno), mismo eje
  const W = chartW(), H = 230, L = 46, R = 8, T = 12, B = 40;
  const max = niceMax(Math.max(1, ...days.map(d => Math.max(d.plan || 0, d.real || 0))) * 1.08);
  const iw = W - L - R, ih = H - T - B, gw = iw / 7, bw = Math.min(34, gw / 2 - 6);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Plan frente a real por día' });
  const g = s('g', { class: 'grid' });
  for (let k = 0; k <= 4; k++) { const y = T + ih - ih * k / 4; g.append(s('line', { x1: L, x2: W - R, y1: y, y2: y })); svg.append(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, fmt0(max * k / 4))); }
  svg.append(g);
  days.forEach((d, k) => {
    const cx = L + gw * k + gw / 2;
    if (d.plan) { const hgt = d.plan / max * ih; svg.append(s('rect', { x: cx - bw - 2, y: T + ih - hgt, width: bw, height: hgt, rx: 3, style: 'fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.5;stroke-dasharray:4 3' })); }
    if (d.real != null) { const hgt = d.real / max * ih; svg.append(s('rect', { x: cx + 2, y: T + ih - hgt, width: bw, height: hgt, rx: 3, class: 'bar' })); }
    const narrow = gw < 74; // en el móvil no caben día y fecha juntos: día arriba, MD (o fecha) abajo
    svg.append(s('text', { x: cx, y: H - B + 16, 'text-anchor': 'middle' }, narrow ? DOW_LONG[k].slice(0, 3) : DOW_LONG[k].slice(0, 3) + ' ' + ddmm(d.date)));
    svg.append(s('text', { x: cx, y: H - B + 30, 'text-anchor': 'middle' }, narrow ? (d.md || ddmm(d.date)) : (d.md || '')));
    const hit = s('rect', { x: L + gw * k, y: T, width: gw, height: ih, fill: 'transparent', tabindex: 0 });
    const lines = () => [d.real != null ? fmt0(d.real) + ' UA real' : 'Sin sesión', `${DOW_LONG[k]} ${ddmm(d.date)}${d.md ? ' · ' + d.md : ''}`, d.plan ? 'Plan ' + fmt0(d.plan) + ' UA' + (d.diff != null ? ` (${d.diff > 0 ? '+' : ''}${Math.round(d.diff * 100)} %)` : '') : 'Sin plan'];
    hit.addEventListener('pointermove', e => showTip(e, lines())); hit.addEventListener('focus', e => showTip(focusPt(e), lines()));
    hit.addEventListener('pointerleave', hideTip); hit.addEventListener('blur', hideTip);
    svg.append(hit);
  });
  main.append(h('div', { class: 'panel' }, h('h3', null, 'Plan frente a real'), h('div', { class: 'chart' }, svg),
    h('div', { class: 'legendrow' }, h('span', null, h('span', { class: 'sw', style: 'background:var(--accent-soft);outline:1.5px dashed var(--accent)' }), 'Planificado'), h('span', null, h('span', { class: 'sw', style: 'background:var(--bar)' }), 'Real'))));
  // tabla editable
  const edit = canEdit();
  const tb = h('tbody', null, days.map(d => h('tr', null,
    h('td', { class: 'name' }, DOW_LONG[d.k], ' ', h('span', { class: 'muted', style: 'font-weight:500' }, ddmm(d.date))),
    h('td', { class: 'l' }, d.md || '—'),
    h('td', null, edit ? h('input', { type: 'number', inputmode: 'numeric', class: 'n', id: 'pl-' + d.k, value: d.plan ?? '', placeholder: '—', 'aria-label': 'Plan ' + DOW_LONG[d.k], oninput: () => { UI.editing = true; } }) : fmt0(d.plan)),
    h('td', null, planCalcInputs(d, edit)),
    h('td', null, planRealDetail(d)),
    h('td', null, d.diff == null ? '—' : h('span', { class: 'pill ' + (Math.abs(d.diff) <= .15 ? 'z-ok' : d.diff > 0 ? 'z-warn' : 'z-low') }, (d.diff > 0 ? '+' : '') + Math.round(d.diff * 100) + ' %')),
    h('td', { class: 'l', style: 'white-space:normal;min-width:180px;color:var(--ink-2)' }, d.ses.map(x => (x.tipo === 'Partido' ? 'Partido' : x.content || x.tipo)).join(' / ')))));
  main.append(h('div', { class: 'panel section-gap' }, h('h3', null, 'Día a día'),
    h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null, ['Día', 'MD', 'Plan (UA)', LANG === 'en' ? 'Planned RPE × min' : 'RPE × min previstos', 'Real (UA)', 'Desviación', 'Sesión'].map((t, k) => h('th', { class: [0, 1, 6].includes(k) ? 'l' : '' }, t)))), tb)),
    h('div', { class: 'note' }, 'El plan sale de la plantilla del microciclo según el día respecto al partido. Puedes cambiar cualquier día solo para esta semana; deja 0 para un día de descanso. Si pones el RPE y los minutos que esperas, la carga del día se calcula sola. Desviación en verde = dentro de ±15 %.'),
    edit ? h('div', { class: 'bar-actions' },
      h('button', { class: 'btn primary', type: 'button', onclick: async e => {
        const targets = {};
        days.forEach(d => { const v = val('pl-' + d.k); const def = (cfg.trainDays.includes(d.k) || d.md === 'MD') && d.md ? (M.tpl[d.md] ?? null) : null; if (v !== def) targets[d.k] = v ?? 0; });
        e.target.disabled = true;
        try { await writeDoc('plan', 'w' + w, { targets, det: planReadDet(days) }); toast('Plan de la semana ' + w + ' guardado'); UI.editing = false; route(); } catch (err) { toast(errText(err), true); e.target.disabled = false; }
      } }, 'Guardar plan de la semana'),
      M.planDocs['w' + w] ? h('button', { class: 'btn', type: 'button', onclick: async () => { try { await deleteDoc('plan', 'w' + w); toast('Semana restablecida a la plantilla'); } catch (err) { toast(errText(err), true); } } }, 'Volver a la plantilla') : null) : null));
  // plantilla del microciclo
  const mds = ['MD+1', 'MD+2', 'MD+3', 'MD-5', 'MD-4', 'MD-3', 'MD-2', 'MD-1', 'MD'];
  main.append(h('div', { class: 'panel section-gap' }, h('h3', null, 'Plantilla del microciclo'),
    h('div', { class: 'note', style: 'margin:0 0 10px' }, 'Carga objetivo por día respecto al partido. Si no la cambias, se usa la media de tus sesiones de ese tipo.'),
    h('div', { class: 'formgrid', style: 'grid-template-columns:repeat(auto-fit,minmax(96px,1fr))' }, mds.map(md => h('label', { class: 'f' }, md,
      edit ? numIn('tpl-' + md, M.tpl[md], '', { placeholder: '—', oninput: () => { UI.editing = true; } }) : h('b', null, fmt0(M.tpl[md]))))),
    h('div', { class: 'section-gap' }, h('div', { class: 'sub', style: 'margin-bottom:6px' }, 'Días de entrenamiento habituales'),
      h('div', { class: 'controls' }, DOW_LONG.map((dname, k) => h('label', { class: 'sub', style: 'display:flex;gap:5px;align-items:center' },
        h('input', { type: 'checkbox', id: 'td-' + k, checked: cfg.trainDays.includes(k), disabled: !edit, onchange: () => { UI.editing = true; } }), dname)))),
    edit ? h('div', { class: 'bar-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: async e => {
      const planTpl = {}; mds.forEach(md => { const v = val('tpl-' + md); if (v != null) planTpl[md] = v; });
      const trainDays = DOW_LONG.map((_, k) => k).filter(k => document.getElementById('td-' + k).checked);
      const out = { ...(M.docs.config || {}), planTpl, trainDays }; delete out.id;
      e.target.disabled = true;
      try { await writeDoc('config', 'main', out); toast('Plantilla guardada'); UI.editing = false; route(); } catch (err) { toast(errText(err), true); e.target.disabled = false; }
    } }, 'Guardar plantilla')) : null));
}

/* ================= Lesiones ================= */
function vLesiones(main) {
  const M = MODEL, edit = canEdit();
  if (UI.editInj !== undefined && UI.editInj !== null) return editInjury(main, UI.editInj);
  const act = M.injuries.filter(x => x.open), tot = M.injuries.reduce((t, x) => t + x.days, 0);
  const byP = {}; M.injuries.forEach(x => { byP[x.name] = (byP[x.name] || 0) + x.days; });
  const top = Object.entries(byP).sort((a, b) => b[1] - a[1])[0];
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Lesiones y disponibilidad'), h('div', { class: 'sub' }, 'Un jugador con una lesión sin fecha de alta aparece como lesionado en toda la página.')),
    edit ? h('button', { class: 'btn primary', type: 'button', onclick: () => { UI.editInj = 'new'; UI.editing = true; route(); } }, '+ Registrar lesión') : null));
  const avail = M.players.filter(p => p.estado !== 'Baja' && p.estado !== 'Invitado');
  main.append(h('div', { class: 'kpis' },
    kpi('Disponibles', h('span', null, avail.filter(p => !p.injury).length, h('small', null, ' / ' + avail.length))), kpi('Lesiones activas', act.length),
    kpi('Lesiones temporada', M.injuries.length), kpi('Días de baja', tot), kpi('Más días de baja', top ? h('span', null, top[0], h('small', null, ' · ' + top[1] + ' d')) : '—')));
  if (act.length) main.append(h('div', { class: 'panel', style: 'margin-bottom:14px' }, h('h3', null, 'En la enfermería'),
    h('div', { class: 'alerts' }, act.map(x => h('div', null,
      h('span', null, h('b', null, x.name), ' ', h('span', { class: 'muted' }, [x.tipo, x.zona, x.mecanismo].filter(Boolean).join(' · ')), rtpPill(x)),
      h('span', null, h('span', { class: 'pill z-bad' }, x.days + ' días'), x.prevista ? h('span', { class: 'muted', style: 'margin-left:8px' }, 'alta prevista ' + ddmm(x.prevista) + (x.prevista < todaySerial() ? ' (superada)' : '')) : null,
        edit ? h('button', { class: 'btn sm', type: 'button', style: 'margin-left:8px', onclick: () => { UI.editInj = x.id; UI.editing = true; route(); } }, 'Dar de alta / editar') : null))))));
  const tb = h('tbody', null, M.injuries.map(x => h('tr', null,
    h('td', { class: 'name' }, x.name), h('td', null, ddmmyy(x.date)), h('td', { class: 'l' }, x.tipo || '—'), h('td', { class: 'l' }, x.zona || '—'),
    h('td', { class: 'l' }, x.mecanismo || '—'), h('td', { class: 'l' }, x.contexto || '—'),
    h('td', null, x.days), h('td', null, x.open ? h('span', { class: 'pill z-bad' }, 'Activa') : ddmmyy(x.alta)),
    h('td', null, x.acwrPrev != null ? zonePill({ ...zoneOf(x.acwrPrev, M.cfg), t: fmt2(x.acwrPrev) }) : '—'),
    edit ? h('td', null, h('button', { class: 'btn sm', type: 'button', onclick: () => { UI.editInj = x.id; UI.editing = true; route(); } }, 'Editar')) : null)));
  main.append(h('div', { class: 'panel' }, h('h3', null, 'Historial'),
    M.injuries.length ? h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null,
      ['Jugador', 'Inicio', 'Tipo', 'Zona', 'Mecanismo', 'Contexto', 'Días', 'Alta', 'ACWR sem. previa'].concat(edit ? [''] : []).map((t, k) => h('th', { class: [0, 2, 3, 4, 5].includes(k) ? 'l' : '' }, t)))), tb))
      : emptyBox('shield', VL('Ninguna lesión esta temporada', 'No injuries this season'), VL('Cuando registres una, aquí verás su seguimiento.', 'When you log one, its follow-up will show here.'), null, { small: true }),
    h('div', { class: 'note' }, 'ACWR de la semana anterior a la lesión: sirve para ver si las lesiones llegan tras picos de carga.')));
}
function editInjury(main, id) {
  const M = MODEL;
  const d0 = id === 'new' ? null : (M.docs.injuries || []).find(x => x.id === id);
  const doc = d0 || { pid: '', date: todaySerial(), tipo: '', zona: '', mecanismo: '', contexto: '', dias: null, alta: null, notas: '' };
  const close = () => { UI.editInj = null; UI.editing = false; route(); };
  const sel = (idd, opts, v, ph) => h('select', { class: 'f', id: idd }, h('option', { value: '' }, ph || '—'), opts.map(o => h('option', { value: o, selected: v === o }, o)));
  const psel = h('select', { class: 'f', id: 'in-pid' }, h('option', { value: '' }, 'Elige jugador'), M.players.filter(p => p.estado !== 'Baja' || p.id === doc.pid).map(p => h('option', { value: p.id, selected: p.id === doc.pid }, p.name)));
  main.append(h('div', { class: 'view-head' }, h('h2', null, d0 ? 'Editar lesión' : 'Registrar lesión')),
    h('div', { class: 'panel' }, h('div', { class: 'formgrid' },
      h('label', { class: 'f' }, 'Jugador', psel),
      h('label', { class: 'f' }, 'Fecha de la lesión', h('input', { type: 'date', id: 'in-date', value: isoOf(doc.date) })),
      h('label', { class: 'f' }, 'Tipo', sel('in-tipo', INJ_TIPOS, doc.tipo)),
      h('label', { class: 'f' }, 'Zona', sel('in-zona', INJ_ZONAS, doc.zona)),
      h('label', { class: 'f' }, 'Mecanismo', sel('in-mec', INJ_MECAN, doc.mecanismo)),
      h('label', { class: 'f' }, 'Dónde ocurrió', sel('in-ctx', INJ_CTX, doc.contexto)),
      h('label', { class: 'f' }, 'Días de baja previstos', numIn('in-dias', doc.dias, '')),
      h('label', { class: 'f' }, LANG === 'en' ? 'Reconditioning from (on the pitch, alone)' : 'Readaptación desde (en el campo, solo)', h('input', { type: 'date', id: 'in-fr', value: isoOf(doc.fr) })),
      h('label', { class: 'f' }, LANG === 'en' ? 'With the group from' : 'Con el grupo desde', h('input', { type: 'date', id: 'in-fg', value: isoOf(doc.fg) })),
      h('label', { class: 'f' }, 'Fecha de alta (vacío = sigue lesionado)', h('input', { type: 'date', id: 'in-alta', value: isoOf(doc.alta) })),
      h('label', { class: 'f wide' }, 'Notas (diagnóstico, tratamiento, readaptación…)', h('textarea', { id: 'in-notas', rows: 3 }, doc.notas || '')))));
  const saveBtn = h('button', { class: 'btn primary', type: 'button' }, 'Guardar');
  const actions = h('div', { class: 'bar-actions' }, saveBtn,
    d0 && d0.alta == null ? h('button', { class: 'btn', type: 'button', onclick: () => { $('#in-alta').value = isoOf(todaySerial()); } }, 'Alta hoy') : null,
    h('button', { class: 'btn', type: 'button', onclick: close }, 'Cancelar'));
  if (d0) actions.append(h('button', { class: 'btn danger', type: 'button', onclick: () => actions.replaceChildren(h('div', { class: 'confirm' }, '¿Borrar esta lesión?',
    h('button', { class: 'btn sm danger', type: 'button', onclick: async () => { try { await deleteDoc('injuries', d0.id); toast('Lesión borrada'); close(); } catch (e) { toast(errText(e), true); } } }, 'Sí, borrar'),
    h('button', { class: 'btn sm', type: 'button', onclick: () => route() }, 'No'))) }, 'Borrar'));
  main.append(actions);
  saveBtn.addEventListener('click', async () => {
    const out = { pid: sval('in-pid'), date: serialOf(sval('in-date')), tipo: sval('in-tipo'), zona: sval('in-zona'), mecanismo: sval('in-mec'), contexto: sval('in-ctx'),
      dias: val('in-dias'), alta: serialOf(sval('in-alta')), fr: serialOf(sval('in-fr')), fg: serialOf(sval('in-fg')), notas: $('#in-notas').value.trim() };
    if ((out.fr != null && out.fr < out.date) || (out.fg != null && out.fg < (out.fr ?? out.date))) { toast(LANG === 'en' ? 'Check the phase dates: they must follow each other' : 'Revisa las fechas de las fases: deben ir en orden', true); return; }
    if (!out.pid) { toast('Elige el jugador', true); return; }
    if (out.date == null) { toast('Pon la fecha de la lesión', true); return; }
    if (out.alta != null && out.alta < out.date) { toast('La fecha de alta no puede ser anterior a la lesión', true); return; }
    saveBtn.disabled = true;
    try { await writeDoc('injuries', d0 ? d0.id : 'i' + out.date + '-' + Math.random().toString(36).slice(2, 6), out); toast('Lesión guardada'); close(); }
    catch (e) { toast(errText(e), true); saveBtn.disabled = false; }
  });
}

/* ================= Tests físicos ================= */
function fmtT(v, dec) { return v == null ? '—' : v.toLocaleString(LOC, { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
function deltaEl(cur, prev, better, dec) {
  if (cur == null || prev == null) return null;
  const d = cur - prev; if (Math.abs(d) < 1e-9) return h('span', { class: 'muted', style: 'font-size:.75rem;margin-left:4px' }, '=');
  const good = better === 0 ? null : (d * better > 0);
  return h('span', { style: `font-size:.75rem;margin-left:4px;font-weight:700;color:${good == null ? 'var(--ink-3)' : good ? 'var(--z-ok)' : 'var(--z-bad)'}` }, (d > 0 ? '▲' : '▼') + fmtT(Math.abs(d), dec));
}
function vTests(main) {
  const M = MODEL, edit = canEdit();
  if (UI.editTest) return editTest(main, UI.editTest);
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, 'Tests físicos'), h('div', { class: 'sub' }, 'Peso, altura, IMC, CMJ, Abalakov, velocidad 10 y 20 m y 30-15 IFT (VIFT)')),
    edit ? h('button', { class: 'btn primary', type: 'button', onclick: () => { UI.editTest = 'new'; UI.editing = true; route(); } }, '+ Nueva batería') : null));
  if (!M.tests.length) { main.append(emptyBox('stopwatch', VL('Todavía no hay tests', 'No tests yet'), VL('Registra peso, saltos, velocidad y 30-15 IFT para ver cómo evoluciona cada jugador.', 'Log weight, jumps, speed and 30-15 IFT to track how each player progresses.'), edit ? h('button', { class: 'btn primary', type: 'button', onclick: () => { UI.editTest = 'new'; UI.editing = true; route(); } }, VL('Registrar el primer test', 'Log the first test')) : null, { panel: true })); return; }
  if (!UI.testId || !M.tests.find(t => t.id === UI.testId)) UI.testId = M.tests[M.tests.length - 1].id;
  const ti = M.tests.findIndex(t => t.id === UI.testId), t = M.tests[ti], prevT = M.tests[ti - 1] || null;
  main.append(h('div', { class: 'chips', role: 'group', 'aria-label': 'Baterías' }, M.tests.map(x => h('button', { class: 'chip', type: 'button', 'aria-pressed': x.id === t.id ? 'true' : 'false', onclick: () => { UI.testId = x.id; route(); } },
    h('span', { class: 'j' }, ddmmyy(x.date)), h('span', { class: 'sc', style: 'font-size:.85rem' }, x.nombre || 'Batería'), h('span', { class: 'bar' })))));
  const cols = [...TEST_FIELDS.slice(0, 2), ['imc', 'IMC', '', 0, 1], ...TEST_FIELDS.slice(2, 4), ['arms', 'Uso brazos', '%', 1, 0], ...TEST_FIELDS.slice(4)];
  const names = M.players.filter(p => t.res[p.name]).map(p => p.name);
  const best = {};
  cols.forEach(([k, , , b]) => { const vs = names.map(n => t.res[n][k]).filter(v => v != null); if (vs.length && b) best[k] = b > 0 ? Math.max(...vs) : Math.min(...vs); });
  const fmtC = (k, v, dec) => k === 'arms' ? (v == null ? '—' : Math.round(v * 100) + '%') : fmtT(v, dec);
  const tb = h('tbody', null, names.map(n => {
    const p = M.players.find(x => x.name === n), r = t.res[n], pr = prevT && prevT.res[n];
    return h('tr', null, h('td', { class: 'name' }, n, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, p.pos)),
      cols.map(([k, , , b, dec]) => h('td', { style: best[k] != null && r[k] === best[k] ? 'font-weight:800;color:var(--accent)' : '' }, fmtC(k, r[k], dec), k !== 'arms' ? deltaEl(r[k], pr && pr[k], b, dec) : null)));
  }));
  const meanRow = (label, list) => h('tr', { style: 'background:var(--line-2)' }, h('td', { class: 'name' }, label),
    cols.map(([k, , , , dec]) => { const vs = list.map(n => t.res[n][k]).filter(v => v != null); return h('td', null, vs.length ? fmtC(k, mean(vs), dec) : '—'); }));
  const lines = ['POR', 'DF', 'MC', 'DL'].map(l => [l, names.filter(n => (M.players.find(p => p.name === n) || {}).line === l)]).filter(([, l]) => l.length);
  main.append(h('div', { class: 'panel section-gap' },
    h('h3', null, (t.nombre ? t.nombre + ' · ' : '') + ddmmyy(t.date) + (prevT ? ` · comparado con ${ddmmyy(prevT.date)}` : '')),
    h('div', { class: 'tablewrap' }, h('table', null,
      h('thead', null, h('tr', null, h('th', null, 'Jugador'), cols.map(([, l, u]) => h('th', null, l + (u && u !== '%' ? ` (${u})` : ''))))),
      tb, h('tfoot', null, meanRow('Media equipo', names), lines.map(([l, list]) => meanRow('Media ' + l, list))))),
    h('div', { class: 'note' }, 'En azul, el mejor valor del equipo. ▲▼ = cambio respecto a la batería anterior (verde si mejora; en velocidad, bajar el tiempo es mejorar). Uso de brazos = (Abalakov − CMJ) / CMJ.'),
    edit ? h('div', { class: 'bar-actions' }, h('button', { class: 'btn', type: 'button', onclick: () => { UI.editTest = t.id; UI.editing = true; route(); } }, 'Editar esta batería')) : null));
}
function editTest(main, id) {
  const M = MODEL;
  const d0 = id === 'new' ? null : (M.docs.tests || []).find(x => x.id === id);
  const doc = d0 || { date: todaySerial(), nombre: '', results: {} };
  const close = () => { UI.editTest = null; UI.editing = false; route(); };
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, d0 ? 'Editar batería' : 'Nueva batería de tests'), h('div', { class: 'sub' }, 'Deja vacío lo que no se haya medido. El IMC se calcula solo.'))),
    h('div', { class: 'panel' }, h('div', { class: 'formgrid' },
      h('label', { class: 'f' }, 'Fecha', h('input', { type: 'date', id: 't-date', value: isoOf(doc.date) })),
      h('label', { class: 'f' }, 'Nombre (opcional)', h('input', { type: 'text', id: 't-name', value: doc.nombre || '', placeholder: 'Pretemporada, Test 2…' })))));
  const plist = M.players.filter(p => p.estado !== 'Baja' || (doc.results || {})[p.id]);
  const tb = h('tbody', null, plist.map(p => {
    const r = (doc.results || {})[p.id] || {};
    const imcEl = h('td', { class: 'muted' }, imcOf(r) ? fmt1(imcOf(r)) : '');
    const row = h('tr', null, h('td', { class: 'name' }, p.name, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, p.pos)),
      TEST_FIELDS.slice(0, 2).map(([k]) => h('td', null, numIn('t-' + p.id + '-' + k, r[k], 'n', { step: 'any', 'aria-label': k + ' ' + p.name }))), imcEl,
      TEST_FIELDS.slice(2).map(([k]) => h('td', null, numIn('t-' + p.id + '-' + k, r[k], 'n', { step: 'any', 'aria-label': k + ' ' + p.name }))));
    row.addEventListener('input', () => { const v = imcOf({ peso: val('t-' + p.id + '-peso'), altura: val('t-' + p.id + '-altura') }); imcEl.textContent = v ? fmt1(v) : ''; });
    return row;
  }));
  main.append(h('div', { class: 'panel section-gap' }, h('div', { class: 'tablewrap' }, h('table', null,
    h('thead', null, h('tr', null, h('th', null, 'Jugador'), ['Peso (kg)', 'Altura (cm)', 'IMC', 'CMJ (cm)', 'Abalakov (cm)', '10 m (s)', '20 m (s)', 'VIFT (km/h)'].map(t => h('th', null, t)))), tb))));
  const saveBtn = h('button', { class: 'btn primary', type: 'button' }, 'Guardar batería');
  const actions = h('div', { class: 'bar-actions' }, saveBtn, h('button', { class: 'btn', type: 'button', onclick: close }, 'Cancelar'));
  if (d0) actions.append(h('button', { class: 'btn danger', type: 'button', onclick: () => actions.replaceChildren(h('div', { class: 'confirm' }, '¿Borrar esta batería entera?',
    h('button', { class: 'btn sm danger', type: 'button', onclick: async () => { try { await deleteDoc('tests', d0.id); toast('Batería borrada'); UI.testId = null; close(); } catch (e) { toast(errText(e), true); } } }, 'Sí, borrar'),
    h('button', { class: 'btn sm', type: 'button', onclick: () => route() }, 'No'))) }, 'Borrar batería'));
  main.append(actions);
  saveBtn.addEventListener('click', async () => {
    const date = serialOf(sval('t-date')); if (date == null) { toast('Pon la fecha', true); return; }
    const results = {};
    for (const p of plist) { const r = {}; TEST_FIELDS.forEach(([k]) => { const v = val('t-' + p.id + '-' + k); if (v != null) r[k] = v; }); if (Object.keys(r).length) results[p.id] = r; }
    for (const [pid, r] of Object.entries(doc.results || {})) if (!plist.some(p => p.id === pid)) results[pid] = r;
    if (!Object.keys(results).length) { toast('Escribe al menos un resultado', true); return; }
    const tid = d0 ? d0.id : 't' + date + '-' + Math.random().toString(36).slice(2, 6);
    saveBtn.disabled = true;
    try { await writeDoc('tests', tid, { date, nombre: sval('t-name'), results }); toast('Batería guardada'); UI.testId = tid; close(); }
    catch (e) { toast(errText(e), true); saveBtn.disabled = false; }
  });
}
function playerExtras(M, p) {
  const inj = M.injuries.filter(x => x.name === p.name);
  const tests = M.tests.filter(t => t.res[p.name]);
  const cols = [...TEST_FIELDS.slice(0, 2), ['imc', 'IMC', '', 0, 1], ...TEST_FIELDS.slice(2)];
  return h('div', { class: 'grid g2 section-gap' },
    h('div', { class: 'panel' }, h('h3', null, 'Tests físicos'),
      tests.length ? h('div', { class: 'tablewrap' }, h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Fecha'), cols.map(([, l]) => h('th', null, l)))),
        h('tbody', null, tests.map((t, k) => { const r = t.res[p.name], pr = k ? tests[k - 1].res[p.name] : null;
          return h('tr', null, h('td', null, ddmmyy(t.date)), cols.map(([key, , , b, dec]) => h('td', null, fmtT(r[key], dec), deltaEl(r[key], pr && pr[key], b, dec)))); }))))
        : emptyBox('stopwatch', VL('Sin tests todavía', 'No tests yet'), null, null, { small: true })),
    h('div', { class: 'panel' }, h('h3', null, 'Lesiones'),
      inj.length ? h('div', { class: 'alerts' }, inj.map(x => h('div', null,
        h('span', null, h('b', null, ddmmyy(x.date)), ' ', h('span', { class: 'muted' }, [x.tipo, x.zona].filter(Boolean).join(' · '))),
        h('span', { class: 'pill ' + (x.open ? 'z-bad' : 'z-none') }, x.open ? 'Activa · ' + x.days + ' d' : x.days + ' días'))))
        : emptyBox('shield', VL('Sin lesiones esta temporada', 'No injuries this season'), null, null, { small: true })));
}

/* ================= export/import extra ================= */
function extraSheets(M, wb) {
  const nameOf = Object.fromEntries(M.players.map(p => [p.id, p.name]));
  const inj = [['Jugador', 'Inicio', 'Tipo', 'Zona', 'Mecanismo', 'Contexto', 'Días previstos', 'Alta', 'Notas']];
  (M.docs.injuries || []).forEach(x => { if (nameOf[x.pid]) inj.push([nameOf[x.pid], x.date, x.tipo || null, x.zona || null, x.mecanismo || null, x.contexto || null, x.dias ?? null, x.alta ?? null, x.notas || null]); });
  const ws1 = XLSX.utils.aoa_to_sheet([[], [], [], ...inj]);
  for (let r = 4; r < 3 + inj.length; r++) for (const c of [1, 7]) { const a = XLSX.utils.encode_cell({ r, c }); if (ws1[a] && typeof ws1[a].v === 'number') ws1[a].z = 'dd/mm/yyyy'; }
  XLSX.utils.book_append_sheet(wb, ws1, 'LESIONES');
  const ts = [['Fecha', 'Nombre', 'Jugador', 'Peso', 'Altura', 'CMJ', 'Abalakov', '10 m', '20 m', 'VIFT']];
  (M.docs.tests || []).slice().sort((a, b) => a.date - b.date).forEach(t => Object.entries(t.results || {}).forEach(([pid, r]) => {
    if (nameOf[pid]) ts.push([t.date, t.nombre || null, nameOf[pid], r.peso ?? null, r.altura ?? null, r.cmj ?? null, r.abk ?? null, r.v10 ?? null, r.v20 ?? null, r.ift ?? null]);
  }));
  const ws2 = XLSX.utils.aoa_to_sheet([[], [], [], ...ts]);
  for (let r = 4; r < 3 + ts.length; r++) { const a = XLSX.utils.encode_cell({ r, c: 0 }); if (ws2[a]) ws2[a].z = 'dd/mm/yyyy'; }
  XLSX.utils.book_append_sheet(wb, ws2, 'TESTS');
}
function extraFromWorkbook(wb, D, CR, lastRow) {
  const pid = Object.fromEntries(D.players.map(p => [p.name, p.id]));
  if (wb.Sheets.LESIONES) {
    D.injuries = [];
    for (let r = 4; r <= lastRow('LESIONES'); r++) {
      const id = pid[str(CR('LESIONES', r, 0))], date = toSerial(CR('LESIONES', r, 1)); if (!id || date == null) continue;
      D.injuries.push({ id: 'i' + date + '-' + r, pid: id, date, tipo: str(CR('LESIONES', r, 2)), zona: str(CR('LESIONES', r, 3)), mecanismo: str(CR('LESIONES', r, 4)),
        contexto: str(CR('LESIONES', r, 5)), dias: num(CR('LESIONES', r, 6)), alta: toSerial(CR('LESIONES', r, 7)), notas: str(CR('LESIONES', r, 8)) });
    }
  }
  if (wb.Sheets.TESTS) {
    const by = {};
    for (let r = 4; r <= lastRow('TESTS'); r++) {
      const date = toSerial(CR('TESTS', r, 0)), id = pid[str(CR('TESTS', r, 2))]; if (date == null || !id) continue;
      const nm = str(CR('TESTS', r, 1)), key = date + '|' + nm;
      const t = by[key] = by[key] || { id: 't' + date + '-' + Object.keys(by).length, date, nombre: nm, results: {} };
      const rr = {}; ['peso', 'altura', 'cmj', 'abk', 'v10', 'v20', 'ift'].forEach((k, c) => { const v = num(CR('TESTS', r, 3 + c)); if (v != null) rr[k] = v; });
      t.results[id] = rr;
    }
    D.tests = Object.values(by);
  }
}


/* ================= mejoras 2: bienestar, ausencias, minutos, convocatoria, informe ================= */
const WELL_ITEMS = [['sueno', 'Sueño'], ['fatiga', 'Fatiga'], ['estres', 'Estrés'], ['dolor', 'Dolor musc.']];
const AUS_REASONS = ['Lesión', 'Enfermedad', 'Estudios', 'Trabajo', 'Motivo personal', 'Sin justificar'];
const hooperOf = w => w && WELL_ITEMS.every(([k]) => w[k] != null) ? WELL_ITEMS.reduce((t, [k]) => t + w[k], 0) : null;
const injuredOn = (M, name, d) => M.injuries.find(x => x.name === name && x.date <= d && (x.alta == null || x.alta > d)) || null;
function pref(k, def) { try { const v = localStorage.getItem('myteam-' + k); return v == null ? def : v === '1'; } catch (_) { return def; } }
function setPref(k, v) { try { localStorage.setItem('myteam-' + k, v ? '1' : '0'); } catch (_) {} }

function enrichModel2(M) {
  const cfg = M.cfg;
  cfg.hooper = cfg.hooper ?? 18;
  const nameOf = Object.fromEntries(M.players.map(p => [p.id, p.name]));
  M.wellBy = {}; // name -> [{date, h, items}]
  M.ausBy = {};  // name -> [{date, reason}]
  for (const s of M.sessions) {
    s.well = {}; s.aus = {};
    for (const [pid, w] of Object.entries(s.doc.well || {})) {
      const n = nameOf[pid]; if (!n) continue;
      const hv = hooperOf(w); s.well[n] = { ...w, h: hv };
      if (hv != null) (M.wellBy[n] = M.wellBy[n] || []).push({ date: s.date, h: hv, w, week: s.week });
    }
    for (const p of M.players) {
      if (s.rpe[p.name] != null || s.tipo === 'Partido') continue;
      let r = (s.doc.aus || {})[p.id] || '';
      if (!r && injuredOn(M, p.name, s.date)) r = 'Lesión';
      if (r) { s.aus[p.name] = r; (M.ausBy[p.name] = M.ausBy[p.name] || []).push({ date: s.date, reason: r }); }
    }
    const hs = Object.values(s.well).map(x => x.h).filter(v => v != null);
    s.hooperAvg = mean(hs);
  }
  for (const p of M.players) for (const x of (M.pw[p.name] || [])) {
    const hs = (M.wellBy[p.name] || []).filter(e => e.week === x.w).map(e => e.h); x.hooper = mean(hs);
  }
  M.tw.forEach(x => { x.hooper = mean(M.sessions.filter(s => s.week === x.w && s.hooperAvg != null).map(s => s.hooperAvg)); });
  // stats: ausencias
  const entr = M.sessions.filter(s => s.tipo !== 'Partido');
  M.stats.forEach(st => {
    const n = st.p.name, missed = entr.filter(s => s.rpe[n] == null);
    st.ausJ = missed.filter(s => s.aus[n] && s.aus[n] !== 'Sin justificar').length;
    st.ausI = missed.filter(s => s.aus[n] === 'Sin justificar').length;
    st.ausN = missed.filter(s => !s.aus[n]).length;
    const wl = M.wellBy[n] || []; st.hooperLast = wl.length ? wl[wl.length - 1] : null;
    // minutos por demarcación (titular)
    st.dems = {}; M.actas.filter(a => a.name === n && a.tit).forEach(a => { const d = a.dem || st.p.pos || '?'; st.dems[d] = (st.dems[d] || 0) + 1; });
    const A = M.actas.filter(a => a.name === n);
    st.minTit = A.filter(a => a.tit).reduce((t, a) => t + (a.stints[0] ? a.stints[0][1] - a.stints[0][0] : 0), 0);
    st.minSub = st.min - st.minTit;
  });
  // sanciones: tras el partido j, roja => sancionado en j+1; alcanzar múltiplo del ciclo => sancionado en j+1
  M.suspended = {}; // j -> Set(names)
  const cum = {};
  M.matches.filter(m => m.played).forEach(m => {
    const next = M.matches.find(x => x.j > m.j); if (!next) return;
    M.actas.filter(a => a.j === m.j).forEach(a => {
      const before = cum[a.name] || 0, after = before + (a.ya || 0); cum[a.name] = after;
      if (a.rc || Math.floor(after / cfg.cycle) > Math.floor(before / cfg.cycle)) (M.suspended[next.j] = M.suspended[next.j] || new Set()).add(a.name);
    });
  });
  // alertas extra
  const extra = [];
  for (const p of M.players) {
    if (p.estado === 'Baja' || p.injury) continue;
    const wl = M.wellBy[p.name] || [];
    const last = wl[wl.length - 1], prev = wl[wl.length - 2];
    const lastSes = M.sessions.length ? M.sessions[M.sessions.length - 1].date : 0;
    if (last && lastSes - last.date <= 7) {
      if (last.h >= cfg.hooper && prev && prev.h >= cfg.hooper) extra.push({ sev: 3, p, t: 'Bienestar bajo', d: `Hooper ${last.h} y ${prev.h} en las dos últimas tomas` });
      else if (last.h >= cfg.hooper) extra.push({ sev: 2, p, t: 'Bienestar bajo', d: `Hooper ${last.h} el ${ddmm(last.date)}` });
      const bad = WELL_ITEMS.filter(([k]) => last.w[k] >= 6);
      if (bad.length) extra.push({ sev: 2, p, t: 'Ítem de bienestar alto', d: bad.map(([k, l]) => `${l} ${last.w[k]}/7`).join(', ') + ` (${ddmm(last.date)})` });
    }
    const recent = entr.filter(s => s.date > lastSes - 28 && s.aus[p.name] === 'Sin justificar').length;
    if (recent >= 2) extra.push({ sev: 2, p, t: 'Faltas sin justificar', d: `${recent} en las últimas 4 semanas` });
  }
  // la alerta "sin entrenar" solo cuenta faltas no justificadas
  M.alerts = M.alerts.filter(a => a.t !== 'Sin entrenar');
  const ents = entr.slice().sort((a, b) => b.date - a.date);
  for (const p of M.players) {
    if (p.estado === 'Baja' || p.estado === 'Invitado' || p.injury) continue;
    let miss = 0; for (const e of ents) { if (e.rpe[p.name] != null) break; if (e.aus[p.name] && e.aus[p.name] !== 'Sin justificar') continue; miss++; }
    if (miss >= cfg.missStreak) {
      const lastE = ents.find(e => e.rpe[p.name] != null);
      extra.push({ sev: 1, p, t: 'Sin entrenar', d: `${miss} sesiones sin registrar ni justificar` + (lastE ? ` · último entreno ${ddmm(lastE.date)}` : '') });
    }
  }
  M.alerts = M.alerts.concat(extra).sort((a, b) => b.sev - a.sev || a.p.i - b.p.i);
  return M;
}

/* ---- gráfico de línea simple (un eje) ---- */
function lineChart(data, { min, max, height = 170, yTitle = '', tipLines, band } = {}) {
  const W = chartW(), H = height, L = 46, R = 8, T = 10, B = 26;
  const iw = W - L - R, ih = H - T - B, step = iw / Math.max(1, data.length);
  const Y = v => T + ih - (v - min) / (max - min) * ih, X = k => L + step * (k + .5);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': yTitle });
  if (band) svg.append(s('rect', { x: L, width: iw, y: Y(max), height: Y(band) - Y(max), style: 'fill:var(--z-bad-bg)' }));
  const g = s('g', { class: 'grid' });
  for (let k = 0; k <= 4; k++) { const v = min + (max - min) * k / 4, y = Y(v); g.append(s('line', { x1: L, x2: W - R, y1: y, y2: y })); svg.append(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, fmt0(v))); }
  svg.append(g);
  let d = '', open = false;
  data.forEach((p, k) => { if (p.v == null) { open = false; return; } d += (open ? 'L' : 'M') + X(k) + ',' + Y(p.v) + ' '; open = true; });
  svg.append(s('path', { d, class: 'mline' }));
  const every = Math.ceil(data.length / 12);
  const cross = s('line', { y1: T, y2: T + ih, stroke: 'var(--ink-3)', 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' }); svg.append(cross);
  data.forEach((p, k) => {
    if (p.v != null) svg.append(s('circle', { cx: X(k), cy: Y(p.v), r: 4, class: 'dot' }));
    if (k % every === 0) svg.append(s('text', { x: X(k), y: H - 8, 'text-anchor': 'middle' }, p.label));
    const hit = s('rect', { x: L + step * k, y: T, width: step, height: ih, fill: 'transparent', tabindex: 0 });
    const on = e => { cross.setAttribute('x1', X(k)); cross.setAttribute('x2', X(k)); cross.setAttribute('visibility', 'visible'); showTip(e, tipLines(p)); };
    const off = () => { cross.setAttribute('visibility', 'hidden'); hideTip(); };
    hit.addEventListener('pointermove', on); hit.addEventListener('focus', e => on(focusPt(e))); hit.addEventListener('pointerleave', off); hit.addEventListener('blur', off);
    svg.append(hit);
  });
  return h('div', { class: 'chart' }, svg);
}
function wellnessPanel(M, p) {
  const wl = (M.wellBy[p.name] || []).slice(-30);
  return h('div', { class: 'panel section-gap' }, h('h3', null, 'Bienestar (índice de Hooper)'),
    wl.length ? lineChart(wl.map(e => ({ label: ddmm(e.date), v: e.h, e })), { min: 4, max: 28, band: M.cfg.hooper, yTitle: 'Hooper',
      tipLines: d => ['Hooper ' + d.v, ddmmyy(d.e.date), WELL_ITEMS.map(([k, l]) => `${l} ${d.e.w[k]}`).join(' · ')] })
      : emptyBox('pulse', VL('Sin cuestionarios de bienestar', 'No wellness questionnaires'), VL('Los jugadores pueden enviarlo desde su móvil antes de entrenar.', 'Players can send it from their phone before training.'), null, { small: true }),
    h('div', { class: 'note' }, `Suma de sueño, fatiga, estrés y dolor muscular (1 = muy bien, 7 = muy mal; total 4–28). Zona roja: ${M.cfg.hooper} o más.`));
}

/* ---- reparto de minutos ---- */
function minutesPanel(M) {
  const rows = M.stats.filter(s => s.p.estado !== 'Baja' && (s.conv || s.p.estado !== 'Invitado')).sort((a, b) => b.min - a.min);
  const max = Math.max(1, M.minPos);
  const W = chartW(), rowH = 22, L = 120, R = 70, T = 8, H = T + rows.length * rowH + 22, iw = W - L - R;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Minutos por jugador' });
  [0, .25, .5, .75, 1].forEach(f => { const x = L + iw * f; svg.append(s('line', { x1: x, x2: x, y1: T, y2: H - 18, style: 'stroke:var(--line)' })); svg.append(s('text', { x, y: H - 4, 'text-anchor': 'middle' }, Math.round(f * 100) + '%')); });
  rows.forEach((st, k) => {
    const y = T + k * rowH, wt = st.minTit / max * iw, ws = Math.max(0, st.minSub) / max * iw;
    svg.append(s('text', { x: L - 8, y: y + 15, 'text-anchor': 'end', style: 'fill:var(--ink);font-weight:600' }, st.p.name));
    if (wt > 0) svg.append(s('rect', { x: L, y: y + 4, width: wt, height: rowH - 8, rx: 2, style: 'fill:var(--bar)' }));
    if (ws > 0) svg.append(s('rect', { x: L + wt + (wt > 0 ? 2 : 0), y: y + 4, width: Math.max(1, ws - (wt > 0 ? 2 : 0)), height: rowH - 8, rx: 2, style: 'fill:var(--z-ok)' }));
    svg.append(s('text', { x: L + wt + ws + 6, y: y + 15 }, st.min + "' · " + pct(st.pctMin)));
    const hit = s('rect', { x: 0, y, width: W, height: rowH, fill: 'transparent', tabindex: 0 });
    const lines = () => [st.min + ' min (' + pct(st.pctMin) + ')', st.p.name, `Titular ${st.minTit}' · desde el banquillo ${Math.max(0, st.minSub)}'`, Object.entries(st.dems).map(([d, n]) => d + ' ×' + n).join(', ') || 'Sin titularidades'];
    hit.addEventListener('pointermove', e => showTip(e, lines())); hit.addEventListener('focus', e => showTip(focusPt(e), lines()));
    hit.addEventListener('pointerleave', hideTip); hit.addEventListener('blur', hideTip);
    svg.append(hit);
  });
  const demTable = h('table', null, h('thead', null, h('tr', null, h('th', null, 'Jugador'), posList().map(p => h('th', null, p)))),
    h('tbody', null, rows.filter(st => Object.keys(st.dems).length).map(st => h('tr', null, h('td', { class: 'name' }, st.p.name),
      posList().map(p => h('td', { style: st.dems[p] ? 'font-weight:700;color:var(--accent)' : '' }, st.dems[p] || '·'))))));
  return h('div', { class: 'grid g2', style: 'margin-bottom:14px' },
    h('div', { class: 'panel' }, h('h3', null, 'Reparto de minutos'),
      h('div', { class: 'sub', style: 'margin-bottom:6px' }, `% sobre ${M.minPos} minutos posibles`), h('div', { class: 'chart' }, svg),
      h('div', { class: 'legendrow' }, h('span', null, h('span', { class: 'sw', style: 'background:var(--bar)' }), 'como titular'), h('span', null, h('span', { class: 'sw', style: 'background:var(--z-ok)' }), 'desde el banquillo'))),
    h('div', { class: 'panel' }, h('h3', null, 'Titularidades por demarcación'), h('div', { class: 'tablewrap' }, demTable),
      h('div', { class: 'note' }, 'Según la demarcación del acta de cada partido.')));
}

/* ---- ayudante de convocatoria ---- */
function convocaView(main, j) {
  const M = MODEL, cfg = M.cfg;
  const d0 = (M.docs.matches || []).find(x => x.j === j) || { id: 'j' + pad2(j), j, acta: [] };
  const m = M.matches.find(x => x.j === j) || { j, date: null, rival: d0.rival || '' };
  const date = m.date ?? todaySerial();
  const susp = M.suspended[j] || new Set();
  const inActa = new Set((d0.acta || []).map(a => a.pid));
  const cw = Math.max(1, Math.floor((date - cfg.start) / 7) + 1);
  const lastPlayed = M.played.filter(x => x.j < j).slice(-1)[0];
  const close = () => { UI.convoca = null; UI.editing = false; UI.j = j; route(); };
  const rows = M.players.filter(p => p.estado !== 'Baja').map(p => {
    const inj = injuredOn(M, p.name, date), st = M.stats.find(x => x.p.name === p.name);
    const pw = M.pw[p.name] || [], x = pw[Math.min(cw, pw.length) - 1] || null;
    const status = inj ? 'Lesionado' : susp.has(p.name) ? 'Sancionado' : 'Disponible';
    const lastMin = lastPlayed ? M.actas.filter(a => a.j === lastPlayed.j && a.name === p.name).reduce((t, a) => t + a.min, 0) : null;
    return { p, inj, status, st, x, lastMin };
  });
  const order = { POR: 0, DF: 1, MC: 2, DL: 3, '': 4 };
  rows.sort((a, b) => (order[a.p.line] ?? 4) - (order[b.p.line] ?? 4) || a.p.i - b.p.i);
  const counter = h('span', { class: 'info' });
  const recount = () => { const n = $$('input[data-conv]').filter(i => i.checked).length; counter.textContent = n + ' convocados'; };
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, `Convocatoria · J${j}${m.rival ? ' ' + m.rival : ''}`),
    h('div', { class: 'sub' }, (m.date != null ? dow(m.date) + ' ' + ddmmyy(m.date) + ' · ' : 'Sin fecha: pon la fecha del partido para ver lesiones y carga de esa semana · ') + 'Marca a los convocados. Al guardar se crea el acta con ellos.'))));
  const tb = h('tbody', null, rows.map(r => {
    const dis = r.status !== 'Disponible';
    const pill = h('span', { class: 'pill ' + (r.status === 'Disponible' ? 'z-ok' : r.status === 'Lesionado' ? 'z-bad' : 'z-warn') }, r.status);
    const cb = h('input', { type: 'checkbox', 'data-conv': r.p.id, checked: inActa.size ? inActa.has(r.p.id) : false, 'aria-label': 'Convocar ' + r.p.name, onchange: recount });
    const hl = r.st.hooperLast;
    return h('tr', { class: dis ? 'off' : '' },
      h('td', { class: 'name keep' }, h('label', { style: 'display:flex;gap:8px;align-items:center' }, cb, r.p.name, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, r.p.pos || r.p.estado))),
      h('td', { class: 'l keep' }, pill, r.inj ? h('span', { class: 'muted', style: 'margin-left:6px' }, r.inj.zona || r.inj.tipo || '') : null),
      h('td', null, r.x && r.x.acwr != null ? zonePill({ ...r.x.zone, t: fmt2(r.x.acwr) }) : '—'),
      h('td', null, r.x ? r.x.n : '—'),
      h('td', null, hl ? h('span', { style: hl.h >= cfg.hooper ? 'color:var(--z-bad);font-weight:700' : '' }, hl.h, h('span', { class: 'muted' }, ' · ' + ddmm(hl.date))) : '—'),
      h('td', null, r.st.min + "'"), h('td', null, pct(r.st.pctMin)),
      h('td', null, r.lastMin == null ? '—' : r.lastMin + "'"),
      h('td', null, r.st.ya ? r.st.ya + (r.st.toBan === 1 ? ' ⚠' : '') : '·'));
  }));
  main.append(h('div', { class: 'panel' },
    h('div', { class: 'controls', style: 'justify-content:space-between;margin-bottom:10px' }, h('h3', { style: 'margin:0' }, 'Plantilla'),
      h('div', { class: 'controls' }, counter,
        h('button', { class: 'btn sm', type: 'button', onclick: () => { rows.forEach(r => { const i = document.querySelector(`input[data-conv="${r.p.id}"]`); i.checked = r.status === 'Disponible' && r.p.estado !== 'Invitado'; }); recount(); } }, 'Marcar disponibles'),
        h('button', { class: 'btn sm', type: 'button', onclick: () => { $$('input[data-conv]').forEach(i => { i.checked = false; }); recount(); } }, 'Desmarcar todo'))),
    h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null,
      ['Jugador', 'Estado', `ACWR S${cw}`, 'Ses. sem.', 'Hooper', 'Min. temp.', '% min', lastPlayed ? `Min. J${lastPlayed.j}` : 'Últ. partido', 'Amar.'].map((t, k) => h('th', { class: k < 2 ? 'l' : '' }, t)))), tb)),
    h('div', { class: 'note' }, `Sancionado: roja o ciclo de ${cfg.cycle} amarillas cumplido en la jornada anterior (según las actas). ⚠ = a una amarilla del ciclo.`)));
  recount();
  main.append(convocaSharePanel(M, j));
  const saveBtn = h('button', { class: 'btn primary', type: 'button' }, 'Guardar convocatoria');
  main.append(h('div', { class: 'bar-actions' }, saveBtn, h('button', { class: 'btn', type: 'button', onclick: close }, 'Cancelar')));
  saveBtn.addEventListener('click', async () => {
    const sel = $$('input[data-conv]').filter(i => i.checked).map(i => i.dataset.conv);
    if (!sel.length) { toast('Marca al menos un jugador', true); return; }
    const old = Object.fromEntries((d0.acta || []).map(a => [a.pid, a]));
    const acta = sel.map(pid => old[pid] || { pid, tit: false, e: null, s: null, re: null, rs: null, goals: 0, ast: 0, ya: 0, rc: 0, gc: 0, val: null, notes: '', dem: '' });
    const { id, ...body } = d0;
    saveBtn.disabled = true;
    try { await writeDoc('matches', d0.id, { ...body, j, acta }); toast(`Convocatoria guardada: ${sel.length} jugadores`); close(); }
    catch (e) { toast(errText(e), true); saveBtn.disabled = false; }
  });
}

