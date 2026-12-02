/* ==F27-START== */

/* ================= alertas vistas y con acciones, tour, «?» explicativos, accesos directos, copiar plan y calendario ================= */
const QZ = (es, en) => LANG === 'en' ? en : es;

/* ---- alertas: vistas / nuevas ---- */
const alSeenKey = () => 'mt-alseen-' + (store.team || 'main');
function alSeen() { try { return new Set(JSON.parse(localStorage.getItem(alSeenKey()) || '[]')); } catch (_) { return new Set(); } }
function alSaveSeen(set) { try { localStorage.setItem(alSeenKey(), JSON.stringify([...set].slice(-600))); } catch (_) {} }
const alWeek = M => Math.max(1, ...M.sessions.map(s => s.week), 1);
const alKey = (M, a) => alWeek(M) + '|' + a.t + '|' + a.p.name;
function alMarkSeen(M, items) { const s = alSeen(); items.forEach(a => s.add(alKey(M, a))); alSaveSeen(s); tbBadges(); }
const AL_MSG = {
  'Subida de carga': ['esta semana habéis subido bastante la carga. Hoy toca controlar: descansad bien, cuidad la hidratación y avisadme si notáis cualquier molestia.', 'your load went up a lot this week. Take it easy today: rest well, hydrate and tell me if anything hurts.'],
  'ACWR alto': ['vais con mucha carga acumulada respecto a las últimas semanas. Hoy bajamos un poco el volumen: descansad bien y avisadme de cualquier molestia.', 'your load is high compared with recent weeks. We will ease off today: rest well and tell me about any discomfort.'],
  'ACWR en precaución': ['vais algo cargados respecto a las últimas semanas. Cuidad el descanso y avisadme si notáis algo.', 'your load is a bit high compared with recent weeks. Rest well and tell me if you notice anything.'],
  'Monotonía alta': ['esta semana todos los días han sido muy parecidos. Vamos a variar un poco el entrenamiento.', 'every day this week was very similar. We will vary training a bit.'],
  'Carga baja': ['esta semana vais con poca carga. Si podéis, no faltéis al próximo entreno.', 'your load is low this week. Try not to miss the next session.'],
  'Bienestar bajo': ['he visto en el cuestionario que no llegáis del todo bien. ¿Lo hablamos antes del entreno?', 'the questionnaire says you are not feeling great. Shall we talk before training?'],
  'A una amarilla de sanción': ['ojo, estáis a una amarilla del ciclo de sanción.', 'careful, you are one yellow card away from a suspension.'],
  'Faltas sin justificar': ['tenéis faltas sin justificar. Recordad avisarme siempre que no podáis venir.', 'you have unexplained absences. Please always tell me when you cannot come.'],
  'Lesionado': ['¿cómo va la recuperación? Contadme cómo os encontráis.', 'how is the recovery going? Tell me how you feel.']
};
const AL_GO = {
  'Subida de carga': ['plan', 'Ver la previsión en Planificación', 'See the projection in Planning'], 'ACWR alto': ['plan', 'Ver la previsión en Planificación', 'See the projection in Planning'],
  'ACWR en precaución': ['plan', 'Ver la previsión en Planificación', 'See the projection in Planning'], 'Monotonía alta': ['plan', 'Ajustar la semana en Planificación', 'Adjust the week in Planning'],
  'Carga baja': ['plan', 'Ver la previsión en Planificación', 'See the projection in Planning'], 'Lesionado': ['lesiones', 'Ver lesiones', 'See injuries'],
  'A una amarilla de sanción': ['partidos', 'Ir a Partidos', 'Go to Matches'], 'Bienestar bajo': ['carga', 'Ver la carga semanal', 'See weekly load']
};
function alShare(g) {
  const ns = [...new Set(g.items.map(a => a.p.name))];
  const m = AL_MSG[g.t]; const body = m ? QZ(m[0], m[1]) : g.t + '.';
  const txt = (ns.length === 1 ? ns[0] + ', ' : ns.join(', ') + ': ') + body;
  const go = async () => { if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener'); };
  go();
}
alertsDrop = function (M) {
  const groups = alertGroups(M), w = alWeek(M), seen = alSeen();
  const goP = a => { tbClose(); UI.player = a.p.name; if (location.hash === '#jugador') route(); else location.hash = 'jugador'; scrollTo(0, 0); };
  const names = xs => { const ns = [...new Set(xs.map(a => a.p.name))]; return ns.length <= 3 ? ns.join(', ') : ns.slice(0, 3).join(', ') + QZ(` y ${ns.length - 3} más`, ` and ${ns.length - 3} more`); };
  const unseenAll = (M.alerts || []).filter(a => !seen.has(alKey(M, a)));
  const box = h('div', { class: 'tb-al', 'data-noi18n': '' },
    h('div', { class: 'tb-dh' }, h('b', null, QZ('Alertas', 'Alerts')), h('span', { class: 'sub' }, QZ('Semana ', 'Week ') + w),
      unseenAll.length ? h('button', { class: 'btn sm tb-seen', type: 'button', onclick: e => { e.stopPropagation(); alMarkSeen(M, M.alerts); tbRender('al'); } }, QZ('Marcar todo como visto', 'Mark all as seen'))
        : groups.length ? h('span', { class: 'sub tb-n' }, QZ('✓ Todo visto', '✓ All seen')) : null),
    groups.length ? h('div', { class: 'tb-alist' }, groups.map(g => {
      const nNew = g.items.filter(a => !seen.has(alKey(M, a))).length;
      const go = AL_GO[g.t];
      const d = h('details', { class: 'tb-g' + (nNew ? ' new' : '') },
        h('summary', null, h('span', { class: 'tb-sev s' + g.sev, 'aria-hidden': 'true' }),
          h('span', { class: 'tb-at' }, h('b', null, g.t, nNew ? h('span', { class: 'tb-new' }, nNew === g.items.length ? QZ('Nueva', 'New') : '+' + nNew + QZ(' nuevo' + (nNew > 1 ? 's' : ''), ' new')) : null), h('small', null, names(g.items))),
          h('span', { class: 'pill ' + SEVCLS[g.sev] + ' tb-cnt' }, g.items.length), h('span', { class: 'tb-chev', 'aria-hidden': 'true' })),
        h('div', { class: 'tb-gl' }, g.items.map(a => h('button', { type: 'button', class: 'tb-ai', onclick: () => goP(a) },
          typeof miniShirt === 'function' ? miniShirt(a.p.dorsal ?? '', a.p.pos === 'POR', 22) : null,
          h('span', { class: 'tb-at' }, h('b', null, a.p.name), h('small', null, a.d)), h('span', { class: 'tb-go', 'aria-hidden': 'true' }, '›'))),
          h('div', { class: 'tb-acts' },
            h('button', { class: 'btn sm', type: 'button', onclick: e => { e.stopPropagation(); alShare(g); } }, QZ('💬 Avisar por WhatsApp', '💬 Message on WhatsApp')),
            go ? h('button', { class: 'btn sm', type: 'button', onclick: () => { tbClose(); const v = go[0]; const after = () => { if (v === 'plan') { const t = document.getElementById('planproj'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }; if (location.hash === '#' + v) { route(); setTimeout(after, 120); } else { addEventListener('hashchange', () => setTimeout(after, 250), { once: true }); location.hash = v; } } }, QZ(go[1], go[2])) : null)));
      d.addEventListener('toggle', () => { if (d.open && nNew) { alMarkSeen(M, g.items); d.classList.remove('new'); const t = d.querySelector('.tb-new'); if (t) t.remove(); } });
      if (groups.length === 1) d.open = true;
      return d;
    })) : emptyBox('shield', QZ('Sin alertas esta semana', 'No alerts this week'), null, null, { small: true }),
    h('div', { class: 'note', style: 'margin-top:8px' }, QZ(`Criterios: ACWR > ${fmt1(M.cfg.opt)}, subida > 15 %, monotonía > ${fmt1(M.cfg.mono)}, a 1 amarilla del ciclo, ${M.cfg.missStreak}+ entrenos seguidos sin registrar y lesiones abiertas.`,
      `Criteria: ACWR > ${fmt1(M.cfg.opt)}, rise > 15 %, monotony > ${fmt1(M.cfg.mono)}, 1 yellow from suspension, ${M.cfg.missStreak}+ sessions in a row missing and open injuries.`)));
  return box;
};
const tbBadges26 = tbBadges;
tbBadges = function () {
  tbBadges26();
  const M = MODEL, ab = document.getElementById('tbBell'); if (!M || !ab || ab.hidden) return;
  const seen = alSeen(), groups = alertGroups(M).filter(g => g.items.some(a => !seen.has(alKey(M, a))));
  const b = ab.querySelector('.tb-badge'), top = groups.reduce((m, g) => Math.max(m, g.sev), 0);
  b.textContent = groups.length; b.hidden = !groups.length; b.className = 'tb-badge ' + (top >= 3 ? 'bad' : top === 2 ? 'warn' : 'low');
  const all = alertGroups(M).length;
  ab.title = groups.length ? QZ(`${groups.length} alerta${groups.length > 1 ? 's' : ''} nueva${groups.length > 1 ? 's' : ''}`, `${groups.length} new alert${groups.length > 1 ? 's' : ''}`) : all ? QZ('Alertas: todo visto', 'Alerts: all seen') : QZ('Sin alertas', 'No alerts');
  ab.setAttribute('aria-label', ab.title);
  ab.classList.toggle('quiet', !groups.length && all > 0);
  tourMaybe();
};

/* ---- «?» explicativos ---- */
const GLOSS = [
  [/\bACWR\b/, () => QZ(`Relación carga aguda:crónica. Compara la carga de esta semana con la media de las últimas 4. Entre ${fmt1(MODEL.cfg.lo)} y ${fmt1(MODEL.cfg.opt)} es la zona óptima; por encima de ${fmt1(MODEL.cfg.risk)} el riesgo de lesión sube.`, `Acute:chronic workload ratio. Compares this week's load with the average of the last 4. ${fmt1(MODEL.cfg.lo)}–${fmt1(MODEL.cfg.opt)} is the sweet spot; above ${fmt1(MODEL.cfg.risk)} injury risk rises.`)],
  [/Monoton/i, () => QZ(`Carga media diaria de la semana dividida entre su variación. Por encima de ${fmt1(MODEL.cfg.mono)} los días se parecen demasiado: conviene alternar días duros y suaves.`, `Mean daily load divided by its variation. Above ${fmt1(MODEL.cfg.mono)} days are too similar: alternate hard and easy days.`)],
  [/Strain|Tensi/i, () => QZ('Carga semanal × monotonía. Una semana con mucha carga y poca variación da un strain alto, que se asocia a fatiga y enfermedad.', 'Weekly load × monotony. High load with little variation means high strain, linked to fatigue and illness.')],
  [/Hooper|Bienestar/i, () => QZ(`Suma de sueño, fatiga, estrés y dolor muscular (de 1 a 7 cada uno). Cuanto más alto, peor llega el jugador. A partir de ${MODEL.cfg.hooper} conviene hablar con él o bajar la carga.`, `Sum of sleep, fatigue, stress and soreness (1–7 each). Higher is worse. From ${MODEL.cfg.hooper} on, talk to the player or reduce load.`)],
  [/sRPE|^Carga\b|Carga (equipo|semanal|habitual|prevista)|\(UA\)/i, () => QZ('Carga interna de cada sesión: RPE (esfuerzo de 0 a 10 que da el jugador) × minutos. Se mide en unidades arbitrarias (UA). Una sesión de 60 min a RPE 6 son 360 UA.', 'Internal load per session: RPE (0–10 effort reported by the player) × minutes, in arbitrary units (AU). 60 min at RPE 6 = 360 AU.')],
  [/Crónica|Chronic/i, () => QZ('Carga crónica: la media de las últimas 4 semanas. Es lo que el jugador está acostumbrado a soportar.', 'Chronic load: the average of the last 4 weeks. What the player is used to.')],
  [/Aguda|Acute/i, () => QZ('Carga aguda: la carga de los últimos 7 días.', 'Acute load: the load of the last 7 days.')],
  [/Óptimo|Optimal|Precaución|riesgo/i, () => QZ(`Jugadores por zona de ACWR: óptimo ${fmt1(MODEL.cfg.lo)}–${fmt1(MODEL.cfg.opt)}, precaución ${fmt1(MODEL.cfg.opt)}–${fmt1(MODEL.cfg.risk)} y riesgo por encima de ${fmt1(MODEL.cfg.risk)}.`, `Players by ACWR zone: optimal ${fmt1(MODEL.cfg.lo)}–${fmt1(MODEL.cfg.opt)}, caution ${fmt1(MODEL.cfg.opt)}–${fmt1(MODEL.cfg.risk)}, risk above ${fmt1(MODEL.cfg.risk)}.`)],
  [/Compensatorio/i, () => QZ(`Jugadores disponibles que jugaron menos de ${MODEL.cfg.compMin}' en el último partido: necesitan un trabajo extra para no perder forma.`, `Available players who played under ${MODEL.cfg.compMin}' in the last match: they need extra work to stay fit.`)]
];
function glossPop(btn, text) {
  const old = document.getElementById('glPop'); if (old) { const same = old.btn === btn; old.remove(); if (same) return; }
  const r = btn.getBoundingClientRect();
  const p = h('div', { id: 'glPop', class: 'gl-pop', role: 'tooltip' }, text);
  p.btn = btn; p.at = Date.now(); document.body.append(p);
  const w = p.offsetWidth, x = Math.min(innerWidth - w - 10, Math.max(10, r.left + r.width / 2 - w / 2));
  let y = r.bottom + 8; if (y + p.offsetHeight > innerHeight - 10) y = r.top - p.offsetHeight - 8;
  p.style.left = x + 'px'; p.style.top = y + 'px';
}
document.addEventListener('click', e => { const p = document.getElementById('glPop'); if (p && !e.target.closest('.gl-q, #glPop')) p.remove(); }, true);
addEventListener('scroll', () => { const p = document.getElementById('glPop'); if (p && Date.now() - p.at > 400) p.remove(); }, { passive: true });
function glossDecorate(root) {
  if (!MODEL) return;
  (root || document).querySelectorAll('#main .kpi .l, #main h3').forEach(el => {
    if (el.dataset.gl || el.closest('.qs, .tb-drop')) return;
    const t = el.textContent.trim(); const g = GLOSS.find(([rx]) => rx.test(t)); el.dataset.gl = '1'; if (!g) return;
    el.append(h('button', { type: 'button', class: 'gl-q', 'aria-label': QZ('¿Qué es esto?', 'What is this?'), onclick: e => { e.preventDefault(); e.stopPropagation(); glossPop(e.currentTarget, g[1]()); } }));
  });
}
let glT = 0; new MutationObserver(() => { clearTimeout(glT); glT = setTimeout(() => glossDecorate(), 90); }).observe(document.getElementById('main'), { childList: true, subtree: true });

/* ---- tour de bienvenida ---- */
const TOUR_KEY = 'mt-tour-v1';
function tourSteps() {
  const mob = isMob();
  return [
    { sel: '#tbHoy', t: QZ('Tu día', 'Your day'), d: QZ('Aquí ves qué toca hoy, la carga prevista y lo que te falta por registrar. El número naranja son tus pendientes.', "What's on today, planned load and what is left to log. The orange number is your to-do count.") },
    { sel: mob ? '#mnav .plus' : '#newSessionBtn', t: QZ('Registrar una sesión', 'Log a session'), d: QZ('Con este botón apuntas cada entreno: duración y el RPE de cada jugador. La carga y el ACWR se calculan solos.', 'Log every session here: duration and each player\'s RPE. Load and ACWR are calculated for you.') },
    { sel: '#tbBell', t: QZ('Alertas', 'Alerts'), d: QZ('La campanita te avisa de subidas de carga, ACWR alto, bienestar bajo o sanciones. Toca un grupo para ver los jugadores y avisarles.', 'The bell flags load spikes, high ACWR, low wellness or suspensions. Open a group to see the players and message them.') },
    { sel: mob ? '#mnav [data-v="partidos"]' : '#tabs a[href="#partidos"]', t: QZ('Partidos', 'Matches'), d: QZ('Convocatoria, once, imagen para WhatsApp y el partido en directo desde el banquillo: el acta se rellena sola.', 'Squad list, line-up, WhatsApp image and live match from the bench: the report fills itself.') },
    { sel: null, t: QZ('Que lo rellenen ellos', 'Let players fill it in'), d: QZ('En Registrar → «📲 Que lo rellenen ellos» tienes el enlace para el grupo del equipo: cada jugador responde bienestar y RPE en su móvil en 5 toques.', 'In Log → “📲 Let players fill it in” you get a link for the team group: each player answers wellness and RPE on their phone in 5 taps.') }
  ];
}
function startTour() {
  if (document.getElementById('tour')) return;
  tbClose();
  const steps = tourSteps(); let i = 0;
  const hole = h('div', { class: 'tour-hole' }), card = h('div', { class: 'tour-card', role: 'dialog', 'aria-modal': 'true' });
  const ov = h('div', { id: 'tour', class: 'tour' }, hole, card);
  const end = () => { ov.remove(); removeEventListener('resize', place); try { localStorage.setItem(TOUR_KEY, '1'); } catch (_) {} };
  function place() {
    const s0 = steps[i], el = s0.sel && document.querySelector(s0.sel);
    const r = el && el.offsetParent !== null ? el.getBoundingClientRect() : null;
    if (r) { const pad = 6; Object.assign(hole.style, { display: 'block', left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' }); ov.classList.remove('dim'); }
    else { hole.style.display = 'none'; ov.classList.add('dim'); }
    card.replaceChildren(
      h('div', { class: 'tour-n' }, `${i + 1} / ${steps.length}`), h('b', { class: 'tour-t' }, s0.t), h('p', null, s0.d),
      h('div', { class: 'tour-bt' }, h('button', { class: 'btn sm', type: 'button', onclick: end }, QZ('Saltar', 'Skip')),
        i ? h('button', { class: 'btn sm', type: 'button', onclick: () => { i--; place(); } }, QZ('Atrás', 'Back')) : null,
        h('button', { class: 'btn sm primary', type: 'button', onclick: () => { if (i < steps.length - 1) { i++; place(); } else end(); } }, i < steps.length - 1 ? QZ('Siguiente', 'Next') : QZ('¡Empezar!', 'Start!'))));
    const cw = Math.min(340, innerWidth - 24), ch = card.offsetHeight || 180;
    let x, y;
    if (r) { x = Math.min(innerWidth - cw - 12, Math.max(12, r.left + r.width / 2 - cw / 2)); y = r.bottom + 14; if (y + ch > innerHeight - 12) y = Math.max(12, r.top - ch - 14); }
    else { x = (innerWidth - cw) / 2; y = innerHeight / 2 - ch / 2; }
    Object.assign(card.style, { left: x + 'px', top: y + 'px', width: cw + 'px' });
    card.querySelector('.btn.primary').focus();
  }
  document.body.append(ov); addEventListener('resize', place);
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') end(); });
  place();
}
function tourMaybe() {
  let done = false; try { done = !!localStorage.getItem(TOUR_KEY); } catch (_) { done = true; }
  if (done || navigator.webdriver || !MODEL || !MODEL.players.length || store.fromSnap || !canEdit() || location.hash.replace('#', '') !== '' && location.hash !== '#resumen') return;
  setTimeout(() => { if (!document.querySelector('.lv-pick, .ps-sheet, #tbDrop')) startTour(); }, 900);
}
const themePanel27 = themePanel;
themePanel = function () {
  const p = themePanel27.apply(this, arguments); if (!p) return p;
  p.append(h('div', { class: 'controls', style: 'margin-top:10px' }, h('button', { class: 'btn sm', type: 'button', onclick: () => { scrollTo(0, 0); startTour(); } }, QZ('🧭 Ver el tour de bienvenida', '🧭 Show the welcome tour'))));
  return p;
};

/* ---- accesos directos (?go=hoy|registrar|directo) ---- */
(function shortcuts() {
  const go = new URLSearchParams(location.search).get('go'); if (!go) { let n = 0; const iv = setInterval(() => { if (MODEL || ++n > 40) { clearInterval(iv); if (MODEL) tourMaybe(); } }, 250); return; }
  let n = 0;
  const iv = setInterval(() => {
    if (!(MODEL && MODEL.players.length) && ++n < 60) return;
    clearInterval(iv); history.replaceState(null, '', location.pathname + location.hash);
    const M = MODEL; if (!M) return;
    if (go === 'hoy') { location.hash = 'resumen'; setTimeout(() => tbRender('hoy'), 300); }
    else if (go === 'registrar') { UI.editSession = null; UI.newDate = null; location.hash = 'registrar'; }
    else if (go === 'directo') {
      const t = todaySerial(), live = (() => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(liveKey(''))) return +k.slice(liveKey('').length); } } catch (_) {} return null; })();
      const m = live != null ? { j: live } : M.matches.filter(x => !x.played).sort((a, b) => Math.abs((a.date ?? 9e9) - t) - Math.abs((b.date ?? 9e9) - t))[0];
      if (m) { UI.live = m.j; UI.j = m.j; } if (location.hash === '#partidos') route(); else location.hash = 'partidos';
    }
  }, 250);
})();

/* ---- planificación: copiar la semana anterior ---- */
const vPlan27 = VIEWS.plan;
VIEWS.plan = function (main) {
  vPlan27(main);
  const M = MODEL, w = UI.planW; if (!M || w == null || !canEdit() || store.fromSnap || w < 2) return;
  const prev = M.planDocs['w' + (w - 1)], cur = M.planDocs['w' + w];
  const ctl = main.querySelector('.view-head .controls') || main.querySelector('.view-head');
  if (!ctl) return;
  ctl.append(h('button', { class: 'btn sm', type: 'button', 'data-noi18n': '', title: QZ('Repite cargas, RPE y minutos previstos de la semana anterior', 'Repeat last week\'s planned loads, RPE and minutes'), onclick: async () => {
    if (!prev || (!Object.keys(prev.targets || {}).length && !Object.keys(prev.det || {}).length)) { toast(QZ(`La semana ${w - 1} no tiene cambios: su plan sale de la plantilla del microciclo, igual que esta.`, `Week ${w - 1} has no changes: its plan comes from the microcycle template, like this one.`), true); return; }
    if (cur && (Object.keys(cur.targets || {}).length || Object.keys(cur.det || {}).length) && !confirm(QZ(`¿Sustituir el plan de la semana ${w} por el de la semana ${w - 1}?`, `Replace week ${w}'s plan with week ${w - 1}'s?`))) return;
    try { await writeDoc('plan', 'w' + w, { targets: { ...(prev.targets || {}) }, det: JSON.parse(JSON.stringify(prev.det || {})) }); toast(QZ(`Copiado el plan de la semana ${w - 1}`, `Copied week ${w - 1}'s plan`)); UI.editing = false; route(); }
    catch (e) { toast(errText(e), true); }
  } }, QZ('⧉ Copiar la semana anterior', '⧉ Copy last week')));
};

/* ---- calendario mensual ---- */
function vCalendario(main) {
  const M = MODEL, cfg = M.cfg, today = todaySerial();
  const iso0 = isoOf(today).split('-').map(Number);
  if (!UI.calM) UI.calM = [iso0[0], iso0[1]];
  const [Y, Mo] = UI.calM;
  const first = serialOf(`${Y}-${pad2(Mo)}-01`), dim = new Date(Y, Mo, 0).getDate(), last = first + dim - 1;
  const dow = s => ((new Date(isoOf(s) + 'T12:00:00').getDay()) + 6) % 7;
  const start = first - dow(first), end = last + (6 - dow(last));
  const loads = M.sessions.map(s => s.loadAvg).filter(v => v > 0).sort((a, b) => a - b);
  const q = p => loads.length ? loads[Math.min(loads.length - 1, Math.floor(p * loads.length))] : 0;
  const q1 = q(.33), q2 = q(.66);
  const lvl = v => v >= q2 ? 'hi' : v >= q1 ? 'mid' : 'lo';
  const byDay = d => ({ ses: M.sessions.filter(s => s.date === d), m: M.matches.find(x => x.date === d), inj: M.injuries.filter(x => x.date === d), alta: M.injuries.filter(x => x.alta === d) });
  const planOf = d => { if (d < cfg.start) return null; const w = Math.floor((d - cfg.start) / 7) + 1, k = (d - cfg.start) % 7; try { const x = planWeek(M, w)[k]; return x && x.plan > 0 ? x : null; } catch (_) { return null; } };
  const sel = UI.calSel && UI.calSel >= start && UI.calSel <= end ? UI.calSel : (today >= first && today <= last ? today : first);
  const monthName = new Date(Y, Mo - 1, 1).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'es-ES', { month: 'long', year: 'numeric' });
  const nav = dm => { let y = Y, m = Mo + dm; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } UI.calM = [y, m]; UI.calSel = null; route(); };
  // resumen del mes
  const mS = M.sessions.filter(s => s.date >= first && s.date <= last), mM = M.matches.filter(x => x.played && x.date >= first && x.date <= last);
  const res = mM.reduce((r, x) => { const gf = (x.gf1 || 0) + (x.gf2 || 0), gc = (x.gc1 || 0) + (x.gc2 || 0); r[gf > gc ? 0 : gf === gc ? 1 : 2]++; return r; }, [0, 0, 0]);
  const mInj = M.injuries.filter(x => x.date >= first && x.date <= last).length;
  const head = h('div', { class: 'view-head' }, h('div', null, h('h2', null, QZ('Calendario', 'Calendar')), h('div', { class: 'sub' }, QZ('Entrenos coloreados por carga, partidos, lesiones y lo planificado. Toca un día para ver el detalle.', 'Sessions coloured by load, matches, injuries and what is planned. Tap a day for details.'))));
  const bar = h('div', { class: 'cal-bar' }, h('button', { class: 'btn sm', type: 'button', 'aria-label': QZ('Mes anterior', 'Previous month'), onclick: () => nav(-1) }, '‹'),
    h('b', { class: 'cal-m' }, monthName.charAt(0).toUpperCase() + monthName.slice(1)),
    h('button', { class: 'btn sm', type: 'button', 'aria-label': QZ('Mes siguiente', 'Next month'), onclick: () => nav(1) }, '›'),
    h('button', { class: 'btn sm', type: 'button', onclick: () => { UI.calM = null; UI.calSel = today; route(); } }, QZ('Hoy', 'Today')));
  const kp = h('div', { class: 'kpis' }, kpi(QZ('Sesiones', 'Sessions'), mS.length), kpi(QZ('Partidos (V·E·D)', 'Matches (W·D·L)'), mM.length ? res.join('·') : '0'),
    kpi(QZ('sRPE medio por sesión', 'Mean sRPE per session'), mS.length ? h('span', null, fmt0(mean(mS.map(s => s.loadAvg))), h('small', null, ' UA')) : '—'), kpi(QZ('Lesiones nuevas', 'New injuries'), mInj));
  const dn = (LANG === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'X', 'J', 'V', 'S', 'D']).map(x => h('div', { class: 'cal-dn' }, x));
  const cells = [];
  for (let d = start; d <= end; d++) {
    const x = byDay(d), pl = d > today && !x.ses.length && !x.m ? planOf(d) : null, out = d < first || d > last;
    const marks = [];
    x.ses.forEach(s => marks.push(h('span', { class: 'cal-s ' + lvl(s.loadAvg), title: `${s.md || ''} · ${fmt0(s.loadAvg)} UA` }, fmt0(s.loadAvg))));
    if (x.m) { const gf = (x.m.gf1 || 0) + (x.m.gf2 || 0), gc = (x.m.gc1 || 0) + (x.m.gc2 || 0); marks.push(h('span', { class: 'cal-mt ' + (x.m.played ? (gf > gc ? 'w' : gf < gc ? 'l' : 'd') : 'p') }, '⚽' + (x.m.played ? ' ' + gf + '-' + gc : ''))); }
    if (pl) marks.push(h('span', { class: 'cal-pl', title: QZ('Planificado', 'Planned') }, fmt0(pl.plan)));
    if (x.inj.length) marks.push(h('span', { class: 'cal-in', title: x.inj.map(i => i.name).join(', ') }, '🩹' + (x.inj.length > 1 ? x.inj.length : '')));
    cells.push(h('button', { type: 'button', class: 'cal-d' + (out ? ' out' : '') + (d === today ? ' today' : '') + (d === sel ? ' sel' : ''), 'aria-label': ddmm(d), onclick: () => { UI.calSel = d; route(); } },
      h('span', { class: 'cal-n' }, +isoOf(d).slice(8)), h('span', { class: 'cal-mk' }, marks)));
  }
  const grid = h('div', { class: 'cal-grid' }, ...dn, ...cells);
  const legend = h('div', { class: 'legendrow cal-leg' }, h('span', null, h('span', { class: 'sw cal-s lo' }), QZ('Carga baja', 'Low load')), h('span', null, h('span', { class: 'sw cal-s mid' }), QZ('Media', 'Medium')),
    h('span', null, h('span', { class: 'sw cal-s hi' }), QZ('Alta', 'High')), h('span', null, h('span', { class: 'sw cal-pl' }), QZ('Planificado', 'Planned')), h('span', null, '⚽ ' + QZ('Partido', 'Match')), h('span', null, '🩹 ' + QZ('Lesión', 'Injury')));
  // detalle del día
  const x = byDay(sel), pl = planOf(sel);
  const rows = [];
  x.ses.forEach(s => rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, '🏃'), h('span', { class: 'td-tx' }, h('b', null, (s.md ? s.md + ' · ' : '') + (s.tipo || QZ('Sesión', 'Session'))), h('small', null, ` · ${s.dur ?? '—'}' · ${s.nPl} ${QZ('jugadores', 'players')} · RPE ${s.rpeAvg != null ? fmt1(s.rpeAvg) : '—'} · ${fmt0(s.loadAvg)} UA`)),
    canEdit() ? h('button', { class: 'btn sm', type: 'button', onclick: () => goRegistrar(sel, s.id) }, QZ('Editar', 'Edit')) : null)));
  if (x.m) rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, '⚽'), h('span', { class: 'td-tx' }, h('b', null, `J${x.m.j} · ${x.m.rival || ''}`), x.m.played ? h('small', null, ` · ${(x.m.gf1 || 0) + (x.m.gf2 || 0)}-${(x.m.gc1 || 0) + (x.m.gc2 || 0)}`) : h('small', null, QZ(' · pendiente', ' · pending'))),
    h('button', { class: 'btn sm', type: 'button', onclick: () => { UI.j = x.m.j; location.hash = 'partidos'; } }, QZ('Ver', 'View'))));
  x.inj.forEach(i => rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, '🩹'), h('span', { class: 'td-tx' }, h('b', null, i.name), h('small', null, ' · ' + ([i.tipo, i.zona].filter(Boolean).join(' · ') || QZ('lesión', 'injury')))))));
  x.alta.forEach(i => rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic ok' }, '✓'), h('span', { class: 'td-tx' }, h('b', null, i.name), h('small', null, QZ(' · alta', ' · cleared'))))));
  if (pl && !x.ses.length && !x.m) rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, '🗓️'), h('span', { class: 'td-tx' }, QZ('Planificado: ', 'Planned: ') + (pl.md || '') + ' · ' + fmt0(pl.plan) + ' UA')));
  if (!x.ses.length && !x.m && sel <= today && canEdit()) rows.push(h('div', { class: 'td-row' }, h('span', { class: 'td-ic' }, '✍️'), h('span', { class: 'td-tx' }, QZ('Sin sesión registrada', 'No session logged')), h('button', { class: 'btn sm primary', type: 'button', onclick: () => goRegistrar(sel) }, QZ('Registrar', 'Log'))));
  if (!rows.length) rows.push(h('div', { class: 'muted' }, QZ('Nada este día.', 'Nothing on this day.')));
  const det = h('div', { class: 'panel section-gap', id: 'caldet' }, h('h3', null, DOW_LONG[((sel - cfg.start) % 7 + 7) % 7] + ' ' + ddmm(sel)), ...rows);
  main.append(head, kp, h('div', { class: 'panel' }, bar, grid, legend), det);
}
VIEWS.calendario = vCalendario;
(function calTab() {
  const tabs = document.getElementById('tabs'); if (!tabs || tabs.querySelector('a[href="#calendario"]')) return;
  const a = h('a', { class: 'tab', href: '#calendario' }, QZ('Calendario', 'Calendar'));
  const after = tabs.querySelector('a[href="#sesiones"]') || tabs.querySelector('a[href="#plan"]');
  if (after) after.after(a); else tabs.append(a);
  if (location.hash === '#calendario' && typeof route === 'function') setTimeout(route, 0);
})();

(function css() {
  document.head.append(h('style', { id: 'f27-css' }, `
.tb-seen { margin-left: auto; }
.tb-g.new > summary { background: color-mix(in srgb, var(--accent) 7%, transparent); }
.tb-new { margin-left: 8px; font-size: .68rem; font-weight: 800; padding: 2px 7px; border-radius: 99px; background: var(--accent); color: #fff; vertical-align: 2px; }
.tb-acts { display: flex; gap: 6px; flex-wrap: wrap; padding: 6px 4px 2px; }
.tb-btn.quiet svg { opacity: .7; }
.gl-q { display: inline-grid; place-items: center; width: 18px; height: 18px; margin-left: 6px; border-radius: 50%; border: 1.5px solid var(--ink-3); background: none; color: var(--ink-3); font: 800 .7rem/1 var(--body); cursor: pointer; vertical-align: 1px; padding: 0; flex: none; }
.gl-q::before { content: '?'; }
.gl-q:hover, .gl-q:focus-visible { border-color: var(--accent); color: var(--accent); }
.gl-pop { position: fixed; z-index: 99; max-width: min(320px, calc(100vw - 20px)); background: var(--ink); color: var(--panel); padding: 12px 14px; border-radius: 12px; font: 500 .86rem/1.45 var(--body); box-shadow: 0 12px 30px rgba(0,0,0,.25); }
.tour { position: fixed; inset: 0; z-index: 120; }
.tour.dim { background: rgba(0,0,0,.6); }
.tour-hole { position: fixed; border-radius: 14px; box-shadow: 0 0 0 9999px rgba(0,0,0,.6); border: 3px solid var(--accent); transition: all .25s ease; pointer-events: none; }
.tour-card { position: fixed; background: var(--panel); color: var(--ink); border-radius: 16px; padding: 16px; box-shadow: 0 18px 50px rgba(0,0,0,.35); transition: top .25s ease, left .25s ease; }
.tour-n { font: 700 .75rem var(--body); color: var(--accent); letter-spacing: .08em; }
.tour-t { display: block; font-size: 1.1rem; margin: 4px 0 6px; }
.tour-card p { color: var(--ink-2); line-height: 1.45; margin: 0 0 12px; }
.tour-bt { display: flex; gap: 6px; justify-content: flex-end; }
.cal-bar { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.cal-m { flex: 1; text-align: center; font: 700 1.1rem var(--display); }
.cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.cal-dn { text-align: center; font: 700 .75rem var(--body); color: var(--ink-3); padding: 2px 0 4px; }
.cal-d { min-height: 82px; border: 1px solid var(--line-2); border-radius: 10px; background: var(--panel); color: var(--ink); padding: 5px; display: flex; flex-direction: column; align-items: stretch; gap: 3px; cursor: pointer; text-align: left; font: inherit; min-width: 0; }
.cal-d.out { opacity: .45; }
.cal-d.out .cal-n { color: var(--ink-3); }
.cal-n { color: var(--ink); }
.cal-d.today .cal-n { background: var(--accent); color: #fff; border-radius: 99px; padding: 0 6px; }
.cal-d.sel { border-color: var(--accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 35%, transparent); }
.cal-n { font: 700 .8rem var(--body); align-self: flex-start; }
.cal-mk { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cal-s, .cal-pl, .cal-mt, .cal-in { font: 700 .7rem/1.5 var(--body); border-radius: 6px; padding: 0 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cal-s.lo { background: color-mix(in srgb, var(--accent) 18%, var(--panel)); color: var(--ink); }
.cal-s.mid { background: color-mix(in srgb, var(--accent) 50%, var(--panel)); color: var(--ink); }
.cal-s.hi { background: var(--accent); color: #fff; }
.cal-pl { border: 1.5px dashed var(--ink-3); color: var(--ink-3); }
.cal-mt.w { background: color-mix(in srgb, var(--z-ok) 22%, var(--panel)); } .cal-mt.l { background: color-mix(in srgb, var(--z-bad) 18%, var(--panel)); } .cal-mt.d { background: color-mix(in srgb, var(--z-warn) 25%, var(--panel)); } .cal-mt.p { background: var(--line-2); }
.cal-leg { margin-top: 10px; flex-wrap: wrap; }
.cal-leg .sw { display: inline-block; width: 14px; height: 10px; vertical-align: -1px; margin-right: 4px; padding: 0; }
@media (max-width: 640px) { .cal-d { min-height: 62px; padding: 3px; border-radius: 8px; } .cal-s, .cal-pl, .cal-mt, .cal-in { font-size: .62rem; padding: 0 2px; } .cal-grid { gap: 3px; } }
`));
})();

/* ==F27-END== */
