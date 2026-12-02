/* ==ALDIA13-START== */

/* ================= ponerse al día: pasar datos que el entrenador ya tenía apuntados ================= */
const AL = (es, en) => LANG === 'en' ? en : es;
const AD_STEPS = () => [['players', AL('Jugadores', 'Players')], ['results', AL('Resultados', 'Results')], ['minutes', AL('Minutos', 'Minutes')], ['totals', AL('Goles y asistencia', 'Goals & attendance')]];
const adNorm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const adCells = line => line.includes('\t') ? line.split('\t') : line.includes(';') ? line.split(';') : line.split(/\s{2,}|,(?=\s*\S)/);
const adAppend = (el, ...kids) => el.append(...kids.filter(x => x != null && x !== false));
const adNum = v => { const s = String(v ?? '').trim().replace(',', '.'); if (s === '') return null; const n = +s; return isFinite(n) ? n : null; };
function adFindPlayer(M, txt) {
  const t = adNorm(txt).replace(/^\d+\s*[·.\-)]?\s*/, ''); if (!t) return null;
  return M.players.find(p => adNorm(p.name) === t) || M.players.find(p => adNorm(p.name + ' ' + (p.ap || '')) === t)
    || M.players.find(p => t.startsWith(adNorm(p.name) + ' ')) || null;
}
function adPasteBox(placeholder, onParse) {
  const ta = h('textarea', { rows: 4, placeholder, style: 'width:100%;font:inherit;font-size:.9rem;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)' });
  const msg = h('div', { class: 'sub', style: 'margin-top:6px' });
  const run = () => { const r = onParse(ta.value); msg.textContent = r || ''; };
  ta.addEventListener('paste', () => setTimeout(run, 0));
  return h('details', { class: 'section-gap' }, h('summary', { style: 'cursor:pointer;font-weight:600;color:var(--accent)' }, AL('¿Lo tienes en un Excel? Pégalo aquí', 'Got it in a spreadsheet? Paste it here')),
    h('div', { style: 'margin-top:8px' }, ta, h('div', { class: 'bar-actions', style: 'margin-top:6px' }, h('button', { class: 'btn sm', type: 'button', onclick: run }, AL('Leer lo pegado', 'Read pasted data'))), msg));
}
function vAlDia(main) {
  const M = MODEL, edit = canEdit();
  if (!edit) { main.append(h('div', { class: 'panel empty' }, AL('Solo quien gestiona el equipo puede pasar datos.', 'Only the team manager can enter data.'))); return; }
  if (!M) { main.append(emptyState()); return; }
  const steps = AD_STEPS(), st = UI.ad = UI.ad || { step: M.players.length ? 'results' : 'players' };
  const idx = steps.findIndex(s => s[0] === st.step);
  const goStep = k => { st.step = k; UI.editing = false; route(); scrollTo(0, 0); };
  const next = () => idx < steps.length - 1 ? goStep(steps[idx + 1][0]) : (UI.ad = null, toast(AL('¡Listo! Ya tienes tus datos en My Team', 'Done! Your data is now in My Team')), go('resumen'));
  main.append(h('div', { class: 'view-head', 'data-noi18n': '' }, h('div', null, h('h2', null, AL('Ponerse al día', 'Catch up')),
    h('div', { class: 'sub' }, AL('Si ya llevabas la temporada apuntada en otro sitio, pásala aquí en unos minutos. Puedes saltarte lo que no tengas y volver cuando quieras desde Plantilla.',
      'If you were already tracking the season somewhere else, bring it in here in a few minutes. Skip what you don\'t have and come back any time from Squad.')))));
  main.append(h('div', { class: 'controls', style: 'gap:6px;flex-wrap:wrap;margin-bottom:14px', role: 'tablist', 'data-noi18n': '' }, steps.map(([k, l], i) =>
    h('button', { class: 'btn sm' + (k === st.step ? ' primary' : ''), type: 'button', role: 'tab', 'aria-selected': k === st.step ? 'true' : 'false', onclick: () => goStep(k) }, (i + 1) + '. ' + l))));
  const box = h('div', { class: 'panel', 'data-noi18n': '', 'data-nomc': '' });
  main.append(box);
  const footer = (saveFn, label) => {
    const b = h('button', { class: 'btn primary', type: 'button', onclick: async () => { b.disabled = true; try { const ok = await saveFn(); if (ok !== false) next(); } catch (e) { console.error(e); toast(errText(e), true); } b.disabled = false; } },
      label || (idx < steps.length - 1 ? AL('Guardar y seguir', 'Save and continue') : AL('Guardar y terminar', 'Save and finish')));
    return h('div', { class: 'bar-actions' }, b, h('button', { class: 'btn', type: 'button', onclick: next }, idx < steps.length - 1 ? AL('Saltar este paso', 'Skip this step') : AL('Terminar', 'Finish')));
  };
  ({ players: adPlayers, results: adResults, minutes: adMinutes, totals: adTotals })[st.step](M, box, footer);
}

/* 1 · jugadores */
function adPlayers(M, box, footer) {
  const ta = h('textarea', { rows: 10, style: 'width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)',
    placeholder: AL('Un jugador por línea, por ejemplo:\n1 Hugo POR\n4 Pablo DFC\n10 Leo MCO\n\nTambién puedes pegar las columnas de un Excel (dorsal, nombre, posición).', 'One player per line, for example:\n1 Hugo POR\n4 Pablo DFC\n10 Leo MCO\n\nYou can also paste spreadsheet columns (number, name, position).') });
  const prev = h('div', { class: 'sub', style: 'margin-top:8px' });
  const parse = () => ta.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
    let parts = l.includes('\t') || l.includes(';') ? adCells(l).map(x => x.trim()).filter(Boolean) : l.split(/\s+/);
    let dorsal = null, pos = '';
    parts = parts.filter(x => { const u = x.toUpperCase().replace(/[.,]$/, ''); if (dorsal == null && /^\d{1,2}$/.test(x)) { dorsal = +x; return false; } if (!pos && POSITIONS.includes(u)) { pos = u; return false; } return true; });
    return { name: parts.join(' ').replace(/\s+/g, ' ').trim(), dorsal, pos };
  }).filter(x => x.name);
  const show = () => { const L = parse(), have = new Set(M.players.map(p => adNorm(p.name))); const nw = L.filter(x => !have.has(adNorm(x.name)));
    prev.textContent = L.length ? AL(`${nw.length} jugador${nw.length === 1 ? '' : 'es'} nuevo${nw.length === 1 ? '' : 's'}`, `${nw.length} new player${nw.length === 1 ? '' : 's'}`) + (L.length > nw.length ? AL(` · ${L.length - nw.length} ya estaban`, ` · ${L.length - nw.length} already in the squad`) : '') + ': ' + nw.map(x => (x.dorsal != null ? x.dorsal + ' ' : '') + x.name + (x.pos ? ' (' + x.pos + ')' : '')).join(', ') : ''; };
  ta.addEventListener('input', show);
  adAppend(box, h('h3', null, AL('¿Quién está en tu plantilla?', "Who's in your squad?")),
    M.players.length ? h('p', { class: 'sub' }, AL(`Ya tienes ${M.players.length} jugadores. Añade aquí los que falten o salta este paso.`, `You already have ${M.players.length} players. Add any missing ones here or skip this step.`)) : null,
    h('p', { class: 'sub' }, AL('Escribe o pega la lista. El dorsal y la posición son opcionales (posiciones: ', 'Type or paste the list. Number and position are optional (positions: ') + POSITIONS.join(', ') + ').'),
    ta, prev,
    footer(async () => {
      const have = new Set(M.players.map(p => adNorm(p.name))), used = new Set((M.docs.players || []).map(p => p.i));
      const L = parse().filter(x => { const k = adNorm(x.name); if (have.has(k)) return false; have.add(k); return true; });
      if (!L.length) { if (!M.players.length) { toast(AL('Escribe al menos un jugador', 'Enter at least one player'), true); return false; } return true; }
      let i = 0;
      for (const x of L) {
        while (used.has(i) && i < 40) i++;
        if (i >= 40) { toast(AL('Máximo 40 jugadores', 'Maximum 40 players'), true); break; }
        used.add(i);
        await writeDoc('players', 'p' + pad2(i), { i, name: x.name, dorsal: x.dorsal, ap: '', pos: x.pos, estado: 'Activo', fcmax: null, fcrest: null, prev: {} });
      }
      toast(AL(`${L.length} jugadores añadidos`, `${L.length} players added`));
    }));
}

/* 2 · resultados */
function adResults(M, box, footer) {
  const rows = h('tbody');
  const docs = (M.docs.matches || []).slice().sort((a, b) => a.j - b.j);
  const mk = d => {
    const m = M.matches.find(x => x.j === d.j);
    const tr = h('tr', { 'data-j': d.j },
      h('td', null, h('input', { class: 'n xs', type: 'number', min: 1, max: 60, value: d.j, 'aria-label': AL('Jornada', 'Round'), 'data-k': 'j' })),
      h('td', null, h('input', { type: 'date', value: d.date != null ? isoOf(d.date) : '', 'aria-label': AL('Fecha', 'Date'), 'data-k': 'date', style: 'width:140px' })),
      h('td', null, h('input', { type: 'text', value: d.rival || '', placeholder: AL('Rival', 'Opponent'), 'aria-label': AL('Rival', 'Opponent'), 'data-k': 'rival', style: 'min-width:120px' })),
      h('td', null, h('select', { 'data-k': 'campo', 'aria-label': AL('Campo', 'Venue') }, [['Local', AL('Casa', 'Home')], ['Visitante', AL('Fuera', 'Away')]].map(([v, l]) => h('option', { value: v, selected: (d.campo || 'Local') === v }, l)))),
      h('td', null, h('input', { class: 'n xs', type: 'number', min: 0, max: 99, value: m && m.played ? m.gf : '', 'aria-label': AL('Goles a favor', 'Goals for'), 'data-k': 'gf' })),
      h('td', null, h('input', { class: 'n xs', type: 'number', min: 0, max: 99, value: m && m.played ? m.gc : '', 'aria-label': AL('Goles en contra', 'Goals against'), 'data-k': 'gc' })));
    rows.append(tr); return tr;
  };
  docs.forEach(mk);
  const addRow = () => { const js = $$('tr[data-j] input[data-k=j]', rows).map(i => +i.value || 0); mk({ j: (Math.max(0, ...js) + 1), campo: 'Local' }).querySelector('[data-k=rival]').focus(); };
  if (!docs.length) for (let k = 0; k < 3; k++) addRow();
  const paste = adPasteBox(AL('Columnas: jornada, fecha, rival, casa/fuera, goles a favor, goles en contra\n1\t14/09/2026\tCD Rincón\tCasa\t2\t1', 'Columns: round, date, opponent, home/away, goals for, goals against\n1\t14/09/2026\tCD Rincón\tHome\t2\t1'), txt => {
    let n = 0;
    txt.split(/\r?\n/).forEach(l => {
      const c = adCells(l).map(x => x.trim()); const j = adNum((c[0] || '').replace(/^j(ornada)?\s*/i, '')); if (!j) return;
      let tr = rows.querySelector(`tr[data-j="${j}"]`) || $$('tr', rows).find(r => +r.querySelector('[data-k=j]').value === j);
      if (!tr) { tr = mk({ j, campo: 'Local' }); }
      const dm = (c[1] || '').match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
      if (dm) { let y = +dm[3]; if (y < 100) y += 2000; tr.querySelector('[data-k=date]').value = `${y}-${pad2(+dm[2])}-${pad2(+dm[1])}`; }
      else if (/^\d{4}-\d{2}-\d{2}$/.test(c[1] || '')) tr.querySelector('[data-k=date]').value = c[1];
      if (c[2]) tr.querySelector('[data-k=rival]').value = c[2];
      if (c[3]) tr.querySelector('[data-k=campo]').value = /^(f|v|a)/i.test(c[3]) ? 'Visitante' : 'Local';
      const sc = (c[4] || '').match(/^(\d+)\s*[-–:]\s*(\d+)$/);
      if (sc) { tr.querySelector('[data-k=gf]').value = sc[1]; tr.querySelector('[data-k=gc]').value = sc[2]; }
      else { if (c[4] !== undefined && c[4] !== '') tr.querySelector('[data-k=gf]').value = adNum(c[4]) ?? ''; if (c[5] !== undefined && c[5] !== '') tr.querySelector('[data-k=gc]').value = adNum(c[5]) ?? ''; }
      n++;
    });
    return n ? AL(`${n} partidos leídos. Revísalos en la tabla.`, `${n} matches read. Check them in the table.`) : AL('No he encontrado partidos. La primera columna debe ser el número de jornada.', 'No matches found. The first column must be the round number.');
  });
  adAppend(box, h('h3', null, AL('Partidos que ya has jugado', 'Matches already played')),
    h('p', { class: 'sub' }, AL('Pon el resultado de cada jornada. Deja los goles vacíos en los partidos que aún no se han jugado.', 'Enter each round\'s score. Leave goals empty for matches not played yet.')),
    h('div', { class: 'tablewrap' }, h('table', { 'data-nomc': '' }, h('thead', null, h('tr', null, ['J', AL('Fecha', 'Date'), AL('Rival', 'Opponent'), AL('Campo', 'Venue'), AL('GF', 'GF'), AL('GC', 'GA')].map(x => h('th', null, x)))), rows)),
    h('div', { class: 'bar-actions', style: 'margin-top:8px' }, h('button', { class: 'btn sm', type: 'button', onclick: addRow }, AL('+ Añadir jornada', '+ Add round'))),
    paste,
    footer(async () => {
      const seen = new Set(); let n = 0;
      for (const tr of $$('tr', rows)) {
        const g = k => tr.querySelector(`[data-k=${k}]`).value.trim();
        const j = Math.round(+g('j')); if (!j) continue;
        if (seen.has(j)) { toast(AL(`La jornada ${j} está repetida`, `Round ${j} is repeated`), true); return false; }
        seen.add(j);
        const rival = g('rival'), gf = adNum(g('gf')), gc = adNum(g('gc')), date = g('date') ? serialOf(g('date')) : null;
        if (!rival && gf == null && gc == null && date == null) continue;
        const old = (M.docs.matches || []).find(x => x.j === j) || { id: 'j' + pad2(j), j, acta: [] };
        const { id, ...body } = old;
        const nd = { ...body, j, rival: rival || body.rival || '', campo: g('campo') || body.campo || 'Local', date: date ?? body.date ?? null };
        const oldM = M.matches.find(x => x.j === j);
        const sameScore = oldM && oldM.played && oldM.gf === gf && oldM.gc === gc;
        if (!sameScore && !(body.goals && body.goals.length)) { nd.gf1 = gf; nd.gc1 = gc; nd.gf2 = gf == null ? null : 0; nd.gc2 = gc == null ? null : 0; }
        if (JSON.stringify(nd) !== JSON.stringify({ ...body })) { await writeDoc('matches', id, nd); n++; }
      }
      if (n) toast(AL(`${n} partidos guardados`, `${n} matches saved`));
    }));
}

/* 3 · minutos por partido */
function adMinutes(M, box, footer) {
  const played = M.matches.filter(m => m.played);
  if (!played.length) { adAppend(box, h('h3', null, AL('Minutos por partido', 'Minutes per match')), h('p', { class: 'sub' }, AL('Primero pon los resultados de los partidos jugados (paso 2).', 'First enter the results of the matches played (step 2).')), footer(async () => true, AL('Seguir', 'Continue'))); return; }
  const st = UI.ad; st.mins = st.mins || {};   // borrador { j: { pid: 'valor' } }
  const players = M.players.filter(p => p.estado !== 'Baja' || M.actas.some(a => a.name === p.name));
  const fromActa = m => { const o = {}; M.actas.filter(a => a.j === m.j).forEach(a => { const p = M.players.find(x => x.name === a.name); if (p) o[p.id] = (a.tit ? '*' : '') + a.min; }); return o; };
  played.forEach(m => { if (!st.mins[m.j]) st.mins[m.j] = fromActa(m); });
  const cur = st.j && played.some(m => m.j === st.j) ? st.j : played[0].j, m = played.find(x => x.j === cur);
  const filled = j => Object.values(st.mins[j] || {}).some(v => String(v).trim() !== '');
  const jsel = h('div', { class: 'controls', style: 'gap:6px;flex-wrap:wrap' }, played.map(x => h('button', { class: 'btn sm' + (x.j === cur ? ' primary' : ''), type: 'button', title: shortRival(x.rival),
    onclick: () => { st.j = x.j; route(); } }, RL('J', 'R') + x.j + (filled(x.j) ? ' ✓' : ''))));
  const list = h('div', { class: 'adm' });
  players.forEach(p => {
    const v = String(st.mins[cur][p.id] ?? ''), tit = v.startsWith('*'), mins = v.replace('*', '');
    const inp = h('input', { class: 'n', type: 'number', min: 0, max: m.dur + 30, inputmode: 'numeric', value: mins, placeholder: '—', 'aria-label': AL('Minutos de ', 'Minutes for ') + p.name, style: 'width:72px' });
    const tb = h('button', { class: 'btn sm' + (tit ? ' primary' : ''), type: 'button', 'aria-pressed': tit ? 'true' : 'false', title: AL('Titular', 'Starter') }, AL('Titular', 'Starter'));
    const full = h('button', { class: 'btn sm', type: 'button', title: AL('Partido completo', 'Full match') }, m.dur + "'");
    const save = () => { st.mins[cur][p.id] = inp.value === '' ? '' : (tb.getAttribute('aria-pressed') === 'true' ? '*' : '') + inp.value; jsel.querySelectorAll('button')[played.indexOf(m)].textContent = RL('J', 'R') + cur + (filled(cur) ? ' ✓' : ''); };
    inp.addEventListener('input', save);
    tb.onclick = () => { const on = tb.getAttribute('aria-pressed') !== 'true'; tb.setAttribute('aria-pressed', on); tb.classList.toggle('primary', on); if (on && inp.value === '') inp.value = m.dur; save(); };
    full.onclick = () => { inp.value = m.dur; tb.setAttribute('aria-pressed', 'true'); tb.classList.add('primary'); save(); };
    list.append(h('div', { class: 'adm-row' }, h('span', { class: 'adm-n' }, (p.dorsal != null ? p.dorsal + ' · ' : '') + p.name, h('small', null, ' ' + (p.pos || ''))), inp, full, tb));
  });
  const paste = adPasteBox(AL('Primera fila: las jornadas (J1, J2…). Debajo, una fila por jugador: nombre y sus minutos en cada jornada. Pon * delante para marcar titular (*90). Vacío = no convocado; 0 = convocado sin jugar.',
    'First row: the rounds (R1, R2…). Below, one row per player: name and their minutes in each round. Put * in front to mark a starter (*90). Empty = not in squad; 0 = in squad, did not play.'), txt => {
    const L = txt.split(/\r?\n/).filter(l => l.trim()); if (L.length < 2) return AL('Pega al menos la fila de jornadas y un jugador.', 'Paste at least the rounds row and one player.');
    const head = adCells(L[0]).map(x => adNum(String(x).replace(/^\s*(j(ornada)?|r(ound)?)\s*/i, '')));
    let np = 0, miss = [];
    L.slice(1).forEach(l => {
      const c = adCells(l), p = adFindPlayer(M, c[0]); if (!p) { if (c[0] && c[0].trim()) miss.push(c[0].trim()); return; }
      np++;
      c.slice(1).forEach((v, k) => { const j = head[k + 1]; if (!j || !st.mins[j]) return; const s = String(v).trim().replace(/'$/, ''); if (s === '' || /^-+$/.test(s)) return; if (/^\*?\d+$/.test(s)) st.mins[j][p.id] = s; });
    });
    setTimeout(route, 400);
    return AL(`Leídos ${np} jugadores.`, `Read ${np} players.`) + (miss.length ? AL(' No encuentro en la plantilla: ', ' Not found in the squad: ') + miss.join(', ') : '');
  });
  adAppend(box, h('h3', null, AL('Minutos por partido', 'Minutes per match')),
    h('p', { class: 'sub' }, AL('Elige la jornada y pon los minutos de cada jugador. Vacío = no convocado; 0 = convocado sin jugar. «Titular» marca a los que salieron de inicio.',
      'Pick the round and enter each player\'s minutes. Empty = not in squad; 0 = in squad, did not play. “Starter” marks those who started.')),
    jsel, h('div', { class: 'sub', style: 'margin:10px 0 6px;font-weight:600' }, RL('J', 'R') + m.j + ' · ' + shortRival(m.rival) + ' · ' + resL(m.res) + ' ' + scoreText(m) + ' · ' + m.dur + "'"),
    list, paste,
    footer(async () => {
      let n = 0;
      for (const mm of played) {
        const vals = st.mins[mm.j] || {}; if (!Object.values(vals).some(v => String(v).trim() !== '')) continue;
        const d0 = (M.docs.matches || []).find(x => x.j === mm.j); if (!d0) continue;
        const old = Object.fromEntries((d0.acta || []).map(a => [a.pid, a]));
        const before = fromActa(mm);
        const acta = Object.entries(vals).filter(([, v]) => String(v).trim() !== '').map(([pid, v]) => {
          const tit = String(v).startsWith('*'), mt = Math.max(0, Math.round(+String(v).replace('*', '')));
          if (old[pid] && before[pid] === v) return old[pid];   // sin cambios: se respeta el acta detallada
          return { goals: 0, ast: 0, ya: 0, rc: 0, gc: 0, val: null, notes: '', dem: '', e: null, s: null, re: null, rs: null, ...(old[pid] || {}), pid, tit, mt };
        });
        const same = JSON.stringify(acta) === JSON.stringify(d0.acta || []);
        if (!same) { const { id, ...body } = d0; await writeDoc('matches', id, { ...body, acta }); n++; }
      }
      if (n) toast(AL(`Minutos guardados en ${n} partidos`, `Minutes saved for ${n} matches`));
    }));
}

/* 4 · goles, tarjetas y asistencia a entrenos */
function adTotals(M, box, footer) {
  const cfg = M.docs.config || {};
  const KEYS = [['goals', AL('Goles', 'Goals')], ['ast', AL('Asist.', 'Ast.')], ['ya', AL('Amar.', 'Yel.')], ['rc', AL('Rojas', 'Red')], ['gc', AL('Encaj.', 'Conc.')], ['ent', AL('Entrenos', 'Training')]];
  const players = M.players.filter(p => p.estado !== 'Baja');
  const docOf = p => (M.docs.players || []).find(x => x.id === p.id) || {};
  const rows = h('tbody');
  players.forEach(p => {
    const pv = docOf(p).prev || {};
    rows.append(h('tr', { 'data-id': p.id }, h('td', { class: 'name' }, (p.dorsal != null ? p.dorsal + ' · ' : '') + p.name),
      KEYS.map(([k]) => h('td', null, k === 'gc' && p.pos !== 'POR' ? '' : h('input', { class: 'n xs', type: 'number', min: 0, max: 999, inputmode: 'numeric', value: pv[k] || '', placeholder: '0', 'data-k': k, 'aria-label': k + ' ' + p.name })))));
  });
  const entTot = h('input', { class: 'n', type: 'number', min: 0, max: 999, value: cfg.prevEnt || '', placeholder: '0', style: 'width:90px', 'aria-label': AL('Entrenos realizados por el equipo', 'Sessions held by the team') });
  const paste = adPasteBox(AL('Una fila por jugador: nombre, goles, asistencias, amarillas, rojas, goles encajados, entrenos asistidos', 'One row per player: name, goals, assists, yellows, reds, goals conceded, sessions attended'), txt => {
    let n = 0, miss = [];
    txt.split(/\r?\n/).filter(l => l.trim()).forEach(l => {
      const c = adCells(l), p = adFindPlayer(M, c[0]); if (!p) { if (c[0] && !/^(nombre|jugador|name|player)$/i.test(c[0].trim())) miss.push(c[0].trim()); return; }
      const tr = rows.querySelector(`tr[data-id="${p.id}"]`); if (!tr) return; n++;
      KEYS.forEach(([k], i) => { const inp = tr.querySelector(`[data-k=${k}]`), v = adNum(c[i + 1]); if (inp && v != null) inp.value = v; });
    });
    return AL(`${n} jugadores rellenados.`, `${n} players filled.`) + (miss.length ? AL(' No encuentro: ', ' Not found: ') + miss.join(', ') : '');
  });
  const hasActaGoals = M.actas.some(a => a.goals || a.ast || a.ya || a.rc);
  adAppend(box, h('h3', null, AL('Goles, tarjetas y asistencia a entrenos', 'Goals, cards and training attendance')),
    h('p', { class: 'sub' }, AL('Pon los totales que llevas hasta hoy y que no estén ya en las actas de la app.', 'Enter the totals so far that are not already in the app\'s match reports.') + (hasActaGoals ? AL(' Ojo: los goles que ya registraste partido a partido se suman a estos, no los repitas.', ' Note: goals already logged match by match are added to these, so don\'t repeat them.') : '')),
    h('label', { class: 'sub', style: 'display:flex;align-items:center;gap:8px;margin:6px 0 12px;font-weight:600' }, AL('Entrenos que ha hecho el equipo hasta ahora (antes de usar la app):', 'Sessions the team has held so far (before using the app):'), entTot),
    h('div', { class: 'tablewrap' }, h('table', { 'data-nomc': '' }, h('thead', null, h('tr', null, h('th', null, AL('Jugador', 'Player')), KEYS.map(([, l]) => h('th', null, l)))), rows)),
    paste,
    footer(async () => {
      const tot = adNum(entTot.value);
      let n = 0;
      for (const tr of $$('tr[data-id]', rows)) {
        const p = M.players.find(x => x.id === tr.dataset.id), d = docOf(p); if (!d.id) continue;
        const pv = { ...(d.prev || {}) };
        KEYS.forEach(([k]) => { const inp = tr.querySelector(`[data-k=${k}]`); if (inp) pv[k] = Math.max(0, Math.round(adNum(inp.value) || 0)); });
        if (tot != null && pv.ent > tot) { toast(AL(`${p.name} tiene más entrenos que el equipo`, `${p.name} has more sessions than the team`), true); return false; }
        if (JSON.stringify(pv) !== JSON.stringify(d.prev || {})) { const { id, ...body } = d; await writeDoc('players', id, { ...body, prev: pv }); n++; }
      }
      if ((tot || 0) !== (cfg.prevEnt || 0)) await writeDoc('config', 'main', { ...cfg, prevEnt: tot || 0 });
      if (n) toast(AL(`${n} jugadores actualizados`, `${n} players updated`));
    }));
}
(function adCss() {
  document.head.append(h('style', { id: 'aldia-css' }, `
.adm { display: flex; flex-direction: column; gap: 6px; }
.adm-row { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel); }
.adm-n { flex: 1; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adm-n small { color: var(--ink-3); font-weight: 500; }
`));
})();

VIEWS.aldia = vAlDia;
/* ==ALDIA13-END== */
