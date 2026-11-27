// Calles de hoy (datos de la Intendencia de Montevideo pasados a formato OSM en 2010,
// repositorio github.com/maxm/mvdgis) -> metros del modelo, recortadas a la zona del modelo.
//   node tools/hoy.mjs            → data/hoy.json  (y un informe de cómo calza la cuadrícula)
// Idea tomada del visor de Buenos Aires (github.com/mormonnegro/baires-interactivo, «Ver lo de hoy»).
import fs from 'node:fs';
import { aModelo } from '../js/geo.js';

const xml = fs.readFileSync(new URL('../fuentes/hoy/montevideo-im-2010.osm', import.meta.url), 'utf8');
const nodes = new Map();
for (const m of xml.matchAll(/<node id="(-?\d+)"[^>]*lat="([-\d.]+)" lon="([-\d.]+)"/g)) nodes.set(m[1], [+m[2], +m[3]]);
const caja = { x0: -1500, x1: 1600, z0: -800, z1: 900 };
const calles = [];
for (const m of xml.matchAll(/<way id="(-?\d+)"[^>]*>([\s\S]*?)<\/way>/g)) {
  const body = m[2];
  const nombre = body.match(/k="name" v="([^"]*)"/)?.[1];
  const tipo = body.match(/k="highway" v="([^"]*)"/)?.[1];
  const pts = [...body.matchAll(/<nd ref="(-?\d+)"/g)].map((r) => nodes.get(r[1])).filter(Boolean).map(([la, lo]) => aModelo(la, lo).map((v) => Math.round(v * 10) / 10));
  if (pts.length < 2 || !pts.some(([x, z]) => x > caja.x0 && x < caja.x1 && z > caja.z0 && z < caja.z1)) continue;
  calles.push({ n: nombre, t: tipo, p: pts });
}
// juntar tramos del mismo nombre no hace falta para dibujar
const out = { fuente: 'Intendencia de Montevideo (2010), vía github.com/maxm/mvdgis', calles };
fs.mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../data/hoy.json', import.meta.url), JSON.stringify(out));
console.log('tramos', calles.length, 'KB', (JSON.stringify(out).length / 1024).toFixed(0));

// El calce de la cuadrícula contra estas calles está en tools/calce.mjs.
