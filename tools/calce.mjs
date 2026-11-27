// Calce de la cuadrícula del modelo contra las calles de hoy (Intendencia de Montevideo, 2010; S34).
// La traza de la Ciudad Vieja no cambió desde la colonia, así que cada calle de hoy marca dónde estaba
// su calle colonial. Dos pasos:
//   1. el giro: el que deja más derechas a todas las calles a la vez (la menor dispersión de cada una
//      alrededor de su eje);
//   2. la posición de cada calle: el promedio de sus puntos en ese marco, corrido para que Sarandí quede
//      en z = 0 y B. Mitre en x = -106 (como siempre: así la Ciudadela no se mueve).
// Los números que salen se copian a GEO.ajuste y CUADRICULA.xs / zs en js/data.js.
// Método tomado del visor de Buenos Aires (S33, tools/calce.mjs de github.com/mormonnegro/baires-interactivo).
//   node tools/calce.mjs
import fs from 'node:fs';
import { GEO } from '../js/data.js';

const R = 6371008.8, rad = Math.PI / 180, [lat0, lon0] = GEO.origenLatLon;
const kx = R * rad * Math.cos(lat0 * rad), ky = R * rad;
const xml = fs.readFileSync(new URL('../fuentes/hoy/montevideo-im-2010.osm', import.meta.url), 'utf8');
const nodes = new Map();
for (const m of xml.matchAll(/<node id="(-?\d+)"[^>]*lat="([-\d.]+)" lon="([-\d.]+)"/g)) nodes.set(m[1], [(+m[3] - lon0) * kx, (+m[2] - lat0) * ky]);
const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const ways = [];
for (const m of xml.matchAll(/<way id="(-?\d+)"[^>]*>([\s\S]*?)<\/way>/g)) ways.push({ n: norm(m[2].match(/k="name" v="([^"]*)"/)?.[1]), pts: [...m[2].matchAll(/<nd ref="(-?\d+)"/g)].map((r) => nodes.get(r[1])).filter(Boolean) });

// calles de hoy que siguen una calle colonial (x: transversales; z: longitudinales)
const CALLES = {
  x: ['Bartolomé Mitre', 'Juan Carlos Gómez', 'Ituzaingó', 'Treinta y Tres', 'Misiones', 'Zabala', 'Solís', 'Alzaibar', 'Colón', 'Pérez Castellano', 'Maciel', 'Guaraní'],
  z: ['Piedras', 'Cerrito', '25 de Mayo', 'Rincón', 'Washington', 'Sarandí', 'Buenos Aires', 'Reconquista'],
};
const S = [];
for (const t of ['x', 'z']) for (const n of CALLES[t]) for (const w of ways.filter((w) => w.n === norm(n))) {
  for (let i = 0; i < w.pts.length - 1; i++) {
    const [a, b] = [w.pts[i], w.pts[i + 1]]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s < L; s += 5) { const p = [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]; if (Math.hypot(...p) < 1400) S.push({ t, n, p }); }
  }
}
const girar = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), -(q[0] * Math.sin(a) + q[1] * Math.cos(a))];
function agrupar(a) {
  const g = new Map();
  for (const s of S) { const r = girar(s.p, a); if (!g.has(s.n)) g.set(s.n, { t: s.t, v: [] }); g.get(s.n).v.push(s.t === 'x' ? r[0] : r[1]); }
  return g;
}
let mejor = null;
for (let d = -40; d <= 20; d += 0.05) {
  let e = 0, n = 0;
  for (const { v } of agrupar(d * rad).values()) { const m = v.reduce((a, b) => a + b, 0) / v.length; for (const x of v) { e += (x - m) ** 2; n++; } }
  e = Math.sqrt(e / n); if (!mejor || e < mejor.e) mejor = { d, e };
}
const g = agrupar(mejor.d * rad);
const media = (n) => { const v = g.get(n)?.v || []; return v.reduce((a, b) => a + b, 0) / v.length; };
const dx = -106 - media('Bartolomé Mitre'), dz = -media('Sarandí');
console.log(`giro ${mejor.d.toFixed(2)}°  (dispersión media ${mejor.e.toFixed(1)} m)   dx ${dx.toFixed(1)}  dz ${dz.toFixed(1)}`);
for (const [n, { t, v }] of g) {
  const m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
  console.log(t, n.padEnd(18), (m + (t === 'x' ? dx : dz)).toFixed(1).padStart(8), `±${sd.toFixed(1)} m`);
}
