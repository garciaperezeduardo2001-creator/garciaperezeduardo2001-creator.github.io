#!/usr/bin/env python3
"""Genera los archivos publicados de My Team y Vestuario a partir de _src/.

    python3 _src/build.py          # escribe myteam/index.html, myteam/app-src.json e index.html
    python3 _src/build.py --check  # solo comprueba que lo publicado coincide con _src/

Estructura:
  _src/app/pre.html        estilos y HTML de la app (va antes del código)
  _src/app/mid.html        base de datos local, config de Firebase, vista del cuerpo técnico
  _src/app/js/NN-*.js      el código de la app, por módulos, en orden
  _src/myteam-head.html    cabecera de myteam/index.html
  _src/vestuario-head.html cabecera de index.html (Vestuario)
  _src/vestuario-rules.json  cambios de texto que convierten My Team en Vestuario
  _src/tail.html           cierre de página
My Team es la versión principal; Vestuario se deriva aplicando las reglas.
"""
import base64, glob, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = lambda *p: os.path.join(ROOT, '_src', *p)
rd = lambda p: open(p, encoding='utf-8').read()
b64 = lambda t: base64.b64encode(t.encode('utf-8')).decode()
SRC_URL = '<script>window.__SRC_URL="app-src.json";</script>\n'

def build():
    pre, mid = rd(S('app', 'pre.html')), rd(S('app', 'mid.html'))
    post = ''.join(rd(f) for f in sorted(glob.glob(S('app', 'js', '*.js'))))
    tail = rd(S('tail.html'))
    assert mid.endswith(SRC_URL)
    myteam = rd(S('myteam-head.html')) + pre + mid + post + tail
    app_src = json.dumps({'pre': b64(pre), 'post': b64(post)})
    parts = {'pre': pre, 'post': post, 'mid': mid[:-len(SRC_URL)]}
    for where, old, new, n in json.load(open(S('vestuario-rules.json'), encoding='utf-8')):
        if new.startswith('@'): new = rd(S(new[1:]))
        c = parts[where].count(old)
        if c == 0 or (n is not None and c != n):
            sys.exit(f'Regla de Vestuario rota ({where}): esperaba {n}, hay {c}: {old[:80]!r}')
        parts[where] = parts[where].replace(old, new)
    vpre, vpost = parts['pre'], parts['post']
    vpre_raw = vpre.replace('<title>Vestuario Juvenil A</title>', '<title>Vestuario</title>', 1)
    vest = (rd(S('vestuario-head.html')) + vpre_raw + parts['mid'] +
            '<script>window.__SRC={pre:"' + b64(vpre) + '",post:"' + b64(vpost) + '"};</script>\n' + vpost + tail)
    return {'myteam/index.html': myteam, 'myteam/app-src.json': app_src, 'index.html': vest}

if __name__ == '__main__':
    out = build(); bad = []
    for p, t in out.items():
        fp = os.path.join(ROOT, p)
        same = os.path.exists(fp) and rd(fp) == t
        if '--check' in sys.argv:
            print(('OK    ' if same else 'DIFF  ') + p); bad += [] if same else [p]
        elif not same:
            open(fp, 'w', encoding='utf-8').write(t); print('escrito', p)
    if bad: sys.exit(1)
