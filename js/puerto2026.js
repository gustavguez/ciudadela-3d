// =====================================================================
//  El puerto de hoy (2026), con OpenStreetMap (S71; tools/puerto.mjs)
// ---------------------------------------------------------------------
//  Gus: «faltan muchos edificios el puerto etc en 2026» y «del puerto usá
//  Google también». Los galpones y depósitos ya entran con OSM y Overture
//  (hoy2026.js); acá va lo que no es un edificio:
//  DATO (OSM): dónde está cada grúa, los tanques (centro y radio), la planta
//  de la escollera, del muelle y de la cinta transportadora, el trazado de
//  las vías (en uso y en desuso) y la costa al norte del puerto.
//  SUPUESTO: la forma y el tamaño de las grúas (OSM marca sólo un punto),
//  la altura de los tanques, la de la escollera, el muelle y la cinta.
//  Fechas: sólo se sabe que están hoy. No se dibujan antes de 2026, para
//  no inventar desde cuándo.
// =====================================================================
import * as THREE from 'three';
import { flat, QuadBuilder } from './geom.js';

const mat = (tipo, opts) => { const m = new THREE.MeshLambertMaterial(opts); m.userData.tipo = tipo; return m; };
const caja = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; return b; };
const F = ['S71'];
const OSM = 'Datos © colaboradores de OpenStreetMap, licencia ODbL.';

/** Las cajas (x0, z0, x1, z1) de los tanques: lo que Overture levantó ahí como edificio no se dibuja (world.js). */
export function cajasPuerto(d) {
  return (d?.tanques || []).map(({ p: [x, z], r }) => [x - r - 1, z - r - 1, x + r + 1, z + r + 1]);
}

/** La tierra al norte del puerto, para el suelo de hoy (hoy2026.js). */
export const tierraPuerto = (d) => (d?.tierraNorte?.length > 2 ? [d.tierraNorte] : []);

export function buildPuerto2026(d, { group, add }) {
  if (!d) return null;
  const acero = mat('pintado', { color: 0xb9bcbd }), aceroOsc = mat('pintado', { color: 0x6f7476 });
  const rojo = mat('pintado', { color: 0x9c4a3a }), roca = mat('roca', { color: 0x8e877b }), hormigon = mat('piedra', { color: 0xb3aea5 });
  const n = { gruas: 0, tanques: 0 };

  // ---------------- grúas ----------------
  // De muelle: pórtico de 4 patas sobre el muelle y una pluma que sale sobre el agua (forma genérica SUPUESTA:
  // 42 m al pórtico, pluma de 50 m al agua y 20 m atrás, caballete a 68 m). OSM no dice el tipo ni el tamaño.
  const gruaMuelle = (g) => {
    const G = new THREE.Group();
    const [ax, az] = g.dirAgua; G.position.set(g.p[0], 0, g.p[1]); G.rotation.y = Math.atan2(ax, az);   // +z local = hacia el agua
    const luz = 30, ancho = 17, hP = 42;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = caja(1.6, hP, 1.6, acero, sx * ancho / 2, 0, sz * luz / 2); G.add(p); }
    for (const sx of [-1, 1]) G.add(caja(1.4, 2.2, luz + 1.6, acero, sx * ancho / 2, hP - 6, 0));     // vigas del pórtico
    for (const sz of [-1, 1]) G.add(caja(ancho + 1.6, 2.2, 1.4, acero, 0, hP - 6, sz * luz / 2));
    for (const sx of [-1, 1]) G.add(caja(1.2, 2.4, 50 + luz / 2 + 20, acero, sx * 2.6, hP, (50 - 20) / 2));   // pluma, sobre el agua
    G.add(caja(8, 5, 10, aceroOsc, 0, hP + 2.4, -luz / 2 - 2));                                     // sala de máquinas
    G.add(caja(3, 3, 3, aceroOsc, 0, hP - 4, 6));                                                    // cabina
    for (const sz of [-1, 1]) { const t = caja(1.0, 26, 1.0, acero, 0, 0, 0); t.position.set(0, hP + 13, sz * 6); t.rotation.x = -sz * 0.25; G.add(t); }   // caballete
    // tensores del caballete a la punta de la pluma y atrás
    const apice = new THREE.Vector3(0, hP + 26, 0);
    for (const fin of [new THREE.Vector3(0, hP + 2, 50), new THREE.Vector3(0, hP + 2, -20)]) {
      const L = apice.distanceTo(fin), t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, L, 6), aceroOsc);
      t.position.copy(apice).add(fin).multiplyScalar(0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fin.clone().sub(apice).normalize()); G.add(t);
    }
    G.userData.entero = [0, 0];
    return G;
  };
  // Antiguas (dos, hoy en exhibición según OSM): pórtico chico y pluma de celosía (forma SUPUESTA)
  const gruaAntigua = (g) => {
    const G = new THREE.Group(); G.position.set(g.p[0], 0, g.p[1]); G.rotation.y = Math.atan2(...g.dirAgua);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = caja(0.6, 8, 0.6, rojo, sx * 2.6, 0, sz * 2.6); p.rotation.x = sz * 0.08; G.add(p); }
    G.add(caja(6.4, 0.8, 6.4, rojo, 0, 8, 0));
    G.add(caja(4, 3.4, 4.4, rojo, 0, 8.8, -0.6));                         // casilla
    const pluma = caja(0.9, 0.9, 22, rojo, 0, 0, 0); pluma.position.set(0, 14, 10); pluma.rotation.x = -0.55; G.add(pluma);
    G.userData.entero = [0, 0];
    return G;
  };
  const oeste = d.gruas.filter((g) => !g.antigua && g.p[0] < -1000), centro = d.gruas.filter((g) => !g.antigua && g.p[0] >= -1000), antiguas = d.gruas.filter((g) => g.antigua);
  const ficha = (id, nombre, lista, desc) => {
    if (!lista.length) return;
    const cx = lista.reduce((s, g) => s + g.p[0], 0) / lista.length, cz = lista.reduce((s, g) => s + g.p[1], 0) / lista.length;
    const g = group(id, 'aproximado', { id, nombre, certeza: 'aproximado', fuentes: F, anios: [2026, null], pos: [cx, cz], fechas: 'Estado de OpenStreetMap al 26 de noviembre de 2026.', descripcion: `${desc} ${OSM}` });
    for (const x of lista) { add(g, x.antigua ? gruaAntigua(x) : gruaMuelle(x)); n.gruas++; }
  };
  ficha('gruas_muelle_oeste', 'Grúas de muelle (oeste)', oeste, `Las ${oeste.length} grúas del muelle del oeste del puerto. El lugar de cada una es el de OpenStreetMap; OSM no dice de qué tipo son ni cuánto miden: se dibujan como grúas de pórtico genéricas, con la pluma hacia el agua (forma y tamaño SUPUESTOS).`);
  ficha('gruas_muelle_centro', 'Grúas de muelle (centro)', centro, `Las ${centro.length} grúas del muelle del centro del puerto, en el lugar que marca OpenStreetMap. Tipo y tamaño: SUPUESTOS (grúa de pórtico genérica).`);
  ficha('gruas_antiguas', 'Grúas antiguas', antiguas, 'Dos grúas antiguas del puerto que hoy se muestran como atracción, según OpenStreetMap. No hay en el modelo dato de cuándo se hicieron ni de su forma exacta: se dibujan como grúas de pórtico chicas con pluma (SUPUESTO).');

  // ---------------- tanques ----------------
  if (d.tanques?.length) {
    const cx = d.tanques.reduce((s, t) => s + t.p[0], 0) / d.tanques.length, cz = d.tanques.reduce((s, t) => s + t.p[1], 0) / d.tanques.length;
    const g = group('tanques_puerto', 'aproximado', { id: 'tanques_puerto', nombre: 'Tanques', certeza: 'aproximado', fuentes: F, anios: [2026, null], pos: [cx, cz], fechas: 'Estado de OpenStreetMap al 26 de noviembre de 2026.',
      descripcion: `Los ${d.tanques.length} tanques al norte del puerto, con el lugar y el diámetro (unos 29 m) de su planta en OpenStreetMap, que no les pone nombre ni dice qué guardan. La altura (16 m) es SUPUESTA. ${OSM}` });
    const blanco = mat('pintado', { color: 0xd9d8d3 }), tapa = mat('crudo', { color: 0xa9aaa6 });
    const cil = new THREE.CylinderGeometry(1, 1, 1, 40), cono = new THREE.ConeGeometry(1, 1, 40);
    for (const t of d.tanques) {
      const T = new THREE.Group(); T.position.set(t.p[0], 0, t.p[1]);
      const c = new THREE.Mesh(cil, blanco); c.scale.set(t.r, 20, t.r); c.position.y = 6; c.castShadow = c.receiveShadow = true; T.add(c);   // de -4 a 16 m
      const k = new THREE.Mesh(cono, tapa); k.scale.set(t.r, 1.6, t.r); k.position.y = 16.8; k.castShadow = true; T.add(k);
      T.userData.entero = [0, 0];
      add(g, T, { solid: true }); n.tanques++;
    }
  }

  // ---------------- escollera ----------------
  if (d.escollera?.length > 2) {
    const [cx, cz] = d.escollera.reduce((a, p) => [a[0] + p[0] / d.escollera.length, a[1] + p[1] / d.escollera.length], [0, 0]);
    const g = group('escollera_puerto', 'aproximado', { id: 'escollera_puerto', nombre: 'Escollera', certeza: 'aproximado', fuentes: F, anios: [2026, null], pos: [cx, cz], fechas: 'Estado de OpenStreetMap al 26 de noviembre de 2026; desde cuándo está no se sabe en el modelo.',
      descripcion: `El rompeolas de piedra al norte de las dársenas, con la planta de OpenStreetMap. La altura sobre el agua (2 m) es SUPUESTA. ${OSM}` });
    const E = new THREE.Group();
    const sh = new THREE.Shape(d.escollera.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, -2, 0);
    const m = new THREE.Mesh(geo, roca); m.castShadow = m.receiveShadow = true; E.add(m);
    E.userData.entero = [cx, cz];   // sobre el agua: sube entero (no sigue el relieve de tierra)
    add(g, E, { walk: true });
  }

  // ---------------- muelle y cinta ----------------
  if (d.muelle?.length > 2) {
    const [cx, cz] = d.muelle.reduce((a, p) => [a[0] + p[0] / d.muelle.length, a[1] + p[1] / d.muelle.length], [0, 0]);
    const g = group('muelle_cinta', 'aproximado', { id: 'muelle_cinta', nombre: 'Muelle y cinta transportadora', certeza: 'aproximado', fuentes: F, anios: [2026, null], pos: [cx, cz], fechas: 'Estado de OpenStreetMap al 26 de noviembre de 2026.',
      descripcion: `Un muelle angosto que entra en la bahía, con una cinta transportadora techada encima que llega desde los tanques, según OpenStreetMap (planta y recorrido). La altura del muelle (2,5 m), la de la cinta (10 m) y sus apoyos son SUPUESTOS. ${OSM}` });
    const M = new THREE.Group();
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(d.muelle.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.8, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); geo.translate(0, 1.7, 0);
    const tab = new THREE.Mesh(geo, hormigon); tab.castShadow = tab.receiveShadow = true; M.add(tab);
    // pilotes cada 12 m sobre el eje del muelle y la cinta encima, con caballetes cada 24 m
    const cinta = d.cinta || [], yC = 10;
    for (let i = 0; i + 1 < cinta.length; i++) {
      const [x1, z1] = cinta[i], [x2, z2] = cinta[i + 1], L = Math.hypot(x2 - x1, z2 - z1); if (L < 1) continue;
      const tubo = caja(3.2, 3.2, L + 1.5, aceroOsc, 0, 0, 0); tubo.position.set((x1 + x2) / 2, yC, (z1 + z2) / 2); tubo.rotation.y = Math.atan2(x2 - x1, z2 - z1); M.add(tubo);
      for (let s = 0; s <= L; s += 24) { const x = x1 + (x2 - x1) * s / L, z = z1 + (z2 - z1) * s / L; M.add(caja(0.7, yC + 4, 0.7, acero, x, -4, z)); }
    }
    M.userData.entero = [cx, cz];
    add(g, M, { walk: true });
  }

  // ---------------- vías ----------------
  // balasto de 3 m y dos rieles (trocha 1,435 m: OSM), en uso y en desuso, siguiendo el suelo
  const vias = (id, nombre, lineas, desc) => {
    if (!lineas?.length) return;
    const qb = new QuadBuilder(), qr = new QuadBuilder(), bl = new THREE.Color(0xffffff);
    const cinta = (Q, p, hw, off, y) => {
      for (let i = 0; i + 1 < p.length; i++) {
        const [x1, z1] = p[i], [x2, z2] = p[i + 1], L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.1) continue;
        const ux = (x2 - x1) / L, uz = (z2 - z1) / L, nx = -uz, nz = ux;
        const a = (s, o) => [s[0] + nx * o, y, s[1] + nz * o];
        Q.quad([a(p[i], off - hw), a(p[i + 1], off - hw), a(p[i + 1], off + hw), a(p[i], off + hw)], [[0, 0], [L / 3, 0], [L / 3, 1], [0, 1]], bl, [0, 1, 0]);
      }
    };
    for (const p of lineas) { cinta(qb, p, 1.5, 0, 0.22); cinta(qr, p, 0.06, -0.72, 0.3); cinta(qr, p, 0.06, 0.72, 0.3); }
    const g = group(id, 'documentado', { id, nombre, certeza: 'documentado', fuentes: F, anios: [2026, null], fechas: 'Estado de OpenStreetMap al 26 de noviembre de 2026.', descripcion: `${desc} ${OSM}` });
    const balasto = mat('roca', { color: 0x857c70, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16, side: THREE.DoubleSide });
    const riel = mat('tinta', { color: 0x4a4744, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20, side: THREE.DoubleSide });
    for (const [Q, m] of [[qb, balasto], [qr, riel]]) { const me = new THREE.Mesh(Q.build(), m); me.receiveShadow = true; add(g, me); }
  };
  vias('vias_puerto', 'Vías del puerto', d.vias, 'Las vías del tren de carga dentro del puerto y hacia el norte, con el trazado de OpenStreetMap (trocha de 1,435 m).');
  vias('vias_puerto_desuso', 'Vías en desuso del puerto', d.viasDesuso, 'Vías que OpenStreetMap marca en desuso, con su trazado.');
  return n;
}
