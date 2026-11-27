// =====================================================================
//  Plaza Matriz (Plaza de la Constitución) de hoy (v0.11)
// ---------------------------------------------------------------------
//  DÓNDE va cada cosa sale de OpenStreetMap (data/plazamatriz2026.json, de
//  tools/plaza_matriz.mjs; S56): el contorno de la plaza, el punto de la
//  fuente, los cuatro senderos en diagonal y el anillo alrededor de la fuente
//  (surface=sett, adoquín de granito), los 32 bancos y la canilla. Eso es DATO.
//  CÓMO es cada cosa:
//   - Fuente (S60): de mármol, diseño de Juan Ferrari, inaugurada el
//     18/7/1871 con el agua corriente. Estanque circular; en el centro una
//     columna con tres platos que se achican hacia arriba; ocho faunos con
//     tritones en el borde; cuatro grifos alternados con emblemas al pie de
//     la columna; tres niños sostienen el segundo plato; arriba un niño que
//     bebe de un cuenco. Las MEDIDAS (estanque de ~10 m, ~8 m de alto) se
//     tomaron A OJO de fotos de Commons (S61) y las figuras son bultos
//     simplificados, no esculturas: APROXIMADO. Reja baja de hierro alrededor
//     del estanque (fotos S61).
//   - Árboles (fotos S61): plátanos altos a lo largo de los senderos (se
//     reconocen por la corteza manchada). OSM no tiene cargado ningún árbol
//     en esta plaza: CANTIDAD, LUGAR Y ALTURA SON SUPUESTOS (en hileras a
//     los dos lados de cada sendero, cada ~9 m, de ~16 m).
//   - Faroles negros con globo blanco, papeleras y bolas de hierro en la
//     entrada de los senderos (fotos S61). OSM no los tiene: van a los lados
//     de los senderos a distancias SUPUESTAS.
//   - Suelo: senderos de losas de granito y, entre ellos, tierra apisonada
//     (fotos S61). Ancho de los senderos: SUPUESTO (~5 m, a ojo).
//  El trazado en diagonal con bancos y faroles es de 1851 (S60); la fuente
//  de 1871. Esta capa se muestra sólo para hoy (2026).
// =====================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flat, bandPolygon, pointInPoly, rng } from './geom.js';

const mat = (tipo, opts) => { const m = new THREE.MeshLambertMaterial(opts); m.userData.tipo = tipo; return m; };

/**
 * @param data contenido de data/plazamatriz2026.json
 * @param ctx  { group, add, W } de world.js
 */
export function buildPlazaMatriz2026(data, { group, add, W }) {
  if (!data?.plaza || !data.fuente) return null;
  const g = group('plaza_matriz_hoy', 'aproximado', {
    id: 'plaza_matriz_hoy', nombre: 'Plaza Matriz o de la Constitución', certeza: 'aproximado', fuentes: ['S56', 'S60', 'S61'], anios: [1851, null],
    fechas: 'Trazado en diagonal con bancos y faroles de 1851; fuente de 1871 (Juan Ferrari), restaurada en 2011. Estado de OpenStreetMap al 25/11/2026.',
    descripcion: `La antigua Plaza Mayor, hoy Plaza de la Constitución. De OpenStreetMap (S56) salen su contorno, los cuatro senderos en diagonal y el anillo de adoquín alrededor de la fuente, la fuente y ${data.bancos.length} bancos, cada uno en su lugar. La fuente de mármol de 1871, diseño de Juan Ferrari, tiene un estanque circular con ocho faunos y tritones en el borde, cuatro grifos y emblemas al pie, y una columna de tres platos que se achican hacia arriba, sostenidos por niños y delfines, rematada por un niño que bebe de un cuenco (S60); aquí está simplificada y sus medidas se tomaron a ojo de fotos (S61). Los plátanos, los faroles y las papeleras salen de las fotos (S61): OSM no los tiene, así que cuántos son y dónde van es SUPUESTO. Desde 1851 se dibuja el trazado de hoy (senderos en diagonal, bancos y faroles); que sean los mismos lugares y el mismo pavimento que en 1851 es SUPUESTO, y la fuente aparece en 1871.`,
  });
  const [fx, fz] = centroAnillo(data) || data.fuente.pos;
  const r = rng(1871);
  const encima = (f) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 2 });

  // ---------- suelo: tierra apisonada y senderos de granito ----------
  const tierra = mat('tierra', { color: 0xc9b493, ...encima(-7) });
  add(g, flat(data.plaza.p, 0.14, tierra), { walk: true });
  const losa = mat('piedra', { color: 0xd9d5cd, ...encima(-10) });
  const ANCHO = 5;
  const rectos = data.senderos.filter((s) => !s.anillo);
  for (const s of rectos) {
    const [a, b] = recortar(s.p, data.plaza.p);
    add(g, flat(bandPolygon([a, b], ANCHO), 0.16, losa), { walk: true });
  }
  const anillo = data.senderos.find((s) => s.anillo);
  const RA = anillo ? anillo.p.reduce((m, [x, z]) => m + Math.hypot(x - fx, z - fz), 0) / anillo.p.length : 9.5;
  const disco = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.5, RA - ANCHO / 2 - 1.5), RA + ANCHO / 2, 48), losa);
  disco.rotation.x = -Math.PI / 2; disco.position.set(fx, 0.16, fz); disco.receiveShadow = true; add(g, disco, { walk: true });

  // ---------- la fuente (1871) ----------
  const gF = group('fuente_plaza_matriz', 'aproximado', { id: 'fuente_plaza_matriz', nombre: 'Fuente de la Plaza Matriz', certeza: 'aproximado', fuentes: ['S60', 'S61', 'S56'], anios: [1871, null], pos: [fx, fz],
    fechas: 'Inaugurada en 1871 (diseño de Juan Ferrari); restaurada en 2011 (S60).', descripcion: 'La fuente de mármol de 1871 (S60). Simplificada; medidas a ojo de fotos (S61).' });
  gF.add(fuente(fx, fz));

  // ---------- bancos (OSM): miran hacia el sendero más cercano ----------
  const madera = mat('madera', { color: 0x7a5a3c }), hierro = mat('tinta', { color: 0x2b2b2b });
  const gB = banco(madera, hierro);
  for (const [bx, bz] of data.bancos) {
    const { q, d } = masCerca([bx, bz], rectos.map((s) => recortar(s.p, data.plaza.p)), fx, fz, RA);
    const B = new THREE.Group(); B.position.set(bx, 0, bz);
    // el frente del banco (+z local) mira al punto del sendero
    B.rotation.y = Math.atan2(q[0] - bx, q[1] - bz);
    if (d > 12) B.rotation.y = Math.atan2(fx - bx, fz - bz);
    for (const m of gB) B.add(m.clone());
    g.add(B);
  }

  // ---------- plátanos, faroles, papeleras y bolas (SUPUESTOS en número y lugar) ----------
  const corteza = mat('madera', { color: 0xb8ab94 }), copa = mat('arbol', { color: 0x6f8d4c });
  const { tronco, fronda } = platano();
  const farolG = farol(hierro, mat('crudo', { color: 0xf4f1e8 }));
  const papelera = new THREE.CylinderGeometry(0.3, 0.27, 0.95, 10); papelera.translate(0, 0.475, 0);
  const bola = new THREE.SphereGeometry(0.28, 12, 8); bola.translate(0, 0.28, 0);
  const lejosDeTodo = (p, min) => Math.hypot(p[0] - fx, p[1] - fz) > RA + ANCHO / 2 + min && pointInPoly(p, achicar(data.plaza.p, 2));
  let nArboles = 0;
  for (const s of rectos) {
    const [a, b] = recortar(s.p, data.plaza.p);
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    for (const lado of [-1, 1]) {
      for (let t = 4; t < L - 3; t += 9) {
        const off = lado * (ANCHO / 2 + 2.2 + r() * 0.8);
        const p = [a[0] + ux * t + nx * off, a[1] + uz * t + nz * off];
        if (!lejosDeTodo(p, 2.5)) continue;
        const T = new THREE.Group(); T.position.set(p[0], 0, p[1]); T.rotation.y = r() * Math.PI * 2;
        const s2 = 0.85 + r() * 0.3; T.scale.set(s2, 0.9 + r() * 0.25, s2);
        const m1 = new THREE.Mesh(tronco, corteza), m2 = new THREE.Mesh(fronda, copa); m1.castShadow = m2.castShadow = true;
        T.add(m1, m2); g.add(T); nArboles++;
      }
      // faroles a mitad de camino entre árboles, del lado de adentro del sendero
      for (let t = 8.5; t < L - 3; t += 18) {
        const p = [a[0] + ux * t + nx * lado * (ANCHO / 2 + 0.5), a[1] + uz * t + nz * lado * (ANCHO / 2 + 0.5)];
        if (!lejosDeTodo(p, 1)) continue;
        const F = new THREE.Group(); F.position.set(p[0], 0, p[1]); for (const m of farolG) F.add(m.clone()); g.add(F);
        const pp = new THREE.Mesh(papelera, hierro); pp.position.set(p[0] + ux * 1.2, 0, p[1] + uz * 1.2); pp.castShadow = true; g.add(pp);
      }
    }
    // bolas de hierro en la boca del sendero (el extremo que da a la calle)
    const boca = Math.hypot(a[0] - fx, a[1] - fz) > Math.hypot(b[0] - fx, b[1] - fz) ? [a, 1] : [b, -1];
    for (const k of [-1.6, 0, 1.6]) {
      const m = new THREE.Mesh(bola, hierro);
      m.position.set(boca[0][0] + ux * boca[1] * 1.2 + nx * k, 0, boca[0][1] + uz * boca[1] * 1.2 + nz * k); g.add(m);
    }
  }
  W.plazaMatriz2026 = { bancos: data.bancos.length, arboles: nArboles, anillo: +RA.toFixed(1) };
  return g;

  // ---------------------------------------------------------------
  function fuente(x, z) {
    const F = new THREE.Group(); F.position.set(x, 0, z);
    const marmol = mat('piedra', { color: 0xeeebe4 }), agua = mat('agua', { color: 0x6d8f99, ...encima(-4) });
    const geos = [];
    const pieza = (geo, y) => { geo.translate(0, y, 0); geos.push(geo); };
    const R = 5;                                                     // estanque: ~10 m (a ojo)
    pieza(new THREE.CylinderGeometry(R + 0.6, R + 0.7, 0.3, 48), 0.15);           // escalón de piedra
    { const o = new THREE.LatheGeometry([new THREE.Vector2(R - 0.35, 0.3), new THREE.Vector2(R + 0.15, 0.3), new THREE.Vector2(R + 0.25, 0.85), new THREE.Vector2(R + 0.1, 0.95), new THREE.Vector2(R - 0.35, 0.95), new THREE.Vector2(R - 0.35, 0.3)], 48); geos.push(o); }   // borde
    pieza(new THREE.CylinderGeometry(1.5, 1.8, 1.4, 16), 1.0);                     // zócalo central (grifos y emblemas)
    // columna con tres platos que se achican hacia arriba
    const plato = (rad, y) => { const p = new THREE.LatheGeometry([new THREE.Vector2(0.2, 0), new THREE.Vector2(rad * 0.35, 0.05), new THREE.Vector2(rad, 0.35), new THREE.Vector2(rad * 1.02, 0.5), new THREE.Vector2(rad * 0.9, 0.5), new THREE.Vector2(0.2, 0.25)], 32); p.translate(0, y, 0); geos.push(p); };
    pieza(new THREE.CylinderGeometry(0.45, 0.6, 1.4, 12), 2.4);
    plato(2.5, 3.0);
    pieza(new THREE.CylinderGeometry(0.3, 0.4, 1.5, 12), 4.2);                      // los tres niños: un fuste
    plato(1.55, 4.9);
    pieza(new THREE.CylinderGeometry(0.22, 0.3, 1.2, 12), 5.9);                     // los delfines
    plato(0.85, 6.4);
    pieza(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 10), 7.1);
    { const c = new THREE.CylinderGeometry(0.16, 0.12, 0.7, 10); c.translate(0, 7.7, 0); geos.push(c); }      // el niño (bulto)
    { const c = new THREE.SphereGeometry(0.14, 10, 8); c.translate(0, 8.15, 0); geos.push(c); }
    // ocho faunos con tritones en el borde y cuatro grifos al pie: bultos (no esculturas)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, rr = R - 0.1;
      const b = new THREE.CylinderGeometry(0.28, 0.38, 1.25, 8); b.translate(Math.cos(a) * rr, 0.95 + 0.62, Math.sin(a) * rr); geos.push(b);
      const h = new THREE.SphereGeometry(0.2, 8, 6); h.translate(Math.cos(a) * rr, 0.95 + 1.4, Math.sin(a) * rr); geos.push(h);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const b = new THREE.BoxGeometry(0.7, 0.9, 1.3); b.rotateY(-a); b.translate(Math.cos(a) * 1.9, 0.75 + 0.45, Math.sin(a) * 1.9); geos.push(b);
    }
    const m = new THREE.Mesh(mergeGeometries(geos.map((q) => q.toNonIndexed())), marmol); m.castShadow = m.receiveShadow = true; F.add(m);
    const w = new THREE.Mesh(new THREE.CircleGeometry(R - 0.35, 48), agua); w.rotation.x = -Math.PI / 2; w.position.y = 0.8; F.add(w);
    for (const [rad, y] of [[2.4, 3.42], [1.45, 5.32]]) { const ww = new THREE.Mesh(new THREE.CircleGeometry(rad, 24), agua); ww.rotation.x = -Math.PI / 2; ww.position.y = y; F.add(ww); }
    // reja baja de hierro alrededor del estanque
    const RR = R + 1.3, n = 72, rg = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const b = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 4); b.translate(Math.cos(a) * RR, 0.45, Math.sin(a) * RR); rg.push(b); }
    for (const y of [0.12, 0.85]) { const t = new THREE.TorusGeometry(RR, 0.03, 4, 72); t.rotateX(Math.PI / 2); t.translate(0, y, 0); rg.push(t); }
    const reja = new THREE.Mesh(mergeGeometries(rg.map((q) => q.toNonIndexed())), mat('tinta', { color: 0x262626 })); F.add(reja);
    F.updateMatrixWorld(true);
    W.interactables.push({ id: 'fuente_plaza_matriz', pos: new THREE.Vector3(x + RR + 1, 1.5, z), radio: 6, etiqueta: () => 'Ver: Fuente de la Plaza Matriz (1871)', accion: () => ({ info: g.userData.info }) });
    return F;
  }
}

// El centro del anillo de senderos (OSM) es más fiel para la fuente que su punto.
function centroAnillo(data) {
  const a = data.senderos.find((s) => s.anillo); if (!a) return null;
  let x = 0, z = 0; for (const [px, pz] of a.p) { x += px / a.p.length; z += pz / a.p.length; }
  return [x, z];
}
// Recorta un sendero de dos puntos a la plaza (OSM los hace llegar hasta el cordón de enfrente).
function recortar(p, poly) {
  let [a, b] = [p[0], p.at(-1)];
  const dentro = (q) => pointInPoly(q, poly);
  const mover = (desde, hacia) => { let q = desde; for (let i = 0; i < 60 && !dentro(q); i++) q = [q[0] + (hacia[0] - q[0]) * 0.05, q[1] + (hacia[1] - q[1]) * 0.05]; return q; };
  if (!dentro(a)) a = mover(a, b);
  if (!dentro(b)) b = mover(b, a);
  return [a, b];
}
function achicar(poly, d) {
  let cx = 0, cz = 0; for (const [x, z] of poly) { cx += x / poly.length; cz += z / poly.length; }
  return poly.map(([x, z]) => { const L = Math.hypot(x - cx, z - cz); return [x - ((x - cx) / L) * d, z - ((z - cz) / L) * d]; });
}
function masCerca(p, segs, fx, fz, RA) {
  let best = { q: [fx, fz], d: Math.abs(Math.hypot(p[0] - fx, p[1] - fz) - RA) };
  if (best.d < 6) { const L = Math.hypot(p[0] - fx, p[1] - fz); best.q = [fx + (p[0] - fx) / L * RA, fz + (p[1] - fz) / L * RA]; }
  for (const [a, b] of segs) {
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
    const q = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < best.d) best = { q, d };
  }
  return best;
}
// Banco de plaza con respaldo (OSM backrest=yes): tablas de madera sobre patas de hierro; mira a +z.
function banco(madera, hierro) {
  const out = [];
  const b = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; out.push(o); };
  b(1.8, 0.05, 0.45, madera, 0, 0.45, 0);
  b(1.8, 0.4, 0.05, madera, 0, 0.72, -0.24, -0.2);
  for (const sx of [-0.75, 0.75]) { b(0.06, 0.45, 0.06, hierro, sx, 0.22, 0.17); b(0.06, 0.9, 0.06, hierro, sx, 0.45, -0.2); }
  return out;
}
// Farol de hierro negro con globo blanco (~4 m).
function farol(hierro, globo) {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 3.6, 8), hierro); p.position.y = 1.8; p.castShadow = true;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 8), hierro); base.position.y = 0.25;
  const gl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), globo); gl.position.y = 3.85;
  return [p, base, gl];
}
// Plátano de ~16 m: tronco que se abre en ramas y una copa de varios bultos.
function platano() {
  const tg = [];
  const palo = (a, b, r0, r1) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const q = new THREE.CylinderGeometry(r1, r0, d.length(), 7);
    q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    q.translate(...A.clone().add(B).multiplyScalar(0.5).toArray()); tg.push(q);
  };
  palo([0, 0, 0], [0, 5.5, 0], 0.38, 0.3);
  palo([0, 5.3, 0], [2.2, 10, 0.6], 0.24, 0.12);
  palo([0, 5.3, 0], [-1.6, 10.5, -1.2], 0.24, 0.12);
  palo([0, 5.3, 0], [-0.3, 11.5, 1.8], 0.22, 0.1);
  const tronco = mergeGeometries(tg.map((q) => q.toNonIndexed()));
  const fg = [];
  for (const [x, y, z, s] of [[0, 12.5, 0, 3.6], [2.6, 11.2, 0.8, 2.7], [-2.2, 11.6, -1.4, 2.8], [-0.4, 12, 2.4, 2.6], [1.2, 14, -1, 2.4], [-1.4, 13.6, 1.2, 2.3]]) {
    const q = new THREE.IcosahedronGeometry(s, 1); q.scale(1, 0.72, 1); q.translate(x, y, z); fg.push(q.toNonIndexed());
  }
  const fronda = mergeGeometries(fg); fronda.computeVertexNormals();
  return { tronco, fronda };
}
