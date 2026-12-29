// =====================================================================
//  «Tu esquina en 1810»: pasa los números de puerta de hoy (S73) a metros del modelo.
//  node tools/direcciones.mjs   ->  data/direcciones.json
// ---------------------------------------------------------------------
//  Cada dirección es un punto sobre la línea de la fachada. Además del punto se guarda hacia dónde queda el lote:
//  de los dos lados de la calle, los números pares están de un lado y los impares del otro, así que «hacia adentro»
//  es perpendicular a la calle y alejándose de los números de enfrente.
//  Salida: { calles: { 'Sarandí': [[numero, x, z, grados], …] } }; grados = dirección hacia adentro del lote
//  (0 = este, 90 = sur). Sólo lo que cae hasta el borde este de la Plaza Independencia (x < 230).
// =====================================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { aModelo } from '../js/geo.js';

const RAIZ = new URL('..', import.meta.url);
const crudo = JSON.parse(readFileSync(new URL('data/fuentes/overture_direcciones_2026-12-16.json', RAIZ)));
const X_ESTE = 230, SUR = 480, NORTE = -720;
// los nombres vienen en mayúsculas y sin tildes; éstos son los que no salen con sólo capitalizar
const NOMBRES = {
  'SARANDI': 'Sarandí', 'COLON': 'Colón', 'PEREZ CASTELLANO': 'Pérez Castellano', 'RINCON': 'Rincón', 'JUAN CARLOS GOMEZ': 'Juan Carlos Gómez',
  'BARTOLOME MITRE': 'Bartolomé Mitre', 'ITUZAINGO': 'Ituzaingó', 'TREINTA Y TRES': 'Treinta y Tres', 'GUARANI': 'Guaraní', '25 DE MAYO': '25 de Mayo',
  '25 DE AGOSTO': '25 de Agosto', 'FRANCISCO DE ALZAIBAR': 'Alzáibar', 'RAMBLA 25 DE AGOSTO DE 1825': 'Rambla 25 de Agosto', 'SOLIS': 'Solís',
  '1 DE MAYO': '1.º de Mayo', 'POLICIA VIEJA': 'Policía Vieja', 'YACARE': 'Yacaré', 'CAMACUA': 'Camacuá', 'PARANA': 'Paraná',
  'ISLA DE LOBOS': 'Isla de Lobos', 'FRANCISCO DE SOSTOA': 'Francisco de Sostoa', 'SANTIAGO DE LINIERS': 'Santiago de Liniers',
  'CIRCUNVALACION DURANGO': 'Circunvalación Durango', 'INGENIERO JUAN MONTEVERDE': 'Ingeniero Juan Monteverde', 'SAN JOSE': 'San José',
  'AVENIDA 18 DE JULIO': 'Avenida 18 de Julio', 'AVENIDA INTERNA MUNICIPAL JUAN P. FABINI': 'Avenida Juan P. Fabini', 'PAYSANDU': 'Paysandú', 'CONVENCION': 'Convención',
};
const nombre = (s) => NOMBRES[s] ?? s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

const por = {};
for (const [calle, n, lat, lon] of crudo.filas) {
  const [x, z] = aModelo(lat, lon);
  if (x > X_ESTE || z > SUR || z < NORTE || calle === 'PASAJE PEATONAL') continue;
  (por[nombre(calle)] ??= []).push({ n, x, z });
}
const calles = {};
let total = 0;
for (const [c, lista] of Object.entries(por).sort((a, b) => a[0].localeCompare(b[0], 'es'))) {
  const vistos = new Set(), out = [];
  for (const p of lista.sort((a, b) => a.n - b.n)) {
    if (vistos.has(p.n)) continue; vistos.add(p.n);
    const d = (q) => Math.hypot(q.x - p.x, q.z - p.z);
    const cerca = (paridad) => lista.filter((q) => (q.n % 2 === p.n % 2) === paridad).sort((a, b) => d(a) - d(b));
    // rumbo de la calle: el eje principal de los números vecinos de la misma vereda (o de todos si hay pocos)
    let v = cerca(true).filter((q) => d(q) < 70).slice(0, 14); if (v.length < 3) v = [...lista].sort((a, b) => d(a) - d(b)).slice(0, 10);
    const mx = v.reduce((s, q) => s + q.x, 0) / v.length, mz = v.reduce((s, q) => s + q.z, 0) / v.length;
    let xx = 0, zz = 0, xz = 0; for (const q of v) { xx += (q.x - mx) ** 2; zz += (q.z - mz) ** 2; xz += (q.x - mx) * (q.z - mz); }
    const a = 0.5 * Math.atan2(2 * xz, xx - zz); let nx = -Math.sin(a), nz = Math.cos(a);
    // de qué lado queda enfrente (si no hay enfrente, regla de Montevideo: pares al sur y al este, impares al norte y al oeste)
    const e = cerca(false).filter((q) => d(q) < 60).slice(0, 6);
    let lado = e.length ? e.reduce((s, q) => s + (q.x - p.x) * nx + (q.z - p.z) * nz, 0) / e.length : 0;
    if (Math.abs(lado) < 2) lado = (Math.abs(nx) > Math.abs(nz) ? nx : nz) > 0 === (p.n % 2 === 0) ? -1 : 1;
    if (lado > 0) { nx = -nx; nz = -nz; }
    out.push([p.n, Math.round(p.x), Math.round(p.z), Math.round(Math.atan2(nz, nx) * 180 / Math.PI)]); total++;
  }
  // un punto cuyos vecinos están amontonados en la misma puerta puede dar un rumbo cruzado: manda el de su vereda
  for (const par of [0, 1]) {
    const v = out.filter((q) => q[0] % 2 === par), dif = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
    const m = v.map((q) => q[3]).sort((a, b) => v.filter((q) => dif(q[3], b) < 30).length - v.filter((q) => dif(q[3], a) < 30).length)[0];
    if (v.length > 20 && v.filter((q) => dif(q[3], m) < 30).length > v.length * 0.7) for (const q of v) if (dif(q[3], m) > 60) q[3] = m;
  }
  calles[c] = out;
}
writeFileSync(new URL('data/direcciones.json', RAIZ), JSON.stringify({ fuente: crudo.fuente, calles }).replace(/("[^"]+":\[\[)/g, '\n$1') + '\n');
for (const [c, l] of Object.entries(calles)) {
  const h = {}; for (const [n, , , g] of l) { const k = (n % 2 ? 'impar' : 'par') + ' ' + ((Math.round(g / 90) * 90 + 360) % 360); h[k] = (h[k] || 0) + 1; }
  console.log(c.padEnd(30), String(l.length).padStart(4), l[0][0] + '-' + l.at(-1)[0], JSON.stringify(h));
}
console.log(total, 'direcciones');
