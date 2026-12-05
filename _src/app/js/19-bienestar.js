/* ==WELL10-START== */

/* ================= bienestar: los jugadores responden desde su móvil y se pega desde WhatsApp ================= */
const WL = (es, en) => LANG === 'en' ? en : es;
/* ---- recepción automática: los jugadores envían a un buzón en Firebase y la app lo recoge ---- */
const NUBE = window.NUBE_CFG || { apiKey: '', projectId: '' };
const nubeOn = () => !!(NUBE.apiKey && NUBE.projectId);
function nubeKeys() { try { const k = ((store.cache.config.get('main') || {}).nube) || null; return k && k.w && k.r ? k : null; } catch (_) { return null; } }
const nubeFS = () => `https://firestore.googleapis.com/v1/projects/${NUBE.projectId}/databases/(default)/documents`;
const nubeB64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const nubeRnd = n => nubeB64u(crypto.getRandomValues(new Uint8Array(n)));
async function nubeSha(s) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); return btoa(String.fromCharCode(...d)); }
async function nubeAuth(force) {
  let a = null; try { a = JSON.parse(localStorage.getItem('myteam-nube-auth') || 'null'); } catch (_) {}
  if (a && !force && a.exp > Date.now() + 60000) return a;
  const keep = x => { try { localStorage.setItem('myteam-nube-auth', JSON.stringify(x)); } catch (_) {} return x; };
  if (a && a.rt) {
    const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + NUBE.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.rt) });
    if (r.ok) { const j = await r.json(); return keep({ uid: j.user_id, tok: j.id_token, rt: j.refresh_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 }); }
  }
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + NUBE.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
  if (!r.ok) { let m = ''; try { m = ((await r.json()).error || {}).message || ''; } catch (_) {} throw new Error('auth ' + r.status + ' ' + m); }
  const j = await r.json(); return keep({ uid: j.localId, tok: j.idToken, rt: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 });
}
async function nubeReq(path, opts = {}, retry = true) {
  const a = await nubeAuth();
  const fresh = !opts.method || opts.method === 'GET' ? (path.includes('?') ? '&' : '?') + 'quotaUser=t' + Date.now() : ''; // nunca una respuesta guardada
  const r = await fetch(nubeFS() + path + fresh, { ...opts, cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.tok } });
  if (r.status === 401 && retry) { await nubeAuth(true); return nubeReq(path, opts, false); }
  return r;
}
async function nubeEnable() {
  const w = nubeRnd(16), r = nubeRnd(24), a = await nubeAuth();
  const res = await nubeReq('/llaves?documentId=' + w, { method: 'POST', body: JSON.stringify({ fields: { rh: { stringValue: await nubeSha(r) }, lectores: { mapValue: { fields: { [a.uid]: { booleanValue: true } } } } } }) });
  if (!res.ok) { let m = ''; try { const j = await res.json(); m = ((Array.isArray(j) ? j[0] : j).error || {}).message || ''; } catch (_) {} throw new Error('llave ' + res.status + ' ' + m); }
  const c = { ...(store.cache.config.get('main') || {}) };
  await writeDoc('config', 'main', { ...c, nube: { w, r } });
}
// otro móvil u otro navegador del entrenador: se da de alta como lector con la clave guardada en la copia
async function nubeClaim(k) {
  const a = await nubeAuth();
  const q = 'updateMask.fieldPaths=r&updateMask.fieldPaths=' + encodeURIComponent('lectores.`' + a.uid + '`');
  const res = await nubeReq('/llaves/' + k.w + '?' + q, { method: 'PATCH', body: JSON.stringify({ fields: { r: { stringValue: k.r }, lectores: { mapValue: { fields: { [a.uid]: { booleanValue: true } } } } } }) });
  if (res.ok) return;
  // la llave del buzón no está en Firebase (p. ej. tras pasar el equipo de otra app o de otro proyecto): se vuelve a crear
  // con la MISMA clave, así el enlace que ya tienen los jugadores sigue valiendo
  const re = await nubeReq('/llaves?documentId=' + k.w, { method: 'POST', body: JSON.stringify({ fields: { rh: { stringValue: await nubeSha(k.r) }, lectores: { mapValue: { fields: { [a.uid]: { booleanValue: true } } } } } }) });
  if (re.ok) return;
  let m = ''; try { const j = await res.json(); m = ((Array.isArray(j) ? j[0] : j).error || {}).message || ''; } catch (_) {}
  throw new Error('claim ' + res.status + '/' + re.status + (m ? ' ' + m : ''));
}
let nubeCache = null;
async function nubeList(k) {
  let r = await nubeReq('/buzon/' + k.w + '/r?pageSize=500');
  if (r.status === 403) { await nubeClaim(k); r = await nubeReq('/buzon/' + k.w + '/r?pageSize=500'); }
  if (!r.ok) { let m = ''; try { const j = await r.json(); m = ((Array.isArray(j) ? j[0] : j).error || {}).message || ''; } catch (_) {} throw new Error('list ' + r.status + (m ? ' ' + m : '')); }
  const j = await r.json();
  const docs = (j.documents || []).map(d => {
    const f = d.fields || {}, id = d.name.split('/').pop();
    return { id, m: (f.m && f.m.stringValue) || '', c: (f.c && f.c.stringValue) || '', t: (f.t && f.t.timestampValue) || '' };
  }).sort((a, b) => a.t < b.t ? -1 : 1);
  // borra lo que tenga más de 3 semanas: en el buzón solo hace falta lo reciente
  const lim = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  docs.filter(d => (d.id.split('-')[1] || '99999999') < lim).forEach(d => { nubeReq('/buzon/' + k.w + '/r/' + d.id, { method: 'DELETE' }).catch(() => {}); });
  nubeCache = { w: k.w, at: Date.now(), docs };
  return docs;
}
// explica en claro por qué no se pudo conectar con Firebase
function nubeExplain(err, where) {
  const m = String((err && err.message) || err || '');
  let t;
  if (/OPERATION_NOT_ALLOWED|ADMIN_ONLY_OPERATION/i.test(m)) t = WL('Falta activar el acceso «Anónimo» en Firebase: Seguridad → Authentication → Método de acceso → Anónimo → Habilitar → Guardar.', 'Anonymous sign-in is not enabled in Firebase (Authentication → Sign-in method → Anonymous).');
  else if (/CONFIGURATION_NOT_FOUND/i.test(m)) t = WL('Authentication no está iniciado en Firebase: Seguridad → Authentication → pulsa «Comenzar» y activa «Anónimo».', 'Authentication is not set up in Firebase: open Authentication, press Get started and enable Anonymous.');
  else if (/API_KEY|API key|referer|blocked|PERMISSION_DENIED.*identitytoolkit/i.test(m) || /^auth 403/.test(m)) t = WL('La clave de Firebase no tiene permiso para iniciar sesión. Mándale a Claude una captura de este aviso.', 'The Firebase key is not allowed to sign in. Send a screenshot of this message.');
  else if (/^llave 403|insufficient permissions|PERMISSION_DENIED/i.test(m)) t = WL('Firebase ha rechazado el permiso: revisa que las reglas de Firestore estén publicadas (Firestore → Reglas → pegar las reglas → Publicar).', 'Firebase denied permission: check the Firestore rules are published.');
  else if (/^llave 404|NOT_FOUND|database.*does not exist/i.test(m)) t = WL('No se encuentra la base de datos: revisa que Firestore esté creado en Firebase.', 'Database not found: check Firestore is created.');
  else if (/Failed to fetch|NetworkError|Load failed/i.test(m)) t = WL('No hay conexión con Firebase. Comprueba que tienes internet y vuelve a probar.', 'Cannot reach Firebase. Check your internet connection.');
  else t = WL('No se pudo activar.', 'Could not turn it on.');
  toast(t, true);
  if (where) { const old = where.querySelector('.nube-err'); if (old) old.remove(); where.append(h('div', { class: 'nube-err', style: 'margin-top:8px;font-size:.85rem;color:var(--z-bad);overflow-wrap:anywhere' }, t, h('br'), h('small', { style: 'color:var(--ink-3)' }, WL('Detalle: ', 'Detail: ') + m.slice(0, 160)))); }
}
const nubeYmd = serial => isoOf(serial).replace(/-/g, '');
function wellBaseUrl() {
  const page = 'myteam/bienestar.html';
  if (/github\.io$/i.test(location.hostname)) return location.origin + '/' + page;
  return 'https://garciaperezeduardo2001-creator.github.io/' + page;
}
// antes de compartir el enlace: si este equipo aún no recibe solo, se ofrece activarlo (si no, el enlace es solo de WhatsApp)
async function wellEnsureCloud() {
  if (!nubeOn() || nubeKeys() || !canEdit() || store.fromSnap) return true;
  if (!confirm(WL(`«${(MODEL && MODEL.cfg.team) || ''}» todavía no recibe las respuestas solas: con este enlace los jugadores tendrían que mandarlas por WhatsApp.\n\n¿Activar ahora la recepción automática y compartir el enlace bueno?`, `This team does not receive answers automatically yet: with this link players would have to send them on WhatsApp.\n\nTurn on automatic receiving now and share the right link?`))) return true;
  try { await nubeEnable(); await new Promise(r => setTimeout(r, 300)); toast(WL('Recepción automática activada', 'Automatic receiving on')); return true; }
  catch (err) { console.error(err); nubeExplain(err); return false; }
}
function wellPhone() { try { return localStorage.getItem('myteam-wellphone') || ''; } catch (_) { return ''; } }
function wellLink(M) {
  const players = M.players.filter(p => p.estado !== 'Baja');
  const clean = s => String(s ?? '').replace(/[\t\n]/g, ' ').trim();
  const col = (teamMeta().color || DEFAULT_COLOR);
  const txt = ['MT1', clean(M.cfg.team), col, wellPhone().replace(/\D/g, ''),
    ...players.map(p => [p.id, p.dorsal ?? '', clean(p.name)].join('\t'))].join('\n');
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(txt))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const k = nubeOn() && nubeKeys();
  return wellBaseUrl() + '#d=' + b64 + (k ? '&k=' + k.w : '');
}
// bienestar: [MT p04 3-4-2-5 07/11/26] · RPE: [MT p04 R7 07/11/26]
const WELL_RX = /\[MT\s+(p\d+)\s+(?:([1-7])-([1-7])-([1-7])-([1-7])|R(\d{1,2}(?:[.,]5)?))(?:\s+(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?)?\s*\]/g;
function wellParse(text, refSerial) {
  const out = { well: {}, rpe: {} };
  const refY = sdate(refSerial).getUTCFullYear();
  for (const m of String(text || '').matchAll(WELL_RX)) {
    let serial = null;
    if (m[7]) { let y = m[9] ? +m[9] : refY; if (y < 100) y += 2000; serial = serialOf(`${y}-${pad2(+m[8])}-${pad2(+m[7])}`); }
    // si un jugador manda varios, cuenta el último
    if (m[6] != null) { const v = +m[6].replace(',', '.'); if (v >= 0 && v <= 10) out.rpe[m[1]] = { rpe: v, date: serial }; }
    else out.well[m[1]] = { sueno: +m[2], fatiga: +m[3], estres: +m[4], dolor: +m[5], date: serial };
  }
  return out;
}
function wellAskPanel(M, plist, getDate) {
  const box = h('div', { class: 'info', id: 'wellAsk', 'data-noi18n': '', style: 'margin:0 0 12px;display:none' });
  const show = on => { box.style.display = on ? 'block' : 'none'; };
  const res = h('div', { class: 'sub', style: 'margin-top:8px' });
  const ta = h('textarea', { rows: 4, style: 'width:100%;margin-top:8px;font:inherit;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)',
    placeholder: WL('Pega aquí los mensajes que te han mandado los jugadores (puedes seleccionar varios a la vez en WhatsApp y copiarlos juntos).', 'Paste the messages your players sent you here (you can select several at once in WhatsApp and copy them together).') });
  const otherDays = h('input', { type: 'checkbox', id: 'wa-other' });
  const apply = (text = ta.value, auto = false, cmts = []) => {
    const d = getDate(), got = wellParse(text, d), ids = new Set(plist.map(p => p.id));
    const fw = [], fr = [], old = [], unknown = new Set();
    const take = (pid, x, kind) => {
      if (!ids.has(pid)) { unknown.add(pid); return null; }
      const p = plist.find(y => y.id === pid);
      if (x.date != null && x.date !== d && (auto || !otherDays.checked)) { if (auto) return null; old.push(p.name + ' · ' + kind + ' ' + ddmm(x.date)); return null; }
      return p;
    };
    Object.entries(got.well).forEach(([pid, w]) => {
      const p = take(pid, w, WL('bienestar', 'wellness')); if (!p) return;
      WELL_ITEMS.forEach(([k]) => { const e = document.getElementById('w-' + pid + '-' + k); if (e && !(auto && e.value !== '')) { e.value = w[k]; e.dispatchEvent(new Event('input')); } });
      fw.push(p.name);
    });
    Object.entries(got.rpe).forEach(([pid, r]) => {
      const p = take(pid, r, 'RPE'); if (!p) return;
      const e = document.getElementById('r-' + pid); if (e && !(auto && e.value !== '')) { e.value = String(r.rpe); e.dispatchEvent(new Event('input')); }
      fr.push(p.name);
    });
    const sw = document.getElementById('s-showwell');
    if (fw.length && sw && !sw.checked) { sw.checked = true; sw.dispatchEvent(new Event('change')); }
    const avail = plist.filter(p => p.estado !== 'Baja' && !injuredOn(M, p.name, d));
    const miss = list => avail.filter(p => !list.includes(p.name)).map(p => p.name);
    const n = fw.length + fr.length + old.length + unknown.size;
    const pl = k => k === 1 ? WL(' jugador', ' player') : WL(' jugadores', ' players');
    res.replaceChildren(...[
      !n && auto ? h('div', null, WL('Aún no ha respondido nadie para el ', 'Nobody has answered yet for ') + ddmm(d) + '.') : null,
      !n && !auto ? h('div', { style: 'color:var(--z-bad);font-weight:600' }, WL('No he encontrado respuestas en el texto pegado. Copia los mensajes completos, con la línea que empieza por [MT.', 'No answers found in the pasted text. Copy the full messages, including the line starting with [MT.')) : null,
      fw.length ? h('div', { style: 'color:var(--z-ok);font-weight:700' }, WL('✓ Bienestar de ', '✓ Wellness for ') + fw.length + pl(fw.length) + ': ' + fw.join(', ') + '.') : null,
      fw.length && miss(fw).length ? h('div', null, WL('Falta el bienestar de: ', 'Wellness missing for: ') + miss(fw).join(', ') + '.') : null,
      fr.length ? h('div', { style: 'color:var(--z-ok);font-weight:700' }, WL('✓ RPE de ', '✓ RPE for ') + fr.length + pl(fr.length) + ': ' + fr.join(', ') + '.') : null,
      fr.length && miss(fr).length ? h('div', null, WL('Falta el RPE de: ', 'RPE missing for: ') + miss(fr).join(', ') + WL('. Si alguien no ha entrenado, elige el motivo en la tabla.', '. If someone did not train, pick the reason in the table.')) : null,
      old.length ? h('div', { style: 'color:var(--z-warn)' }, WL('No usadas por ser de otro día: ', 'Skipped because they are from another day: ') + old.join(', ') + WL('. Marca «Usar también las de otro día» si quieres incluirlas.', '. Tick “Also use other days” to include them.')) : null,
      unknown.size ? h('div', null, unknown.size + WL(' respuesta(s) de jugadores que ya no están en la plantilla.', ' answer(s) from players no longer in the squad.')) : null,
      ...cmts.map(c => h('div', null, '💬 ', h('b', null, c.name + ': '), c.c)),
      remindBtn(avail.filter(p => !fw.includes(p.name) || !fr.includes(p.name)).map(p => p.name), d, n > 0 || auto),
      fw.length || fr.length ? h('div', null, WL('Revisa la tabla y pulsa «Guardar sesión».', 'Check the table and tap “Save session”.')) : null].filter(Boolean));
  };
  // recordatorio solo para los que faltan, con el enlace
  const remindBtn = (names, d, ok) => {
    if (!ok || !names.length) return null;
    const today = d === todaySerial();
    const txt = () => (names.length === 1
      ? WL(`${names[0]}, te falta rellenar el bienestar y el RPE ${today ? 'de hoy' : 'del ' + ddmm(d)} 👇\n`, `${names[0]}, you still need to fill in wellness and RPE ${today ? 'for today' : 'for ' + ddmm(d)} 👇\n`)
      : WL(`${names.join(', ')}: os falta rellenar el bienestar y el RPE ${today ? 'de hoy' : 'del ' + ddmm(d)} 👇\n`, `${names.join(', ')}: you still need to fill in wellness and RPE ${today ? 'for today' : 'for ' + ddmm(d)} 👇\n`)) + wellLink(M);
    return h('div', { class: 'controls', style: 'margin-top:8px' }, h('button', { class: 'btn sm', type: 'button', onclick: async () => {
      const t = txt();
      if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
    } }, WL('🔔 Recordárselo a los que faltan (', '🔔 Remind those missing (') + names.length + ')'));
  };
  const pasteBtn = h('button', { class: 'btn sm', type: 'button', onclick: async () => {
    try { const t = await navigator.clipboard.readText(); if (t) { ta.value = (ta.value ? ta.value + '\n' : '') + t; apply(); return; } } catch (_) {}
    ta.focus(); toast(WL('Mantén pulsado el recuadro y elige «Pegar»', 'Long-press the box and choose “Paste”'));
  } }, WL('Pegar del portapapeles', 'Paste from clipboard'));
  const linkOut = h('input', { type: 'text', readonly: true, style: 'flex:1;min-width:0;font:inherit;font-size:12px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink-2)', 'aria-label': WL('Enlace para los jugadores', 'Link for players') });
  const refreshLink = () => { linkOut.value = wellLink(M); };
  const phone = h('input', { type: 'tel', value: wellPhone(), placeholder: WL('Ej.: 34 600 123 456', 'e.g. 34 600 123 456'), style: 'width:170px', class: 'f', 'aria-label': WL('Tu número de WhatsApp', 'Your WhatsApp number') });
  phone.addEventListener('change', () => { try { localStorage.setItem('myteam-wellphone', phone.value.trim()); } catch (_) {} refreshLink(); });
  const shareText = () => (nubeOn() && nubeKeys()) ? WL(`${M.cfg.team} · Bienestar y RPE 📲\nEntre 15 y 30 min después de cada entreno, rellenad bienestar y RPE (5 toques) y pulsad «Enviar al entrenador» desde este enlace 👇\n`, `${M.cfg.team} · Wellness & RPE 📲\n15–30 min after every session, fill in wellness and RPE (5 taps) and tap “Send to coach” from this link 👇\n`) + wellLink(M) : WL(`${M.cfg.team} · Bienestar y RPE 📲\nEntre 15 y 30 min después de cada entreno, rellenad bienestar y RPE (5 toques, todo en la misma página) y enviádmelo por WhatsApp desde este enlace 👇\n`, `${M.cfg.team} · Wellness & RPE 📲\n15–30 min after every session, fill in wellness and RPE (5 taps, all on one page) and send it to me on WhatsApp from this link 👇\n`) + wellLink(M);
  const k = nubeOn() ? nubeKeys() : null;
  const header = h('div', { class: 'controls', style: 'justify-content:space-between' }, h('b', null, WL('Bienestar y RPE desde el móvil de cada jugador', "Wellness and RPE from each player's phone")),
    h('button', { class: 'btn sm', type: 'button', onclick: () => show(false) }, WL('Cerrar', 'Close')));
  const step1 = [
    h('div', { style: 'margin-top:8px' }, k ? null : h('b', null, '1. '), k
      ? WL('Comparte este enlace en el grupo del equipo. Es siempre el mismo: lo mandas una vez y lo fijas. Cada jugador elige su nombre la primera vez. Entre 15 y 30 minutos después de entrenar rellena bienestar y RPE (5 toques), pulsa «Enviar al entrenador» y su respuesta aparece aquí sola.',
        'Share this link in the team group. It never changes: send it once and pin it. Each player picks their name the first time. 15–30 minutes after training they fill in wellness and RPE (5 taps), tap “Send to coach” and the answer shows up here by itself.')
      : WL('Comparte este enlace en el grupo del equipo. Es siempre el mismo: lo mandas una vez y lo fijas. Cada jugador elige su nombre la primera vez. Entre 15 y 30 minutos después de entrenar rellena bienestar y RPE en la misma página (5 toques) y te llega todo en un solo mensaje de WhatsApp.',
        'Share this link in the team group. It never changes: send it once and pin it. Each player picks their name the first time. 15–30 minutes after training they fill in wellness and RPE on the same page (5 taps) and it all reaches you in one WhatsApp message.')),
    h('div', { class: 'controls', style: 'margin-top:6px;flex-wrap:wrap' },
      h('label', { class: 'sub', style: 'display:inline-flex;align-items:center;gap:6px' }, k ? WL('Tu WhatsApp (por si a alguien le falla internet)', 'Your WhatsApp (in case someone has no internet)') : WL('Tu WhatsApp (para que te llegue a ti, no al grupo)', 'Your WhatsApp (so it reaches you, not the group)'), phone)),
    h('div', { class: 'controls', style: 'margin-top:6px;flex-wrap:nowrap' }, linkOut),
    h('div', { class: 'controls', style: 'margin-top:6px;flex-wrap:wrap' },
      h('button', { class: 'btn sm primary', type: 'button', onclick: async () => {
        if (!(await wellEnsureCloud())) return;
        const t = shareText();
        if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
        window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
      } }, WL('Enviar al grupo', 'Send to the group')),
      h('button', { class: 'btn sm', type: 'button', onclick: async () => { if (!(await wellEnsureCloud())) return; try { await navigator.clipboard.writeText(wellLink(M)); toast(WL('Enlace copiado', 'Link copied')); } catch (_) { linkOut.select(); } } }, WL('Copiar enlace', 'Copy link')),
      h('button', { class: 'btn sm', type: 'button', onclick: () => window.open(wellLink(M) + '&qr=1', '_blank', 'noopener') }, WL('QR para el vestuario', 'QR for the dressing room')),
      h('button', { class: 'btn sm', type: 'button', onclick: () => window.open(wellLink(M), '_blank', 'noopener') }, WL('Probarlo', 'Try it'))),
    h('div', { class: 'sub', style: 'margin-top:4px' }, WL('Si fichas o das de baja a alguien, vuelve a compartir el enlace para que aparezca en la lista.', 'If you add or remove players, share the link again so the list is up to date.'))];
  const pasteZone = [
    h('div', { style: 'margin-top:' + (k ? '8px' : '12px') }, k ? null : h('b', null, '2. '), WL('Antes de guardar la sesión, en WhatsApp selecciona sus mensajes (mantén pulsado uno y toca los demás), cópialos y pégalos aquí. Puedes mezclar bienestar y RPE: cada respuesta va a su columna y la carga se calcula sola.',
      'Before saving the session, select their messages in WhatsApp (long-press one and tap the rest), copy them and paste them here. Wellness and RPE can be mixed: each answer goes to its column and the load is calculated automatically.')),
    ta,
    h('div', { class: 'controls', style: 'margin-top:6px;flex-wrap:wrap' },
      pasteBtn, h('button', { class: 'btn sm primary', type: 'button', onclick: () => apply() }, WL('Rellenar la tabla', 'Fill the table')),
      h('label', { class: 'sub', style: 'display:inline-flex;align-items:center;gap:6px' }, otherDays, WL('Usar también las de otro día', 'Also use other days')))];
  const btnLabel = n => k ? (n ? WL('📲 Respuestas · ', '📲 Answers · ') + n : WL('📲 Respuestas', '📲 Answers')) : WL('📲 Que lo rellenen ellos', '📲 Let players fill it in');
  const btn = h('button', { class: 'btn sm', type: 'button', 'data-noi18n': '', onclick: () => { const on = box.style.display === 'none'; show(on); if (on) { refreshLink(); box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); if (k) sync(true); } } }, btnLabel(0));
  const cloudSt = h('div', { class: 'sub', style: 'margin-top:6px' });
  const cloudHelp = h('div', { class: 'sub', style: 'margin-top:6px' });
  let busy = false;
  const sync = async manual => {
    if (!k || busy) return; busy = true;
    cloudSt.textContent = WL('Buscando respuestas…', 'Checking for answers…');
    try {
      const fresh = nubeCache && nubeCache.w === k.w && Date.now() - nubeCache.at < 30000;
      const docs = !manual && fresh ? nubeCache.docs : await nubeList(k);
      const d = getDate(), ymd = nubeYmd(d), names = new Map(plist.map(p => [p.id, p.name]));
      const day = docs.filter(x => x.id.endsWith('-' + ymd));
      const cmts = day.filter(x => x.c).map(x => ({ name: names.get(x.id.split('-')[0]) || '?', c: x.c }));
      apply(day.map(x => x.m).join('\n'), true, cmts);
      const t = new Date(), hm = pad2(t.getHours()) + ':' + pad2(t.getMinutes());
      cloudSt.textContent = WL(`Comprobado a las ${hm} · ${day.length} de ${plist.filter(p => p.estado !== 'Baja').length} han respondido para el ${ddmm(d)}.`, `Checked at ${hm} · ${day.length} of ${plist.filter(p => p.estado !== 'Baja').length} answered for ${ddmm(d)}.`);
      // respuestas de otros días (por ejemplo, si estás registrando otra fecha): un toque y se cambia la fecha
      const other = new Map(); docs.forEach(x => { const y = x.id.split('-')[1] || ''; if (/^\d{8}$/.test(y) && y !== ymd) other.set(y, (other.get(y) || 0) + 1); });
      const recent = [...other].sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 4);
      const toIso = y => y.slice(0, 4) + '-' + y.slice(4, 6) + '-' + y.slice(6, 8);
      cloudHelp.replaceChildren(h('div', { style: 'opacity:.8' }, WL(`Buzón ${k.w.slice(0, 6)} · ${docs.length} respuesta${docs.length === 1 ? '' : 's'} guardada${docs.length === 1 ? '' : 's'} en total.`, `Inbox ${k.w.slice(0, 6)} · ${docs.length} answer${docs.length === 1 ? '' : 's'} stored in total.`)));
      // respuestas que llegaron otro día (p. ej., los jugadores contestaron al día siguiente): se pueden meter en esta sesión
      const dS = ddmm(d) + '/' + String(sdate(d).getUTCFullYear()).slice(2);
      const useHere = y => {
        const list = docs.filter(x => x.id.endsWith('-' + y));
        const txt = list.map(x => String(x.m).replace(/\d{2}\/\d{2}\/\d{2}\]/g, dS + ']')).join('\n');
        apply(txt, false, list.filter(x => x.c).map(x => ({ name: names.get(x.id.split('-')[0]) || '?', c: x.c })));
        toast(WL(`${list.length} respuesta${list.length === 1 ? '' : 's'} del ${y.slice(6, 8)}/${y.slice(4, 6)} añadida${list.length === 1 ? '' : 's'} a la sesión del ${ddmm(d)}. Revisa y pulsa «Guardar sesión».`, `${list.length} answer${list.length === 1 ? '' : 's'} from ${y.slice(6, 8)}/${y.slice(4, 6)} added to the ${ddmm(d)} session. Review and tap “Save session”.`));
      };
      const goDay = y => { const di = document.getElementById('s-date'); if (di) { di.value = toIso(y); di.dispatchEvent(new Event('input', { bubbles: true })); di.dispatchEvent(new Event('change', { bubbles: true })); } };
      if (recent.length) cloudHelp.append(h('div', { style: 'margin-top:6px' }, WL('Respuestas de otros días:', 'Answers from other days:')),
        ...recent.map(([y, n]) => h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px' },
          h('b', { style: 'min-width:92px' }, y.slice(6, 8) + '/' + y.slice(4, 6) + ' · ' + n),
          h('button', { class: 'btn sm primary', type: 'button', onclick: () => useHere(y) }, WL('Usar en la sesión del ', 'Use in the session of ') + ddmm(d)),
          h('button', { class: 'btn sm', type: 'button', onclick: () => goDay(y) }, WL('Ir a ese día', 'Go to that day')))));
      const mine = k.w;
      try { const kn = JSON.parse(localStorage.getItem('mt-nube-known') || '[]').filter(x => x && x.w !== k.w); kn.unshift({ w: k.w, r: k.r, team: (MODEL && MODEL.cfg.team) || '', app: location.pathname }); localStorage.setItem('mt-nube-known', JSON.stringify(kn.slice(0, 12))); } catch (_) {}
      // ¿están llegando al buzón de otro de tus equipos? (pasa si el enlace del grupo es el de otro equipo)
      if (!day.length) {
        (async () => {
          const found = [], cands = [];
          for (const t of (typeof teamList === 'function' ? teamList() : [])) {
            if (t.id === store.team) continue;
            try { const D = await fetchTeamDocs(t.id), kk = D && D.config && D.config.nube; if (kk && kk.w && kk.r) cands.push({ t, kk }); } catch (e) { console.error(e); }
          }
          // buzones de la otra app (Vestuario / My Team) o de un equipo borrado en este mismo móvil
          let known = []; try { known = JSON.parse(localStorage.getItem('mt-nube-known') || '[]'); } catch (_) {}
          known.forEach(x => { if (x && x.w && x.r && !cands.some(c => c.kk.w === x.w)) cands.push({ t: { id: null, name: x.team + (x.app && x.app !== location.pathname ? WL(' (en la otra app)', ' (in the other app)') : '') }, kk: { w: x.w, r: x.r } }); });
          for (const { t, kk } of cands) {
            try {
              if (kk.w === mine) continue;
              let r = await nubeReq('/buzon/' + kk.w + '/r?pageSize=500');
              if (r.status === 403) { await nubeClaim(kk); r = await nubeReq('/buzon/' + kk.w + '/r?pageSize=500'); }
              if (!r.ok) continue;
              const n = ((await r.json()).documents || []).filter(x => x.name.endsWith('-' + ymd)).length;
              if (n) found.push({ t, n });
            } catch (e) { console.error(e); }
          }
          if (!found.length || !cloudHelp.isConnected) return;
          cloudHelp.append(...found.map(({ t, n }) => h('div', { style: 'margin-top:8px;padding:8px 10px;border-radius:8px;background:color-mix(in srgb, var(--z-warn) 14%, var(--panel))' },
            WL(`Hay ${n} respuesta${n === 1 ? '' : 's'} del ${ddmm(d)} en el buzón de «${t.name}». El enlace que están usando es el de ese equipo: ábrelo allí, o envía a este grupo el de «Enlace para los jugadores» de aquí abajo.`,
              `There ${n === 1 ? 'is' : 'are'} ${n} answer${n === 1 ? '' : 's'} for ${ddmm(d)} in the inbox of “${t.name}”. They are using that team's link: open it there, or send this group the one under “Link for players” below.`),
            typeof openTeam === 'function' && t.id ? h('div', null, h('button', { class: 'btn sm', type: 'button', style: 'margin-top:6px', onclick: () => openTeam(t) }, WL('Ir a «', 'Go to “') + t.name + WL('»', '”'))) : null)));
        })();
      }
      if (!docs.length) cloudHelp.append(h('div', { style: 'margin-top:4px;padding:8px 10px;border-radius:8px;background:color-mix(in srgb, var(--z-warn) 12%, var(--panel))' },
        WL('Todavía no ha llegado ninguna respuesta. Si en el enlace de los jugadores pone «Enviar por WhatsApp» en vez de «Enviar al entrenador», tienen un enlace antiguo (de antes de activar la recepción automática): mándales el de «Enlace para los jugadores», aquí abajo.',
          'No answers have arrived yet. If players see “Send via WhatsApp” instead of “Send to coach”, they have an old link (from before automatic receiving was turned on): send them the one under “Link for players” below.')));
      btn.textContent = btnLabel(day.length);
      if (day.length && !manual) show(true);
    } catch (e) {
      console.error(e);
      const em = String((e && e.message) || e);
      cloudSt.textContent = /list 403|claim 403|claim 400/.test(em)
        ? WL('Firebase no deja leer el buzón. Revisa que las reglas de Firestore estén publicadas (Firestore → Reglas → pegar → Publicar) y vuelve a intentarlo. Si sigue, mándale a Claude una captura (detalle: ' + em.slice(0, 90) + ').', 'Firebase will not let this device read the inbox. Check the Firestore rules are published and try again.')
        : /Failed to fetch|NetworkError|Load failed/i.test(em) ? WL('No hay conexión. Vuelve a intentarlo o pega los mensajes de WhatsApp.', 'No connection. Try again or paste the WhatsApp messages.')
        : WL('No se pudo comprobar el buzón (' + em.slice(0, 60) + '). Vuelve a intentarlo o pega los mensajes de WhatsApp.', 'Could not check the inbox (' + em.slice(0, 60) + '). Try again or paste the WhatsApp messages.');
      // la llave existe pero este móvil no puede darse de alta (p. ej. el equipo viene de otra app): buzón nuevo
      if (/claim 403\/409/.test(em) && canEdit() && !store.fromSnap) cloudSt.append(h('div', { style: 'margin-top:8px;color:var(--ink)' },
        h('b', null, WL('Solución: crear un buzón nuevo para este equipo', 'Fix: create a new inbox for this team')),
        h('div', { class: 'sub', style: 'margin:2px 0 6px' }, WL('Este móvil no tiene permiso sobre el buzón antiguo (venía de otra app). Se crea uno nuevo y después mandas el enlace nuevo al grupo. Las respuestas que ya estén en el buzón antiguo solo se ven desde la app donde lo activaste (Vestuario).', 'This phone cannot read the old inbox (it came from another app). A new one is created and you send the new link to the group.')),
        h('button', { class: 'btn sm primary', type: 'button', onclick: async e => {
          const b = e.currentTarget; b.disabled = true; b.textContent = WL('Creando…', 'Creating…');
          try {
            const c = { ...(store.cache.config.get('main') || {}) }; delete c.nube; await writeDoc('config', 'main', c);
            await nubeEnable(); toast(WL('Buzón nuevo creado. Ahora pulsa «Enviar al grupo» y pide que usen el enlace nuevo.', 'New inbox created. Now send the new link to the group.'));
            window.__wellOpen = true; window.__wellLinkOpen = true; route();
          } catch (err) { console.error(err); nubeExplain(err, b.parentNode); b.disabled = false; b.textContent = WL('Crear buzón nuevo', 'Create new inbox'); }
        } }, WL('Crear buzón nuevo', 'Create new inbox'))));
    } finally { busy = false; }
  };
  if (k) {
    box.append(header,
      h('div', { style: 'margin-top:8px' }, WL('Las respuestas de los jugadores llegan solas y se colocan en la tabla. Revisa y pulsa «Guardar sesión».', 'Player answers arrive by themselves and fill the table. Check it and tap “Save session”.')),
      h('div', { class: 'controls', style: 'margin-top:6px;flex-wrap:wrap' },
        h('button', { class: 'btn sm primary', type: 'button', onclick: () => sync(true) }, WL('Buscar respuestas nuevas', 'Check for new answers'))),
      cloudSt, cloudHelp, res,
      h('details', { class: 'wa-more' }, h('summary', null, WL('Enlace para los jugadores', 'Link for players')), ...step1),
      h('details', { class: 'wa-more' }, h('summary', null, WL('¿Alguien te lo ha mandado por WhatsApp? Pégalo aquí', 'Someone sent it on WhatsApp? Paste it here')), ...pasteZone),
      canEdit() && !store.fromSnap ? h('details', { class: 'wa-more' }, h('summary', null, WL('Privacidad y desactivar', 'Privacy and turning off')),
        h('div', { class: 'sub', style: 'margin-top:6px' }, WL('Las respuestas se guardan en un servidor de Google en Europa, solo las puede leer este equipo y la app borra las que tienen más de 3 semanas. Lo que ya está en la tabla se queda en la app.', 'Answers are stored on a Google server in Europe, only this team can read them and the app deletes those older than 3 weeks. What is already in the table stays in the app.')),
        h('button', { class: 'btn sm', type: 'button', style: 'margin-top:6px', onclick: async () => {
          const c = { ...(store.cache.config.get('main') || {}) }; delete c.nube; await writeDoc('config', 'main', c);
          toast(WL('Recepción automática desactivada. Vuelve a compartir el enlace.', 'Automatic receiving turned off. Share the link again.')); window.__wellOpen = true; route();
        } }, WL('Dejar de recibirlas automáticamente', 'Stop receiving automatically'))) : null);
    setTimeout(() => { const di = document.getElementById('s-date'); if (di) di.addEventListener('change', () => sync(false)); sync(false); }, 0);
  } else {
    const offer = nubeOn() && canEdit() && !store.fromSnap ? h('div', { class: 'nube-new' },
      h('b', null, WL('Nuevo: que lleguen solas, sin WhatsApp', 'New: answers arrive by themselves, no WhatsApp')),
      h('div', { class: 'sub', style: 'margin:4px 0 8px' }, WL('Los jugadores pulsan «Enviar al entrenador» y sus respuestas aparecen aquí. Se guardan en un servidor de Google en Europa y la app las borra a las 3 semanas. Avisa al equipo (o a las familias si son menores) antes de activarlo. Después, vuelve a compartir el enlace.',
        'Players tap “Send to coach” and their answers show up here. They are stored on a Google server in Europe and the app deletes them after 3 weeks. Tell the team (or the families, for minors) before turning it on. Then share the link again.')),
      h('button', { class: 'btn sm primary', type: 'button', onclick: async e => {
        const b = e.currentTarget; b.disabled = true; b.textContent = WL('Activando…', 'Turning on…');
        try { await nubeEnable(); toast(WL('Activado. Comparte otra vez el enlace con el equipo.', 'Done. Share the link with the team again.')); window.__wellOpen = true; route(); }
        catch (err) { console.error(err); nubeExplain(err, b.parentNode); b.disabled = false; b.textContent = WL('Activar', 'Turn on'); }
      } }, WL('Activar', 'Turn on'))) : null;
    box.append(header, offer, ...step1, ...pasteZone, res);
  }
  ta.addEventListener('paste', () => setTimeout(() => apply(), 0));
  if (window.__wellOpen) { window.__wellOpen = false; setTimeout(() => { show(true); refreshLink(); if (window.__wellLinkOpen) { window.__wellLinkOpen = false; const d = box.querySelector('details.wa-more'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } } }, 0); }
  if (!document.getElementById('nube-css')) document.head.append(h('style', { id: 'nube-css' }, `
#wellAsk details.wa-more { margin-top: 10px; border-top: 1px solid var(--line); padding-top: 8px; }
#wellAsk details.wa-more > summary { cursor: pointer; font-weight: 600; color: var(--ink-2); }
#wellAsk .nube-new { margin: 10px 0 4px; padding: 10px 12px; border-radius: 10px; border: 1px dashed var(--accent); background: color-mix(in srgb, var(--accent) 7%, var(--panel)); }
`));
  return { btn, box };
}

/* ==WELL10-END== */
