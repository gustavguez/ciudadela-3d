// =====================================================================
//  Teatro Solís (1856) y Palacio Salvo (1928) (v0.12)
// ---------------------------------------------------------------------
//  Gus: «palacio salvo y palacio solis, busca toda la información disponible
//  y material para armarlo bien». Investigación en
//  investigacion/research_notes/plaza_independencia_salvo_solis.md (S66, S67).
//  DATO: la planta de cada uno (OpenStreetMap, S56), las fechas, la altura
//  total del Salvo (105 m a la punta, OSM y es.wiki) y la de su torre
//  cuadrada (80 m, OSM), el pórtico de ocho columnas corintias con frontón
//  del Solís, la torre en la esquina oeste del Salvo.
//  SUPUESTO / APROXIMADO (no hay planos ni alzados libres): la altura de
//  cada cuerpo, los escalonamientos de la torre, cuántas ventanas y cómo,
//  los colores. Las fachadas son genéricas (un vano por paño).
// =====================================================================
import * as THREE from 'three';
import { flat, QuadBuilder, pointInPoly } from './geom.js';
import { COSTA } from './data.js';
import * as TX from './textures.js';

const mat = (tipo, opts) => { const m = new THREE.MeshLambertMaterial(opts); m.userData.tipo = tipo; return m; };
const areaF = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return a / 2; };

// paredes de un polígono entre y0 e y1, con UV por vano (bay m) y por piso (piso m): la textura es un vano
function paredes(p, y0, y1, bay, piso, m) {
  const q = areaF(p) < 0 ? p.slice().reverse() : p;
  const pos = [], uv = [], nor = [];
  for (let i = 0; i < q.length; i++) {
    const [x1, z1] = q[i], [x2, z2] = q[(i + 1) % q.length];
    const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.05) continue;
    const nx = (z2 - z1) / L, nz = -(x2 - x1) / L, u = Math.max(1, Math.round(L / bay)), v0 = y0 / piso, v1 = y1 / piso;
    // v0.13: triángulos A-C-B y A-D-C (antes A-B-C: la cara de afuera quedaba de espaldas y las paredes sólo se veían desde adentro)
    const A = [x1, y0, z1], B = [x2, y0, z2], C = [x2, y1, z2], D = [x1, y1, z1];
    for (const [P, t] of [[A, [0, v0]], [C, [u, v1]], [B, [u, v0]], [A, [0, v0]], [D, [0, v1]], [C, [u, v1]]]) { pos.push(...P); uv.push(...t); nor.push(nx, 0, nz); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; return me;
}
// recorta un polígono a x entre a y b (Sutherland-Hodgman, dos cortes)
function cortarX(p, a, b) {
  const corte = (pts, dentro, inter) => { const o = []; for (let i = 0; i < pts.length; i++) { const P = pts[i], Q = pts[(i + 1) % pts.length]; const dp = dentro(P), dq = dentro(Q); if (dp) o.push(P); if (dp !== dq) o.push(inter(P, Q)); } return o; };
  const ix = (x) => (P, Q) => [x, P[1] + (Q[1] - P[1]) * (x - P[0]) / (Q[0] - P[0])];
  return corte(corte(p, (P) => P[0] >= a, ix(a)), (P) => P[0] <= b, ix(b));
}
const caja = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; return b; };
const centroide = (p) => { let x = 0, z = 0; for (const [a, b] of p) { x += a; z += b; } return [x / p.length, z / p.length]; };
const HONDO = -4;   // las paredes arrancan 4 m bajo el suelo: el edificio sube entero y la pendiente no lo deja colgando

/**
 * @param osm  data/osm2026.json (las plantas)
 * @param ctx  { group, add, W } de world.js
 */
export function buildEdificiosCentro(osm, { group, add, W }, extra = {}) {
  if (!osm?.edificios) return;
  const porId = new Map(osm.edificios.map((e) => [e.id, e]));
  const solis = porId.get('relation/16099422'), salvo = porId.get('way/463297039');
  // lo que había antes en esos terrenos (casas del catastro de Capurro) se va el año de la obra (world.js)
  const reemplazo = (id, nombre, desde, poly) => { const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); (W.reemplazos ||= []).push({ id, nombre, desde, poly, centro: centroide(poly), caja: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }); };
  if (solis) reemplazo('teatro_solis', 'Teatro Solís', 1856, solis.p);
  if (salvo) reemplazo('palacio_salvo', 'Palacio Salvo', 1928, salvo.p);
  // el Palacio Estévez: OSM lo tiene sin nombre (way/386344066); las coordenadas de Wikipedia (34.907111 S,
  // 56.199389 O) caen adentro de esa planta
  const estevez = porId.get('way/386344066');
  if (estevez) reemplazo('palacio_estevez', 'Palacio Estévez', 1874, estevez.p);
  if (estevez) palacioEstevez(estevez.p, { group, add });
  if (solis) teatroSolis(solis.p, { group, add });
  if (salvo) palacioSalvo(salvo.p, porId.get('way/463297040')?.p, porId.get('way/463297041')?.p, { group, add });
  const relleno = rellenoCentro(osm.edificios, { group, add, W }, extra);
  tierraGanada(osm.costaHoy, { group, add });
  W.edificiosCentro = { solis: !!solis, salvo: !!salvo, estevez: !!estevez, relleno };
}

// ---------------------------------------------------------------------
//  Teatro Solís. Cuerpo central de Garmendia, fachada de Clemente César, inaugurado el 25/8/1856; alas de
//  Víctor Rabu (las fuentes dan de 1868 a 1885; se dibujan desde 1874, SUPUESTO). Frente al norte de la
//  cuadrícula (calle Buenos Aires y la plaza). Pórtico octástilo corintio con frontón y un sol naciente.
// ---------------------------------------------------------------------
function teatroSolis(P, { group, add }) {
  const crema = '#e7dcc6';
  const facA = mat('pintado', { map: TX.fachadaHistoricaTexture({ color: crema, vano: 'arco', seed: 41 }) });
  const facR = mat('pintado', { map: TX.fachadaHistoricaTexture({ color: crema, vano: 'recta', seed: 42 }) });
  const liso = mat('pared', { color: 0xe7dcc6 }), moldura = mat('piedra', { color: 0xd9cdb4 }), techo = mat('crudo', { color: 0x8d8f8e }), chapa = mat('crudo', { color: 0x7c8287 });
  const marmol = mat('piedra', { color: 0xe9e5dc });
  const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), zf = Math.min(...zs), zb = Math.max(...zs);
  // el cuerpo central va entre las muescas de la planta de OSM (x -85,8 y -58,8): ahí se separan las alas
  const xa = -85.8, xb = -58.8, xm = (xa + xb) / 2;
  const fechas = 'Proyecto de Garmendia (1841), fachada de Clemente César; obras de 1842 a 1856 con la Guerra Grande de por medio; inaugurado el 25 de agosto de 1856. Restaurado de 1998 a 2004 (sala) y 2008 (alas) (S66).';
  const gC = group('teatro_solis', 'aproximado', {
    id: 'teatro_solis', nombre: 'Teatro Solís', certeza: 'aproximado', fuentes: ['S66', 'S56'], anios: [1856, null], pos: [xm, (zf + zb) / 2], fechas,
    descripcion: 'El cuerpo central del teatro, con la sala de 1.144 butacas. Al frente, un pórtico de ocho columnas corintias con su entablamiento y frontón triangular, con un sol naciente en relieve en el tímpano, sobre una escalinata de mármol; detrás del peristilo, tres ventanales de medio punto (S66). Hay fuentes que dicen seis columnas o un orden dórico: se siguen las de la Intendencia (ocho, corintias). La planta es la de OpenStreetMap (S56). No se encontraron planos ni alturas: los volúmenes (cornisa a 18 m, sala a 24 m, escenario a 26 m), el color crema y las ventanas son APROXIMADOS, a ojo de fotos.',
  });
  const C = new THREE.Group(); gC.add(C);
  const zw = zf + 13;                                    // muro del frente del cuerpo central, detrás del pórtico
  const cuerpoR = [[xa, zw], [xb, zw], [xb, zb - 1.5], [xa, zb - 1.5]];
  add(C, paredes(cuerpoR, HONDO, 18, 4.5, 6, facA), { solid: true });
  C.add(flat(cuerpoR, 18, techo));
  C.add(caja(xb - xa + 1.2, 1.1, zb - 1.5 - zw + 1.2, moldura, xm, 17.2, (zw + zb - 1.5) / 2));           // cornisa
  // la sala, con techo a dos aguas de chapa (1882) y la caja del escenario más alta, atrás
  const sala = (z0, z1, h0, h1, w) => {
    const g = new THREE.BufferGeometry(), a = w / 2;
    const v = [[-a, h0, z0], [a, h0, z0], [0, h1, z0], [-a, h0, z1], [a, h0, z1], [0, h1, z1]].map(([x, y, z]) => [x + xm, y, z]);
    const tri = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4];
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap((i) => v[i]), 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, chapa); m.castShadow = m.receiveShadow = true; return m;
  };
  C.add(sala(zw + 10, zb - 22, 18, 24, xb - xa - 4));
  add(C, paredes([[xa + 1.5, zb - 21], [xb - 1.5, zb - 21], [xb - 1.5, zb - 2], [xa + 1.5, zb - 2]], 18, 26, 4.5, 4, mat('pared', { color: 0xddd2bb })), { solid: true });
  C.add(flat([[xa + 1.5, zb - 21], [xb - 1.5, zb - 21], [xb - 1.5, zb - 2], [xa + 1.5, zb - 2]], 26, techo));
  // pórtico: escalinata, ocho columnas corintias, entablamiento y frontón
  const anchoP = 24, zc = zf + 6.5;
  for (let k = 0; k < 4; k++) add(C, caja(anchoP + 6 - k * 0.8, 0.4, 12 - k * 0.7, marmol, xm, HONDO + 4 + k * 0.4 - 0.4, zf + 7.4 + k * 0.35), { solid: k === 0 });
  const base = 1.5, hC = 11;
  const fuste = new THREE.CylinderGeometry(0.62, 0.72, hC - 1.6, 20), capitel = new THREE.CylinderGeometry(0.95, 0.66, 1.0, 16), basa = new THREE.CylinderGeometry(0.9, 0.95, 0.6, 16);
  for (let k = 0; k < 8; k++) {
    const x = xm - anchoP / 2 + 1 + k * (anchoP - 2) / 7;
    const f = new THREE.Mesh(fuste, liso); f.position.set(x, base + 0.6 + (hC - 1.6) / 2, zc); f.castShadow = true; C.add(f);
    const c = new THREE.Mesh(capitel, moldura); c.position.set(x, base + hC - 0.5, zc); C.add(c);
    const b = new THREE.Mesh(basa, moldura); b.position.set(x, base + 0.3, zc); C.add(b);
  }
  const yE = base + hC;
  C.add(caja(anchoP + 1.6, 1.8, 3.2, moldura, xm, yE, zc));                                // entablamiento
  C.add(caja(anchoP - 1, 0.5, zw - zc, moldura, xm, yE + 1.3, (zc + zw) / 2));             // techo del pórtico
  add(C, caja(anchoP + 2, yE + 2 - HONDO, 1.2, facA, xm, HONDO, zw - 0.2), { solid: true });   // muro del fondo del pórtico
  { // frontón: triángulo extruido, con cornisa y el sol naciente en el tímpano
    const s = new THREE.Shape([new THREE.Vector2(-anchoP / 2 - 0.8, 0), new THREE.Vector2(anchoP / 2 + 0.8, 0), new THREE.Vector2(0, 4.6)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: zw - zc + 1.8, bevelEnabled: false }); g.translate(xm, yE + 1.8, zc - 1.6);
    const m = new THREE.Mesh(g, moldura); m.castShadow = true; C.add(m);
    const sol = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24, 0, Math.PI), mat('tinta', { color: 0x9a8d6e, side: THREE.DoubleSide }));
    sol.rotation.y = Math.PI; sol.position.set(xm, yE + 2.1, zc - 1.62); C.add(sol);
    for (let k = 0; k < 9; k++) { const a = Math.PI * (k + 0.5) / 9; const ray = caja(0.14, 1.0, 0.05, mat('tinta', { color: 0x9a8d6e }), xm + Math.cos(a) * 2.0, 0, zc - 1.63); ray.position.y = yE + 2.1 + Math.sin(a) * 2.0; ray.rotation.z = a - Math.PI / 2; C.add(ray); }
  }
  C.userData.entero = [xm, zf + 4];

  // alas de Rabu
  const gA = group('teatro_solis_alas', 'aproximado', {
    id: 'teatro_solis_alas', nombre: 'Teatro Solís: alas laterales', certeza: 'aproximado', fuentes: ['S66', 'S56'], anios: [1874, null], pos: [x0 + 8, (zf + zb) / 2],
    fechas: 'De Víctor Rabu. Las fuentes no concuerdan: 1868; 1869-1874; planta baja 1874-1879 y alta 1884-1885 (S66). Se dibujan desde 1874 (SUPUESTO).',
    descripcion: 'Las dos alas laterales que se le agregaron al teatro, de dos plantas, con columnatas abajo que encierran los vestíbulos (S66). Hoy tienen la sala Zavala Muniz, el centro de documentación, la tienda y el restaurante (restauradas en 2008). La planta es la de OpenStreetMap (S56), con sus esquinas redondeadas al frente; alturas, ventanas y color: APROXIMADOS.',
  });
  const A = new THREE.Group(); gA.add(A);
  for (const [a, b] of [[x0 - 1, xa], [xb, x1 + 1]]) {
    const ala = cortarX(P, a, b); if (ala.length < 3) continue;
    add(A, paredes(ala, HONDO, 13, 4.2, 6.5, facA), { solid: true });
    A.add(flat(ala, 13, techo));
    add(A, paredes(ala, 13, 14.2, 4.2, 1.2, mat('piedra', { color: 0xd9cdb4 })));     // pretil
  }
  A.userData.entero = [xm, zf + 4];
}

// ---------------------------------------------------------------------
//  Palacio Salvo (Mario Palanti; 1922/23-1928, inaugurado el 12/10/1928). Base de planta baja, entrepiso,
//  diez pisos y mansarda sobre todo el lote; la torre en la esquina oeste. OSM: base 32 m, torre cuadrada a 80 m
//  y cuerpo redondo con cúpula a 105 m. Los escalonamientos intermedios son APROXIMADOS (no hay alzados libres).
// ---------------------------------------------------------------------
function palacioSalvo(P, cuadrada, redonda, { group, add }) {
  const piedra = '#d3c7ae';
  const fac = mat('pintado', { map: TX.fachadaHistoricaTexture({ color: piedra, vano: 'recta', seed: 51 }) });
  const facA = mat('pintado', { map: TX.fachadaHistoricaTexture({ color: piedra, vano: 'arco', seed: 52 }) });
  const ciego = mat('pintado', { map: TX.fachadaHistoricaTexture({ color: piedra, vano: 'ciego', seed: 53 }) });
  const moldura = mat('piedra', { color: 0xc4b89e }), pizarra = mat('crudo', { color: 0x6e7176 }), techo = mat('crudo', { color: 0x9a9893 });
  const g = group('palacio_salvo', 'aproximado', {
    id: 'palacio_salvo', nombre: 'Palacio Salvo', certeza: 'aproximado', fuentes: ['S67', 'S56'], anios: [1928, null], pos: centroide(P),
    fechas: 'Proyecto de Mario Palanti; obras desde 1922-1925 (las fuentes no concuerdan); inaugurado el 12 de octubre de 1928 (S67). Monumento Histórico Nacional desde 1996.',
    descripcion: 'Fue el edificio más alto de Sudamérica, de hormigón armado, en la esquina de 18 de Julio y la Plaza Independencia, sobre un lote de 33,5 × 53,7 m (S67). Tiene 31 plantas: dos subsuelos, planta baja, entrepiso, diez pisos y mansarda en el cuerpo bajo, y la torre en la esquina oeste, rematada por una cúpula con linterna y el faro (S67). La altura total, según la fuente, va de 95 a 120 m; se toma la de OpenStreetMap (S56): 105 m a la punta, la torre cuadrada hasta 80 m y el cuerpo bajo a 32 m. Los escalonamientos de la torre, las torrecillas de las esquinas y las ventanas son APROXIMADOS, a ojo de fotos; las fachadas imitan sillería, con un color supuesto.',
  });
  const S = new THREE.Group(); g.add(S);
  const yB = 32;
  add(S, paredes(P, HONDO, 6.4, 3.4, 6.4 - HONDO, facA), { solid: true });                  // planta baja y entrepiso, arcos
  add(S, paredes(P, 6.4, yB, 3.4, 3.2, fac), { solid: true });
  // cornisa y mansarda (un piso, retirado 1,5 m)
  const adentro = (p, d) => { const [cx, cz] = centroide(p); return p.map(([x, z]) => { const dx = x - cx, dz = z - cz, L = Math.hypot(dx, dz); return [x - dx / L * d, z - dz / L * d]; }); };
  add(S, paredes(P, yB, yB + 0.9, 3.4, 0.9, moldura));
  S.add(flat(P, yB + 0.9, moldura));
  add(S, paredes(adentro(P, 1.5), yB + 0.9, yB + 3.2, 3.4, 2.3, mat('crudo', { color: 0x7a7c80 })));
  S.add(flat(adentro(P, 1.5), yB + 3.2, techo));   // el techo, sobre la mansarda (antes volaba 1,5 m afuera)
  // la torre, en el marco de su planta cuadrada de OSM
  const Q = cuadrada || P.slice(0, 4);
  const [tx, tz] = centroide(Q);
  const e = [Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]], ang = Math.atan2(e[1], e[0]);
  const lado = Math.min(Math.hypot(...e), Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]));
  const T = new THREE.Group(); T.position.set(tx, 0, tz); T.rotation.y = -ang; S.add(T);
  const cuad = (s) => [[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]];
  const h1 = 62, h2 = 80;
  add(T, paredes(cuad(lado), yB, h1, 3.4, 3.2, fac), { solid: true });
  T.add(caja(lado + 1.0, 1.2, lado + 1.0, moldura, 0, h1 - 0.6, 0));
  // cuerpo retirado hasta 80 m (la torre cuadrada de OSM) con torrecillas en las esquinas
  const s2 = lado - 4.4;
  add(T, paredes(cuad(s2), h1, h2, 3.4, 3.6, facA));
  T.add(caja(s2 + 0.8, 0.9, s2 + 0.8, moldura, 0, h2 - 0.9, 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x = sx * (lado / 2 - 1.3), z = sz * (lado / 2 - 1.3);
    T.add(caja(2.6, 9, 2.6, ciego.clone(), x, h1 + 0.6, z));
    T.add(caja(3.0, 0.6, 3.0, moldura, x, h1 + 9.6, z));
    const c = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), pizarra); c.scale.y = 1.6; c.position.set(x, h1 + 10.2, z); T.add(c);
  }
  // cuerpo redondo (OSM, a 105 m con la cúpula): tambor con columnas, cúpula, linterna y faro
  let r = 5.9; if (redonda) { const [rx, rz] = centroide(redonda); r = redonda.reduce((s, [x, z]) => s + Math.hypot(x - rx, z - rz), 0) / redonda.length; }
  const h3 = 92;
  const tambor = new THREE.Mesh(new THREE.CylinderGeometry(r - 1.2, r - 1.2, h3 - h2, 24, 1, true), facA); tambor.position.y = (h2 + h3) / 2;
  tambor.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v * (h3 - h2) / 3.6 : v * 10; });
  tambor.castShadow = true; T.add(tambor);
  const col = new THREE.CylinderGeometry(0.3, 0.34, h3 - h2 - 1.5, 10);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const c = new THREE.Mesh(col, mat('pared', { color: 0xe0d6c0 })); c.position.set(Math.cos(a) * (r - 0.3), h2 + (h3 - h2 - 1.5) / 2, Math.sin(a) * (r - 0.3)); c.castShadow = true; T.add(c); }
  const anillo = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.2, r + 0.2, 1.5, 24), moldura); anillo.position.y = h3 - 0.75; T.add(anillo);
  const cupula = new THREE.Mesh(new THREE.SphereGeometry(r - 0.8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), pizarra); cupula.scale.y = 1.25; cupula.position.y = h3; cupula.castShadow = true; T.add(cupula);
  const yL = h3 + (r - 0.8) * 1.25 - 0.4;
  const linterna = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 3.6, 12), mat('pared', { color: 0xe0d6c0 })); linterna.position.y = yL + 1.8; T.add(linterna);
  const faro = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.9, 105 - yL - 3.6, 10), pizarra); faro.position.y = yL + 3.6 + (105 - yL - 3.6) / 2; T.add(faro);
  S.userData.entero = [tx, tz];
}

// ---------------------------------------------------------------------
//  Palacio Estévez (1873-1874; Casa de Gobierno 1880-1985). Residencia de Francisco Estévez, proyecto de
//  Manoel de Castel, neoclásico con fachada dórica y pórtico de columnas (S69). En la reforma de 1880 (Alberto
//  Capurro) se le agregó el frontón con el Escudo Nacional y se sacaron los miradores. Frente a la plaza (norte
//  de la cuadrícula). Cuántas columnas, cuántos miradores, alturas y color: SUPUESTOS (no se encontraron planos).
// ---------------------------------------------------------------------
function palacioEstevez(P, { group, add }) {
  const color = '#e4d9c3';
  const fac = mat('pintado', { map: TX.fachadaHistoricaTexture({ color, vano: 'recta', seed: 61 }) });
  const moldura = mat('piedra', { color: 0xd6cab0 }), liso = mat('pared', { color: 0xe4d9c3 }), techo = mat('crudo', { color: 0xa09c94 });
  const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  const zf = Math.min(...zs), xm = (Math.min(...xs) + Math.max(...xs)) / 2;
  const H = 11;
  const desc = 'Residencia de Francisco Estévez, proyecto de Manoel de Castel, terminada en mayo de 1874; el Estado la compró en 1878 y desde el 25 de mayo de 1880 fue la Casa de Gobierno, hasta 1985. Hoy es museo (S69). Neoclásica, con la fachada dórica que exigían las normas de la plaza y un pórtico de columnas (S69). La planta es la de OpenStreetMap (S56), que no le pone nombre: las coordenadas del palacio caen adentro. Cuántas columnas tiene el pórtico, la altura, el color y las ventanas son SUPUESTOS.';
  const g = group('palacio_estevez', 'aproximado', { id: 'palacio_estevez', nombre: 'Palacio Estévez', certeza: 'aproximado', fuentes: ['S69', 'S56'], anios: [1874, null], pos: centroide(P),
    fechas: 'Terminado en 1874; Casa de Gobierno de 1880 a 1985 (S69).', descripcion: desc });
  const E = new THREE.Group(); g.add(E);
  add(E, paredes(P, HONDO, H, 4.0, 5.5, fac), { solid: true });
  E.add(flat(P, H + 1.0, techo));
  add(E, paredes(P, H, H + 1.0, 4.0, 1.0, moldura));                          // cornisa y pretil
  // pórtico dórico al frente, en el medio: 6 columnas (SUPUESTO)
  const zc = zf - 3.2, ancho = 16;
  for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 7.2, 16), liso); c.position.set(xm - ancho / 2 + 0.8 + k * (ancho - 1.6) / 5, 0.6 + 3.6, zc); c.castShadow = true; E.add(c);
    E.add(caja(1.1, 0.4, 1.1, moldura, xm - ancho / 2 + 0.8 + k * (ancho - 1.6) / 5, 7.8, zc)); }
  for (let k = 0; k < 3; k++) add(E, caja(ancho + 3 - k * 0.6, 0.2, 5 - k * 0.6, moldura, xm, k * 0.2, zf - 2.6 + k * 0.3), { solid: k === 0 });
  E.add(caja(ancho + 1, 1.2, 4.2, moldura, xm, 8.2, zf - 2.0));                // entablamiento y balcón principal
  E.add(caja(ancho + 1, 0.9, 0.3, moldura, xm, 9.4, zc - 0.3));                // baranda del balcón
  E.userData.entero = [xm, zf];
  // 1874-1880: los miradores de la residencia (dos, SUPUESTO); 1880: el frontón con el escudo
  const gM = group('palacio_estevez_miradores', 'aproximado', { id: 'palacio_estevez_miradores', nombre: 'Palacio Estévez: miradores', certeza: 'aproximado', fuentes: ['S69'], anios: [1874, 1880], pos: centroide(P),
    fechas: 'Hasta la reforma de 1880, que los suprimió (S69).', descripcion: 'Los miradores de la residencia de Estévez, que se sacaron en la reforma de 1880 para la Casa de Gobierno (S69). Cuántos eran y su forma: SUPUESTOS.' });
  const Mi = new THREE.Group(); gM.add(Mi);
  for (const dx of [-10, 10]) { Mi.add(caja(5, 4.5, 5, fac, xm + dx, H + 1, zf + 6)); Mi.add(caja(5.6, 0.5, 5.6, moldura, xm + dx, H + 5.5, zf + 6)); }
  Mi.userData.entero = [xm, zf];
  const gF = group('palacio_estevez_fronton', 'aproximado', { id: 'palacio_estevez_fronton', nombre: 'Palacio Estévez: frontón con el escudo', certeza: 'aproximado', fuentes: ['S69'], anios: [1880, null], pos: centroide(P),
    fechas: 'Agregado en la reforma de 1880 (S69).', descripcion: 'El frontón triangular con el Escudo Nacional que se le agregó al palacio en 1880, cuando pasó a ser la Casa de Gobierno (S69). Tamaño y dibujo del escudo: SUPUESTOS (el escudo se dibuja como un óvalo).' });
  const F = new THREE.Group(); gF.add(F);
  const sh = new THREE.Shape([new THREE.Vector2(-ancho / 2 - 1, 0), new THREE.Vector2(ancho / 2 + 1, 0), new THREE.Vector2(0, 3.6)]);
  const gg = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }); gg.translate(xm, H + 1, zf - 0.6);
  const fm = new THREE.Mesh(gg, moldura); fm.castShadow = true; F.add(fm);
  const esc = new THREE.Mesh(new THREE.CircleGeometry(1.0, 20), mat('tinta', { color: 0x8a7b5c, side: THREE.DoubleSide })); esc.scale.set(0.8, 1, 1); esc.rotation.y = Math.PI; esc.position.set(xm, H + 2.3, zf - 0.62); F.add(esc);
  F.userData.entero = [xm, zf];
}

// ---------------------------------------------------------------------
//  Relleno de la ciudad entre el catastro y hoy (v0.12, Gus: la línea de tiempo no tiene huecos). Donde el modelo
//  no tiene dato de lo que había (fuera de las murallas de 1810 y de las manzanas del catastro de Capurro), se
//  levantan las plantas de hoy (OSM y Overture) como casas de dos plantas desde que esa tierra existía como ciudad:
//  1867 en la Ciudad Nueva (el año del catastro), 1909 en la tierra ganada del puerto (inaugurado el 25/8/1909,
//  S70) y 1935 al sur (Rambla Sur, «principios del siglo XX» en las fuentes: el año es SUPUESTO). En 2026 entran los
//  de hoy con su altura. Que en ese lugar hubiera una casa de dos plantas con esa planta es SUPUESTO: la planta es la
//  de hoy, y el dibujo sólo dice «aquí había ciudad».
// ---------------------------------------------------------------------
function rellenoCentro(edificios, { group, add, W }, extra) {
  const costa = [...COSTA.norte, ...COSTA.sur];
  const quads = (extra.capurroCN?.manzanas || []).filter((m) => !m.revisar).map((m) => { const Q = m.esquinas, [cx, cz] = centroide(Q); return Q.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x + (x - cx) / d * 4, z + (z - cz) / d * 4]; }); });
  const plazas = [extra.plaza?.plaza?.p, extra.plazaMatriz?.plaza?.p].filter(Boolean);
  const evitar = (W.reemplazos || []).map((R) => R.poly);
  const fac = new THREE.MeshLambertMaterial({ map: TX.fachadaHistoricaTexture({ color: '#ffffff', vano: 'recta', seed: 71 }), vertexColors: true, side: THREE.DoubleSide }); fac.userData.tipo = 'pintado';
  const techo = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); techo.userData.tipo = 'azotea';
  const COL = ['#efe6d4', '#e8dcc6', '#f1ebe0', '#e2d4bd', '#ece2d2', '#ddd3c4'].map((c) => new THREE.Color(c));
  // v0.13 (Gus: «en 1876 aparecen edificios casi sobre el borde de la fortaleza»): hasta que se demolió la Ciudadela
  // (1877, S38) su foso y la explanada de alrededor estaban libres. Lo que cae a menos de 30 m del borde del
  // foso (margen SUPUESTO) entra recién en 1877.
  const cercaCiudadela = (c) => { const Z = W.ciudadela?.csc; if (!Z) return false; if (pointInPoly(c, Z)) return true; for (let i = 0; i < Z.length; i++) { const [x1, z1] = Z[i], [x2, z2] = Z[(i + 1) % Z.length], dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((c[0] - x1) * dx + (c[1] - z1) * dz) / L2)); if (Math.hypot(c[0] - x1 - t * dx, c[1] - z1 - t * dz) < 30) return true; } return false; };
  const etapas = { 1867: ['Ciudad Nueva', 'la Ciudad Nueva, el año del catastro de Capurro'], 1877: ['explanada de la Ciudadela', 'la demolición de la Ciudadela (1877, S38): antes, su foso y la explanada de alrededor estaban libres (el margen de 30 m es SUPUESTO)'], 1909: ['puerto', 'la tierra ganada del puerto, inaugurado en 1909 (S70)'], 1935: ['Rambla Sur', 'la tierra ganada al sur con la Rambla Sur (año SUPUESTO)'] };
  const B = {};
  let n = 0, s = 7;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (const e of edificios) {
    if (e.parte || e.tipo === 'bridge' || e.tipo === 'construction' || e.tipo === 'roof') continue;
    const p = e.p; if (p.length < 3) continue;
    const c = centroide(p);
    if (W.intramuros && pointInPoly(c, W.intramuros)) continue;            // Ciudad Vieja: la tiene el tejido
    if (quads.some((q) => pointInPoly(c, q))) continue;                     // manzanas del catastro: las tiene Capurro
    if (plazas.some((q) => pointInPoly(c, q)) || evitar.some((q) => pointInPoly(c, q))) continue;
    const desde = cercaCiudadela(c) ? 1877 : pointInPoly(c, costa) ? 1867 : c[1] < -50 ? 1909 : 1935;
    const Q = (B[desde] ||= { fac: new QuadBuilder(), techo: new QuadBuilder() });
    const q = areaF(p) < 0 ? p.slice().reverse() : p;
    const h = 7.6 + r() * 1.2, col = COL[Math.floor(r() * COL.length)];
    for (let i = 0; i < q.length; i++) {
      const [x1, z1] = q[i], [x2, z2] = q[(i + 1) % q.length];
      const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.05) continue;
      const u = Math.max(1, Math.round(L / 3.8));
      Q.fac.quad([[x1, HONDO, z1], [x2, HONDO, z2], [x2, h, z2], [x1, h, z1]], [[0, HONDO / 4], [u, HONDO / 4], [u, h / 4], [0, h / 4]], col, [(z2 - z1) / L, 0, -(x2 - x1) / L]);
    }
    const V = q.map(([x, z]) => new THREE.Vector2(x, z));
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(V, [])) { const T = [V[a], V[b], V[d]]; Q.techo.tri(T.map((v) => [v.x, h, v.y]), T.map((v) => [v.x / 4, v.y / 4]), col, [0, 1, 0]); }
    n++;
  }
  for (const [desde, Q] of Object.entries(B)) {
    const [corto, largo] = etapas[desde];
    const id = desde === '1877' ? 'relleno_explanada' : `relleno_${corto.toLowerCase().replace(/ /g, '_')}`;
    const g = group(id, 'supuesto', { id, nombre: `Ciudad sin dato del modelo (${corto})`, certeza: 'aproximado', fuentes: ['S56', 'S64', ...(desde === '1909' ? ['S70'] : desde === '1877' ? ['S38'] : [])], anios: [Number(desde), 2026],
      fechas: `Desde ${largo}, hasta que entran los edificios de hoy (2026).`,
      descripcion: 'Aquí el modelo no tiene datos de qué había entre el catastro de 1867 y hoy. Para que la ciudad no quede vacía se levantan las plantas de los edificios de hoy (OpenStreetMap y Overture) como casas de dos plantas, con fachadas genéricas. Es un relleno SUPUESTO: dice que ahí había ciudad, no cómo era cada casa.' });
    for (const [qb, m] of [[Q.fac, fac], [Q.techo, techo]]) { if (!qb.pos.length) continue; const me = new THREE.Mesh(qb.build(), m); me.castShadow = me.receiveShadow = true; add(g, me, { solid: true }); }
  }
  return n;
}

// la tierra ganada al río (la costa de hoy, OSM): al norte desde el puerto (1909, S70), al sur desde la Rambla Sur
// (1935, SUPUESTO). Hasta 2026, cuando la tapa el suelo de hoy.
function tierraGanada(costaHoy, { group, add }) {
  if (!costaHoy?.length) return;
  const corteZ = (p, zc, norte) => { const o = []; for (let i = 0; i < p.length; i++) { const P = p[i], Q = p[(i + 1) % p.length]; const dp = norte ? P[1] < zc : P[1] >= zc, dq = norte ? Q[1] < zc : Q[1] >= zc; if (dp) o.push(P); if (dp !== dq) { const t = (zc - P[1]) / (Q[1] - P[1]); o.push([P[0] + (Q[0] - P[0]) * t, zc]); } } return o; };
  const tierra = mat('tierra', { color: 0xc9b896, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); tierra.userData.sinPlano = true;
  for (const [id, nombre, anios, norte, f] of [['tierra_puerto', 'Tierra ganada: el puerto', [1909, 2026], true, 'Obras desde el 18 de julio de 1901; puerto inaugurado el 25 de agosto de 1909 (S70).'],
    ['tierra_rambla_sur', 'Tierra ganada: la Rambla Sur', [1935, 2026], false, 'Rambla Sur, de principios del siglo XX; el año 1935 es SUPUESTO.']]) {
    const p = corteZ(costaHoy, -50, norte); if (p.length < 3) continue;
    const g = group(id, 'aproximado', { id, nombre, certeza: 'aproximado', fuentes: ['S56', ...(norte ? ['S70'] : [])], anios, fechas: f,
      descripcion: `${f} La forma es la de la costa de hoy (OpenStreetMap, S56): cómo creció el relleno año a año no está en el modelo.` });
    add(g, flat(p, 0.08, tierra), { walk: true });
  }
}
