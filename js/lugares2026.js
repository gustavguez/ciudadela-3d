// =====================================================================
//  Mercado del Puerto, Aduana y Templo Inglés como están hoy (2026)
// ---------------------------------------------------------------------
//  Gus: los lugares modelados a mano de Uruguay 3D, traídos a 2026.
//  DATO: la planta (Intendencia, S79; OpenStreetMap, S56) y las alturas
//  del relevamiento aéreo de 2024 (S80): muros, naves, cumbreras y torre.
//  APROXIMADO: arcos, ventanas, columnas y cornisas, a ojo de fotos (S84).
//  SUPUESTO: el piso de cada uno sobre el suelo del modelo, y los colores.
//  Los tres son anteriores a 2026, pero acá se dibujan sólo en ese año:
//  no hay en el modelo fuentes de cómo eran en cada época.
// =====================================================================
import * as THREE from 'three';
import { QuadBuilder } from './geom.js';
import { aModelo } from './geo.js';
import { alturaHoy } from './relieve.js';
import { Paredes, C as CV, RENTA, FRENTE } from './fachadas2026.js';

const { cos, sin, PI, atan2, hypot, floor, min, max } = Math;
const C = (h) => new THREE.Color(h), FACHADA = CV(0xe6dcc6);
const CREMA = C(0xeadfc8), CALIZA = C(0xd9d2c2), ROJIZA = C(0xc4a08e), CHAPA = C(0xb3b1aa), NEGRO = C(0x3f3a35), BLANCO = C(0xf0ebe0), VIDRIO = C(0x5b6870), MADERA = C(0x7a4a34);

// Las medidas a mano están en los metros de Uruguay 3D (al este y al sur de este punto); acá pasan a los del modelo.
const [LAT0, LON0] = [-34.9058916, -56.1861], K = PI / 180 * 6371008.8, KX = K * cos(LAT0 * PI / 180);
const U = (x, z) => aModelo(LAT0 - z / K, LON0 + x / KX);
const giroU = (g) => { const [ax, az] = U(0, 0), [bx, bz] = U(cos(g), -sin(g)); return atan2(-(bz - az), bx - ax); };

const area = (r) => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const medio = (p) => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
// lados de una planta, vistos de afuera de izquierda a derecha
const lados = (p) => { const r = area(p) < 0 ? p : [...p].reverse(); return r.map((a, i) => [a, r[(i + 1) % r.length]]); };

// Arma las piezas en el marco propio de cada frente (+z sale hacia la calle, y desde el piso).
class Pieza {
  constructor() { this.liso = new QuadBuilder(); this.fachada = new Paredes(); this.m = new THREE.Matrix4(); }
  marco(x, y, z, giro = 0) { this.m.makeRotationY(giro).setPosition(x, y, z); return this; }
  marcoU(x, y, z, giro) { const [a, b] = U(x, z); return this.marco(a, y, b, giroU(giro)); }
  en(x, z, giro, f) { const m = this.m; this.m = m.clone().multiply(new THREE.Matrix4().makeRotationY(giro).setPosition(x, 0, z)); f(); this.m = m; }
  p(a) { return new THREE.Vector3(...a).applyMatrix4(this.m).toArray(); }
  tri(a, b, c, col) { this.liso.tri([a, b, c].map((q) => this.p(q)), [[0, 0], [1, 0], [1, 1]], col); }
  cuad(a, b, c, d, col) { this.liso.quad([a, b, c, d].map((q) => this.p(q)), [[0, 0], [1, 0], [1, 1], [0, 1]], col); }
  caja(x0, y0, z0, x1, y1, z1, col, techo = col) {
    this.cuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col); this.cuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    this.cuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col); this.cuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
    this.cuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], techo); this.cuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
  }
  // cuerpo de revolución: perfil [[radio, y], …] de abajo hacia arriba
  torno(x, z, perfil, col, n = 12) {
    for (let i = 0; i < n; i++) { const t0 = i / n * 2 * PI, t1 = (i + 1) / n * 2 * PI, P = (r, t, y) => [x + r * cos(t), y, z - r * sin(t)];
      for (let k = 0; k + 1 < perfil.length; k++) { const [r0, y0] = perfil[k], [r1, y1] = perfil[k + 1];
        if (r0 > 1e-4) this.tri(P(r0, t0, y0), P(r0, t1, y0), P(r1, t1, y1), col); if (r1 > 1e-4) this.tri(P(r0, t0, y0), P(r1, t1, y1), P(r1, t0, y1), col); } }
  }
  arco(x, y0, y1, r, z, col) { this.cuad([x - r, y0, z], [x + r, y0, z], [x + r, y1, z], [x - r, y1, z], col); for (let i = 0; i < 12; i++) { const a = i / 12 * PI, b = (i + 1) / 12 * PI; this.tri([x, y1, z], [x + r * cos(a), y1 + r * sin(a), z], [x + r * cos(b), y1 + r * sin(b), z], col); } }
  hueco(x, y0, y1, r, z, col, marco = 0.25) { this.arco(x, y0, y1, r + marco, z + 0.05, col); this.arco(x, y0, y1, r, z + 0.12, NEGRO); }
  cornisa(x0, x1, z0, z1, y, h, d, col) { this.caja(x0 - d, y, z0 - d, x1 + d, y + h, z1 + d, col); }
  columna(x, z, y0, y1, r, col) { this.torno(x, z, [[r * 1.45, y0], [r * 1.45, y0 + r * 0.5], [r * 1.05, y0 + r * 0.9], [r * 0.86, y1 - r * 2.2], [r * 1.25, y1 - r * 1.2], [r * 1.45, y1 - r * 0.6], [r * 1.45, y1], [0, y1]], col, 14); }
  // techo a cuatro aguas
  cuatroAguas(x0, z0, x1, z1, y, alto, col, alero) {
    x0 -= alero; z0 -= alero; x1 += alero; z1 += alero; const k = min(x1 - x0, z1 - z0) / 2, cx = (x0 + x1) / 2, t = y + alto, p = [cx, t, z0 + k], q = [cx, t, z1 - k];
    const A = [x0, y, z1], B = [x1, y, z1], D = [x1, y, z0], E = [x0, y, z0]; this.tri(A, B, q, col); this.cuad(B, D, p, q, col); this.tri(D, E, p, col); this.cuad(E, A, q, p, col); this.cuad(E, D, B, A, col);
  }
  // paredes de una planta (en metros del modelo), con ventanas por piso si `piso` > 0, y techo plano
  prisma(p, huecos, y0, y1, col, piso = 0, techo = null) {
    const base = this.m.elements[13];
    for (const [k, an] of [p, ...huecos].entries()) for (const [a, b] of lados(an)) {
      const L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
      const s = k ? -1 : 1, n = [-(b[1] - a[1]) / L * s, 0, (b[0] - a[0]) / L * s], q = [[a[0], base + y0, a[1]], [b[0], base + y0, b[1]], [b[0], base + y1, b[1]], [a[0], base + y1, a[1]]];
      if (piso) this.fachada.pared(a, b, base + y0, base + y1, base, n[0], n[2], FACHADA, piso, Math.round(y1 / piso), RENTA, FRENTE, 0.31); else this.liso.quad(q, [[0, 0], [1, 0], [1, 1], [0, 1]], col, n);
    }
    if (!techo) return;
    const vs = [p, ...huecos].map((r) => r.map(([x, z]) => new THREE.Vector2(x, z))), todos = vs.flat();
    for (const t of THREE.ShapeUtils.triangulateShape(vs[0], vs.slice(1))) this.liso.tri(t.map((i) => [todos[i].x, base + y1, todos[i].y]), [[0, 0], [1, 0], [1, 1]], techo, [0, 1, 0]);
  }
}

// frente al sur, hacia la rambla. Alero a 13,5 m y cumbrera a 16,5 sobre el piso del pórtico (S80)
function templo(M) {
  const a = [-1605, 408.3], b = [-1590.6, 407.8], m = hypot(b[0] - a[0], b[1] - a[1]) / 2, w = m - 0.5, F = -41.4, col = C(0xe4d6b4);
  const [fx, fz] = U((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3);
  M.marcoU((a[0] + b[0]) / 2, alturaHoy(fx, fz) + 1.08, (a[1] + b[1]) / 2, atan2(a[1] - b[1], b[0] - a[0]));
  for (let i = 0; i < 6; i++) M.caja(-m - 0.2, -4, -1, m + 0.2, -i * 0.18, 0.9 + i * 0.45, ROJIZA);                       // escalinata de seis escalones (foto)
  M.caja(-w, -4, -7.5, w, 0, 0, ROJIZA); M.caja(-w, -6, F + 0.4, w, 12, -7, col); M.caja(-w, 11.4, F + 0.4, w, 13.2, -0.4, col); M.cornisa(-w, w, F + 0.4, -0.4, 13, 0.5, 0.55, CREMA);
  // techo a dos aguas con frontón al frente
  const z = -0.35, y = 13.5, alto = 3.1; for (const zz of [z, F]) M.tri([-m, y, zz], [m, y, zz], [0, y + alto, zz], col);
  for (const s of [-1, 1]) { const X = s * (m + 0.35); M.cuad([X, y, z + 0.4], [X, y, F], [0, y + alto + 0.3, F], [0, y + alto + 0.3, z + 0.4], CHAPA); M.cuad([X, y - 0.35, z + 0.4], [X, y, z + 0.4], [0, y + alto + 0.3, z + 0.4], [0, y + alto - 0.15, z + 0.4], CREMA); }
  M.caja(-0.09, 14.2, z, 0.09, 15.9, z + 0.12, CALIZA); M.caja(-0.45, 15.1, z, 0.45, 15.28, z + 0.12, CALIZA);           // la cruz del tímpano (foto)
  for (let i = 0; i < 4; i++) M.columna(-5.7 + i * 3.8, -1.3, 0, 11.4, 0.72, ROJIZA); for (const s of [-1, 1]) M.columna(s * 5.7, -4.6, 0, 11.4, 0.72, ROJIZA);
  M.caja(-1.5, 0, -7, 1.5, 5.4, -6.85, MADERA); M.caja(-2, 5.4, -7, 2, 6, -6.6, CREMA);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) M.en(s * w, -10.3 - i * 5.4, s * PI / 2, () => { M.hueco(0, 3.6, 7.4, 0.95, 0, CREMA, 0.3); for (const e of [-2.7, 2.7]) M.caja(e - 0.45, -1, 0, e + 0.45, 11.4, 0.22, col); });
  M.en(0, F + 0.4, PI, () => { for (const x of [-6, -2.4, 2.4, 6]) M.caja(x - 0.5, -1, 0, x + 0.5, 11.4, 0.3, col); });
}

// techo a 28,2 m sobre la calle, patios techados a 11 y torre hasta 72 con su cúpula (S80)
function aduana(M, e, suelo) {
  const col = C(0xeae2d0), y = suelo; M.marco(0, y, 0); M.prisma(e.p, e.h || [], -4, 28.2, col, 4.03, CALIZA); for (const h of e.h || []) M.prisma(h, [], 5, 11, col, 0, CHAPA);
  M.prisma(e.p, e.h || [], 28.2, 29, col);                                                                               // pretil
  // marco propio: esquina oeste, x hacia el fondo por el lado corto y z a lo largo del frente
  M.marcoU(-2416.7, y, -165.8, 0.3615); M.caja(1.2, 28, 8, 11, 31.4, 53, col, CALIZA); for (const z of [5, 75]) M.caja(33, 28, z - 0.5, 49, 34, z + 9, col, CALIZA);
  const cx = 5.6, cz = 42.7;
  M.caja(-0.45, -4, cz - 6.6, 11.4, 34, cz + 6.6, col); M.caja(0.4, 34, cz - 6, 11, 36.6, cz + 6, col); M.caja(0.6, 36, cz - 5.4, 10.6, 55, cz + 5.4, col); M.cornisa(0.6, 10.6, cz - 5.4, cz + 5.4, 54.4, 0.8, 0.35, col);
  M.caja(1.2, 55, cz - 4.8, 10, 61.4, cz + 4.8, col); M.cornisa(1.2, 10, cz - 4.8, cz + 4.8, 60.8, 0.6, 0.25, col);
  M.torno(cx, cz, [[4.2, 61.4], [4.1, 63.8], [4.5, 64.1], [4.5, 64.6], [3.7, 64.8], [3.6, 67], [3.1, 69], [2, 70.4], [0.6, 71.1], [0.3, 72.4], [0, 72.5]], BLANCO, 16);
  for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * PI; M.en(cx + 4.16 * cos(t), cz + 4.16 * sin(t), PI / 2 - t, () => M.cuad([-0.45, 61.9, 0.06], [0.45, 61.9, 0.06], [0.45, 63.5, 0.06], [-0.45, 63.5, 0.06], NEGRO)); }
  // la torre: tres filas de ventanas altas y un óculo arriba, en las cuatro caras (fotos)
  for (const [x, z, g, w] of [[0.6, cz, -PI / 2, 5.4], [cx, cz - 5.4, PI, 5], [10.6, cz, PI / 2, 5.4], [cx, cz + 5.4, 0, 5]]) M.en(x, z, g, () => {
    for (const u of [-1.9, 0, 1.9]) { for (let k = 0; k < 4; k++) M.cuad([u - 0.5, 37.6 + k * 3.5, 0.06], [u + 0.5, 37.6 + k * 3.5, 0.06], [u + 0.5, 39.8 + k * 3.5, 0.06], [u - 0.5, 39.8 + k * 3.5, 0.06], NEGRO); M.arco(u, 51.4, 52.6, 0.5, 0.06, NEGRO); }
    for (const s of [-1, 1]) M.caja(s * (w - 0.5) - 0.5, 34, 0, s * (w - 0.5) + 0.5, 54.4, 0.35, col); M.hueco(0, 56.4, 58.4, 1.1, -0.55, CREMA);
  });
  M.en(-0.45, cz, -PI / 2, () => { M.hueco(0, -0.2, 5, 2.2, 0, CALIZA, 0.6); for (const x of [-3.6, 0, 3.6]) for (let k = 0; k < 5; k++) M.cuad([x - 0.7, 9.4 + k * 4.1, 0.06], [x + 0.7, 9.4 + k * 4.1, 0.06], [x + 0.7, 11.8 + k * 4.1, 0.06], [x - 0.7, 11.8 + k * 4.1, 0.06], NEGRO); });
}

// muro del borde a 7,1 m, naves de 8,4 a 10,6 y pabellón del medio en tres escalones hasta 18 (S80)
function mercado(M, e, suelo) {
  const col = C(0xe8dcb9), y = suelo; M.marco(0, y, 0); M.prisma(e.p, e.h || [], -4, 7.1, col, 0, CHAPA);
  M.marcoU(-2370.4, y, -50.2, 0.4185); const X = [0.6, 5.8, 12.3, 19.5, 27, 35.4], z0 = 6.5, z1 = 78.5, h = 8.4, t = 10.6;
  for (let i = 0; i < 5; i++) { const a = X[i], c = X[i + 1], m = (a + c) / 2; M.caja(a, 6, z0, c, h, z1, BLANCO); M.cuad([a, h, z1], [m, t, z1], [m, t, z0], [a, h, z0], CHAPA); M.cuad([m, t, z1], [c, h, z1], [c, h, z0], [m, t, z0], CHAPA); M.tri([a, h, z1], [c, h, z1], [m, t, z1], VIDRIO); M.tri([c, h, z0], [a, h, z0], [m, t, z0], VIDRIO); }
  [[8.5, 27.8, 28, 51, 11.8, 1.4], [11.2, 25, 31, 48, 14.4, 1.4], [14.2, 22, 34.6, 44.6, 16.6, 1.5]].forEach(([a, c, d, f, al, k]) => { M.caja(a, 9, d, c, al, f, VIDRIO); for (const [px, pz] of [[a, d], [a, f], [c, d], [c, f]]) M.caja(px - 0.15, 9, pz - 0.15, px + 0.15, al, pz + 0.15, NEGRO); M.cuatroAguas(a, d, c, f, al, k, CHAPA, 0.5); });
  // los frentes: arcos a los lados de una entrada con frontón (foto del lado de la rambla)
  for (const [p, q] of lados(e.p)) {
    const L = hypot(q[0] - p[0], q[1] - p[1]); if (L < 30 || L > 60) continue;
    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, d = alturaHoy(mx, mz) - y;   // el terreno baja hacia el puerto: los vanos arrancan del suelo de cada punta
    M.marco(mx, y, mz, atan2(p[1] - q[1], q[0] - p[0]));
    M.cornisa(-L / 2, L / 2, -0.4, 0, 6.6, 0.5, 0.3, CREMA); const n = floor((L / 2 - 4.4) / 3.9); for (const s of [-1, 1]) for (let i = 0; i < n; i++) M.hueco(s * (6.2 + i * 3.9), 0.2 + d, min(3.6 + d, 4.9), 1.25, 0, CREMA);
    M.caja(-3.9, -3, -1.2, 3.9, 7.4, 0.4, col); M.tri([-4.2, 7.4, 0.4], [4.2, 7.4, 0.4], [0, 9.6, 0.4], col);
    M.cuad([-4.4, 7.3, 0.7], [0, 9.9, 0.7], [0, 9.9, -5], [-4.4, 7.3, -5], CHAPA); M.cuad([0, 9.9, 0.7], [4.4, 7.3, 0.7], [4.4, 7.3, -5], [0, 9.9, -5], CHAPA); M.hueco(0, d, min(4 + d, 5.4), 2.5, 0.4, CREMA, 0.4);
  }
}

const FICHAS = {
  i185680921: ['mercado_puerto', mercado, { nombre: 'Mercado del Puerto', fuentes: ['S79', 'S80', 'S83', 'S84'], fechas: 'Inaugurado el 10 de octubre de 1868 (S83). El modelo lo muestra sólo en 2026.',
    descripcion: 'Mercado de hierro y vidrio, con las piezas de hierro hechas en Liverpool (S83). La planta es de la Intendencia (S79). La altura del muro, de las naves y del pabellón del medio, de tres escalones, se midió en 2024 (S80). Los arcos y las entradas siguen una foto del frente a la rambla (S84) y se repiten en la otra punta: APROXIMADO. Los colores son a ojo.' }],
  r16180221: ['aduana_hoy', aduana, { nombre: 'Edificio de la Aduana', fuentes: ['S56', 'S80', 'S84', 'S85'], fechas: 'Proyecto de Jorge Herrán, ganador del concurso (S85). El modelo lo muestra sólo en 2026.',
    descripcion: 'La sede de la Aduana, frente al puerto. La planta y los dos patios son de OpenStreetMap (S56). La altura del cuerpo, de 28 metros, y la de la torre, de 72, se midieron en 2024 (S80); OpenStreetMap da menos. Las ventanas del cuerpo son genéricas, y las de la torre, la cúpula y la entrada siguen fotos (S84): APROXIMADO. No se encontró una fuente abierta firme con la fecha de la obra.' }],
  r15959025: ['templo_ingles', templo, { nombre: 'Templo Inglés', fuentes: ['S56', 'S80', 'S84'], fechas: 'El modelo lo muestra sólo en 2026.',
    descripcion: 'La catedral anglicana de la Santísima Trinidad, sobre la rambla. La planta es de OpenStreetMap (S56). El alero, a 13,5 metros del piso, y la cumbrera, a 16,5, se midieron en 2024 (S80). El pórtico de columnas rojizas, la escalinata y las ventanas siguen una foto (S84): APROXIMADO. No se encontró una fuente abierta firme con las fechas del templo.' }],
};

/** ¿Este cuerpo medido lo reemplaza un lugar modelado a mano? (js/hoy2026.js no lo levanta) */
export function tapadoPorLugar(medidos) {
  const huecos = medidos.edificios.filter((e) => FICHAS[e.id]).flatMap((e) => e.h || []), dentro = ([x, z], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, f] = p[j]; if ((b > z) !== (f > z) && x < ((d - a) * (z - b)) / (f - b) + a) c = !c; } return c; };
  return (e) => !!FICHAS[e.id] || huecos.some((h) => dentro(medio(e.p), h));   // los techos de los patios de la Aduana van con ella
}

export function buildLugares2026(medidos, { group, add }) {
  const liso = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); liso.userData.tipo = 'crudo';
  const fachada = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); fachada.userData.tipo = 'fachada';
  for (const e of medidos.edificios) {
    const F = FICHAS[e.id]; if (!F) continue;
    const [id, armar, info] = F, M = new Pieza(), pos = medio(e.p);
    armar(M, e, alturaHoy(...(id === 'aduana_hoy' ? U(-2416.7 + 42.7 * sin(0.3615) - 4, -165.8 + 42.7 * cos(0.3615)) : pos)));   // el piso: el de la puerta de la Aduana; en el Mercado, el del medio
    const g = group(id, 'aproximado', { id, certeza: 'aproximado', anios: [2026, null], pos, ...info });
    for (const [qb, m] of [[M.liso, liso], [M.fachada, fachada]]) {
      if (!qb.pos.length) continue;
      const me = new THREE.Mesh(qb.build(), m); me.castShadow = me.receiveShadow = true;
      me.userData.salible = true; me.userData.sinRelieve = true;   // ya está a la altura del suelo de hoy
      add(g, me, { solid: true });
    }
  }
}
