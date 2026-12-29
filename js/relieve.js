// =====================================================================
//  Relieve del terreno (v0.5)
// ---------------------------------------------------------------------
//  La península no es plana: sube desde la bahía y el río hasta una loma.
//  Las alturas salen de curvas de nivel cada 2 m (S35), pasadas a una grilla
//  de 10 m por tools/relieve.mjs (data/relieve.json). Son las de HOY,
//  suavizadas: sirven para la forma general de la loma, no para el detalle
//  (APROXIMADO). Idea y criterio tomados del visor de Buenos Aires (S33).
//
//  Cómo se aplica, después de construir todo a nivel cero:
//   - el terreno, las calles, las murallas, la Ciudadela y las casas se
//     deforman punto por punto (siguen la pendiente, como en la realidad);
//   - los edificios con nombre (LUGARES) suben enteros, a la altura más baja
//     de su planta: así el techo no se inclina y el pie no queda en el aire;
//   - lo chico (cañones, puertas, árboles) sube entero a la altura de su lugar.
//  ?relieve=0 lo apaga; ?relieve=2 lo exagera al doble.
// =====================================================================
import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { pointInPoly } from './geom.js';

let G = null, H = null, K = 1;
let G2 = null, H2 = null;   // v0.13: el relieve «de hoy» (data/relieve_hoy.json), para lo de 1860 en adelante

export async function cargarRelieve() {
  const m = location.search.match(/[?&]relieve=([\d.]+)/);
  K = m ? +m[1] : 1;
  if (!K) return false;
  try {
    const r = await fetch('data/relieve.json'); G = await r.json();
    const bin = atob(G.h); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    H = new Int16Array(u8.buffer);
    try { G2 = await fetch('data/relieve_hoy.json').then((r) => r.json()); const b2 = atob(G2.h), v2 = new Uint8Array(b2.length); for (let i = 0; i < b2.length; i++) v2[i] = b2.charCodeAt(i); H2 = new Int16Array(v2.buffer); } catch (e) { G2 = H2 = null; }
    return true;
  } catch (e) { console.warn('Sin relieve:', e); G = null; return false; }
}

// Altura del terreno (metros) en un punto del modelo. 0 si no hay relieve.
export function alturaEn(x, z) { return grilla(G, H, x, z); }
// el suelo de hoy, con la tierra ganada al río: lo que se construyó desde 1860 sigue a éste
export function alturaHoy(x, z) { return G2 ? grilla(G2, H2, x, z) : grilla(G, H, x, z); }
// Entre 1860 y 2025 no hay suelo dibujado al este de x = 1477: ahí la altura sigue cayendo a cero, como antes de sumar
// ESTE_HOY (js/data.js), para que las calles de esos años no queden en el aire.
const TOPE = 1480;
function alturaSiglo(x, z) { return G2 ? grilla(G2, H2, x, z, TOPE) : grilla(G, H, x, z); }
function grilla(G, H, x, z, tope = Infinity) {
  if (!G) return 0;
  const fx = (x - G.x0) / G.paso, fz = (z - G.z0) / G.paso;
  const i = Math.max(0, Math.min(G.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(G.nz - 2, Math.floor(fz)));
  const u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fz - j));
  const e0 = G.x0 + i * G.paso < tope ? 1 : 0, e1 = G.x0 + (i + 1) * G.paso < tope ? 1 : 0;
  const a = H[j * G.nx + i] * e0, b = H[j * G.nx + i + 1] * e1, c = H[(j + 1) * G.nx + i] * e0, d = H[(j + 1) * G.nx + i + 1] * e1;
  return ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) / 10 * K;
}

/** El suelo de hoy como textura (metros), para el dibujo: { tex, area: x0, z0, 1/ancho, 1/alto }, o null sin relieve. */
export function texturaAltura() {
  const g = G2 || G, h = H2 || H; if (!g) return null;
  const d = new Uint16Array(g.nx * g.nz); for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(h[i] / 10 * K);
  const tex = new THREE.DataTexture(d, g.nx, g.nz, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  return { tex, area: [g.x0 - g.paso / 2, g.z0 - g.paso / 2, 1 / (g.nx * g.paso), 1 / (g.nz * g.paso)] };
}

const caja = new THREE.Box3(), tam = new THREE.Vector3();
function anchoEnPlanta(o) { caja.setFromObject(o); if (caja.isEmpty()) return 0; caja.getSize(tam); return Math.hypot(tam.x, tam.z); }

// Sube un objeto entero `h` metros (en coordenadas del mundo).
function subir(o, h) {
  if (!h) return;
  const p = o.parent; const a = new THREE.Vector3(), b = new THREE.Vector3(0, h, 0);
  p.updateMatrixWorld(); const inv = p.matrixWorld.clone().invert();
  a.applyMatrix4(inv); b.applyMatrix4(inv);
  o.position.add(b.sub(a));
}

// v0.6: 16 pasadas (antes 7): los triángulos largos y finos de la costa quedaban sin partir y hacían cuñas
const tesela = new TessellateModifier(14, 16);
const vistas = new Set();
function deformar(mesh, extra = null, alt = alturaEn) {
  let g = mesh.geometry;
  if (vistas.has(g)) { g = g.clone(); mesh.geometry = g; }
  // los paños grandes se parten para que puedan seguir la pendiente
  if (!Array.isArray(mesh.material) && g.attributes.position.count < 400000) {
    g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3());
    if (Math.max(s.x, s.z) > 14) { const t = tesela.modify(g); g.dispose(); g = t; mesh.geometry = g; }
  }
  vistas.add(g);
  mesh.updateMatrixWorld();
  const M = mesh.matrixWorld, inv = M.clone().invert(), v = new THREE.Vector3(), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(M);
    v.y += alt(v.x, v.z) + (extra ? extra(v.x, v.z) : 0);
    v.applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  if (g.attributes.normal) g.computeVertexNormals();
  g.computeBoundingBox(); g.computeBoundingSphere();
}

function recorrer(o, alt = alturaEn) {
  for (const c of [...o.children]) {
    if (c.userData.sinRelieve) continue;   // ya levantado al construirlo (los edificios de hoy, uno por uno)
    // lo que debe subir entero (un puente: pilares, tablero y barandas juntos) a la altura de un punto dado
    if (c.userData.entero) { const [ex, ez] = c.userData.entero; c.updateMatrixWorld(); const w = c.localToWorld(new THREE.Vector3(ex, 0, ez)); subir(c, alt(w.x, w.z)); continue; }
    if (c.userData.seguir) { deformar(c, null, alt); continue; }   // chico, pero apoyado en la pendiente de punta a punta (la boca y las barandas del Mausoleo)
    const ancho = anchoEnPlanta(c);
    if (ancho < 30) {                 // chico: entero, a la altura de su centro
      caja.setFromObject(c); const cx = (caja.min.x + caja.max.x) / 2, cz = (caja.min.z + caja.max.z) / 2;
      subir(c, alt(cx, cz));
      continue;
    }
    if (c.isMesh) deformar(c, null, alt);
    recorrer(c, alt);
  }
}
// lo que empieza desde 1860 sigue el suelo de hoy (con la tierra ganada); lo anterior, el de 1810
const deHoy = (g) => { const an = g.userData.info?.anios; if (!an) return false; const t0 = Array.isArray(an[0]) ? an[0][0] : an[0]; return t0 != null && t0 >= 1860 && (t0 >= 2026 ? alturaHoy : alturaSiglo); };

// Aplica el relieve a todo el mundo ya construido.
export function aplicarRelieve(W, idsEnteros) {
  if (!G) return;
  // El pasto que queda bajo la ciudad (tapado por la tierra de las calles) se hunde medio metro, para que
  // no asome entre los triángulos de la tierra, que se deforman distinto.
  const ciudad = W.intramuros;
  for (const m of W.terrainMeshes || []) deformar(m, (x, z) => (ciudad && pointInPoly([x, z], ciudad) ? -0.6 : 0));
  const hechas = new Set(W.terrainMeshes || []);
  for (const [id, g] of Object.entries(W.groups)) {
    if (id === 'terreno') { for (const c of g.children) if (!hechas.has(c)) { if (c.isMesh) deformar(c); recorrer(c); } continue; }
    if (idsEnteros.has(id)) {
      // edificio con nombre: entero, a la altura más baja de su planta
      caja.setFromObject(g); if (caja.isEmpty()) continue;
      let h = Infinity;
      for (const x of [caja.min.x, (caja.min.x + caja.max.x) / 2, caja.max.x]) for (const z of [caja.min.z, (caja.min.z + caja.max.z) / 2, caja.max.z]) h = Math.min(h, alturaEn(x, z));
      g.position.y += h; g.updateMatrixWorld(true);
      continue;
    }
    const alt = deHoy(g) || alturaEn;
    if (g.isMesh) deformar(g, null, alt);
    recorrer(g, alt);
    g.updateMatrixWorld(true);
  }
  for (const it of W.interactables) it.pos.y += alturaEn(it.pos.x, it.pos.z);
}
