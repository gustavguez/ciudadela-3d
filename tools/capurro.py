# =====================================================================
#  Del catastro de Capurro (c. 1865-1867, S40) a data/capurro.json (v0.6)
# ---------------------------------------------------------------------
#  Cada manzana de los libros 1 a 4 (secciones 1.ª a 4.ª) tiene un plano lote por lote con
#  lo edificado pintado de rosa. Este script:
#   1. pasa la página del PDF a imagen (pdftoppm, 40 ppp);
#   2. separa el rosa (edificado) y el amarillo (construcción que el plano
#      distingue; la leemos como baja: SUPUESTO) del patio gris y del papel;
#   3. toma el rectángulo de la manzana (lo pintado, cerrado) y expresa cada
#      contorno en coordenadas 0..1 dentro de ese rectángulo (u hacia el este,
#      v hacia el sur: los planos del libro tienen el norte arriba, como el
#      plano de la sección);
#   4. escribe data/capurro.json. js/world.js lo lleva a metros con la
#      cuadrícula (CUADRICULA, data.js): la manzana (i, k) del modelo.
#  Las líneas finas de los lotes cortan el rosa: cada pedazo es una casa.
#  Uso: python3 tools/capurro.py [carpeta con los libros] [carpeta de trabajo]
# =====================================================================
import json, os, subprocess, sys
import numpy as np, cv2

CARPETA = sys.argv[1] if len(sys.argv) > 1 and __name__ == '__main__' else '/mnt/project-files'   # carpeta con los cuatro libros
TMP = sys.argv[2] if len(sys.argv) > 2 and __name__ == '__main__' else '/tmp/capurro'
os.makedirs(TMP, exist_ok=True)
AQUI = os.path.dirname(os.path.abspath(__file__))

# Calles que limitan cada manzana del modelo (nombres de Capurro / actuales). La transversal i es el
# lado este de la manzana (i, k) y la i+1 el oeste; la longitudinal k es el lado norte y la k+1 el sur.
TRANSV = ['B. Mitre', 'J. C. Gómez', 'Ituzaingó', 'Treinta y Tres', 'Misiones', 'Zabala', 'Solís / Alzáibar',
          'Colón', 'Pérez Castellano', 'Maciel', 'Guaraní', 'Patagones']
LONGI = {-5: '25 de Agosto', -4: 'Piedras', -3: 'Cerrito', -2: '25 de Mayo', -1: 'Rincón / Washington',
         0: 'Sarandí', 1: 'Buenos Aires', 2: 'Reconquista', 3: 'Santa Teresa'}

# manzana de Capurro → libro, página del PDF y manzana del modelo (i: entre las transversales i e i+1,
# de este a oeste; k: entre las longitudinales k y k+1, de norte a sur). Cada libro abre con el plano de
# su sección (libros 2 y 3: pág. 5), que da el número de cada manzana; el número se confirmó además en
# el título de cada lámina («MANZANA N.º …»).
# Quedan afuera, a propósito: las manzanas cortadas por calles diagonales o por la costa (75, 76, 99,
# 100, 74, 86, 89, 92, 109, 110, 119, 120…), porque el script supone una manzana rectangular entera; y
# las que en 1867 estaban sobre tierra ganada al río después de 1810 (A, C, H, K, 60, 80, 81, 101, 102 b);
# la 102, ocupada entera por el Mercado del Puerto (obra de 1865-1868, no de 1810), y la 117 y la 118, en
# el extremo oeste, cuyo rosa casi blanco no deja ver la manzana entera.
def M_(libro, n, pag, i, k):
    return {'libro': libro, 'n': n, 'pag': pag, 'i': i, 'k': k,
            'calles': f"{TRANSV[i]}, {LONGI[k]}, {TRANSV[i + 1]}, {LONGI[k + 1]}"}

MANZANAS = [
    # Libro 1 (1.ª Sección: el noreste, de B. Mitre a Misiones y de Rincón al norte)
    M_(1, '21', 43, 0, -5), M_(1, '22', 47, 0, -4), M_(1, '23', 51, 0, -3), M_(1, '24', 55, 0, -2),
    M_(1, '40', 71, 1, -5), M_(1, '39', 67, 1, -4), M_(1, '38', 63, 1, -3), M_(1, '37', 59, 1, -2),
    M_(1, '42', 79, 2, -5), M_(1, '43', 83, 2, -4), M_(1, '44', 87, 2, -3), M_(1, '45', 91, 2, -2),
    M_(1, '58', 107, 3, -5), M_(1, '57', 103, 3, -4), M_(1, '56', 99, 3, -3), M_(1, '55', 95, 3, -2),
    # Libro 2 (2.ª Sección: el noroeste, de Misiones al oeste y de Washington / Rincón al norte)
    M_(2, '61', 16, 4, -5), M_(2, '62', 20, 4, -4), M_(2, '63', 24, 4, -3), M_(2, '64', 28, 4, -2),
    M_(2, '79', 52, 5, -5), M_(2, '78', 48, 5, -4), M_(2, '77', 44, 5, -3),
    M_(2, '82', 68, 6, -5), M_(2, '83', 72, 6, -4), M_(2, '84', 76, 6, -3), M_(2, '85', 80, 6, -2),
    M_(2, '98', 92, 7, -4), M_(2, '97', 88, 7, -3), M_(2, '96', 84, 7, -2),
    M_(2, '103', 124, 8, -4), M_(2, '104', 132, 8, -3), M_(2, '105', 136, 8, -2),
    M_(2, '115', 144, 9, -3), M_(2, '114', 140, 9, -2),
    M_(2, '116', 148, 10, -3),
    # Libro 3 (3.ª Sección: el suroeste, de Misiones al oeste y de Washington / Rincón al sur)
    M_(3, '65', 9, 4, -1), M_(3, '66', 13, 4, 0), M_(3, '67', 17, 4, 1), M_(3, '68', 21, 4, 2),
    M_(3, '73', 41, 5, 0), M_(3, '72', 37, 5, 1), M_(3, '71', 33, 5, 2),
    M_(3, '87', 53, 6, 0), M_(3, '88', 57, 6, 1),
    M_(3, '95', 89, 7, -1), M_(3, '94', 85, 7, 0), M_(3, '93', 81, 7, 1),
    M_(3, '106', 93, 8, -1), M_(3, '107', 97, 8, 0), M_(3, '108', 101, 8, 1),
    M_(3, '113', 121, 9, -1), M_(3, '112', 117, 9, 0), M_(3, '111', 113, 9, 1),
    # Libro 4 (4.ª Sección: el sureste, de Misiones a la Ciudadela y de Rincón al sur)
    M_(4, '54', 155, 3, -1), M_(4, '46', 115, 2, -1), M_(4, '25', 63, 0, -1),
    M_(4, '53', 151, 3, 0), M_(4, '47', 119, 2, 0), M_(4, '36', 107, 1, 0), M_(4, '26', 67, 0, 0),
    M_(4, '52', 147, 3, 1), M_(4, '48', 123, 2, 1),
    # (la 51, entre Reconquista y Yerbal, tiene los colores muy lavados en el escaneo: queda para después)
]
LIBROS = {n: os.path.join(CARPETA, f'Editado Catastro Capurro Libro {n}.pdf') for n in (1, 2, 3, 4)}
# libros de la Ciudad Nueva (secciones 5.ª y 6.ª; tools/capurro_cn.py), con los nombres con que llegaron
LIBROS.update({5: os.path.join(CARPETA, 'DC_CBM_CAPURRO_L5Edit.pdf'), 6: os.path.join(CARPETA, 'capurro_L6.pdf'),
               7: os.path.join(CARPETA, 'Libro7Capurro.pdf'), 8: os.path.join(CARPETA, 'Libro8Capurro.pdf')})

def ppp(libro):
    # los libros se escanearon a tamaños distintos: se elige la resolución para que la lámina tenga
    # los mismos píxeles que el libro 4 a 40 ppp (los filtros de abajo están medidos a esa escala)
    if libro not in _PPP:
        out = subprocess.run(['pdfinfo', LIBROS[libro]], capture_output=True, text=True).stdout
        w = float([l for l in out.splitlines() if l.startswith('Page size')][0].split()[2])
        _PPP[libro] = max(10, round(40 * 4177 / w))
    return _PPP[libro]
_PPP = {}

# la cuadrícula del modelo (copia de CUADRICULA en js/data.js, sólo para el control de proporciones)
XS = [-106, -187.6, -287.6, -388.0, -483.2, -578.5, -674.7, -772.8, -871.2, -966.0, -1059.9]
ZS = {-4: -384.6, -3: -295.3, -2: -199.5, -1: -102.4, 0: 0, 1: 97.5, 2: 199.8}
xT = lambda i: XS[0] - 95 * i if i < 0 else XS[i] if i < len(XS) else XS[-1] - 95 * (i - len(XS) + 1)
zL = lambda k: ZS[k] if k in ZS else ZS[-4] + 95 * (k + 4) if k < -4 else ZS[2] + 95 * (k - 2)

def pagina(libro, p):
    base = os.path.join(TMP, f'l{libro}p{p}')
    f = [x for x in os.listdir(TMP) if x.startswith(f'l{libro}p{p}-')]
    if not f:
        subprocess.run(['pdftoppm', '-f', str(p), '-l', str(p), '-r', str(ppp(libro)), '-jpeg', LIBROS[libro], base], check=True)
        f = [x for x in os.listdir(TMP) if x.startswith(f'l{libro}p{p}-')]
    return cv2.imread(os.path.join(TMP, f[0]))

def fondo(ch):
    """El color del papel en cada punto de la lámina: una superficie cuadrática ajustada fuera del centro
    (donde está la manzana), descartando lo que no es papel (alzados, rótulos) en cuatro pasadas. Hace
    falta porque los escaneos de los libros 1 a 3 tienen la luz despareja: el papel cambia de color de
    un borde al otro más de lo que el rosa se aparta del papel."""
    hh, ww = ch.shape; s = 8; c = ch[::s, ::s].astype(float); h2, w2 = c.shape
    yy, xx = np.mgrid[0:h2, 0:w2]; X = xx / w2; Y = yy / h2
    m = ~((X > .22) & (X < .82) & (Y > .18) & (Y < .85)) & (X > .03) & (X < .97) & (Y > .04) & (Y < .96)
    A = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y], -1)
    for _ in range(4):
        co, *_ = np.linalg.lstsq(A[m], c[m], rcond=None)
        res = c - A @ co; m = m & (np.abs(res) < 2 * np.std(res[m]))
    yy, xx = np.mgrid[0:hh, 0:ww]; X = xx / ww; Y = yy / hh
    return np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y], -1) @ co

def mascarasLab(img, ua=3):
    # Libros 1 a 3: el rosa está muy lavado y tiene casi el mismo tono que el papel, así que se separa en
    # el espacio Lab, contra el color del papel en ese mismo punto (fondo): el rosa es más rojo (a*) y el
    # amarillo más amarillo (b*). Umbrales medidos sobre las manzanas 21, 45, 63, 83, 95 y 117 (con a* ≥ 3 entran los rosas casi blancos).
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(float)
    da = lab[..., 1] - fondo(lab[..., 1]); db = lab[..., 2] - fondo(lab[..., 2])
    lineas = cv2.morphologyEx(lab[..., 0].astype(np.uint8), cv2.MORPH_BLACKHAT, np.ones((7, 7), np.uint8)) > 22
    lineas = cv2.dilate(lineas.astype(np.uint8), np.ones((2, 2), np.uint8)).astype(bool)
    rosa = ((da >= ua) & (db < 10)).astype(np.uint8) * 255
    amarillo = ((db >= 12) & (da < 5)).astype(np.uint8) * 255
    rosa = cv2.medianBlur(rosa, 5); amarillo = cv2.medianBlur(amarillo, 7)
    rosa[lineas] = 0; amarillo[lineas] = 0
    return (rosa > 0).astype(np.uint8), (amarillo > 0).astype(np.uint8)

def mascaras(img):
    # El papel del libro es anaranjado (tono ≈ 14 en la escala 0-180 de OpenCV): el rosa se separa por
    # el tono (≤ 8 o ≥ 166) y el amarillo por tono y saturación por encima de la del papel. Las líneas
    # finas de los lotes (más oscuras que lo que las rodea) se restan, para que cada lote quede aparte.
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    h, s, v = hsv[..., 0].astype(int), hsv[..., 1].astype(int), hsv[..., 2].astype(int)
    hh, ww = h.shape
    sPapel = int(np.median(s[int(hh * .05):int(hh * .12), int(ww * .4):int(ww * .6)]))
    lineas = cv2.morphologyEx(hsv[..., 2], cv2.MORPH_BLACKHAT, np.ones((7, 7), np.uint8)) > 22
    lineas = cv2.dilate(lineas.astype(np.uint8), np.ones((2, 2), np.uint8)).astype(bool)
    rosa = (((h <= 8) | (h >= 166)) & (s >= 22) & (v >= 110)).astype(np.uint8) * 255
    amarillo = ((h >= 17) & (h <= 30) & (s >= sPapel + 18) & (v >= 140)).astype(np.uint8) * 255
    rosa = cv2.medianBlur(rosa, 5); amarillo = cv2.medianBlur(amarillo, 7)
    rosa[lineas] = 0; amarillo[lineas] = 0
    return (rosa > 0).astype(np.uint8), (amarillo > 0).astype(np.uint8)

def contornos(m, x0, y0, W, H, ppm):
    """Pedazos de la máscara → polígonos (con huecos) en 0..1 del rectángulo de la manzana."""
    k3 = np.ones((3, 3), np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k3)        # quita los números romanos y el ruido
    m = cv2.erode(m, k3)                               # separa los lotes que apenas se tocan
    cs, jer = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    out = []
    if jer is None: return out
    jer = jer[0]
    eps = 0.6 * ppm                                    # 60 cm
    minA = 5 * ppm * ppm                               # 5 m²
    norm = lambda c: [[round((float(p[0][0]) - x0) / W, 4), round((float(p[0][1]) - y0) / H, 4)] for p in c]
    for idx, c in enumerate(cs):
        if jer[idx][3] != -1: continue                 # sólo exteriores; los huecos van abajo
        if cv2.contourArea(c) < minA: continue
        c2 = cv2.approxPolyDP(cv2.convexHull(c) if False else c, eps, True)
        # se devuelve el pixel que se comió la erosión: medio píxel hacia afuera, despreciable a esta escala
        huecos = []
        j = jer[idx][2]
        while j != -1:
            if cv2.contourArea(cs[j]) >= minA * 0.6: huecos.append(norm(cv2.approxPolyDP(cs[j], eps, True)))
            j = jer[j][0]
        if len(c2) >= 3: out.append({'p': norm(c2), 'h': huecos} if huecos else {'p': norm(c2)})
    return out

def rectLineas(img, pm, pinta, esperado=None):
    """El borde de la manzana dibujado con líneas finas: el rectángulo más chico que contiene lo pintado, con
    sus cuatro lados cubiertos de línea en más del 45 % y la proporción (ancho/alto) a menos del 6 % de pm.
    esperado: ancho en píxeles que debería tener (las láminas están a escala 1:500, 2 mm por metro); ±12 %."""
    L = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)[..., 0]
    bh = (cv2.morphologyEx(L, cv2.MORPH_BLACKHAT, np.ones((7, 7), np.uint8)) > 15).astype(np.uint8)
    hh, ww = bh.shape
    hor = cv2.dilate(cv2.morphologyEx(bh, cv2.MORPH_OPEN, np.ones((1, 25), np.uint8)), np.ones((5, 1), np.uint8))
    ver = cv2.dilate(cv2.morphologyEx(bh, cv2.MORPH_OPEN, np.ones((25, 1), np.uint8)), np.ones((1, 5), np.uint8))
    filas = [y for y in range(int(hh * .08), int(hh * .95)) if hor[y].sum() > ww * 0.12]
    cols = [x for x in range(int(ww * .05), int(ww * .95)) if ver[:, x].sum() > hh * 0.12]
    agrupa = lambda v: [int(np.mean(g)) for g in np.split(np.array(v), np.where(np.diff(v) > 4)[0] + 1)] if v else []
    filas, cols = agrupa(filas), agrupa(cols)
    Hc, Vc = np.cumsum(hor, 1), np.cumsum(ver, 0)
    cubre_h = lambda y, a, b: (Hc[y, b] - Hc[y, a]) / max(1, b - a)
    cubre_v = lambda x, a, b: (Vc[b, x] - Vc[a, x]) / max(1, b - a)
    px0, py0, px1, py1 = pinta; mejor = None
    for i, t in enumerate(filas):
        for b in filas[i + 1:]:
            if b - t < hh * .25: continue
            for j, l in enumerate(cols):
                for r in cols[j + 1:]:
                    if r - l < ww * .2 or abs((r - l) / (b - t) / pm - 1) > 0.06: continue
                    if esperado and abs((r - l) / esperado - 1) > 0.12: continue
                    if not (l <= px0 + 6 and r >= px1 - 6 and t <= py0 + 6 and b >= py1 - 6): continue
                    c = min(cubre_h(t, l, r), cubre_h(b, l, r), cubre_v(l, t, b), cubre_v(r, t, b))
                    if c < 0.45: continue
                    area = (r - l) * (b - t)
                    if mejor is None or area < mejor[0]: mejor = (area, (l, t, r, b))
    return mejor[1] if mejor else None

def leer(M, pm, etiqueta=None, ancho_m=None):
    """Lee una lámina: devuelve (proporción, casas, bajas) o None. pm = proporción ancho/alto esperada
    (la de la manzana del modelo), sólo para el aviso de control."""
    img = pagina(M['libro'], M['pag'])
    # M['umbral']: a* mínimo para el rosa, en las láminas con el rosa más lavado (libro 5: 16, 17, 19, 25, 41, 44)
    rosa, amarillo = mascaras(img) if M['libro'] == 4 else mascarasLab(img, M.get('umbral', 3))
    # el rectángulo de la manzana: lo pintado, cerrado con un núcleo grande, el pedazo mayor
    tod = cv2.morphologyEx(rosa | amarillo, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    tod = cv2.morphologyEx(tod, cv2.MORPH_CLOSE, np.ones((31, 31), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(tod)
    if n < 2:
        print(f"libro {M['libro']} manzana {M['n']}: no hay nada pintado  <<< REVISAR", file=sys.stderr); return None
    g = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    x0, y0, W, H = (int(st[g, q]) for q in (cv2.CC_STAT_LEFT, cv2.CC_STAT_TOP, cv2.CC_STAT_WIDTH, cv2.CC_STAT_HEIGHT))
    ppm = W / 85.0                                     # ≈ píxeles por metro (una manzana mide unos 85 m entre cordones)
    sel = (lab == g).astype(np.uint8)
    # los pedazos de la misma manzana que el cierre no alcanzó a unir (una hilera de lotes separada por un
    # patio largo): todo lo pintado a menos de 4 m del pedazo mayor. Los alzados de las fachadas, dibujados
    # del otro lado de la calle, quedan a más de 10 m y no entran.
    cerca = cv2.dilate(sel, np.ones((int(4 * ppm) | 1, int(4 * ppm) | 1), np.uint8))
    for q in range(1, n):
        if q != g and (cerca[lab == q]).any(): sel[lab == q] = 1
    # el rectángulo fino: los bordes de lo edificado (los frentes están casi todos construidos)
    m0 = cv2.morphologyEx(rosa * sel, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    nn, _, st2, _ = cv2.connectedComponentsWithStats(m0)
    grandes = [q for q in range(1, nn) if st2[q, cv2.CC_STAT_AREA] > 25 * ppm * ppm]
    if not grandes:
        print(f"libro {M['libro']} manzana {M['n']}: no se encontró lo edificado, queda afuera  <<< REVISAR", file=sys.stderr); return None
    xs0 = min(st2[q, cv2.CC_STAT_LEFT] for q in grandes); ys0 = min(st2[q, cv2.CC_STAT_TOP] for q in grandes)
    xs1 = max(st2[q, cv2.CC_STAT_LEFT] + st2[q, cv2.CC_STAT_WIDTH] for q in grandes)
    ys1 = max(st2[q, cv2.CC_STAT_TOP] + st2[q, cv2.CC_STAT_HEIGHT] for q in grandes)
    x0, y0, W, H = int(xs0), int(ys0), int(xs1 - xs0), int(ys1 - ys0)
    # Ciudad Nueva (libros 5 a 8): muchas manzanas tienen frentes sin edificar o casas sueltas, y lo pintado no
    # da la manzana. Si la proporción no coincide, se busca el borde dibujado de la manzana (rectángulo de líneas
    # finas) y se toma todo lo pintado adentro.
    if M['libro'] >= 5 and abs(W / H / pm - 1) > 0.15:
        rl = rectLineas(img, pm, (x0, y0, x0 + W, y0 + H), ancho_m * ppp(M['libro']) / 25.4 * 2 if ancho_m else None)
        if rl:
            x0, y0, x1, y1 = rl; W, H = x1 - x0, y1 - y0
            sel = np.zeros_like(sel); sel[y0 - 3:y1 + 3, x0 - 3:x1 + 3] = 1
            print(f"  manzana {M['n']}: se toma el borde dibujado ({W}×{H} px)", file=sys.stderr)
    casas = contornos(rosa * sel, x0, y0, W, H, ppm)
    bajas = contornos(amarillo * sel, x0, y0, W, H, ppm)
    # control: la proporción de lo pintado contra la de la manzana del modelo (si difiere mucho, el
    # rectángulo no tomó la manzana entera: un frente sin edificar o una lámina cortada)
    aviso = '  <<< REVISAR' if abs(W / H / pm - 1) > 0.15 else ''
    print(f"libro {M['libro']} manzana {M['n']} ({etiqueta or (M.get('i'), M.get('k'))}): pág. {M['pag']}, prop. {W / H:.2f} / modelo {pm:.2f}{aviso}; {len(casas)} pedazos rosas, {len(bajas)} amarillos", file=sys.stderr)
    # control visual
    dbg = img.copy(); cv2.rectangle(dbg, (x0, y0), (x0 + W, y0 + H), (255, 0, 0), 3)
    for C, col in ((casas, (0, 0, 200)), (bajas, (0, 140, 255))):
        for c in C:
            pts = np.array([[x0 + u * W, y0 + v * H] for u, v in c['p']], np.int32)
            cv2.fillPoly(dbg, [pts], tuple(int(x) for x in np.random.randint(60, 255, 3)))
            cv2.polylines(dbg, [pts], True, col, 1)
    cv2.imwrite(os.path.join(TMP, f"control_{M['libro']}_{M['n']}.jpg"), dbg[max(0, y0 - 40):y0 + H + 40, max(0, x0 - 40):x0 + W + 40])
    return round(W / H, 3), casas, bajas

if __name__ == '__main__':
    res = []
    for M in MANZANAS:
        pm = (xT(M['i']) - xT(M['i'] + 1) - 10) / (zL(M['k'] + 1) - zL(M['k']) - 10)
        r = leer(M, pm)
        if r: res.append({**M, 'proporcion': r[0], 'casas': r[1], 'bajas': r[2]})

    salida = {
        'fuente': 'S40',
        'nota': 'Lo edificado (rosa) de cada manzana según el catastro de Juan Capurro, c. 1865-1867, libros 1 a 4 (secciones 1.ª a 4.ª). Coordenadas 0..1 dentro del rectángulo de la manzana (u al este, v al sur). Generado por tools/capurro.py.',
        'manzanas': res,
    }
    with open(os.path.join(AQUI, '..', 'data', 'capurro.json'), 'w') as f:
        json.dump(salida, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', file=sys.stderr)
