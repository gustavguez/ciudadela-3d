// Plaza Independencia de hoy (OpenStreetMap, © colaboradores de OSM, ODbL) -> metros del modelo.
//   node tools/plaza.mjs [entrada.json]   → data/plaza2026.json
// La entrada es la respuesta de Overpass («out geom») que Gus bajó el 25/11/2026 con
//   [out:json];(nwr(-34.9085,-56.2025,-34.9045,-56.1970)[~"^(historic|memorial|leisure|natural|amenity|tourism|
//   highway|man_made|area:highway|barrier|landuse)$"~"."];);out geom;
// y que se guarda tal cual en data/fuentes/osm_plaza_2026-11-25.json.
// Se toma SÓLO lo que OSM dibuja dentro de la plaza: el contorno de la plaza, el del mausoleo, el punto de la
// estatua, las cuatro fuentes, los canteros de pasto, el memorial sin nombre y los árboles (un punto cada uno).
import fs from 'node:fs';
import { aModelo } from '../js/geo.js';

const entrada = process.argv[2] || new URL('../data/fuentes/osm_plaza_2026-11-25.json', import.meta.url);
const d = JSON.parse(fs.readFileSync(entrada, 'utf8'));
const r1 = (v) => Math.round(v * 10) / 10;
const P = (g) => aModelo(g.lat, g.lon).map(r1);
const anillo = (geom) => { const p = geom.map(P); if (p.length > 1 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]) p.pop(); return p; };
function dentro([x, z], p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
const cen = (p) => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);

const plazaW = d.elements.find((e) => e.type === 'way' && e.tags?.name === 'Plaza Independencia' && e.tags?.place === 'square');
if (!plazaW) throw new Error('no está el contorno de la Plaza Independencia');
const plaza = anillo(plazaW.geometry);
const res = { fuente: 'OpenStreetMap (© colaboradores de OpenStreetMap, ODbL 1.0), consulta Overpass del ' + (d.osm3s?.timestamp_osm_base || '?'), plaza: { id: `way/${plazaW.id}`, p: plaza }, fuentes: [], canteros: [], memoriales: [], arboles: [] };
for (const e of d.elements) {
  const t = e.tags || {};
  if (e.type === 'node') {
    const q = P(e);
    if (t.memorial === 'statue' && /Zanelli/.test(t.artist_name || '')) res.estatua = { id: `node/${e.id}`, pos: q, autor: t.artist_name, desde: t.start_date, material: t.material };
    else if (t.historic === 'city_gate') res.puerta = { id: `node/${e.id}`, pos: q, nombre: t.name };
    else if (t.natural === 'tree' && dentro(q, plaza)) res.arboles.push({ id: `node/${e.id}`, pos: q, ...(t.species ? { especie: t.species } : {}), ...(t.height ? { alto: +t.height } : {}) });
    continue;
  }
  if (e.type !== 'way' || !e.geometry) continue;
  const p = anillo(e.geometry);
  if (!dentro(cen(p), plaza)) continue;
  if (t.historic === 'monument' && /Mausoleo/.test(t.name || '')) res.mausoleo = { id: `way/${e.id}`, p, nombre: t.name };
  else if (t.amenity === 'fountain') res.fuentes.push({ id: `way/${e.id}`, p });
  else if (t.landuse === 'grass') res.canteros.push({ id: `way/${e.id}`, p });
  else if (t.historic === 'memorial') res.memoriales.push({ id: `way/${e.id}`, p, tipo: t.memorial || null, ...(t.name ? { nombre: t.name } : {}) });
}
fs.writeFileSync(new URL('../data/plaza2026.json', import.meta.url), JSON.stringify(res));
console.log(`plaza ${plaza.length} puntos; estatua ${res.estatua?.pos}; mausoleo ${res.mausoleo?.p.length} puntos; fuentes ${res.fuentes.length}; canteros ${res.canteros.length}; memoriales ${res.memoriales.length}; árboles ${res.arboles.length}`);
