# Arma js/i18n_en.js (diccionario: español exacto -> inglés). Correr desde la raíz:  python3 tools/i18n/construir.py
#   - ui_en.py: textos de la interfaz (clave = español exacto; con ^ adelante, el comienzo de un texto largo).
#   - datos_en.py: textos de js/data.js por id.campo (el español se lee de data.js con dump.mjs).
#   - Avisa qué textos de data.js quedaron sin traducir (los nombres no: van en español).
import json, re, subprocess, sys, os
from html.parser import HTMLParser
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
sys.path.insert(0, AQUI)
from ui_en import U, NOMBRES
from datos_en import D
textos = dict(json.loads(subprocess.check_output(['node', os.path.join(AQUI, 'dump.mjs'), os.path.join(RAIZ, 'js/data.js')])))

# los textos largos se buscan por su comienzo entre los textos de index.html y de los .js
pool = []
class P(HTMLParser):
    def handle_starttag(s, tag, attrs): pool.extend(v for k, v in attrs if k in ('title', 'placeholder', 'aria-label', 'alt', 'content') and v)
    def handle_data(s, d): d.strip() and pool.append(d.strip())
P().feed(open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read())
for f in os.listdir(os.path.join(RAIZ, 'js')):
    if not f.endswith('.js'): continue
    src = open(os.path.join(RAIZ, 'js', f), encoding='utf-8').read()
    # (sólo literales en lugares conocidos: t('…'), tr('…'), toast, etiquetas, misiones y campos de texto de datos)
    for pat in [r"\btr?\('((?:[^'\\]|\\.)*)'", r"toast[:(] ?'((?:[^'\\]|\\.)*)'", r"(?:grupo|titulo|pista|texto|vida|nombre|fechas|descripcion|pie): '((?:[^'\\]|\\.)*)'"]:
        pool += [x.replace("\\'", "'") for x in re.findall(pat, src)]

EN, falta = {}, []
for k, v in U.items():
    if k.startswith('^'):
        m = sorted({p for p in pool if p.startswith(k[1:])})
        if len(m) != 1: sys.exit(f'el comienzo calza con {len(m)} textos: {k}')
        k = m[0]
    EN[k] = v
for clave, en in D.items():
    if clave not in textos: sys.exit('no está en data.js: ' + clave)
    EN[textos[clave]] = en
falta = [c for c, es in textos.items() if es not in EN and not c.endswith('.nombre')]
cab = '''// =====================================================================
//  Traducción al inglés (v54). NO EDITAR A MANO: lo genera tools/i18n/construir.py desde tools/i18n/ui_en.py
//  (interfaz) y tools/i18n/datos_en.py (textos de js/data.js). Clave = el texto en español EXACTO;
//  si el español cambia, la clave deja de calzar y se muestra el español (ver js/i18n.js).
// =====================================================================
'''
cuerpo = 'export const EN = {\n' + ''.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},\n' for k, v in EN.items()) + '};\n'
cuerpo += '\n// nombres propios que quedan en español a propósito\nexport const SIN_TRADUCIR = new Set(' + json.dumps(NOMBRES, ensure_ascii=False) + ');\n'
open(os.path.join(RAIZ, 'js/i18n_en.js'), 'w', encoding='utf-8').write(cab + cuerpo)
print(len(EN), 'entradas; textos de data.js sin traducir:', falta or 'ninguno')
