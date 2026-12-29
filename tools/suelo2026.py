# El suelo de 2026 en la Ciudad Vieja y el Centro: calzadas, pasto, árboles y faroles → data/suelo2026.json
#
#   python3 tools/suelo2026.py <carpeta data de uruguay-3d>        (necesita shapely)
#
# De dónde sale: aceras, espacios públicos, árboles y luminarias de la Intendencia (S81), ya pasados a metros por
# tools/preparar.py de Uruguay 3D (29/12/2026). La calzada es lo que queda de la zona al sacarle el agua, las veredas y el pasto.
# La isla de la Puerta: los datos de aceras no la traen y dan toda la calle como calzada. Los dos ejes de Juncal de OSM
# (data/calles_osm.json) pasan uno por delante y otro por detrás: la isla es lo que queda entre los dos sacando media calzada
# (3,5 m, SUPUESTO) de cada lado. Tiene que contener el punto de la Puerta de OSM (data/plaza2026.json).
# Las cuentas de aModelo() son las de js/geo.js: si cambia el ajuste de js/data.js (GEO), volver a correrlo.
import json, math, re, sys, pathlib
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import polygonize, unary_union, transform
from shapely import make_valid, prepare, contains_xy
R = pathlib.Path(__file__).resolve().parent.parent; dat = (R / 'js/data.js').read_text()
num = lambda pat: [float(v) for v in re.search(pat, dat).groups()]
LAT0, LON0 = num(r'origenLatLon: \[([-\d.]+), ([-\d.]+)\]'); ROT, ESC, DX, DZ = num(r'ajuste: \{ rotacion: ([-\d.]+), escala: ([\d.]+), dx: ([-\d.]+), dz: ([-\d.]+) \}')
K = 6371008.8 * math.pi / 180; KX = K * math.cos(math.radians(LAT0)); C, S = math.cos(math.radians(ROT)), math.sin(math.radians(ROT))
def modelo(lat, lon):
    e, n = (lon - LON0) * KX, (lat - LAT0) * K; return (e * C - n * S) * ESC + DX, -(e * S + n * C) * ESC + DZ
pol = lambda a: make_valid(Polygon(a[0], a[1:])).buffer(0)
partes = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 4]
plazas = []
for f in ('plaza2026', 'plazamatriz2026'): plazas.append(Polygon(json.loads((R / f'data/{f}.json').read_text())['plaza']['p']).buffer(1))
PL = unary_union(plazas); prepare(PL)
def isla():
    pta = Point(json.loads((R / 'data/plaza2026.json').read_text())['puerta']['pos']); cerca = pta.buffer(140)
    ejes = [LineString(c['p']) for c in json.loads((R / 'data/calles_osm.json').read_text())['calles'] if c['n'] == 'Juncal']
    for q in polygonize(unary_union([e for e in ejes if e.intersects(cerca)])):
        i = q.buffer(-3.5).buffer(-.6).buffer(.6)
        if i.contains(pta): return i
    raise SystemExit('no se encontró la isla de la Puerta entre las dos calzadas de Juncal')
ISLA = isla()
sal = {'fuente': 'Intendencia de Montevideo, datos abiertos (aceras, espacios públicos, árboles y luminarias), consulta del 29/12/2026', 'nota': 'arboles: x, z, alto (0 = sin dato), palmera; faroles: x, z, bajo, giro', 'areas': [], 'calzada': [], 'pasto': [], 'arboles': [], 'faroles': [], 'isla': [[round(x, 1), round(z, 1)] for x, z in list(ISLA.simplify(.08).exterior.coords)[:-1]]}
for b in ('ciudad-vieja', 'centro'):
    D = json.loads((pathlib.Path(sys.argv[1]) / f'{b}.json').read_text()); la, lo = D['origen']; kx = K * math.cos(math.radians(la))
    P = lambda x, z: modelo(la - z / K, lo + x / kx)
    def tr(g): return transform(lambda xs, zs: tuple(zip(*[P(x, z) for x, z in zip(xs, zs)])), g)
    area = box(*D['area']); agua = unary_union([pol(a) for a in D.get('agua', [])]); ver = unary_union([pol(a) for a in D['veredas']]); verde = unary_union([pol(w) for v in D['verdes'] for w in v['a']])
    cal = area.difference(unary_union([agua, ver, verde])).buffer(-.15).buffer(.15)
    sal['areas'].append([[round(v, 1) for v in P(x, z)] for x, z in ((D['area'][0], D['area'][1]), (D['area'][2], D['area'][1]), (D['area'][2], D['area'][3]), (D['area'][0], D['area'][3]))])
    for k, g in (('calzada', cal), ('pasto', verde.intersection(area).difference(agua))):
        g = tr(g).difference(PL)
        if k == 'calzada': g = g.difference(ISLA)
        for p in partes(g.simplify(.12)): sal[k].append([[[round(x, 1), round(z, 1)] for x, z in list(r.coords)[:-1]] for r in [p.exterior] + [i for i in p.interiors if Polygon(i).area > 1]])
    for a in D['arboles']:
        x, z = P(a[0], a[1])
        if not contains_xy(PL, x, z): sal['arboles'].append([round(x, 1), round(z, 1), a[2], 1 if len(a) > 3 and a[3] == 2 else 0])
    for x0, z0, bajo, g in D['faroles']:
        x, z = P(x0, z0); u, w = P(x0 + math.cos(g), z0 - math.sin(g))
        if not contains_xy(PL, x, z): sal['faroles'].append([round(x, 1), round(z, 1), bajo, round(math.atan2(-(w - z), u - x), 2)])
(R / 'data/suelo2026.json').write_text(json.dumps(sal, separators=(',', ':')))
print({k: len(v) for k, v in sal.items() if isinstance(v, list)}, 'ha de calzada', round(sum(Polygon(p[0], p[1:]).area for p in sal['calzada']) / 1e4, 1), (R / 'data/suelo2026.json').stat().st_size // 1000, 'kB')
