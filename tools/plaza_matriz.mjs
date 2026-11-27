// Plaza Matriz (Plaza Constitución) de hoy (OpenStreetMap, © colaboradores de OSM, ODbL) -> metros del modelo.
//   node tools/plaza_matriz.mjs [entrada.json]   → data/plazamatriz2026.json
// La entrada se bajó el 25/11/2026 (Overpass, nwr en la caja -34.9080,-56.2055,-34.9058,-56.2028, «out geom»,
// desde el navegador de la compu de Gus) y se guardó filtrada en data/fuentes/osm_plaza_matriz_2026-11-25.json:
// contorno de la plaza, la fuente, los senderos (surface=sett), 32 bancos, la canilla de agua y la estación de bicis.
// OSM no tiene árboles ni faroles cargados en esta plaza.
import fs from 'node:fs';
import { aModelo } from '../js/geo.js';

const entrada = process.argv[2] || new URL('../data/fuentes/osm_plaza_matriz_2026-11-25.json', import.meta.url);
const d = JSON.parse(fs.readFileSync(entrada, 'utf8'));
const r1 = (v) => Math.round(v * 10) / 10;
const P = (g) => aModelo(g.lat, g.lon).map(r1);
const res = { fuente: 'OpenStreetMap (© colaboradores de OpenStreetMap, ODbL 1.0), consulta Overpass del ' + d.ts, bancos: [], senderos: [] };
for (const e of d.el) {
  const t = e.tags;
  if (t.place === 'square') { const p = e.geometry.map(P); p.pop(); res.plaza = { id: `way/${e.id}`, p, nombre: t.official_name }; }
  else if (t.amenity === 'fountain') res.fuente = { id: `node/${e.id}`, pos: P(e) };
  else if (t.amenity === 'bench') res.bancos.push(P(e));
  else if (t.amenity === 'drinking_water') res.canilla = P(e);
  else if (t.highway === 'footway') {
    const p = e.geometry.map(P), cerrado = p.length > 3 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1];
    if (cerrado) p.pop();
    res.senderos.push({ id: `way/${e.id}`, p, anillo: cerrado });
  }
}
fs.writeFileSync(new URL('../data/plazamatriz2026.json', import.meta.url), JSON.stringify(res));
console.log('plaza', res.plaza.p.length, 'bancos', res.bancos.length, 'senderos', res.senderos.length, 'fuente', res.fuente.pos);
