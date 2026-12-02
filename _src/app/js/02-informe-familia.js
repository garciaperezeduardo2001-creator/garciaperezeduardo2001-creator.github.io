/* ==F17-START== */

/* ================= informe para la familia (sin datos de carga) ================= */
function famKey(pid) { return 'myteam-famnote-' + repName(MODEL.cfg.team) + '-' + pid; }
function famNoteGet(pid) { try { return localStorage.getItem(famKey(pid)) || ''; } catch (_) { return ''; } }
function famNoteSet(pid, v) { try { if (v) localStorage.setItem(famKey(pid), v); else localStorage.removeItem(famKey(pid)); } catch (_) {} }
function familyBox(M, p, P, has) {
  const ta = h('textarea', { rows: 3, maxlength: 600, style: 'width:100%;font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)',
    placeholder: RL('Comentario para la familia (opcional): actitud, evolución, en qué tiene que seguir trabajando…', 'Note for the family (optional): attitude, progress, what to keep working on…') }, famNoteGet(p.id));
  ta.addEventListener('input', () => famNoteSet(p.id, ta.value.trim()));
  const b = h('button', { class: 'btn', type: 'button', 'data-pdf': 'fam', disabled: P.noV || !has, onclick: async e => {
    const bt = e.currentTarget, t0 = bt.textContent; bt.disabled = true; bt.textContent = RL('Generando…', 'Generating…');
    try { await familyPdf(p, P, ta.value.trim()); } finally { bt.disabled = false; bt.textContent = t0; }
  } }, RL('PDF para la familia', 'PDF for the family'));
  return h('details', { class: 'section-gap famdet' }, h('summary', { style: 'cursor:pointer;font-weight:600;color:var(--accent)' }, RL('Informe para la familia', 'Report for the family')),
    h('div', { class: 'sub', style: 'margin:6px 0 8px' }, RL('Versión sencilla para el jugador y su familia: partidos, minutos, goles, asistencia a entrenos, tests y objetivos. No incluye carga, RPE, ACWR, bienestar ni lesiones, y no lo compara con sus compañeros.',
      'A simple version for the player and their family: matches, minutes, goals, training attendance, tests and goals. It leaves out load, RPE, ACWR, wellness and injuries, and does not compare them with teammates.')),
    ta, h('div', { class: 'bar-actions' }, b));
}
async function familyPdf(p, P, note) {
  const M = MODEL;
  const dl = await window.claude?.use?.('downloads');
  if (!dl) { toast(RL('La descarga no está disponible en esta vista', 'Download is not available here'), true); return; }
  let lib; try { lib = await loadJsPdf(); } catch (e) { toast(RL('No se pudo cargar el generador de PDF. Conéctate a internet una vez y vuelve a probar.', 'Could not load the PDF generator. Connect to the internet once and try again.'), true); return; }
  const r = repStats(M, p, P), K = repKit(lib), { doc } = K, z = K.zone;
  // cabecera
  const crest = document.querySelector('.crest'); let tx = K.ML;
  if (crest && /^data:image\/(png|jpe?g)/i.test(crest.src || '')) { try { doc.addImage(crest.src, /png/i.test(crest.src.slice(0, 20)) ? 'PNG' : 'JPEG', K.ML, K.y - 7, 15, 15); tx = K.ML + 19; } catch (_) {} }
  K.text(K.fit(M.cfg.team, 110, { bold: true, size: 13 }), tx, K.y, { bold: true, size: 13 });
  K.text(RL('Informe para la familia', 'Report for the family'), K.PW - K.MR, K.y, { size: 9, color: K.muted, align: 'right' }); K.y += 9;
  K.text(K.fit(p.name + (p.ap ? ' ' + p.ap : ''), K.CW, { bold: true, size: 20 }), K.ML, K.y, { bold: true, size: 20 }); K.y += 6.5;
  K.text([p.dorsal != null ? RL('Dorsal ', 'No. ') + p.dorsal : '', p.pos, P.label, P.sub].filter(Boolean).join('  ·  '), K.ML, K.y, { size: 9.5, color: K.muted }); K.y += 10;
  K.kpis([
    { l: RL('Partidos jugados', 'Matches played'), v: String(r.pj), s: RL(`de ${r.played.length} del equipo`, `of the team's ${r.played.length}`) },
    { l: RL('Minutos', 'Minutes'), v: fmt0(r.min) + "'", s: r.pctMin != null ? pct(r.pctMin) + RL(' de los posibles', ' of possible') : '' },
    { l: RL('Titularidades', 'Starts'), v: String(r.tit), s: RL(`${r.conv} convocatorias`, `${r.conv} call-ups`) },
    { l: RL('Goles', 'Goals'), v: String(r.goals), s: '' },
    { l: RL('Asistencias', 'Assists'), v: String(r.ast), s: '' }], 5);
  const entPct = r.pctEnt;
  K.kpis([
    { l: RL('Entrenamientos', 'Training sessions'), v: r.ent + ' / ' + r.entTeam, s: entPct != null ? pct(entPct) + RL(' de asistencia', ' attendance') : '', fill: entPct == null ? null : entPct >= .85 ? z.ok : entPct >= .7 ? z.warn : z.bad },
    ...(r.gc != null ? [{ l: RL('Goles encajados', 'Goals conceded'), v: String(r.gc), s: r.pj ? RL(`en ${r.pj} partidos`, `in ${r.pj} matches`) : '' }] : []),
    { l: RL('Tarjetas', 'Cards'), v: r.ya + (r.rc ? ' + ' + r.rc + 'R' : ''), s: RL('amarillas', 'yellow') + (r.rc ? RL(' y rojas', ' and red') : '') }], 5);
  if (note) {
    K.h2(RL('Comentario del entrenador', "Coach's note"));
    doc.setFillColor(238, 244, 240); const lines = (K.font({ size: 9.5 }), doc.splitTextToSize(note, K.CW - 8)); const bh = lines.length * 4.6 + 6;
    K.need(bh + 2); doc.roundedRect(K.ML, K.y - 4, K.CW, bh, 2, 2, 'F'); lines.forEach((l, i) => K.text(l, K.ML + 4, K.y + 1 + i * 4.6, { size: 9.5 })); K.y += bh + 2;
  }
  // minutos por partido
  if (r.played.length) {
    K.h2(RL('Minutos en cada partido', 'Minutes in each match'), RL('barra = minutos jugados', 'bar = minutes played'));
    K.bars(r.played.map(m => { const a = r.A.filter(x => x.j === m.j), min = a.reduce((t, x) => t + x.min, 0);
      return { label: RL('J', 'R') + m.j, v: min, fill: a.some(x => x.tit) ? K.accent : a.length ? [140, 170, 155] : [215, 220, 217], top: a.length ? min + "'" : '' }; }));
    K.text(RL('Color fuerte: titular · claro: entró desde el banquillo · gris: no convocado', 'Strong colour: started · light: came off the bench · grey: not in the squad'), K.ML, K.y - 2, { size: 6.8, color: K.muted }); K.y += 3;
    K.h2(RL('Partidos', 'Matches'));
    K.table([RL('J', 'R'), RL('Fecha', 'Date'), RL('Rival', 'Opponent'), RL('Resultado', 'Result'), RL('Participación', 'Role'), RL('Min.', 'Min.'), RL('Goles', 'Goals'), RL('Asist.', 'Assists')],
      r.played.map(m => {
        const a = r.A.filter(x => x.j === m.j), conv = a.length > 0, min = a.reduce((t, x) => t + x.min, 0);
        const g = a.reduce((t, x) => t + (x.goals || 0), 0), as = a.reduce((t, x) => t + (x.ast || 0), 0);
        return [RL('J', 'R') + m.j, m.date != null ? ddmm(m.date) : '—', shortRival(m.rival), { t: resL(m.res) + ' ' + scoreText(m), color: m.res === 'V' ? z.ok : m.res === 'D' ? z.bad : K.muted, bold: true },
          conv ? (a.some(x => x.tit) ? RL('Titular', 'Starter') : min ? RL('Suplente', 'Substitute') : RL('Convocado', 'In squad')) : { t: RL('No convocado', 'Not in squad'), color: K.muted },
          conv ? { t: min + "'", bold: true } : '', g || '', as || ''];
      }), [12, 16, 60, 24, 30, 14, 13, 13], ['l', 'l', 'l', 'l', 'l', 'r', 'r', 'r']);
  }
  // tests: toda la evolución hasta el final del periodo
  const tl = M.tests.filter(t => t.res[p.name] && t.date <= P.d1);
  if (tl.length) {
    K.h2(RL('Tests físicos', 'Fitness tests'), RL('evolución desde el primer test', 'progress since the first test'));
    K.table([RL('Fecha', 'Date'), ...TEST_FIELDS.map(([, l, u]) => RL(l, ({ Peso: 'Weight', Altura: 'Height' })[l] || l) + (u ? ' (' + u + ')' : ''))], tl.map((t, i) => {
      const rr = t.res[p.name], pr = i > 0 ? tl[i - 1].res[p.name] : null;
      return [ddmmyy(t.date), ...TEST_FIELDS.map(([key, , , b, dec]) => { const v = rr[key]; if (v == null) return '—'; const pv = pr && pr[key];
        let color; if (pv != null && b && Math.abs(v - pv) > 1e-9) color = (v - pv) * b > 0 ? z.ok : z.bad;
        return { t: fmtT(v, dec), color, bold: !!color }; })];
    }), [22, 22, 22, 22, 24, 22, 22, 26]);
    K.text(RL('Verde: ha mejorado respecto al test anterior.', 'Green: improved on the previous test.'), K.ML, K.y - 1, { size: 6.8, color: K.muted }); K.y += 3;
  }
  // objetivos
  if (r.objectives.length) {
    K.h2(RL('Objetivos', 'Goals'));
    K.table([RL('Objetivo', 'Goal'), RL('Estado', 'Status'), RL('Progreso', 'Progress')], r.objectives.map(o => [o.titulo || '—',
      { t: o.estado || RL('En curso', 'In progress'), color: o.estado === 'Conseguido' ? z.ok : undefined, bold: o.estado === 'Conseguido' }, o.prog != null ? Math.round(o.prog * 100) + ' %' : '—']), [120, 36, 26], ['l', 'l', 'r']);
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); K.text(RL(`${M.cfg.team} · ${new Date().toLocaleDateString(LOC)}`, `${M.cfg.team} · ${new Date().toLocaleDateString(LOC)}`) + (n > 1 ? RL(` · página ${i} de ${n}`, ` · page ${i} of ${n}`) : ''), K.PW - K.MR, 292, { size: 7, color: K.muted, align: 'right' }); }
  const fname = `${RL('Informe_familia', 'Family_report')}_${repName(p.name)}_${P.file}.pdf`;
  try { await dl.save({ filename: fname, data: doc.output('arraybuffer') }); toast(RL('Informe descargado', 'Report downloaded')); }
  catch (e) { if (!e || e.code !== 'declined') toast(RL('No se pudo descargar el informe', 'Could not download the report'), true); }
}

/* ==F17-END== */
