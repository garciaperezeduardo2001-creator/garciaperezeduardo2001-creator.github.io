/* ==F32-START== */

/* ================= Evaluación física: batería, baremos por edad, evolución, informe PDF y aviso de carga ================= */
const EV = (es, en) => LANG === 'en' ? en : es;
const EV_BASE = TEST_FIELDS.slice();          // peso, altura, CMJ, Abalakov, 10 m, 20 m, 30-15 IFT
const EV_EXTRA = {
  v30: ['v30', '30 m', 's', -1, 2],
  cod505: ['cod505', '505 (COD)', 's', -1, 2],
  yoyo: ['yoyo', 'Yo-Yo IR1', 'm', 1, 0],
};
const EV_AEROBIC = ['ift', 'yoyo'];
const EV_MOMENTS = [['pre', 'Inicio de pretemporada', 'Start of pre-season'], ['mid', 'Mitad de temporada', 'Mid-season'], ['end', 'Final de temporada', 'End of season'], ['otro', 'Otro momento', 'Other']];
const EV_GROUPS = [['U12', 'Alevín o menor', 'U12', 11], ['U14', 'Infantil', 'U14', 13], ['U16', 'Cadete', 'U16', 15], ['U19', 'Juvenil', 'U19', 18], ['SEN', 'Sénior', 'Senior', 199]];
// baremos orientativos (fútbol masculino de cantera y categoría regional, dic. 2026): [límite bajo→medio, límite medio→alto]; en tiempos, por debajo es mejor
const EV_NORMS = {
  cmj: { U12: [22, 27], U14: [26, 31], U16: [29, 34], U19: [32, 38], SEN: [33, 39] },
  abk: { U12: [26, 31], U14: [30, 35], U16: [33, 39], U19: [37, 43], SEN: [38, 45] },
  v10: { U12: [2.05, 1.95], U14: [1.95, 1.85], U16: [1.86, 1.77], U19: [1.82, 1.73], SEN: [1.8, 1.71] },
  v20: { U12: [3.65, 3.5], U14: [3.45, 3.3], U16: [3.27, 3.13], U19: [3.18, 3.05], SEN: [3.13, 3.01] },
  v30: { U12: [5.2, 4.95], U14: [4.85, 4.62], U16: [4.58, 4.38], U19: [4.42, 4.25], SEN: [4.35, 4.18] },
  cod505: { U12: [2.75, 2.6], U14: [2.62, 2.48], U16: [2.52, 2.4], U19: [2.45, 2.34], SEN: [2.42, 2.31] },
  ift: { U12: [15, 16.5], U14: [16, 17.5], U16: [17, 18.5], U19: [17.5, 19], SEN: [18, 19.5] },
  yoyo: { U12: [500, 900], U14: [800, 1200], U16: [1100, 1600], U19: [1400, 1900], SEN: [1600, 2100] },
};
// protocolo de cada test
const EV_INFO = {
  peso: { q: ['Báscula, descalzo y con ropa ligera, a primera hora o antes de entrenar.', 'Scale, barefoot, light clothing, before training.'] },
  altura: { q: ['Tallímetro o pared, descalzo, talones juntos y mirada al frente.', 'Stadiometer or wall, barefoot, heels together, looking ahead.'] },
  cmj: { w: ['Potencia del tren inferior (salto con contramovimiento).', 'Lower-limb power (countermovement jump).'],
    q: ['Manos en la cadera todo el salto. Bajada rápida hasta unos 90° y salto máximo. Cae con las piernas estiradas en el mismo sitio. 3 intentos con 30–60 s de pausa; se apunta el mejor. Plataforma de contacto o app (My Jump).', 'Hands on hips throughout. Quick dip to about 90° and jump as high as possible. Land with straight legs on the same spot. 3 attempts, 30–60 s rest; record the best. Contact mat or app (My Jump).'] },
  abk: { w: ['Potencia con ayuda de brazos (Abalakov).', 'Power with arm swing (Abalakov).'],
    q: ['Igual que el CMJ pero con impulso libre de brazos. 3 intentos, el mejor. La diferencia con el CMJ indica cómo usa los brazos (lo normal es un 10–15 % más).', 'Like the CMJ but with a free arm swing. 3 attempts, best one. The gap with the CMJ shows arm use (usually 10–15 % higher).'] },
  v10: { w: ['Aceleración.', 'Acceleration.'], q: ['Salida parada a 0,5–1 m de la primera fotocélula, sin balanceo previo. 2–3 intentos con 2–3 min de pausa; el mejor. Mismo calzado y superficie en cada evaluación.', 'Standing start 0.5–1 m behind the first gate, no rocking. 2–3 attempts, 2–3 min rest; best one. Same footwear and surface each time.'] },
  v20: { w: ['Aceleración y transición a velocidad máxima.', 'Acceleration into top speed.'], q: ['El mismo sprint del 10 m con una fotocélula a 20 m. Se apunta el tiempo del mejor intento.', 'Same sprint as the 10 m with a gate at 20 m. Record the best attempt.'] },
  v30: { w: ['Velocidad máxima.', 'Top speed.'], q: ['Sprint de 30 m con salida parada (fotocélulas a 0, 10, 20 y 30 m si puedes). 2–3 intentos con recuperación completa.', '30 m sprint from a standing start (gates at 0, 10, 20 and 30 m if possible). 2–3 attempts with full recovery.'] },
  cod505: { w: ['Cambio de dirección de 180°.', '180° change of direction.'], q: ['Carrera lanzada de 10 m, la fotocélula está a 5 m de la línea de giro: entra, pisa la línea, gira 180° y sale 5 m. Se cronometran solo esos 10 m (5 + 5). 2 intentos por pierna de giro; el mejor de cada lado.', '10 m run-up; the gate is 5 m before the turning line: go through, touch the line, turn 180° and run 5 m back. Only those 10 m (5 + 5) are timed. 2 attempts per turning leg; best each side.'] },
  ift: { w: ['Resistencia intermitente y capacidad de recuperación (VIFT).', 'Intermittent endurance and recovery (VIFT).'],
    q: ['30 s de carrera ida y vuelta en 40 m y 15 s de pausa caminando. Empieza a 8 km/h y sube 0,5 km/h cada etapa siguiendo el audio. Se termina cuando no llega 3 veces a la zona. Se apunta la velocidad de la última etapa completada (VIFT).', '30 s shuttle runs over 40 m with 15 s walking recovery. Starts at 8 km/h, +0.5 km/h per stage following the audio. Ends when the player misses the zone 3 times. Record the last completed stage speed (VIFT).'] },
  yoyo: { w: ['Resistencia intermitente de alta intensidad.', 'High-intensity intermittent endurance.'],
    q: ['Carreras de 2 × 20 m al ritmo del audio con 10 s de recuperación activa (2 × 5 m). Termina al fallar 2 veces la línea. Se apunta la distancia total recorrida en metros.', '2 × 20 m shuttles to the audio beep with 10 s active recovery (2 × 5 m). Ends after missing the line twice. Record the total distance in metres.'] },
};
const EV_TIPS = {
  cmj: ['Potencia de piernas: 2 días por semana de pliometría (saltos al cajón, saltos continuos, saltos horizontales) y fuerza básica (sentadilla, zancada, peso muerto) moviendo la carga lo más rápido posible.', 'Leg power: plyometrics twice a week (box jumps, repeated jumps, horizontal jumps) and basic strength (squat, lunge, deadlift) moving the load as fast as possible.'],
  abk: ['Coordinación brazos-piernas en el salto: los mismos saltos del CMJ añadiendo un impulso de brazos amplio y rápido; técnica de batida en remates de cabeza.', 'Arm-leg coordination: the same jumps with a big, fast arm swing; take-off technique for headers.'],
  v10: ['Aceleración: salidas de 5–15 m desde distintas posiciones (de pie, de espaldas, tras un pase), arrastres con trineo ligero o gomas. 6–8 repeticiones con recuperación completa.', 'Acceleration: 5–15 m starts from different positions (standing, facing back, after a pass), light sled or band resisted sprints. 6–8 reps with full recovery.'],
  v20: ['Aceleración larga: sprints de 15–25 m con técnica de carrera (inclinación, braceo) y fuerza de cadera e isquios (hip thrust, nórdicos).', 'Longer acceleration: 15–25 m sprints with running technique (lean, arm drive) and hip/hamstring strength (hip thrust, Nordics).'],
  v30: ['Velocidad máxima: sprints lanzados de 20–30 m una o dos veces por semana, siempre descansado y con recuperación completa; trabajo de isquios (nórdicos) para proteger.', 'Top speed: 20–30 m flying sprints once or twice a week, always fresh and with full recovery; hamstring work (Nordics) for protection.'],
  cod505: ['Cambio de dirección: frenadas y giros de 90–180° a velocidad creciente, trabajo excéntrico de cuádriceps e isquios y circuitos de agilidad con balón.', 'Change of direction: braking and 90–180° cuts at rising speed, eccentric quad and hamstring work, agility circuits with the ball.'],
  ift: ['Resistencia intermitente: intervalos 15"–15" al 90–95 % de su VIFT y juegos reducidos (4c4–5c5) en espacios amplios, 2 días por semana, subiendo la carga poco a poco.', 'Intermittent endurance: 15"–15" intervals at 90–95 % of VIFT and small-sided games (4v4–5v5) on larger pitches, twice a week, increasing load gradually.'],
  yoyo: ['Resistencia de alta intensidad: intervalos cortos (15"–15", 30"–30") y juegos reducidos con mucho espacio, 2 días por semana, subiendo la carga poco a poco.', 'High-intensity endurance: short intervals (15"–15", 30"–30") and small-sided games with lots of space, twice a week, increasing load gradually.'],
};
const EV_TIP_CUSTOM = ['Trabajo específico de la cualidad que mide este test, 2 días por semana, y repetir el test para ver la evolución.', 'Specific work on the quality this test measures, twice a week, then retest to track progress.'];

const evCfgOf = c => (c && c.evalFis) || {};
function evCfg() { return evCfgOf(store.cache.config.get('main')); }
async function evSave(patch) {
  const c = { ...(store.cache.config.get('main') || {}) };
  c.evalFis = { ...(c.evalFis || {}), ...patch };
  await writeDoc('config', 'main', c);
}
function evSyncFields(cfgDoc) {
  const e = evCfgOf(cfgDoc), off = new Set(e.off || []), list = EV_BASE.filter(f => !off.has(f[0]));
  (e.extras || []).forEach(k => { if (EV_EXTRA[k]) list.push(EV_EXTRA[k]); });
  (e.custom || []).forEach(c => list.push([c.k, c.label, c.unit || '', c.better, c.dec != null ? c.dec : 1]));
  evSyncQual(e.custom);
  TEST_FIELDS.length = 0; TEST_FIELDS.push(...list);
}
// cada vez que se construye el modelo: los tests activos de este equipo y los avisos de carga
const docsToModel32 = docsToModel;
docsToModel = function (D) {
  evSyncFields(D && D.config);
  let M;
  const D2 = D && D.tests && D.tests.some(t => t.grupo) ? { ...D, tests: D.tests.filter(t => !t.grupo) } : D;   // las evaluaciones de otros equipos van aparte
  try { M = docsToModel32(D2); if (M) evAlerts(M); }
  catch (e) { console.error(e); if (!M) throw e; }
  finally { evSyncFields(store.cache.config.get('main')); }   // otros equipos (Hoy, comparar) no cambian los tests del equipo abierto
  return M;
};
const evField = k => TEST_FIELDS.find(f => f[0] === k) || EV_BASE.find(f => f[0] === k) || EV_EXTRA[k];
const evName = k => { const f = evField(k); return f ? f[1] : k; };
const evUnit = k => { const f = evField(k); return f ? f[2] : ''; };
const evFmt = (k, v) => { if (v == null || v === '') return '—'; const f = evField(k); return fmtT(+v, f ? f[4] : 1); };
const evMomLabel = m => { const x = EV_MOMENTS.find(y => y[0] === m); return x ? EV(x[1], x[2]) : ''; };
function evTestDoc(id) { const M = evM(); return ((M && M.docs.tests) || []).find(x => x.id === id) || {}; }
// equipos que no son el tuyo (por ejemplo, un club al que vas a evaluar): sus jugadores y evaluaciones van aparte
const evGroups = () => (evCfg().groups || []);
function evLineOf(pos) { return ({ ...DEFAULT_LINE, ...((MODEL && MODEL.cfg.lineOf) || {}) })[pos] || ''; }
function evGroupM(g) {
  const D = currentDocs();
  const raw = (D.tests || []).filter(t => t.grupo === g.id && t.date != null);
  const players = (g.players || []).map((p, i) => ({ ...p, i, estado: 'Activo', line: evLineOf(p.pos) }));
  const nameOf = Object.fromEntries(players.map(p => [p.id, p.name]));
  const tests = raw.map(t => { const res = {}; for (const [pid, r] of Object.entries(t.results || {})) { const n = nameOf[pid]; if (n) res[n] = { ...r, imc: imcOf(r), arms: armsOf(r) }; } return { ...t, res }; }).sort((a, b) => a.date - b.date);
  return { isExt: true, group: g, cfg: { ...MODEL.cfg, team: g.name }, players, tests, docs: { tests: raw }, sessions: [], alerts: [], pw: {}, played: [], injuries: [] };
}
function evM() {
  if (UI.evGroup) { const g = evGroups().find(x => x.id === UI.evGroup); if (g && MODEL) return evGroupM(g); UI.evGroup = null; }
  return MODEL;
}
function evNac(pid, cfgDoc) {
  if (String(pid).startsWith('x_')) { for (const g of evGroups()) { const p = (g.players || []).find(x => x.id === pid); if (p) return p.nac ? +p.nac : null; } return null; }
  const v = (evCfgOf(cfgDoc || store.cache.config.get('main')).nac || {})[pid]; return v ? +v : null;
}
function evGroup(nac, serial) {
  if (!nac) return null;
  const age = sdate(serial != null ? serial : todaySerial()).getUTCFullYear() - nac;
  const g = EV_GROUPS.find(x => age <= x[3]) || EV_GROUPS[EV_GROUPS.length - 1];
  return { k: g[0], label: EV(g[1], g[2]), age };
}
function evNorm(k, gk) { const o = (evCfg().norms || {})[k]; return (o && o[gk]) || (EV_NORMS[k] && EV_NORMS[k][gk]) || null; }
// 0 = bajo, 1 = medio, 2 = alto
function evLevel(k, v, gk) {
  if (v == null || v === '' || !gk) return null;
  const n = evNorm(k, gk), f = evField(k); if (!n || !f || !f[3]) return null;
  v = +v;
  if (f[3] > 0) return v < n[0] ? 0 : v >= n[1] ? 2 : 1;
  return v > n[0] ? 0 : v <= n[1] ? 2 : 1;
}
const EV_LV = [['Bajo', 'Low', 'z-bad'], ['Medio', 'Average', 'z-warn'], ['Alto', 'High', 'z-ok']];
const evLvPill = lv => lv == null ? null : h('span', { class: 'pill ' + EV_LV[lv][2] + ' ev-pill' }, EV(EV_LV[lv][0], EV_LV[lv][1]));
const evPct = (v, ref, better) => { if (v == null || ref == null || !ref) return null; const d = (v - ref) / Math.abs(ref) * 100; return better < 0 ? -d : d; };
function evPlayerRows(M, p) {
  // todas las mediciones del jugador, por test, en orden de fecha
  const out = {};
  M.tests.forEach(t => {
    const r = t.res[p.name]; if (!r) return;
    TEST_FIELDS.forEach(f => {
      const v = r[f[0]]; if (v == null || v === '') return;
      const all = Object.values(t.res).map(x => x[f[0]]).filter(x => x != null && x !== '').map(Number);
      const mu = all.length ? mean(all) : null, sd = all.length > 2 ? Math.sqrt(all.reduce((t2, x) => t2 + (x - mu) ** 2, 0) / (all.length - 1)) : null;
      (out[f[0]] = out[f[0]] || []).push({ date: t.date, v: +v, mean: mu, sd, tid: t.id });
    });
  });
  return out;
}
// puntos fuertes y a mejorar a partir de lo último medido
function evProfile(M, p) {
  const rows = evPlayerRows(M, p), nac = evNac(p.id), strong = [], weak = [], items = [];
  Object.entries(rows).forEach(([k, list]) => {
    const f = evField(k); if (!f || !f[3]) return;
    const last = list[list.length - 1], prev = list.length > 1 ? list[list.length - 2] : null;
    const g = evGroup(nac, last.date), lv = g ? evLevel(k, last.v, g.k) : null;
    const vsMean = evPct(last.v, last.mean, f[3]);
    const it = { k, last, prev, lv, vsMean, g, list };
    items.push(it);
    if (lv === 2 || (lv == null && vsMean != null && vsMean >= 5)) strong.push(it);
    else if (lv === 0 || (lv == null && vsMean != null && vsMean <= -5)) weak.push(it);
  });
  return { items, strong, weak, nac, group: evGroup(nac) };
}
function evLoadRisk(M, p, prof) {
  prof = prof || evProfile(M, p);
  const aer = prof.items.filter(it => EV_AEROBIC.includes(it.k)).sort((a, b) => b.last.date - a.last.date)[0];
  if (!aer) return null;
  const low = aer.lv === 0 || (aer.lv == null && aer.vsMean != null && aer.vsMean <= -7);
  if (!low || !M.sessions.length) return null;
  const w = Math.max(...M.sessions.map(s => s.week)), x = (M.pw[p.name] || [])[w - 1];
  if (!x) return null;
  const teamLoads = M.players.filter(q => q.estado !== 'Baja').map(q => ((M.pw[q.name] || [])[w - 1] || {}).load).filter(v => v > 0);
  const tm = teamLoads.length ? mean(teamLoads) : null;
  const highAcwr = x.acwr != null && x.acwr > M.cfg.opt, highLoad = tm && x.load > tm * 1.15;
  if (!highAcwr && !highLoad) return null;
  return { aer, acwr: x.acwr, load: x.load, tm, why: highAcwr ? EV('ACWR ', 'ACWR ') + fmt2(x.acwr) : EV(`carga semanal ${fmt0(x.load)} UA (+${Math.round((x.load / tm - 1) * 100)} % sobre la media)`, `weekly load ${fmt0(x.load)} AU (+${Math.round((x.load / tm - 1) * 100)} % above average)`) };
}
function evAlerts(M) {
  if (!M.tests.length || !M.alerts) return;
  M.players.forEach(p => {
    if (p.estado === 'Baja' || p.injury) return;
    const r = evLoadRisk(M, p); if (!r) return;
    M.alerts.push({ sev: 2, p, t: EV('Resistencia baja y carga alta', 'Low endurance, high load'), d: evName(r.aer.k) + ' ' + EV('bajo', 'low') + ' · ' + r.why });
  });
  M.alerts.sort((a, b) => b.sev - a.sev || a.p.i - b.p.i);
}

/* ---------- cualidades físicas (gráfico en estrella) ---------- */
const EV_QUAL = [
  ['fue', 'Fuerza', 'Strength', []],
  ['pot', 'Potencia', 'Power', ['cmj', 'abk']],
  ['acc', 'Aceleración', 'Acceleration', ['v10']],
  ['vel', 'Velocidad', 'Speed', ['v20', 'v30']],
  ['cod', 'Agilidad', 'Agility', ['cod505']],
  ['res', 'Resistencia', 'Endurance', ['ift', 'yoyo']],
  ['flx', 'Flexibilidad', 'Flexibility', []],
];
const EV_QUAL_BASE = EV_QUAL.map(x => x[3].slice());
// los tests propios entran en la cualidad que elija el preparador (c.q)
function evSyncQual(custom) {
  EV_QUAL.forEach((x, i) => { x[3] = EV_QUAL_BASE[i].slice(); });
  (custom || []).forEach(c => { const Q = c.q && EV_QUAL.find(x => x[0] === c.q); if (Q) Q[3].push(c.k); });
}
const evQualSel = (cur, onch) => h('select', { class: 'f', 'aria-label': EV('Cualidad que mide', 'Quality it measures'), onchange: onch },
  h('option', { value: '', selected: !cur }, EV('Sin cualidad (no entra en el gráfico)', 'No quality (not in the chart)')),
  EV_QUAL.map(([q, es, en]) => h('option', { value: q, selected: cur === q }, EV('Cualidad: ', 'Quality: ') + EV(es, en))));
// puntuación 0–100: con baremo, el tramo «Medio» va de 33 a 66 (escala suavizada en los extremos); sin baremo, respecto al equipo (50 = la media)
function evScore(k, v, gk, mu, sd) {
  if (v == null) return null;
  const f = evField(k); if (!f || !f[3]) return null;
  const sg = f[3] > 0 ? 1 : -1, n = gk ? evNorm(k, gk) : null;
  let sc;
  if (n && n[0] != null && n[1] != null && n[0] !== n[1]) {
    // tramo medio (33–67) entre los dos límites; los tramos bajo y alto ocupan el doble de ancho para que una sola etapa no mueva tanto la nota
    const a = sg * n[0], b = sg * n[1], w = Math.abs(b - a), x = sg * v, A = Math.min(a, b), B = Math.max(a, b);
    sc = x < A ? 100 / 3 * (x - (A - 2 * w)) / (2 * w) : x <= B ? 100 / 3 + 100 / 3 * (x - A) / w : 200 / 3 + 100 / 3 * (x - B) / (2 * w);
  }
  else if (mu != null && sd) sc = 50 + sg * (v - mu) / sd * 18;
  else if (mu != null && mu) sc = 50 + sg * (v - mu) / Math.abs(mu) * 250;
  else return null;
  return Math.max(3, Math.min(98, sc));
}
const evScoreLv = sc => sc == null ? null : sc < 33.3 ? 0 : sc < 66.6 ? 1 : 2;
function evQualities(prof) {
  const pick = (it, which) => which === 'prev' ? (it.prev ? it.prev.v : null) : which === 'team' ? it.last.mean : it.last.v;
  const snap = which => EV_QUAL.map(([q, es, en, keys]) => {
    const its = prof.items.filter(it => keys.includes(it.k));
    const scs = its.map(it => evScore(it.k, pick(it, which), it.g && it.g.k, it.last.mean, it.last.sd)).filter(v => v != null);
    return { q, label: EV(es, en), keys, has: its.length > 0, score: scs.length ? mean(scs) : null };
  });
  const me = snap('last'), team = snap('team'), prev = snap('prev');
  const axes = me.filter(x => x.has);
  const idx = xs => { const v = xs.filter(x => x.has && x.score != null).map(x => x.score); return v.length ? Math.round(mean(v)) : null; };
  return { axes, me, team, prev, index: idx(me), teamIndex: idx(team), prevIndex: prev.some(x => x.score != null) ? idx(prev) : null };
}
const EV_LVCOL = ['var(--z-bad)', 'var(--z-warn)', 'var(--z-ok)'];
function evSvg(t, a, kids) { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a || {}) e.setAttribute(k, a[k]); (kids || []).forEach(c => c && e.append(c)); return e; }
function evRadar(Q, o = {}) {
  const ax = Q.axes; if (ax.length < 3) return null;
  const S = 320, C = S / 2, R = 108, n = ax.length;
  const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
  const pt = (i, sc) => [C + Math.cos(ang(i)) * R * sc / 100, C + Math.sin(ang(i)) * R * sc / 100];
  const poly = (list, cls) => { const pts = ax.map((x, i) => { const v = (list.find(y => y.q === x.q) || {}).score; return v == null ? null : pt(i, v).join(','); }); return pts.every(Boolean) ? evSvg('polygon', { points: pts.join(' '), class: cls }) : null; };
  const ring = r => ax.map((_, i) => pt(i, r).join(',')).join(' ');
  const svg = evSvg('svg', { viewBox: `-30 -6 ${S + 60} ${S + 12}`, class: 'ev-radar', role: 'img', 'aria-label': EV('Perfil de cualidades físicas', 'Physical profile') });
  svg.append(evSvg('polygon', { points: ring(100), class: 'ev-band b2' }), evSvg('polygon', { points: ring(66.6), class: 'ev-band b1' }), evSvg('polygon', { points: ring(33.3), class: 'ev-band b0' }));
  [33.3, 66.6, 100].forEach(r => svg.append(evSvg('polygon', { points: ring(r), class: 'ev-ring' })));
  ax.forEach((_, i) => { const [x, y] = pt(i, 100); svg.append(evSvg('line', { x1: C, y1: C, x2: x, y2: y, class: 'ev-ring' })); });
  if (o.team !== false) { const tp = poly(Q.team, 'ev-ptm'); if (tp) svg.append(tp); }
  if (o.prev) { const pp = poly(Q.prev, 'ev-ppr'); if (pp) svg.append(pp); }
  const mp = poly(Q.me, 'ev-pme'); if (mp) svg.append(mp);
  ax.forEach((x, i) => {
    const v = x.score; if (v != null) { const [px, py] = pt(i, v); svg.append(evSvg('circle', { cx: px, cy: py, r: 5, class: 'ev-pt', style: 'fill:' + EV_LVCOL[evScoreLv(v)] })); }
    const [lx, ly] = pt(i, 124), anchor = Math.abs(lx - C) < 8 ? 'middle' : lx > C ? 'start' : 'end';
    const t = evSvg('text', { x: lx, y: ly + (ly < C - 20 ? -4 : ly > C + 20 ? 12 : 4), 'text-anchor': anchor, class: 'ev-ax' });
    t.append(evSvg('tspan', { class: 'ev-axl' }), evSvg('tspan', { x: lx, dy: 16, class: 'ev-axv' }));
    t.firstChild.textContent = x.label; t.lastChild.textContent = v != null ? Math.round(v) : '—';
    svg.append(t);
  });
  return svg;
}
function evRing(val, size = 132, label) {
  const lv = evScoreLv(val), r = size / 2 - 9, c = 2 * Math.PI * r;
  return evSvg('svg', { viewBox: `0 0 ${size} ${size}`, class: 'ev-ring-big', width: size, height: size, role: 'img', 'aria-label': (label || '') + ' ' + (val ?? '—') }, [
    evSvg('circle', { cx: size / 2, cy: size / 2, r, class: 'ev-rbg' }),
    val != null ? evSvg('circle', { cx: size / 2, cy: size / 2, r, class: 'ev-rfg', style: `stroke:${EV_LVCOL[lv]};stroke-dasharray:${c * val / 100} ${c}`, transform: `rotate(-90 ${size / 2} ${size / 2})` }) : null,
    (() => { const t = evSvg('text', { x: size / 2, y: size / 2 + 4, 'text-anchor': 'middle', class: 'ev-rv' }); t.textContent = val ?? '—'; return t; })(),
    (() => { const t = evSvg('text', { x: size / 2, y: size / 2 + 24, 'text-anchor': 'middle', class: 'ev-rl' }); t.textContent = '/ 100'; return t; })()]);
}
function evQualBars(Q) {
  return h('div', { class: 'ev-qbars' }, Q.axes.map(x => {
    const tm = (Q.team.find(y => y.q === x.q) || {}).score, lv = evScoreLv(x.score), pv = (Q.prev.find(y => y.q === x.q) || {}).score;
    const d = x.score != null && pv != null ? Math.round(x.score - pv) : null;
    return h('div', { class: 'ev-qb' },
      h('div', { class: 'ev-qh' }, h('b', null, x.label), h('span', null, x.score != null ? Math.round(x.score) : '—', d ? h('small', { class: d > 0 ? 'up' : 'dn' }, (d > 0 ? ' ▲' : ' ▼') + Math.abs(d)) : null)),
      h('div', { class: 'ev-qt' }, x.score != null ? h('i', { style: `width:${x.score}%;background:${EV_LVCOL[lv]}` }) : null, tm != null ? h('em', { style: `left:${tm}%`, title: EV('Media del equipo', 'Team average') }) : null));
  }));
}
function evHero(M, p, prof, Q) {
  const lv = evScoreLv(Q.index);
  const best = Q.axes.filter(x => x.score != null).sort((a, b) => b.score - a.score)[0], worst = Q.axes.filter(x => x.score != null).sort((a, b) => a.score - b.score)[0];
  const radar = evRadar(Q, { prev: UI.evPrev });
  const card = evCardSvg(M, p, prof, Q);
  const T = EV_TIERS[evScoreLv(Q.index) ?? 1];
  return h('div', { class: 'panel section-gap ev-hero' },
    h('div', { class: 'ev-top' },
      h('div', { class: 'ev-cardw' }, card, h('button', { class: 'btn sm', type: 'button', onclick: e => evShareCard(card, p, e.currentTarget) }, EV('📤 Compartir carta', '📤 Share card'))),
      h('div', { class: 'ev-topr' },
    h('div', { class: 'ev-hh' },
      h('div', { class: 'ev-hn' }, h('div', { class: 'ev-name' }, p.name + (p.ap ? ' ' + p.ap : '')),
        h('div', { class: 'sub' }, [p.pos, prof.group ? `${prof.group.label} · ${prof.group.age} ${EV('años', 'y/o')}` : EV('sin año de nacimiento', 'no birth year')].filter(Boolean).join(' · ')),
        h('div', { class: 'ev-tags' }, best && best.score >= 55 ? h('span', { class: 'ev-tag up' }, '★ ' + best.label) : null, worst && worst !== best && worst.score < 45 ? h('span', { class: 'ev-tag dn' }, '↗ ' + EV('Mejorar ', 'Improve ') + worst.label.toLowerCase()) : null)),
      h('div', { class: 'ev-idx' }, evRing(Q.index, 112, EV('Índice físico', 'Fitness index')), h('div', { class: 'ev-idxl' }, EV('Índice físico', 'Fitness index')),
        h('div', { class: 'ev-idxs' }, Q.teamIndex != null ? EV('Equipo ', 'Team ') + Q.teamIndex : '', Q.prevIndex != null && Q.index != null ? h('span', { class: Q.index >= Q.prevIndex ? 'up' : 'dn' }, ` · ${Q.index >= Q.prevIndex ? '▲' : '▼'}${Math.abs(Q.index - Q.prevIndex)}`) : null))),
      h('div', { class: 'ev-tier', style: `background:linear-gradient(135deg, ${T.g[2]}, ${T.g[1]})` }, EV('Carta ', 'Card ') + EV(T.es, T.en).toLowerCase() + EV(' · índice ', ' · index ') + (Q.index ?? '—') + ' · ' + EV('oro desde 67, plata 33–66, bronce por debajo', 'gold 67+, silver 33–66, bronze below')),
      evQualBars(Q))),
    h('div', { class: 'ev-hb' },
      radar ? h('div', { class: 'ev-rw' }, radar,
        h('div', { class: 'ev-legend', style: 'justify-content:center' }, h('span', null, h('i', { class: 'ev-sw ev-me' }), p.name), h('span', null, h('i', { class: 'ev-sw ev-tm' }), EV('Media del equipo', 'Team average')),
          Q.prev.some(x => x.score != null) ? h('label', { class: 'ev-chk' }, h('input', { type: 'checkbox', checked: !!UI.evPrev, onchange: e => { UI.evPrev = e.target.checked; route(); } }), h('i', { class: 'ev-sw ev-pv' }), EV('Evaluación anterior', 'Previous')) : null))
        : h('div', { class: 'sub' }, EV('El gráfico en estrella aparece cuando hay al menos 3 cualidades medidas (por ejemplo, salto, sprint y resistencia).', 'The star chart appears with at least 3 qualities measured.'))),
    h('div', { class: 'note' }, EV('Puntuación de 0 a 100 en cada cualidad: de 33 a 66 es el nivel medio para su edad (sin año de nacimiento, 50 es la media del equipo). La rayita de cada barra es la media del equipo.', 'Score 0–100 per quality: 33–66 is average for age (without birth year, 50 = team average). The tick on each bar is the team average.')));
}
function evRanking(M) {
  const rows = M.players.filter(p => p.estado !== 'Baja' && M.tests.some(t => t.res[p.name])).map(p => { const pr = evProfile(M, p), Q = evQualities(pr); return { p, Q }; }).filter(x => x.Q.index != null).sort((a, b) => b.Q.index - a.Q.index);
  if (rows.length < 2) return null;
  return h('div', { class: 'panel section-gap' }, h('h3', null, EV('Índice físico del equipo', 'Team fitness index')),
    h('div', { class: 'sub', style: 'margin:-6px 0 10px' }, EV('Media de sus cualidades (0–100). Toca un jugador para ver su perfil.', 'Average of qualities (0–100). Tap a player for the profile.')),
    h('div', { class: 'ev-rank' }, rows.map((x, i) => h('button', { type: 'button', class: 'ev-rk', onclick: () => { UI.evPlayer = x.p.name; UI.evTab = 'jug'; route(); scrollTo(0, 0); } },
      h('span', { class: 'ev-rkn' }, i + 1), h('span', { class: 'ev-rkp' }, x.p.name),
      h('span', { class: 'ev-rkt' }, h('i', { style: `width:${x.Q.index}%;background:${EV_LVCOL[evScoreLv(x.Q.index)]}` })),
      h('b', null, x.Q.index)))));
}

/* ---------- carta del jugador (imagen para compartir y portada del informe) ---------- */
const EV_TIERS = [ // bronce, plata, oro según el índice
  { k: 'b', es: 'Bronce', en: 'Bronze', g: ['#5a3418', '#a8683a', '#e3ad7c'], ink: '#fff6ec', sub: '#f3d6bb' },
  { k: 's', es: 'Plata', en: 'Silver', g: ['#46525e', '#8d9aa7', '#dfe5ea'], ink: '#ffffff', sub: '#e6ebf0' },
  { k: 'g', es: 'Oro', en: 'Gold', g: ['#6b4a05', '#c99a1c', '#f7e08a'], ink: '#fffaf0', sub: '#fdf0c4' }];
const EV_ABBR = { fue: ['FUE', 'STR'], flx: ['FLX', 'FLX'], pot: ['POT', 'PWR'], acc: ['ACE', 'ACC'], vel: ['VEL', 'SPD'], cod: ['AGI', 'AGI'], res: ['RES', 'END'] };
function evCardSvg(M, p, prof, Q) {
  const T = EV_TIERS[evScoreLv(Q.index) ?? 1], W = 300, H = 430, NS = 'http://www.w3.org/2000/svg';
  const id = 'evc' + Math.random().toString(36).slice(2, 7);
  const col = teamMeta().color || '#16804a';
  const crest = M.isExt ? null : document.querySelector('.crest'), crestSrc = crest && /^data:image\//.test(crest.src || '') ? crest.src : null;
  const el = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
  const svg = el('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'ev-cardsvg', role: 'img', 'aria-label': EV('Carta de ', 'Card of ') + p.name });
  const defs = el('defs', {});
  const lg = el('linearGradient', { id: id + 'g', x1: '0', y1: '0', x2: '1', y2: '1' });
  lg.append(el('stop', { offset: '0', 'stop-color': T.g[2] }), el('stop', { offset: '.45', 'stop-color': T.g[1] }), el('stop', { offset: '1', 'stop-color': T.g[0] }));
  const sh = el('linearGradient', { id: id + 's', x1: '0', y1: '0', x2: '1', y2: '0' });
  sh.append(el('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '0' }), el('stop', { offset: '.5', 'stop-color': '#fff', 'stop-opacity': '.35' }), el('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': '0' }));
  const pat = el('pattern', { id: id + 'p', width: 14, height: 14, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(35)' });
  pat.append(el('rect', { width: 7, height: 14, fill: '#fff', 'fill-opacity': '.06' }));
  const clip = el('clipPath', { id: id + 'c' }); clip.append(el('rect', { x: 0, y: 0, width: W, height: H, rx: 26 }));
  defs.append(lg, sh, pat, clip); svg.append(defs);
  const g = el('g', { 'clip-path': `url(#${id}c)` }); svg.append(g);
  g.append(el('rect', { width: W, height: H, fill: `url(#${id}g)` }), el('rect', { width: W, height: H, fill: `url(#${id}p)` }),
    el('rect', { x: -120, y: -40, width: 90, height: H + 80, fill: `url(#${id}s)`, transform: 'rotate(18)' }));
  g.append(el('rect', { x: 9, y: 9, width: W - 18, height: H - 18, rx: 19, fill: 'none', stroke: T.sub, 'stroke-opacity': '.55', 'stroke-width': 2 }));
  const txt = (x, y, t, o = {}) => g.append(el('text', { x, y, 'text-anchor': o.a || 'start', 'font-family': 'Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif', 'font-size': o.s || 14, 'font-weight': o.w || 700, fill: o.f || T.ink, 'letter-spacing': o.ls || 0, opacity: o.o ?? 1 }, t));
  // índice y demarcación
  txt(34, 82, Q.index != null ? String(Q.index) : '—', { s: 64, w: 900, ls: -2 });
  txt(38, 108, (p.pos || '').toUpperCase() || EV('JUG', 'PLY'), { s: 20, w: 800, ls: 1 });
  g.append(el('line', { x1: 38, y1: 120, x2: 86, y2: 120, stroke: T.sub, 'stroke-width': 2, 'stroke-opacity': .7 }));
  if (crestSrc) { const im = el('image', { x: 40, y: 130, width: 42, height: 42, preserveAspectRatio: 'xMidYMid meet' }); im.setAttribute('href', crestSrc); g.append(im); }
  else txt(61, 158, (M.cfg.team || '').split(/\s+/).filter(w => /^\p{L}/u.test(w)).map(w => w[0]).join('').slice(0, 3).toUpperCase(), { s: 18, w: 900, a: 'middle', o: .85 });
  // camiseta con dorsal
  const sx = 186, sy = 48, shirt = `M${sx - 52} ${sy + 18} L${sx - 22} ${sy} Q${sx} ${sy + 16} ${sx + 22} ${sy} L${sx + 52} ${sy + 18} L${sx + 66} ${sy + 52} L${sx + 42} ${sy + 62} L${sx + 40} ${sy + 150} L${sx - 40} ${sy + 150} L${sx - 42} ${sy + 62} L${sx - 66} ${sy + 52} Z`;
  g.append(el('path', { d: shirt, fill: '#000', 'fill-opacity': '.18', transform: 'translate(4 6)' }), el('path', { d: shirt, fill: p.pos === 'POR' ? '#f2b705' : col, stroke: '#fff', 'stroke-opacity': '.65', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  txt(sx, sy + 112, p.dorsal != null ? String(p.dorsal) : '', { s: 54, w: 900, a: 'middle', f: '#fff' });
  // nombre
  g.append(el('rect', { x: 22, y: 212, width: W - 44, height: 2, fill: T.sub, 'fill-opacity': .6 }));
  const nm = (p.name + (p.ap ? ' ' + p.ap.split(/\s+/)[0] : '')).toUpperCase();
  txt(W / 2, 250, nm.length > 16 ? nm.slice(0, 16) + '…' : nm, { s: nm.length > 12 ? 24 : 30, w: 900, a: 'middle', ls: 1 });
  txt(W / 2, 274, [prof.group ? prof.group.label : null, prof.group ? prof.group.age + EV(' años', ' y/o') : null].filter(Boolean).join(' · ').toUpperCase(), { s: 12, w: 700, a: 'middle', f: T.sub, ls: 1.5 });
  g.append(el('rect', { x: 22, y: 288, width: W - 44, height: 2, fill: T.sub, 'fill-opacity': .6 }));
  // atributos
  const at = EV_QUAL.map(([q]) => Q.me.find(x => x.q === q)).filter(x => x && x.has);
  at.forEach((x, i) => {
    const c = i < 3 ? 0 : 1, r = i < 3 ? i : i - 3, X = c ? 170 : 44, Y = 322 + r * 32;
    txt(X, Y, x.score != null ? String(Math.round(x.score)) : '—', { s: 26, w: 900 });
    txt(X + 44, Y, EV(...EV_ABBR[x.q]), { s: 17, w: 700, f: T.sub, ls: 1 });
  });
  if (at.length > 3) g.append(el('rect', { x: W / 2 - 1, y: 300, width: 2, height: 92, fill: T.sub, 'fill-opacity': .45 }));
  txt(W / 2, H - 14, (M.cfg.team || '').toUpperCase().slice(0, 30), { s: 10, w: 700, a: 'middle', f: T.sub, ls: 2, o: .9 });
  return svg;
}
function evCardPng(svg, scale = 3) {
  return new Promise((res, rej) => {
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = 300 * scale; c.height = 430 * scale; const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); res(c); };
    img.onerror = rej;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  });
}
async function evShareCard(svg, p, btn) {
  const t0 = btn.textContent; btn.disabled = true;
  try {
    const c = await evCardPng(svg, 3);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const fname = `Carta_${p.name.replace(/[^\wÁÉÍÓÚÑáéíóúñ]+/g, '_')}.png`;
    const f = new File([blob], fname, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: p.name }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const dl = await window.claude?.use?.('downloads');
    if (dl) { await dl.save({ filename: fname, data: await blob.arrayBuffer() }); toast(EV('Carta descargada', 'Card downloaded')); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  } catch (e) { console.error(e); toast(EV('No se pudo crear la imagen', 'Could not create the image'), true); }
  finally { btn.disabled = false; btn.textContent = t0; }
}
// medidor semicircular de cada test
function evGauge(it) {
  const f = evField(it.k), sc = evScore(it.k, it.last.v, it.g && it.g.k, it.last.mean, it.last.sd);
  if (sc == null) return null;
  const W = 200, H = 112, cx = 100, cy = 96, r = 80;
  const P = v => { const a = Math.PI * (1 - v / 100); return [cx + Math.cos(a) * r, cy - Math.sin(a) * r]; };
  const arc = (a0, a1, cls) => { const [x0, y0] = P(a0), [x1, y1] = P(a1); return evSvg('path', { d: `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`, class: cls }); };
  const tm = it.last.mean != null ? evScore(it.k, it.last.mean, it.g && it.g.k, it.last.mean, it.last.sd) : null;
  const svg = evSvg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ev-gauge', role: 'img', 'aria-label': `${evName(it.k)} ${Math.round(sc)} / 100` }, [
    arc(0, 33.3, 'ev-ga b0'), arc(33.3, 66.6, 'ev-ga b1'), arc(66.6, 100, 'ev-ga b2'),
    arc(0.01, Math.max(.5, sc), 'ev-gf l' + evScoreLv(sc))]);
  if (tm != null) { const [x0, y0] = P(tm), a = Math.PI * (1 - tm / 100); svg.append(evSvg('line', { x1: x0 - Math.cos(a) * 12, y1: y0 + Math.sin(a) * 12, x2: x0 + Math.cos(a) * 12, y2: y0 - Math.sin(a) * 12, class: 'ev-gtm' })); }
  const t = evSvg('text', { x: cx, y: cy - 14, 'text-anchor': 'middle', class: 'ev-gv' }); t.textContent = evFmt(it.k, it.last.v); svg.append(t);
  const u = evSvg('text', { x: cx, y: cy + 6, 'text-anchor': 'middle', class: 'ev-gu' }); u.textContent = (f[2] || '') + ' · ' + Math.round(sc) + '/100'; svg.append(u);
  return svg;
}
// perfil del equipo (estrella) en la evaluación elegida, por líneas
function evTeamRadar(M, t) {
  const names = M.players.filter(p => t.res[p.name]).map(p => p.name); if (names.length < 2) return null;
  const grpCount = {}; names.forEach(n => { const p = M.players.find(x => x.name === n), g = evGroup(evNac(p.id), t.date); if (g) grpCount[g.k] = (grpCount[g.k] || 0) + 1; });
  const gk = Object.entries(grpCount).sort((a, b) => b[1] - a[1])[0]; const G = gk ? gk[0] : null;
  const stats = k => { const all = names.map(n => t.res[n][k]).filter(v => v != null && v !== '').map(Number); if (!all.length) return null; const mu = mean(all), sd = all.length > 2 ? Math.sqrt(all.reduce((a, x) => a + (x - mu) ** 2, 0) / (all.length - 1)) : null; return { mu, sd }; };
  const qOf = list => EV_QUAL.map(([q, es, en, keys]) => {
    const scs = keys.map(k => { const vs = list.map(n => t.res[n][k]).filter(v => v != null && v !== '').map(Number), st = stats(k); return vs.length && st ? evScore(k, mean(vs), G, st.mu, st.sd) : null; }).filter(v => v != null);
    return { q, label: EV(es, en), has: keys.some(k => stats(k)), score: scs.length ? mean(scs) : null };
  });
  const team = qOf(names), axes = team.filter(x => x.has); if (axes.length < 3) return null;
  const LINES = [['POR', '#f2b705'], ['DF', '#3f6489'], ['MC', '#8e44ad'], ['DL', '#d1495b']];
  UI.evLines = UI.evLines || {};
  const series = LINES.map(([l, c]) => { const ns = names.filter(n => (M.players.find(p => p.name === n) || {}).line === l); return ns.length ? { l, c, Q: qOf(ns), n: ns.length } : null; }).filter(Boolean);
  const S = 320, C = S / 2, R = 108, n = axes.length, ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
  const pt = (i, sc) => [C + Math.cos(ang(i)) * R * sc / 100, C + Math.sin(ang(i)) * R * sc / 100];
  const ring = r => axes.map((_, i) => pt(i, r).join(',')).join(' ');
  const poly = (Q, attrs) => { const pts = axes.map((x, i) => { const v = (Q.find(y => y.q === x.q) || {}).score; return v == null ? null : pt(i, v).join(','); }); return pts.every(Boolean) ? evSvg('polygon', { points: pts.join(' '), ...attrs }) : null; };
  const svg = evSvg('svg', { viewBox: `-30 -6 ${S + 60} ${S + 12}`, class: 'ev-radar', role: 'img', 'aria-label': EV('Perfil del equipo', 'Team profile') });
  svg.append(evSvg('polygon', { points: ring(100), class: 'ev-band b2' }), evSvg('polygon', { points: ring(66.6), class: 'ev-band b1' }), evSvg('polygon', { points: ring(33.3), class: 'ev-band b0' }));
  [33.3, 66.6, 100].forEach(r => svg.append(evSvg('polygon', { points: ring(r), class: 'ev-ring' })));
  axes.forEach((_, i) => { const [x, y] = pt(i, 100); svg.append(evSvg('line', { x1: C, y1: C, x2: x, y2: y, class: 'ev-ring' })); });
  const tp = poly(team, { class: 'ev-pme' }); if (tp) svg.append(tp);
  series.forEach(sr => { if (!UI.evLines[sr.l]) return; const pp = poly(sr.Q, { fill: 'none', stroke: sr.c, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }); if (pp) svg.append(pp); });
  axes.forEach((x, i) => {
    const [lx, ly] = pt(i, 124), anchor = Math.abs(lx - C) < 8 ? 'middle' : lx > C ? 'start' : 'end';
    const tt = evSvg('text', { x: lx, y: ly + (ly < C - 20 ? -4 : ly > C + 20 ? 12 : 4), 'text-anchor': anchor, class: 'ev-ax' });
    tt.append(evSvg('tspan', { class: 'ev-axl' }), evSvg('tspan', { x: lx, dy: 16, class: 'ev-axv' }));
    tt.firstChild.textContent = x.label; tt.lastChild.textContent = x.score != null ? Math.round(x.score) : '—'; svg.append(tt);
  });
  return h('div', { class: 'panel section-gap' }, h('h3', null, EV('Perfil físico del equipo', 'Team physical profile')),
    h('div', { class: 'sub', style: 'margin:-6px 0 6px' }, EV('Media del equipo en cada cualidad (0–100)', 'Team average per quality (0–100)') + (G ? EV(' con el baremo ', ' using the ') + (EV_GROUPS.find(x => x[0] === G) || [])[1] + EV('', ' norms') : '') + EV('. Activa las líneas para compararlas.', '. Toggle lines to compare.')),
    h('div', { class: 'ev-rw' }, svg),
    h('div', { class: 'chips', style: 'justify-content:center;margin-top:6px' }, series.map(sr => h('button', { class: 'chip', type: 'button', 'aria-pressed': UI.evLines[sr.l] ? 'true' : 'false', onclick: () => { UI.evLines[sr.l] = !UI.evLines[sr.l]; route(); } }, h('span', { class: 'sc', style: 'display:inline-flex;align-items:center;gap:6px' }, h('i', { style: `width:12px;height:12px;border-radius:3px;background:${sr.c};display:inline-block` }), `${sr.l} (${sr.n})`)))));
}

/* ---------- índice en una evaluación concreta, perfil del equipo y podio ---------- */
function evBatStats(t, k) {
  const all = Object.values(t.res).map(x => x[k]).filter(v => v != null && v !== '').map(Number); if (!all.length) return null;
  const mu = mean(all), sd = all.length > 2 ? Math.sqrt(all.reduce((a2, x) => a2 + (x - mu) ** 2, 0) / (all.length - 1)) : null; return { mu, sd };
}
function evQualAt(M, p, t) {
  const r = t.res[p.name]; if (!r) return null;
  const g = evGroup(evNac(p.id), t.date);
  const qs = EV_QUAL.map(([q, es, en, keys]) => { const scs = keys.map(k => { const v = r[k]; if (v == null || v === '') return null; const st = evBatStats(t, k); return evScore(k, +v, g && g.k, st && st.mu, st && st.sd); }).filter(v => v != null); return { q, label: EV(es, en), score: scs.length ? mean(scs) : null }; });
  const v = qs.filter(x => x.score != null).map(x => x.score);
  return { qs, index: v.length ? Math.round(mean(v)) : null };
}
function evTeamQ(M, t, names) {
  names = names || M.players.filter(p => t.res[p.name]).map(p => p.name);
  const cnt = {}; names.forEach(n => { const p = M.players.find(x => x.name === n), g = evGroup(evNac(p.id), t.date); if (g) cnt[g.k] = (cnt[g.k] || 0) + 1; });
  const top = Object.entries(cnt).sort((a2, b2) => b2[1] - a2[1])[0], G = top ? top[0] : null;
  const team = EV_QUAL.map(([q, es, en, keys]) => {
    const scs = keys.map(k => { const vs = names.map(n => t.res[n][k]).filter(v => v != null && v !== '').map(Number), st = evBatStats(t, k); return vs.length && st ? evScore(k, mean(vs), G, st.mu, st.sd) : null; }).filter(v => v != null);
    return { q, label: EV(es, en), has: keys.some(k => evBatStats(t, k)), score: scs.length ? mean(scs) : null };
  });
  const v = team.filter(x => x.has && x.score != null).map(x => x.score);
  return { team, axes: team.filter(x => x.has), G, index: v.length ? Math.round(mean(v)) : null };
}
function evImproved(M, t, prevT) {
  if (!prevT) return [];
  return M.players.filter(p => p.estado !== 'Baja' && t.res[p.name] && prevT.res[p.name]).map(p => {
    const a2 = evQualAt(M, p, prevT), b2 = evQualAt(M, p, t);
    return a2 && b2 && a2.index != null && b2.index != null ? { p, from: a2.index, to: b2.index, d: b2.index - a2.index } : null;
  }).filter(Boolean).sort((x, y) => y.d - x.d);
}
function evPodium(M, t, prevT) {
  const list = evImproved(M, t, prevT).filter(x => x.d > 0).slice(0, 3); if (!list.length) return null;
  const order = [list[1], list[0], list[2]], med = ['🥈', '🥇', '🥉'], hgt = [74, 100, 56];
  return h('div', { class: 'panel section-gap' }, h('h3', null, EV('Los que más han mejorado', 'Most improved')),
    h('div', { class: 'sub', style: 'margin:-6px 0 10px' }, EV(`Subida del índice físico desde el ${ddmmyy(prevT.date)}`, `Fitness index gain since ${ddmmyy(prevT.date)}`)),
    h('div', { class: 'ev-podium' }, order.map((x, i) => x ? h('button', { type: 'button', class: 'ev-pod', onclick: () => { UI.evPlayer = x.p.name; UI.evTab = 'jug'; route(); scrollTo(0, 0); } },
      h('div', { class: 'ev-pm' }, med[i]), h('div', { class: 'ev-pn' }, x.p.name), h('div', { class: 'ev-pd' }, '+' + x.d),
      h('div', { class: 'ev-pb p' + i, style: `height:${hgt[i]}px` }, h('small', null, x.from + ' → ' + x.to))) : h('div'))));
}
// próxima evaluación (aviso en «Hoy»)
function evNextBox(M) {
  const nx = evCfg().next, today = todaySerial(), edit = canEdit();
  const left = nx != null ? nx - today : null;
  const pill = left == null ? null : h('span', { class: 'pill ' + (left < 0 ? 'z-bad' : left <= 7 ? 'z-warn' : 'z-none') }, left < 0 ? EV(`pasada hace ${-left} d`, `${-left} d overdue`) : left === 0 ? EV('hoy', 'today') : EV(`en ${left} días`, `in ${left} days`));
  return h('div', { class: 'ev-next' }, h('span', null, '📅 ', h('b', null, EV('Próxima evaluación', 'Next assessment'))),
    edit ? h('input', { type: 'date', value: nx != null ? isoOf(nx) : '', 'aria-label': EV('Fecha de la próxima evaluación', 'Next assessment date'), onchange: async e => { const v = e.target.value ? serialOf(e.target.value) : null; try { await evSave({ next: v }); toast(v != null ? EV('Te lo recordaré en «Hoy» la semana antes', 'You will get a reminder in “Today” the week before') : EV('Fecha quitada', 'Date removed')); } catch (er) { toast(errText(er), true); } } })
      : h('span', null, nx != null ? ddmmyy(nx) : '—'), pill);
}
const todayCard32 = todayCard;
todayCard = function (M) {
  const el = todayCard32(M);
  try {
    const nx = evCfg().next, left = nx != null ? nx - todaySerial() : null;
    if (el && left != null && left <= 7) {
      const row = h('div', { class: 'td-row' }, h('span', { class: 'td-ic' + (left < 0 ? ' warn' : '') }, '⏱'),
        h('span', { class: 'td-tx' }, h('b', null, left < 0 ? EV('Evaluación física pendiente', 'Fitness assessment overdue') : left === 0 ? EV('Hoy toca evaluación física', 'Fitness assessment today') : EV(`Evaluación física en ${left} días`, `Fitness assessment in ${left} days`)), h('small', null, ' · ' + ddmm(nx))),
        h('button', { class: 'btn sm primary', type: 'button', onclick: () => { if (typeof tbClose === 'function') tbClose(); UI.evTab = 'res'; if (left <= 0) { UI.editTest = 'new'; UI.editing = true; } location.hash === '#tests' ? route() : (location.hash = 'tests'); } }, left <= 0 ? EV('Empezar', 'Start') : EV('Ver', 'View')));
      const pend = el.querySelector('.td-pend'); pend ? pend.before(row) : el.append(row);
    }
  } catch (e) { console.error(e); }
  return el;
};

/* ---------- informe del equipo para el club ---------- */
function evPdfRadarAt(K, axes, series, cx, cy, R) {
  const { doc } = K, z = K.zone, n = axes.length; if (n < 3) return;
  const mix = (c, w) => c.map(v => Math.round(v * (1 - w) + 255 * w));
  const ang = k => -Math.PI / 2 + k * 2 * Math.PI / n, pt = (k, sc) => [cx + Math.cos(ang(k)) * R * sc / 100, cy + Math.sin(ang(k)) * R * sc / 100];
  const poly = (scs, style) => { const pts = scs.map((v, k) => pt(k, v == null ? 0 : v)); doc.lines(pts.slice(1).map((q, k) => [q[0] - pts[k][0], q[1] - pts[k][1]]), pts[0][0], pts[0][1], [1, 1], style, true); };
  const same = r => axes.map(() => r);
  doc.setFillColor(...mix(z.ok, .85)); poly(same(100), 'F'); doc.setFillColor(...mix(z.warn, .85)); poly(same(66.6), 'F'); doc.setFillColor(...mix(z.bad, .86)); poly(same(33.3), 'F');
  const first = series[0];
  if (first && first.fill) { let gs = false; try { doc.setGState(new doc.GState({ opacity: .3 })); gs = true; } catch (_) {} doc.setFillColor(...(gs ? first.color : mix(first.color, .65))); poly(first.scores, 'F'); if (gs) try { doc.setGState(new doc.GState({ opacity: 1 })); } catch (_) {} }
  doc.setDrawColor(205, 212, 208); doc.setLineWidth(.2); [33.3, 66.6, 100].forEach(r => poly(same(r), 'S'));
  axes.forEach((_, k) => { const [x, y] = pt(k, 100); doc.line(cx, cy, x, y); });
  series.forEach(sr => { if (sr.scores.some(v => v == null)) return; doc.setDrawColor(...sr.color); doc.setLineWidth(sr.w || .9); if (sr.dash && doc.setLineDashPattern) doc.setLineDashPattern([1.6, 1.2], 0); poly(sr.scores, 'S'); if (doc.setLineDashPattern) doc.setLineDashPattern([], 0); });
  doc.setLineWidth(.2);
  axes.forEach((x, k) => {
    const [lx, ly] = pt(k, 122), al = Math.abs(lx - cx) < 3 ? 'center' : lx > cx ? 'left' : 'right', yy = ly + (ly < cy - 8 ? -2.5 : ly > cy + 8 ? 2.5 : .5);
    K.text(x.label, lx, yy, { bold: true, size: 8, align: al === 'left' ? undefined : al });
    if (first) { const v = first.scores[k]; K.text(v != null ? String(Math.round(v)) : '—', lx, yy + 4, { bold: true, size: 9, color: first.color, align: al === 'left' ? undefined : al }); }
  });
}
async function evTeamPdf(t, btn) {
  const M = evM(), cfg = M.cfg;
  const dl = await window.claude?.use?.('downloads');
  const t0 = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = EV('Generando…', 'Generating…'); }
  try {
    const lib = await loadJsPdf(); const K = repKit(lib), { doc } = K, z = K.zone;
    const mix = (c, w) => c.map(v => Math.round(v * (1 - w) + 255 * w));
    const LVP = sc => [z.bad, z.warn, z.ok][evScoreLv(sc)] || z.none;
    const td = evTestDoc(t.id), ti = M.tests.findIndex(x => x.id === t.id), prevT = M.tests[ti - 1] || null;
    const players = M.players.filter(p => t.res[p.name]);
    const TQ = evTeamQ(M, t);
    // portada
    const HB = 44;
    doc.setFillColor(...K.accent); doc.rect(0, 0, K.PW, HB, 'F'); doc.setFillColor(...mix(K.accent, .18)); doc.rect(0, HB - 3, K.PW, 3, 'F');
    const crest = M.isExt ? null : document.querySelector('.crest'); let tx = K.ML;
    if (crest && /^data:image\/(png|jpe?g)/i.test(crest.src || '')) { try { doc.setFillColor(255, 255, 255); doc.roundedRect(K.ML, 9, 26, 26, 3, 3, 'F'); doc.addImage(crest.src, /png/i.test(crest.src.slice(0, 20)) ? 'PNG' : 'JPEG', K.ML + 2, 11, 22, 22); tx = K.ML + 31; } catch (_) {} }
    K.text(EV('INFORME DE EVALUACIÓN FÍSICA', 'FITNESS ASSESSMENT REPORT'), tx, 15, { bold: true, size: 9, color: mix(K.accent, .7) });
    K.text(K.fit(cfg.team, 150, { bold: true, size: 22 }), tx, 26, { bold: true, size: 22, color: [255, 255, 255] });
    K.text([t.nombre || evMomLabel(td.momento), ddmmyy(t.date), cfg.season ? EV('Temporada ', 'Season ') + cfg.season : null].filter(Boolean).join('  ·  '), tx, 34, { size: 10, color: mix(K.accent, .75) });
    K.y = HB + 10;
    const best = TQ.axes.filter(x => x.score != null).sort((a2, b2) => b2.score - a2.score)[0], worst = TQ.axes.filter(x => x.score != null).sort((a2, b2) => a2.score - b2.score)[0];
    const rows = players.map(p => ({ p, Q: evQualAt(M, p, t) })).filter(x => x.Q).sort((a2, b2) => (b2.Q.index ?? -1) - (a2.Q.index ?? -1));
    K.kpis([
      { l: EV('Jugadores evaluados', 'Players assessed'), v: String(players.length), s: ddmmyy(t.date) },
      { l: EV('Índice físico medio', 'Average fitness index'), v: TQ.index != null ? String(TQ.index) : '—', s: TQ.index != null ? EV(['Nivel bajo', 'Nivel medio', 'Nivel alto'][evScoreLv(TQ.index)], ['Low', 'Average', 'High'][evScoreLv(TQ.index)]) : '', fill: TQ.index != null ? LVP(TQ.index) : null },
      { l: EV('Punto fuerte del equipo', 'Team strength'), v: best ? best.label : '—', s: best ? Math.round(best.score) + ' / 100' : '', fill: z.ok },
      { l: EV('A mejorar', 'To improve'), v: worst && worst !== best ? worst.label : '—', s: worst && worst !== best ? Math.round(worst.score) + ' / 100' : '', fill: z.bad }], 4);
    // estrella del equipo y por líneas
    const top = K.y + 2, LINES = [['POR', [242, 183, 5]], ['DF', [63, 100, 137]], ['MC', [142, 68, 173]], ['DL', [209, 73, 91]]];
    if (TQ.axes.length >= 3) {
      const ser = [{ scores: TQ.axes.map(x => x.score), color: K.accent, fill: true, w: 1.1 }];
      const leg = [];
      LINES.forEach(([l, c]) => { const ns = players.filter(p => p.line === l).map(p => p.name); if (!ns.length) return; const q = evTeamQ(M, t, ns); ser.push({ scores: TQ.axes.map(x => (q.team.find(y => y.q === x.q) || {}).score), color: c, w: .6 }); leg.push([l + ' (' + ns.length + ')', c]); });
      evPdfRadarAt(K, TQ.axes, ser, K.ML + 50, top + 40, 31);
      // leyenda de líneas
      let lx = K.ML + 8; const ly = top + 92;
      [[EV('Equipo', 'Team'), K.accent], ...leg].forEach(([l, c]) => { doc.setDrawColor(...c); doc.setLineWidth(1); doc.line(lx, ly - 1, lx + 5, ly - 1); doc.setLineWidth(.2); K.text(l, lx + 6.5, ly, { size: 6.8, color: K.muted }); K.font({ size: 6.8 }); lx += 11 + doc.getTextWidth(l); });
      // a la derecha: mejores por cualidad
      const rx = K.ML + 108, rw = K.PW - K.MR - rx; let yy = top + 2;
      K.text(EV('LÍDERES POR CUALIDAD', 'LEADERS BY QUALITY'), rx, yy, { bold: true, size: 8, color: K.muted }); yy += 6;
      TQ.axes.forEach(x => {
        const ldr = rows.map(r => ({ p: r.p, v: (r.Q.qs.find(y => y.q === x.q) || {}).score })).filter(r => r.v != null).sort((a2, b2) => b2.v - a2.v).slice(0, 3);
        K.text(x.label, rx, yy, { bold: true, size: 8.5 }); yy += 4.4;
        K.text(ldr.map((r, i) => `${i + 1}. ${r.p.name} ${Math.round(r.v)}`).join('   '), rx, yy, { size: 7.6, color: K.muted }); yy += 6.6;
      });
      K.y = Math.max(top + 98, yy + 2);
    }
    // ranking con todas las cualidades
    K.h2(EV('Clasificación por índice físico', 'Ranking by fitness index'), EV('0–100 · 33–66 = nivel medio para su edad', '0–100 · 33–66 = average for age'));
    const qcols = TQ.axes;
    K.table(['#', EV('Jugador', 'Player'), EV('Pos.', 'Pos.'), EV('Índice', 'Index'), ...qcols.map(x => EV(...EV_ABBR[x.q]))],
      rows.map((r, i) => [String(i + 1), r.p.name, r.p.pos || '', r.Q.index != null ? { t: String(r.Q.index), fill: LVP(r.Q.index) } : '—',
        ...qcols.map(x => { const v = (r.Q.qs.find(y => y.q === x.q) || {}).score; return v != null ? { t: String(Math.round(v)), fill: LVP(v) } : '—'; })]),
      [8, 50, 16, 22, ...qcols.map(() => (K.CW - 96) / qcols.length)], ['r', 'l', 'l', 'r', ...qcols.map(() => 'r')]);
    const imp = evImproved(M, t, prevT);
    if (imp.length) {
      K.h2(EV('Evolución desde la evaluación anterior', 'Change since previous assessment'), ddmmyy(prevT.date) + '  >  ' + ddmmyy(t.date));
      const up = imp.filter(x => x.d > 0).slice(0, 5), dn = imp.filter(x => x.d < 0).slice(-3).reverse();
      K.table([EV('Más mejoran', 'Most improved'), EV('Antes', 'Before'), EV('Ahora', 'Now'), EV('Cambio', 'Change')], up.map(x => [x.p.name, String(x.from), String(x.to), { t: '+' + x.d, fill: z.ok }]), [70, 30, 30, 52]);
      if (dn.length) K.table([EV('Bajan', 'Dropped'), EV('Antes', 'Before'), EV('Ahora', 'Now'), EV('Cambio', 'Change')], dn.map(x => [x.p.name, String(x.from), String(x.to), { t: String(x.d), fill: z.bad }]), [70, 30, 30, 52]);
    }
    // cómo leer el informe (para el club y las familias)
    K.h2(EV('Cómo leer este informe', 'How to read this report'));
    K.para(EV('Cada jugador tiene un índice físico de 0 a 100, que es la media de sus cualidades. Cada cualidad sale de sus tests y se compara con el baremo de su edad: por debajo de 33 es nivel bajo, de 33 a 66 medio y por encima de 66 alto. Si falta el año de nacimiento, se compara con la media del equipo (50).', 'Each player has a fitness index 0–100, the average of their qualities. Each quality comes from its tests and is compared with age norms: below 33 low, 33–66 average, above 66 high. Without a birth year, it is compared with the team average (50).'));
    K.y += 1;
    K.table([EV('Cualidad', 'Quality'), EV('Tests', 'Tests'), EV('Qué indica', 'What it shows')], EV_QUAL.filter(([q]) => TQ.axes.some(x => x.q === q)).map(([q, es, en, keys]) => [EV(es, en), keys.map(k => evName(k)).join(', '), EV({ fue: 'Fuerza máxima o de agarre: duelos, protección del balón, prevención', flx: 'Rango de movimiento, prevención de lesiones', pot: 'Fuerza explosiva de piernas: salto, golpeo, duelos', acc: 'Arrancar rápido en los primeros metros', vel: 'Velocidad máxima en carrera', cod: 'Frenar y cambiar de dirección', res: 'Aguantar esfuerzos repetidos y recuperar' }[q], { fue: 'Maximal or grip strength', flx: 'Range of motion, injury prevention', pot: 'Explosive leg strength', acc: 'Quick start over the first metres', vel: 'Top running speed', cod: 'Braking and changing direction', res: 'Repeated efforts and recovery' }[q])]), [34, 54, 94], ['l', 'l', 'l']);
    K.para(EV('Carta del jugador: oro con índice de 67 o más, plata de 33 a 66 y bronce por debajo. Los baremos son orientativos y los ajusta el preparador físico del club.', 'Player card: gold 67+, silver 33–66, bronze below. Norms are a guide set by the club fitness coach.'), { size: 7.5, color: K.muted });
    // una página por jugador
    for (const r of rows) { doc.addPage(); K.y = 16; await evPdfDraw(K, M, r.p); }
    evPdfFooter(K, t.nombre || evMomLabel(td.momento) || ddmmyy(t.date));
    await wrShareOrSave(doc, `Evaluacion_fisica_${(cfg.team || 'equipo').replace(/[^\wÁÉÍÓÚÑáéíóúñ]+/g, '_')}_${ddmmyy(t.date).replace(/\//g, '-')}.pdf`, false, dl);
  } catch (e) { console.error(e); toast(EV('No se pudo generar el informe', 'Could not create the report'), true); }
  finally { if (btn) { btn.disabled = false; btn.textContent = t0; } }
}

/* ---------- baremos calculados con los datos propios ---------- */
const EV_MIN_N = 6;   // jugadores mínimos por edad para proponer un baremo
function evNormsFromData(k) {
  const f = evField(k); if (!f || !f[3]) return {};
  const last = {};  // último valor de cada jugador (de tu equipo y de los otros equipos evaluados)
  (currentDocs().tests || []).filter(t => t.date != null).sort((a, b) => a.date - b.date).forEach(t => {
    for (const [pid, r] of Object.entries(t.results || {})) { const v = num(r[k]); if (v == null) continue; const g = evGroup(evNac(pid), t.date); if (g) last[pid] = { v, gk: g.k }; }
  });
  const by = {}; Object.values(last).forEach(x => (by[x.gk] = by[x.gk] || []).push(x.v));
  const q = (xs, p) => { const a = xs.slice().sort((x, y) => x - y), i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };
  const rd = v => +v.toFixed(f[4] != null ? Math.max(f[4], 0) : 1);
  const out = {};
  for (const [gk, xs] of Object.entries(by)) {
    if (xs.length < EV_MIN_N) { out[gk] = { n: xs.length }; continue; }
    const p33 = rd(q(xs, 1 / 3)), p67 = rd(q(xs, 2 / 3));
    out[gk] = { n: xs.length, norm: f[3] > 0 ? [p33, p67] : [p67, p33] };
  }
  return out;
}

/* ---------- vista ---------- */
function evSpark(list, better) {
  const W = 220, H = 64, P = 6;
  const vs = list.flatMap(x => [x.v, x.mean]).filter(v => v != null);
  let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 1e-6) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * .15; lo -= pad; hi += pad;
  const X = i => list.length === 1 ? W / 2 : P + i * (W - 2 * P) / (list.length - 1);
  const Y = v => better < 0 ? P + (v - lo) / (hi - lo) * (H - 2 * P) : H - P - (v - lo) / (hi - lo) * (H - 2 * P); // arriba siempre es mejor
  const s = (t, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ev-spark', role: 'img', 'aria-label': EV('Evolución', 'Progress') });
  const mp = list.filter(x => x.mean != null);
  if (mp.length > 1) svg.append(s('polyline', { points: list.map((x, i) => x.mean != null ? X(i) + ',' + Y(x.mean) : '').filter(Boolean).join(' '), class: 'ev-mean' }));
  if (list.length > 1) svg.append(s('polyline', { points: list.map((x, i) => X(i) + ',' + Y(x.v)).join(' '), class: 'ev-line' }));
  list.forEach((x, i) => { if (x.mean != null && mp.length === 1) svg.append(s('line', { x1: X(i) - 14, x2: X(i) + 14, y1: Y(x.mean), y2: Y(x.mean), class: 'ev-mean' })); svg.append(s('circle', { cx: X(i), cy: Y(x.v), r: 3.4, class: 'ev-dot' })); });
  return svg;
}
function evTabs() {
  const tabs = [['res', EV('Resultados', 'Results')], ['jug', EV('Por jugador', 'By player')], ...(UI.evGroup ? [['nac', EV('Jugadores', 'Players')]] : []), ['cfg', EV('Tests y baremos', 'Tests & norms')]];
  return h('div', { class: 'chips ev-tabs', role: 'tablist' }, tabs.map(([k, l]) => h('button', { class: 'chip', type: 'button', role: 'tab', 'aria-selected': UI.evTab === k ? 'true' : 'false', 'aria-pressed': UI.evTab === k ? 'true' : 'false', onclick: () => { UI.evTab = k; route(); } }, h('span', { class: 'sc' }, l))));
}
function evNacBanner(M) {
  const miss = M.players.filter(p => p.estado !== 'Baja' && !evNac(p.id));
  if (!miss.length) return null;
  return h('div', { class: 'info section-gap', style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' },
    h('span', { style: 'flex:1 1 240px' }, EV(`${miss.length === M.players.filter(p => p.estado !== 'Baja').length ? 'Ningún jugador tiene' : miss.length + (miss.length === 1 ? ' jugador no tiene' : ' jugadores no tienen')} año de nacimiento: sin él no sale el semáforo de los baremos (sí la comparación con la media).`,
      `${miss.length} player(s) have no birth year: without it there is no traffic light (the team-average comparison still works).`)),
    canEdit() ? h('button', { class: 'btn sm', type: 'button', onclick: () => { UI.evTab = 'nac'; route(); } }, UI.evGroup ? EV('Editar jugadores', 'Edit players') : EV('Poner años de nacimiento', 'Add birth years')) : null);
}
function evContextBar() {
  const gs = evGroups(), cur = UI.evGroup || '';
  const own = MODEL ? MODEL.cfg.team : EV('Mi equipo', 'My team');
  const sel = h('select', { class: 'f ev-ctx-sel', 'aria-label': EV('Equipo que evalúas', 'Team being assessed'), onchange: e => {
    const v = e.target.value;
    if (v === '__new') { UI.evTab = 'newgrp'; route(); return; }
    UI.evGroup = v || null; UI.testId = null; UI.evPlayer = null; if (UI.evTab === 'nac' && !UI.evGroup) UI.evTab = 'res'; if (UI.evTab === 'newgrp') UI.evTab = 'res'; route(); } },
    h('option', { value: '', selected: !cur }, '🏠 ' + own + EV(' (mi equipo)', ' (my team)')),
    gs.length ? h('optgroup', { label: EV('Otros equipos', 'Other teams') }, gs.map(g => h('option', { value: g.id, selected: cur === g.id }, '🏟️ ' + g.name + ` (${(g.players || []).length})`))) : null,
    canEdit() ? h('option', { value: '__new' }, EV('+ Evaluar otro equipo…', '+ Assess another team…')) : null);
  return h('div', { class: 'ev-ctx' + (cur ? ' ext' : '') }, h('span', { class: 'ev-ctx-l' }, EV('Evaluando a', 'Assessing')), sel,
    cur ? h('span', { class: 'ev-ctx-n' }, EV('Sus datos van aparte: no se mezclan con tu equipo ni con su control de carga.', 'Kept separate from your team and its load data.')) : null);
}
function evNewGroupView(main) {
  const nm = h('input', { type: 'text', class: 'nt-in', maxlength: 40, placeholder: EV('Ej.: CD Ejemplo · Cadete A', 'e.g. Example FC · U16 A'), 'aria-label': EV('Nombre del equipo', 'Team name') });
  const go = async () => {
    const name = nm.value.trim(); if (!name) { toast(EV('Pon el nombre del equipo', 'Add the team name'), true); return; }
    const g = { id: 'g_' + Math.random().toString(36).slice(2, 9), name, players: [] };
    try { await evSave({ groups: evGroups().concat([g]) }); UI.evGroup = g.id; UI.evTab = 'nac'; UI.testId = null; route(); } catch (er) { toast(errText(er), true); }
  };
  nm.onkeydown = e => { if (e.key === 'Enter') go(); };
  main.append(h('div', { class: 'panel section-gap' }, h('h3', null, EV('Evaluar otro equipo', 'Assess another team')),
    h('div', { class: 'sub', style: 'margin:-6px 0 12px' }, EV('Para un club o equipo que no llevas: escribes sus jugadores, haces la batería y le entregas los informes con su nombre. No toca nada de tu equipo.', 'For a club or team you do not coach: add its players, run the battery and hand over the reports. Nothing in your team changes.')),
    h('div', { class: 'controls', style: 'flex-wrap:wrap;gap:8px' }, nm, h('button', { class: 'btn primary', type: 'button', onclick: go }, EV('Crear y añadir jugadores', 'Create and add players')),
      h('button', { class: 'btn', type: 'button', onclick: () => { UI.evTab = 'res'; route(); } }, EV('Cancelar', 'Cancel')))));
  setTimeout(() => nm.focus(), 50);
}
function vEval(main0) {
  const M = evM(), edit = canEdit();
  // todo dentro de un contenedor propio: textos ya traducidos y, en otros equipos, sin las camisetas de tu plantilla
  const main = h('div', { 'data-noi18n': '' }); if (M && M.isExt) main.setAttribute('data-noshirt', ''); main0.append(main);
  if (UI.editTest) return evEditTest(main, UI.editTest);
  UI.evTab = UI.evTab || 'res';
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, EV('Evaluación física', 'Fitness assessment')),
    h('div', { class: 'sub' }, EV('Batería de tests por jugador y fecha, baremos por edad, evolución e informe para el club', 'Tests by player and date, age norms, progress and a report for the club'))),
    edit ? h('button', { class: 'btn primary', type: 'button', onclick: () => { UI.editTest = 'new'; UI.editing = true; route(); } }, EV('+ Nueva evaluación', '+ New assessment')) : null));
  main.append(evContextBar(), evTabs());
  if (UI.evTab === 'newgrp') return evNewGroupView(main);
  if (UI.evTab === 'nac') return evNacView(main);
  if (UI.evTab === 'cfg') return evCfgView(main);
  const ban0 = evNacBanner(M);
  if (!M.tests.length) {
    const step = (n2, t, d, act) => h('div', { class: 'ev-step' }, h('span', { class: 'ev-sn' }, n2), h('div', null, h('b', null, t), h('div', { class: 'sub' }, d), act || null));
    const nacN = M.players.filter(p => p.estado !== 'Baja' && evNac(p.id)).length;
    main.append(h('div', { class: 'panel section-gap ev-empty' },
      h('div', { class: 'ev-eh' }, h('div', null, h('h3', null, EV('Evalúa a tu plantilla en 3 pasos', 'Assess your squad in 3 steps')),
        h('div', { class: 'sub' }, EV('Cada jugador tendrá su carta, su gráfico en estrella y un informe en PDF para el club.', 'Each player gets a card, a star chart and a PDF report for the club.'))),
        h('div', { class: 'ev-emoji', 'aria-hidden': 'true' }, '⭐')),
      !M.isExt && !M.players.length ? step(1, EV('Tu plantilla', 'Your squad'), EV('Tu equipo aún no tiene jugadores. Añádelos en Plantilla, o evalúa a otro equipo desde «Evaluando a» (arriba).', 'Your team has no players yet. Add them in Roster, or assess another team from “Assessing” above.'), h('div', { class: 'controls', style: 'margin-top:6px;flex-wrap:wrap;gap:6px' }, h('button', { class: 'btn sm', type: 'button', onclick: () => { location.hash = 'plantilla'; } }, EV('Ir a Plantilla', 'Go to Roster')), canEdit() ? h('button', { class: 'btn sm primary', type: 'button', onclick: () => { UI.evTab = 'newgrp'; route(); } }, EV('Evaluar otro equipo', 'Assess another team')) : null)) :
      M.isExt ? step(1, EV('Jugadores', 'Players'), EV(`Escribe los jugadores de ${M.group.name}: nombre, dorsal, demarcación y año. Tienes ${M.players.length}.`, `Add the players of ${M.group.name}. ${M.players.length} so far.`), canEdit() ? h('button', { class: 'btn sm', type: 'button', style: 'margin-top:6px', onclick: () => { UI.evTab = 'nac'; route(); } }, EV('Escribir jugadores', 'Add players')) : null) :
      step(1, EV('Años de nacimiento', 'Birth years'), EV(`Para comparar con el baremo de su edad. Tienes ${nacN} de ${M.players.filter(p => p.estado !== 'Baja').length}.`, `To compare with age norms. ${nacN} of ${M.players.filter(p => p.estado !== 'Baja').length} done.`), canEdit() ? h('button', { class: 'btn sm', type: 'button', style: 'margin-top:6px', onclick: () => { UI.evTab = 'nac'; route(); } }, EV('Ponerlos', 'Add them')) : null),
      step(2, EV('Elige la batería', 'Pick the battery'), EV('Todos los tests son opcionales: deja solo los que vayas a hacer y añade 30 m, 505, Yo-Yo o los tuyos propios.', 'All tests are optional: keep only the ones you run and add 30 m, 505, Yo-Yo or your own.'), h('button', { class: 'btn sm', type: 'button', style: 'margin-top:6px', onclick: () => { UI.evTab = 'cfg'; route(); } }, EV('Ver tests y protocolos', 'See tests & protocols'))),
      step(3, EV('Apunta los resultados en el campo', 'Log results on the pitch'), EV('Por test, jugador a jugador, con 1 o 3 intentos (se guarda el mejor).', 'Test by test, player by player, with 1 or 3 tries (best is kept).'), canEdit() ? h('button', { class: 'btn sm primary', type: 'button', style: 'margin-top:6px', onclick: () => { UI.editTest = 'new'; UI.editing = true; route(); } }, EV('+ Nueva evaluación', '+ New assessment')) : null)));
    return;
  }
  if (ban0) main.append(ban0);
  if (UI.evTab === 'jug') return evPlayerView(main);
  evResultsView(main);
}
function evResultsView(main) {
  const M = evM(), edit = canEdit();
  if (!UI.testId || !M.tests.find(t => t.id === UI.testId)) UI.testId = M.tests[M.tests.length - 1].id;
  const ti = M.tests.findIndex(t => t.id === UI.testId), t = M.tests[ti], prevT = M.tests[ti - 1] || null, td = evTestDoc(t.id);
  main.append(evNextBox(M));
  main.append(h('div', { class: 'chips section-gap', role: 'group', 'aria-label': EV('Evaluaciones', 'Assessments') }, M.tests.map(x => { const xd = evTestDoc(x.id);
    return h('button', { class: 'chip', type: 'button', 'aria-pressed': x.id === t.id ? 'true' : 'false', onclick: () => { UI.testId = x.id; route(); } },
      h('span', { class: 'j' }, ddmmyy(x.date)), h('span', { class: 'sc', style: 'font-size:.85rem' }, x.nombre || evMomLabel(xd.momento) || EV('Evaluación', 'Assessment')), h('span', { class: 'bar' })); })));
  const names = M.players.filter(p => t.res[p.name]).map(p => p.name);
  const has = k => names.some(n => t.res[n][k] != null && t.res[n][k] !== '');
  // primero los tests con baremo (en el móvil son los que se ven en cada tarjeta) y al final peso, altura e IMC
  const cols = [...TEST_FIELDS.filter(f => f[3]), ...TEST_FIELDS.filter(f => !f[3]), ['imc', 'IMC', '', 0, 1]].filter(([k]) => has(k));
  const tb = h('tbody', null, names.map(n => {
    const p = M.players.find(x => x.name === n), r = t.res[n], pr = prevT && prevT.res[n], g = evGroup(evNac(p.id), t.date);
    return h('tr', null, h('td', { class: 'name' }, M.isExt && typeof miniShirt === 'function' ? miniShirt(p.dorsal ?? '', p.pos === 'POR') : null, n, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, g ? g.label : p.pos)),
      cols.map(([k, , , b, dec]) => { const lv = g ? evLevel(k, r[k], g.k) : null;
        return h('td', { class: lv != null ? 'ev-c ev-l' + lv : '', title: lv != null ? EV(EV_LV[lv][0], EV_LV[lv][1]) : '' }, fmtT(r[k], dec), deltaEl(r[k], pr && pr[k], b, dec)); }));
  }));
  const meanRow = (label, list) => h('tr', { style: 'background:var(--line-2)' }, h('td', { class: 'name' }, label),
    cols.map(([k, , , , dec]) => { const vs = list.map(n => t.res[n][k]).filter(v => v != null && v !== ''); return h('td', null, vs.length ? fmtT(mean(vs.map(Number)), dec) : '—'); }));
  const lines = ['POR', 'DF', 'MC', 'DL'].map(l => [l, names.filter(n => (M.players.find(p => p.name === n) || {}).line === l)]).filter(([, l]) => l.length);
  main.append(h('div', { class: 'panel section-gap' },
    h('h3', null, [t.nombre || evMomLabel(td.momento), ddmmyy(t.date)].filter(Boolean).join(' · ') + (prevT ? EV(` · comparado con ${ddmmyy(prevT.date)}`, ` · vs ${ddmmyy(prevT.date)}`) : '')),
    h('div', { class: 'tablewrap' }, h('table', { class: 'ev-table' },
      h('thead', null, h('tr', null, h('th', null, EV('Jugador', 'Player')), cols.map(([k, l, u]) => h('th', null, l + (u ? ` (${u})` : ''))))),
      tb, h('tfoot', null, meanRow(EV('Media equipo', 'Team average'), names), lines.map(([l, list]) => meanRow(EV('Media ', 'Average ') + l, list))))),
    h('div', { class: 'ev-legend' }, EV_LV.map((x, i) => h('span', null, h('i', { class: 'ev-sw ev-l' + i }), EV(x[0], x[1]))),
      h('span', { class: 'muted' }, EV('según su edad · ▲▼ cambio respecto a la evaluación anterior', 'for their age · ▲▼ change vs previous assessment'))),
    h('div', { class: 'bar-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: e => evTeamPdf(t, e.currentTarget) }, EV('📘 Informe del equipo (PDF)', '📘 Team report (PDF)')),
      edit ? h('button', { class: 'btn', type: 'button', onclick: () => { UI.editTest = t.id; UI.editing = true; route(); } }, EV('Editar esta evaluación', 'Edit this assessment')) : null)));
  const pod = evPodium(M, t, prevT); if (pod) main.append(pod);
  const tr = evTeamRadar(M, t); if (tr) main.append(tr);
  const rk = evRanking(M); if (rk) main.append(rk);
}
function evPlayerView(main) {
  const M = evM();
  const pls = M.players.filter(p => M.tests.some(t => t.res[p.name]));
  if (!pls.length) { main.append(emptyBox('stopwatch', EV('Sin resultados todavía', 'No results yet'))); return; }
  if (!UI.evPlayer || !pls.some(p => p.name === UI.evPlayer)) UI.evPlayer = (pls.find(p => p.name === UI.player) || pls[0]).name;
  const p = pls.find(x => x.name === UI.evPlayer), prof = evProfile(M, p), risk = evLoadRisk(M, p, prof);
  const sel = h('select', { class: 'f', 'aria-label': EV('Jugador', 'Player'), onchange: e => { UI.evPlayer = e.target.value; route(); } }, pls.map(x => h('option', { value: x.name, selected: x.name === p.name }, (x.dorsal != null ? x.dorsal + ' · ' : '') + x.name)));
  const pdfBtn = h('button', { class: 'btn primary', type: 'button', onclick: e => evPdf(p, e.currentTarget) }, EV('📄 Informe PDF', '📄 PDF report'));
  main.append(h('div', { class: 'controls section-gap', style: 'flex-wrap:wrap;gap:8px' }, sel, pdfBtn), evHero(M, p, prof, evQualities(prof)));
  if (risk) main.append(h('div', { class: 'warnbox section-gap' }, h('b', null, EV('⚠️ Resistencia baja y carga alta. ', '⚠️ Low endurance, high load. ')),
    EV(`Su ${evName(risk.aer.k)} está ${risk.aer.lv === 0 ? 'en nivel bajo' : 'por debajo de la media'} y esta semana lleva ${risk.why}. Conviene vigilar su carga y meter trabajo aeróbico progresivo.`, `${evName(risk.aer.k)} is ${risk.aer.lv === 0 ? 'low' : 'below average'} and this week: ${risk.why}. Watch the load and add progressive aerobic work.`)));
  const cards = prof.items.map(it => {
    const f = evField(it.k), d = it.prev ? it.last.v - it.prev.v : null;
    return h('div', { class: 'panel ev-card' },
      h('div', { class: 'ev-ch' }, h('b', null, evName(it.k)), evLvPill(it.lv)),
      evGauge(it) || h('div', { class: 'ev-v' }, evFmt(it.k, it.last.v), h('small', null, ' ' + evUnit(it.k))),
      h('div', { class: 'sub' }, [it.last.mean != null ? EV('Media equipo ', 'Team avg ') + evFmt(it.k, it.last.mean) + (it.vsMean != null ? ` (${it.vsMean >= 0 ? '+' : ''}${Math.round(it.vsMean)} %)` : '') : null,
        d != null ? EV('Antes ', 'Before ') + evFmt(it.k, it.prev.v) : null].filter(Boolean).join(' · ')),
      it.list.length ? evSpark(it.list, f[3]) : null,
      h('div', { class: 'ev-dates' }, it.list.map(x => h('span', null, ddmm(x.date)))));
  });
  main.append(h('h3', { class: 'section-gap', style: 'margin-bottom:8px' }, EV('Test a test', 'Test by test')), cards.length ? h('div', { class: 'ev-grid' }, ...cards) : emptyBox('stopwatch', EV('Sin tests con baremo', 'No graded tests')));
  main.append(h('div', { class: 'ev-legend' }, h('span', null, h('i', { class: 'ev-sw ev-me' }), EV('Jugador', 'Player')), h('span', null, h('i', { class: 'ev-sw ev-tm' }), EV('Media del equipo', 'Team average')), h('span', { class: 'muted' }, EV('Arriba siempre es mejor (también en los tiempos)', 'Up is always better (times too)'))));
  const list = (title, xs, empty) => h('div', { class: 'panel' }, h('h3', null, title), xs.length ? h('ul', { class: 'ev-ul' }, xs.map(x => h('li', null, x))) : h('div', { class: 'sub' }, empty));
  const sTxt = prof.strong.map(it => h('span', null, h('b', null, evName(it.k)), ': ' + evFmt(it.k, it.last.v) + ' ' + evUnit(it.k) + (it.lv === 2 ? EV(' (nivel alto para su edad)', ' (high for age)') : it.vsMean != null ? EV(` (${Math.round(it.vsMean)} % mejor que la media)`, ` (${Math.round(it.vsMean)} % above average)`) : '')));
  const wTxt = prof.weak.map(it => h('span', null, h('b', null, evName(it.k)), ': ' + evFmt(it.k, it.last.v) + ' ' + evUnit(it.k) + (it.lv === 0 ? EV(' (nivel bajo para su edad)', ' (low for age)') : it.vsMean != null ? EV(` (${Math.abs(Math.round(it.vsMean))} % por debajo de la media)`, ` (${Math.abs(Math.round(it.vsMean))} % below average)`) : '')));
  const tips = prof.weak.map(it => h('span', null, h('b', null, evName(it.k) + ': '), EV(...(EV_TIPS[it.k] || EV_TIP_CUSTOM))));
  main.append(h('div', { class: 'grid g2 section-gap' }, list(EV('Puntos fuertes', 'Strengths'), sTxt, EV('Ninguno destacado todavía.', 'None stand out yet.')), list(EV('A mejorar', 'To improve'), wTxt, EV('Nada por debajo de su nivel.', 'Nothing below level.'))),
    tips.length ? h('div', { class: 'panel section-gap' }, h('h3', null, EV('Cómo puede mejorar', 'How to improve')), h('ul', { class: 'ev-ul' }, tips.map(x => h('li', null, x)))) : null);
}
function evExtPlayersView(main, g) {
  const edit = canEdit(), y0 = sdate(todaySerial()).getUTCFullYear();
  const list = (g.players || []).map(p => ({ ...p }));
  const tb = h('tbody');
  const rowFor = p => {
    const tr = h('tr', { 'data-id': p.id });
    const name = h('input', { type: 'text', value: p.name || '', maxlength: 40, placeholder: EV('Nombre', 'Name'), class: 'ev-pn-in', 'aria-label': EV('Nombre', 'Name'), disabled: !edit });
    const dor = h('input', { type: 'number', class: 'n s', value: p.dorsal ?? '', placeholder: '#', 'aria-label': EV('Dorsal', 'Number'), disabled: !edit, style: 'width:56px' });
    const pos = h('select', { class: 'f', 'aria-label': EV('Demarcación', 'Position'), disabled: !edit }, h('option', { value: '' }, '—'), posList().map(x => h('option', { value: x, selected: p.pos === x }, x)));
    const nac = h('input', { type: 'number', class: 'n', value: p.nac || '', placeholder: String(y0 - 14), min: y0 - 60, max: y0 - 5, inputmode: 'numeric', 'aria-label': EV('Año de nacimiento', 'Birth year'), disabled: !edit, style: 'width:80px' });
    const del = edit ? h('button', { class: 'btn sm danger', type: 'button', 'aria-label': EV('Quitar jugador', 'Remove player'), onclick: () => tr.remove() }, '✕') : null;
    tr.append(h('td', null, dor), h('td', { class: 'l' }, name), h('td', null, pos), h('td', null, nac), h('td', null, del));
    return tr;
  };
  list.forEach(p => tb.append(rowFor(p)));
  const add = () => { const r = rowFor({ id: 'x_' + Math.random().toString(36).slice(2, 9) }); tb.append(r); r.querySelector('.ev-pn-in').focus(); };
  if (!list.length && edit) for (let i = 0; i < 5; i++) tb.append(rowFor({ id: 'x_' + Math.random().toString(36).slice(2, 9) }));
  const gname = h('input', { type: 'text', class: 'nt-in', value: g.name, maxlength: 40, 'aria-label': EV('Nombre del equipo', 'Team name'), disabled: !edit });
  const save = async btn => {
    const players = [], seen = new Set();
    for (const tr of tb.querySelectorAll('tr[data-id]')) {
      const [dor, name, pos, nac] = tr.querySelectorAll('input, select'), nm = name.value.trim(); if (!nm) continue;
      if (seen.has(nm.toLowerCase())) { toast(EV('Nombre repetido: ', 'Duplicate name: ') + nm, true); return; } seen.add(nm.toLowerCase());
      const yv = +nac.value;
      players.push({ id: tr.dataset.id, name: nm, dorsal: dor.value === '' ? null : +dor.value, pos: pos.value || '', nac: yv >= y0 - 60 && yv <= y0 - 5 ? yv : null });
    }
    const gs = evGroups().map(x => x.id === g.id ? { ...x, name: gname.value.trim() || x.name, players } : x);
    btn.disabled = true;
    try { await evSave({ groups: gs }); toast(EV(`${players.length} jugador${players.length === 1 ? '' : 'es'} guardado${players.length === 1 ? '' : 's'}`, `${players.length} player${players.length === 1 ? '' : 's'} saved`)); UI.evTab = 'res'; route(); } catch (er) { toast(errText(er), true); btn.disabled = false; }
  };
  const removeGroup = async () => {
    const n = ((currentDocs().tests) || []).filter(t => t.grupo === g.id);
    if (!confirm(EV(`¿Borrar «${g.name}», sus jugadores y sus ${n.length} evaluaciones? No se puede deshacer.`, `Delete “${g.name}”, its players and ${n.length} assessments? This cannot be undone.`))) return;
    try { for (const t of n) await deleteDoc('tests', t.id); await evSave({ groups: evGroups().filter(x => x.id !== g.id) }); UI.evGroup = null; UI.evTab = 'res'; toast(EV('Equipo borrado', 'Team deleted')); route(); } catch (er) { toast(errText(er), true); }
  };
  main.append(h('div', { class: 'panel section-gap', 'data-nomc': '' }, h('h3', null, EV('Jugadores de este equipo', 'Players of this team')),
    h('div', { class: 'sub', style: 'margin:-6px 0 10px' }, EV('Escribe o corrige los nombres cuando quieras. El año de nacimiento sirve para el baremo de su edad.', 'Type or fix names any time. Birth year is used for age norms.')),
    h('label', { class: 'f', style: 'display:block;margin-bottom:10px' }, EV('Nombre del equipo', 'Team name'), gname),
    h('div', { class: 'tablewrap' }, h('table', { class: 'ev-ptab' }, h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, EV('Nombre', 'Name')), h('th', null, EV('Pos.', 'Pos.')), h('th', null, EV('Año nac.', 'Birth yr')), h('th', null, ''))), tb)),
    edit ? h('div', { class: 'bar-actions' }, h('button', { class: 'btn', type: 'button', onclick: add }, EV('+ Añadir jugador', '+ Add player')),
      h('button', { class: 'btn primary', type: 'button', onclick: e => save(e.currentTarget) }, EV('Guardar jugadores', 'Save players')),
      h('button', { class: 'btn danger', type: 'button', onclick: removeGroup }, EV('Borrar este equipo', 'Delete this team'))) : null));
}
function evNacView(main) {
  if (UI.evGroup) { const g = evGroups().find(x => x.id === UI.evGroup); if (g) return evExtPlayersView(main, g); }
  const M = MODEL, edit = canEdit(), nac = { ...(evCfg().nac || {}) };
  const y0 = sdate(todaySerial()).getUTCFullYear();
  const rows = M.players.filter(p => p.estado !== 'Baja').map(p => {
    const inp = h('input', { type: 'number', inputmode: 'numeric', class: 'n', min: y0 - 60, max: y0 - 5, value: nac[p.id] || '', placeholder: String(y0 - 14), disabled: !edit, 'aria-label': EV('Año de nacimiento de ', 'Birth year of ') + p.name, style: 'width:90px' });
    const cat = h('span', { class: 'muted' }, (evGroup(nac[p.id]) || {}).label || '');
    inp.oninput = () => { const v = +inp.value; nac[p.id] = v >= y0 - 60 && v <= y0 - 5 ? v : null; cat.textContent = (evGroup(nac[p.id]) || {}).label || ''; };
    return h('tr', null, h('td', { class: 'name' }, (p.dorsal != null ? p.dorsal + ' · ' : '') + p.name), h('td', null, inp), h('td', null, cat));
  });
  main.append(h('div', { class: 'panel section-gap' }, h('h3', null, EV('Años de nacimiento', 'Birth years')),
    h('div', { class: 'sub', style: 'margin:-6px 0 10px' }, EV('Sirven para comparar cada resultado con el baremo de su edad. Los nombres y el resto de la ficha se cambian en Plantilla.', 'Used to compare each result with the norm for their age. You can also set them in Roster.')),
    h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null, h('th', null, EV('Jugador', 'Player')), h('th', null, EV('Año', 'Year')), h('th', null, EV('Categoría', 'Category')))), h('tbody', null, rows))),
    edit ? h('div', { class: 'bar-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: async e => { e.currentTarget.disabled = true; try { const clean0 = Object.fromEntries(Object.entries(nac).filter(([, v]) => v)); await evSave({ nac: clean0 }); toast(EV('Años guardados', 'Saved')); UI.evTab = 'res'; route(); } catch (er) { toast(errText(er), true); e.currentTarget.disabled = false; } } }, EV('Guardar', 'Save')),
      h('button', { class: 'btn', type: 'button', onclick: () => { UI.evTab = 'res'; route(); } }, EV('Cancelar', 'Cancel'))) : null));
}
function evCfgView(main) {
  const edit = canEdit(), e = evCfg(), extras = new Set(e.extras || []), custom = (e.custom || []).slice();
  const normsEd = k => {
    const f = evField(k); if (!f || !f[3]) return null;
    const cur = { ...((evCfg().norms || {})[k] || {}) };
    const grid = h('table', { class: 'ev-norms' }, h('thead', null, h('tr', null, h('th', null, EV('Edad', 'Age')), h('th', null, h('span', { class: 'pill z-bad ev-pill' }, EV('Bajo', 'Low')), f[3] > 0 ? ' <' : ' >'), h('th', null, h('span', { class: 'pill z-ok ev-pill' }, EV('Alto', 'High')), f[3] > 0 ? ' ≥' : ' ≤'))),
      h('tbody', null, EV_GROUPS.map(([gk, es, en]) => {
        const n = evNorm(k, gk) || ['', ''];
        const mk = i => h('input', { type: 'number', step: 'any', class: 'n', value: n[i] ?? '', disabled: !edit, style: 'width:76px', 'data-g': gk, 'data-i': i, 'aria-label': `${EV(es, en)} ${i ? EV('alto', 'high') : EV('bajo', 'low')}`,
          onchange: ev => { const v = ev.target.value === '' ? null : +ev.target.value; const pr = cur[gk] ? cur[gk].slice() : (evNorm(k, gk) || [null, null]).slice(); pr[i] = v; cur[gk] = pr; } });
        return h('tr', null, h('td', { class: 'name' }, EV(es, en)), h('td', null, mk(0)), h('td', null, mk(1)));
      })));
    const info = h('div', { class: 'sub', style: 'margin-top:6px' });
    const fromData = () => {
      const D = evNormsFromData(k), used = [], few = [];
      for (const [gk, es, en] of EV_GROUPS) {
        const d = D[gk]; if (!d) continue;
        if (!d.norm) { few.push(`${EV(es, en)} (${d.n})`); continue; }
        cur[gk] = d.norm.slice(); used.push(`${EV(es, en)}: ${d.n}`);
        grid.querySelectorAll(`input[data-g="${gk}"]`).forEach(inp => { inp.value = d.norm[+inp.dataset.i]; inp.classList.add('ev-new'); });
      }
      info.textContent = used.length ? EV(`Propuesta con tus datos (jugadores por edad → ${used.join(' · ')}). Un tercio queda en cada nivel. Revisa y pulsa «Guardar baremo».`, `Proposal from your data (${used.join(' · ')}). One third ends up in each level. Review and tap “Save norms”.`) + (few.length ? EV(` Sin datos suficientes (mínimo ${EV_MIN_N}): ${few.join(', ')}.`, ` Not enough data (min ${EV_MIN_N}): ${few.join(', ')}.`) : '')
        : EV(`Aún no hay datos suficientes: hacen falta al menos ${EV_MIN_N} jugadores de la misma edad con este test y año de nacimiento.`, `Not enough data yet: at least ${EV_MIN_N} same-age players with this test and a birth year.`);
    };
    return h('div', null, h('div', { class: 'sub', style: 'margin:8px 0 4px' }, EV('Baremo (entre los dos límites es «Medio»):', 'Norms (between the two limits is “Average”):')), grid,
      edit ? h('div', { class: 'controls', style: 'margin-top:6px;flex-wrap:wrap' },
        h('button', { class: 'btn sm', type: 'button', onclick: fromData }, EV('📊 Calcular con mis datos', '📊 Calculate from my data')),
        h('button', { class: 'btn sm primary', type: 'button', onclick: async () => { const all = { ...(evCfg().norms || {}) }; all[k] = cur; try { await evSave({ norms: all }); toast(EV('Baremo guardado', 'Norms saved')); } catch (er) { toast(errText(er), true); } } }, EV('Guardar baremo', 'Save norms')),
        EV_NORMS[k] ? h('button', { class: 'btn sm', type: 'button', onclick: async () => { const all = { ...(evCfg().norms || {}) }; delete all[k]; try { await evSave({ norms: all }); toast(EV('Baremo restablecido', 'Norms reset')); route(); } catch (er) { toast(errText(er), true); } } }, EV('Volver al de serie', 'Reset to default')) : null) : null, info);
  };
  const row = (k, label, opts = {}) => {
    const info = EV_INFO[k];
    return h('details', { class: 'ev-test' },
      h('summary', null, h('b', null, label), h('span', { class: 'muted' }, opts.tag || ''), opts.btn || null),
      info && info.w ? h('div', { style: 'margin-top:6px' }, h('b', null, EV('Qué mide: ', 'Measures: ')), EV(...info.w)) : null,
      info && info.q ? h('div', { style: 'margin-top:6px' }, h('b', null, EV('Cómo se hace: ', 'How: ')), EV(...info.q)) : null,
      normsEd(k));
  };
  const off = new Set(e.off || []), isBase = k => EV_BASE.some(f => f[0] === k);
  const isOn = k => isBase(k) ? !off.has(k) : extras.has(k);
  const toggle = k => h('button', { class: 'btn sm' + (isOn(k) ? '' : ' primary'), type: 'button', disabled: !edit, onclick: async ev => {
    ev.preventDefault(); ev.stopPropagation();
    const on = !isOn(k);
    if (isBase(k)) { on ? off.delete(k) : off.add(k); } else { on ? extras.add(k) : extras.delete(k); }
    try { await evSave({ extras: [...extras], off: [...off] }); toast(on ? EV('Añadido a la batería', 'Added') : EV('Quitado de la batería (lo ya guardado se conserva)', 'Removed (saved results are kept)')); } catch (er) { toast(errText(er), true); } } }, isOn(k) ? EV('Quitar', 'Remove') : EV('Añadir', 'Add'));
  const all = [...EV_BASE, ...Object.values(EV_EXTRA)];
  const mk = f => row(f[0], f[1] + (f[2] ? ` (${f[2]})` : ''), { tag: isOn(f[0]) ? EV('✓ en la batería', '✓ in battery') : EV('no incluido', 'not included'), btn: edit ? toggle(f[0]) : null });
  const base = all.filter(f => isOn(f[0])).map(mk);
  const ext = all.filter(f => !isOn(f[0])).map(mk);
  const cus = custom.map(c => h('details', { class: 'ev-test' }, h('summary', null, h('b', null, c.label + (c.unit ? ` (${c.unit})` : '')), h('span', { class: 'muted' }, EV('propio', 'custom') + ' · ' + (c.q && EV_QUAL.find(x => x[0] === c.q) ? EV(...EV_QUAL.find(x => x[0] === c.q).slice(1, 3)) + ' · ' : '') + (c.better > 0 ? EV('más es mejor', 'higher is better') : EV('menos es mejor', 'lower is better'))),
    edit ? h('button', { class: 'btn sm danger', type: 'button', onclick: async ev => { ev.preventDefault(); ev.stopPropagation(); if (!confirm(EV(`¿Quitar el test «${c.label}»? Los resultados ya guardados se conservan pero dejan de mostrarse.`, `Remove “${c.label}”? Saved results are kept but hidden.`))) return; try { await evSave({ custom: custom.filter(x => x.k !== c.k) }); toast(EV('Test quitado', 'Test removed')); } catch (er) { toast(errText(er), true); } } }, EV('Quitar', 'Remove')) : null),
    edit ? h('div', { class: 'controls', style: 'margin:8px 0' }, evQualSel(c.q, async ev => { const q = ev.target.value; try { await evSave({ custom: custom.map(x => x.k === c.k ? { ...x, q: q || null } : x) }); toast(q ? EV('Test asignado a ', 'Test assigned to ') + ev.target.selectedOptions[0].textContent.replace(/^[^:]*: /, '') : EV('El test ya no entra en el gráfico', 'Test removed from the chart')); } catch (er) { toast(errText(er), true); } })) : null,
    normsEd(c.k) || null));
  const nName = h('input', { type: 'text', class: 'nt-in', placeholder: EV('Ej.: Salto horizontal', 'e.g. Broad jump'), maxlength: 30, 'aria-label': EV('Nombre del test', 'Test name') });
  const nUnit = h('input', { type: 'text', class: 'nt-in', placeholder: EV('cm, s, m, rep…', 'cm, s, m, reps…'), maxlength: 8, style: 'max-width:110px', 'aria-label': EV('Unidad', 'Unit') });
  const nBet = h('select', { class: 'f', 'aria-label': EV('Qué es mejor', 'Which is better') }, h('option', { value: '1' }, EV('Más es mejor', 'Higher is better')), h('option', { value: '-1' }, EV('Menos es mejor', 'Lower is better')));
  const nQ = evQualSel('', null);
  const add = edit ? h('div', { class: 'panel section-gap' }, h('h3', null, EV('Crear un test propio', 'Create your own test')),
    h('div', { class: 'controls', style: 'flex-wrap:wrap;gap:8px' }, nName, nUnit, nBet, nQ,
      h('button', { class: 'btn primary', type: 'button', onclick: async () => {
        const label = nName.value.trim(); if (!label) { toast(EV('Pon un nombre', 'Add a name'), true); return; }
        if (TEST_FIELDS.some(f => f[1].toLowerCase() === label.toLowerCase())) { toast(EV('Ya hay un test con ese nombre', 'That test already exists'), true); return; }
        const c = { k: 'c_' + Math.random().toString(36).slice(2, 8), label, unit: nUnit.value.trim(), better: +nBet.value, dec: 1, q: nQ.value || null };
        try { await evSave({ custom: custom.concat([c]) }); toast(EV('Test creado: ya aparece al registrar', 'Test created')); } catch (er) { toast(errText(er), true); }
      } }, EV('Crear', 'Create'))),
    h('div', { class: 'sub', style: 'margin-top:6px' }, EV('Puedes ponerle baremo después, abriéndolo en la lista.', 'You can add norms afterwards from the list.'))) : null;
  main.append(h('div', { class: 'panel section-gap' }, h('h3', null, EV('Batería de tests', 'Test battery')),
    h('div', { class: 'sub', style: 'margin:-6px 0 8px' }, EV('Todos los tests son opcionales: añade o quita los que uses. Toca uno para ver cómo se hace y su baremo por edad. Los baremos son orientativos (fútbol masculino, para cantera y categorías regionales) y puedes ajustarlos a tu club.', 'Tap a test to see the protocol and its age norms. Norms are a guide (male football, grassroots and regional level) and you can adjust them.')),
    edit ? h('div', { class: 'ev-auto' }, h('div', null, h('b', null, EV('Baremos a medida de tu club', 'Norms tailored to your club')), h('div', { class: 'sub' }, EV(`Con al menos ${EV_MIN_N} jugadores de la misma edad evaluados, la app calcula los límites para que un tercio quede en cada nivel.`, `With at least ${EV_MIN_N} same-age players assessed, the app sets limits so one third falls in each level.`))),
      h('button', { class: 'btn sm primary', type: 'button', onclick: async () => {
        const all = { ...(evCfg().norms || {}) }; let tests = 0, groups = 0;
        TEST_FIELDS.filter(f => f[3]).forEach(f => { const D = evNormsFromData(f[0]); const upd = {}; for (const [gk, d] of Object.entries(D)) if (d.norm) { upd[gk] = d.norm; groups++; } if (Object.keys(upd).length) { all[f[0]] = { ...(all[f[0]] || {}), ...upd }; tests++; } });
        if (!tests) { toast(EV(`Aún no hay datos suficientes: hacen falta al menos ${EV_MIN_N} jugadores de la misma edad con año de nacimiento.`, `Not enough data yet (min ${EV_MIN_N} same-age players with birth year).`), true); return; }
        if (!confirm(EV(`Se ajustarán ${tests} test${tests === 1 ? '' : 's'} (${groups} franjas de edad) con tus datos. Las demás franjas se quedan como están. ¿Seguir?`, `Adjust ${tests} test(s) (${groups} age bands) with your data? Other bands stay as they are.`))) return;
        try { await evSave({ norms: all }); toast(EV('Baremos ajustados con tus datos', 'Norms adjusted with your data')); route(); } catch (er) { toast(errText(er), true); }
      } }, EV('📊 Ajustar todos con mis datos', '📊 Adjust all from my data'))) : null,
    h('div', { class: 'sub', style: 'margin:4px 0' }, EV('En tu batería', 'In your battery') + ` (${base.length})`), ...base,
    ext.length ? h('div', { class: 'sub', style: 'margin:12px 0 4px' }, EV('Disponibles para añadir', 'Available to add')) : null, ...ext, cus.length ? h('div', { class: 'sub', style: 'margin:12px 0 4px' }, EV('Tus tests', 'Your tests')) : null, ...cus),
    add, canEdit() ? h('div', { class: 'controls section-gap' }, h('button', { class: 'btn', type: 'button', onclick: () => { UI.evTab = 'nac'; route(); } }, EV('Años de nacimiento de los jugadores', 'Players\' birth years'))) : null);
}
function evEditTest(main, id) {
  const M = evM();
  const d0 = id === 'new' ? null : (M.docs.tests || []).find(x => x.id === id);
  const doc = d0 || { date: todaySerial(), nombre: '', momento: '', results: {} };
  const dKey = 'mt-evdraft-' + (store.team || 'main') + '-' + (M.isExt ? M.group.id : '') + '-' + (d0 ? d0.id : 'new');
  let draft = null; try { draft = JSON.parse(localStorage.getItem(dKey) || 'null'); } catch (_) {}
  if (draft && !(Date.now() - draft.at < 14 * 864e5)) draft = null;
  const dropDraft = () => { try { localStorage.removeItem(dKey); } catch (_) {} };
  let dT = 0; const keepDraft = () => { clearTimeout(dT); dT = setTimeout(() => { const v = {}; main.querySelectorAll('input[id^="t-"], select[id^="t-"]').forEach(el => { v[el.id] = el.value; }); try { localStorage.setItem(dKey, JSON.stringify({ at: Date.now(), v, att: UI.evAttV || {} })); } catch (_) {} }, 250); };
  UI.evAttV = draft && draft.att ? draft.att : {};
  const close = () => { clearTimeout(dT); dropDraft(); UI.editTest = null; UI.editing = false; route(); };
  const mom = h('select', { class: 'f', id: 't-mom' }, h('option', { value: '' }, '—'), EV_MOMENTS.map(([k, es, en]) => h('option', { value: k, selected: doc.momento === k }, EV(es, en))));
  main.append(h('div', { class: 'view-head' }, h('div', null, h('h2', null, d0 ? EV('Editar evaluación', 'Edit assessment') : EV('Nueva evaluación física', 'New fitness assessment')),
    h('div', { class: 'sub' }, EV('Deja vacío lo que no se haya medido. El IMC se calcula solo. Se guarda en el móvil y, si la tienes activada, en la copia cifrada de la nube.', 'Leave blank what was not measured. BMI is automatic.')))),
    h('div', { class: 'panel' }, h('div', { class: 'formgrid' },
      h('label', { class: 'f' }, EV('Momento', 'When'), mom),
      h('label', { class: 'f' }, EV('Fecha', 'Date'), h('input', { type: 'date', id: 't-date', value: isoOf(doc.date) })),
      h('label', { class: 'f' }, EV('Nombre (opcional)', 'Name (optional)'), h('input', { type: 'text', id: 't-name', value: doc.nombre || '', placeholder: EV('Ej.: Test 2', 'e.g. Test 2') }))),
      h('details', { class: 'wa-more', style: 'margin-top:10px' }, h('summary', null, EV('Cómo se hace cada test', 'How to run each test')),
        h('ul', { class: 'ev-ul' }, TEST_FIELDS.filter(f => EV_INFO[f[0]] && EV_INFO[f[0]].q).map(f => h('li', null, h('b', null, f[1] + ': '), EV(...EV_INFO[f[0]].q)))))));
  const plist = M.players.filter(p => p.estado !== 'Baja' || (doc.results || {})[p.id]);
  const F = TEST_FIELDS.slice(), hasImc = F.some(f => f[0] === 'peso') && F.some(f => f[0] === 'altura');
  if (!F.length) { main.append(h('div', { class: 'warnbox section-gap' }, EV('No hay ningún test en la batería. Actívalos en «Tests y baremos».', 'No tests in the battery. Turn them on in “Tests & norms”.'))); return; }
  const tb = h('tbody', null, plist.map(p => {
    const r = (doc.results || {})[p.id] || {};
    const imcEl = h('td', { class: 'muted' }, imcOf(r) ? fmt1(imcOf(r)) : '');
    const inp = k => h('td', null, numIn('t-' + p.id + '-' + k, r[k], 'n', { step: 'any', 'aria-label': evName(k) + ' · ' + p.name }));
    const row = h('tr', null, h('td', { class: 'name' }, p.name, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, p.pos)),
      F.flatMap(f => f[0] === 'altura' && hasImc ? [inp(f[0]), imcEl] : [inp(f[0])]));
    row.addEventListener('input', () => { const v = imcOf({ peso: val('t-' + p.id + '-peso'), altura: val('t-' + p.id + '-altura') }); imcEl.textContent = v ? fmt1(v) : ''; });
    return row;
  }));
  const heads = F.flatMap(f => { const l = f[1] + (f[2] ? ` (${f[2]})` : ''); return f[0] === 'altura' && hasImc ? [l, 'IMC'] : [l]; });
  const tablePanel = h('div', { class: 'panel section-gap' }, h('div', { class: 'tablewrap' }, h('table', null,
    h('thead', null, h('tr', null, h('th', null, EV('Jugador', 'Player')), heads.map(t => h('th', null, t)))), tb)));
  // «Por test»: una estación cada vez (como se hacen los tests en el campo), con todos los jugadores en lista
  UI.evMode = UI.evMode || (innerWidth < 700 ? 'test' : 'player');
  if (!UI.evStation || !F.some(f => f[0] === UI.evStation)) UI.evStation = (F.find(f => f[3]) || F[0])[0];
  const station = h('div', { class: 'panel section-gap ev-station' });
  const renderStation = () => {
    const k = UI.evStation, f = F.find(x => x[0] === k), info = EV_INFO[k];
    const att = UI.evAtt === 3 ? 3 : 1;
    UI.evAttV = UI.evAttV || {};
    const rowsSt = plist.map((p, i) => {
      const real = () => document.getElementById('t-' + p.id + '-' + k);
      if (att === 3) {
        const key = p.id + '-' + k, vals = UI.evAttV[key] || [real() && real().value !== '' ? real().value : '', '', ''];
        const best = h('b', { class: 'ev-best' }, '');
        const upd2 = () => { const ns = vals.filter(v => v !== '' && v != null && !isNaN(+v)).map(Number); const bv = ns.length ? (f[3] < 0 ? Math.min(...ns) : Math.max(...ns)) : null; best.textContent = bv != null ? fmtT(bv, f[4]) : '—'; const r = real(); if (r) { r.value = bv != null ? String(bv) : ''; r.dispatchEvent(new Event('input', { bubbles: true })); } UI.evAttV[key] = vals; };
        const ins = [0, 1, 2].map(j => h('input', { type: 'number', step: 'any', inputmode: 'decimal', class: 'n ev-st-in ev-att', value: vals[j], placeholder: String(j + 1), 'aria-label': `${f[1]} · ${p.name} · ${EV('intento', 'attempt')} ${j + 1}`, enterkeyhint: 'next',
          oninput: e => { vals[j] = e.target.value; upd2(); UI.editing = true; keepDraft(); },
          onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); const all = [...station.querySelectorAll('.ev-st-in')], ix = all.indexOf(e.target); if (all[ix + 1]) all[ix + 1].focus(); else e.target.blur(); } } }));
        const row = h('label', { class: 'ev-st-row att' }, typeof miniShirt === 'function' ? miniShirt(p.dorsal ?? '', p.pos === 'POR', 22) : null, h('span', { class: 'ev-st-n' }, p.name), ...ins, best);
        setTimeout(() => { const ns = vals.filter(v => v !== '' && !isNaN(+v)).map(Number); best.textContent = ns.length ? fmtT(f[3] < 0 ? Math.min(...ns) : Math.max(...ns), f[4]) : '—'; }, 0);
        return row;
      }
      const inp = h('input', { type: 'number', step: 'any', inputmode: 'decimal', class: 'n ev-st-in', value: real() ? real().value : '', 'aria-label': f[1] + ' · ' + p.name, enterkeyhint: 'next',
        oninput: e => { const r = real(); if (r) { r.value = e.target.value; r.dispatchEvent(new Event('input', { bubbles: true })); } UI.editing = true; },
        onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); const nx = station.querySelectorAll('.ev-st-in')[i + 1]; if (nx) nx.focus(); else e.target.blur(); } } });
      return h('label', { class: 'ev-st-row' }, typeof miniShirt === 'function' ? miniShirt(p.dorsal ?? '', p.pos === 'POR', 22) : null, h('span', { class: 'ev-st-n' }, p.name, ' ', h('small', { class: 'muted' }, p.pos || '')), inp, h('small', { class: 'muted ev-st-u' }, f[2] || ''));
    });
    station.replaceChildren(
      h('div', { class: 'chips', role: 'group', 'aria-label': EV('Test', 'Test') }, F.map(x => { const n = plist.filter(p => { const r = document.getElementById('t-' + p.id + '-' + x[0]); return r && r.value !== ''; }).length;
        return h('button', { class: 'chip', type: 'button', 'aria-pressed': x[0] === k ? 'true' : 'false', onclick: () => { UI.evStation = x[0]; renderStation(); } }, h('span', { class: 'sc', style: 'font-size:.85rem' }, x[1] + (n ? ' · ' + n : ''))); })),
      h('div', { class: 'ev-st-bar' },
        info && info.q ? h('details', { class: 'wa-more' }, h('summary', null, EV('Cómo se hace', 'How to run it')), h('div', { class: 'sub', style: 'margin-top:6px' }, EV(...info.q))) : h('span'),
        h('div', { class: 'ev-seg', role: 'group', 'aria-label': EV('Intentos', 'Attempts') }, [1, 3].map(n2 => h('button', { type: 'button', 'aria-pressed': att === n2 ? 'true' : 'false', onclick: () => { UI.evAtt = n2; renderStation(); } }, n2 === 1 ? EV('1 intento', '1 try') : EV('3 intentos · el mejor', '3 tries · best'))))),
      att === 3 ? h('div', { class: 'ev-st-head' }, h('span'), h('span'), h('span', null, '1'), h('span', null, '2'), h('span', null, '3'), h('span', null, EV('Mejor', 'Best'))) : null,
      h('div', { class: 'ev-st-list' }, rowsSt));
  };
  const modeBar = h('div', { class: 'chips section-gap', role: 'group', 'aria-label': EV('Forma de apuntar', 'Entry mode') },
    [['test', EV('Por test', 'By test')], ['player', EV('Por jugador', 'By player')]].map(([m, l]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': UI.evMode === m ? 'true' : 'false', onclick: e => { UI.evMode = m; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false')); applyMode(); } }, h('span', { class: 'sc' }, l))));
  const applyMode = () => { const t = UI.evMode === 'test'; tablePanel.style.display = t ? 'none' : ''; station.style.display = t ? '' : 'none'; if (t) renderStation(); };
  main.append(modeBar, station, tablePanel);
  if (draft && draft.v) {
    let n = 0;
    Object.entries(draft.v).forEach(([id, v]) => { const el = main.querySelector('#' + CSS.escape(id)); if (el && el.value !== v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); if (v !== '' && id.split('-').length > 2) n++; } });
    if (n || Object.keys(draft.att || {}).length) { UI.editing = true; if (Date.now() - draft.at > 4000) setTimeout(() => toast(EV('Se han recuperado las mediciones que no habías guardado', 'Unsaved measurements restored')), 300); }
  }
  main.addEventListener('input', keepDraft); main.addEventListener('change', keepDraft);
  setTimeout(applyMode, 0);
  const saveBtn = h('button', { class: 'btn primary', type: 'button' }, EV('Guardar evaluación', 'Save assessment'));
  const actions = h('div', { class: 'bar-actions' }, saveBtn, h('button', { class: 'btn', type: 'button', onclick: close }, EV('Cancelar', 'Cancel')));
  if (d0) actions.append(h('button', { class: 'btn danger', type: 'button', onclick: () => actions.replaceChildren(h('div', { class: 'confirm' }, EV('¿Borrar esta evaluación entera?', 'Delete this whole assessment?'),
    h('button', { class: 'btn sm danger', type: 'button', onclick: async () => { try { await deleteDoc('tests', d0.id); dropDraft(); toast(EV('Evaluación borrada', 'Assessment deleted')); UI.testId = null; close(); } catch (e) { toast(errText(e), true); } } }, EV('Sí, borrar', 'Yes, delete')),
    h('button', { class: 'btn sm', type: 'button', onclick: () => route() }, 'No'))) }, EV('Borrar evaluación', 'Delete assessment')));
  main.append(actions);
  saveBtn.addEventListener('click', async () => {
    const date = serialOf(sval('t-date')); if (date == null) { toast(EV('Pon la fecha', 'Set the date'), true); return; }
    const results = {};
    for (const p of plist) {
      const r = { ...((doc.results || {})[p.id] || {}) };           // conserva tests que ya no están activos
      F.forEach(([k]) => { const v = val('t-' + p.id + '-' + k); if (v != null) r[k] = v; else delete r[k]; });
      if (Object.keys(r).length) results[p.id] = r;
    }
    for (const [pid, r] of Object.entries(doc.results || {})) if (!plist.some(p => p.id === pid)) results[pid] = r;
    if (!Object.keys(results).length) { toast(EV('Escribe al menos un resultado', 'Enter at least one result'), true); return; }
    const tid = d0 ? d0.id : 't' + date + '-' + Math.random().toString(36).slice(2, 6);
    saveBtn.disabled = true;
    try { await writeDoc('tests', tid, { date, nombre: sval('t-name'), momento: sval('t-mom') || null, results, ...(M.isExt ? { grupo: M.group.id } : {}) }); dropDraft(); toast(EV('Evaluación guardada', 'Assessment saved')); UI.testId = tid; UI.evTab = 'res'; close(); }
    catch (e) { toast(errText(e), true); saveBtn.disabled = false; }
  });
}
VIEWS.tests = vEval;

/* ---------- informe PDF por jugador ---------- */
async function evPdf(p, btn) {
  const M = evM();
  const dl = await window.claude?.use?.('downloads');
  const t0 = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = EV('Generando…', 'Generating…'); }
  try {
    const lib = await loadJsPdf(); const K = repKit(lib), { doc } = K;
    const lastDate = await evPdfDraw(K, M, p);
    evPdfFooter(K, p.name);
    await wrShareOrSave(doc, `Evaluacion_${(p.name + (p.ap ? '_' + p.ap : '')).replace(/[^\wÁÉÍÓÚÑáéíóúñ]+/g, '_')}_${ddmmyy(lastDate).replace(/\//g, '-')}.pdf`, false, dl);
  } catch (e) { console.error(e); toast(EV('No se pudo generar el informe', 'Could not create the report'), true); }
  finally { if (btn) { btn.disabled = false; btn.textContent = t0; } }
}
function evPdfFooter(K, what) {
  const { doc } = K, n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); K.text(`${evM().cfg.team} · ${EV('Evaluación física', 'Fitness assessment')}${what ? ' · ' + what : ''} · ${i}/${n}`, K.PW / 2, 292, { size: 7, color: K.muted, align: 'center' }); }
}
// dibuja el informe de un jugador a partir de la página actual (sirve para el individual y para el del equipo)
async function evPdfDraw(K, M, p) {
  const cfg = M.cfg, { doc } = K, z = K.zone;
  {
    const prof = evProfile(M, p), risk = evLoadRisk(M, p, prof);
    const LVC = [z.bad, z.warn, z.ok];
    const lastDate = Math.max(...prof.items.map(it => it.last.date));
    const Q = evQualities(prof);
    const mix = (c, w) => c.map(v => Math.round(v * (1 - w) + 255 * w));
    const LVP = sc => LVC[evScoreLv(sc)] || z.none;
    // cabecera a color
    const HB = 36;
    doc.setFillColor(...K.accent); doc.rect(0, 0, K.PW, HB, 'F');
    doc.setFillColor(...mix(K.accent, .18)); doc.rect(0, HB - 3, K.PW, 3, 'F');
    const crest = M.isExt ? null : document.querySelector('.crest');
    let tx = K.ML;
    if (crest && /^data:image\/(png|jpe?g)/i.test(crest.src || '')) { try { doc.setFillColor(255, 255, 255); doc.roundedRect(K.ML, 7, 21, 21, 3, 3, 'F'); doc.addImage(crest.src, /png/i.test(crest.src.slice(0, 20)) ? 'PNG' : 'JPEG', K.ML + 1.5, 8.5, 18, 18); tx = K.ML + 26; } catch (_) {} }
    K.text(K.fit(cfg.team.toUpperCase(), 120, { bold: true, size: 9 }), tx, 12, { bold: true, size: 9, color: mix(K.accent, .7) });
    K.text(K.fit((p.dorsal != null ? p.dorsal + '  ' : '') + p.name + (p.ap ? ' ' + p.ap : ''), 125, { bold: true, size: 21 }), tx, 21.5, { bold: true, size: 21, color: [255, 255, 255] });
    K.text([p.pos, prof.group ? `${prof.group.label} · ${prof.group.age} ${EV('años', 'years')}` : null].filter(Boolean).join('  ·  '), tx, 28, { size: 9.5, color: mix(K.accent, .75) });
    K.text(EV('EVALUACIÓN FÍSICA', 'FITNESS ASSESSMENT'), K.PW - K.MR, 12, { bold: true, size: 8.5, color: [255, 255, 255], align: 'right' });
    K.text(ddmmyy(lastDate), K.PW - K.MR, 18, { size: 9, color: mix(K.accent, .7), align: 'right' });
    K.y = HB + 8;
    // gráfico en estrella + índice + barras de cualidades
    const top = K.y, ax = Q.axes;
    if (ax.length >= 3) {
      const cx = K.ML + 50, cy = top + 44, R = 33, n = ax.length;
      const ang = k => -Math.PI / 2 + k * 2 * Math.PI / n, pt = (k, sc) => [cx + Math.cos(ang(k)) * R * sc / 100, cy + Math.sin(ang(k)) * R * sc / 100];
      const poly = (scs, style) => { const pts = scs.map((v, k) => pt(k, v == null ? 0 : v)); doc.lines(pts.slice(1).map((q, k) => [q[0] - pts[k][0], q[1] - pts[k][1]]), pts[0][0], pts[0][1], [1, 1], style, true); };
      const same = r => ax.map(() => r);
      doc.setFillColor(...mix(z.ok, .85)); poly(same(100), 'F');
      doc.setFillColor(...mix(z.warn, .85)); poly(same(66.6), 'F');
      doc.setFillColor(...mix(z.bad, .86)); poly(same(33.3), 'F');
      const sc = list => ax.map(x => (list.find(y => y.q === x.q) || {}).score);
      let gs = false; try { doc.setGState(new doc.GState({ opacity: .32 })); gs = true; } catch (_) {}
      doc.setFillColor(...(gs ? K.accent : mix(K.accent, .65))); poly(sc(Q.me), 'F');
      if (gs) try { doc.setGState(new doc.GState({ opacity: 1 })); } catch (_) {}
      doc.setDrawColor(205, 212, 208); doc.setLineWidth(.2); [33.3, 66.6, 100].forEach(r => poly(same(r), 'S'));
      ax.forEach((_, k) => { const [x, y] = pt(k, 100); doc.line(cx, cy, x, y); });
      const tms = sc(Q.team);
      if (tms.every(v => v != null)) { doc.setDrawColor(90, 100, 96); doc.setLineWidth(.45); if (doc.setLineDashPattern) doc.setLineDashPattern([1.6, 1.2], 0); poly(tms, 'S'); if (doc.setLineDashPattern) doc.setLineDashPattern([], 0); }
      doc.setDrawColor(...K.accent); doc.setLineWidth(1.1); poly(sc(Q.me), 'S'); doc.setLineWidth(.2);
      ax.forEach((x, k) => {
        if (x.score != null) { const [px, py] = pt(k, x.score); doc.setFillColor(255, 255, 255); doc.circle(px, py, 1.6, 'F'); doc.setFillColor(...LVP(x.score)); doc.circle(px, py, 1.15, 'F'); }
        const [lx, ly] = pt(k, 122), al = Math.abs(lx - cx) < 3 ? 'center' : lx > cx ? 'left' : 'right';
        const yy = ly + (ly < cy - 8 ? -2.5 : ly > cy + 8 ? 2.5 : 0.5);
        K.text(x.label, lx, yy, { bold: true, size: 8, align: al === 'left' ? undefined : al });
        K.text(x.score != null ? String(Math.round(x.score)) : '—', lx, yy + 4, { bold: true, size: 9, color: K.accent, align: al === 'left' ? undefined : al });
      });
      // leyenda
      const ly0 = cy + R + 22;
      doc.setDrawColor(...K.accent); doc.setLineWidth(1.1); doc.line(K.ML + 14, ly0 - 1, K.ML + 21, ly0 - 1); doc.setLineWidth(.2);
      K.text(EV('Jugador', 'Player'), K.ML + 23, ly0, { size: 7, color: K.muted });
      doc.setDrawColor(90, 100, 96); doc.setLineWidth(.45); if (doc.setLineDashPattern) doc.setLineDashPattern([1.6, 1.2], 0); doc.line(K.ML + 44, ly0 - 1, K.ML + 51, ly0 - 1); if (doc.setLineDashPattern) doc.setLineDashPattern([], 0); doc.setLineWidth(.2);
      K.text(EV('Media del equipo', 'Team average'), K.ML + 53, ly0, { size: 7, color: K.muted });
    }
    // columna derecha: la carta del jugador y el índice
    const rx = ax.length >= 3 ? K.ML + 112 : K.ML, rw = K.PW - K.MR - rx;
    let cardH = 0;
    try {
      const cv = await evCardPng(evCardSvg(M, p, prof, Q), 3), cw2 = Math.min(56, rw), ch2 = cw2 * 430 / 300;
      doc.addImage(cv.toDataURL('image/png'), 'PNG', rx + (rw - cw2) / 2, top - 2, cw2, ch2); cardH = ch2;
    } catch (e) { console.error(e); }
    const iy = top + cardH + 5;
    K.text(EV('ÍNDICE FÍSICO ', 'FITNESS INDEX ') + (Q.index != null ? Q.index : '—'), rx + rw / 2, iy, { bold: true, size: 10, align: 'center' });
    K.text(Q.index != null ? EV(['Nivel bajo', 'Nivel medio', 'Nivel alto'][evScoreLv(Q.index)], ['Low', 'Average', 'High'][evScoreLv(Q.index)]) + EV(' para su edad', ' for age') : '', rx + rw / 2, iy + 5, { bold: true, size: 9, color: LVP(Q.index), align: 'center' });
    K.text([Q.teamIndex != null ? EV('Media del equipo ', 'Team avg ') + Q.teamIndex : null, Q.prevIndex != null && Q.index != null ? EV('Antes ', 'Before ') + Q.prevIndex : null].filter(Boolean).join('  ·  '), rx + rw / 2, iy + 9.5, { size: 7.5, color: K.muted, align: 'center' });
    K.y = Math.max(top + (ax.length >= 3 ? 106 : 0), iy + 16);
    // barras de cualidades a lo ancho
    if (ax.length) {
      K.need(26);
      const n2 = ax.length, gap = 5, bw = (K.CW - gap * (n2 - 1)) / n2;
      ax.forEach((x, k) => {
        const bx = K.ML + k * (bw + gap), tm = (Q.team.find(y => y.q === x.q) || {}).score, y0 = K.y;
        K.text(x.label, bx, y0, { bold: true, size: 8 });
        K.text(x.score != null ? String(Math.round(x.score)) : '—', bx + bw, y0, { bold: true, size: 10, color: x.score != null ? LVP(x.score) : K.muted, align: 'right' });
        const y2 = y0 + 2.5, bh = 3.4;
        doc.setFillColor(...mix(z.bad, .86)); doc.rect(bx, y2, bw / 3, bh, 'F'); doc.setFillColor(...mix(z.warn, .85)); doc.rect(bx + bw / 3, y2, bw / 3, bh, 'F'); doc.setFillColor(...mix(z.ok, .85)); doc.rect(bx + 2 * bw / 3, y2, bw / 3, bh, 'F');
        if (x.score != null) { doc.setFillColor(...LVP(x.score)); doc.roundedRect(bx, y2, Math.max(1.5, bw * x.score / 100), bh, 1.2, 1.2, 'F'); }
        if (tm != null) { doc.setFillColor(40, 48, 44); doc.rect(bx + bw * tm / 100 - .35, y2 - 1, .7, bh + 2, 'F'); }
      });
      K.y += 10; K.text(EV('Cualidades de 0 a 100 (33–66 = nivel medio para su edad) · la marca negra es la media del equipo', 'Qualities 0–100 (33–66 = average for age) · black tick = team average'), K.ML, K.y, { size: 6.5, color: K.muted }); K.y += 6;
    }
    // resumen de tests
    const graded = prof.items.filter(it => evField(it.k) && evField(it.k)[3]);
    K.kpis(graded.slice(0, 8).map(it => ({ l: evName(it.k), v: evFmt(it.k, it.last.v) + (evUnit(it.k) ? ' ' + evUnit(it.k) : ''), s: it.lv != null ? EV(EV_LV[it.lv][0], EV_LV[it.lv][1]) + (it.vsMean != null ? ` · ${it.vsMean >= 0 ? '+' : ''}${Math.round(it.vsMean)} % ${EV('vs media', 'vs avg')}` : '') : it.vsMean != null ? `${it.vsMean >= 0 ? '+' : ''}${Math.round(it.vsMean)} % ${EV('vs media del equipo', 'vs team avg')}` : '', fill: it.lv != null ? LVC[it.lv] : null })), 4);
    // tabla de resultados
    K.h2(EV('Resultados', 'Results'), prof.group ? EV('Nivel según el baremo de su edad', 'Level by age norms') : EV('Sin año de nacimiento: sin nivel por edad', 'No birth year: no age level'));
    const rows = prof.items.map(it => {
      const f = evField(it.k), d = it.prev ? it.last.v - it.prev.v : null, good = d == null || !f[3] ? null : (f[3] > 0 ? d > 0 : d < 0);
      return [evName(it.k) + (evUnit(it.k) ? ` (${evUnit(it.k)})` : ''), evFmt(it.k, it.last.v), it.lv != null ? { t: EV(EV_LV[it.lv][0], EV_LV[it.lv][1]), fill: LVC[it.lv] } : '—',
        it.last.mean != null ? evFmt(it.k, it.last.mean) : '—', it.vsMean != null && f[3] ? `${it.vsMean >= 0 ? '+' : ''}${Math.round(it.vsMean)} %` : '—',
        it.prev ? evFmt(it.k, it.prev.v) : '—', d == null ? '—' : { t: (d > 0 ? '+' : '') + fmtT(d, f[4]), color: good == null || d === 0 ? K.muted : good ? z.ok : z.bad, bold: true }];
    });
    K.table([EV('Test', 'Test'), EV('Resultado', 'Result'), EV('Nivel', 'Level'), EV('Media equipo', 'Team avg'), EV('vs media', 'vs avg'), EV('Anterior', 'Previous'), EV('Cambio', 'Change')], rows, [46, 22, 24, 24, 20, 22, 24], ['l', 'r', 'r', 'r', 'r', 'r', 'r']);
    // evolución
    const evo = graded.filter(it => it.list.length >= 2);
    if (evo.length) {
      K.need(52);
      K.h2(EV('Evolución', 'Progress'), EV('línea: jugador · gris: media del equipo · arriba es mejor', 'line: player · grey: team average · up is better'));
      const cw = (K.CW - 12) / 3, ch = 30;
      evo.forEach((it, i) => {
        const col = i % 3, x0 = K.ML + col * (cw + 6);
        if (col === 0) K.need(ch + 14);
        const y0 = K.y, f = evField(it.k);
        K.text(evName(it.k) + (evUnit(it.k) ? ` (${evUnit(it.k)})` : ''), x0, y0, { bold: true, size: 8.5 });
        const gy0 = y0 + 3, gh = ch - 10, gx0 = x0 + 10, gw = cw - 14;
        const vs = it.list.flatMap(x => [x.v, x.mean]).filter(v => v != null);
        let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 1e-6) { lo -= 1; hi += 1; } const pd = (hi - lo) * .15; lo -= pd; hi += pd;
        const X = j => it.list.length === 1 ? gx0 + gw / 2 : gx0 + j * gw / (it.list.length - 1);
        const Y = v => f[3] < 0 ? gy0 + (v - lo) / (hi - lo) * gh : gy0 + gh - (v - lo) / (hi - lo) * gh;
        doc.setDrawColor(...K.line); doc.setLineWidth(.2); doc.line(gx0, gy0 + gh, gx0 + gw, gy0 + gh);
        doc.setDrawColor(160, 168, 164); doc.setLineWidth(.5);
        if (doc.setLineDashPattern) doc.setLineDashPattern([1.2, 1], 0);
        for (let j = 1; j < it.list.length; j++) if (it.list[j - 1].mean != null && it.list[j].mean != null) doc.line(X(j - 1), Y(it.list[j - 1].mean), X(j), Y(it.list[j].mean));
        if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);
        doc.setDrawColor(...K.accent); doc.setLineWidth(.8);
        for (let j = 1; j < it.list.length; j++) doc.line(X(j - 1), Y(it.list[j - 1].v), X(j), Y(it.list[j].v));
        doc.setLineWidth(.2); doc.setFillColor(...K.accent);
        it.list.forEach((x, j) => { doc.circle(X(j), Y(x.v), .9, 'F'); K.text(evFmt(it.k, x.v), X(j), Y(x.v) - 1.8, { size: 6, color: K.ink, align: 'center' }); K.text(ddmm(x.date), X(j), gy0 + gh + 3.6, { size: 5.8, color: K.muted, align: 'center' }); });
        if (col === 2 || i === evo.length - 1) K.y += ch + 4;
      });
    }
    // fortalezas, debilidades y plan
    const bullet = (title, xs, color) => { if (!xs.length) return; K.need(12); K.text(title, K.ML, K.y, { bold: true, size: 9.5, color }); K.y += 5; xs.forEach(t => { doc.splitTextToSize('•  ' + t, K.CW - 2).forEach((ln, k) => { K.need(5); K.text(k ? '   ' + ln : ln, K.ML + 1, K.y, { size: 8.4 }); K.y += 4; }); K.y += 1; }); K.y += 2; };
    K.h2(EV('Valoración', 'Assessment'));
    bullet(EV('Puntos fuertes', 'Strengths'), prof.strong.map(it => `${evName(it.k)}: ${evFmt(it.k, it.last.v)} ${evUnit(it.k)}` + (it.lv === 2 ? EV(' (nivel alto para su edad).', ' (high for age).') : it.vsMean != null ? EV(` (${Math.round(it.vsMean)} % mejor que la media del equipo).`, ` (${Math.round(it.vsMean)} % above team average).`) : '.')).concat(prof.strong.length ? [] : []), z.ok);
    bullet(EV('A mejorar', 'To improve'), prof.weak.map(it => `${evName(it.k)}: ${evFmt(it.k, it.last.v)} ${evUnit(it.k)}` + (it.lv === 0 ? EV(' (nivel bajo para su edad).', ' (low for age).') : it.vsMean != null ? EV(` (${Math.abs(Math.round(it.vsMean))} % por debajo de la media del equipo).`, ` (${Math.abs(Math.round(it.vsMean))} % below team average).`) : '.')), z.bad);
    if (!prof.strong.length && !prof.weak.length) K.para(EV('Resultados en la línea del equipo y de su edad, sin puntos especialmente altos ni bajos.', 'Results in line with the team and age group, nothing particularly high or low.'));
    bullet(EV('Cómo puede mejorar', 'How to improve'), prof.weak.map(it => `${evName(it.k)}: ` + EV(...(EV_TIPS[it.k] || EV_TIP_CUSTOM))).concat(prof.strong.length ? [EV('Mantener los puntos fuertes con estímulos de recuerdo semanales (1 sesión corta).', 'Keep strengths with a short weekly top-up session.')] : []), K.accent);
    if (risk) bullet(EV('Carga de entrenamiento', 'Training load'), [EV(`Su ${evName(risk.aer.k)} está ${risk.aer.lv === 0 ? 'en nivel bajo' : 'por debajo de la media'} y esta semana lleva ${risk.why}. Se recomienda ajustar su carga y progresar el trabajo aeróbico.`, `${evName(risk.aer.k)} is low and this week: ${risk.why}. Adjust the load and progress aerobic work.`)], z.warn);
    K.y += 2; K.para(EV('Baremos orientativos por edad (fútbol masculino, cantera y categorías regionales), ajustables por el preparador físico. Nivel: Bajo / Medio / Alto según el rango de su edad.', 'Age norms are a guide (male football, grassroots and regional level) and can be adjusted by the coach.'), { size: 7, color: K.muted });
    return lastDate;
  }
}

/* ---------- ficha del jugador (sección Jugador): columnas según los tests activos ---------- */
const playerExtras32 = playerExtras;
playerExtras = function (M, p) {
  const el = playerExtras32(M, p);
  try {
    const tests = M.tests.filter(t => t.res[p.name]); if (!tests.length) return el;
    const hasImc = TEST_FIELDS.some(f => f[0] === 'peso') && TEST_FIELDS.some(f => f[0] === 'altura');
    const cols = TEST_FIELDS.flatMap(f => f[0] === 'altura' && hasImc ? [f, ['imc', 'IMC', '', 0, 1]] : [f]).filter(([k]) => tests.some(t => t.res[p.name][k] != null && t.res[p.name][k] !== ''));
    const tbl = el.querySelector('.panel table'); if (!tbl) return el;
    tbl.replaceChildren(h('thead', null, h('tr', null, h('th', null, EV('Fecha', 'Date')), cols.map(([, l]) => h('th', null, l)))),
      h('tbody', null, tests.map((t, k) => { const r = t.res[p.name], pr = k ? tests[k - 1].res[p.name] : null;
        return h('tr', null, h('td', null, ddmmyy(t.date)), cols.map(([key, , , b2, dec]) => h('td', null, fmtT(r[key], dec), deltaEl(r[key], pr && pr[key], b2, dec)))); })));
    const h3 = el.querySelector('.panel h3'); if (h3) h3.textContent = EV('Evaluación física', 'Fitness assessment');
  } catch (e) { console.error(e); }
  return el;
};

/* ---------- año de nacimiento en Plantilla ---------- */
// en el móvil la plantilla se ve en tarjetas: con la columna nueva tiene 14 columnas
setTimeout(() => { try { MC_SPECS.push({ n: 14, first: ['dorsal', 'no.'], spec: { form: true, title: [0, 1], tail: [13], main: [3, 4, 5], more: [2, 6, 7, 8, 9, 10, 11, 12] } }); } catch (_) {} }, 0);
const vPlant32 = VIEWS.plantilla;
VIEWS.plantilla = function (main) {
  vPlant32(main);
  if (!MODEL || !canEdit()) return;
  // equipo recién creado: la plantilla abre con tres filas (tarjetas en el móvil) listas para escribir
  if (!MODEL.players.length) {
    const add = [...main.querySelectorAll('button')].find(b => /\+ Añadir jugador|\+ Add player/.test(b.textContent));
    if (add && !main.querySelector('tr[data-id]')) { add.click(); add.click(); add.click(); UI.editing = false; setTimeout(() => { const f = main.querySelector('.mc-card input[id$="-name"]') || main.querySelector('input[id^="pl-"][id$="-name"]'); if (f) f.focus({ preventScroll: true }); }, 400); }
  }
  // pistas en los campos vacíos de cada jugador
  const hint = () => main.querySelectorAll('input[id^="pl-"]').forEach(i => { if (i.placeholder) return; if (/-name$/.test(i.id)) i.placeholder = EV('Nombre', 'Name'); else if (/-dorsal$/.test(i.id)) i.placeholder = '#'; else if (/-ap$/.test(i.id)) i.placeholder = EV('Apellidos', 'Surname'); });
  hint(); const hObs = new MutationObserver(() => { if (!/plantilla/.test(location.hash)) { hObs.disconnect(); return; } hint(); }); hObs.observe(main, { childList: true, subtree: true });
  const tb = main.querySelector('tbody tr[data-id]') && main.querySelector('tbody tr[data-id]').parentNode; if (!tb) return;
  const table = tb.closest('table'), hr = table && table.querySelector('thead tr'); if (!hr) return;
  const y0 = sdate(todaySerial()).getUTCFullYear(), nac = { ...(evCfg().nac || {}) };
  const estTh = hr.children[5]; hr.insertBefore(h('th', null, EV('Año nac.', 'Birth yr')), estTh || null);
  const addCell = tr => { if (tr.querySelector('.ev-nac')) return; const id = tr.dataset.id;
    const td = h('td', null, h('input', { type: 'number', inputmode: 'numeric', class: 'n s ev-nac', min: y0 - 60, max: y0 - 5, value: nac[id] || '', 'aria-label': EV('Año de nacimiento', 'Birth year'), placeholder: '—' }));
    tr.insertBefore(td, tr.children[5] || null); };
  [...tb.querySelectorAll('tr[data-id]')].forEach(addCell);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.matches('tr[data-id]')) addCell(n); }))).observe(tb, { childList: true });
  const save = [...main.querySelectorAll('button')].find(b => /Guardar plantilla|Save roster/.test(b.textContent));
  if (save) save.addEventListener('click', async () => {
    const next = { ...nac };
    tb.querySelectorAll('tr[data-id]').forEach(tr => { const v = +((tr.querySelector('.ev-nac') || {}).value || 0); next[tr.dataset.id] = v >= y0 - 60 && v <= y0 - 5 ? v : null; });
    const clean0 = Object.fromEntries(Object.entries(next).filter(([, v]) => v));
    if (JSON.stringify(clean0) !== JSON.stringify(Object.fromEntries(Object.entries(nac).filter(([, v]) => v)))) { try { await evSave({ nac: clean0 }); setTimeout(() => toast(EV('Años de nacimiento guardados', 'Birth years saved')), 400); } catch (e) { console.error(e); } }
  }, true);
};

/* ---------- estilos y nombre de la sección ---------- */
document.head.append(h('style', { id: 'f32-css' }, `
.ev-tabs { margin-top: 4px; flex-wrap: wrap; }
.ev-pill { font-size: .72rem; padding: 2px 8px; }
html td.ev-c { position: relative; }
html .mc-f.ev-c { border-radius: 8px; padding: 3px 6px; margin: -3px -6px; }
html .mc-f.ev-l0 { background: color-mix(in srgb, var(--z-bad) 16%, transparent); }
html .mc-f.ev-l1 { background: color-mix(in srgb, var(--z-warn) 16%, transparent); }
html .mc-f.ev-l2 { background: color-mix(in srgb, var(--z-ok) 16%, transparent); }
html td.ev-l0 { background: color-mix(in srgb, var(--z-bad) 16%, transparent); }
html td.ev-l1 { background: color-mix(in srgb, var(--z-warn) 16%, transparent); }
html td.ev-l2 { background: color-mix(in srgb, var(--z-ok) 16%, transparent); }
.ev-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; font-size: .82rem; margin-top: 10px; }
.ev-legend span { display: inline-flex; align-items: center; gap: 6px; }
.ev-sw { width: 14px; height: 10px; border-radius: 3px; display: inline-block; }
.ev-sw.ev-l0 { background: color-mix(in srgb, var(--z-bad) 45%, transparent); } .ev-sw.ev-l1 { background: color-mix(in srgb, var(--z-warn) 45%, transparent); } .ev-sw.ev-l2 { background: color-mix(in srgb, var(--z-ok) 45%, transparent); }
.ev-sw.ev-me { background: var(--accent); height: 3px; } .ev-sw.ev-tm { height: 0; border-top: 2px dashed var(--ink-3); border-radius: 0; }
.ev-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)); gap: 10px; }
.ev-card .sub { font-size: .78rem; }
.ev-card { margin: 0; }
.ev-ch { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.ev-v { font-size: 1.7rem; font-weight: 800; margin: 4px 0 2px; font-variant-numeric: tabular-nums; }
.ev-v small { font-size: .85rem; font-weight: 600; color: var(--ink-2); }
.ev-spark { width: 100%; height: 64px; margin-top: 8px; overflow: visible; }
.ev-spark .ev-line { fill: none; stroke: var(--accent); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
.ev-spark .ev-mean { fill: none; stroke: var(--ink-3); stroke-width: 1.6; stroke-dasharray: 4 3; }
.ev-spark .ev-dot { fill: var(--accent); stroke: var(--panel); stroke-width: 1.5; }
.ev-dates { display: flex; justify-content: space-between; font-size: .72rem; color: var(--ink-3); margin-top: 2px; }
.ev-dates span:only-child { margin: 0 auto; }
.ev-ul { margin: 0; padding-left: 18px; } .ev-ul li { margin: 6px 0; line-height: 1.45; }
details.ev-test { border-top: 1px solid var(--line); padding: 10px 0; }
details.ev-test > summary { display: flex; align-items: center; gap: 10px; cursor: pointer; flex-wrap: wrap; }
details.ev-test > summary b { flex: 1 1 auto; }
.ev-st-list { display: grid; gap: 2px; }
.ev-st-row { display: grid; grid-template-columns: auto 1fr 96px 34px; gap: 10px; align-items: center; padding: 6px 0; border-bottom: 1px solid var(--line-2); }
.ev-st-row:last-child { border-bottom: 0; }
.ev-st-n { font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ev-st-in { width: 100%; min-height: 40px; font-size: 1.05rem; text-align: center; }
.ev-norms { margin-top: 4px; }
.ev-norms input.ev-new { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 10%, var(--panel)); }
.ev-auto { display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; padding: 10px 12px; margin: 4px 0 12px; border-radius: 10px; background: color-mix(in srgb, var(--accent) 8%, transparent); }
.ev-auto > div { flex: 1 1 240px; }
.ev-hero { overflow: hidden; }
.ev-ctx { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 4px 0 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel); }
.ev-ctx.ext { border-color: var(--accent); box-shadow: inset 4px 0 0 var(--accent); }
.ev-ctx-l { font-size: .78rem; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--ink-3); }
.ev-ctx-sel { flex: 1 1 220px; min-width: 0; font-weight: 700; }
.ev-ctx-n { flex: 1 1 100%; font-size: .78rem; color: var(--ink-2); }
.ev-ptab td, .ev-ptab th { padding: 4px 6px 4px 0; }
.ev-ptab .ev-pn-in { width: 100%; min-width: 120px; }
.ev-next { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 12px; font-size: .92rem; }
.ev-next input { font: inherit; padding: 6px 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel); color: var(--ink); }
.ev-podium { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; align-items: end; max-width: 460px; margin: 0 auto; }
.ev-pod { display: flex; flex-direction: column; align-items: center; gap: 2px; background: none; border: 0; font: inherit; color: inherit; cursor: pointer; padding: 0; }
.ev-pm { font-size: 1.9rem; line-height: 1; } .ev-pn { font-weight: 800; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .ev-pd { font-weight: 900; font-size: 1.15rem; color: var(--z-ok-tx, var(--z-ok)); }
.ev-pb { width: 100%; border-radius: 10px 10px 4px 4px; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 8px; color: #fff; font-weight: 700; animation: evRise .7s cubic-bezier(.2,.9,.3,1.2) both; }
.ev-pb.p1 { background: linear-gradient(180deg, #f7e08a, #c99a1c); color: #3b2a02; } .ev-pb.p0 { background: linear-gradient(180deg, #e3e8ec, #8d9aa7); color: #1f2a33; } .ev-pb.p2 { background: linear-gradient(180deg, #e3ad7c, #a8683a); color: #2d1606; }
@keyframes evRise { from { transform: scaleY(.1); transform-origin: bottom; opacity: 0; } }
.ev-st-bar { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin: 10px 0 6px; }
.ev-seg { display: inline-flex; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.ev-seg button { font: inherit; font-size: .82rem; font-weight: 700; padding: 7px 10px; border: 0; background: var(--panel); color: var(--ink-2); cursor: pointer; }
.ev-seg button[aria-pressed="true"] { background: var(--accent); color: #fff; }
.ev-st-row.att { grid-template-columns: auto minmax(0, 1fr) repeat(3, 52px) 46px; gap: 6px; }
.ev-st-head { display: grid; grid-template-columns: 22px minmax(0, 1fr) repeat(3, 52px) 46px; gap: 6px; font-size: .72rem; font-weight: 700; color: var(--ink-3); text-align: center; }
.ev-att { font-size: .95rem !important; padding: 4px 2px; }
.ev-best { text-align: center; font-variant-numeric: tabular-nums; color: var(--accent); }
.ev-empty .ev-eh { display: flex; gap: 12px; align-items: flex-start; justify-content: space-between; margin-bottom: 8px; }
.ev-emoji { font-size: 2.6rem; }
.ev-step { display: grid; grid-template-columns: 34px 1fr; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line-2); }
.ev-sn { width: 30px; height: 30px; border-radius: 50%; background: var(--accent); color: #fff; display: grid; place-items: center; font-weight: 800; }
.ev-top { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 22px; align-items: center; }
@media (max-width: 760px) { .ev-top { grid-template-columns: 1fr; } }
.ev-cardw { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.ev-cardsvg { width: 100%; max-width: 250px; height: auto; filter: drop-shadow(0 10px 18px rgba(0,0,0,.25)); animation: evCard .6s cubic-bezier(.2,.9,.3,1.2) both; }
@keyframes evCard { from { transform: translateY(14px) rotate(-3deg) scale(.94); opacity: 0; } }
.ev-topr { display: grid; gap: 14px; min-width: 0; }
.ev-tier { font-size: .78rem; font-weight: 700; color: #1d1608; padding: 6px 10px; border-radius: 8px; }
.ev-hb { margin-top: 18px; }
.ev-gauge { width: 100%; max-width: 230px; display: block; margin: 4px auto 0; }
.ev-gauge .ev-ga { fill: none; stroke-width: 16; } .ev-gauge .ev-ga.b0 { stroke: color-mix(in srgb, var(--z-bad) 22%, transparent); } .ev-gauge .ev-ga.b1 { stroke: color-mix(in srgb, var(--z-warn) 22%, transparent); } .ev-gauge .ev-ga.b2 { stroke: color-mix(in srgb, var(--z-ok) 22%, transparent); }
.ev-gauge .ev-gf { fill: none; stroke-width: 16; stroke-linecap: round; } .ev-gauge .ev-gf.l0 { stroke: var(--z-bad); } .ev-gauge .ev-gf.l1 { stroke: var(--z-warn); } .ev-gauge .ev-gf.l2 { stroke: var(--z-ok); }
.ev-gauge .ev-gtm { stroke: var(--ink); stroke-width: 3; stroke-linecap: round; opacity: .6; }
.ev-gauge .ev-gn { stroke: var(--ink); stroke-width: 3.5; stroke-linecap: round; }
.ev-gauge .ev-gc { fill: var(--ink); }
.ev-gauge .ev-gv { font-size: 30px; font-weight: 800; fill: var(--ink); } .ev-gauge .ev-gu { font-size: 15px; fill: var(--ink-3); font-weight: 600; }
.ev-card .ev-spark { height: 48px; }
.ev-hh { display: flex; gap: 14px; align-items: center; }
.ev-hn { flex: 1; min-width: 0; }
.ev-name { font-size: 1.45rem; font-weight: 800; line-height: 1.15; }
.ev-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.ev-tag { font-size: .78rem; font-weight: 700; padding: 3px 9px; border-radius: 999px; }
.ev-tag.up { background: color-mix(in srgb, var(--z-ok) 18%, transparent); color: var(--z-ok-tx, var(--z-ok)); }
.ev-tag.dn { background: color-mix(in srgb, var(--z-warn) 18%, transparent); color: var(--z-warn-tx, var(--z-warn)); }
.ev-idx { display: flex; flex-direction: column; align-items: center; flex: none; }
.ev-idxl { font-size: .72rem; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--ink-2); margin-top: -2px; }
.ev-idxs { font-size: .78rem; color: var(--ink-3); }
.ev-idxs .up, .ev-qh small.up { color: var(--z-ok-tx, var(--z-ok)); } .ev-idxs .dn, .ev-qh small.dn { color: var(--z-bad-tx, var(--z-bad)); }
.ev-ring-big .ev-rbg { fill: none; stroke: var(--line-2); stroke-width: 11; }
.ev-ring-big .ev-rfg { fill: none; stroke-width: 11; stroke-linecap: round; transition: stroke-dasharray .6s ease; }
.ev-ring-big .ev-rv { font-size: 34px; font-weight: 800; fill: var(--ink); }
.ev-ring-big .ev-rl { font-size: 11px; fill: var(--ink-3); }
.ev-hb { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 18px; align-items: center; margin-top: 10px; }
@media (max-width: 760px) { .ev-hb { grid-template-columns: 1fr; } .ev-hh { flex-wrap: wrap; } }
.ev-rw { text-align: center; }
.ev-radar { width: 100%; max-width: 380px; height: auto; overflow: visible; }
.ev-radar .ev-band { stroke: none; } .ev-radar .ev-band.b2 { fill: color-mix(in srgb, var(--z-ok) 11%, transparent); } .ev-radar .ev-band.b1 { fill: color-mix(in srgb, var(--z-warn) 12%, var(--panel)); } .ev-radar .ev-band.b0 { fill: color-mix(in srgb, var(--z-bad) 12%, var(--panel)); }
.ev-radar .ev-ring { fill: none; stroke: var(--line); stroke-width: 1; }
.ev-radar .ev-pme { fill: color-mix(in srgb, var(--accent) 30%, transparent); stroke: var(--accent); stroke-width: 3; stroke-linejoin: round; animation: evGrow .7s ease both; transform-origin: 160px 160px; }
.ev-radar .ev-ptm { fill: none; stroke: var(--ink-2); stroke-width: 1.8; stroke-dasharray: 6 4; }
.ev-radar .ev-ppr { fill: none; stroke: var(--ink-3); stroke-width: 1.6; stroke-dasharray: 2 4; stroke-linecap: round; }
.ev-radar .ev-pt { stroke: var(--panel); stroke-width: 2.5; }
.ev-radar .ev-axl { font-size: 13px; font-weight: 700; fill: var(--ink); }
.ev-radar .ev-axv { font-size: 13px; font-weight: 800; fill: var(--accent); }
@keyframes evGrow { from { transform: scale(.2); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.ev-sw.ev-pv { height: 0; border-top: 2px dotted var(--ink-3); border-radius: 0; }
.ev-chk { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
.ev-qbars { display: grid; gap: 12px; }
.ev-qh { display: flex; justify-content: space-between; align-items: baseline; font-size: .92rem; }
.ev-qh span { font-weight: 800; font-size: 1.05rem; font-variant-numeric: tabular-nums; }
.ev-qh small { font-size: .75rem; font-weight: 700; }
.ev-qt { position: relative; height: 12px; border-radius: 99px; background: linear-gradient(90deg, color-mix(in srgb, var(--z-bad) 14%, transparent) 0 33.3%, color-mix(in srgb, var(--z-warn) 14%, transparent) 33.3% 66.6%, color-mix(in srgb, var(--z-ok) 14%, transparent) 66.6%); margin-top: 4px; }
.ev-qt i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 99px; animation: evBar .7s ease both; }
.ev-qt em { position: absolute; top: -3px; bottom: -3px; width: 3px; margin-left: -1.5px; background: var(--ink); border-radius: 2px; opacity: .55; }
@keyframes evBar { from { width: 0; } }
.ev-rank { display: grid; gap: 4px; }
.ev-rk { display: grid; grid-template-columns: 26px minmax(70px, 130px) 1fr 34px; gap: 10px; align-items: center; background: none; border: 0; padding: 6px 4px; border-radius: 8px; font: inherit; color: inherit; text-align: left; cursor: pointer; }
.ev-rk:hover { background: var(--line-2); }
.ev-rkn { font-weight: 800; color: var(--ink-3); text-align: center; } .ev-rkp { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ev-rkt { height: 10px; border-radius: 99px; background: var(--line-2); position: relative; overflow: hidden; } .ev-rkt i { position: absolute; inset: 0 auto 0 0; border-radius: 99px; animation: evBar .7s ease both; }
.ev-rk b { text-align: right; font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .ev-radar .ev-pme, .ev-qt i, .ev-rkt i { animation: none; } } .ev-norms td, .ev-norms th { padding: 4px 8px 4px 0; text-align: left; }
`));
(function () {
  const a = document.querySelector('a.tab[href="#tests"]'); if (a) a.textContent = EV('Evaluación física', 'Fitness');
})();

/* ==F32-END== */
