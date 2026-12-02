/* ==F18-START== */

/* ================= mejoras visuales: jornada, racha, camisetas, gráficos y pantallas vacías ================= */
const VL = (es, en) => LANG === 'en' ? en : es;
const SVGN18 = 'http://www.w3.org/2000/svg';
const svgE = (t, a = {}) => { const e = document.createElementNS(SVGN18, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
let vlSeq = 0;

/* ---------- camiseta pequeña (SVG) con dorsal ---------- */
function miniShirt(dorsal, isGK, size = 22, away = false) {
  const k = kitEff(away) || { style: 'solid', c1: teamMeta().color || DEFAULT_COLOR, c2: '#ffffff', num: 'auto', gk: '#f2c230', gkNum: 'auto' };
  const c1 = isGK ? k.gk : k.c1, c2 = isGK ? k.gk : k.c2, stripes = !isGK && k.style === 'stripes';
  const nm = isGK ? k.gkNum : k.num, ink = !nm || nm === 'auto' ? kitInk(c1) : nm;
  const id = 'ms' + (++vlSeq), svg = svgE('svg', { viewBox: '0 0 40 40', width: size, height: size, class: 'mshirt', 'aria-hidden': 'true' });
  const cp = svgE('clipPath', { id }); cp.append(svgE('path', { d: SHIRT_PATH })); const defs = svgE('defs'); defs.append(cp); svg.append(defs);
  const g = svgE('g', { 'clip-path': `url(#${id})` }); g.append(svgE('rect', { x: 0, y: 0, width: 40, height: 40, fill: c1 }));
  if (stripes) for (let x = 8.5; x < 36; x += 9) g.append(svgE('rect', { x, y: 0, width: 4.5, height: 40, fill: c2 }));
  svg.append(g, svgE('path', { d: SHIRT_PATH, fill: 'none', stroke: kitInk(c1) === '#ffffff' ? 'rgba(0,0,0,.18)' : 'rgba(0,0,0,.45)', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
  if (dorsal !== '' && dorsal != null) {
    const t = svgE('text', { x: 20, y: 27.5, 'text-anchor': 'middle', 'font-size': String(dorsal).length > 1 ? 15 : 17, 'font-weight': 800, fill: ink, 'font-family': 'Archivo, system-ui, sans-serif', style: 'font-stretch:75%' });
    if (stripes) { t.setAttribute('stroke', ink === '#ffffff' ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.7)'); t.setAttribute('stroke-width', 2.2); t.setAttribute('paint-order', 'stroke'); }
    t.textContent = dorsal; svg.append(t);
  }
  return svg;
}
// decora los nombres de jugador de tablas y tarjetas con su camiseta
function shirtDecorate() {
  const M = MODEL; if (!M || !M.players.length) return;
  const ps = M.players.slice().sort((a, b) => b.name.length - a.name.length);
  $$('#main td.name, #main .mc-title > span:first-child, #main .rc-name, #main .adm-n').forEach(el => {
    if (el.querySelector('.mshirt, input, select, textarea') || el.closest('[data-noshirt]')) return;
    const txt = el.textContent.replace(/^\s*\d+\s*·\s*/, '').trim();
    const p = ps.find(x => txt === x.name || txt.startsWith(x.name + ' ') || txt.startsWith(x.name + '·') || txt.startsWith(x.name + ' '));
    if (!p) return;
    const sh = miniShirt(p.dorsal ?? '', p.pos === 'POR'); el.prepend(sh);
  });
}
let shT = 0;
new MutationObserver(() => { clearTimeout(shT); shT = setTimeout(shirtDecorate, 30); }).observe(document.getElementById('main'), { childList: true, subtree: true });

/* ---------- próximo partido: cabecera de jornada ---------- */
const RIVAL_STOP = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'club', 'cf', 'cd', 'ud', 'ad', 'sd', 'ef', 'cp', 'fc', 'atc', 'pto', 'deportivo', 'deportiva', 'escuela', 'futbol', 'fútbol']);
function rivalInitials(r) {
  const w = shortRival(r).replace(/[.]/g, ' ').split(/\s+/).filter(x => x && !RIVAL_STOP.has(x.toLowerCase()));
  return (w.length >= 2 ? w[0][0] + w[1][0] : (w[0] || r || '?').slice(0, 2)).toUpperCase();
}
function rivalColor(r) { let hsh = 0; for (const ch of String(r)) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0; return `hsl(${hsh % 360} 42% 38%)`; }
function crestEl(us, rival, size) {
  if (us) { const c = document.querySelector('.crest'); return h('img', { class: 'md-crest', src: c ? c.src : DEFAULT_CREST, alt: '', width: size, height: size }); }
  // escudo genérico en gris: el rival aún no tiene escudo en la app
  const sv = document.createElementNS(SVGN18, 'svg'); sv.setAttribute('viewBox', '0 0 64 64'); sv.setAttribute('width', size); sv.setAttribute('height', size);
  sv.innerHTML = '<path d="M32 4 L56 11 V30 C56 45 46 55 32 60 C18 55 8 45 8 30 V11 Z" fill="var(--line-2)" stroke="var(--ink-3)" stroke-width="2.5" stroke-linejoin="round" opacity=".9"/><path d="M32 13 L47 17.5 V30 C47 39.5 41 46.5 32 50.5 C23 46.5 17 39.5 17 30 V17.5 Z" fill="none" stroke="var(--ink-3)" stroke-width="2" stroke-dasharray="3 3" opacity=".7"/>';
  return h('span', { class: 'md-crest md-generic', role: 'img', 'aria-label': VL('Sin escudo', 'No crest'), title: VL('Este rival aún no tiene escudo en la app', 'This opponent has no crest in the app yet') }, sv);
}
nextMatchPanel = function (M) {
  const lastJ = Math.max(0, ...M.played.map(m => m.j));
  const nm = M.matches.filter(m => !m.played && m.j > lastJ && m.rival).sort((a, b) => a.j - b.j)[0];
  if (!nm) return null;
  const us = M.cfg.team, rival = nm.rival, home = nm.campo !== 'Visitante';
  const daysTo = nm.date != null ? nm.date - todaySerial() : null;
  const cita = typeof citaGet === 'function' ? citaGet(nm.j) : {};
  const rowOf = t => { const k = M.table.findIndex(r => r.t === t); return k < 0 || !M.table[k].PJ ? null : { ...M.table[k], pos: k + 1 }; };
  const side = (isUs) => h('div', { class: 'md-side' + (isUs ? ' us' : '') }, crestEl(isUs, rival, 64),
    h('div', { class: 'md-name' }, isUs ? us : shortRival(rival) || rival),
    (() => { const r = rowOf(isUs ? us : rival) || (isUs ? (M.table.find(r => r.us && r.PJ) ? { ...M.table.find(r => r.us), pos: M.table.findIndex(r => r.us) + 1 } : null) : null);
      return r ? h('div', { class: 'md-pos' }, VL(`${r.pos}º · ${r.Pts} pts`, `${r.pos}${['st', 'nd', 'rd'][r.pos - 1] || 'th'} · ${r.Pts} pts`)) : null; })(),
    (() => { const f = teamForm(M, isUs ? us : rival, nm.j); return f.length ? h('div', { class: 'md-form', 'aria-label': VL('Últimos resultados', 'Recent form') }, f.slice(-5).map(x => h('span', { class: 'res ' + x.res, title: `J${x.j} · ${x.home ? x.gf + '-' + x.gc : x.gc + '-' + x.gf}` }, resL(x.res)))) : null; })());
  const when = nm.date != null ? `${DOW_LONG[(sdate(nm.date).getUTCDay() + 6) % 7]} ${ddmm(nm.date)}` : VL('Fecha por confirmar', 'Date TBC');
  const cd = daysTo == null || daysTo < 0 ? null : daysTo === 0 ? [VL('Hoy', 'Today'), ''] : daysTo === 1 ? [VL('Mañana', 'Tomorrow'), ''] : [String(daysTo), VL('días', 'days')];
  const ida = M.played.filter(m => m.rival === rival && m.j < nm.j).slice(-1)[0];
  const kitAway = !home && kitSaved() && kitSaved().away && kitSaved().away.on;
  return h('div', { class: 'panel md', 'data-noi18n': '' },
    h('div', { class: 'md-top' }, h('span', null, VL('Próximo partido · Jornada ', 'Next match · Round ') + nm.j), h('span', null, when + (cita.hora ? ' · ' + cita.hora : ''))),
    h('div', { class: 'md-main' }, side(home), h('div', { class: 'md-mid' },
      cd ? h('div', { class: 'md-cd' }, h('b', null, cd[0]), cd[1] ? h('span', null, cd[1]) : null) : h('div', { class: 'md-vs' }, 'VS'),
      h('div', { class: 'md-where' }, home ? VL('En casa', 'Home') : VL('Fuera', 'Away')),
      kitSaved() ? h('div', { class: 'md-kit', title: kitAway ? VL('2ª equipación', 'Away kit') : VL('1ª equipación', 'Home kit') }, miniShirt('', false, 30, !home), h('span', null, kitAway ? VL('2ª equip.', 'Away kit') : VL('1ª equip.', 'Home kit'))) : null),
      side(!home)),
    (cita.cita || cita.lugar || ida) ? h('div', { class: 'meta' }, cita.cita ? h('span', null, VL('Cita ', 'Meet ') + cita.cita) : null, cita.lugar ? h('span', null, cita.lugar) : null,
      ida ? h('span', null, VL('Ida: ', 'First leg: '), h('span', { class: 'res ' + ida.res, style: 'margin:0 4px' }, resL(ida.res)), scoreText(ida)) : null) : null,
    canEdit() ? h('div', { class: 'md-act' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { location.hash = 'partidos'; setTimeout(() => { UI.convoca = nm.j; UI.editing = true; route(); }, 60); } }, VL('Preparar convocatoria', 'Prepare squad list'))) : null);
};

/* ---------- racha de resultados ---------- */
function resultStrip(M) {
  const P = M.played;
  const wrap = h('div', { class: 'rs', role: 'list' }, P.map(m => h('button', { class: 'rs-it', type: 'button', role: 'listitem', title: `J${m.j} · ${m.rival} · ${scoreText(m)}`, onclick: () => { UI.j = m.j; go('partidos'); } },
    h('span', { class: 'rs-dot ' + m.res }, resL(m.res)), h('b', null, scoreText(m)), h('span', { class: 'rs-r' }, h('span', { class: 'muted' }, 'J' + m.j + ' '), shortRival(m.rival) || m.rival))));
  setTimeout(() => { wrap.scrollLeft = wrap.scrollWidth; }, 0);
  return wrap;
}
function streakText(P) {
  if (!P.length) return '';
  const last = P[P.length - 1].res; let n = 0; for (let i = P.length - 1; i >= 0 && P[i].res === last; i--) n++;
  const unbeaten = (() => { let k = 0; for (let i = P.length - 1; i >= 0 && P[i].res !== 'D'; i--) k++; return k; })();
  if (unbeaten >= 3 && last !== 'V') return VL(`${unbeaten} partidos sin perder`, `${unbeaten} games unbeaten`);
  const w = { V: VL(['victoria', 'victorias'], ['win', 'wins']), E: VL(['empate', 'empates'], ['draw', 'draws']), D: VL(['derrota', 'derrotas'], ['loss', 'losses']) }[last];
  return n >= 2 ? VL(`Racha: ${n} ${w[1]} seguidas`, `Streak: ${n} ${w[1]} in a row`) : unbeaten >= 3 ? VL(`${unbeaten} partidos sin perder`, `${unbeaten} games unbeaten`) : '';
}

/* ---------- gráficos ---------- */
barChart = function (data, { height = 220, yTitle = '', tipLines } = {}) {
  if (!data.some(d => d.v > 0)) return emptyBox('calendar', VL('Aún no hay sesiones registradas', 'No sessions logged yet'), VL('El gráfico aparecerá al registrar la primera.', 'The chart appears after the first one.'), null, { small: true });
  const W = chartW(), H = height, L = 46, R = 8, T = 22, B = 34;
  const max = niceMax(Math.max(...data.map(d => d.v || 0)) * 1.08);
  const iw = W - L - R, ih = H - T - B, bw = iw / Math.max(1, data.length);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': yTitle });
  const gid = 'bg' + (++vlSeq), defs = s('defs'), lg = s('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
  lg.append(s('stop', { offset: '0', style: 'stop-color:var(--accent);stop-opacity:.55' }), s('stop', { offset: '1', style: 'stop-color:var(--accent);stop-opacity:.22' }));
  defs.append(lg); svg.append(defs);
  const g = s('g', { class: 'grid' });
  for (let k = 0; k <= 4; k++) { const y = T + ih - ih * k / 4; g.append(s('line', { x1: L, x2: W - R, y1: y, y2: y, 'stroke-dasharray': k ? '2 4' : '' })); svg.append(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, fmt0(max * k / 4))); }
  svg.append(g);
  const every = Math.ceil(data.length / (W < 600 ? 8 : 16));
  let last = -1; data.forEach((d, k) => { if (d.v > 0) last = k; });
  data.forEach((d, k) => {
    const x = L + k * bw, bh = (d.v || 0) / max * ih, w = Math.max(2, bw * .72), xx = x + (bw - w) / 2;
    if (d.v > 0) {
      const r = Math.min(4, w / 2, bh), y = T + ih - bh;
      svg.append(s('path', { d: `M${xx},${T + ih} V${y + r} Q${xx},${y} ${xx + r},${y} H${xx + w - r} Q${xx + w},${y} ${xx + w},${y + r} V${T + ih} Z`, class: 'bar' + (k === last ? ' last' : ''), style: 'fill:' + (k === last ? 'var(--accent)' : `url(#${gid})`) }));
      if (k === last) svg.append(s('text', { x: xx + w / 2, y: y - 6, 'text-anchor': 'middle', class: 'vlast' }, fmt0(d.v)));
    }
    const hit = s('rect', { x, y: T, width: bw, height: ih, fill: 'transparent', tabindex: 0 });
    hit.addEventListener('pointermove', e => showTip(e, tipLines(d))); hit.addEventListener('focus', e => showTip(focusPt(e), tipLines(d)));
    hit.addEventListener('pointerleave', hideTip); hit.addEventListener('blur', hideTip);
    svg.append(hit);
    if (k % every === 0 || k === last) svg.append(s('text', { x: x + bw / 2, y: H - B + 16, 'text-anchor': 'middle', class: k === last ? 'xlast' : '' }, d.label));
  });
  svg.append(s('text', { x: L, y: H - 4 }, yTitle));
  return h('div', { class: 'chart' }, svg);
};
acwrChart = function (data, cfg, { height = 200, tipLines } = {}) {
  if (!data.some(d => d.v != null)) return emptyBox('pulse', VL('Aún no hay ACWR', 'No ACWR yet'), VL('Se calcula a partir de las sesiones registradas.', 'It is calculated from logged sessions.'), null, { small: true });
  const W = chartW(), H = height, L = 46, R = 8, T = 14, B = 26;
  const vals = data.map(d => d.v).filter(v => v != null);
  const max = Math.max(2, Math.ceil(Math.max(0, ...vals) * 2) / 2);
  const iw = W - L - R, ih = H - T - B, step = iw / Math.max(1, data.length);
  const Y = v => T + ih - v / max * ih, X = k => L + step * (k + .5);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'ACWR' });
  const gid = 'ag' + (++vlSeq), defs = s('defs'), lg = s('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
  lg.append(s('stop', { offset: '0', style: 'stop-color:var(--accent);stop-opacity:.28' }), s('stop', { offset: '1', style: 'stop-color:var(--accent);stop-opacity:0' }));
  defs.append(lg); svg.append(defs);
  const ZN = [[0, cfg.lo, 'low', VL('Baja', 'Low')], [cfg.lo, cfg.opt, 'ok', VL('Óptimo', 'Optimal')], [cfg.opt, cfg.risk, 'warn', VL('Precaución', 'Caution')], [cfg.risk, max, 'bad', VL('Riesgo', 'Risk')]];
  for (const [a, b, c, lbl] of ZN) {
    const y1 = Y(Math.min(b, max)), hh = Math.max(0, Y(a) - y1);
    svg.append(s('rect', { x: L, width: iw, y: y1, height: hh, style: `fill:var(--z-${c}-bg);opacity:.75` }));
    if (hh >= 14) svg.append(s('text', { x: W - R - 4, y: y1 + Math.min(hh - 3, 12), 'text-anchor': 'end', class: 'zlbl', style: `fill:var(--z-${c})` }, lbl));
  }
  const placed = [];
  for (const v of [cfg.opt, cfg.lo, cfg.risk, 0, max]) { const y = Y(v); if (placed.some(p => Math.abs(p - y) < 12)) continue; placed.push(y); svg.append(s('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }, fmt1(v))); }
  svg.append(s('line', { x1: L, x2: W - R, y1: Y(1), y2: Y(1), style: 'stroke:var(--ink-3);stroke-width:1;stroke-dasharray:2 4;opacity:.6' }));
  // área + línea por tramos con datos
  const segs = []; let cur = null;
  data.forEach((d, k) => { if (d.v == null) { cur = null; return; } if (!cur) { cur = []; segs.push(cur); } cur.push([X(k), Y(d.v)]); });
  segs.forEach(sg => {
    const line = sg.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' ');
    svg.append(s('path', { d: line + ` L${sg[sg.length - 1][0]},${T + ih} L${sg[0][0]},${T + ih} Z`, fill: `url(#${gid})` }));
    svg.append(s('path', { d: line, class: 'mline', style: 'stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round' }));
  });
  const every = Math.ceil(data.length / (W < 600 ? 8 : 16));
  let last = -1; data.forEach((d, k) => { if (d.v != null) last = k; });
  const cross = s('line', { y1: T, y2: T + ih, stroke: 'var(--ink-3)', 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' });
  svg.append(cross);
  data.forEach((d, k) => {
    if (d.v != null) svg.append(s('circle', { cx: X(k), cy: Y(d.v), r: k === last ? 6 : 3, class: 'dot' + (k === last ? ' last' : '') }));
    if (k % every === 0 || k === last) svg.append(s('text', { x: X(k), y: H - 8, 'text-anchor': 'middle', class: k === last ? 'xlast' : '' }, d.label));
    const hit = s('rect', { x: L + step * k, y: T, width: step, height: ih, fill: 'transparent', tabindex: 0 });
    const on = e => { cross.setAttribute('x1', X(k)); cross.setAttribute('x2', X(k)); cross.setAttribute('visibility', 'visible'); showTip(e, tipLines(d)); };
    const off = () => { cross.setAttribute('visibility', 'hidden'); hideTip(); };
    hit.addEventListener('pointermove', on); hit.addEventListener('focus', e => on(focusPt(e)));
    hit.addEventListener('pointerleave', off); hit.addEventListener('blur', off);
    svg.append(hit);
  });
  if (last >= 0) {
    const v = data[last].v, x = X(last), y = Y(v), txt = fmt2(v), w = 44, hh = 22;
    const bx = Math.min(W - R - w, Math.max(L, x - w / 2)), by = y - hh - 10 < T - 12 ? y + 12 : y - hh - 10;
    // la etiqueta de zona que quede debajo de la burbuja se esconde para que no se pisen
    svg.querySelectorAll('text.zlbl').forEach(t => { const ty = +t.getAttribute('y'), tw = t.textContent.length * 6.6, tx = W - R - 4; if (ty > by - 2 && ty - 10 < by + hh + 2 && tx > bx - 4 && tx - tw < bx + w + 4) t.remove(); });
    svg.append(s('rect', { x: bx, y: by, width: w, height: hh, rx: 6, class: 'vbubble' }), s('text', { x: bx + w / 2, y: by + 15.5, 'text-anchor': 'middle', class: 'vbubble-t' }, txt));
  }
  return h('div', { class: 'chart' }, svg);
};

/* ---------- pantallas vacías ---------- */
const EMPTY_ICONS = {
  ball: '<circle cx="32" cy="32" r="22"/><path d="M32 18l9 6.5-3.4 10.5H26.4L23 24.5z"/><path d="M32 18v-8M41 24.5l8-3M37.6 35l5 7M26.4 35l-5 7M23 24.5l-8-3"/>',
  stopwatch: '<circle cx="32" cy="36" r="20"/><path d="M32 36V24M26 8h12M32 8v8M48 20l4-4"/>',
  shield: '<path d="M32 8l20 7v14c0 13-9 22-20 27-11-5-20-14-20-27V15z"/><path d="M23 32l6 6 12-13"/>',
  pulse: '<path d="M6 34h12l5-12 8 24 6-16 4 4h17"/>',
  trophy: '<path d="M20 10h24v12a12 12 0 0 1-24 0z"/><path d="M20 14h-8a8 8 0 0 0 8 10M44 14h8a8 8 0 0 1-8 10M32 34v10M22 54h20M26 44h12v10H26z"/>',
  target: '<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="4"/>',
  calendar: '<rect x="10" y="14" width="44" height="40" rx="5"/><path d="M10 26h44M22 8v10M42 8v10"/>'
};
function emptyBox(icon, title, text, action, opts = {}) {
  const ic = document.createElementNS(SVGN18, 'svg'); ic.setAttribute('viewBox', '0 0 64 64'); ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = EMPTY_ICONS[icon] || EMPTY_ICONS.ball;
  return h('div', { class: 'emptybox' + (opts.small ? ' small' : '') + (opts.panel ? ' panel' : '') }, h('div', { class: 'eb-ic' }, ic),
    h('div', { class: 'eb-t' }, title), text ? h('div', { class: 'eb-s' }, text) : null, action || null);
}

/* ---------- Inicio: racha en vez de las cajitas ---------- */
(function hookResumen() {
  const res = VIEWS.resumen;
  VIEWS.resumen = function (main) {
    res(main);
    const M = MODEL; if (!M) return;
    const chips = main.querySelector('.chips'); const panel = chips && chips.closest('.panel');
    if (chips && panel) {
      chips.replaceWith(resultStrip(M));
      const h3 = panel.querySelector('h3'), st = streakText(M.played);
      if (h3) { h3.textContent = VL('Racha de resultados', 'Results'); if (st) h3.after(h('div', { class: 'rs-streak' }, st)); }
    }
  };
})();
(function css() {
  document.head.append(h('style', { id: 'f18-css' }, `
.mshirt { display: inline-block; vertical-align: -6px; margin-right: 7px; flex: none; filter: drop-shadow(0 1px 1px rgba(0,0,0,.12)); }
.mc-title > span:first-child { display: inline-flex; align-items: center; gap: 0 5px; flex-wrap: wrap; }
.mc-title > span:first-child > .mshirt, td.name > .mshirt { margin-right: 3px; }
.rc-name, .adm-n { display: flex; align-items: center; }
/* jornada */
.panel.md { padding: 0; overflow: hidden; margin-bottom: 14px; }
.md-top { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 11px 18px; background: var(--accent); color: var(--on-accent, #fff); font-weight: 600; font-size: .88rem; }
.md-main { display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; gap: 10px; padding: 22px 16px 14px; }
.md-side { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; min-width: 0; }
.md-crest { width: 64px; height: 64px; border-radius: 16px; object-fit: contain; }
.md-generic { display: grid; place-items: center; border-radius: 0 !important; }
.md-generic svg { width: 100%; height: 100%; }
.md-rival { display: grid; place-items: center; color: #fff; font: 800 1.35rem var(--display); font-stretch: 80%; letter-spacing: .02em; border-radius: 50%; }
.md-name { font: 700 1.05rem/1.2 var(--display); letter-spacing: -.01em; overflow-wrap: anywhere; }
.md-side.us .md-name { color: var(--accent); }
.md-pos { font-size: .8rem; color: var(--ink-3); font-weight: 500; }
.md-form { display: flex; gap: 4px; justify-content: center; }
.md-form .res { width: 20px; height: 20px; font-size: .68rem; }
.md-mid { display: flex; flex-direction: column; align-items: center; gap: 4px; padding-top: 6px; min-width: 92px; }
.md-cd { display: flex; flex-direction: column; align-items: center; line-height: 1; }
.md-cd b { font-family: var(--display); font-weight: 800; font-stretch: 70%; font-size: 3rem; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
.md-cd span { font-size: .8rem; color: var(--ink-3); font-weight: 600; margin-top: 2px; }
.md-vs { font-family: var(--display); font-weight: 800; font-stretch: 70%; font-size: 2.4rem; color: var(--ink-3); }
.md-where { font-size: .78rem; font-weight: 600; color: var(--ink-2); background: var(--line-2); padding: 2px 10px; border-radius: 99px; margin-top: 4px; }
.md-kit { display: flex; align-items: center; gap: 4px; font-size: .74rem; color: var(--ink-3); margin-top: 2px; }
.md-kit .mshirt { margin: 0; }
.md .meta { padding: 0 16px 12px; }
.md-act { padding: 4px 16px 16px; display: flex; justify-content: center; }
@media (max-width: 640px) { .md-crest { width: 52px; height: 52px; } .md-name { font-size: .95rem; } .md-cd b { font-size: 2.5rem; } .md-mid { min-width: 76px; } .md-act .btn { width: 100%; } }
/* racha */
.rs { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 6px; scroll-snap-type: x proximity; scrollbar-width: thin; }
.rs-it { flex: none; width: 92px; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 6px 8px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel); cursor: pointer; scroll-snap-align: end; color: var(--ink); font: inherit; }
.rs-it:hover { border-color: var(--accent); }
.rs-dot { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; color: #fff; font: 800 1.1rem var(--display); font-stretch: 80%; }
.rs-dot.V { background: var(--z-ok); } .rs-dot.E { background: var(--z-warn); } .rs-dot.D { background: var(--z-bad); }
.rs-it b { font-family: var(--display); font-stretch: 75%; font-weight: 760; font-size: 1.15rem; font-variant-numeric: tabular-nums; }
.rs-r { font-size: .72rem; color: var(--ink-2); max-width: 82px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rs-streak { margin: -6px 0 10px; font-size: .86rem; font-weight: 600; color: var(--accent); }
/* gráficos */
.chart .vlast, .chart .xlast { fill: var(--ink); font-weight: 700; }
.chart .zlbl { font-size: 10px; font-weight: 600; opacity: .9; }
.chart .dot.last { stroke-width: 3; }
.chart .vbubble { fill: var(--ink); }
.chart .vbubble-t { fill: var(--panel); font-weight: 700; font-size: 12px; }
/* vacíos */
.emptybox { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; padding: 28px 16px; }
.emptybox.small { padding: 14px 10px; }
.emptybox .eb-ic { width: 76px; height: 76px; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--accent) 12%, transparent); color: var(--accent); margin-bottom: 4px; }
.emptybox.small .eb-ic { width: 52px; height: 52px; }
.emptybox .eb-ic svg { width: 46px; height: 46px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.emptybox.small .eb-ic svg { width: 30px; height: 30px; }
.emptybox .eb-t { font-weight: 700; font-size: 1.02rem; }
.emptybox.small .eb-t { font-size: .92rem; }
.emptybox .eb-s { color: var(--ink-3); font-size: .88rem; max-width: 46ch; }
.emptybox .btn { margin-top: 8px; }
`));
})();

/* ==F18-END== */
