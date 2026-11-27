import requests, re, io, json, sys, pyarrow.parquet as pq, pyarrow as pa
from concurrent.futures import ThreadPoolExecutor
B='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com'
X0,X1,Y0,Y1=-56.2260,-56.1800,-34.9200,-34.8900
S=requests.Session()
keys=[];tok=None
while True:
    u=f'{B}/?list-type=2&prefix=release/2026-11-18.0/theme=buildings/'+(f'&continuation-token={requests.utils.quote(tok)}' if tok else '')
    t=S.get(u,timeout=60).text
    keys+=re.findall(r'<Key>([^<]*parquet)</Key>',t)
    m=re.search(r'<NextContinuationToken>([^<]*)<',t)
    if not m: break
    tok=m.group(1)
keys=[k for k in keys if 'type=building/part-00065' in k or 'building_part/part-00000' in k]
print(len(keys),file=sys.stderr)
class HF(io.RawIOBase):
    def __init__(s,url):
        s.url=url; s.pos=0; s.size=int(requests.head(url,timeout=60).headers['Content-Length']); s.cache={}
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.pos
    def seek(s,o,w=0):
        s.pos = o if w==0 else s.pos+o if w==1 else s.size+o; return s.pos
    def read(s,n=-1):
        if n<0: n=s.size-s.pos
        if n==0: return b''
        for a in range(4):
            try:
                r=requests.get(s.url,headers={'Range':f'bytes={s.pos}-{s.pos+n-1}'},timeout=120); d=r.content; break
            except Exception as e: d=None
        s.pos+=len(d); return d
    def readinto(s,b):
        d=s.read(len(b)); b[:len(d)]=d; return len(d)
def proc(k):
    f=HF(f'{B}/{k}'); pf=pq.ParquetFile(f)
    md=pf.metadata; names=[md.schema.column(i).path for i in range(md.num_columns)]
    ix={n:names.index(n) for n in ['bbox.xmin','bbox.xmax','bbox.ymin','bbox.ymax']}
    rgs=[]
    for i in range(md.num_row_groups):
        rg=md.row_group(i); st={n:rg.column(j).statistics for n,j in ix.items()}
        if st['bbox.xmax'].min>X1 or st['bbox.xmin'].max<X0 or st['bbox.ymax'].min>Y1 or st['bbox.ymin'].max<Y0: continue
        rgs.append(i)
    out=[]
    for i in rgs:
        t=pf.read_row_group(i).to_pylist()
        for r in t:
            b=r['bbox']
            if b['xmin']>X0 and b['xmax']<X1 and b['ymin']>Y0 and b['ymax']<Y1:
                r.pop('bbox',None); out.append(r)
    return k,out
res=[]
with ThreadPoolExecutor(24) as ex:
    for k,o in ex.map(proc,keys):
        if o: print(k,len(o),file=sys.stderr)
        res+=o
import shapely.wkb
for r in res:
    r['geometry']=shapely.wkb.loads(r['geometry']).__geo_interface__
json.dump(res,open('ov/edif.json','w'),default=str)
print('total',len(res),file=sys.stderr)
