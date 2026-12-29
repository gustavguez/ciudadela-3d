// =====================================================================
//  Calzadas, pasto, árboles y faroles de 2026 (Ciudad Vieja y Centro)
// ---------------------------------------------------------------------
//  DÓNDE va cada cosa es DATO: aceras, espacios públicos, árboles y luminarias
//  de la Intendencia (S81; data/suelo2026.json, tools/suelo2026.py). El alto de
//  cada árbol también, salvo los que no lo tienen (6,5 m, SUPUESTO).
//  CÓMO es cada cosa es genérico: la copa, la palmera y el farol no copian la
//  especie ni el modelo real. Las plazas Independencia y Matriz tienen sus
//  propios árboles y faroles (js/plaza2026.js y js/plazaMatriz2026.js).
//  No frenan el paso.
// =====================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { extrude, flat, rng } from './geom.js';
import { alturaHoy } from './relieve.js';

const mat = (tipo, opts) => { const m = new THREE.MeshLambertMaterial(opts); m.userData.tipo = tipo; return m; };
const FUENTES_HOY = ['S81'], ANIOS = [2026, null];

/** Las calzadas y el pasto, como polígonos. `calzada` es el material de las calles de js/hoy2026.js. */
export function sueloMedido(data, g, add, calzada) {
  const pasto = mat('pasto', { color: 0x8fa35c }); pasto.polygonOffset = true; pasto.polygonOffsetFactor = -7; pasto.polygonOffsetUnits = -14;
  for (const [lista, y, m] of [[data.calzada, 0.16, calzada], [data.pasto, 0.17, pasto]]) {
    const gs = lista.map(([p, ...h]) => flat(p, y, m, h).geometry); if (!gs.length) continue;
    const me = new THREE.Mesh(mergeGeometries(gs), m); me.receiveShadow = true; add(g, me, { walk: true });
  }
  // la isla de la Puerta, entre las dos calzadas de Juncal (tools/suelo2026.py): los ejes son de OSM; el borde y el cordón, SUPUESTOS
  if (data.isla) { const i = extrude(data.isla, -0.5, 0.3, mat('piedra', { color: 0xdedad2 })); i.castShadow = false; add(g, i, { walk: true }); }
}

export function buildArbolado2026(data, { group }) {
  const gA = group('arbolado2026', 'ambientacion', { id: 'arbolado2026', nombre: 'Árboles y faroles de hoy', certeza: 'ambientacion', fuentes: FUENTES_HOY, anios: ANIOS, fechas: 'Registros de la Intendencia al 29 de diciembre de 2026.',
    descripcion: 'Cada árbol y cada farol está donde lo ubica el registro de la Intendencia de Montevideo (S81), y el alto de los árboles sale del mismo registro o del relevamiento de 2024. La forma es genérica: no copia la especie ni el modelo de farol.' });
  const r = rng(76), d = new THREE.Object3D(), CEL = 380;
  const poner = (geo, m, lista, fn, tono) => {
    const zonas = new Map(); for (const it of lista) { const k = `${Math.floor(it[0] / CEL)},${Math.floor(it[1] / CEL)}`; if (!zonas.has(k)) zonas.set(k, []); zonas.get(k).push(it); }
    for (const L of zonas.values()) {
      const I = new THREE.InstancedMesh(geo, m, L.length);
      L.forEach((it, i) => { d.position.set(it[0], alturaHoy(it[0], it[1]) + 0.1, it[1]); d.rotation.set(0, 0, 0); d.scale.setScalar(1); fn(it); d.updateMatrix(); I.setMatrixAt(i, d.matrix); if (tono) I.setColorAt(i, tono(it)); });
      I.castShadow = true; I.receiveShadow = true; I.computeBoundingSphere(); I.userData.sinRelieve = true; gA.add(I);
    }
  };
  for (const a of data.arboles) a.push(r());                                    // azar fijo por árbol: giro, ancho y tono
  const alto = (a) => a[2] || 6.5;
  // árbol de vereda de 9 m: tronco y copa de cuatro bultos
  const tronco = new THREE.CylinderGeometry(0.13, 0.22, 4.4, 6); tronco.translate(0, 2.2, 0);
  const bultos = [[0, 6.4, 0, 2.6], [1.5, 5.6, 0.6, 1.8], [-1.3, 5.8, -0.9, 1.9], [0.1, 5.7, 1.4, 1.7]].map(([x, y, z, s]) => { const q = new THREE.IcosahedronGeometry(s, 0); q.translate(x, y, z); return q; });
  const copa = mergeGeometries(bultos); copa.computeVertexNormals();
  const comunes = data.arboles.filter((a) => !a[3]), palmas = data.arboles.filter((a) => a[3]);
  const talle = (a) => { const k = alto(a) / 9; d.rotation.y = a[4] * 6.28; const w = Math.min(1.35, 0.35 + k * 0.6) * (0.9 + a[4] * 0.2); d.scale.set(w, k, w); };
  const verdes = [0x6f8d4c, 0x5f7f42, 0x7d9655, 0x66854a].map((c) => new THREE.Color(c));
  poner(tronco, mat('madera', { color: 0x8f7d66 }), comunes, talle);
  poner(copa, mat('arbol', { color: 0xffffff }), comunes, talle, (a) => verdes[Math.floor(a[4] * verdes.length)]);
  // palmera de 9 m
  const estipe = new THREE.CylinderGeometry(0.17, 0.26, 8, 7); estipe.translate(0, 4, 0);
  const hojas = []; for (let i = 0; i < 11; i++) { const h = new THREE.ConeGeometry(0.34, 2.9, 3); h.scale(1, 1, 0.3); h.translate(0, 1.45, 0); h.rotateZ(-1.2 - (i % 3) * 0.32); h.rotateY(i * 0.571); h.translate(0, 8.1, 0); hojas.push(h); }
  const penacho = mergeGeometries(hojas); penacho.computeVertexNormals();
  const talleP = (a) => { const k = alto(a) / 9, w = Math.min(1.3, 0.6 + k * 0.4); d.rotation.y = a[4] * 6.28; d.scale.set(w, k, w); };
  poner(estipe, mat('madera', { color: 0x9a8a72 }), palmas, talleP); poner(penacho, mat('arbol', { color: 0x6f8d4c }), palmas, talleP);
  // farol de columna de 8 m, con el brazo hacia la calzada; los de plaza van a la mitad
  const palo = new THREE.CylinderGeometry(0.07, 0.11, 8, 6); palo.translate(0, 4, 0);
  const brazo = new THREE.BoxGeometry(1.7, 0.08, 0.08); brazo.translate(0.8, 7.95, 0); const luz = new THREE.BoxGeometry(0.7, 0.14, 0.26); luz.translate(1.75, 7.92, 0);
  poner(mergeGeometries([palo, brazo, luz]), mat('tinta', { color: 0x4a4d4c }), data.faroles, ([, , bajo, giro]) => { d.rotation.y = giro; d.scale.set(1, bajo ? 0.5 : 1, 1); });
  return gA;
}
