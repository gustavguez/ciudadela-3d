// =====================================================================
//  La ciudad de hoy (v0.9): edificios de OpenStreetMap para el año 2026
// ---------------------------------------------------------------------
//  data/osm2026.json sale de tools/osm.mjs (consulta Overpass del 25/11/2026,
//  © colaboradores de OpenStreetMap, ODbL; fuente S56). Cada edificio se
//  levanta con su planta real de OSM y su altura:
//   - «height» o «building:levels» × 3,2 m cuando OSM los tiene (DATO);
//   - si no, una altura por defecto según el tipo (SUPUESTA, y la ficha lo dice).
//  Las fachadas son genéricas (una ventana por vano y por piso; muro cortina
//  en oficinas y hoteles): NO reproducen la fachada real de cada edificio.
//  OSM no tiene todavía todos los edificios: desde v0.12 los que faltan salen
//  de Overture Maps (data/overture2026.json, tools/overture.mjs; S64), con
//  huellas detectadas en fotos satelitales y altura SUPUESTA.
//  Desde el 29/12/2026, en la Ciudad Vieja y el Centro van los cuerpos con altura medida en 2024
//  (data/medidos2026.json, tools/medidos.mjs; S79 y S80) en lugar de los de OSM y Overture.
//  No se levantan los edificios de OSM que caen sobre los lugares del modelo
//  que siguen en pie (Matriz, Cabildo, Puerta, Cubo del Sur, Bóvedas).
// =====================================================================
import * as THREE from 'three';
import { QuadBuilder, pointInPoly } from './geom.js';
import { alturaHoy } from './relieve.js';
import { COSTA, ESTE_HOY } from './data.js';
import * as TX from './textures.js';
import { sueloMedido, buildArbolado2026 } from './calles2026.js';
import { buildLugares2026, tapadoPorLugar } from './lugares2026.js';

const PISO = 3.2, VANO = 3.6;
// altura por defecto (m) cuando OSM no la da: SUPUESTA
const POR_DEFECTO = { house: 6.4, garage: 3.2, roof: 4, kiosk: 3, shed: 3.2, service: 3.2, church: 14, warehouse: 7, industrial: 7 };
const DEF = 9.6;
const COLORES = ['#f2efe8', '#e9e4da', '#dcdad6', '#efe6d6', '#d9d2c4', '#e6e1dc', '#cfcbc4'].map((c) => new THREE.Color(c));

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return a / 2; };

/**
 * @param data   contenido de data/osm2026.json
 * @param ctx    { group, add, pbr, W } de world.js
 * @param quedan cajas [x0, z0, x1, z1] de lo que sigue en pie y no se tapa
 */
export function buildHoy2026(data, { group, add, pbr, W, medidos = null, suelo = null, comercios = null, hoy = null, tierraNueva = [] }, quedan = []) {
  if (!data?.edificios?.length) return null;
  const g = group('hoy2026', 'documentado', {
    id: 'hoy2026', nombre: 'Edificios de hoy', certeza: 'documentado', fuentes: ['S79', 'S80', 'S56'], anios: [2026, null],
    fechas: 'Alturas de 2024; plantas consultadas el 29 de diciembre de 2026 (afuera de la zona medida, OpenStreetMap al 25 de noviembre de 2026).',
    descripcion: 'La ciudad de hoy, edificio por edificio. En la Ciudad Vieja y el Centro, la planta sale de las siluetas de la Intendencia (S79) y de OpenStreetMap, y la altura se midió en su relevamiento aéreo de 2024 (S80). Un edificio con partes de distinta altura va en varios cuerpos. La cantidad de pisos se calcula con la altura, salvo donde OSM la da. Afuera de esa zona están los edificios de OSM que tienen altura registrada. Las fachadas son genéricas (ventanas por piso, vidrio en oficinas), no las reales, y los techos son azoteas planas en grises de hormigón o membrana (color supuesto). Datos © colaboradores de OpenStreetMap, licencia ODbL, e Intendencia de Montevideo.',
  });
  const gS = group('hoy2026_supuestos', 'aproximado', {
    id: 'hoy2026_supuestos', nombre: 'Edificios de hoy sin altura conocida', certeza: 'aproximado', fuentes: ['S56', 'S64'], anios: [2026, null],
    fechas: 'OpenStreetMap al 25 de noviembre de 2026; Overture Maps, release del 18 de noviembre de 2026.',
    descripcion: 'La planta es la de OpenStreetMap o, donde OSM no tiene el edificio, la de Overture Maps (S64): huellas detectadas en fotos satelitales por Microsoft (ML Buildings, ODbL) y Google (Open Buildings, CC BY 4.0). Ninguna dice cuántos pisos tiene el edificio: la altura es SUPUESTA, por defecto según el tipo (en general 3 pisos; una casa, 2). Las huellas detectadas pueden juntar dos casas en una o recortar un patio. Las fachadas son genéricas. Datos © colaboradores de OpenStreetMap (ODbL), Microsoft (ODbL), Google (CC BY 4.0), vía Overture Maps Foundation.',
  });
  const muro = new THREE.MeshLambertMaterial({ map: TX.modernFacadeTexture('muro'), vertexColors: true, side: THREE.DoubleSide }); muro.userData.tipo = 'pintado';
  const vidrio = new THREE.MeshLambertMaterial({ map: TX.modernFacadeTexture('vidrio'), vertexColors: true, side: THREE.DoubleSide }); vidrio.userData.tipo = 'pintado';
  const ciego = pbr('pared', { vertexColors: true, side: THREE.DoubleSide });
  // v0.10 (Gus: «los techos en 2026 no son de tejas»): los techos de hoy son azoteas planas (OSM marca
  // roof:shape=flat en los que lo dicen). No hay dato del color de cada uno: van en grises de hormigón y de
  // membrana impermeable, genéricos y SUPUESTOS. Antes usaban el material de las azoteas coloniales, que en
  // color se pintaba como ladrillo.
  const techo = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); techo.userData.tipo = 'crudo';
  const GRISES = [0xa8a6a1, 0xb9bab9, 0x9a9893, 0xc6c7c8, 0x8f8d88].map((c) => new THREE.Color(c));
  // mallas por zonas de 190 m (como el tejido): lo que no se ve no se dibuja
  const CEL = 190, zonas = new Map();
  const zona = (x, z, s) => { const k = `${s ? 's' : ''}${Math.floor(x / CEL)},${Math.floor(z / CEL)}`; if (!zonas.has(k)) zonas.set(k, { muro: new QuadBuilder(), vidrio: new QuadBuilder(), ciego: new QuadBuilder(), techo: new QuadBuilder() }); return zonas.get(k); };
  const r = rng(2026);
  let n = 0, supuestas = 0, tapados = 0;
  // donde hay altura medida (Ciudad Vieja y Centro) van esos cuerpos y no los de OSM y Overture; afuera siguen los de antes
  const medio = (p) => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
  const lista = medidos ? [...medidos.edificios, ...data.edificios.filter((e) => { const c = medio(e.p); return !medidos.areas.some((a) => pointInPoly(c, a)); })] : data.edificios;
  const esLugar = medidos ? tapadoPorLugar(medidos) : () => false, levantados = new Set();   // Mercado del Puerto, Aduana y Templo Inglés: js/lugares2026.js
  for (const e of lista) {
    if (esLugar(e)) continue;
    const p = e.p.slice(); if (p.length < 3) continue;
    let cx = 0, cz = 0; for (const [x, z] of p) { cx += x; cz += z; } cx /= p.length; cz /= p.length;
    if (quedan.some(([x0, z0, x1, z1]) => cx > x0 && cx < x1 && cz > z0 && cz < z1)) { tapados++; (W.hoy2026tapados ||= []).push(e.nombre || e.id); continue; }
    if (e.tipo === 'bridge' || e.tipo === 'construction') continue;
    const sup = e.alto == null || !!e.sup, piso = e.pisos && e.alto ? e.alto / e.pisos : PISO;
    let alto = e.alto; if (sup) supuestas++; if (alto == null) { alto = POR_DEFECTO[e.tipo] ?? DEF; }
    const base = e.base || 0; if (alto - base < 0.5) continue;
    const huecos = (e.h || []).map((q) => q.slice());
    if (area(p) < 0) p.reverse();                 // exterior en sentido antihorario (en x, z)
    for (const q of huecos) if (area(q) > 0) q.reverse();
    const Z = zona(cx, cz, sup);
    const of = e.tipo === 'office' || e.tipo === 'hotel' || e.tipo === 'commercial';
    const col = COLORES[Math.floor(r() * COLORES.length)].clone().multiplyScalar(0.94 + r() * 0.08);
    const pared = alto - base >= PISO * 1.5 ? (of ? Z.vidrio : Z.muro) : Z.ciego;
    // v0.13 (Gus: «está raro ese desnivel en 2026»): cada edificio sube entero hasta el punto más bajo de su planta
    // (antes la pendiente se aplicaba punto por punto y los edificios altos se torcían); las paredes bajan 3 m más
    // para que en la pendiente el pie no quede en el aire
    let hb = Infinity; for (const [x, z] of p) hb = Math.min(hb, alturaHoy(x, z)); hb = Math.min(hb, alturaHoy(cx, cz));
    const y0 = base > 0 ? hb + base : hb - 3, yT = hb + alto;
    // paredes: normal hacia afuera del anillo
    for (const anillo of [p, ...huecos]) {
      for (let i = 0; i < anillo.length; i++) {
        const [x1, z1] = anillo[i], [x2, z2] = anillo[(i + 1) % anillo.length];
        const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.05) continue;
        const nx = (z2 - z1) / L, nz = -(x2 - x1) / L;   // a la derecha del sentido antihorario = afuera
        const u = Math.max(1, Math.round(L / VANO)), v0 = (y0 - hb) / piso, v1 = alto / piso;
        pared.quad([[x1, y0, z1], [x2, y0, z2], [x2, yT, z2], [x1, yT, z1]], [[0, v0], [u, v0], [u, v1], [0, v1]], col, [nx, 0, nz]);
      }
    }
    // azotea plana (OSM casi nunca da la forma del techo en esta zona)
    const contorno = p.map(([x, z]) => new THREE.Vector2(x, z));
    const hs = huecos.map((q) => q.map(([x, z]) => new THREE.Vector2(x, z)));
    const tris = THREE.ShapeUtils.triangulateShape(contorno, hs);
    const todos = [...contorno, ...hs.flat()];
    const tcol = GRISES[Math.floor(r() * GRISES.length)].clone();
    for (const [a, b, c] of tris) {
      const A = todos[a], B = todos[b], C = todos[c];
      Z.techo.tri([[A.x, yT, A.y], [B.x, yT, B.y], [C.x, yT, C.y]], [[A.x / 4, A.y / 4], [B.x / 4, B.y / 4], [C.x / 4, C.y / 4]], tcol, [0, 1, 0]);
    }
    n++; levantados.add(e.id);
  }
  if (medidos) { buildLugares2026(medidos, { group, add }); levantados.add('i185680921'); }   // los locales del Mercado del Puerto que dan a la calle van sobre su muro
  if (comercios) buildComercios(comercios, levantados, { group, add });
  for (const [k, Z] of zonas) {
    for (const [qb, mat] of [[Z.muro, muro], [Z.vidrio, vidrio], [Z.ciego, ciego], [Z.techo, techo]]) {
      if (!qb.pos.length) continue;
      const m = new THREE.Mesh(qb.build(), mat); m.castShadow = true; m.receiveShadow = true;
      m.userData.salible = true;       // sin puertas: desde adentro se sale atravesando la pared (main.js)
      m.userData.sinRelieve = true;    // ya están a la altura del suelo (alturaHoy), cada uno entero
      add(k.startsWith('s') ? gS : g, m, { solid: true });
    }
  }
  W.hoy2026 = { edificios: n, alturasSupuestas: supuestas, tapadosPorLugares: tapados };
  if (hoy?.calles) { buildSuelo(hoy, { group, add, pbr }, tierraNueva, suelo); if (suelo) buildArbolado2026(suelo, { group }); buildCallesPorEpoca(hoy, { group, add, pbr, W }); }
  return g;
}

// ---------------------------------------------------------------------
//  El suelo de hoy: la península pavimentada (veredas y manzanas sin edificio, gris claro) y las calles
//  de la Intendencia (S34) como calzadas. Tapa el pasto y la tierra de 1810 en 2026. Ancho de calzada
//  APROXIMADO: 9 m en las calles, 15 m en 18 de Julio y 18 m en las avenidas y ramblas (la línea de
//  edificación está a unos 7,5 m del eje, medido sobre OSM). `tierraNueva`: polígonos de la tierra
//  ganada al río después de 1810 (puerto, Rambla Sur), si están cargados.
// ---------------------------------------------------------------------
function buildSuelo(hoy, { group, add, pbr }, tierraNueva, suelo) {
  const g = group('hoy2026_suelo', 'aproximado', {
    id: 'hoy2026_suelo', nombre: 'Calles y veredas de hoy', certeza: 'aproximado', fuentes: ['S81', 'S34', 'S56'], anios: [2026, null],
    fechas: 'Aceras de la Intendencia de Montevideo al 29 de diciembre de 2026; afuera de la Ciudad Vieja y el Centro, calles de 2010.',
    descripcion: 'El suelo de hoy. En la Ciudad Vieja y el Centro, el borde de cada vereda y el pasto de las plazas son los de la Intendencia (S81). Afuera de esa zona: calzadas sobre el eje de cada calle según la Intendencia de Montevideo, con un ancho aproximado (9 m; 15 m en 18 de Julio; 18 m en avenidas y ramblas), y el resto de la península pavimentado.',
  });
  const vereda = pbr('piedra', { color: 0xdedad2 });
  const calzada = pbr('roca', { color: 0x8a8782 });
  for (const m of [vereda, calzada]) { m.polygonOffset = true; m.polygonOffsetFactor = -6; m.polygonOffsetUnits = -12; }
  const blanco = new THREE.Color(0xffffff);
  // la península (costa de 1810) y la tierra ganada después
  const qbV = new QuadBuilder();
  for (const anillo of [[...COSTA.norte, ...COSTA.sur], ...tierraNueva]) {
    const c = anillo.map(([x, z]) => new THREE.Vector2(x, z));
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(c, [])) {
      const t = [c[a], c[b], c[d]];
      qbV.tri(t.map((v) => [v.x, 0.1, v.y]), t.map((v) => [v.x / 3, v.y / 3]), blanco, [0, 1, 0]);
    }
  }
  // al este de la consulta de OSM (x = 1477) no había suelo: los edificios quedaban sobre el agua. En cuadros de 39,2 m,
  // que js/relieve.js parte y sube con la pendiente
  const E = ESTE_HOY, PASO = 39.2;
  for (let x = E.x0; x < E.x1; x += PASO) for (let z = E.z0; z < E.z1; z += PASO) {
    const xb = Math.min(x + PASO, E.x1), zb = Math.min(z + PASO, E.z1);
    qbV.quad([[x, 0.1, z], [xb, 0.1, z], [xb, 0.1, zb], [x, 0.1, zb]], [[x / 3, z / 3], [xb / 3, z / 3], [xb / 3, zb / 3], [x / 3, zb / 3]], blanco, [0, 1, 0]);
  }
  // calzadas: una cinta por tramo, alargada medio ancho en cada punta para que las esquinas cierren
  const qbC = new QuadBuilder();
  for (const c of hoy.calles) {
    const hw = (/18 de Julio/.test(c.n) ? 15 : /^(Avenida|Rambla|Bulevar)/.test(c.n) ? 18 : c.t === 'footway' ? 0 : 9) / 2;
    if (!hw) continue;
    for (let i = 0; i + 1 < c.p.length; i++) {
      const [x1, z1] = c.p[i], [x2, z2] = c.p[i + 1];
      const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.2) continue;
      if (suelo?.areas.some((q) => pointInPoly([(x1 + x2) / 2, (z1 + z2) / 2], q))) continue;   // ahí la calzada tiene su borde medido
      const ux = (x2 - x1) / L, uz = (z2 - z1) / L, nx = -uz * hw, nz = ux * hw;
      const a = [x1 - ux * hw * 0.5, z1 - uz * hw * 0.5], b = [x2 + ux * hw * 0.5, z2 + uz * hw * 0.5];
      qbC.quad([[a[0] + nx, 0.16, a[1] + nz], [b[0] + nx, 0.16, b[1] + nz], [b[0] - nx, 0.16, b[1] - nz], [a[0] - nx, 0.16, a[1] - nz]],
        [[0, 0], [L / 3, 0], [L / 3, hw / 1.5], [0, hw / 1.5]], blanco, [0, 1, 0]);
    }
  }
  if (suelo) sueloMedido(suelo, g, add, calzada);
  for (const [qb, mat] of [[qbV, vereda], [qbC, calzada]]) {
    const m = new THREE.Mesh(qb.build(), mat); m.receiveShadow = true;
    add(g, m, { walk: true });
  }
}

// ---------------------------------------------------------------------
//  Los comercios de hoy: van como un edificio más (Gus), sin nombre, rubro ni marca. DÓNDE hay uno es DATO
//  (OpenStreetMap, S82; data/comercios2026.json, tools/comercios2026.mjs). El ancho del frente, la vidriera, la
//  puerta y los colores son genéricos: SUPUESTOS.
// ---------------------------------------------------------------------
function buildComercios(data, levantados, { group, add }) {
  const g = group('comercios2026', 'aproximado', { id: 'comercios2026', nombre: 'Comercios de hoy', certeza: 'aproximado', fuentes: ['S82'], anios: [2026, null], fechas: 'OpenStreetMap al 29 de diciembre de 2026.',
    descripcion: 'Dónde hay un local con puerta a la calle sale de OpenStreetMap (S82). Se dibujan todos igual, sin nombre ni marca. El ancho del frente, la vidriera, la puerta y los colores son SUPUESTOS.' });
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.userData.tipo = 'crudo';
  const c = (h) => new THREE.Color(h), PANO = c(0xe0d8c8), VIDRIO = c(0x4c5a62), PUERTA = c(0x3b3630), MARCOS = [0x6b6257, 0x7d6a55, 0x59636a, 0x8a8174].map(c);
  const r = rng(82), CEL = 380, zonas = new Map(), uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const [id, frentes] of Object.entries(data.frentes)) {
    if (!levantados.has(id)) continue;
    for (const [x1, z1, x2, z2, puerta] of frentes) {
      const L = Math.hypot(x2 - x1, z2 - z1), color = MARCOS[Math.floor(r() * MARCOS.length)], lado = r() < 0.5; if (L < 1) continue;
      const ux = (x2 - x1) / L, uz = (z2 - z1) / L, nx = -uz, nz = ux;                        // n sale a la calle
      const y = Math.max(alturaHoy(x1 + nx, z1 + nz), alturaHoy(x2 + nx, z2 + nz)) + 0.15;
      const k = `${Math.floor(x1 / CEL)},${Math.floor(z1 / CEL)}`; if (!zonas.has(k)) zonas.set(k, new QuadBuilder()); const Q = zonas.get(k);
      const P = (u, h, d) => [x1 + ux * u + nx * d, y + h, z1 + uz * u + nz * d];
      const pano = (a, b, h0, h1, d, col) => Q.quad([P(a, h0, d), P(b, h0, d), P(b, h1, d), P(a, h1, d)], uv, col, [nx, 0, nz]);
      pano(0, L, -0.7, 2.65, 0.05, PANO);
      const wp = puerta ? Math.min(1.1, L * 0.4) : 0, a0 = lado ? 0.15 + (wp ? wp + 0.15 : 0) : 0.15, b0 = L - 0.15 - (!lado && wp ? wp + 0.15 : 0);
      if (b0 - a0 > 0.4) { const m = Math.max(1, Math.round((b0 - a0) / 1.9)), w = (b0 - a0) / m; for (let i = 0; i < m; i++) pano(a0 + i * w + 0.05, a0 + (i + 1) * w - 0.05, 0.5, 2.45, 0.09, VIDRIO); }
      if (wp) { const a = lado ? 0.15 : L - 0.15 - wp; pano(a, a + wp, 0, 2.3, 0.09, PUERTA); }
      // la faja de arriba, lisa y sin letras, con 18 cm de vuelo
      pano(0, L, 2.6, 3.2, 0.18, color);
      Q.quad([P(0, 2.6, 0), P(L, 2.6, 0), P(L, 2.6, 0.18), P(0, 2.6, 0.18)], uv, color, [0, -1, 0]); Q.quad([P(0, 3.2, 0), P(L, 3.2, 0), P(L, 3.2, 0.18), P(0, 3.2, 0.18)], uv, color, [0, 1, 0]);
      for (const [u, s] of [[0, -1], [L, 1]]) Q.quad([P(u, 2.6, 0), P(u, 2.6, 0.18), P(u, 3.2, 0.18), P(u, 3.2, 0)], uv, color, [ux * s, 0, uz * s]);
    }
  }
  for (const Q of zonas.values()) { const m = new THREE.Mesh(Q.build(), mat); m.receiveShadow = true; m.userData.sinRelieve = true; add(g, m); }
}

// ---------------------------------------------------------------------
//  Las calles por época (v0.12, Gus: «solo veo un salto en 2026 en la calle»). Cronología de la Intendencia
//  (S68): 1835 «se resuelve realizar el empedrado y el arbolado de la ciudad»; hacia 1850 (año ilegible en la
//  fuente) empedrado de cuña en la Ciudad Vieja y, en la Nueva, macadam o empedrado de cuña; 1911, ley del
//  asfaltado; 1920, «pavimentación de calles con asfalto y hormigón». Antes de 1835, tierra (el suelo del modelo).
//  Se dibujan sobre los ejes de las calles de hoy (S34). SUPUESTOS: que todo se empedró en 1835 (fue de a poco),
//  que la Ciudad Nueva se empedró desde 1867 (el año del catastro) y que todo se asfaltó en 1920. Los adoquines
//  de granito que todavía hay en algunas calles no tienen fecha en las fuentes: no se dibujan aparte.
// ---------------------------------------------------------------------
function buildCallesPorEpoca(hoy, { group, add, pbr, W }) {
  const dentro = (c) => { const m = c.p[Math.floor(c.p.length / 2)]; return W.intramuros && pointInPoly(m, W.intramuros); };
  // v0.13 (Gus: «desde 1836 a 1876 conviven las calles y la fortaleza»): los tramos sobre la Ciudadela, su foso y la
  // explanada (30 m alrededor del foso, margen SUPUESTO) no se empiedran hasta que se demolió (1877, S38)
  const sobreCiudadela = ([x, z]) => { const Z = W.ciudadela?.csc; if (!Z) return false; if (pointInPoly([x, z], Z)) return true; for (let i = 0; i < Z.length; i++) { const [x1, z1] = Z[i], [x2, z2] = Z[(i + 1) % Z.length], dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2)); if (Math.hypot(x - x1 - t * dx, z - z1 - t * dz) < 30) return true; } return false; };
  const cinta = (filtro, y, ancho, tramo = () => true) => {
    const qb = new QuadBuilder(), bl = new THREE.Color(0xffffff);
    for (const c of hoy.calles) {
      if (!filtro(c)) continue;
      const hw = ancho(c) / 2; if (!hw) continue;
      for (let i = 0; i + 1 < c.p.length; i++) {
        const [x1, z1] = c.p[i], [x2, z2] = c.p[i + 1];
        const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.2) continue;
        if (!tramo([(x1 + x2) / 2, (z1 + z2) / 2])) continue;
        const ux = (x2 - x1) / L, uz = (z2 - z1) / L, nx = -uz * hw, nz = ux * hw;
        const a = [x1 - ux * hw * 0.5, z1 - uz * hw * 0.5], b = [x2 + ux * hw * 0.5, z2 + uz * hw * 0.5];
        qb.quad([[a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz]],
          [[0, 0], [L / 2, 0], [L / 2, hw / 1], [0, hw / 1]], bl, [0, 1, 0]);
      }
    }
    return qb;
  };
  const anchoViejo = (c) => (c.t === 'footway' || /^(Rambla|Avenida|Bulevar)/.test(c.n) ? 0 : 8);   // calzada entre veredas angostas: APROXIMADO
  const anchoHoy = (c) => (/18 de Julio/.test(c.n) ? 15 : /^(Avenida|Rambla|Bulevar)/.test(c.n) ? 18 : c.t === 'footway' ? 0 : 9);
  const piedra = new THREE.MeshLambertMaterial({ map: TX.empedradoTexture(), side: THREE.DoubleSide }); piedra.userData.tipo = 'pintado';
  const asfalto = pbr('roca', { color: 0x6c6a67 });
  for (const m of [piedra, asfalto]) { m.polygonOffset = true; m.polygonOffsetFactor = -6; m.polygonOffsetUnits = -12; }
  const capas = [
    ['calles_empedrado', 'Calles empedradas (Ciudad Vieja)', [1835, 1920], (c) => dentro(c), anchoViejo, piedra,
      'En 1835 se resolvió empedrar y arbolar la ciudad; hacia 1850 se hizo con empedrado de cuña en la Ciudad Vieja (S68). Se dibuja todo empedrado desde 1835, aunque se hizo de a poco (SUPUESTO); el ancho de la calzada es aproximado.'],
    ['calles_empedrado_nueva', 'Calles empedradas (Ciudad Nueva)', [1867, 1920], (c) => !dentro(c), anchoViejo, piedra,
      'En la Ciudad Nueva se podía elegir entre macadam y empedrado de cuña (S68). Se dibuja empedrado desde 1867, el año del catastro de Capurro (SUPUESTO).'],
    ['calles_empedrado_explanada', 'Calles empedradas sobre la Ciudadela demolida', [1877, 1920], () => true, anchoViejo, piedra,
      'Las calles que pasan por donde estaban la Ciudadela, su foso y la explanada se abren después de la demolición (1877, S38). Empedradas hasta 1920, como las demás (SUPUESTO).', sobreCiudadela],
    ['calles_asfalto', 'Calles asfaltadas', [1920, 2026], () => true, anchoHoy, asfalto,
      'La ley de 1911 dispuso asfaltar la ciudad y desde 1920 se pavimentó con asfalto y hormigón (S68). Se dibuja todo asfaltado desde 1920 (SUPUESTO: fue calle por calle). Los adoquines que quedan en algunas calles de la Ciudad Vieja no tienen fecha en las fuentes.'],
  ];
  for (const [id, nombre, anios, filtro, ancho, m, descripcion, tramo] of capas) {
    const g = group(id, 'aproximado', { id, nombre, certeza: 'aproximado', fuentes: ['S68', 'S34', ...(tramo ? ['S38'] : [])], anios, fechas: `${anios[0]}-${anios[1]}`, descripcion });
    const me = new THREE.Mesh(cinta(filtro, 0.15, ancho, tramo || (anios[0] < 1877 ? (p) => !sobreCiudadela(p) : () => true)).build(), m); me.receiveShadow = true;
    add(g, me, { walk: true });
  }
}
