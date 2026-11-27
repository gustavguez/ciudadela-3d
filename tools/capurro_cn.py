# =====================================================================
#  Catastro de Capurro, Ciudad Nueva (libros 5 a 8) → data/capurro_cn.json (v0.9)
# ---------------------------------------------------------------------
#  La Ciudad Nueva se trazó en 1829-1836 sobre el terreno de las murallas y su cuadrícula
#  casi no cambió desde entonces: cada manzana se ubica con las calles de HOY (data/calles_osm.json, S56;
#  si falta, data/hoy.json, S34). Por cada calle se ajusta una recta (sus tramos son rectos en el Centro), se corre hacia
#  adentro de la manzana la mitad del ancho de la calle hasta la línea de edificación (medida
#  sobre los edificios de OpenStreetMap, S56: unos 9,5 m en 18 de Julio y 7,5 m en las demás) y
#  las cuatro rectas dan las esquinas. Lo edificado de la lámina (tools/capurro.py, leer()) se
#  lleva a la manzana con u al este y v al sur, como en la Ciudad Vieja.
#
#  Calles de 1867 → de hoy (por posición en el plano de la V Sección y por los rótulos de las
#  láminas): Arapey = Río Branco; Daymán = Julio Herrera y Obes; Isla de Flores = hoy Carlos Gardel al
#  oeste de Zelmar Michelini e Isla de Flores al este (una cuadra al sur de Durazno, como en Capurro).
#
#  Las láminas 16, 19, 25 y 44 tienen el rosa más lavado: se leen con un umbral menor (umbral=, a* sobre
#  el papel; se eligió el que hace que la proporción leída coincida con la de la manzana). La 41 no se deja
#  leer así y queda marcada para revisar, y la 17 tampoco (con umbral bajo entran los rótulos de las calles).
#  Quedan afuera por ahora (forma irregular o cortadas por la costa de 1867, que no es la de hoy):
#  164 (falta la lámina), 165 a 169 ter (contra la calle Ciudadela, en diagonal), 170 (usina de gas,
#  sobre la costa), 128 (cortada por la costa), 171 y 171 bis (la calle de Valles que las separa ya no existe), 122 bis, 125 bis,
#  126 bis y 127 bis (sobre la costa). Las láminas de las págs. 45 y 53 son las manzanas 19 y 20 de la
#  1.ª Sección (Ciudad Vieja), encuadernadas en este libro.
#  Uso: python3 tools/capurro_cn.py   (necesita tools/capurro.py y los libros en /mnt/project-files)
# =====================================================================
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import capurro as C

AQUI = os.path.dirname(os.path.abspath(__file__))
# Calles de hoy: las de OpenStreetMap (data/calles_osm.json, tools/osm_calles.mjs, S56) si están; si no, las de
# la Intendencia de 2010 (data/hoy.json, S34), que corta varias calles del este (Yí, Yaguarón) en San José.
_osm = os.path.join(AQUI, '..', 'data', 'calles_osm.json')
HOY = json.load(open(_osm if os.path.exists(_osm) else os.path.join(AQUI, '..', 'data', 'hoy.json')))['calles']
# la Isla de Flores de Capurro es hoy Carlos Gardel al oeste de Zelmar Michelini e Isla de Flores al este
# (en OSM un tramo termina donde empieza el otro)
UNION = {'Isla de Flores 1867': ['Carlos Gardel', 'Isla de Flores']}

# calles de hoy → nombre en Capurro (para la ficha)
ANTES = {'Avenida 18 de Julio': '18 de Julio', 'Río Branco': 'Arapey', 'Julio Herrera y Obes': 'Daymán',
         'Isla de Flores 1867': 'Isla de Flores', 'Mini': 'Mini'}
RETIRO = {'Avenida 18 de Julio': 9.5}   # metros del eje de la calle a la línea de edificación; 7,5 si no figura
COL = ['Ciudadela', 'Florida', 'Andes', 'Convención', 'Río Branco', 'Julio Herrera y Obes', 'Río Negro']
FIL = ['Avenida 18 de Julio', 'San José', 'Soriano', 'Canelones', 'Maldonado', 'Durazno', 'Isla de Flores 1867']

def M5(n, pag, c, f, norte=None, sur=None, umbral=None):
    return {'libro': 5, 'n': n, 'pag': pag, 'seccion': 5, **({'umbral': umbral} if umbral else {}),
            'oeste': COL[c], 'este': COL[c + 1], 'norte': norte or FIL[f], 'sur': sur or FIL[f + 1]}

MANZANAS = [
    # entre 18 de Julio y San José (la X da a la Plaza Independencia: la plaza ocupa su esquina noroeste)
    M5('X', 13, 1, 0), M5('13', 21, 2, 0), M5('12', 17, 3, 0), M5('30', 97, 4, 0), M5('40', 101, 5, 0),
    # San José - Soriano
    M5('14', 25, 1, 1), M5('15', 29, 2, 1), M5('16', 33, 3, 1, umbral=2.0), M5('29', 93, 4, 1), M5('41', 105, 5, 1),
    # Soriano - Canelones
    M5('19', 49, 1, 2, umbral=1.5), M5('18', 41, 2, 2), M5('17', 37, 3, 2), M5('28', 89, 4, 2), M5('42', 109, 5, 2),
    # Canelones - Maldonado
    M5('20', 57, 1, 3), M5('21', 61, 2, 3), M5('22', 65, 3, 3), M5('27', 85, 4, 3), M5('43', 113, 5, 3),
    # Maldonado - Durazno (entre Florida y Andes la parte la calle Mini: 23 al norte, 172 al sur)
    M5('23', 69, 1, 4, sur='Mini'), M5('172', 199, 1, 4, norte='Mini'),
    M5('24', 73, 2, 4), M5('25', 77, 3, 4, umbral=1.5), M5('26', 81, 4, 4), M5('44', 117, 5, 4, umbral=2.0),
    # Durazno - Isla de Flores
    M5('127', 137, 3, 5), M5('126', 129, 4, 5), M5('125', 121, 5, 5),
]

# Libro 6: el resto de la V Sección, al este de Río Negro (en el plano de la sección, lavado de verde). Sin
# plano propio: el número de cada lámina se leyó en su rótulo y su lugar, en el plano del libro 5.
# Calles de Capurro → de hoy: Queguay = Paraguay, Ibicuy = Héctor Gutiérrez Ruiz, Cuareim = Zelmar Michelini,
# Santa Lucía = Santiago de Chile (por posición).
# Al sur de 18 de Julio, Yí es hoy Carlos Quijano y Yaguarón es Doctor Aquiles R. Lanza (en OSM las dos cambian
# de nombre al cruzar 18 de Julio). La columna Ejido - Santa Lucía es más ancha (unos 110 m entre ejes).
ANTES.update({'Paraguay': 'Queguay', 'Héctor Gutiérrez Ruiz': 'Ibicuy', 'Zelmar Michelini': 'Cuareim', 'Santiago de Chile': 'Santa Lucía',
              'Carlos Quijano': 'Yí', 'Doctor Aquiles R. Lanza': 'Yaguarón'})
COL6 = ['Río Negro', 'Paraguay', 'Héctor Gutiérrez Ruiz', 'Zelmar Michelini', 'Carlos Quijano', 'Doctor Aquiles R. Lanza', 'Ejido', 'Santiago de Chile']

def M6(n, pag, c, f, umbral=None):
    return {'libro': 6, 'n': n, 'pag': pag, 'seccion': 5, **({'umbral': umbral} if umbral else {}),
            'oeste': COL6[c], 'este': COL6[c + 1], 'norte': FIL[f], 'sur': FIL[f + 1]}

MANZANAS += [
    # Río Negro - Paraguay, de 18 de Julio a Durazno
    M6('49', 117, 0, 0), M6('48', 113, 0, 1), M6('47', 109, 0, 2), M6('46', 105, 0, 3), M6('45', 101, 0, 4),
    # Paraguay - Ibicuy (la 60 da a la Plaza Cagancha)
    M6('60', 121, 1, 0), M6('61', 125, 1, 1), M6('62', 129, 1, 2), M6('63', 133, 1, 3), M6('64', 137, 1, 4),
    # Ibicuy - Cuareim (la 69 da a la Plaza Cagancha)
    M6('69', 157, 2, 0), M6('68', 153, 2, 1), M6('67', 149, 2, 2), M6('66', 145, 2, 3), M6('65', 141, 2, 4),
    # Cuareim - Yí
    M6('80', 161, 3, 0), M6('81', 165, 3, 1), M6('82', 169, 3, 2), M6('83', 173, 3, 3), M6('84', 177, 3, 4),
    # Yí - Yaguarón
    M6('89', 197, 4, 0), M6('88', 193, 4, 1), M6('87', 189, 4, 2), M6('86', 185, 4, 3), M6('85', 181, 4, 4),
    # Yaguarón - Ejido
    M6('108', 201, 5, 0), M6('109', 205, 5, 1), M6('110', 209, 5, 2), M6('111', 213, 5, 3), M6('112', 9, 5, 4),
    # Ejido - Santa Lucía (al norte, el Cementerio Inglés, sin lámina de lotes)
    M6('148', 73, 6, 2), M6('147', 69, 6, 3), M6('146', 65, 6, 4), M6('145', 61, 6, 5),
    # Durazno - Isla de Flores
    M6('123', 53, 0, 5), M6('122', 49, 1, 5), M6('119', 37, 2, 5), M6('118', 33, 3, 5), M6('116', 25, 4, 5), M6('113', 13, 5, 5),
]

def puntos(nombre):
    """Los puntos del eje de la calle, cada 4 m (para que los tramos largos pesen lo que miden)."""
    out = []
    for c in HOY:
        if c['n'] != nombre and c['n'] not in UNION.get(nombre, ()): continue
        for a, b in zip(c['p'], c['p'][1:]):
            n = max(1, int(np.hypot(b[0] - a[0], b[1] - a[1]) / 4))
            out += [[a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n] for t in range(n + 1)]
    if not out: raise SystemExit(f'sin datos de la calle {nombre}')
    P = np.array(out, float)
    # Carlos Gardel (la Isla de Flores de Capurro): el tramo del oeste, que dobla hacia la calle Ciudadela, es
    # posterior (Rambla Sur); la recta de la vieja Isla de Flores sale del tramo recto, al este de Convención.
    if nombre == 'Isla de Flores 1867': P = P[P[:, 0] > 240]
    return P

# calles que data/hoy.json no trae al sur de 18 de Julio: se toman a mitad de camino entre sus vecinas
# (las cuadras del Centro miden casi lo mismo). Se avisa en la salida.
ENTRE = {'Río Branco': ('Convención', 'Julio Herrera y Obes')}

def recta(nombre, cerca, radio=110):
    """Recta de la calle ajustada a su eje cerca del centro de la manzana (las calles del Centro son
    rectas de cuadra en cuadra, pero algunas doblan lejos: Andes al llegar a la bahía, 18 de Julio en la
    Plaza Independencia). Se descartan en tres pasadas los puntos a más de 2,5 m de la recta."""
    P = puntos(nombre)
    if cerca is None: P = P[P[:, 0] > -150]; radio = 1e9; cerca = P.mean(0)   # toda la calle en el Centro
    for r in (radio, radio * 1.6):
        Q = P[np.hypot(*(P - cerca).T) < r]
        if len(Q) >= 6 and np.ptp(Q, 0).max() > 25: break
    else:
        if nombre in ENTRE:
            (m1, d1), (m2, d2) = (recta(v, cerca, radio) for v in ENTRE[nombre])
            if d1 @ d2 < 0: d2 = -d2
            d = (d1 + d2) / np.linalg.norm(d1 + d2); n = np.array([-d[1], d[0]])
            m = m1 + n * (((m2 - m1) @ n) / 2)
            if nombre not in AVISADAS: print(f'  aviso: {nombre} no está en data/hoy.json acá: va a mitad de camino entre {ENTRE[nombre][0]} y {ENTRE[nombre][1]}', file=sys.stderr); AVISADAS.add(nombre)
            return m, d
        # la calle existe en data/hoy.json pero no junto a esta manzana (el archivo de 2010 está incompleto:
        # Yí y Yaguarón llegan sólo hasta San José): se prolonga la recta de lo que hay, porque la cuadrícula de
        # la Ciudad Nueva sigue derecha a los dos lados de 18 de Julio
        if nombre not in AVISADAS: print(f'  aviso: {nombre} no llega a {np.round(cerca)} en data/hoy.json: se prolonga su recta', file=sys.stderr); AVISADAS.add(nombre)
        return recta(nombre, None)
    for _ in range(3):
        m = Q.mean(0); _, _, vt = np.linalg.svd(Q - m); d = vt[0]
        res = np.abs((Q - m) @ np.array([-d[1], d[0]]))
        if res.max() <= 2.5 or (res <= 2.5).sum() < 6: break
        Q = Q[res <= max(2.5, np.percentile(res, 70))]
    return m, d
AVISADAS = set()

def corrida(nombre, hacia):
    """La recta de la calle corrida hacia `hacia` (adentro de la manzana) hasta la línea de edificación."""
    m, d = recta(nombre, hacia); n = np.array([-d[1], d[0]])
    if (hacia - m) @ n < 0: n = -n
    return m + n * RETIRO.get(nombre, 7.5), d

def cruce(a, b):
    (p, d), (q, e) = a, b
    t = np.linalg.solve(np.array([d, -e]).T, q - p)
    return p + t[0] * d

def centro(M):
    """Centro aproximado de la manzana: se parte de los cruces de los ejes con rectas de toda la calle en
    el Centro y se afina dos veces con rectas locales."""
    # primera aproximación: rectas de toda la calle (sin radio), cruzadas
    e = {k: recta(M[k], None) for k in ('oeste', 'este', 'norte', 'sur')}
    c = (cruce(e['oeste'], e['norte']) + cruce(e['este'], e['sur']) + cruce(e['este'], e['norte']) + cruce(e['oeste'], e['sur'])) / 4
    for _ in range(3):
        e = {k: recta(M[k], c) for k in e}
        c = (cruce(e['oeste'], e['norte']) + cruce(e['este'], e['sur']) + cruce(e['este'], e['norte']) + cruce(e['oeste'], e['sur'])) / 4
    return c

def esquinas(M):
    c0 = centro(M)
    L = {k: corrida(M[k], c0) for k in ('oeste', 'este', 'norte', 'sur')}
    NO, NE = cruce(L['oeste'], L['norte']), cruce(L['este'], L['norte'])
    SE, SO = cruce(L['este'], L['sur']), cruce(L['oeste'], L['sur'])
    return [[round(float(v), 1) for v in p] for p in (NO, NE, SE, SO)]

if __name__ == '__main__':
    res = []
    for M in MANZANAS:
        q = esquinas(M)
        ancho = (np.hypot(*np.subtract(q[1], q[0])) + np.hypot(*np.subtract(q[2], q[3]))) / 2
        alto = (np.hypot(*np.subtract(q[3], q[0])) + np.hypot(*np.subtract(q[2], q[1]))) / 2
        # control de las calles: una manzana de la Ciudad Nueva mide unos 85-90 m de frente a frente (el plano de
        # la cuadrícula); si sale muy distinta, alguna recta está mal (calle que falta en data/hoy.json) y se deja
        if not (78 < ancho < 122 and (78 < alto < 97 or M['norte'] == 'Mini' or M['sur'] == 'Mini')):
            print(f"libro {M['libro']} manzana {M['n']}: las calles dan {ancho:.0f} × {alto:.0f} m, no se ubica  <<< FALTAN CALLES", file=sys.stderr); continue
        r = C.leer(M, ancho / alto, ancho_m=ancho, etiqueta=f"{M['oeste']}-{M['este']} / {M['norte']}-{M['sur']}")
        if not r: continue
        # revisadas a ojo en los controles: el borde dibujado que se encontró incluye la calle (61, 64)
        if M['libro'] == 6 and M['n'] in ('61', '64'): r = (r[0], r[1], r[2]); M = {**M, 'revisarAOjo': True}
        calles = ', '.join(f"{ANTES.get(M[k], M[k])}{f' (hoy {M[k]})' if ANTES.get(M[k], M[k]) != M[k] else ''}" for k in ('norte', 'este', 'sur', 'oeste'))
        res.append({'libro': M['libro'], 'n': M['n'], 'pag': M['pag'], 'seccion': M['seccion'], 'calles': calles, 'esquinas': q,
                    'medidas': [round(float(ancho), 1), round(float(alto), 1)], 'proporcion': r[0], 'casas': r[1], 'bajas': r[2],
                    # lo edificado no llega a algún borde (un frente con lotes sin edificar): el rectángulo leído no es la
                    # manzana y la lámina quedaría estirada. js/world.js no la dibuja hasta resolverlo.
                    **({'revisar': True} if abs(r[0] / (ancho / alto) - 1) > 0.15 or M.get('revisarAOjo') else {})})
    salida = {
        'fuente': 'S40',
        'nota': 'Ciudad Nueva según el catastro de Juan Capurro, c. 1865-1867 (libros 5 y 6, V Sección). Cada manzana trae sus cuatro esquinas en metros del modelo (noroeste, noreste, sureste, suroeste), sacadas de las calles de hoy, y lo edificado en 0..1 (u al este, v al sur). Generado por tools/capurro_cn.py.',
        'manzanas': res,
    }
    with open(os.path.join(AQUI, '..', 'data', 'capurro_cn.json'), 'w') as f:
        json.dump(salida, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', len(res), 'manzanas', file=sys.stderr)
