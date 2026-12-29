# Baja los números de puerta de la Ciudad Vieja y el borde del Centro (Overture Maps, tema addresses, que los toma de
# las direcciones oficiales de Montevideo vía OpenAddresses; S73) y los deja en data/fuentes/.
# Necesita pyarrow y requests.   python3 tools/direcciones_bajar.py
import requests, re, io, json, os, pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
RELEASE = '2026-12-16.0'
B = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com'
X0, X1, Y0, Y1 = -56.2200, -56.1950, -34.9150, -34.9000
SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'fuentes', f'overture_direcciones_{RELEASE[:10]}.json')

class HTTP(io.RawIOBase):
    """Un archivo remoto leído de a pedazos: del parquet sólo se bajan los grupos que tocan la zona."""
    def __init__(s, url): s.url = url; s.pos = 0; s.size = int(requests.head(url, timeout=60).headers['Content-Length'])
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.pos
    def seek(s, o, w=0): s.pos = o if w == 0 else s.pos + o if w == 1 else s.size + o; return s.pos
    def read(s, n=-1):
        if n < 0: n = s.size - s.pos
        if n == 0: return b''
        r = requests.get(s.url, headers={'Range': f'bytes={s.pos}-{s.pos + n - 1}'}, timeout=120); r.raise_for_status()
        s.pos += len(r.content); return r.content
    def readinto(s, b): d = s.read(len(b)); b[:len(d)] = d; return len(d)

def leer(k):
    pf = pq.ParquetFile(HTTP(f'{B}/{k}')); md = pf.metadata
    nombres = [md.schema.column(i).path for i in range(md.num_columns)]
    ix = {n: nombres.index(n) for n in ['bbox.xmin', 'bbox.xmax', 'bbox.ymin', 'bbox.ymax']}; out = []
    for i in range(md.num_row_groups):
        st = {n: md.row_group(i).column(j).statistics for n, j in ix.items()}
        if st['bbox.xmin'].min > X1 or st['bbox.xmax'].max < X0 or st['bbox.ymin'].min > Y1 or st['bbox.ymax'].max < Y0: continue
        for r in pf.read_row_group(i, columns=['bbox', 'number', 'street']).to_pylist():
            b = r['bbox']
            if X0 < b['xmin'] < X1 and Y0 < b['ymin'] < Y1 and (r['number'] or '').isdigit() and int(r['number']):
                out.append([r['street'], int(r['number']), round(b['ymin'], 6), round(b['xmin'], 6)])
    return out

keys = re.findall(r'<Key>([^<]*parquet)</Key>', requests.get(f'{B}/?list-type=2&prefix=release/{RELEASE}/theme=addresses/', timeout=60).text)
with ThreadPoolExecutor(8) as ex: filas = sorted({tuple(f) for o in ex.map(leer, keys) for f in o})
nota = {'fuente': f'Overture Maps, tema addresses, release {RELEASE} (dataset uy/mo/regionwide: direcciones oficiales de Montevideo vía OpenAddresses)',
        'columnas': ['calle', 'numero', 'lat', 'lon']}
with open(SALIDA, 'w', encoding='utf-8') as f:
    f.write(json.dumps(nota, ensure_ascii=False)[:-1] + ', "filas": [\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in filas) + '\n]}\n')
print(len(filas), 'direcciones')
