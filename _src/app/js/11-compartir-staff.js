/* ==F29-START== */

/* ================= compartir con el cuerpo técnico: copia cifrada en Firebase que se actualiza sola ================= */
const SH = (es, en) => LANG === 'en' ? en : es;
function staffCfg() { try { const s0 = (store.cache.config.get('main') || {}).staff; return s0 && s0.id && s0.k ? s0 : null; } catch (_) { return null; } }
const staffLink = s0 => location.origin + location.pathname.replace(/[^/]*$/, '') + '?ver=' + s0.id + '#k=' + s0.k;
function u8b64(u) { let s0 = ''; for (let i = 0; i < u.length; i += 0x8000) s0 += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s0); }
const b64u8 = s0 => { const bin = atob(s0.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
function staffDocs() {
  const D = JSON.parse(JSON.stringify(currentDocs()));
  if (D.config) { delete D.config.nube; delete D.config.staff; }       // nunca se comparten las claves del buzón ni del enlace
  const meta = { ...teamMeta(), name: (D.config && D.config.team) || teamMeta().name };
  const docs = { ...clean(D), meta };
  return { at: new Date().toISOString(), docs, teams: [{ id: 'main', docs }] };
}
let staffBusy = false, staffLast = null, staffErr = null;
async function staffUpload(force) {
  const s0 = staffCfg(); if (!s0 || !nubeOn() || store.fromSnap || staffBusy) return false;
  staffBusy = true;
  try {
    const json = JSON.stringify(staffDocs());
    const gz = new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    const key = await crypto.subtle.importKey('raw', b64u8(s0.k), 'AES-GCM', false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, gz));
    const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
    const d = u8b64(all);
    if (d.length > 1000000) throw new Error('big');
    const a = await nubeAuth();
    const r = await nubeReq('/compartido/' + s0.id, { method: 'PATCH', body: JSON.stringify({ fields: { d: { stringValue: d }, at: { timestampValue: new Date().toISOString() }, o: { stringValue: a.uid } } }) });
    if (r.status === 403) throw new Error('owner');
    if (!r.ok) throw new Error('http ' + r.status);
    staffLast = Date.now(); staffErr = null; staffPending = false;
    const el = document.getElementById('staffSt'); if (el) el.textContent = staffStatus();
    return true;
  } catch (e) { console.error(e); staffErr = String(e.message || e); const el = document.getElementById('staffSt'); if (el) el.textContent = staffStatus(); return false; }
  finally { staffBusy = false; }
}
function staffStatus() {
  if (staffErr === 'owner') return SH('Este enlace se creó en otro móvil: desde aquí no se puede actualizar. Crea un enlace nuevo en este.', 'This link was created on another device. Create a new one here.');
  if (staffErr === 'big') return SH('Hay demasiados datos para compartir de una vez.', 'Too much data to share at once.');
  if (staffErr) return SH('No se pudo actualizar (¿sin conexión?). Se reintenta solo.', 'Could not update (offline?). It will retry.');
  if (staffLast) { const t = new Date(staffLast); return SH('Actualizado a las ', 'Updated at ') + pad2(t.getHours()) + ':' + pad2(t.getMinutes()); }
  return SH('Se actualiza solo cada vez que guardas cambios.', 'Updates automatically whenever you save.');
}
// subida automática: unos segundos después del último cambio, y al salir de la app
let staffT = 0, staffPending = false;
const writeDoc29 = writeDoc;
writeDoc = async function (col, id, doc) { const r = await writeDoc29(col, id, doc); if (staffCfg()) { staffPending = true; clearTimeout(staffT); staffT = setTimeout(() => staffUpload(), 12000); } return r; };
const deleteDoc29 = deleteDoc;
deleteDoc = async function (col, id) { const r = await deleteDoc29(col, id); if (staffCfg()) { staffPending = true; clearTimeout(staffT); staffT = setTimeout(() => staffUpload(), 12000); } return r; };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && staffPending) { clearTimeout(staffT); staffUpload(); } });
async function staffCreate() {
  const id = nubeRnd(18), raw = crypto.getRandomValues(new Uint8Array(32)), k = nubeB64u(raw);
  const c = { ...(store.cache.config.get('main') || {}) };
  await writeDoc29('config', 'main', { ...c, staff: { id, k } });
  staffErr = null; const ok = await staffUpload(true);
  if (!ok) { const c2 = { ...(store.cache.config.get('main') || {}) }; delete c2.staff; await writeDoc29('config', 'main', c2); throw new Error(staffErr || 'upload'); }
}
async function staffStop() {
  const s0 = staffCfg(); if (!s0) return;
  try { await nubeReq('/compartido/' + s0.id, { method: 'DELETE' }); } catch (_) {}
  const c = { ...(store.cache.config.get('main') || {}) }; delete c.staff; await writeDoc29('config', 'main', c);
}
function staffPanel() {
  if (!nubeOn() || !canEdit() || store.fromSnap || !MODEL) return null;
  const s0 = staffCfg();
  const body = [];
  if (!s0) {
    body.push(h('div', { class: 'sub', style: 'margin:-6px 0 12px' }, SH('Crea un enlace para el primer entrenador, el fisio o el coordinador. Ven exactamente lo mismo que tú, en solo lectura, y se actualiza solo cada vez que guardas cambios. Los datos viajan cifrados: sin el enlace completo nadie puede leerlos, tampoco Google. Es solo de este equipo.',
      'Create a link for the head coach, physio or coordinator. They see exactly what you see, read-only, and it updates whenever you save. Data travels encrypted: without the full link nobody can read it, not even Google. Only this team.')),
      h('button', { class: 'btn primary', type: 'button', onclick: async e => { const b = e.currentTarget; b.disabled = true; b.textContent = SH('Creando…', 'Creating…'); try { await staffCreate(); toast(SH('Enlace creado', 'Link created')); route(); } catch (er) { toast(er.message === 'owner' ? staffStatus() : SH('No se pudo crear el enlace. Comprueba la conexión.', 'Could not create the link. Check your connection.'), true); b.disabled = false; b.textContent = SH('Crear enlace para el cuerpo técnico', 'Create staff link'); } } }, SH('Crear enlace para el cuerpo técnico', 'Create staff link')));
  } else {
    const link = staffLink(s0);
    const inp = h('input', { type: 'text', readonly: true, value: link, class: 'nt-in', onfocus: e => e.target.select(), 'aria-label': SH('Enlace para el cuerpo técnico', 'Staff link') });
    const share = async () => { const t = SH(`${MODEL.cfg.team} · datos de carga y rendimiento (solo lectura, se actualiza solo) 👇\n`, `${MODEL.cfg.team} · load & performance data (read-only, updates automatically) 👇\n`) + link;
      if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (er) { if (er && er.name === 'AbortError') return; } } window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); };
    body.push(h('div', { class: 'sub', style: 'margin:-6px 0 10px' }, SH('Quien tenga este enlace ve los datos de este equipo en solo lectura. No lo publiques en grupos abiertos.', 'Anyone with this link sees this team\'s data, read-only. Do not post it in open groups.')),
      h('div', { class: 'controls', style: 'flex-wrap:nowrap' }, inp),
      h('div', { class: 'controls', style: 'margin-top:8px;flex-wrap:wrap' },
        h('button', { class: 'btn sm primary', type: 'button', onclick: share }, SH('💬 Enviar el enlace', '💬 Send the link')),
        h('button', { class: 'btn sm', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(link); toast(SH('Enlace copiado', 'Link copied')); } catch (_) { inp.select(); } } }, SH('Copiar', 'Copy')),
        h('button', { class: 'btn sm', type: 'button', onclick: async e => { const b = e.currentTarget; b.disabled = true; await staffUpload(true); b.disabled = false; toast(staffErr ? staffStatus() : SH('Actualizado', 'Updated'), !!staffErr); } }, SH('Actualizar ahora', 'Update now'))),
      h('div', { id: 'staffSt', class: 'sub', style: 'margin-top:8px' }, staffStatus()),
      h('details', { class: 'wa-more', style: 'margin-top:10px' }, h('summary', null, SH('Cambiar o quitar el enlace', 'Change or remove the link')),
        h('div', { class: 'controls', style: 'margin-top:8px;flex-wrap:wrap' },
          h('button', { class: 'btn sm', type: 'button', onclick: async () => { if (!confirm(SH('El enlace actual dejará de funcionar. ¿Crear uno nuevo?', 'The current link will stop working. Create a new one?'))) return; try { await staffStop(); await staffCreate(); toast(SH('Enlace nuevo creado: envíalo otra vez', 'New link created: send it again')); route(); } catch (_) { toast(SH('No se pudo cambiar el enlace', 'Could not change the link'), true); } } }, SH('Crear un enlace nuevo', 'Create a new link')),
          h('button', { class: 'btn sm danger', type: 'button', onclick: async () => { if (!confirm(SH('¿Dejar de compartir? Quien tenga el enlace dejará de ver los datos.', 'Stop sharing? People with the link will lose access.'))) return; await staffStop(); toast(SH('Ya no se comparte', 'Sharing stopped')); route(); } }, SH('Dejar de compartir', 'Stop sharing')))));
  }
  return h('div', { class: 'panel section-gap', id: 'staff', 'data-noi18n': '' }, h('h3', null, SH('Cuerpo técnico', 'Coaching staff')), ...body);
}
const vPlant29 = VIEWS.plantilla;
VIEWS.plantilla = function (main) {
  vPlant29(main);
  const p = staffPanel(); if (!p) return;
  const anchor = main.querySelector('#secciones') || main.querySelector('#escudos');
  if (anchor) anchor.after(p); else main.append(p);
};
// al abrir la app, si hay cambios sin subir (por ejemplo, se cerró sin conexión), se sube
setTimeout(() => { if (staffCfg() && nubeOn() && !store.fromSnap) staffUpload(); }, 8000);

/* ==F29-END== */
