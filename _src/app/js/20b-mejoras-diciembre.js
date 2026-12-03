/* ==DIC26-START== */

/* ================= diciembre 2026: cabecera compacta en el móvil, borrar jugador sin sustos, tiros en el directo y código de la copia en la nube ================= */
const DZ = (es, en) => LANG === 'en' ? en : es;
const CB_AUTO = 'mt-cloud-auto';   // la copia se activó al crear el equipo: falta enseñar el código

/* ---- inicio: el código de recuperación de la copia, hasta que el entrenador confirme que lo ha guardado ---- */
function cbCodeCard() {
  const code = cbGet(cbCodeKey);
  if (!code || cbGet(CB_AUTO) !== '1' || store.fromSnap) return null;
  const nice = code.replace(/[^0-9A-Z]/gi, '').replace(/(.{4})(?=.)/g, '$1-');
  const box = h('div', { class: 'panel section-gap cb-nudge dz-code', 'data-noi18n': '' },
    h('div', { class: 'cb-n-ic', 'aria-hidden': 'true' }, '🔑'),
    h('div', { class: 'cb-n-tx' }, h('b', null, DZ('Apunta tu código de recuperación', 'Write down your recovery code')),
      h('div', { class: 'sub' }, DZ('Tu copia en la nube está activada. Si pierdes o cambias de móvil, este código es lo único que permite recuperar tus equipos: guárdalo fuera del móvil (una nota, una foto en otro dispositivo, un correo a ti mismo).', 'Your cloud backup is on. If you lose or change phone, this code is the only way to get your teams back: keep it somewhere outside this phone.')),
      h('div', { class: 'cb-code dz-code-v' }, nice)),
    h('div', { class: 'cb-n-act' },
      h('button', { class: 'btn', type: 'button', onclick: async e => {
        const b = e.currentTarget;
        try { await navigator.clipboard.writeText(nice); b.textContent = DZ('Copiado ✓', 'Copied ✓'); } catch (_) { toast(DZ('No se pudo copiar: apúntalo a mano', 'Could not copy: write it down'), true); }
      } }, DZ('Copiar código', 'Copy code')),
      h('button', { class: 'btn primary', type: 'button', onclick: () => { cbSet(CB_AUTO, null); box.remove(); toast(DZ('Perfecto. Lo tienes también en Plantilla → Copia en la nube.', 'Great. It is also in Squad → Cloud backup.')); } }, DZ('Ya lo he guardado', 'I have saved it'))));
  return box;
}
const vResDZ = VIEWS.resumen;
VIEWS.resumen = function (main) {
  vResDZ(main);
  const c = cbCodeCard(); if (!c) return;
  const head = main.querySelector(':scope > .view-head');
  if (head) head.after(c); else main.prepend(c);
};

/* ---- añadir equipos desde una copia (p. ej. de Vestuario) SIN borrar los que ya hay ---- */
async function mergeBackup(file, onProgress) {
  const teams = parseBackupText(await file.text());
  const db = store.db; if (!db) throw new Error('Sin base de datos');
  if (!teams.length) throw new Error(DZ('El archivo no trae ningún equipo', 'The file has no teams'));
  // si el equipo principal de este móvil está vacío, el primer equipo del archivo ocupa su sitio
  const cur = await fetchTeamDocs('main');
  const mainEmpty = !(cur.players || []).length && !(cur.sessions || []).length && !(cur.matches || []).length;
  const jobs = [], names = [];
  if (mainEmpty) for (const c of COLS) { const snap = await colRef(c, 'main').get(); snap.docs.forEach(d => jobs.push(() => colRef(c, 'main').doc(d.id).delete())); }
  const base = Date.now().toString(36);
  teams.forEach((t, i) => {
    const D = t.docs, tid = i === 0 && mainEmpty ? 'main' : 't' + base + i;
    for (const c of COLS) {
      if (c === 'config' || c === 'table') { if (D[c]) jobs.push(() => colRef(c, tid).doc('main').set(clean(D[c]))); continue; }
      for (const d of (D[c] || [])) { const { id, ...b } = d; if (id) jobs.push(() => colRef(c, tid).doc(id).set(clean(b))); }
    }
    const meta = D.meta || { name: (D.config && D.config.team) || DZ('Equipo importado', 'Imported team') };
    names.push(meta.name);
    jobs.push(() => db.collection('teamlist').doc(tid).set(clean({ name: meta.name, cat: meta.cat || 'F11', crest: meta.crest || null, color: meta.color || DEFAULT_COLOR, created: todaySerial() })));
  });
  let n = 0; for (const j of jobs) { await j(); n++; if (onProgress && n % 20 === 0) onProgress(n, jobs.length); }
  return names;
}
function pickMergeFile(btn) {
  const inp = h('input', { type: 'file', accept: '.json,.txt,.html,.htm,application/json,text/plain,text/html', hidden: true });
  document.body.append(inp);
  inp.addEventListener('change', async () => {
    const f = inp.files[0]; inp.remove(); if (!f) return;
    const t0 = btn.textContent;
    try {
      btn.disabled = true; UI.editing = true;
      const names = await mergeBackup(f, (i, t) => { btn.textContent = DZ(`Añadiendo ${i}/${t}…`, `Adding ${i}/${t}…`); });
      toast(DZ('Añadido: ', 'Added: ') + names.join(', ') + DZ('. Cámbialo arriba, en el nombre del equipo.', '. Switch team from the team name at the top.'));
    } catch (e) { console.error(e); toast(e.message || DZ('No se pudo añadir', 'Could not add'), true); }
    btn.disabled = false; btn.textContent = t0;
    UI.editing = false; subscribeTeam();
  });
  inp.click();
}
const appBackupPanelDZ = appBackupPanel;
appBackupPanel = function () {
  const p = appBackupPanelDZ();
  if (!window.__MYTEAM) return p;
  const b = h('button', { class: 'btn', type: 'button', onclick: e => pickMergeFile(e.currentTarget) }, DZ('Añadir equipos de otra copia…', 'Add teams from another backup…'));
  p.append(h('div', { class: 'section-gap dz-merge', 'data-noi18n': '' },
    h('b', null, DZ('¿Vienes de Vestuario u otro móvil?', 'Coming from Vestuario or another phone?')),
    h('p', { class: 'sub', style: 'margin:4px 0 8px' }, DZ('Elige su archivo de copia y sus equipos se AÑADEN a los que ya tienes aquí, con todo su historial. No se borra nada.', 'Pick its backup file and its teams are ADDED to the ones you already have, with all their history. Nothing is deleted.')),
    b));
  return p;
};

(function css() {
  document.head.append(h('style', { id: 'dz-css' }, `
.dz-merge { padding-top: 12px; border-top: 1px dashed var(--line); }
/* cabecera del móvil: la lupa sube a la primera fila, junto al nombre del equipo */
@media (max-width: 640px) {
  header.top .brand { column-gap: 8px; row-gap: 10px; }
  header.top .brandid { order: 0; flex: 1 1 calc(100% - 50px); max-width: calc(100% - 50px); min-width: 0; }
  header.top #psBtn { order: 1; }
  header.top .headbtns { order: 2; }
  header.top .tb-wrap { order: 3; margin-left: auto; }
}
/* plantilla en el móvil: «Eliminar jugador» al final de «Más campos» */
.mc-tail { display: flex; justify-content: flex-end; margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--line); }
/* directo: tiros */
.lv-shots { text-align: center; font: 600 .82rem/1.2 var(--body); color: var(--ink-2); margin-top: 4px; font-variant-numeric: tabular-nums; }
.lv-act.tf, .lv-act.tc { background: var(--panel); }
/* bienvenida: casilla de la copia en la nube */
.w-cloud { display: flex; gap: 10px; align-items: flex-start; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--accent-soft); cursor: pointer; }
.w-cloud input { width: 20px; height: 20px; margin: 2px 0 0; flex: none; accent-color: var(--accent); }
.w-cloud span { display: grid; gap: 3px; }
.w-cloud small { color: var(--ink-2); font-size: .82rem; line-height: 1.35; }
.dz-code-v { margin-top: 8px; user-select: all; }
`));
})();

/* ==DIC26-END== */
