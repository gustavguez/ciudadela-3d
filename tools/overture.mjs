// Edificios que le faltan a OpenStreetMap, de Overture Maps (release 2026-11-18.0, tema buildings).
//   python3 tools/overture_bajar.py   → data/fuentes/overture_edificios_2026-11-18.json (bbox -56.226/-56.180, -34.920/-34.890)
//   node tools/overture.mjs           → data/overture2026.json
// Overture junta OSM con huellas detectadas por computadora en fotos satelitales: Microsoft ML Buildings
// (ODbL 1.0) y Google Open Buildings (CC BY 4.0 / ODbL). Cada edificio dice de qué base viene (`fuente`).
// Se toman SOLO los que no están ya en data/osm2026.json (el centro del uno no cae dentro del otro, ni al revés).
// Ninguno trae altura: la altura queda null y el visor usa la de por defecto, que se marca SUPUESTA.
import fs from 'node:fs';
import { aModelo } from '../js/geo.js';

const raiz = new URL('../', import.meta.url);
const ov = JSON.parse(fs.readFileSync(new URL('data/fuentes/overture_edificios_2026-11-18.json', raiz), 'utf8'));
const osm = JSON.parse(fs.readFileSync(new URL('data/osm2026.json', raiz), 'utf8'));
const r1 = (v) => Math.round(v * 10) / 10;
const centro = (p) => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
const dentro = ([x, z], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const caja = (p) => { let a = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of p) { a = [Math.min(a[0], x), Math.min(a[1], z), Math.max(a[2], x), Math.max(a[3], z)]; } return a; };
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return Math.abs(a / 2); };

const ya = osm.edificios.map((e) => ({ p: e.p, c: centro(e.p), b: caja(e.p) }));
const pisa = (p, c, b) => ya.some((o) => o.b[0] < b[2] && o.b[2] > b[0] && o.b[1] < b[3] && o.b[3] > b[1] && (dentro(c, o.p) || dentro(o.c, p)));
const FUENTE = { 'OpenStreetMap': 'osm', 'Microsoft ML Buildings': 'microsoft', 'Google Open Buildings': 'google' };
const out = [], cuenta = {};
for (const r of ov) {
  if (r.is_underground) continue;
  const ds = [...new Set((r.sources || []).map((s) => s.dataset))];
  const fuente = FUENTE[ds[0]] || 'otra';
  const g = r.geometry; const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  for (const poly of polys) {
    const p = poly[0].map(([lon, lat]) => aModelo(lat, lon).map(r1)); p.pop();
    if (p.length < 3 || area(p) < 12) continue;
    const c = centro(p), b = caja(p);
    if (pisa(p, c, b)) continue;
    const e = { id: `overture/${r.id}`, p, alto: r.height ?? (r.num_floors != null ? r1(r.num_floors * 3.2) : null), tipo: r.class || 'yes', fuente };
    if (r.num_floors != null) e.pisos = r.num_floors;
    if (r.names?.primary) e.nombre = r.names.primary;
    if (poly.length > 1) e.h = poly.slice(1).map((q) => { const t = q.map(([lon, lat]) => aModelo(lat, lon).map(r1)); t.pop(); return t; });
    out.push(e); cuenta[fuente] = (cuenta[fuente] || 0) + 1;
    ya.push({ p, c, b });
  }
}
fs.writeFileSync(new URL('data/overture2026.json', raiz), JSON.stringify({
  fuente: 'Overture Maps Foundation, release 2026-11-18.0 (tema buildings): OpenStreetMap (ODbL 1.0), Microsoft ML Buildings (ODbL 1.0), Google Open Buildings (CC BY 4.0 / ODbL 1.0). Bajado el 2026-11-25.',
  nota: 'Sólo los edificios que no están en data/osm2026.json. Sin altura (null): el visor la supone.', edificios: out,
}));
console.log(out.length, cuenta);
