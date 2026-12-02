/* ==THEME15-START== */
/* ================= tema claro / oscuro elegido por el usuario ================= */
const TH = (es, en) => LANG === 'en' ? en : es;
function themePref() { try { const v = localStorage.getItem('myteam-theme'); return v === 'light' || v === 'dark' ? v : 'auto'; } catch (_) { return 'auto'; } }
function applyColorScheme() {
  const v = themePref(), root = document.documentElement;
  if (v === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', v);
  const dark = v === 'dark' || (v === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.style.colorScheme = v === 'auto' ? '' : v;
  let m = document.querySelector('meta[name="theme-color"]');
  if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); }
  m.content = dark ? '#141d19' : '#ffffff';
}
function setThemePref(v) { try { if (v === 'auto') localStorage.removeItem('myteam-theme'); else localStorage.setItem('myteam-theme', v); } catch (_) {} applyColorScheme(); $$('.themesw button').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }
function themeSwitch() {
  const cur = themePref();
  return h('div', { class: 'controls themesw', role: 'group', 'aria-label': TH('Tema', 'Theme'), 'data-noi18n': '' },
    [['auto', TH('Automático', 'Automatic')], ['light', TH('Claro', 'Light')], ['dark', TH('Oscuro', 'Dark')]].map(([v, l]) =>
      h('button', { class: 'btn sm' + (cur === v ? ' primary' : ''), type: 'button', 'data-v': v, 'aria-pressed': cur === v ? 'true' : 'false', onclick: () => setThemePref(v) }, l)));
}
function themePanel() {
  return h('div', { class: 'panel section-gap', 'data-noi18n': '' }, h('h3', null, TH('Apariencia', 'Appearance')),
    h('div', { class: 'sub', style: 'margin:-6px 0 10px' }, TH('Automático sigue el modo claro u oscuro de tu teléfono. Se guarda solo en este dispositivo.', 'Automatic follows your phone\'s light or dark mode. Saved on this device only.')),
    themeSwitch());
}
applyColorScheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyColorScheme);

/* ==THEME15-END== */
