/* ==F20-START== */

/* ================= modo partido en directo: cronómetro, cambios, goles y tarjetas → acta ================= */
const LV = (es, en) => LANG === 'en' ? en : es;
const liveKey = j => 'mt-live-' + (store.team || 'main') + '-' + j;
function liveLoad(j) { try { return JSON.parse(localStorage.getItem(liveKey(j)) || 'null'); } catch (_) { return null; } }
function liveSave(st) { try { localStorage.setItem(liveKey(st.j), JSON.stringify(st)); } catch (_) {} }
function liveClear(j) { try { localStorage.removeItem(liveKey(j)); } catch (_) {} }
function liveSec(st) { return st.acc + (st.t0 ? Math.max(0, (Date.now() - st.t0) / 1000) : 0); }
function liveMin(st) {
  const half = st.dur / 2, s = liveSec(st);
  if (st.phase === 'setup' || st.phase === 'h1') return Math.min(half, Math.max(1, Math.ceil(s / 60)));
  if (st.phase === 'ht') return half;
  if (st.phase === 'h2') return Math.min(st.dur, half + Math.ceil(s / 60));
  return st.dur;
}
const liveClock = st => { const s = Math.floor(liveSec(st)), off = st.phase === 'h2' || st.phase === 'end' ? st.dur / 2 * 60 : 0, t = s + off; return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60); };
// recorre los eventos y devuelve en qué tramos ha estado cada jugador en el campo
function liveStints(st) {
  const on = new Map(st.tit.map(p => [p, 0])), out = {};
  const close = (p, m) => { if (!on.has(p)) return; (out[p] = out[p] || []).push([on.get(p), m]); on.delete(p); };
  st.ev.slice().sort((a, b) => a.min - b.min || a.n - b.n).forEach(e => {
    if (e.k === 'sub') { close(e.out, e.min); if (e.in) on.set(e.in, e.min); }
    if (e.k === 'rc') close(e.pid, e.min);
  });
  const end = st.phase === 'end' ? st.dur : liveMin(st);
  on.forEach((x, p) => (out[p] = out[p] || []).push([x, end]));
  return out;
}
function liveCurrent(st) {
  const on = new Set(st.tit);
  st.ev.slice().sort((a, b) => a.min - b.min || a.n - b.n).forEach(e => { if (e.k === 'sub') { on.delete(e.out); if (e.in) on.add(e.in); } if (e.k === 'rc') on.delete(e.pid); });
  return on;
}
function liveNew(M, j) {
  const d0 = (M.docs.matches || []).find(x => x.j === j) || {};
  const acta = d0.acta || [];
  return { j, phase: 'setup', dur: d0.dur || M.cfg.dur || 90, acc: 0, t0: null, conv: acta.map(a => a.pid), tit: acta.filter(a => a.tit).map(a => a.pid), ev: [], n: 0 };
}
let liveTimer = 0, liveLock = null;
async function liveWake(on) {
  try { if (on && !liveLock && navigator.wakeLock) liveLock = await navigator.wakeLock.request('screen'); if (!on && liveLock) { await liveLock.release(); liveLock = null; } } catch (_) {}
}
function livePick(title, opts, extra) {
  return new Promise(res => {
    const close = v => { sh.remove(); res(v); };
    const sh = h('div', { class: 'lv-pick', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onclick: e => { if (e.target === sh) close(null); } },
      h('div', { class: 'lv-pick-in' }, h('div', { class: 'lv-pick-h' }, h('b', null, title), h('button', { class: 'btn sm', type: 'button', onclick: () => close(null) }, LV('Cancelar', 'Cancel'))),
        h('div', { class: 'lv-grid' }, opts.map(o => h('button', { type: 'button', class: 'lv-p', onclick: () => close(o.v) }, o.d != null && o.d !== '' ? h('b', null, o.d) : null, h('span', null, o.l)))),
        extra ? h('div', { class: 'controls', style: 'margin-top:10px' }, extra.map(x => h('button', { class: 'btn sm', type: 'button', onclick: () => close(x.v) }, x.l))) : null));
    document.body.append(sh);
  });
}
function liveView(main, j) {
  const M = MODEL, pmap = Object.fromEntries(M.players.map(p => [p.id, p]));
  const m = M.matches.find(x => x.j === j) || { j, rival: '' };
  let st = liveLoad(j) || liveNew(M, j);
  const nm = id => (pmap[id] && pmap[id].name) || '?', dor = id => (pmap[id] && pmap[id].dorsal) ?? '';
  const opt = id => ({ v: id, l: nm(id), d: dor(id) });
  const save = () => { liveSave(st); draw(); };
  const exit = () => { clearInterval(liveTimer); liveWake(false); UI.live = null; UI.j = j; route(); };
  const wrap = h('div', { class: 'lv' });
  main.append(wrap);
  function score() { const f = st.ev.filter(e => e.k === 'gf').length, c = st.ev.filter(e => e.k === 'gc').length; return m.campo === 'Visitante' ? c + ' - ' + f : f + ' - ' + c; }
  // tiros: los goles cuentan como tiro (menos los de propia puerta del rival)
  const shotsF = (ev, half) => ev.filter(e => (e.k === 'tf' || (e.k === 'gf' && !e.own)) && (!half || halfOf(e.min, st.dur) === half)).length;
  const shotsC = (ev, half) => ev.filter(e => (e.k === 'tc' || e.k === 'gc') && (!half || halfOf(e.min, st.dur) === half)).length;
  function shotsLine() { const f = shotsF(st.ev), c = shotsC(st.ev); if (!st.ev.some(e => e.k === 'tf' || e.k === 'tc')) return null; return h('div', { class: 'lv-shots' }, LV('Tiros ', 'Shots ') + (m.campo === 'Visitante' ? c + ' · ' + f : f + ' · ' + c)); }
  function addEv(e) { st.n = (st.n || 0) + 1; st.ev.push({ ...e, n: st.n }); save(); if (navigator.vibrate) navigator.vibrate(30); }
  function evText(e) {
    if (e.k === 'sub') return ['🔁', h('span', { class: 'in' }, '▲ ' + nm(e.in)), ' ', h('span', { class: 'out' }, '▼ ' + nm(e.out))];
    if (e.k === 'gf') return ['⚽ ', h('b', null, e.own ? LV('Gol en propia del rival', 'Own goal by opponent') : nm(e.pid)), e.ast ? LV(' (asist. ', ' (assist ') + nm(e.ast) + ')' : ''];
    if (e.k === 'gc') return ['⚽ ', LV('Gol de ', 'Goal by ') + (m.rival || LV('el rival', 'the opponent'))];
    if (e.k === 'ya') return ['🟨 ', nm(e.pid)];
    if (e.k === 'rc') return ['🟥 ', nm(e.pid)];
    if (e.k === 'tf') return ['🎯 ', LV('Tiro nuestro', 'Our shot')];
    if (e.k === 'tc') return ['🎯 ', LV('Tiro de ', 'Shot by ') + (m.rival || LV('el rival', 'the opponent'))];
    return [];
  }
  function drawSetup() {
    const active = M.players.filter(p => p.estado !== 'Baja');
    const conv = new Set(st.conv), tit = new Set(st.tit);
    const cnt = h('div', { class: 'sub' });
    const upd = () => { cnt.textContent = LV(`Convocados: ${conv.size} · Titulares: ${tit.size} de ${nXI()}`, `Squad: ${conv.size} · Starters: ${tit.size} of ${nXI()}`); };
    const chip = p => {
      const b = h('button', { type: 'button', class: 'lv-p' }, h('b', null, p.dorsal ?? ''), h('span', null, p.name), h('small', null));
      const paint = () => { const s = tit.has(p.id) ? 'tit' : conv.has(p.id) ? 'conv' : 'off'; b.className = 'lv-p ' + s; b.lastChild.textContent = s === 'tit' ? LV('Titular', 'Starter') : s === 'conv' ? LV('Banquillo', 'Bench') : LV('No va', 'Out'); };
      b.onclick = () => { if (tit.has(p.id)) { tit.delete(p.id); conv.delete(p.id); } else if (conv.has(p.id)) tit.add(p.id); else conv.add(p.id); paint(); upd(); };
      paint(); return b;
    };
    upd();
    wrap.replaceChildren(
      h('div', { class: 'view-head' }, h('div', null, h('h2', null, LV('Partido en directo', 'Live match') + ' · J' + j), h('div', { class: 'sub' }, (m.rival ? 'vs ' + m.rival + ' · ' : '') + LV('Toca cada jugador: banquillo → titular → no va.', 'Tap each player: bench → starter → out.')))),
      h('div', { class: 'panel' }, h('div', { class: 'controls', style: 'justify-content:space-between;margin-bottom:10px' }, cnt,
        h('label', { class: 'sub', style: 'display:inline-flex;gap:6px;align-items:center' }, LV('Duración', 'Length'), h('input', { type: 'number', class: 'n', value: st.dur, style: 'width:70px', onchange: e => { const v = +e.target.value; if (v >= 20 && v <= 130) st.dur = v; } }), 'min')),
        h('div', { class: 'lv-grid' }, active.map(chip))),
      h('div', { class: 'bar-actions' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => {
          if (!tit.size) { toast(LV('Marca a los titulares', 'Pick the starters'), true); return; }
          if (tit.size !== nXI() && !confirm(LV(`Hay ${tit.size} titulares en vez de ${nXI()}. ¿Empezar igualmente?`, `There are ${tit.size} starters instead of ${nXI()}. Start anyway?`))) return;
          st.conv = [...conv]; st.tit = [...tit]; st.phase = 'h1'; st.acc = 0; st.t0 = Date.now(); save();
        } }, LV('▶ Empezar partido', '▶ Kick off')),
        h('button', { class: 'btn', type: 'button', onclick: exit }, LV('Volver', 'Back'))));
  }
  function drawLive() {
    const on = liveCurrent(st), sent = new Set(st.ev.filter(e => e.k === 'rc').map(e => e.pid));
    const bench = st.conv.filter(p => !on.has(p) && !sent.has(p));
    const stints = liveStints(st), mins = p => (stints[p] || []).reduce((t, [a, b]) => t + b - a, 0);
    const running = !!st.t0;
    const phaseL = { h1: LV('1ª parte', '1st half'), ht: LV('Descanso', 'Half-time'), h2: LV('2ª parte', '2nd half'), end: LV('Final', 'Full time') }[st.phase];
    const clockEl = h('div', { class: 'lv-clock' + (running ? '' : ' paused') }, liveClock(st));
    const ctrl = [];
    if (st.phase === 'h1' || st.phase === 'h2') ctrl.push(h('button', { class: 'btn', type: 'button', onclick: () => { if (st.t0) { st.acc = liveSec(st); st.t0 = null; } else st.t0 = Date.now(); save(); } }, running ? LV('⏸ Pausar', '⏸ Pause') : LV('▶ Seguir', '▶ Resume')));
    if (st.phase === 'h1') ctrl.push(h('button', { class: 'btn', type: 'button', onclick: () => { st.acc = 0; st.t0 = null; st.phase = 'ht'; save(); } }, LV('Fin 1ª parte', 'End 1st half')));
    if (st.phase === 'ht') ctrl.push(h('button', { class: 'btn primary', type: 'button', onclick: () => { st.phase = 'h2'; st.acc = 0; st.t0 = Date.now(); save(); } }, LV('▶ Empezar 2ª parte', '▶ Start 2nd half')));
    if (st.phase === 'h2') ctrl.push(h('button', { class: 'btn', type: 'button', onclick: () => { if (!confirm(LV('¿Terminar el partido?', 'End the match?'))) return; st.acc = 0; st.t0 = null; st.phase = 'end'; save(); } }, LV('Fin del partido', 'Full time')));
    const act = (l, cls, fn, dis) => h('button', { type: 'button', class: 'lv-act ' + cls, disabled: !!dis || st.phase === 'end', onclick: fn }, l);
    const fieldOpts = () => [...on].map(opt);
    wrap.replaceChildren(h('div', { class: 'lv-stick' },
      h('div', { class: 'lv-top panel' },
        h('div', { class: 'lv-sc' }, h('span', { class: 'lv-t' }, m.campo === 'Visitante' ? (m.rival || LV('Rival', 'Opp.')) : M.cfg.team), h('span', { class: 'lv-score' }, score()), h('span', { class: 'lv-t r' }, m.campo === 'Visitante' ? M.cfg.team : (m.rival || LV('Rival', 'Opp.')))), shotsLine(),
        h('div', { class: 'lv-cl' }, clockEl, h('span', { class: 'pill' }, phaseL)),
        h('div', { class: 'controls', style: 'justify-content:center' }, ctrl)),
      h('div', { class: 'lv-acts' },
        act(LV('🔁 Cambio', '🔁 Sub'), 'sub', async () => {
          const out = await livePick(LV('¿Quién sale?', 'Who comes off?'), fieldOpts()); if (!out) return;
          const inn = await livePick(LV('¿Quién entra por ', 'Who comes on for ') + nm(out) + '?', bench.map(opt)); if (!inn) return;
          addEv({ k: 'sub', min: liveMin(st), out, in: inn });
        }, !bench.length),
        act(LV('⚽ Gol nuestro', '⚽ Our goal'), 'gf', async () => {
          const pid = await livePick(LV('¿Quién ha marcado?', 'Who scored?'), fieldOpts(), [{ v: '__own', l: LV('En propia del rival', 'Opponent own goal') }]); if (!pid) return;
          let ast = null;
          if (pid !== '__own') { ast = await livePick(LV('¿Asistencia?', 'Assist?'), fieldOpts().filter(o => o.v !== pid), [{ v: '__none', l: LV('Sin asistencia', 'No assist') }]); if (!ast) return; if (ast === '__none') ast = null; }
          addEv({ k: 'gf', min: liveMin(st), pid: pid === '__own' ? null : pid, own: pid === '__own', ast });
        }),
        act(LV('⚽ Gol rival', '⚽ Their goal'), 'gc', () => { addEv({ k: 'gc', min: liveMin(st) }); }),
        act(LV('🎯 Tiro nuestro', '🎯 Our shot'), 'tf', () => { addEv({ k: 'tf', min: liveMin(st) }); }),
        act(LV('🎯 Tiro rival', '🎯 Their shot'), 'tc', () => { addEv({ k: 'tc', min: liveMin(st) }); }),
        act('🟨 ' + LV('Amarilla', 'Yellow'), 'ya', async () => { const pid = await livePick(LV('Amarilla para…', 'Yellow card for…'), [...on, ...bench].map(opt)); if (!pid) return; addEv({ k: 'ya', min: liveMin(st), pid }); }),
        act('🟥 ' + LV('Roja', 'Red'), 'rc', async () => { const pid = await livePick(LV('Roja para…', 'Red card for…'), fieldOpts()); if (!pid) return; addEv({ k: 'rc', min: liveMin(st), pid }); }),
        h('button', { type: 'button', class: 'lv-act undo', disabled: !st.ev.length, onclick: () => { const e = st.ev[st.ev.length - 1]; if (e && confirm(LV('¿Deshacer el último? ', 'Undo the last one? ') + e.min + "' " + evText(e).map(x => typeof x === 'string' ? x : x.textContent).join(''))) { st.ev.pop(); save(); } } }, LV('↶ Deshacer', '↶ Undo')))),
      h('div', { class: 'grid lv-cols' },
        h('div', { class: 'panel' }, h('h3', null, LV('En el campo', 'On the pitch') + ' (' + on.size + ')'),
          h('div', { class: 'lv-list' }, [...on].map(p => h('div', { class: 'lv-row' }, h('b', null, dor(p)), h('span', null, nm(p), st.ev.some(e => e.k === 'ya' && e.pid === p) ? ' 🟨' : ''), h('small', null, mins(p) + "'"))))),
        h('div', { class: 'panel' }, h('h3', null, LV('Banquillo', 'Bench') + ' (' + bench.length + ')'),
          bench.length ? h('div', { class: 'lv-list' }, bench.map(p => h('div', { class: 'lv-row bench' }, h('b', null, dor(p)), h('span', null, nm(p)), h('small', null, mins(p) ? mins(p) + "'" : '')))) : h('div', { class: 'muted' }, LV('Nadie en el banquillo.', 'Nobody on the bench.'))),
        h('div', { class: 'panel' }, h('h3', null, LV('Lo que ha pasado', 'Match log')),
          st.ev.length ? h('div', { class: 'subs' }, st.ev.slice().sort((a, b) => b.min - a.min || b.n - a.n).map(e => h('div', null, h('span', { class: 'm' }, e.min + "'"), h('span', null, ...evText(e))))) : h('div', { class: 'muted' }, LV('Aún nada. Usa los botones de arriba.', 'Nothing yet. Use the buttons above.')))),
      h('div', { class: 'bar-actions' },
        h('button', { class: 'btn' + (st.phase === 'end' ? ' primary' : ''), type: 'button', onclick: finish }, LV('Guardar acta', 'Save match report')),
        h('button', { class: 'btn', type: 'button', onclick: exit }, LV('Salir (sigue contando)', 'Leave (keeps running)')),
        h('button', { class: 'btn danger', type: 'button', onclick: () => { if (confirm(LV('¿Descartar el directo? Se pierde lo apuntado.', 'Discard the live match? Everything noted is lost.'))) { liveClear(j); exit(); } } }, LV('Descartar', 'Discard'))));
    clearInterval(liveTimer);
    const m0 = liveMin(st);
    liveTimer = setInterval(() => { if (!document.body.contains(clockEl)) { clearInterval(liveTimer); return; } clockEl.textContent = liveClock(st); if (liveMin(st) !== m0) draw(); }, 500);
    liveWake(running);
  }
  async function finish() {
    if (st.phase !== 'end' && !confirm(LV('El partido no ha terminado. ¿Guardar el acta con los minutos hasta ahora?', 'The match has not ended. Save the report with the minutes so far?'))) return;
    const d0 = (M.docs.matches || []).find(x => x.j === j) || { id: 'j' + pad2(j), j };
    const end = st.phase === 'end' ? st.dur : liveMin(st);
    const stints = liveStints(st);
    const old = Object.fromEntries((d0.acta || []).map(a => [a.pid, a]));
    const many = isFS() || Object.values(stints).some(s => s.length > 2);
    const acta = st.conv.map(pid => {
      const s = stints[pid] || [], t = st.tit.includes(pid), o = old[pid] || {};
      const a = { pid, tit: t, dem: o.dem || '', val: o.val ?? null, gc: 0,
        goals: st.ev.filter(e => e.k === 'gf' && e.pid === pid).length, ast: st.ev.filter(e => e.k === 'gf' && e.ast === pid).length,
        ya: st.ev.filter(e => e.k === 'ya' && e.pid === pid).length, rc: st.ev.filter(e => e.k === 'rc' && e.pid === pid).length };
      if (many) { a.mt = s.reduce((x, [p, q]) => x + q - p, 0); return a; }
      const cut = v => v >= end ? null : v;
      if (t) { a.e = null; a.s = s[0] ? cut(s[0][1]) : 0; }
      else { a.e = s[0] ? s[0][0] : null; a.s = s[0] ? cut(s[0][1]) : null; }
      a.re = s[1] ? s[1][0] : null; a.rs = s[1] ? cut(s[1][1]) : null;
      return a;
    });
    const goals = st.ev.filter(e => e.k === 'gf' || e.k === 'gc').sort((a, b) => a.min - b.min).map(e => e.k === 'gc' ? { side: 'c', min: e.min } : { side: 'f', min: e.min, pid: e.pid || null, own: !!e.own, ast: e.ast || null });
    const fav = goals.filter(e => e.side !== 'c'), con = goals.filter(e => e.side === 'c');
    const doc = { ...d0, j, date: d0.date ?? todaySerial(), dur: st.dur, acta, goals,
      gf1: fav.filter(e => halfOf(e.min, st.dur) === 1).length, gf2: fav.filter(e => halfOf(e.min, st.dur) === 2).length,
      gc1: con.filter(e => halfOf(e.min, st.dur) === 1).length, gc2: con.filter(e => halfOf(e.min, st.dur) === 2).length };
    if (st.ev.some(e => e.k === 'tf' || e.k === 'tc')) Object.assign(doc, { tf1: shotsF(st.ev, 1), tf2: shotsF(st.ev, 2), tc1: shotsC(st.ev, 1), tc2: shotsC(st.ev, 2) });
    delete doc.id;
    try {
      await writeDoc('matches', d0.id || 'j' + pad2(j), doc);
      liveClear(j); clearInterval(liveTimer); liveWake(false);
      toast(LV('Acta guardada. Revisa los datos en «Editar partido y acta».', 'Report saved. Check it in “Edit match and report”.'));
      UI.live = null; UI.j = j; route();
    } catch (e) { toast(errText(e), true); }
  }
  function draw() { if (st.phase === 'setup') drawSetup(); else drawLive(); }
  draw();
}
const vPartidos20 = VIEWS.partidos;
VIEWS.partidos = function (main) {
  if (UI.live != null && canEdit()) return liveView(main, UI.live);
  vPartidos20(main);
  if (!canEdit() || UI.editMatch != null || UI.convoca != null) return;
  const M = MODEL, m = M && (M.matches.find(x => x.j === UI.j) || M.matches[0]);
  if (!m) return;
  const run = liveLoad(m.j);
  const btn = h('button', { class: 'btn' + (run || !m.played ? ' primary' : ''), type: 'button', 'data-noi18n': '', onclick: () => { UI.live = m.j; route(); } }, run ? LV('⏱ Volver al directo', '⏱ Back to live') : LV('⏱ Partido en directo', '⏱ Live match'));
  const ctl = main.querySelector('.view-head .controls');
  if (ctl) ctl.prepend(btn);
  let any = null; try { const pre = liveKey(''); for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(pre)) { const x = liveLoad(+k.slice(pre.length)); if (x && x.phase !== 'setup') any = x; } } } catch (_) {}
  if (any) main.querySelector('.view-head').after(h('div', { class: 'info', style: 'margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, h('span', { style: 'flex:1 1 200px' }, LV('⏱ Hay un partido en directo en marcha (J' + any.j + ').', '⏱ A live match is running (R' + any.j + ').')), h('button', { class: 'btn sm primary', type: 'button', onclick: () => { UI.live = any.j; route(); } }, LV('Volver al directo', 'Back to live'))));
};
(function css() {
  document.head.append(h('style', { id: 'f20-css' }, `
.lv-top { text-align: center; }
.lv-cols { grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); align-items: start; }
.lv-sc { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); align-items: center; gap: 10px; }
.lv-t { font: 760 1.05rem/1.15 var(--display); font-stretch: 78%; overflow-wrap: anywhere; text-align: right; }
.lv-t.r { text-align: left; }
.lv-score { font: 800 2.6rem/1 var(--display); font-stretch: 66%; white-space: nowrap; padding: 0 8px; }
.lv-cl { display: flex; justify-content: center; align-items: center; gap: 10px; margin: 8px 0 10px; }
.lv-clock { font: 800 2.2rem/1 var(--display); font-stretch: 70%; font-variant-numeric: tabular-nums; }
.lv-clock.paused { opacity: .55; }
.lv-acts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 12px 0 16px; }
.lv-act { min-height: 62px; border-radius: 14px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); font: 700 1rem var(--body); cursor: pointer; }
.lv-act.sub { background: var(--accent); color: #fff; border-color: var(--accent); }
.lv-act.gf { background: color-mix(in srgb, var(--z-ok) 16%, var(--panel)); }
.lv-act.gc { background: color-mix(in srgb, var(--z-bad) 12%, var(--panel)); }
.lv-act:disabled { opacity: .45; cursor: default; }
.lv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.lv-p { display: flex; align-items: center; gap: 8px; text-align: left; padding: 10px; border-radius: 12px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); font: 600 .95rem var(--body); cursor: pointer; min-height: 48px; }
.lv-p b { min-width: 24px; color: var(--accent); }
.lv-p span { flex: 1; min-width: 0; }
.lv-p small { font-size: .75rem; color: var(--ink-3); }
.lv-p.tit { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--panel)); }
.lv-p.tit small { color: var(--accent); font-weight: 700; }
.lv-p.off { opacity: .5; }
.lv-list { display: flex; flex-direction: column; }
.lv-row { display: flex; gap: 10px; align-items: center; padding: 7px 2px; border-top: 1px solid var(--line-2); }
.lv-row:first-child { border-top: 0; }
.lv-row b { min-width: 24px; color: var(--accent); }
.lv-row span { flex: 1; font-weight: 600; }
.lv-row small { color: var(--ink-3); font-variant-numeric: tabular-nums; }
.lv-pick { position: fixed; inset: 0; z-index: 90; background: rgba(0,0,0,.45); display: flex; align-items: flex-end; justify-content: center; }
.lv-pick-in { background: var(--panel); width: min(640px, 100%); max-height: 85vh; overflow: auto; border-radius: 18px 18px 0 0; padding: 16px 16px calc(16px + env(safe-area-inset-bottom)); }
.lv-pick-h { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 10px; }
@media (min-width: 641px) { .lv-pick { align-items: center; } .lv-pick-in { border-radius: 18px; } .lv-acts { grid-template-columns: repeat(4, 1fr); } }
`));
})();

/* ================= carga prevista frente a real: ACWR proyectado si se cumple el plan ================= */
const PL = (es, en) => LANG === 'en' ? en : es;
function planProjection(M, w) {
  const cfg = M.cfg, days = planWeek(M, w), ewma = cfg.acwrMode === 'ewma';
  const today = todaySerial(), left = days.filter(d => d.real == null && d.plan > 0 && d.date >= today);
  const out = M.players.filter(p => p.estado !== 'Baja' && p.estado !== 'Invitado').map(p => {
    const pw = M.pw[p.name] || [], cur = pw[w - 1];
    const inj = !!(p.injury && (p.injury.alta == null || p.injury.alta > days[6].date));
    const mine = inj ? [] : left.filter(d => !injuredOn(M, p.name, d.date));
    const done = cur ? cur.load : 0, plan = mine.reduce((t, d) => t + d.plan, 0);
    const past = []; for (let i = 0; i < w - 1; i++) past.push(...(pw[i] ? pw[i].days : [0, 0, 0, 0, 0, 0, 0]));
    const weekDays = sc => days.map((d, k) => (cur && d.real != null ? cur.days[k] : 0) + (mine.includes(d) ? d.plan * sc : 0));
    const acwrAt = sc => {
      const wd = weekDays(sc), acute = wd.reduce((t, v) => t + v, 0);
      if (ewma) {
        const series = past.concat(wd); if (series.length < 14) return null;
        const la = 2 / 8, lc = 2 / 29, seed = mean(series.slice(0, 7)) || 0; let a = seed, c = seed;
        series.forEach(v => { a = la * v + (1 - la) * a; c = lc * v + (1 - lc) * c; });
        return c > 0 ? a / c : null;
      }
      const prev = []; for (let i = Math.max(0, w - 4); i < w - 1; i++) prev.push(pw[i] ? pw[i].load : 0);
      const S = prev.reduce((t, v) => t + v, 0); if (!prev.length || S <= 0) return null;
      const chronic = (S + acute) / (prev.length + 1); return chronic > 0 ? acute / chronic : null;
    };
    const acwr = acwrAt(1);
    // carga total de la semana con la que se llegaría a un ACWR objetivo (ajustando lo que queda)
    const target = r => {
      if (!plan || acwr == null) return null;
      const f0 = acwrAt(0); if (f0 != null && f0 >= r) return { total: done, over: true };
      let a = 0, b = 4; if ((acwrAt(b) ?? 0) < r) return { total: done + plan * b, more: true };
      for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if ((acwrAt(m) ?? 0) < r) a = m; else b = m; }
      return { total: done + plan * a };
    };
    return { p, done, plan, acute: done + plan, acwr, zone: zoneOf(acwr, cfg), inj, max: acwr != null && acwr > cfg.opt ? target(cfg.opt) : null, min: acwr != null && acwr < cfg.lo ? target(cfg.lo) : null };
  });
  return { days, left, rows: out };
}
function planProjPanel(M, w) {
  const cfg = M.cfg, P = planProjection(M, w);
  const cur = Math.max(1, Math.floor((todaySerial() - cfg.start) / 7) + 1);
  if (w < cur) return null;
  const rows = P.rows.filter(r => !r.inj && r.acwr != null);
  if (!rows.length) return h('div', { class: 'panel section-gap', 'data-noi18n': '' }, h('h3', null, PL('ACWR previsto si se cumple el plan', 'Projected ACWR if the plan is followed')),
    emptyBox('chart', PL('Aún no hay historial suficiente', 'Not enough history yet'), PL('Hace falta al menos una semana anterior con cargas registradas para proyectar el ACWR.', 'At least one previous week with logged loads is needed to project the ACWR.'), null, { small: true }));
  const hi = rows.filter(r => r.acwr > cfg.opt).sort((a, b) => b.acwr - a.acwr), lo = rows.filter(r => r.acwr < cfg.lo).sort((a, b) => a.acwr - b.acwr);
  const team = mean(rows.map(r => r.acwr));
  const tz = zoneOf(team, cfg);
  const line = r => h('tr', null,
    h('td', { class: 'name' }, r.p.name, ' ', h('span', { class: 'muted', style: 'font-weight:500' }, r.p.pos || '')),
    h('td', null, fmt0(r.done)), h('td', null, r.plan ? '+' + fmt0(r.plan) : '—'), h('td', null, h('b', null, fmt0(r.acute))),
    h('td', null, zonePill({ ...r.zone, t: fmt2(r.acwr) })),
    h('td', { class: 'l', style: 'white-space:normal;min-width:190px' },
      r.max ? (r.max.over ? PL('Ya va por encima con lo hecho: lo que queda, suave o descanso.', 'Already above with what is done: keep the rest light or rest.')
          : PL(`Para no pasar de ${fmt1(cfg.opt)}: unas ${fmt0(r.max.total - r.done)} UA en lo que queda (en vez de ${fmt0(r.plan)}, un ${Math.round((1 - (r.max.total - r.done) / r.plan) * 100)} % menos).`, `To stay ≤ ${fmt1(cfg.opt)}: about ${fmt0(r.max.total - r.done)} AU for the rest (instead of ${fmt0(r.plan)}, ${Math.round((1 - (r.max.total - r.done) / r.plan) * 100)} % less).`))
        : r.min ? PL(`Para llegar a ${fmt1(cfg.lo)}: unas ${fmt0(r.min.total - r.done)}${r.min.more ? '+' : ''} UA en lo que queda (plan: ${fmt0(r.plan)}). Puede asumir más.`, `To reach ${fmt1(cfg.lo)}: about ${fmt0(r.min.total - r.done)}${r.min.more ? '+' : ''} AU for the rest (plan: ${fmt0(r.plan)}).`)
        : r.acwr > cfg.opt || r.acwr < cfg.lo ? PL('No quedan días planificados esta semana para ajustar.', 'No planned days left to adjust.') : ''));
  const list = [...hi, ...lo];
  return h('div', { class: 'panel section-gap', id: 'planproj', 'data-noi18n': '' },
    h('h3', null, PL('ACWR previsto si se cumple el plan', 'Projected ACWR if the plan is followed')),
    h('div', { class: 'note', style: 'margin:0 0 10px' }, P.left.length
      ? PL(`Suma lo que cada jugador ya ha hecho esta semana y lo que queda planificado (${P.left.length} día${P.left.length > 1 ? 's' : ''}: ${P.left.map(d => DOW_LONG[d.k].slice(0, 3)).join(', ')}). Los lesionados no cuentan.`, `Adds what each player has done this week plus what is still planned (${P.left.length} day${P.left.length > 1 ? 's' : ''}). Injured players are excluded.`)
      : PL('No quedan días planificados esta semana: es el ACWR con lo ya registrado.', 'No planned days left this week: this is the ACWR with what is logged.')),
    h('div', { class: 'kpis', style: 'margin-bottom:10px' },
      kpi(PL('ACWR medio previsto', 'Mean projected ACWR'), zonePill({ ...tz, t: fmt2(team) })),
      kpi(PL('Por encima de ', 'Above ') + fmt1(cfg.opt), h('span', { style: hi.length ? 'color:var(--z-bad)' : '' }, hi.length)),
      kpi(PL('Por debajo de ', 'Below ') + fmt1(cfg.lo), lo.length),
      kpi(PL('En rango', 'In range'), rows.length - hi.length - lo.length)),
    list.length ? h('div', { class: 'tablewrap' }, h('table', { 'data-mcspec': 'proj' },
      h('thead', null, h('tr', null, [PL('Jugador', 'Player'), PL('Hecho', 'Done'), PL('Plan', 'Plan'), PL('Total', 'Total'), PL('ACWR previsto', 'Proj. ACWR'), PL('Qué hacer', 'What to do')].map((t, k) => h('th', { class: k === 0 || k === 5 ? 'l' : '' }, t)))),
      h('tbody', null, list.map(line))))
      : h('div', { class: 'muted' }, PL('Con este plan, todos acabarían la semana en rango. 👍', 'With this plan everyone ends the week in range. 👍')));
}
const vPlan21 = VIEWS.plan;
VIEWS.plan = function (main) {
  vPlan21(main);
  const M = MODEL; if (!M || UI.planW == null) return;
  const pn = planProjPanel(M, UI.planW); if (!pn) return;
  const panels = [...main.querySelectorAll(':scope > .panel')];
  const after = panels.find(x => x.querySelector('input[id^="pl-"], #planDays')) || panels[1] || panels[panels.length - 1];
  if (after) after.after(pn); else main.append(pn);
};
// RPE × minutos previstos rellenan la carga del día
function planCalcInputs(d, edit) {
  const det = d.det || {};
  if (!edit) return det.rpe != null || det.min != null ? (det.rpe ?? '—') + ' × ' + (det.min ?? '—') + "'" : '—';
  const sync = () => { const r = num($('#pr-' + d.k).value), m = num($('#pm-' + d.k).value); if (r != null && m != null) { const e = $('#pl-' + d.k); e.value = Math.round(r * m); e.dispatchEvent(new Event('input')); } UI.editing = true; };
  return h('span', { class: 'plcalc' }, h('input', { type: 'number', inputmode: 'decimal', class: 'n s', id: 'pr-' + d.k, value: det.rpe ?? '', placeholder: 'RPE', min: 0, max: 10, step: .5, 'aria-label': 'RPE previsto ' + DOW_LONG[d.k], oninput: sync }),
    h('span', { class: 'muted' }, '×'), h('input', { type: 'number', inputmode: 'numeric', class: 'n s', id: 'pm-' + d.k, value: det.min ?? '', placeholder: 'min', 'aria-label': 'Minutos previstos ' + DOW_LONG[d.k], oninput: sync }));
}
function planRealDetail(d) {
  if (d.real == null) return '—';
  const rp = mean(d.ses.flatMap(s => Object.values(s.rpe || {}).filter(v => v != null)));
  const du = d.ses.reduce((t, s) => t + (s.rawDur || s.dur || 0), 0);
  return h('span', null, fmt0(d.real), h('small', { class: 'muted', style: 'display:block;font-size:.72rem' }, (rp != null ? 'RPE ' + fmt1(rp) : '') + (du ? ' · ' + du + "'" : '')));
}
function planReadDet(days) {
  const det = {};
  days.forEach(d => { const r = val('pr-' + d.k), m = val('pm-' + d.k); if (r != null || m != null) det[d.k] = { rpe: r, min: m }; });
  return det;
}
(function css() {
  document.head.append(h('style', { id: 'f21-css' }, `
.plcalc { display: inline-flex; align-items: center; gap: 4px; }
.plcalc input.n.s { width: 58px; }
.mc-f:has(.plcalc) { grid-column: span 2; }
.mc-f .plcalc input.n.s { width: auto; flex: 1 1 0; min-width: 0; }
.mc-f .plcalc { display: flex; width: 100%; }
`));
})();

/* ================= vuelta al juego tras lesión: fases, días de baja y carga progresiva sugerida ================= */
const RT = (es, en) => LANG === 'en' ? en : es;
const RTP_PH = [
  { k: 'trat', es: 'Tratamiento', en: 'Treatment', lo: 0, hi: .15, tip: ['Fisio y trabajo fuera del campo', 'Physio and off-pitch work'] },
  { k: 'readap', es: 'Readaptación', en: 'Reconditioning', lo: .3, hi: .5, tip: ['En el campo, solo, sin contacto', 'On the pitch, alone, no contact'] },
  { k: 'grupo', es: 'Con el grupo', en: 'With the group', lo: .6, hi: .9, tip: ['Entrena con el equipo, con limitaciones', 'Trains with the team, with limits'] },
  { k: 'comp', es: 'Vuelta a competir', en: 'Back to competing', lo: .9, hi: 1.1, tip: ['Alta: minutos progresivos las primeras semanas', 'Cleared: build up minutes the first weeks'] }];
const rtpLabel = ph => RT(ph.es, ph.en);
function rtpPhaseOn(x, d) {
  if (d < x.date) return null;
  if (x.alta != null && d >= x.alta) return d < x.alta + 21 ? RTP_PH[3] : null;
  if (x.fg != null && d >= x.fg) return RTP_PH[2];
  if (x.fr != null && d >= x.fr) return RTP_PH[1];
  return RTP_PH[0];
}
// carga habitual antes de lesionarse: media de las 4 semanas previas con carga
function rtpBase(M, x) {
  const pw = M.pw[x.name] || [];
  const ws = pw.slice(Math.max(0, x.week - 5), Math.max(0, x.week - 1)).filter(y => y.load > 0);
  if (ws.length) return mean(ws.map(y => y.load));
  const all = M.tw.filter(y => y.load > 0); return all.length ? mean(all.slice(-4).map(y => y.load)) : null;
}
function rtpActive(M, p) {
  const today = todaySerial();
  return M.injuries.filter(x => x.name === p.name).find(x => x.open || (x.alta != null && today < x.alta + 21)) || null;
}
function rtpPill(x) {
  const ph = rtpPhaseOn(x, todaySerial()); if (!ph) return null;
  const i = RTP_PH.indexOf(ph);
  return h('span', { class: 'pill rtp-pill rtp' + i, 'data-noi18n': '' }, (i + 1) + '/4 · ' + rtpLabel(ph));
}
function rtpPanel(M, p) {
  const x = rtpActive(M, p); if (!x) return null;
  const today = todaySerial(), cfg = M.cfg, ph = rtpPhaseOn(x, today), base = rtpBase(M, x);
  const starts = [x.date, x.fr, x.fg, x.alta];
  const cw = Math.max(1, Math.floor((today - cfg.start) / 7) + 1);
  const pw = M.pw[p.name] || [];
  const curLoad = pw[cw - 1] ? pw[cw - 1].load : 0;
  const steps = h('div', { class: 'rtp-steps' }, RTP_PH.map((f, i) => {
    const on = f === ph, done = RTP_PH.indexOf(ph) > i, d = starts[i];
    return h('div', { class: 'rtp-step' + (on ? ' on' : '') + (done ? ' done' : '') },
      h('span', { class: 'rtp-dot' }, done ? '✓' : i + 1), h('b', null, rtpLabel(f)),
      h('small', null, d != null ? RT('desde ', 'from ') + ddmm(d) : i === 3 && x.prevista ? RT('prevista ', 'expected ') + ddmm(x.prevista) : RT('sin fecha', 'no date')));
  }));
  const band = base && ph ? [base * ph.lo, base * ph.hi] : null;
  const inBand = band ? curLoad >= band[0] * .9 && curLoad <= band[1] * 1.1 : null;
  // semanas desde la anterior a la lesión hasta hoy, con la banda sugerida de cada una
  const w0 = Math.max(1, x.week - 1), weeks = [];
  for (let w = w0; w <= cw; w++) {
    const mid = cfg.start + (w - 1) * 7 + 3, f = w < x.week ? null : rtpPhaseOn(x, Math.min(mid, today));
    weeks.push({ w, load: pw[w - 1] ? pw[w - 1].load : 0, f, band: base && f ? [base * f.lo, base * f.hi] : null });
  }
  const chart = rtpChart(weeks, base);
  const dOut = (x.alta != null ? Math.min(x.alta, today) : today) - x.date;
  return h('div', { class: 'panel section-gap rtp', 'data-noi18n': '' },
    h('div', { class: 'controls', style: 'justify-content:space-between;margin-bottom:8px' }, h('h3', { style: 'margin:0' }, RT('Vuelta al juego', 'Return to play')),
      canEdit() ? h('button', { class: 'btn sm', type: 'button', onclick: () => { const go = () => { UI.editInj = x.id; UI.editing = true; route(); }; if (location.hash === '#lesiones') go(); else { addEventListener('hashchange', () => setTimeout(go, 0), { once: true }); location.hash = 'lesiones'; } } }, RT('Actualizar fases', 'Update phases')) : null),
    h('div', { class: 'sub', style: 'margin:-2px 0 10px' }, [x.tipo, x.zona].filter(Boolean).join(' · ') + (x.tipo || x.zona ? ' · ' : '') + RT(`${dOut} días de baja`, `${dOut} days out`) +
      (x.prevista && x.alta == null ? RT(` · alta prevista ${ddmm(x.prevista)}`, ` · expected ${ddmm(x.prevista)}`) + (x.prevista < today ? RT(' (superada)', ' (overdue)') : RT(` (faltan ${x.prevista - today} días)`, ` (${x.prevista - today} days left)`)) : '')),
    steps,
    h('div', { class: 'kpis', style: 'margin:12px 0 4px' },
      kpi(RT('Fase actual', 'Current phase'), ph ? rtpLabel(ph) : '—'),
      kpi(RT('Carga habitual', 'Usual load'), base ? h('span', null, fmt0(base), h('small', null, RT(' UA/sem', ' AU/wk'))) : '—'),
      kpi(RT('Sugerida esta semana', 'Suggested this week'), band ? h('span', null, fmt0(band[0]) + '–' + fmt0(band[1]), h('small', null, ` UA · ${Math.round(ph.lo * 100)}–${Math.round(ph.hi * 100)} %`)) : '—'),
      kpi(RT('Hecha esta semana', 'Done this week'), h('span', { style: inBand == null ? '' : inBand ? 'color:var(--z-ok)' : 'color:var(--z-warn)' }, fmt0(curLoad), h('small', null, ' UA')))),
    h('div', { class: 'note', style: 'margin:0 0 8px' }, ph ? RT(ph.tip[0], ph.tip[1]) + '. ' : '',
      band ? (curLoad > band[1] * 1.1 ? RT('Va por encima de lo sugerido para su fase.', 'Above the suggested load for this phase.') : curLoad < band[0] * .9 ? RT('Aún por debajo de lo sugerido: hay margen para subir.', 'Still below the suggested load: room to build up.') : RT('Dentro de lo sugerido.', 'Within the suggested load.')) : ''),
    chart,
    h('div', { class: 'note' }, RT('Orientativo: % de su carga semanal habitual antes de la lesión (Tratamiento 0–15 %, Readaptación 30–50 %, Con el grupo 60–90 %, Vuelta a competir 90–110 % las 3 semanas siguientes al alta). Ajústalo con el criterio médico.',
      'Guide only: % of the usual weekly load before the injury (Treatment 0–15 %, Reconditioning 30–50 %, With the group 60–90 %, Back to competing 90–110 % for 3 weeks after clearance). Adjust with medical advice.')));
}
function rtpChart(weeks, base) {
  const W = chartW(), H = 180, L = 40, R = 8, T = 12, B = 28;
  const max = niceMax(Math.max(1, base || 0, ...weeks.map(w => Math.max(w.load, w.band ? w.band[1] : 0))) * 1.1);
  const iw = W - L - R, ih = H - T - B, gw = iw / Math.max(weeks.length, 4), bw = Math.min(30, gw * .55);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': RT('Carga semanal frente a la sugerida', 'Weekly load vs suggested') });
  const g = s('g', { class: 'grid' });
  for (let k = 0; k <= 4; k++) { const y = T + ih - ih * k / 4; g.append(s('line', { x1: L, x2: W - R, y1: y, y2: y })); svg.append(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, fmt0(max * k / 4))); }
  svg.append(g);
  if (base) { const y = T + ih - base / max * ih; svg.append(s('line', { x1: L, x2: W - R, y1: y, y2: y, style: 'stroke:var(--ink-3);stroke-dasharray:4 4' })); svg.append(s('text', { x: W - R, y: y - 4, 'text-anchor': 'end', style: 'fill:var(--ink-3);font-size:10px' }, RT('habitual', 'usual'))); }
  weeks.forEach((w, k) => {
    const cx = L + gw * k + gw / 2;
    if (w.band) { const y1 = T + ih - w.band[1] / max * ih, y0 = T + ih - w.band[0] / max * ih; svg.append(s('rect', { x: cx - gw / 2 + 2, y: y1, width: gw - 4, height: Math.max(2, y0 - y1), rx: 3, style: 'fill:color-mix(in srgb, var(--z-ok) 26%, transparent)' })); }
    const hgt = w.load / max * ih;
    const over = w.band && w.load > w.band[1] * 1.1;
    if (hgt > 0) svg.append(s('rect', { x: cx - bw / 2, y: T + ih - hgt, width: bw, height: hgt, rx: 3, style: 'fill:' + (over ? 'var(--z-warn)' : 'var(--bar, var(--accent))') }));
    svg.append(s('text', { x: cx, y: H - B + 16, 'text-anchor': 'middle' }, 'S' + w.w));
  });
  return h('div', { class: 'chart' }, svg, h('div', { class: 'legendrow' }, h('span', null, h('span', { class: 'sw', style: 'background:var(--bar, var(--accent))' }), RT('Carga real', 'Actual load')),
    h('span', null, h('span', { class: 'sw', style: 'background:color-mix(in srgb, var(--z-ok) 25%, transparent)' }), RT('Banda sugerida', 'Suggested band'))));
}
(function css() {
  document.head.append(h('style', { id: 'f22-css' }, `
.rtp-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.rtp-step { display: flex; flex-direction: column; gap: 2px; padding: 10px; border-radius: 12px; background: var(--line-2); border: 1px solid transparent; min-width: 0; }
.rtp-step b { font-size: .86rem; line-height: 1.2; }
.rtp-step small { color: var(--ink-3); font-size: .74rem; }
.rtp-dot { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font: 800 .75rem var(--body); background: var(--panel); color: var(--ink-3); border: 1.5px solid var(--line); margin-bottom: 2px; }
.rtp-step.done .rtp-dot { background: var(--z-ok); border-color: var(--z-ok); color: #fff; }
.rtp-step.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 10%, var(--panel)); }
.rtp-step.on .rtp-dot { background: var(--accent); border-color: var(--accent); color: #fff; }
.rtp-pill { margin-left: 6px; }
.rtp-pill.rtp0 { background: color-mix(in srgb, var(--z-bad) 15%, var(--panel)); color: var(--z-bad); }
.rtp-pill.rtp1 { background: color-mix(in srgb, var(--z-warn) 18%, var(--panel)); color: var(--ink); }
.rtp-pill.rtp2 { background: color-mix(in srgb, var(--z-ok) 18%, var(--panel)); color: var(--ink); }
.rtp-pill.rtp3 { background: color-mix(in srgb, var(--accent) 16%, var(--panel)); color: var(--ink); }
@media (max-width: 640px) { .rtp-steps { grid-template-columns: repeat(2, 1fr); } }
`));
})();

/* ================= informe semanal: aviso los lunes en Inicio, descargar o enviar ================= */
const WR = (es, en) => LANG === 'en' ? en : es;
const wrKey = () => 'mt-wr-' + (store.team || 'main');
function weeklyReportCard(M) {
  if (!M || !M.sessions.length) return null;
  const today = todaySerial(), cfg = M.cfg;
  const dow = ((today - cfg.start) % 7 + 7) % 7;          // 0 = lunes de la semana de la temporada
  const cw = Math.floor((today - cfg.start) / 7) + 1, w = cw - 1;
  if (dow > 2 || w < 1 || !(M.tw[w - 1] && M.tw[w - 1].n)) return null;
  let seen = null; try { seen = localStorage.getItem(wrKey()); } catch (_) {}
  if (seen === String(w)) return null;
  const hide = () => { try { localStorage.setItem(wrKey(), String(w)); } catch (_) {} card.remove(); };
  const run = async (b, share) => { const t = b.textContent; b.disabled = true; b.textContent = WR('Generando…', 'Generating…'); try { const ok = await weeklyPdf(w, { share }); if (ok) hide(); } finally { b.disabled = false; b.textContent = t; } };
  const tw = M.tw[w - 1], al = M.alerts.filter(a => a.sev >= 2).length;
  const card = h('div', { class: 'panel wr-card section-gap', 'data-noi18n': '' },
    h('div', { class: 'wr-ic', 'aria-hidden': 'true' }, '📄'),
    h('div', { class: 'wr-tx' }, h('b', null, WR(`Informe de la semana ${w} listo`, `Week ${w} report ready`)),
      h('div', { class: 'sub' }, WR(`${weekRange(w)} · ${tw.n} sesiones · ${fmt0(tw.load)} UA`, `${weekRange(w)} · ${tw.n} sessions · ${fmt0(tw.load)} AU`) + (tw.acwr != null ? ' · ACWR ' + fmt2(tw.acwr) : '') + (al ? WR(` · ${al} alerta${al > 1 ? 's' : ''}`, ` · ${al} alert${al > 1 ? 's' : ''}`) : ''))),
    h('div', { class: 'controls wr-bt' },
      h('button', { class: 'btn sm primary', type: 'button', onclick: e => run(e.currentTarget, false) }, WR('Descargar PDF', 'Download PDF')),
      navigator.share ? h('button', { class: 'btn sm', type: 'button', onclick: e => run(e.currentTarget, true) }, WR('Enviar', 'Send')) : null,
      h('button', { class: 'btn sm', type: 'button', 'aria-label': WR('Ocultar aviso', 'Hide notice'), onclick: hide }, WR('Ocultar', 'Hide'))));
  return card;
}
const vResumen23 = VIEWS.resumen;
VIEWS.resumen = function (main) {
  vResumen23(main);
  const c = weeklyReportCard(MODEL); if (!c) return;
  const first = main.querySelector(':scope > .warnbox, :scope > .md-head, :scope > .panel');
  if (first) first.before(c); else main.prepend(c);
};
async function wrShareOrSave(doc, fname, share, dl) {
  const data = doc.output('arraybuffer');
  if (share) {
    try {
      const f = new File([data], fname, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: fname.replace(/_/g, ' ').replace('.pdf', '') }); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  if (!dl) { toast(WR('La descarga no está disponible en esta vista', 'Download is not available here'), true); return false; }
  try { await dl.save({ filename: fname, data }); toast(WR('Informe descargado', 'Report downloaded')); return true; }
  catch (e) { if (!e || e.code !== 'declined') toast(WR('No se pudo descargar el informe', 'Could not download the report'), true); return false; }
}
(function css() {
  document.head.append(h('style', { id: 'f23-css' }, `
.wr-card { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; border-left: 4px solid var(--accent); }
.wr-ic { font-size: 1.6rem; line-height: 1; }
.wr-tx { flex: 1 1 220px; min-width: 0; }
.wr-bt { gap: 6px; }
`));
})();

/* ==F20-END== */
