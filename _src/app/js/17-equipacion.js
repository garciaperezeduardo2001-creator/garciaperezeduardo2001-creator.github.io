/* ==KIT12-START== */

/* ================= equipación personalizable de las fichas del campo ================= */
const KL = (es, en) => LANG === 'en' ? en : es;
const KIT_DEFAULT = { shape: 'shirt', style: 'solid', c1: '#ffffff', c2: '#c62828', num: 'auto', gk: '#f2c230', gkNum: 'auto' };
const KIT_PRESETS = [['#ffffff', 'Blanco'], ['#111111', 'Negro'], ['#c62828', 'Rojo'], ['#8e1b3d', 'Granate'], ['#23408e', 'Azul marino'], ['#1e88c8', 'Azul celeste'],
  ['#2e7d32', 'Verde'], ['#f2c230', 'Amarillo'], ['#e65100', 'Naranja'], ['#6a1b9a', 'Morado'], ['#9e9e9e', 'Gris'], ['#f48fb1', 'Rosa']];
function kitSaved() { try { const c = store.cache.config.get('main'); return c && c.kit ? { ...KIT_DEFAULT, ...c.kit } : null; } catch (_) { return null; } }
function kitCurrent() { return UI.kitDraft || kitSaved(); }
const KIT_AWAY_DEFAULT = { on: true, style: 'solid', c1: '#111111', c2: '#ffffff', num: 'auto', gk: '#2e7d32', gkNum: 'auto' };
// equipación efectiva: la 2ª solo en partidos fuera de casa y si está activada (force = vista previa del editor)
function kitEff(away, force) {
  const k = kitCurrent(); if (!k) return null;
  return away && k.away && (k.away.on || force) ? { ...k, ...k.away, shape: k.shape } : k;
}
const kitInk = hx => { try { return lum(hx) > .4 ? '#12201a' : '#ffffff'; } catch (_) { return '#12201a'; } };
let kitSeq = 0;
function kitToken(dorsal, isGK, extra, away, force) {
  const k = kitEff(away, force);
  if (!k) return h('div', { class: 'shirt' }, dorsal, extra);   // aspecto original
  const c1 = isGK ? k.gk : k.c1, c2 = isGK ? k.gk : k.c2, stripes = !isGK && k.style === 'stripes';
  const ink = (isGK ? k.gkNum : k.num) === 'auto' ? kitInk(c1) : (isGK ? k.gkNum : k.num);
  const outline = ink === '#ffffff' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.7)';
  const numStyle = `color:${ink};text-shadow:${stripes ? `0 0 2px ${outline},0 0 2px ${outline},0 0 3px ${outline}` : 'none'}`;
  if (k.shape === 'circle') {
    const bg = stripes ? `repeating-linear-gradient(90deg, ${c1} 0 20%, ${c2} 20% 40%)` : c1;
    return h('div', { class: 'shirt kit', style: `background:${bg};border-color:${kitInk(c1) === '#ffffff' ? 'rgba(255,255,255,.85)' : '#12201a'}` }, h('span', { class: 'kn', style: numStyle }, dorsal), extra);
  }
  const id = 'kc' + (++kitSeq);
  const path = 'M13 4 L3.5 9.5 L7 18 L10.5 16.2 L10.5 37 L29.5 37 L29.5 16.2 L33 18 L36.5 9.5 L27 4 Q23.5 8.6 20 8.6 Q16.5 8.6 13 4 Z';
  const NS = 'http://www.w3.org/2000/svg', el = (t, a) => { const e = document.createElementNS(NS, t); for (const x in a) e.setAttribute(x, a[x]); return e; };
  const svg = el('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true', class: 'kitsvg' });
  const cp = el('clipPath', { id }); cp.append(el('path', { d: path })); const defs = el('defs', {}); defs.append(cp); svg.append(defs);
  const g = el('g', { 'clip-path': `url(#${id})` });
  g.append(el('rect', { x: 0, y: 0, width: 40, height: 40, fill: c1 }));
  if (stripes) for (let x = 8.5; x < 36; x += 9) g.append(el('rect', { x, y: 0, width: 4.5, height: 40, fill: c2 }));
  svg.append(g);
  const edge = kitInk(c1) === '#ffffff' ? 'rgba(255,255,255,.9)' : '#12201a';
  svg.append(el('path', { d: path, fill: 'none', stroke: edge, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
  svg.append(el('path', { d: 'M15.5 5.6 Q20 9.6 24.5 5.6', fill: 'none', stroke: edge, 'stroke-width': 1.1, opacity: .7 }));
  return h('div', { class: 'shirt kit kit-shirt' }, svg, h('span', { class: 'kn', style: numStyle }, dorsal), extra);
}
(function kitCss() {
  document.head.append(h('style', { id: 'kit-css' }, `
.pl .shirt.kit { color: inherit; }
.pl .shirt.kit-shirt { background: none !important; border: 0 !important; box-shadow: none !important; width: 46px; height: 46px; border-radius: 0; filter: drop-shadow(0 2px 3px rgba(0,0,0,.4)); }
.pl .shirt.kit-shirt .kitsvg { position: absolute; inset: 0; width: 100%; height: 100%; }
.pl .shirt.kit .kn { position: relative; font: 800 1rem var(--display); line-height: 1; }
.pl .shirt.kit-shirt .kn { margin-top: 7px; font-size: .95rem; }
@media (max-width: 640px) { .pl .shirt.kit-shirt { width: 38px; height: 38px; } .pl .shirt.kit-shirt .kn { font-size: .8rem; margin-top: 6px; } }
.kitpanel { margin-top: 12px; }
.kitpanel .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
.kitpanel .lbl { font-size: .85rem; font-weight: 500; color: var(--ink-3); min-width: 110px; }
.kitpanel .sw { width: 28px; height: 28px; border-radius: 8px; border: 2px solid var(--line); cursor: pointer; padding: 0; margin: 0; vertical-align: middle; }
.kitpanel .sw[aria-pressed="true"] { border-color: var(--ink); box-shadow: 0 0 0 2px var(--panel) inset; }
.kitpanel input[type=color] { width: 36px; height: 30px; padding: 2px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel); }
.kitpanel .opt { display: inline-flex; gap: 6px; }
.kitpanel .opt .btn[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: #fff; }
.kitprev { display: flex; gap: 14px; align-items: center; padding: 10px 14px; border-radius: 12px; background: linear-gradient(180deg, var(--grass-1), var(--grass-2)); margin-top: 12px; width: max-content; max-width: 100%; }
.kitprev .pl { position: relative; transform: none; left: auto; top: auto; width: auto; }
`));
})();
function kitPanel(rerender) {
  const k = UI.kitDraft = UI.kitDraft || JSON.parse(JSON.stringify(kitSaved() || { ...KIT_DEFAULT, c2: (teamMeta().color || '#c62828') }));
  const side = UI.kitSide === 'away' ? 'away' : 'home';
  if (side === 'away' && !k.away) k.away = { ...KIT_AWAY_DEFAULT };
  const T = side === 'away' ? k.away : k;
  const set = o => { Object.assign(T, o); rerender(); };
  const opt = (key, list, obj = T) => h('div', { class: 'opt' }, list.map(([v, l]) => h('button', { class: 'btn sm', type: 'button', 'aria-pressed': obj[key] === v ? 'true' : 'false', onclick: () => { obj[key] = v; rerender(); } }, l)));
  const swatches = (key, withAuto) => { const k = T;
    const inp = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(k[key]) ? k[key] : '#ffffff', 'aria-label': KL('Otro color', 'Other colour') });
    inp.addEventListener('change', () => set({ [key]: inp.value }));
    return h('div', { class: 'opt', style: 'flex-wrap:wrap' },
      withAuto ? h('button', { class: 'btn sm', type: 'button', 'aria-pressed': k[key] === 'auto' ? 'true' : 'false', onclick: () => set({ [key]: 'auto' }) }, KL('Automático', 'Automatic')) : null,
      (withAuto ? [['#ffffff', 'Blanco'], ['#111111', 'Negro'], ['#f2c230', 'Amarillo'], ['#c62828', 'Rojo']] : KIT_PRESETS).map(([hx, l]) => h('button', { class: 'sw', type: 'button', title: KL(l, ({ Blanco: 'White', Negro: 'Black', Rojo: 'Red', Granate: 'Maroon', 'Azul marino': 'Navy', 'Azul celeste': 'Sky blue', Verde: 'Green', Amarillo: 'Yellow', Naranja: 'Orange', Morado: 'Purple', Gris: 'Grey', Rosa: 'Pink' })[l] || l),
        'aria-label': l, 'aria-pressed': (k[key] || '').toLowerCase() === hx ? 'true' : 'false', style: `background:${hx}`, onclick: () => set({ [key]: hx }) })), inp);
  };
  const prev = h('div', { class: 'kitprev', 'aria-label': KL('Vista previa', 'Preview') },
    h('div', { class: 'pl' }, kitToken(10, false, null, side === 'away', true)), h('div', { class: 'pl' }, kitToken(7, false, null, side === 'away', true)), h('div', { class: 'pl gk' }, kitToken(1, true, null, side === 'away', true)));
  const tabs = h('div', { class: 'opt', role: 'tablist', style: 'margin-top:10px' }, [['home', KL('1ª · Local', '1st · Home')], ['away', KL('2ª · Visitante', '2nd · Away')]].map(([v, l]) =>
    h('button', { class: 'btn sm', type: 'button', role: 'tab', 'aria-selected': side === v ? 'true' : 'false', 'aria-pressed': side === v ? 'true' : 'false', onclick: () => { UI.kitSide = v; rerender(); } }, l)));
  const awayOn = side === 'away' ? h('label', { style: 'display:flex;flex-direction:row;align-items:center;gap:8px;margin-top:10px;font-weight:600;font-size:.92rem' },
    h('input', { type: 'checkbox', style: 'width:auto;margin:0', checked: !!k.away.on, onchange: e => { k.away.on = e.target.checked; rerender(); } }), KL('Usarla en los partidos fuera de casa', 'Use it in away matches')) : null;
  const save = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
    save.disabled = true;
    try { const c = store.cache.config.get('main') || {}; await writeDoc('config', 'main', { ...c, kit: JSON.parse(JSON.stringify(k)) }); UI.kitDraft = null; UI.kitOpen = false; toast(KL('Equipación guardada', 'Kit saved')); route(); }
    catch (e) { console.error(e); toast(errText(e), true); save.disabled = false; }
  } }, KL('Guardar equipación', 'Save kit'));
  return h('div', { class: 'panel kitpanel', 'data-noi18n': '' },
    h('div', { class: 'controls', style: 'justify-content:space-between' }, h('h3', { style: 'margin:0' }, KL('Equipación de las fichas', 'Player token kit')),
      h('span', { class: 'sub' }, KL('Se guarda para este equipo', 'Saved for this team'))),
    tabs, prev, awayOn,
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, KL('Forma', 'Shape')), opt('shape', [['shirt', KL('Camiseta', 'Shirt')], ['circle', KL('Círculo', 'Circle')]], k)),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, KL('Diseño', 'Design')), opt('style', [['solid', KL('Lisa', 'Plain')], ['stripes', KL('Rayas verticales', 'Vertical stripes')]])),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, T.style === 'stripes' ? KL('Color 1', 'Colour 1') : KL('Color', 'Colour')), swatches('c1')),
    T.style === 'stripes' ? h('div', { class: 'row' }, h('span', { class: 'lbl' }, KL('Color 2', 'Colour 2')), swatches('c2')) : null,
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, KL('Dorsal', 'Number')), swatches('num', true)),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, KL('Portero', 'Goalkeeper')), swatches('gk')),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, KL('Dorsal portero', 'GK number')), swatches('gkNum', true)),
    h('div', { class: 'bar-actions' }, save,
      h('button', { class: 'btn', type: 'button', onclick: () => { UI.kitDraft = null; UI.kitOpen = false; route(); } }, KL('Cancelar', 'Cancel')),
      kitSaved() ? h('button', { class: 'btn', type: 'button', title: KL('Volver a las fichas blancas originales', 'Back to the original white tokens'), onclick: async () => {
        try { const c = { ...(store.cache.config.get('main') || {}) }; delete c.kit; await writeDoc('config', 'main', c); UI.kitDraft = null; UI.kitOpen = false; toast(KL('Fichas originales restauradas', 'Original tokens restored')); route(); }
        catch (e) { toast(errText(e), true); }
      } }, KL('Restablecer', 'Reset')) : null));
}

/* ==KIT12-END== */
