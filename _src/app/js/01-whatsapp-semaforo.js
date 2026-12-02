/* ==F16-START== */

/* ================= imágenes para WhatsApp · semáforo de disponibilidad · copias de seguridad ================= */
const XL = (es, en) => LANG === 'en' ? en : es;

/* ---------- utilidades de imagen ---------- */
const SHIRT_PATH = 'M13 4 L3.5 9.5 L7 18 L10.5 16.2 L10.5 37 L29.5 37 L29.5 16.2 L33 18 L36.5 9.5 L27 4 Q23.5 8.6 20 8.6 Q16.5 8.6 13 4 Z';
function imgKit(away) {
  const k = kitEff(away) || { shape: 'shirt', style: 'solid', c1: '#ffffff', c2: '#ffffff', num: 'auto', gk: '#f2c230', gkNum: 'auto' };
  return k;
}
function drawShirt(ctx, cx, cy, size, k, isGK, dorsal) {
  const c1 = isGK ? k.gk : k.c1, c2 = isGK ? k.gk : k.c2, stripes = !isGK && k.style === 'stripes';
  const ink = (isGK ? k.gkNum : k.num) === 'auto' || !(isGK ? k.gkNum : k.num) ? kitInk(c1) : (isGK ? k.gkNum : k.num);
  const s = size / 40, path = new Path2D(SHIRT_PATH);
  ctx.save(); ctx.translate(cx - size / 2, cy - size / 2); ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 6 / s; ctx.shadowOffsetY = 2 / s;
  ctx.fillStyle = c1; ctx.fill(path); ctx.shadowColor = 'transparent';
  if (stripes) { ctx.save(); ctx.clip(path); ctx.fillStyle = c2; for (let x = 8.5; x < 36; x += 9) ctx.fillRect(x, 0, 4.5, 40); ctx.restore(); }
  ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.strokeStyle = kitInk(c1) === '#ffffff' ? 'rgba(255,255,255,.85)' : 'rgba(10,20,15,.85)'; ctx.stroke(path);
  ctx.restore();
  if (dorsal !== '' && dorsal != null) {
    ctx.save(); ctx.font = `800 ${Math.round(size * .36)}px Archivo, system-ui, sans-serif`; try { ctx.fontStretch = 'condensed'; } catch (_) {}
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink;
    if (stripes) { ctx.lineWidth = Math.max(2, size * .05); ctx.strokeStyle = ink === '#ffffff' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.75)'; ctx.strokeText(String(dorsal), cx, cy + size * .1); }
    ctx.fillText(String(dorsal), cx, cy + size * .1); ctx.restore();
  }
}
function fitText(ctx, t, maxW, font) { ctx.font = font; t = String(t || ''); if (ctx.measureText(t).width <= maxW) return t; while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t + '…'; }
function imgFrame(title, subtitle) {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), col = teamMeta().color || DEFAULT_COLOR;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mixHex(col, '#000000', .45)); g.addColorStop(1, mixHex(col, '#000000', .78));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.035)'; for (let x = 0; x < W; x += 120) ctx.fillRect(x, 0, 60, H);
  return { cv, ctx, W, H, col };
}
async function imgHeader(F, title, lines, rival) {
  const { ctx, W } = F;
  try { await document.fonts.load('800 40px Archivo'); await document.fonts.load('500 20px Archivo'); } catch (_) {}
  const crest = document.querySelector('.crest');
  let x0 = 70;
  if (crest && crest.src) {
    await new Promise(res => { const im = new Image(); im.onload = () => { try { ctx.save(); const r = 22; ctx.beginPath(); ctx.roundRect(70, 64, 104, 104, r); ctx.clip(); ctx.drawImage(im, 70, 64, 104, 104); ctx.restore(); x0 = 200; } catch (_) {} res(); }; im.onerror = res; im.src = crest.src; });
  }
  let xr = W - 70;
  const rsrc = rival && typeof rivalCrest === 'function' ? rivalCrest(rival) : null;
  if (rsrc) await new Promise(res => { const im = new Image(); im.onload = () => { try { ctx.drawImage(im, W - 70 - 104, 64, 104, 104); xr = W - 70 - 124; } catch (_) {} res(); }; im.onerror = res; im.src = rsrc; });
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(fitText(ctx, MODEL.cfg.team, xr - x0, '700 46px Archivo, system-ui, sans-serif'), x0, 112);
  ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = '500 28px Archivo, system-ui, sans-serif';
  ctx.fillText(fitText(ctx, (rsrc ? (rival ? 'vs ' + shortRival(rival) : '') : (teamMeta().cat === 'FS' ? XL('Fútbol sala', 'Futsal') : teamMeta().cat === 'F7' ? XL('Fútbol 7', '7-a-side') : XL('Fútbol', 'Football'))), xr - x0, '500 28px Archivo, system-ui, sans-serif'), x0, 154);
  ctx.fillStyle = '#fff'; ctx.font = '800 104px Archivo, system-ui, sans-serif'; try { ctx.fontStretch = 'condensed'; } catch (_) {}
  ctx.fillText(fitText(ctx, title, W - 140, ctx.font), 70, 300); try { ctx.fontStretch = 'normal'; } catch (_) {}
  let y = 360;
  lines.filter(Boolean).forEach((l, i) => { ctx.fillStyle = i ? 'rgba(255,255,255,.82)' : '#fff'; const f = i ? '500 32px Archivo, system-ui, sans-serif' : '650 42px Archivo, system-ui, sans-serif'; ctx.fillText(fitText(ctx, l, W - 140, f), 70, y); y += i ? 44 : 54; });
  return y;
}
function imgFooter(F) { const { ctx, W, H } = F; ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = '500 24px Archivo, system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(XL('Hecho con My Team', 'Made with My Team'), W - 70, H - 48); ctx.textAlign = 'left'; }
function matchWhen(m, hora) {
  if (m.date == null) return hora ? hora : '';
  const d = sdate(m.date), t = d.toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return t[0].toUpperCase() + t.slice(1) + (hora ? ' · ' + hora : '');
}
function showImage(cv, filename, shareText) {
  const url = cv.toDataURL('image/png');
  const close = () => sh.remove();
  const share = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
    try {
      const blob = await new Promise(r => cv.toBlob(r, 'image/png')), file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: shareText || '' }); return; }
      const dl = await window.claude?.use?.('downloads'); if (dl) { await dl.save({ filename, data: await blob.arrayBuffer() }); toast(XL('Imagen descargada', 'Image downloaded')); }
    } catch (e) { if (!e || (e.name !== 'AbortError' && e.code !== 'declined')) toast(XL('No se pudo compartir la imagen', 'Could not share the image'), true); }
  } }, XL('Compartir', 'Share'));
  const sh = h('div', { class: 'imgsheet', 'data-noi18n': '', onclick: e => { if (e.target === sh) close(); } },
    h('div', { class: 'in', role: 'dialog', 'aria-modal': 'true', 'aria-label': XL('Imagen para compartir', 'Image to share') },
      h('img', { src: url, alt: XL('Vista previa de la imagen', 'Image preview'), style: 'width:100%;height:auto;border-radius:10px;min-height:0;object-fit:contain;max-height:70vh' }),
      h('div', { class: 'bar-actions', style: 'margin:0' }, share, h('button', { class: 'btn', type: 'button', onclick: close }, XL('Cerrar', 'Close')))));
  document.body.append(sh); share.focus();
  addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); removeEventListener('keydown', esc); } });
}

/* ---------- imagen de la convocatoria ---------- */
function citaKey(j) { return 'myteam-cita-' + repName(MODEL.cfg.team) + '-' + j; }
function citaGet(j) { try { return JSON.parse(localStorage.getItem(citaKey(j)) || '{}'); } catch (_) { return {}; } }
function citaSet(j, o) { try { localStorage.setItem(citaKey(j), JSON.stringify(o)); } catch (_) {} }
async function convocaImage(M, j, pids, extra) {
  const m = M.matches.find(x => x.j === j) || { j, rival: '', campo: 'Local' };
  const away = m.campo === 'Visitante', k = imgKit(away);
  const F = imgFrame();
  let y = await imgHeader(F, XL('Convocatoria', 'Squad list'), [
    (away ? XL('en ', 'at ') : XL('vs ', 'vs ')) + (m.rival || XL('Rival', 'Opponent')) + ' · ' + XL('Jornada ', 'Round ') + j,
    matchWhen(m, extra.hora ? XL('a las ', 'kick-off ') + extra.hora : ''),
    [extra.cita ? XL('Cita: ', 'Meet: ') + extra.cita : '', extra.lugar].filter(Boolean).join(' · ')], m.rival);
  const { ctx, W, H } = F;
  // equipación
  y += 6;
  drawShirt(ctx, 98, y + 6, 56, k, false, ''); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '500 30px Archivo, system-ui, sans-serif';
  ctx.fillText(away && kitSaved() && kitSaved().away && kitSaved().away.on ? XL('2ª equipación', 'Away kit') : XL('1ª equipación', 'Home kit'), 140, y + 16);
  y += 70;
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(70, y, W - 140, 2); y += 34;
  // jugadores por líneas, en dos columnas
  const ps = pids.map(id => M.players.find(p => p.id === id)).filter(Boolean);
  const LBL = { POR: XL('Porteros', 'Goalkeepers'), DF: XL('Defensas', 'Defenders'), MC: XL('Centrocampistas', 'Midfielders'), DL: XL('Delanteros', 'Forwards'), '': XL('Otros', 'Others') };
  const items = [];
  ['POR', 'DF', 'MC', 'DL', ''].forEach(L => { const g = ps.filter(p => (p.line || '') === L).sort((a, b) => (a.dorsal ?? 99) - (b.dorsal ?? 99)); if (g.length) { items.push({ h: LBL[L] }); g.forEach(p => items.push({ p })); } });
  const bottom = H - (extra.nota ? 170 : 110), avail = bottom - y;
  // reparto en columnas sin dejar un título suelto al final de la primera
  let cut = Math.ceil(items.length / 2); if (items[cut - 1] && items[cut - 1].h) cut--;
  const cols = [items.slice(0, cut), items.slice(cut)], colW = (W - 140 - 40) / 2;
  const rows = Math.max(cols[0].length, cols[1].length);
  let rowH = 58; if (rows * rowH > avail) rowH = Math.max(36, Math.floor(avail / rows));
  cols.forEach((list, ci) => {
    let yy = y; const x = 70 + ci * (colW + 40);
    list.forEach(it => {
      if (it.h) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = `600 ${Math.round(rowH * .44)}px Archivo, system-ui, sans-serif`; ctx.fillText(it.h, x, yy + rowH * .62); }
      else { drawShirt(ctx, x + rowH * .42, yy + rowH * .48, rowH * .84, k, it.p.pos === 'POR', it.p.dorsal ?? '');
        ctx.fillStyle = '#fff'; const f = `600 ${Math.round(rowH * .56)}px Archivo, system-ui, sans-serif`; ctx.fillText(fitText(ctx, it.p.name + (it.p.ap ? ' ' + it.p.ap : ''), colW - rowH, f), x + rowH * .98, yy + rowH * .66); }
      yy += rowH;
    });
  });
  if (extra.nota) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '500 30px Archivo, system-ui, sans-serif'; ctx.fillText(fitText(ctx, '📝 ' + extra.nota, W - 140, ctx.font), 70, H - 120); }
  imgFooter(F);
  return F.cv;
}
function convocaSharePanel(M, j) {
  const c = citaGet(j);
  const inp = (key, ph, type = 'text') => h('input', { type, value: c[key] || '', placeholder: ph, style: 'width:100%;min-width:0;box-sizing:border-box', 'data-k': key, 'aria-label': ph });
  const hora = inp('hora', XL('Hora del partido', 'Kick-off'), 'time'), cita = inp('cita', XL('Hora de la cita', 'Meeting time'), 'time');
  const lugar = inp('lugar', XL('Lugar (campo)', 'Venue')), nota = inp('nota', XL('Nota: p. ej. traer espinilleras', 'Note: e.g. bring shin pads'));
  const lab = (t, el) => h('label', { class: 'f' }, t, el);
  const go = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
    const pids = $$('input[data-conv]').filter(i => i.checked).map(i => i.dataset.conv);
    if (!pids.length) { toast(XL('Marca al menos un jugador', 'Select at least one player'), true); return; }
    const ex = { hora: hora.value, cita: cita.value, lugar: lugar.value.trim(), nota: nota.value.trim() }; citaSet(j, ex);
    go.disabled = true; try { const m = M.matches.find(x => x.j === j) || {}; showImage(await convocaImage(M, j, pids, ex), `Convocatoria_J${j}.png`, XL(`Convocatoria J${j}`, `Squad list R${j}`) + (m.rival ? ' · ' + m.rival : '')); } catch (e) { console.error(e); toast(XL('No se pudo crear la imagen', 'Could not create the image'), true); } go.disabled = false;
  } }, XL('📲 Crear imagen para WhatsApp', '📲 Create image for WhatsApp'));
  return h('div', { class: 'panel section-gap', 'data-noi18n': '' }, h('h3', null, XL('Imagen de la convocatoria', 'Squad list image')),
    h('div', { class: 'sub', style: 'margin:-6px 0 10px' }, XL('Con los jugadores marcados arriba. La hora, la cita y el lugar se recuerdan para esta jornada.', 'Uses the players ticked above. Time, meeting point and venue are remembered for this round.')),
    h('div', { class: 'formgrid' }, lab(XL('Hora del partido', 'Kick-off'), hora), lab(XL('Cita', 'Meet'), cita), lab(XL('Lugar', 'Venue'), lugar), lab(XL('Nota (opcional)', 'Note (optional)'), nota)),
    h('div', { class: 'bar-actions' }, go));
}

/* ---------- imagen del once ---------- */
async function onceImage(m, home) {
  const M = MODEL, k = imgKit(!home);
  const pl = $$('.pitch .pl').map(e => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), gk: e.classList.contains('gk'),
    dorsal: (() => { const kn = e.querySelector('.kn'); if (kn) return kn.textContent.trim(); const sh = e.querySelector('.shirt'), f = sh && sh.firstChild; return f && f.nodeType === 3 ? f.textContent.trim() : ''; })(), name: (e.querySelector('.nm') || {}).textContent || '' })).filter(o => isFinite(o.x) && isFinite(o.y));
  if (!pl.length) { toast(XL('Este partido no tiene once inicial', 'This match has no starting XI'), true); return; }
  const F = imgFrame(), { ctx, W, H } = F;
  const y0 = await imgHeader(F, XL('Once inicial', 'Starting XI'), [(home ? 'vs ' : XL('en ', 'at ')) + (m.rival || '') + ' · ' + XL('Jornada ', 'Round ') + m.j + (m.played ? ' · ' + scoreText(m) : ''), matchWhen(m, '')], m.rival);
  const bench = M.actas.filter(a => a.j === m.j && !a.tit).map(a => a.name);
  const py = y0 + 4, ph = H - py - (bench.length ? 150 : 100);
  const pw = Math.min(W - 140, Math.round(ph / 1.12)), px = Math.round((W - pw) / 2);
  const fs = isFS();
  // césped
  ctx.save(); ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 18); ctx.clip();
  ctx.fillStyle = fs ? '#2f6db3' : '#2e7d4a'; ctx.fillRect(px, py, pw, ph);
  if (!fs) { ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 10; i += 2) ctx.fillRect(px, py + i * ph / 10, pw, ph / 10); }
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4;
  const m0 = 22, L = px + m0, T = py + m0, R = px + pw - m0, B = py + ph - m0, cw = R - L, ch = B - T;
  ctx.strokeRect(L, T, cw, ch); ctx.beginPath(); ctx.moveTo(L, T + ch / 2); ctx.lineTo(R, T + ch / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(L + cw / 2, T + ch / 2, cw * .13, 0, Math.PI * 2); ctx.stroke();
  const bw = cw * .56, bh = ch * .14, sw = cw * .26, sh = ch * .055;
  [[T, 1], [B, -1]].forEach(([yy, d]) => { ctx.strokeRect(L + (cw - bw) / 2, d > 0 ? yy : yy - bh, bw, bh); ctx.strokeRect(L + (cw - sw) / 2, d > 0 ? yy : yy - sh, sw, sh); });
  ctx.restore();
  // jugadores: si dos quedan muy juntos en vertical, el nombre va al lado en vez de debajo
  const P2 = pl.map(o => ({ ...o, cx: px + pw * o.x / 100, cy: py + ph * o.y / 100 }));
  let dmin = Infinity; P2.forEach((a, i) => P2.slice(i + 1).forEach(b => { if (Math.abs(a.cx - b.cx) < 60) dmin = Math.min(dmin, Math.abs(a.cy - b.cy)); }));
  const size = Math.round(Math.max(52, Math.min(fs ? 100 : 86, dmin / .95)));
  const fsz = Math.round(Math.max(20, Math.min(27, size * .32))), lh = Math.round(fsz * 1.35);
  P2.forEach(o => {
    const crowded = P2.some(b => b !== o && Math.abs(b.cx - o.cx) < size * .7 && b.cy > o.cy && b.cy - o.cy < size * .9 + lh + 6);
    const sy = crowded ? o.cy : o.cy - size * .2;
    drawShirt(ctx, o.cx, sy, size, k, o.gk, o.dorsal);
    ctx.font = `700 ${fsz}px Archivo, system-ui, sans-serif`; try { ctx.fontStretch = 'semi-condensed'; } catch (_) {}
    const t = fitText(ctx, o.name.toUpperCase(), 200, ctx.font); const tw = ctx.measureText(t).width;
    let lx, ly;
    if (!crowded) { lx = o.cx - tw / 2 - 8; ly = sy + size * .44; }
    else { const right = o.cx < px + pw * .62; lx = right ? o.cx + size * .48 : o.cx - size * .48 - tw - 16; ly = sy - lh / 2; }
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.roundRect(lx, ly, tw + 16, lh, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(t, lx + 8, ly + lh / 2 + 1); ctx.textBaseline = 'alphabetic'; try { ctx.fontStretch = 'normal'; } catch (_) {}
  });
  if (bench.length) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '500 28px Archivo, system-ui, sans-serif'; ctx.fillText(fitText(ctx, XL('Suplentes: ', 'Subs: ') + bench.join(', '), W - 140, ctx.font), 70, H - 110); }
  imgFooter(F);
  showImage(F.cv, `Once_J${m.j}.png`, XL('Once inicial J', 'Starting XI R') + m.j + (m.rival ? ' · ' + m.rival : ''));
}

/* ---------- semáforo de disponibilidad ---------- */
function readyOf(M, p, d, wOverride) {
  const cfg = M.cfg, R = []; let k = 'ok';
  const up = (lv, txt) => { R.push({ lv, txt }); if (lv === 'bad') k = 'bad'; else if (lv === 'warn' && k === 'ok') k = 'warn'; };
  const inj = injuredOn(M, p.name, d);
  if (inj) up('bad', XL('Lesionado', 'Injured') + ((inj.zona || inj.tipo) ? ': ' + (inj.zona || inj.tipo) : ''));
  else { const back = M.injuries.filter(x => x.name === p.name && x.alta != null && x.alta <= d && d - x.alta <= 14).sort((a, b) => b.alta - a.alta)[0];
    if (back) up('warn', XL(`Vuelve de lesión (alta ${ddmm(back.alta)})`, `Back from injury (cleared ${ddmm(back.alta)})`)); }
  const w = Math.floor((d - cfg.start) / 7) + 1, pw = M.pw[p.name] || [];
  let x = null; for (let i = Math.min(w, pw.length) - 1; i >= 0; i--) if (pw[i] && pw[i].n > 0 && pw[i].acwr != null) { x = pw[i]; break; }
  if (x && x.zone.k === 'bad') up('bad', `ACWR ${fmt2(x.acwr)}` + XL(' · riesgo alto', ' · high risk'));
  else if (x && x.zone.k === 'warn') up('warn', `ACWR ${fmt2(x.acwr)}` + XL(' · precaución', ' · caution'));
  let w0 = wOverride;
  if (w0 === undefined) { const e = (M.wellBy[p.name] || []).filter(e => e.date === d).slice(-1)[0]; w0 = e ? e.w : null; }
  const hv = w0 ? hooperOf(w0) : null;
  if (hv != null) {
    const hist = (M.wellBy[p.name] || []).filter(e => e.date < d && e.date >= d - 42).map(e => e.h);
    if (hv >= cfg.hooper + 4) up('bad', `Hooper ${hv}`);
    else if (hv >= cfg.hooper) up('warn', `Hooper ${hv}`);
    else if (hist.length >= 5) { const mu = mean(hist), sd = Math.sqrt(mean(hist.map(v => (v - mu) ** 2))); if (hv - mu >= Math.max(3, 1.5 * sd)) up('warn', XL(`Hooper ${hv}, por encima de lo habitual (${fmt0(mu)})`, `Hooper ${hv}, above usual (${fmt0(mu)})`)); }
    WELL_ITEMS.forEach(([key, l]) => { const v = +w0[key]; if (v >= 7) up(key === 'dolor' ? 'bad' : 'warn', `${XL(l, ({ 'Sueño': 'Sleep', 'Fatiga': 'Fatigue', 'Estrés': 'Stress', 'Dolor musc.': 'Soreness' })[l] || l)} ${v}/7`); else if (v >= 6) up('warn', `${XL(l, ({ 'Sueño': 'Sleep', 'Fatiga': 'Fatigue', 'Estrés': 'Stress', 'Dolor musc.': 'Soreness' })[l] || l)} ${v}/7`); });
  }
  return { k, R, hv, well: hv != null };
}
const RD_LBL = () => ({ ok: XL('Listo', 'Ready'), warn: XL('Vigilar', 'Watch'), bad: XL('No disponible', 'Unavailable') });
function readyPanel(M, d, opts = {}) {
  const ps = M.players.filter(p => p.estado !== 'Baja');
  const rs = ps.map(p => ({ p, r: readyOf(M, p, d, opts.wellOf ? opts.wellOf(p) : undefined) }));
  const nWell = rs.filter(x => x.r.well).length;
  const by = k => rs.filter(x => x.r.k === k);
  const CH = { ok: XL('listos', 'ready'), warn: XL('a vigilar', 'to watch'), bad: XL('no disponibles', 'unavailable') };
  const chip = (k, n) => h('span', { class: 'rd-chip ' + k }, h('span', { class: 'rdot ' + k }), n + ' ' + CH[k]);
  const row = x => h('div', { class: 'rd-row' }, h('span', { class: 'rdot ' + x.r.k + (x.r.well ? '' : ' nw') }), h('b', null, x.p.name), h('span', { class: 'sub' }, x.r.R.map(r => r.txt).join(' · ')));
  const greens = by('ok');
  return h('div', { class: 'panel rd-panel' + (opts.compact ? ' compact' : ''), id: opts.id || null, 'data-noi18n': '' },
    h('div', { class: 'controls', style: 'justify-content:space-between;align-items:baseline;margin-bottom:8px' },
      h('h3', { style: 'margin:0' }, XL('Disponibilidad', 'Availability') + ' · ' + (d === todaySerial() ? XL('hoy', 'today') : dow(d) + ' ' + ddmm(d))),
      h('div', { class: 'controls', style: 'gap:6px' }, chip('ok', greens.length), chip('warn', by('warn').length), chip('bad', by('bad').length))),
    nWell ? null : h('div', { class: 'sub', style: 'margin-bottom:8px' }, opts.compact ? XL('Sin bienestar de este día: el semáforo solo tiene en cuenta carga y lesiones.', 'No wellness for this day: only load and injuries are considered.')
      : h('span', null, XL('Aún no hay bienestar de hoy, así que solo cuenta la carga y las lesiones. ', 'No wellness logged today yet, so only load and injuries count. '), h('a', { href: '#registrar' }, XL('Pega las respuestas en Registrar sesión', 'Paste the answers in Log session')))),
    [...by('bad'), ...by('warn')].map(row),
    greens.length ? h('details', { class: 'rd-ok' }, h('summary', null, XL(`Ver los ${greens.length} listos`, `Show the ${greens.length} ready`)), h('div', { class: 'rd-names' }, greens.map(x => h('span', null, h('span', { class: 'rdot ok' + (x.r.well ? '' : ' nw') }), x.p.name)))) : null,
    h('div', { class: 'note' }, XL(`Rojo: lesión, ACWR por encima de ${fmt2(M.cfg.risk)}, Hooper muy alto o dolor 7/7. Ámbar: ACWR en precaución, Hooper desde ${M.cfg.hooper} o por encima de lo habitual en el jugador, algún ítem en 6–7 o alta de lesión en los últimos 14 días. Círculo vacío: sin bienestar ese día.`,
      `Red: injury, ACWR above ${fmt2(M.cfg.risk)}, very high Hooper or soreness 7/7. Amber: ACWR in caution, Hooper from ${M.cfg.hooper} or above the player's usual, any item at 6–7, or cleared from injury in the last 14 days. Hollow circle: no wellness that day.`)));
}
function readyRegistrar() {
  const M = MODEL; if (!M) return;
  const dIn = document.getElementById('s-date'); if (!dIn) return;
  const d = dIn.value ? serialOf(dIn.value) : todaySerial();
  const wellOf = p => { const o = {}; let all = true; WELL_ITEMS.forEach(([k]) => { const e = document.getElementById('w-' + p.id + '-' + k); const v = e && e.value !== '' ? +e.value : null; if (v == null) all = false; o[k] = v; }); return all ? o : null; };
  M.players.forEach(p => {
    const rin = document.getElementById('r-' + p.id); if (!rin) return;
    const r = readyOf(M, p, d, wellOf(p));
    let dot = document.getElementById('rd-' + p.id);
    if (!dot) {
      const host = rin.closest('.rc-card') ? rin.closest('.rc-card').querySelector('.rc-name') : rin.closest('tr') && rin.closest('tr').cells[0];
      if (!host) return; dot = h('span', { id: 'rd-' + p.id, class: 'rdot', role: 'img' }); host.prepend(dot);
    }
    dot.className = 'rdot ' + r.k + (r.well ? '' : ' nw');
    const t = RD_LBL()[r.k] + (r.R.length ? ': ' + r.R.map(x => x.txt).join(' · ') : '');
    dot.title = t; dot.setAttribute('aria-label', t);
  });
  const tw = document.getElementById('r-' + (M.players.find(p => document.getElementById('r-' + p.id)) || {}).id);
  if (!tw) return;
  const anchor = tw.closest('.mc-list') || tw.closest('.tablewrap'); if (!anchor) return;

}
let rdT = 0;
document.addEventListener('input', e => { const id = (e.target && e.target.id) || ''; if (/^w-p\d+-/.test(id) || id === 's-date') { clearTimeout(rdT); rdT = setTimeout(readyRegistrar, 150); } }, true);
document.addEventListener('change', e => { if (e.target && e.target.id === 's-date') { clearTimeout(rdT); rdT = setTimeout(readyRegistrar, 150); } }, true);

/* ---------- copias de seguridad ---------- */
function backupDays() { const at = lsGet('myteam-backup-at'); return at ? Math.floor((Date.now() - Date.parse(at)) / 864e5) : null; }
async function shareBackup(btn) {
  const t0 = btn ? btn.textContent : '';
  try {
    if (btn) { btn.disabled = true; btn.textContent = XL('Preparando…', 'Preparing…'); }
    const data = JSON.stringify(await allTeamsBackup());
    const d = new Date(), stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
    const name = (window.__MYTEAM ? 'MyTeam' : 'Vestuario') + `_copia_${stamp}.txt`;
    const file = new File([data], name, { type: 'text/plain' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name, text: XL('Copia de seguridad de My Team', 'My Team backup') });
    } else {
      const dl = await window.claude?.use?.('downloads'); if (!dl) throw new Error('nodl');
      await dl.save({ filename: name.replace(/\.txt$/, '.json'), data });
    }
    lsSet('myteam-backup-at', d.toISOString()); lsSet('myteam-backup-snooze', '');
    toast(XL('Copia de seguridad guardada', 'Backup saved')); if (!UI.editing) route();
  } catch (e) { if (!e || (e.name !== 'AbortError' && e.code !== 'declined')) { console.error(e); toast(XL('No se pudo crear la copia', 'Could not create the backup'), true); } }
  if (btn) { btn.disabled = false; btn.textContent = t0; }
}
function backupReminder(M) {
  if (!IS_APP || store.fromSnap || !canEdit()) return null;
  const days = backupDays(), snooze = +(lsGet('myteam-backup-snooze') || 0);
  if (Date.now() < snooze) return null;
  if (days != null && days < 7) return null;
  if (days == null && M.sessions.length + M.played.length < 3) return null;
  const btn = h('button', { class: 'btn sm primary', type: 'button', onclick: e => shareBackup(e.currentTarget) }, XL('Guardar copia ahora', 'Save a backup now'));
  return h('div', { class: 'warnbox section-gap', 'data-noi18n': '', style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px' },
    h('span', { style: 'flex:1 1 240px' }, days == null ? XL('Aún no has guardado ninguna copia. Tus datos están solo en este móvil: guárdala en Drive o envíatela por WhatsApp.', 'You haven\'t saved a backup yet. Your data lives only on this phone: save it to Drive or send it to yourself on WhatsApp.')
      : XL(`Hace ${days} días que no guardas una copia de seguridad.`, `It's been ${days} days since your last backup.`)),
    btn, h('button', { class: 'btn sm', type: 'button', onclick: () => { lsSet('myteam-backup-snooze', String(Date.now() + 2 * 864e5)); route(); } }, XL('Más tarde', 'Later')));
}

/* ---------- enganches en las vistas ---------- */
(function hookViews() {
  const res = VIEWS.resumen;
  VIEWS.resumen = function (main) {
    res(main);
    const M = MODEL; if (!M) return;
    // sin cabecera de «Resumen de temporada» ni panel de disponibilidad: solo el aviso de copia, si toca
    const head = main.querySelector('.view-head'), rem = backupReminder(M);
    if (head) head.remove();
    if (rem) main.prepend(rem);
  };
  const reg = VIEWS.registrar;
  VIEWS.registrar = function (main) { reg(main); setTimeout(readyRegistrar, 0); setTimeout(readyRegistrar, 120); };
})();
(function css() {
  document.head.append(h('style', { id: 'f16-css' }, `
.rdot { display: inline-block; width: 11px; height: 11px; border-radius: 50%; margin-right: 7px; vertical-align: -1px; flex: none; background: var(--ink-3); }
.rdot.ok { background: var(--z-ok); } .rdot.warn { background: var(--z-warn); } .rdot.bad { background: var(--z-bad); }
.rdot.nw { background: transparent !important; box-shadow: inset 0 0 0 2.5px currentColor; }
.rdot.ok.nw { color: var(--z-ok); } .rdot.warn.nw { color: var(--z-warn); } .rdot.bad.nw { color: var(--z-bad); }
.rd-chip { display: inline-flex; align-items: center; font-size: .82rem; font-weight: 600; padding: 3px 10px 3px 8px; border-radius: 99px; background: var(--line-2); }
.rd-chip .rdot { margin-right: 6px; }
.rd-row { display: flex; align-items: baseline; gap: 4px 8px; flex-wrap: wrap; padding: 7px 0; border-top: 1px solid var(--line-2); }
.rd-row .sub { flex: 1 1 200px; }
.rd-ok { margin-top: 6px; } .rd-ok summary { cursor: pointer; color: var(--accent); font-weight: 600; font-size: .88rem; padding: 4px 0; }
.rd-names { display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 6px 0 2px; font-size: .9rem; }
.rd-panel { margin-bottom: 14px; }
.imgsheet { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; padding: 16px; }
.imgsheet .in { background: var(--panel); border-radius: 16px; padding: 14px; max-width: 520px; width: 100%; max-height: 92vh; display: flex; flex-direction: column; gap: 12px; }
.rd-panel.compact .note { display: none; }
`));
})();

/* ==F16-END== */
