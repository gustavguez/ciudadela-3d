// =====================================================================
//  Ubicar un lugar en el modelo (v0.5)
// ---------------------------------------------------------------------
//  Para agregar un lugar a partir de una foto y de dónde estaba. Acepta:
//    node tools/ubicar.mjs "Sarandí" "Ituzaingó"          una esquina (nombre de hoy o colonial)
//    node tools/ubicar.mjs --punto -34.9067 -56.2033      latitud y longitud
//    node tools/ubicar.mjs "San Carlos" "San Juan" --punto -34.9067 -56.2033   las dos: las compara
//  Devuelve los metros del modelo (x, z), la manzana, los lugares que ya
//  están a menos de 60 m y, si se dieron las dos cosas, cuánto difieren.
//  Idea de S33 (tools/esquina.mjs del visor de Buenos Aires): un lugar se
//  ubica con dos fuentes que no dependan una de la otra, nunca de memoria.
//  La esquina sale dos veces: de la cuadrícula de 1810 (CUADRICULA, data.js)
//  y del cruce de las calles de hoy (data/hoy.json, Intendencia, S34).
// =====================================================================
import { readFileSync } from 'node:fs';
import { CUADRICULA, LUGARES } from '../js/data.js';
import { aModelo, aLatLon } from './geo.mjs';

const args = process.argv.slice(2);
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
let punto = null;
const i = args.indexOf('--punto');
if (i >= 0) { punto = [Number(args[i + 1]), Number(args[i + 2])]; args.splice(i, 3); }
const calles = args;

/** Una calle de la cuadrícula por su nombre de hoy o colonial: { eje: 'x'|'z', v, nombre, actual }. */
function calleCuadricula(nombre) {
  const n = norm(nombre);
  for (const t of CUADRICULA.transversales) {
    const nombres = [t.nombre, t.actual, t.sur?.nombre, t.sur?.actual].filter(Boolean).map(norm);
    if (nombres.includes(n)) return { eje: 'x', v: CUADRICULA.xTransversal(t.i), nombre: t.nombre, actual: t.actual };
  }
  for (const l of CUADRICULA.longitudinales) {
    const nombres = [l.nombre, l.actual, l.oeste?.nombre, l.oeste?.actual].filter(Boolean).map(norm);
    if (nombres.includes(n)) return { eje: 'z', v: CUADRICULA.zLongitudinal(l.k), nombre: l.nombre, actual: l.actual };
  }
  return null;
}

/** El cruce de dos calles de hoy (data/hoy.json): el punto más cercano entre sus tramos. */
function cruceHoy(a, b) {
  const hoy = JSON.parse(readFileSync(new URL('../data/hoy.json', import.meta.url)));
  const tramos = (n) => hoy.calles.filter((c) => norm(c.n) === norm(n)).flatMap((c) => c.p.slice(1).map((q, k) => [c.p[k], q]));
  const A = tramos(a), B = tramos(b);
  let mejor = null;
  for (const [p1, p2] of A) for (const [p3, p4] of B) {
    const d1 = [p2[0] - p1[0], p2[1] - p1[1]], d2 = [p4[0] - p3[0], p4[1] - p3[1]], den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9) continue;
    const t = ((p3[0] - p1[0]) * d2[1] - (p3[1] - p1[1]) * d2[0]) / den, u = ((p3[0] - p1[0]) * d1[1] - (p3[1] - p1[1]) * d1[0]) / den;
    if (t < -0.05 || t > 1.05 || u < -0.05 || u > 1.05) continue;
    const p = [p1[0] + t * d1[0], p1[1] + t * d1[1]];
    if (!mejor) mejor = p;
  }
  return mejor;
}

const r1 = (v) => Math.round(v * 10) / 10;
const salida = {};
if (calles.length === 2) {
  const a = calleCuadricula(calles[0]), b = calleCuadricula(calles[1]);
  if (a && b && a.eje !== b.eje) {
    const x = a.eje === 'x' ? a.v : b.v, z = a.eje === 'z' ? a.v : b.v;
    salida.esquina1810 = { x: r1(x), z: r1(z), calles: `${a.nombre} (hoy ${a.actual}) y ${b.nombre} (hoy ${b.actual})`, fuente: 'CUADRICULA, data.js' };
    const h = cruceHoy(a.actual, b.actual);
    if (h) salida.esquinaHoy = { x: r1(h[0]), z: r1(h[1]), fuente: 'data/hoy.json (Intendencia, S34)', diferencia_m: r1(Math.hypot(h[0] - x, h[1] - z)) };
  } else salida.error = `No encontré la esquina «${calles.join('» y «')}» en la cuadrícula: tienen que ser una calle norte-sur y una este-oeste, con su nombre de hoy o el colonial.`;
}
if (punto) {
  const [x, z] = aModelo(punto[0], punto[1]);
  salida.punto = { lat: punto[0], lon: punto[1], x: r1(x), z: r1(z), fuente: 'js/geo.js (calce de la v0.5)' };
  if (salida.esquina1810) salida.punto.distanciaEsquina_m = r1(Math.hypot(x - salida.esquina1810.x, z - salida.esquina1810.z));
}
const ref = salida.punto || salida.esquina1810;
if (ref) {
  const [lat, lon] = aLatLon(ref.x, ref.z);
  salida.latLon = [Number(lat.toFixed(6)), Number(lon.toFixed(6))];
  // la manzana: entre qué calles cae
  const xs = CUADRICULA.transversales.map((t) => ({ v: CUADRICULA.xTransversal(t.i), t })), zs = CUADRICULA.longitudinales.map((l) => ({ v: CUADRICULA.zLongitudinal(l.k), l }));
  const entre = (lista, v) => { const s = [...lista].sort((p, q) => p.v - q.v); for (let k = 0; k < s.length - 1; k++) if (v >= s[k].v && v <= s[k + 1].v) return [s[k], s[k + 1]]; return null; };
  const ex = entre(xs, ref.x), ez = entre(zs, ref.z);
  if (ex && ez) salida.manzana = `entre ${ex[0].t.nombre} y ${ex[1].t.nombre} (hoy ${ex[0].t.actual} y ${ex[1].t.actual}), y entre ${ez[0].l.nombre} y ${ez[1].l.nombre} (hoy ${ez[0].l.actual} y ${ez[1].l.actual})`;
  salida.cerca = LUGARES.filter((L) => L.pos && Math.hypot(L.pos[0] - ref.x, L.pos[1] - ref.z) < 60).map((L) => `${L.id} (${Math.round(Math.hypot(L.pos[0] - ref.x, L.pos[1] - ref.z))} m)`);
}
// la plantilla para pegar al final de LUGARES en js/data.js (todo lo que no venga de una fuente queda marcado SUPUESTO)
if (ref) salida.plantilla = `  {
    id: 'CLAVE', nombre: 'NOMBRE', tipo: 'edificio', pos: [${ref.x}, ${ref.z}], rot: 0, tam: [20, 20], altura: 6, // tam, altura: SUPUESTO hasta tener medida
    certeza: 'aproximado', fuentes: ['S..'],
    fechas: 'AÑOS (con fuente)', anios: [null, null],
    descripcion: 'Oraciones cortas, en pasado, con el dato concreto.',
    fotos: [{ archivo: 'fotos/CLAVE.jpg', pie: 'Qué se ve', autor: '…', fecha: '…', licencia: '…', url: '…' }],
  },`;
if (salida.esquinaHoy?.diferencia_m > 15) salida.aviso = 'La esquina de 1810 y la de hoy difieren más de 15 m: revisar antes de ubicar.';
if (salida.punto?.distanciaEsquina_m > 60) salida.aviso = 'El punto queda a más de 60 m de la esquina indicada: alguno de los dos está mal.';
console.log(JSON.stringify(salida, null, 2));
