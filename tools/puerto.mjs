// El puerto de hoy (OpenStreetMap, © colaboradores de OSM, licencia ODbL) -> metros del modelo.
//   node tools/puerto.mjs   → data/puerto2026.json
// Entrada: data/fuentes/osm_puerto_2026-11-26.json, filtrado de la API de OSM (map.json) que se bajó desde el
// navegador de Gus el 26/11/2026 (Overpass contestaba 406). Grúas (man_made=crane, sólo un punto: ni tipo
// ni tamaño), tanques (centro y radio medio de su planta), escollera, muelle, cinta transportadora, vías y la
// costa al norte del puerto (natural=coastline) que la consulta de edificios dejó afuera.
import fs from 'node:fs';
import { aModelo } from '../js/geo.js';

const d = JSON.parse(fs.readFileSync(new URL('../data/fuentes/osm_puerto_2026-11-26.json', import.meta.url), 'utf8'));
const osm = JSON.parse(fs.readFileSync(new URL('../data/osm2026.json', import.meta.url), 'utf8'));
const r1 = (v) => Math.round(v * 10) / 10;
const m = ([la, lo]) => aModelo(la, lo).map(r1);
const linea = (p) => p.map(m);

// la tierra al norte del puerto: la costa de OSM y, para cerrarla, el borde de la consulta de edificios
// (z del primer punto de costaHoy) y una línea al este y al norte (fuera de la costa, sobre tierra firme)
const costa = linea(d.costaNorte.p);
const c0 = osm.costaHoy[0], cN = osm.costaHoy.at(-1);
const ini = costa[0];
const tierraNorte = [...costa, [c0[0], c0[1]], [cN[0], cN[1]], [cN[0], ini[1]]];

// cada grúa mira al agua: el borde de costa más cercano da la línea del muelle
const anillo = osm.costaHoy;
const dentro = ([x, z], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
function orientar([x, z]) {
  let best = null;
  for (let i = 0; i < anillo.length; i++) {
    const [x1, z1] = anillo[i], [x2, z2] = anillo[(i + 1) % anillo.length];
    const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz; if (L2 < 1) continue;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2));
    const px = x1 + t * dx, pz = z1 + t * dz, dd = Math.hypot(x - px, z - pz);
    if (!best || dd < best.dd) best = { dd, dx, dz, L: Math.sqrt(L2) };
  }
  let nx = -best.dz / best.L, nz = best.dx / best.L;                 // perpendicular al muelle
  if (dentro([x + nx * 40, z + nz * 40], anillo)) { nx = -nx; nz = -nz; }   // hacia el agua
  return { dirAgua: [r1(nx * 100) / 100, r1(nz * 100) / 100], aLaCosta: r1(best.dd) };
}

const res = {
  fuente: 'OpenStreetMap (© colaboradores de OSM, ODbL), API 0.6, bajado el 26/11/2026 (data/fuentes/osm_puerto_2026-11-26.json).',
  tierraNorte,
  gruas: d.gruas.map((g) => { const p = m(g.p); return { id: g.id, p, antigua: g.antigua, ...orientar(p) }; }),
  tanques: d.tanques.map((t) => ({ id: t.id, p: m(t.c), r: t.rad })),
  escollera: linea(d.escollera.p).slice(0, -1),
  muelle: linea(d.muelle.p).slice(0, -1),
  cinta: linea(d.cinta.p),
  vias: d.vias.map((v) => linea(v.p)),
  viasDesuso: d.viasDesuso.map((v) => linea(v.p)),
};
fs.writeFileSync(new URL('../data/puerto2026.json', import.meta.url), JSON.stringify(res));
console.log('grúas', res.gruas.map((g) => `${g.p} ${g.dirAgua} ${g.aLaCosta}`).join(' | '));
console.log('tierra', tierraNorte.length, 'puntos; inicio', ini, 'cierre', c0, cN);
