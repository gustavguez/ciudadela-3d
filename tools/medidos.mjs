// Pasa los edificios medidos de Uruguay 3D (Ciudad Vieja y Centro) a los metros de este modelo: data/medidos2026.json
//
//   node tools/medidos.mjs <carpeta data de uruguay-3d>
//
// De dónde salen: siluetas de la Intendencia de Montevideo y plantas de OpenStreetMap, con la altura medida en el
// Modelo Digital de Superficie 2024 de la Intendencia (S79, S80). Los armó tools/preparar.py de Uruguay 3D el 29/12/2026.
// Sólo se usan para 2026. `areas` es la zona que cubren: ahí reemplazan a OSM y Overture; afuera siguen los de antes.
import fs from 'node:fs'; import path from 'node:path';
import { aModelo } from '../js/geo.js';
const dir = process.argv[2], K = Math.PI / 180 * 6371008.8, r1 = (v) => Math.round(v * 10) / 10;
const sal = { fuente: 'Intendencia de Montevideo (siluetas y Modelo Digital de Superficie 2024) y © colaboradores de OpenStreetMap (ODbL 1.0)', nota: 'alto y base en metros sobre el suelo; sup = altura supuesta', areas: [], edificios: [] };
for (const b of ['ciudad-vieja', 'centro']) {
  const D = JSON.parse(fs.readFileSync(path.join(dir, `${b}.json`))), [lat0, lon0] = D.origen, kx = K * Math.cos(lat0 * Math.PI / 180);
  const P = ([x, z]) => aModelo(lat0 - z / K, lon0 + x / kx).map(r1), [x0, z0, x1, z1] = D.area;
  sal.areas.push([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(P));
  for (const e of D.edificios) for (const an of e.a) {
    const o = { id: e.id, p: an[0].map(P), alto: r1(e.h), pisos: e.p };
    if (an.length > 1) o.h = an.slice(1).map((q) => q.map(P));
    if (e.u) o.tipo = e.u; if (e.n) o.nombre = e.n; if (e.s) o.sup = 1; sal.edificios.push(o);
  }
}
fs.writeFileSync(new URL('../data/medidos2026.json', import.meta.url), JSON.stringify(sal));
console.log(sal.edificios.length, 'cuerpos,', sal.edificios.filter((e) => e.sup).length, 'con altura supuesta');
