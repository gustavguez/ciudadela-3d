// Dónde hay un comercio con puerta a la calle en la Ciudad Vieja y el Centro → data/comercios2026.json
//
//   node tools/comercios2026.mjs <carpeta data de uruguay-3d>
//
// De dónde sale: comercios de OpenStreetMap (S82), pasados a la pared más cercana por tools/preparar.py de Uruguay 3D
// (29/12/2026). A propósito NO se guardan el nombre ni el rubro: van como un edificio más, sin destacar marcas (Gus).
import fs from 'node:fs'; import path from 'node:path';
import { aModelo } from '../js/geo.js';
const dir = process.argv[2], K = Math.PI / 180 * 6371008.8, r2 = (v) => Math.round(v * 100) / 100;
const sal = { fuente: '© colaboradores de OpenStreetMap (ODbL 1.0), consulta del 29/12/2026', nota: 'edificio (id de medidos2026.json) → frentes [x1, z1, x2, z2, 1 si lleva la puerta], de izquierda a derecha vistos desde la calle', frentes: {} };
let n = 0;
for (const b of ['ciudad-vieja', 'centro']) {
  const D = JSON.parse(fs.readFileSync(path.join(dir, `${b}.json`))), [lat0, lon0] = D.origen, kx = K * Math.cos(lat0 * Math.PI / 180);
  const P = (x, z) => aModelo(lat0 - z / K, lon0 + x / kx).map(r2);
  for (const c of D.comercios) {
    n++;
    c.t.forEach(([ax, az, bx, bz, nx, nz], j) => {
      let p = P(ax, az), q = P(bx, bz); const m = P((ax + bx) / 2, (az + bz) / 2), f = P((ax + bx) / 2 + nx, (az + bz) / 2 + nz);
      // la normal (-(dz), dx) de p a q tiene que salir a la calle
      if (-(q[1] - p[1]) * (f[0] - m[0]) + (q[0] - p[0]) * (f[1] - m[1]) < 0) [p, q] = [q, p];
      (sal.frentes[c.b] ||= []).push([...p, ...q, j ? 0 : 1]);
    });
  }
}
fs.writeFileSync(new URL('../data/comercios2026.json', import.meta.url), JSON.stringify(sal));
console.log(n, 'comercios en', Object.keys(sal.frentes).length, 'edificios');
