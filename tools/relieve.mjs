// Relieve: curvas de nivel cada 2 m (S35) -> grilla de alturas en metros del modelo.
//   node tools/relieve.mjs        → data/relieve.json
// Idea tomada del visor de Buenos Aires (S33), que usa las curvas de nivel de su ciudad.
// Las curvas de S35 salen de un modelo de elevación de ~90 m (probablemente SRTM): miden el suelo de
// hoy, con edificios y rellenos. Por eso la grilla se suaviza mucho (sólo interesa la forma de la loma)
// y fuera de la costa de 1810 la altura es cero (allí había agua).
import fs from 'node:fs';
import { aModelo } from '../js/geo.js';
import { COSTA, ESTE_HOY } from '../js/data.js';

const geo = JSON.parse(fs.readFileSync(new URL('../fuentes/relieve/montevideo_a2mts.geojson', import.meta.url), 'utf8'));
const G = { x0: -1500, z0: -800, paso: 10, nx: 311, nz: 171 };   // cubre x -1500..1600, z -800..900
// v0.13: la grilla «de hoy» (data/relieve_hoy.json) cubre también la tierra ganada (puerto, Rambla Sur) y el este
const G2 = { x0: -2200, z0: -2000, paso: 10, nx: 466, nz: 291 };   // x -2200..2450 (29/12/2026: antes 1600), z -2000..900
// puntos de las curvas, densificados cada ~10 m
const pts = [];
for (const f of geo.features) {
  if (f.geometry.type !== 'LineString') continue;
  const e = f.properties.ELEV; const c = f.geometry.coordinates.map(([lon, lat]) => aModelo(lat, lon));
  if (!c.some(([x, z]) => x > G2.x0 - 400 && x < G2.x0 + G2.paso * G2.nx + 400 && z > G2.z0 - 400 && z < G2.z0 + G2.paso * G2.nz + 400)) continue;
  for (let i = 0; i < c.length - 1; i++) {
    const [a, b] = [c[i], c[i + 1]]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.ceil(L / 10));
    for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, e]);
  }
}
console.log('puntos de curvas', pts.length);
// índice por celdas de 50 m para buscar vecinos
const C = 50, idx = new Map();
for (const p of pts) { const k = `${Math.floor(p[0] / C)},${Math.floor(p[1] / C)}`; if (!idx.has(k)) idx.set(k, []); idx.get(k).push(p); }
// costa de 1810 (tierra = entre la costa norte y la sur)
const tierra = [...COSTA.norte, ...COSTA.sur];
const dentro = (x, z) => { let c = false; for (let i = 0, j = tierra.length - 1; i < tierra.length; j = i++) { const [xi, zi] = tierra[i], [xj, zj] = tierra[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const distCosta = (x, z) => { let d = 1e9; for (let i = 0; i < tierra.length - 1; i++) { const [ax, az] = tierra[i], [bx, bz] = tierra[i + 1]; const vx = bx - ax, vz = bz - az; const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; };

// 1) interpolación: promedio pesado de los puntos de curva a menos de 150 m (pesos 1/d²)
const H = new Float32Array(G.nx * G.nz);
for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) {
  const x = G.x0 + i * G.paso, z = G.z0 + j * G.paso;
  let sw = 0, sh = 0;
  for (let r = 1; r <= 3 && sw === 0; r++) {
    const cx = Math.floor(x / C), cz = Math.floor(z / C);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (const p of idx.get(`${cx + a},${cz + b}`) || []) {
      const d2 = (p[0] - x) ** 2 + (p[1] - z) ** 2 + 25; const w = 1 / d2; sw += w; sh += w * p[2];
    }
  }
  H[j * G.nx + i] = sw ? sh / sw : 0;
}
// 2) suavizado fuerte (desenfoque de caja repetido ≈ gaussiano de ~40 m)
function blur(A, r) {
  const B = new Float32Array(A.length);
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const ii = Math.min(G.nx - 1, Math.max(0, i + k)); s += A[j * G.nx + ii]; n++; } B[j * G.nx + i] = s / n; }
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const jj = Math.min(G.nz - 1, Math.max(0, j + k)); s += B[jj * G.nx + i]; n++; } A[j * G.nx + i] = s / n; }
}
// 2a) quitar el bulto de los edificios: apertura morfológica (mínimo y después máximo en 60 m).
//     Un modelo de superficie mide los techos; lo que es más angosto que 120 m y sobresale, se recorta.
//     Es un SUPUESTO de método: el resultado sigue siendo aproximado.
function morf(A, r, f) {
  const B = new Float32Array(A.length), Cc = new Float32Array(A.length);
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { let v = A[j * G.nx + i]; for (let k = -r; k <= r; k++) { const ii = Math.min(G.nx - 1, Math.max(0, i + k)); v = f(v, A[j * G.nx + ii]); } B[j * G.nx + i] = v; }
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { let v = B[j * G.nx + i]; for (let k = -r; k <= r; k++) { const jj = Math.min(G.nz - 1, Math.max(0, j + k)); v = f(v, B[jj * G.nx + i]); } Cc[j * G.nx + i] = v; }
  A.set(Cc);
}
const crudo = Float32Array.from(H);
morf(H, 6, Math.min); morf(H, 6, Math.max);
for (let k = 0; k < 3; k++) blur(H, 3);
// 3) agua de 1810 a cero y rampa de 25 m desde la orilla
const out = new Int16Array(G.nx * G.nz);
let max = 0;
for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) {
  const x = G.x0 + i * G.paso, z = G.z0 + j * G.paso;
  let h = Math.max(0, H[j * G.nx + i]);
  if (!dentro(x, z)) h = 0; else { const d = distCosta(x, z); h *= Math.min(1, d / 25); }
  out[j * G.nx + i] = Math.round(h * 10); max = Math.max(max, h);
}
const b64 = Buffer.from(out.buffer).toString('base64');
fs.mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../data/relieve.json', import.meta.url), JSON.stringify({ ...G, unidad: 'decímetros', fuente: 'S35', h: b64 }));
const at = (x, z) => out[Math.round((z - G.z0) / G.paso) * G.nx + Math.round((x - G.x0) / G.paso)] / 10;
const atC = (x, z) => crudo[Math.round((z - G.z0) / G.paso) * G.nx + Math.round((x - G.x0) / G.paso)].toFixed(1);
console.log('sin recortar: Puerta', atC(0, 0), 'Plaza Matriz', atC(-240, -50));
console.log('máximo', max.toFixed(1), 'm · Puerta', at(0, 0), '· Plaza Matriz', at(-240, -50), '· Mercado del Puerto', at(-920, -330), '· Cubo del Sur', at(-388, 340), '· KB', (b64.length / 1024).toFixed(0));

// ---------------------------------------------------------------------------------------------------------
// v0.13 (Gus: «está raro ese desnivel en 2026»): la grilla de 1810 corta a cero en la costa de 1810, también en su
// cierre artificial del este (x = 1400) y frente a la tierra ganada: en 2026 eso hacía barrancos de hasta 40 m.
// La grilla «de hoy» usa la misma interpolación sobre la tierra de 1810 MÁS la de hoy (costaHoy de OSM, la
// tierra al norte del puerto), y la rampa de 25 m va sólo hasta la costa de hoy (sin los bordes de la consulta).
// La usa todo lo que es de 1860 en adelante (js/relieve.js). SUPUESTO de método, como la otra: aproximada.
{
  const osm = JSON.parse(fs.readFileSync(new URL('../data/osm2026.json', import.meta.url), 'utf8'));
  let puerto = null; try { puerto = JSON.parse(fs.readFileSync(new URL('../data/puerto2026.json', import.meta.url), 'utf8')); } catch {}
  const { x0: ex0, x1: ex1, z0: ez0, z1: ez1 } = ESTE_HOY;   // sin esto la altura caía a cero en x = 1477: un barranco de hasta 45 m
  const anillos = [tierra, osm.costaHoy, [[ex0, ez0], [ex1, ez0], [ex1, ez1], [ex0, ez1]], ...(puerto?.tierraNorte ? [puerto.tierraNorte] : [])];
  const enAnillo = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const enTierra = (x, z) => anillos.some((p) => enAnillo(x, z, p));
  // costa de hoy: los bordes de costaHoy y de la tierra del norte que no son el cierre de la consulta (rectas
  // sobre el borde de la caja) ni el cierre este de 1810
  const xs = osm.costaHoy.map((p) => p[0]), zs = osm.costaHoy.map((p) => p[1]);
  const borde = (a, b) => [Math.min(...xs), Math.max(...xs)].some((v) => Math.abs(a[0] - v) < 1 && Math.abs(b[0] - v) < 1) || [Math.min(...zs), Math.max(...zs)].some((v) => Math.abs(a[1] - v) < 1 && Math.abs(b[1] - v) < 1);
  const segs = [];
  for (const p of [osm.costaHoy, ...(puerto?.tierraNorte ? [puerto.tierraNorte.slice(0, -3)] : [])]) for (let i = 0; i + 1 < p.length; i++) if (!borde(p[i], p[i + 1])) segs.push([p[i], p[i + 1]]);
  const dHoy = (x, z) => { let d = 1e9; for (const [[ax, az], [bx, bz]] of segs) { const vx = bx - ax, vz = bz - az; const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; };
  const N = G2.nx * G2.nz, A = new Float32Array(N);
  for (let j = 0; j < G2.nz; j++) for (let i = 0; i < G2.nx; i++) {
    const x = G2.x0 + i * G2.paso, z = G2.z0 + j * G2.paso; let sw = 0, sh = 0;
    for (let r = 1; r <= 3 && sw === 0; r++) { const cx = Math.floor(x / C), cz = Math.floor(z / C);
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (const p of idx.get(`${cx + a},${cz + b}`) || []) { const w = 1 / ((p[0] - x) ** 2 + (p[1] - z) ** 2 + 25); sw += w; sh += w * p[2]; } }
    A[j * G2.nx + i] = sw ? sh / sw : 0;
  }
  const pasada = (A, r, f, eje) => { const B = new Float32Array(N); for (let j = 0; j < G2.nz; j++) for (let i = 0; i < G2.nx; i++) { let v = f === 'm' ? 0 : A[j * G2.nx + i], n = 0; for (let k = -r; k <= r; k++) { const ii = eje ? i : Math.min(G2.nx - 1, Math.max(0, i + k)), jj = eje ? Math.min(G2.nz - 1, Math.max(0, j + k)) : j; const w = A[jj * G2.nx + ii]; if (f === 'm') { v += w; n++; } else v = f(v, w); } B[j * G2.nx + i] = f === 'm' ? v / n : v; } return B; };
  let H2 = A;
  for (const f of [Math.min, Math.max]) { H2 = pasada(H2, 6, f, 0); H2 = pasada(H2, 6, f, 1); }
  for (let k = 0; k < 3; k++) { H2 = pasada(H2, 3, 'm', 0); H2 = pasada(H2, 3, 'm', 1); }
  const out2 = new Int16Array(N);
  for (let j = 0; j < G2.nz; j++) for (let i = 0; i < G2.nx; i++) {
    const x = G2.x0 + i * G2.paso, z = G2.z0 + j * G2.paso;
    let h = Math.max(0, H2[j * G2.nx + i]);
    if (!enTierra(x, z)) h = 0; else h *= Math.min(1, dHoy(x, z) / 25);
    out2[j * G2.nx + i] = Math.round(h * 10);
  }
  const b2 = Buffer.from(out2.buffer).toString('base64');
  fs.writeFileSync(new URL('../data/relieve_hoy.json', import.meta.url), JSON.stringify({ ...G2, unidad: 'decímetros', fuente: 'S35', nota: 'Relieve de hoy: tierra de 1810 más la ganada (OSM), rampa sólo a la costa de hoy.', h: b2 }));
  const at2 = (x, z) => out2[Math.round((z - G2.z0) / G2.paso) * G2.nx + Math.round((x - G2.x0) / G2.paso)] / 10;
  console.log('hoy: Puerta', at2(0, 0), '· este (1390, 0)', at2(1390, 0), '(1450, 0)', at2(1450, 0), '· sur (1000, 480)', at2(1000, 480), '(1000, 560)', at2(1000, 560), '· puerto (-900, -600)', at2(-900, -600), '· KB', (b2.length / 1024).toFixed(0));
}
