// Estatua ecuestre de Artigas (v0.11b): se «esculpe» como una función de distancia (SDF) hecha con
// elipsoides y conos redondeados unidos con uniones suaves (smin), y se convierte en malla con
// «surface nets». Así la superficie es continua, sin costuras ni tapas, como un bronce.
//   node tools/estatua_artigas.mjs [paso]   → data/estatua_artigas.bin y .b64.txt (paso usado: 0,015)
// Unidades: metros de un caballo de ~1,6 m a la cruz (después el visor la escala a su alto real).
// x = adelante (hacia donde mira el caballo), y = arriba, z = a la izquierda del jinete.
// Pose y ropa tomadas A OJO de fotos de Commons (S59): Artigas con la cabeza descubierta, erguido,
// capote sobre los hombros que cae atrás sobre el anca, casaca, botas altas en los estribos, las
// dos manos bajas con las riendas; el caballo al paso con la mano izquierda alzada y doblada, el
// cuello arqueado, la cabeza recogida, crin y cola larga, mandil bajo la montura.
// Es una REPRESENTACIÓN, no un escaneo de la obra de Zanelli: no hay escaneo libre (búsqueda del 25/11/2026).
import fs from 'node:fs';

const PASO = +(process.argv[2] || 0.016);

// ---------- primitivas ----------
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
function elip(c, r) {           // aproximación de Inigo Quilez (buena cerca de la superficie)
  return (p) => {
    const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2];
    const k0 = len3(x, y, z), k1 = len3(x / r[0], y / r[1], z / r[2]);
    return k0 * (k0 - 1) / (k1 || 1e-9);
  };
}
// cono redondeado entre a (radio ra) y b (radio rb); `aplast` escala z (secciones ovaladas)
function cono(a, b, ra, rb, aplast = 1) {
  return (p) => {
    const q = [p[0], p[1], a[2] + (p[2] - a[2]) / aplast];
    const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / aplast;
    const px = q[0] - a[0], py = q[1] - a[1], pz = q[2] - a[2];
    const L2 = bx * bx + by * by + bz * bz;
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / L2));
    const r = ra + (rb - ra) * h;
    return len3(px - bx * h, py - by * h, pz - bz * h) - r;
  };
}
// cadena de conos por varios puntos y radios
const cadena = (pts, rs, aplast = 1) => pts.slice(1).map((b, i) => cono(pts[i], b, rs[i], rs[i + 1], aplast));
function caja(c, h, r = 0) {
  return (p) => {
    const qx = Math.abs(p[0] - c[0]) - h[0] + r, qy = Math.abs(p[1] - c[1]) - h[1] + r, qz = Math.abs(p[2] - c[2]) - h[2] + r;
    return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const unir = (fs, k) => (p) => { let d = fs[0](p); for (let i = 1; i < fs.length; i++) d = smin(d, fs[i](p), k); return d; };
const espejo = (f) => (p) => f([p[0], p[1], Math.abs(p[2])]);     // simetría izquierda/derecha

// ---------- caballo ----------
const tronco = unir([
  elip([0.0, 1.2, 0], [0.62, 0.35, 0.3]),            // barril
  elip([0.0, 1.05, 0], [0.48, 0.2, 0.26]),           // vientre
  elip([0.56, 1.13, 0], [0.3, 0.34, 0.26]),          // pecho
  espejo(elip([0.47, 1.24, 0.12], [0.25, 0.3, 0.15])),   // paletas
  elip([0.42, 1.47, 0], [0.22, 0.1, 0.1]),           // cruz
  espejo(elip([-0.55, 1.24, 0.13], [0.33, 0.33, 0.17])), // ancas
  elip([-0.58, 1.42, 0], [0.32, 0.12, 0.19]),        // grupa
  elip([-0.86, 1.33, 0], [0.12, 0.15, 0.16]),        // nalgas
], 0.12);
const cuello = unir([
  ...cadena([[0.6, 1.33, 0], [0.86, 1.68, 0], [1.03, 1.95, 0], [1.1, 2.06, 0]], [0.25, 0.19, 0.15, 0.13], 0.72),
  cono([0.56, 1.55, 0], [1.04, 2.06, 0], 0.08, 0.06, 0.6),       // crin
], 0.1);
const cabeza = unir([
  cono([1.12, 2.06, 0], [1.36, 1.7, 0], 0.115, 0.075, 0.72),
  elip([1.13, 1.94, 0], [0.12, 0.12, 0.085]),         // quijada
  elip([1.37, 1.69, 0], [0.075, 0.07, 0.07]),         // belfos
  espejo(elip([1.16, 2.02, 0.07], [0.04, 0.03, 0.03])),   // arcos de los ojos
  espejo(cono([1.09, 2.1, 0.05], [1.06, 2.25, 0.075], 0.03, 0.008)), // orejas
  cono([1.11, 2.1, 0], [1.18, 2.02, 0], 0.03, 0.02),  // copete
], 0.045);
// patas: [hombro/codo, rodilla/corvejón, menudillo, casco]; r = [arriba, rodilla, caña, menudillo]
function pata(p, r) {
  const [a, b, c, d] = p;
  return unir([
    cono(a, b, r[0], r[1]), elip(b, [r[1] * 1.05, r[1] * 1.1, r[1]]),
    cono(b, c, r[2], r[2] * 0.95), elip(c, [r[3], r[3] * 0.9, r[3]]),
    cono(c, [d[0], d[1] + 0.05, d[2]], r[3] * 0.75, r[3] * 0.85),
    (q) => Math.max(cono([d[0] - 0.01, d[1] + 0.07, d[2]], [d[0] + 0.015, d[1], d[2]], 0.05, 0.065)(q), -(q[1] - d[1])),   // casco, plano abajo
  ], 0.035);
}
const manoDer = pata([[0.6, 1.02, -0.16], [0.6, 0.55, -0.16], [0.6, 0.15, -0.16], [0.63, 0.0, -0.16]], [0.11, 0.062, 0.043, 0.054]);
const manoIzq = pata([[0.62, 1.02, 0.16], [0.86, 0.74, 0.17], [0.77, 0.46, 0.17], [0.83, 0.37, 0.17]], [0.11, 0.062, 0.043, 0.054]);
const pataDer = pata([[-0.5, 1.0, -0.17], [-0.74, 0.56, -0.17], [-0.69, 0.15, -0.17], [-0.67, 0.0, -0.17]], [0.14, 0.07, 0.046, 0.056]);
const pataIzq = pata([[-0.48, 1.0, 0.17], [-0.63, 0.56, 0.17], [-0.53, 0.15, 0.17], [-0.49, 0.0, 0.17]], [0.14, 0.07, 0.046, 0.056]);
const cola = unir(cadena([[-0.9, 1.4, 0], [-1.02, 1.18, 0.01], [-1.05, 0.85, 0.03], [-1.0, 0.55, 0.04]], [0.06, 0.1, 0.095, 0.05], 0.6), 0.05);
const caballo = unir([tronco, cuello, cabeza, manoDer, manoIzq, pataDer, pataIzq, cola], 0.06);
// mandil: una lámina que se pega al cuerpo, recortada por una caja
const mandil = (p) => Math.max(Math.abs(tronco(p) - 0.018) - 0.011, caja([0.04, 1.36, 0], [0.36, 0.26, 0.4], 0.04)(p));
const montura = unir([elip([0.04, 1.565, 0], [0.3, 0.055, 0.23]), elip([-0.22, 1.6, 0], [0.06, 0.07, 0.2]), elip([0.3, 1.59, 0], [0.06, 0.06, 0.14])], 0.04);

// ---------- jinete ----------
const piernas = espejo(unir([
  cono([0.03, 1.69, 0.13], [0.31, 1.5, 0.35], 0.105, 0.08),          // muslo
  elip([0.31, 1.5, 0.35], [0.08, 0.08, 0.075]),                       // rodilla
  cono([0.31, 1.5, 0.35], [0.27, 1.06, 0.36], 0.075, 0.06),           // caña de la bota
  cono([0.3, 1.58, 0.355], [0.32, 1.42, 0.36], 0.085, 0.08),          // boca de la bota
  cono([0.25, 1.02, 0.36], [0.41, 0.99, 0.36], 0.055, 0.04),          // pie
  caja([0.3, 0.96, 0.36], [0.08, 0.012, 0.05], 0.008),                // estribo
], 0.03));
const torso = unir([
  elip([0.02, 1.69, 0], [0.17, 0.12, 0.19]),           // asiento
  cono([0.02, 1.74, 0], [0.04, 2.15, 0], 0.17, 0.19, 1.25),
  elip([0.08, 2.05, 0], [0.13, 0.17, 0.2]),            // pecho
  elip([-0.04, 1.75, 0], [0.2, 0.1, 0.25]),            // faldones de la casaca
  espejo(elip([0.03, 2.2, 0.19], [0.09, 0.08, 0.1])),  // hombros
  cono([0.05, 2.22, 0], [0.06, 2.38, 0], 0.065, 0.058), // cuello
  elip([0.09, 2.27, 0], [0.06, 0.05, 0.11]),           // cuello alto de la casaca
], 0.05);
const brazos = espejo(unir([
  cono([0.03, 2.19, 0.23], [0.1, 1.95, 0.27], 0.065, 0.055),
  cono([0.1, 1.95, 0.27], [0.32, 1.86, 0.12], 0.052, 0.045),
  elip([0.35, 1.855, 0.1], [0.055, 0.045, 0.045]),     // mano (con las riendas)
], 0.03));
const cara = unir([
  elip([0.08, 2.5, 0], [0.105, 0.13, 0.095]),          // cabeza
  elip([0.05, 2.555, 0], [0.11, 0.095, 0.103]),        // pelo
  elip([-0.0, 2.47, 0], [0.07, 0.11, 0.085]),          // nuca y pelo atrás
  cono([0.175, 2.52, 0], [0.198, 2.47, 0], 0.016, 0.022), // nariz
  elip([0.17, 2.54, 0], [0.02, 0.014, 0.06]),          // cejas
  elip([0.155, 2.415, 0], [0.04, 0.035, 0.05]),        // mentón
  espejo(elip([0.06, 2.5, 0.095], [0.025, 0.035, 0.012])), // orejas
], 0.025);
// capote: lámina que envuelve hombros y espalda y cae atrás, abierta adelante
const capoteForma = unir([elip([-0.03, 2.0, 0], [0.25, 0.36, 0.31]), elip([-0.16, 1.72, 0], [0.24, 0.16, 0.34])], 0.12);
const capote = (p) => Math.max(Math.abs(capoteForma(p)) - 0.016, p[0] - 0.07 + (2.3 - p[1]) * 0.12, p[1] - 2.26, 1.6 - p[1]);
const cuelloCapote = (p) => Math.max(Math.abs(elip([0.0, 2.24, 0], [0.15, 0.06, 0.25])(p)) - 0.015, p[0] - 0.1);
const jinete = unir([piernas, torso, brazos, cara, capote, cuelloCapote], 0.02);

const estatua = (p) => Math.min(smin(caballo(p), Math.min(mandil(p), montura(p)), 0.015), jinete(p));

// ---------- surface nets ----------
const X0 = -1.2, X1 = 1.55, Y0 = -0.02, Y1 = 2.72, Z0 = -0.58, Z1 = 0.58;
const nx = Math.ceil((X1 - X0) / PASO) + 1, ny = Math.ceil((Y1 - Y0) / PASO) + 1, nz = Math.ceil((Z1 - Z0) / PASO) + 1;
const F = new Float32Array(nx * ny * nz);
const at = (i, j, k) => (k * ny + j) * nx + i;
const t0 = Date.now();
for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
  F[at(i, j, k)] = estatua([X0 + i * PASO, Y0 + j * PASO, Z0 + k * PASO]);
console.log('campo', nx, ny, nz, (Date.now() - t0) + ' ms');
const vid = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
const cid = (i, j, k) => (k * (ny - 1) + j) * (nx - 1) + i;
const pos = [];
const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const OFF = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
  const v = OFF.map(([a, b, c]) => F[at(i + a, j + b, k + c)]);
  let neg = 0; for (const x of v) if (x < 0) neg++;
  if (neg === 0 || neg === 8) continue;
  let sx = 0, sy = 0, sz = 0, n = 0;
  for (const [a, b] of E) {
    if ((v[a] < 0) === (v[b] < 0)) continue;
    const t = v[a] / (v[a] - v[b]);
    const A = OFF[a], B = OFF[b];
    sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; n++;
  }
  vid[cid(i, j, k)] = pos.length / 3;
  pos.push(X0 + (i + sx / n) * PASO, Y0 + (j + sy / n) * PASO, Z0 + (k + sz / n) * PASO);
}
const idx = [];
const quad = (a, b, c, d, flip) => { if ([a, b, c, d].some((q) => q < 0)) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
  const s0 = F[at(i, j, k)] < 0;
  if (i < nx - 1 && s0 !== (F[at(i + 1, j, k)] < 0)) quad(vid[cid(i, j - 1, k - 1)], vid[cid(i, j, k - 1)], vid[cid(i, j, k)], vid[cid(i, j - 1, k)], !s0);
  if (j < ny - 1 && s0 !== (F[at(i, j + 1, k)] < 0)) quad(vid[cid(i - 1, j, k - 1)], vid[cid(i - 1, j, k)], vid[cid(i, j, k)], vid[cid(i, j, k - 1)], !s0);
  if (k < nz - 1 && s0 !== (F[at(i, j, k + 1)] < 0)) quad(vid[cid(i - 1, j - 1, k)], vid[cid(i, j - 1, k)], vid[cid(i, j, k)], vid[cid(i - 1, j, k)], !s0);
}
// guardar: cabecera [nV u32, nI u32, min xyz f32, escala f32], posiciones int16 cuantizadas, índices u32
const nV = pos.length / 3, nI = idx.length;
const minX = X0, minY = Y0, minZ = Z0, esc = Math.max(X1 - X0, Y1 - Y0, Z1 - Z0) / 65535;
const buf = Buffer.alloc(24 + nV * 6 + (nV * 6) % 4 + nI * 4);
buf.writeUInt32LE(nV, 0); buf.writeUInt32LE(nI, 4); buf.writeFloatLE(minX, 8); buf.writeFloatLE(minY, 12); buf.writeFloatLE(minZ, 16); buf.writeFloatLE(esc, 20);
let o = 24;
for (let q = 0; q < nV; q++) { buf.writeUInt16LE(Math.round((pos[q * 3] - minX) / esc), o); buf.writeUInt16LE(Math.round((pos[q * 3 + 1] - minY) / esc), o + 2); buf.writeUInt16LE(Math.round((pos[q * 3 + 2] - minZ) / esc), o + 4); o += 6; }
o += (nV * 6) % 4;
for (const q of idx) { buf.writeUInt32LE(q, o); o += 4; }
fs.writeFileSync(new URL('../data/estatua_artigas.bin', import.meta.url), buf);
// el visor publicado sólo sirve texto: la misma malla en base64
fs.writeFileSync(new URL('../data/estatua_artigas.b64.txt', import.meta.url), buf.toString('base64'));
console.log('vértices', nV, 'triángulos', nI / 3, 'bytes', buf.length, (Date.now() - t0) + ' ms');
