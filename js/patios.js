// =====================================================================
//  Patios y fondos de las manzanas (v0.5): frutales, parras y aljibes
// ---------------------------------------------------------------------
//  Datos: De María (S31) cuenta "dos patios y corral" y "parrales e higueras en
//  los corrales". Mata et al. 2020 (S36): el agua de lluvia de las azoteas iba a
//  aljibes en los patios, rectangulares y abovedados bajo el piso, construidos
//  desde fines del siglo XVIII; de ellos sólo asoma el brocal.
//  Idea tomada del visor de Buenos Aires (S33), que siembra frutales, parras y
//  aljibes en los fondos.
//  SUPUESTO (ambientación): dónde va cada uno, cuántos, la forma del brocal y
//  del arco, y qué árbol es (higueras y otros frutales). Semilla fija.
//  Mallas instanciadas: una sola llamada de dibujo por tipo.
//  No frenan el paso.
// =====================================================================
import * as THREE from 'three';
import { alturaEn } from './relieve.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function sembrarPatios(W, M, liviano) {
  const zonas = W.patios || [];
  const r = rng(1726);
  const arboles = [], parras = [], aljibes = [];
  for (const P of zonas) {
    // franja libre del fondo: a 20 m de la línea de la calle (las casas tienen 11 a 18 m de fondo)
    const x0 = P.x0 + 20, x1 = P.x1 - 20, z0 = P.z0 + 20, z1 = P.z1 - 20;
    if (x1 - x0 < 6 || z1 - z0 < 6) continue;
    const area = (x1 - x0) * (z1 - z0);
    const usados = [];
    const libre = (x, z, d) => usados.every(([a, b, rr]) => Math.hypot(a - x, b - z) > d + rr);
    const poner = (lista, d, n) => {
      for (let k = 0, intentos = 0; k < n && intentos < n * 12; intentos++) {
        const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
        if (!libre(x, z, d)) continue;
        usados.push([x, z, d]); lista.push([x, z, r(), r()]); k++;
      }
    };
    poner(aljibes, 2.5, Math.round(area / 700 * P.densidad));
    poner(parras, 3, Math.round(area / 900 * P.densidad));
    poner(arboles, 2.2, Math.round(area / 110 * (liviano ? 0.5 : 1)));
  }

  const g = W.groups.tejido;
  const dummy = new THREE.Object3D();
  const inst = (geo, mat, lista, fn) => {
    if (!lista.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach((it, i) => { fn(dummy, it, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); m.computeBoundingBox?.();
    g.add(m); return m;
  };
  const suelo = (x, z) => alturaEn(x, z) + 0.2;

  // frutales: tronco y copa (naranjos, durazneros, higueras: tonos de verde distintos)
  const tronco = new THREE.CylinderGeometry(0.12, 0.2, 1.8, 6); tronco.translate(0, 0.9, 0);
  const copa = new THREE.IcosahedronGeometry(1.5, 1); copa.translate(0, 2.6, 0);
  const pos = copa.attributes.position; // copa irregular
  for (let i = 0; i < pos.count; i++) { const k = 0.85 + Math.sin(i * 12.9898) * 0.15; pos.setXYZ(i, pos.getX(i) * k, 2.6 + (pos.getY(i) - 2.6) * k * 0.85, pos.getZ(i) * k); }
  copa.computeVertexNormals();
  const hojas = new THREE.MeshLambertMaterial({ color: 0x8fa070 }); hojas.userData.tipo = 'arbol';
  inst(tronco, M.woodDark, arboles, (d, [x, z, a, b]) => { d.position.set(x, suelo(x, z), z); d.rotation.set(0, a * 6, 0); d.scale.setScalar(0.8 + b * 0.6); });
  const copas = inst(copa, hojas, arboles, (d, [x, z, a, b]) => { d.position.set(x, suelo(x, z), z); d.rotation.set(0, a * 6, 0); d.scale.set(0.8 + b * 0.6, 0.7 + a * 0.6, 0.8 + b * 0.6); });
  if (copas) {
    const verdes = [0x5d7a3a, 0x4f6b34, 0x6f8a44, 0x587040, 0x7a8f4c].map((c) => new THREE.Color(c));
    arboles.forEach((it, i) => copas.setColorAt(i, verdes[Math.floor(it[2] * verdes.length)]));
    copas.instanceColor.needsUpdate = true;
  }

  // parras: emparrado de 4 × 3 m sobre postes
  const parra = new THREE.BoxGeometry(4, 0.35, 3); parra.translate(0, 2.35, 0);
  const postes = new THREE.BufferGeometry();
  {
    const p = []; const b = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5); b.translate(0, 1.1, 0);
    for (const [x, z] of [[-1.8, -1.3], [1.8, -1.3], [-1.8, 1.3], [1.8, 1.3]]) { const c = b.clone(); c.translate(x, 0, z); p.push(c); }
    const pos2 = [], nor = []; for (const c of p) { const n = c.toNonIndexed(); pos2.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
    postes.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3)); postes.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  }
  const parraM = new THREE.MeshLambertMaterial({ color: 0x7d9655 }); parraM.userData.tipo = 'arbol';
  inst(parra, parraM, parras, (d, [x, z, a]) => { d.position.set(x, suelo(x, z), z); d.rotation.set(0, Math.round(a * 4) * Math.PI / 2, 0); d.scale.setScalar(1); });
  inst(postes, M.woodDark, parras, (d, [x, z, a]) => { d.position.set(x, suelo(x, z), z); d.rotation.set(0, Math.round(a * 4) * Math.PI / 2, 0); d.scale.setScalar(1); });

  // aljibes: brocal de mampostería encalada y arco de hierro con la roldana
  const brocal = new THREE.CylinderGeometry(0.75, 0.8, 0.9, 14, 1, true); brocal.translate(0, 0.45, 0);
  const tapa = new THREE.CircleGeometry(0.72, 14); tapa.rotateX(-Math.PI / 2); tapa.translate(0, 0.6, 0);
  const arco = new THREE.TorusGeometry(0.7, 0.035, 5, 14, Math.PI); arco.translate(0, 0.9, 0);
  inst(brocal, M.plaster, aljibes, (d, [x, z, a]) => { d.position.set(x, suelo(x, z), z); d.rotation.set(0, a * 6, 0); d.scale.setScalar(1); });
  inst(tapa, M.dark, aljibes, (d, [x, z]) => { d.position.set(x, suelo(x, z), z); d.rotation.set(0, 0, 0); d.scale.setScalar(1); });
  inst(arco, M.iron, aljibes, (d, [x, z, a]) => { d.position.set(x, suelo(x, z), z); d.rotation.set(0, a * 6, 0); d.scale.setScalar(1); });
  W.stats = { ...W.stats, arboles: arboles.length, parras: parras.length, aljibes: aljibes.length };
}
