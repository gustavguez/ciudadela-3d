// =====================================================================
//  Plaza Independencia de hoy, Monumento a Artigas y Mausoleo (v0.9)
// ---------------------------------------------------------------------
//  DÓNDE va cada cosa sale de OpenStreetMap (data/plaza2026.json, de
//  tools/plaza.mjs; S56): el contorno de la plaza, el punto de la estatua,
//  el contorno del mausoleo, las cuatro fuentes, los canteros, un memorial
//  sin nombre y cada árbol. Eso es DATO.
//  CÓMO es cada cosa:
//   - Monumento (1923, S57): 17 m entre basamento y estatua, granito gris
//     pulido, zócalo escalonado, friso de bronce de casi 2 m con el Éxodo.
//     El reparto de esos 17 m entre escalones, zócalo, cuerpo, friso, remate
//     y estatua, y las medidas en planta, se midieron A OJO en fotos de
//     Commons (S59): APROXIMADO. La estatua (v0.11) es una representación
//     simplificada hecha mirando fotos (no un escaneo); el friso, una
//     procesión genérica de figuras en bulto, no las de Zanelli.
//     Mira al oeste, hacia la Ciudad Vieja (fotos S59).
//   - Mausoleo (1977, S58): dos anchas escalinatas de granito que bajan a la
//     cámara y una mastaba de granito que hace de lucernario, al oeste.
//     Disposición tomada de fotos (S59): APROXIMADA. El terreno no se
//     excava: cada escalinata se ve por un pozo de stencil (ver más abajo).
//     Bajan unos 4,3 m (SUPUESTO) hasta un descanso con la entrada a la cámara.
//   - Plaza: pavimento de piedra (OSM surface=paving_stones; dibujo genérico),
//     canteros de pasto, fuentes (sólo la taza: no se sabe cómo es el surtidor)
//     y palmeras. OSM no dice la especie ni la altura de cada árbol; Wikipedia
//     (S58) y las fotos (S59) muestran palmeras: se dibujan todas como
//     palmeras de unos 11 m (SUPUESTO). No hay faroles en OSM: no se ponen.
// =====================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { extrude, flat, offsetInside, rng } from './geom.js';
import * as TX from './textures.js';

const mat = (tipo, opts) => { const m = new THREE.MeshLambertMaterial(opts); m.userData.tipo = tipo; return m; };

/**
 * @param data contenido de data/plaza2026.json
 * @param ctx  { group, add, W } de world.js
 */
export function buildPlaza2026(data, { group, add, W }) {
  if (!data?.plaza || !data.estatua || !data.mausoleo) return null;
  const granito = mat('piedra', { color: 0xa4a29d });
  const granitoOsc = mat('piedra', { color: 0x8e8c88 });
  const bronce = mat('tinta', { color: 0x46503f });
  const bronceEst = mat('tinta', { color: 0x76836b });   // la estatua, algo más clara para que se lean las formas
  const friso = mat('pintado', { map: TX.frisoTexture() });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; return b; };

  // ---------- marco del mausoleo: eje u a lo largo de la plaza (hacia el este), v hacia el sur ----------
  const Q = data.mausoleo.p;            // 4 esquinas en OSM
  let cx = 0, cz = 0; for (const [x, z] of Q) { cx += x / Q.length; cz += z / Q.length; }
  let lado = [Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]], otro = [Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]];
  if (Math.hypot(...otro) > Math.hypot(...lado) ) [lado, otro] = [otro, lado];
  if (lado[0] < 0) lado = [-lado[0], -lado[1]];
  const L = Math.hypot(...lado), A = Math.hypot(...otro);
  const ang = Math.atan2(lado[1], lado[0]);                     // giro del eje u respecto de +x
  const u = [Math.cos(ang), Math.sin(ang)], v = [-Math.sin(ang), Math.cos(ang)];
  const aLocal = ([x, z]) => [(x - cx) * u[0] + (z - cz) * u[1], (x - cx) * v[0] + (z - cz) * v[1]];
  const [eu, ev] = aLocal(data.estatua.pos);                     // la estatua, en el marco del mausoleo

  // ---------- 1. Monumento (1923) ----------
  const gMon = group('monumento_artigas', 'aproximado', {
    id: 'monumento_artigas', nombre: 'Monumento a Artigas', certeza: 'aproximado', fuentes: ['S57', 'S58', 'S59', 'S56'], anios: [1923, null],
    fechas: 'Inaugurado el 28 de febrero de 1923 (S57).', pos: data.estatua.pos,
    descripcion: 'Estatua ecuestre de José Artigas, obra de Angelo Zanelli, fundida en Italia e inaugurada el 28 de febrero de 1923. Entre el basamento y la escultura suma 17 metros: zócalo escalonado y basamento de granito gris pulido, y un friso de bronce de casi 2 m que representa el Éxodo del Pueblo Oriental (S57). El lugar es el de OpenStreetMap (S56). Cuánto mide cada parte y la planta se midieron a ojo en fotos (S59): son aproximados. Mira al oeste, hacia la Ciudad Vieja (fotos S59). La estatua se rehízo en 2026 mirando fotos: Artigas con la cabeza descubierta, capote, casaca y botas, las riendas en las manos; el caballo al paso con una mano alzada y el cuello arqueado. Es una representación simplificada, no una copia de la obra. El friso lleva una procesión de figuras en bulto, genérica: muestra cómo es, no reproduce las figuras de Zanelli. Arriba del friso, «ARTIGAS» en letras de bronce.',
  });
  const M = new THREE.Group(); M.position.set(cx, 0, cz); M.rotation.y = -ang; gMon.add(M);
  const mon = new THREE.Group(); mon.position.set(eu, 0, ev); M.add(mon);
  // alturas (m), de abajo arriba; suman 17 con la estatua. Reparto medido a ojo en fotos (S59): APROXIMADO.
  const H0 = 1.4, H1 = 2.6, H2 = 0.4, H3 = 2.3, H4 = 2.0, H5 = 1.9, HE = 5.8;
  let y = 0;
  add(mon, box(10.0, H0 + 1, 6.4, granito, 0, y - 1, 0), { solid: true }); y += H0;          // cimiento (desde 1977 queda dentro de las gradas)
  for (let k = 0; k < 3; k++) mon.add(box(10.6 - k * 0.3, 0.16, 7.0 - k * 0.3, granitoOsc, 0, y - 0.48 + k * 0.16, 0));   // escalones del zócalo
  add(mon, box(10.0, H1, 6.4, granito, 0, y, 0), { solid: true }); y += H1;          // zócalo
  mon.add(box(8.4, H2, 5.4, granitoOsc, 0, y, 0)); y += H2;                           // moldura
  mon.add(box(7.6, H3, 4.8, granito, 0, y, 0)); y += H3;                              // cuerpo
  const fr = new THREE.Mesh(new THREE.BoxGeometry(7.0, H4, 4.2), [friso, friso, bronce, bronce, friso, friso]);
  fr.position.set(0, y + H4 / 2, 0); fr.castShadow = true; mon.add(fr);
  mon.add(frisoRelieve(bronce, 7.0, 4.2, H4, y));                                     // las figuras del friso, en bulto
  mon.add(box(7.5, 0.16, 4.7, bronce, 0, y, 0)); mon.add(box(7.5, 0.16, 4.7, bronce, 0, y + H4 - 0.16, 0));   // listeles
  y += H4;                                                                            // friso de bronce
  // remate: se angosta hacia arriba, con «ARTIGAS» en letras de bronce al frente (oeste) y cornisa
  { let gR = new THREE.CylinderGeometry(1, 1, H5, 4, 1).toNonIndexed(); gR.rotateY(Math.PI / 4); gR.scale(7.0 / Math.SQRT2, 1, 4.2 / Math.SQRT2);
    const pp = gR.attributes.position; for (let k = 0; k < pp.count; k++) if (pp.getY(k) > 0) { pp.setX(k, pp.getX(k) * 0.9); pp.setZ(k, pp.getZ(k) * 0.88); }
    gR.computeVertexNormals(); const mR = new THREE.Mesh(gR, granito); mR.position.y = y + H5 / 2; mR.castShadow = mR.receiveShadow = true; mon.add(mR); }
  { const ins = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.55), mat('pintado', { map: TX.letrasTexture('ARTIGAS'), transparent: true }));
    ins.rotation.y = -Math.PI / 2; ins.rotation.x = 0; ins.position.set(-3.35, y + H5 * 0.62, 0); mon.add(ins); }
  y += H5;                                                                            // remate
  mon.add(box(6.6, 0.3, 3.9, granitoOsc, 0, y - 0.05, 0));
  mon.add(box(5.6, 0.35, 3.1, granito, 0, y + 0.25, 0)); y += 0.6;                    // plinto de la estatua
  const est = estatua(bronceEst, HE, data.estatuaMalla); est.position.y = y; est.rotation.y = Math.PI; mon.add(est);   // mira hacia −u: al oeste
  mon.userData.entero = [0, 0];
  W.monumentoArtigas = { alto: y + HE };

  // ---------- 2. Mausoleo (1977): gradas, escalinatas y mastaba ----------
  const gMau = group('mausoleo_artigas', 'aproximado', {
    id: 'mausoleo_artigas', nombre: 'Mausoleo de Artigas', certeza: 'aproximado', fuentes: ['S58', 'S59', 'S56'], anios: [1977, null],
    fechas: 'Aprobado el 27 de septiembre de 1974; inaugurado el 19 de junio de 1977 (S58).',
    descripcion: 'Bajo el monumento, la cámara donde descansan los restos de Artigas, de los arquitectos Lucas Ríos Demalde y Alejandro Morón (1977). Dos anchas escalinatas de granito bajan a la cámara y una mastaba de granito hace de lucernario (S58); la custodia una guardia de Blandengues. El contorno es el de OpenStreetMap (S56); dónde va cada escalinata y la mastaba se tomó de fotos (S59) y es aproximado. Cuánto bajan las escalinatas (unos 4 m) y dónde está la entrada a la cámara al pie de cada una son SUPUESTOS.',
  });
  const MM = new THREE.Group(); MM.position.set(cx, 0, cz); MM.rotation.y = -ang; gMau.add(MM);
  // gradas alrededor del monumento: 4 escalones de 0,35 m (fotos S59)
  // (la plaza baja unos 2 m a lo largo del mausoleo: la primera grada, las barandas y la mastaba siguen bajo el piso
  // para que del lado bajo no queden en el aire)
  for (let i = 0; i < 4; i++) { const pie = i ? 0 : 1.6; add(MM, box(16.6 - i * 1.4, 0.35 + pie, 12.6 - i * 1.4, granito, eu, i * 0.35 - pie, ev), { solid: i === 0, walk: true }); }
  // escalinatas, una a cada lado del monumento: bajan de oeste a este hacia la cámara, bajo las gradas.
  // El terreno no se excava: la boca de cada escalinata es un «pozo» de stencil. Primero la boca marca
  // los píxeles donde se ve el piso de la plaza en esa abertura; después ahí se borra la profundidad y
  // se dibujan los peldaños, las paredes y el descanso de abajo, que sólo se ven por la boca.
  const u0 = -L / 2 + 6.5, u1 = Math.min(L / 2 - 1.2, eu + 8.3), vi = 6.8, vo = Math.min(A / 2 - 0.6, vi + 6);
  const yB = 0.16, pasos = 16, sube = 0.27, hondo = pasos * sube, desc = 3.2;       // ~4,3 m de bajada: SUPUESTO
  const huella = (u1 - u0 - desc) / pasos;
  const mBoca = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -24,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  const mBorra = new THREE.MeshBasicMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
  mBorra.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragDepth = 1.0;'); };
  mBorra.customProgramCacheKey = () => 'pozo-borra';
  const enPozo = (m) => Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
  const pPel = enPozo(mat('piedra', { color: 0xb2b0aa })), pCont = enPozo(mat('piedra', { color: 0x83817c })), pPared = enPozo(mat('piedra', { color: 0x96948f })),
    pOscuro = enPozo(mat('crudo', { color: 0x1d1b19 }));
  // Gus, 29/12/2026: «la escalera está en el aire». Antes todo el mausoleo subía de una pieza a la altura del monumento. Ahora la boca,
  // las paredes y las barandas siguen el piso de punta a punta (userData.seguir) y cada peldaño queda a nivel, a la altura de su lugar.
  const sigue = (o) => { o.userData.seguir = true; return o; };
  const tira = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / 3)), 1, Math.max(1, Math.round(d / 3))), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; return sigue(b); };
  const enPozoMesh = (o, orden) => { o.renderOrder = orden; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; o.userData.quieto = true; return o; };
  for (const s of [-1, 1]) {
    const vc = s * (vi + vo) / 2, an = vo - vi;
    // la boca (y la misma forma para borrar la profundidad)
    const gB = new THREE.PlaneGeometry(u1 - u0, an, 10, 3); gB.rotateX(-Math.PI / 2);
    for (const [m, o] of [[mBoca, 20], [mBorra, 21]]) { const q = sigue(enPozoMesh(new THREE.Mesh(gB.clone(), m), o)); q.position.set((u0 + u1) / 2, yB, vc); MM.add(q); }
    const pozo = (w, h, d, m, x, y, z) => { const b = enPozoMesh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), 22); b.position.set(x, y + h / 2, z); MM.add(b); };
    const pared = (w, h, d, m, x, y, z) => MM.add(enPozoMesh(tira(w, h, d, m, x, y, z), 22));
    // peldaños: cada uno es un bloque macizo hasta el fondo, con la contrahuella más oscura
    for (let k = 0; k < pasos; k++) {
      const a0 = u0 + k * huella, yT = yB - (k + 1) * sube;
      pozo(0.03, sube, an, pCont, a0 + 0.015, yT, vc);
      pozo(huella, yT - (yB - hondo - 0.4), an, pPel, a0 + huella / 2, yB - hondo - 0.4, vc);
    }
    pozo(desc, 0.4, an, pPel, u1 - desc / 2, yB - hondo - 0.4, vc);                    // descanso de abajo
    // paredes de granito a los dos lados y al fondo, desde la boca hasta abajo
    const fondo = yB - hondo - 0.4, altoP = yB - fondo + 0.02;
    pared(u1 - u0 + 0.6, altoP, 0.3, pPared, (u0 + u1) / 2, fondo, vc - an / 2 - 0.15);
    pared(u1 - u0 + 0.6, altoP, 0.3, pPared, (u0 + u1) / 2, fondo, vc + an / 2 + 0.15);
    pared(0.3, altoP, an, pPared, u1 + 0.15, fondo, vc);
    pared(0.3, altoP, an, pPared, u0 - 0.15, fondo, vc);
    // abajo, en el descanso: la entrada a la cámara, del lado del monumento (lugar y tamaño: SUPUESTOS)
    const ladoIn = vc - s * (an / 2 + 0.0) + s * 0.01;
    pozo(2.4, 2.6, 0.05, pOscuro, u1 - desc / 2, yB - hondo, ladoIn);
    // baranda de granito alrededor de la boca, del lado de afuera y en el fondo (fotos S59)
    add(MM, tira(u1 - u0 + 0.6, 1.55, 0.5, granito, (u0 + u1) / 2, -0.6, s * (vo + 0.25)), { solid: true });
    add(MM, tira(0.5, 1.55, an + 1.0, granito, u1 + 0.25, -0.6, vc), { solid: true });
    add(MM, tira(u1 - u0 + 0.6, 0.95, 0.4, granito, (u0 + u1) / 2, -0.6, s * (vi - 0.2)));   // cordón del lado del monumento
  }
  // mastaba (lucernario): tronco de pirámide bajo, al oeste
  {
    const g = new THREE.CylinderGeometry(1, 1.35, 1, 4, 1); g.rotateY(Math.PI / 4);
    const m = new THREE.Mesh(g, granito); m.scale.set(4.2 / 1.9, 1.6, 9.0 / 1.9); m.position.set(-L / 2 + 3.2, 0.8, 0);
    m.castShadow = m.receiveShadow = true; add(MM, m, { solid: true });
    add(MM, box(4.2, 1.5, 9, granito, -L / 2 + 3.2, -1.48, 0));   // el pie, bajo el piso
  }

  // ---------- 3. La plaza, por etapas (v0.12, Gus: «entre 1877 y 2026 en la zona de la fortaleza no había nada?») ----------
  // 1877-1905 explanada vacía · 1905 en adelante el jardín de Thays (canteros, estanques, palmeras) · hasta 1923 el
  // cantero circular del centro · desde 1977 el pavimento de granito de hoy. Fechas: S65. Lo que no se sabe, SUPUESTO.
  const encima = { polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20 };
  const gE = group('explanada_independencia', 'aproximado', {
    id: 'explanada_independencia', nombre: 'Explanada de la Independencia', certeza: 'aproximado', fuentes: ['S65', 'S56'], anios: [1877, 1905],
    fechas: 'Desde la demolición de la Ciudadela (1877-1878) hasta el jardín de Thays (1905) (S65).',
    descripcion: 'Demolida la Ciudadela, su solar se sumó a la plaza y quedó una gran explanada, «completamente vacía» hasta 1905 (S65), con un fuerte desnivel hacia el sur. Entre 1896 y 1905-06 hubo en uno de sus lados una estatua de Joaquín Suárez, que después se llevó a la Avenida Suárez: no se dibuja porque no se sabe dónde estaba. Cómo era el suelo (tierra apisonada) es SUPUESTO; el contorno es el de la plaza de hoy (S56), que puede no ser exactamente el de entonces.',
  });
  add(gE, flat(data.plaza.p, 0.12, mat('tierra', { color: 0xc8b48e, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 })), { walk: true });
  const gTh = group('plaza_independencia_thays', 'aproximado', {
    id: 'plaza_independencia_thays', nombre: 'Plaza Independencia: jardín de Thays', certeza: 'aproximado', fuentes: ['S65', 'S56', 'S58', 'S59'], anios: [1905, null],
    fechas: 'Proyecto de Carlos Thays del 1 de agosto de 1905; las 33 palmeras, de 1905 (S65).',
    descripcion: `Carlos Thays proyectó en 1905 una plaza con caminos sobre las medianas que se cruzan en ángulo recto, cuatro grandes canteros con estanques en el centro y un quinto cantero circular grande en el medio (S65); se plantaron 33 palmeras por los Treinta y Tres Orientales. No se sabe si se siguió el proyecto al pie de la letra. Los canteros, las fuentes y las palmeras se dibujan donde están hoy según OpenStreetMap (S56): ${data.canteros.length} canteros, ${data.fuentes.length} fuentes y ${data.arboles.length} árboles. Que estén en el mismo lugar desde 1905 es SUPUESTO (los cambios entre 1940 y 1977 no están documentados). OSM no dice la especie ni la altura: palmeras de unos 11 m, como en las fotos (S59); altura SUPUESTA. De las fuentes sólo se dibuja la taza.`,
  });
  const gS = group('plaza_independencia_balasto', 'aproximado', {
    id: 'plaza_independencia_balasto', nombre: 'Plaza Independencia: caminos de balasto', certeza: 'aproximado', fuentes: ['S65'], anios: [1905, 1977],
    fechas: 'Del jardín de Thays (1905) a la obra del Mausoleo (1977).',
    descripcion: 'El suelo de la plaza entre el jardín de Thays y la obra del Mausoleo: no se encontró con qué estaba pavimentada. Se dibuja balasto claro (SUPUESTO). El granito de hoy se pone desde 1977, con la obra del Mausoleo: esa fecha también es SUPUESTA.',
  });
  add(gS, flat(data.plaza.p, 0.13, mat('tierra', { color: 0xd8ccb2, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 })), { walk: true });
  // el cantero circular del centro (1905-1923): Thays lo dibuja «grande»; 15 m de radio es SUPUESTO
  const gC = group('cantero_central_thays', 'aproximado', {
    id: 'cantero_central_thays', nombre: 'Cantero circular del centro', certeza: 'aproximado', fuentes: ['S65'], anios: [1905, 1923], pos: data.estatua.pos,
    fechas: '1905 hasta el Monumento a Artigas (1923).',
    descripcion: 'El quinto cantero del proyecto de Thays, circular y grande, en el centro de la plaza (S65). Su tamaño (15 m de radio) es SUPUESTO. Entre 1916 y 1923, según la Intendencia, ocupó el centro la fuente «Los Ríos» de Cordier; otra fuente dice que esa fuente se puso en 1921 frente al Hotel del Prado. Como las fuentes no concuerdan y no hay forma conocida, no se dibuja.',
  });
  { const c = []; for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; c.push([data.estatua.pos[0] + Math.cos(a) * 15, data.estatua.pos[1] + Math.sin(a) * 15]); }
    gC.add(extrude(c, 0, 0.18, mat('piedra', { color: 0x8e8c88, ...encima })));
    gC.add(flat(offsetInside(c, 0.3), 0.19, mat('pasto', { color: 0xa9c08a, ...encima }))); }
  const gP = group('plaza_independencia_hoy', 'aproximado', {
    id: 'plaza_independencia_hoy', nombre: 'Plaza Independencia: pavimento de granito', certeza: 'aproximado', fuentes: ['S56', 'S58', 'S65'], anios: [1977, null],
    fechas: 'Desde la obra del Mausoleo (1977; fecha del pavimento SUPUESTA).',
    descripcion: `Hoy la plaza tiene un 35 % de verde y el resto pavimentado con losas de granito rojo, baldosas de granito y cemento y monolítico lavado (S65). El dibujo del pavimento es genérico. ${data.memoriales.length ? 'Hay además un memorial que OSM marca como obelisco, sin nombre ni altura: sólo se dibuja su base. ' : ''}No se dibujan faroles ni bancos porque OSM no los tiene cargados.`,
  });
  const pavTex = TX.pavimentoPlazaTexture(); pavTex.repeat.set(1 / 3, 1 / 3);
  const pav = mat('piedra', { map: pavTex, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 });
  add(gP, flat(data.plaza.p, 0.13, pav), { walk: true });
  const pasto = mat('pasto', { color: 0xa9c08a, ...encima });
  const bordeM = mat('piedra', { color: 0x8e8c88, ...encima });
  for (const c of data.canteros) {
    const borde = extrude(c.p, 0, 0.18, bordeM);
    gTh.add(borde);
    const int = offsetInside(c.p, 0.25);
    gTh.add(flat(int, 0.19, pasto));
  }
  const agua = mat('agua', { color: 0x5d7a86, ...encima });
  const taza = mat('piedra', { color: 0xa4a29d, ...encima });
  for (const f of data.fuentes) {
    gTh.add(extrude(f.p, 0, 0.55, taza));
    gTh.add(flat(offsetInside(f.p, 0.35), 0.56, agua));
  }
  for (const m of data.memoriales) gP.add(extrude(m.p, 0, 0.3, taza));
  // palmeras: una geometría compartida (tronco y penacho), con alto y giro distintos en cada una
  const r = rng(33);
  const tronco = mat('madera', { color: 0x7d6b55 }), hojas = mat('arbol', { color: 0x6f8a4f, side: THREE.DoubleSide });
  const { gT, gH } = palmera();
  for (const a of data.arboles) {
    const P = new THREE.Group(); P.position.set(a.pos[0], 0, a.pos[1]); P.rotation.y = r() * Math.PI * 2;
    const s = 0.85 + r() * 0.3; P.scale.set(1, s, 1);
    const t = new THREE.Mesh(gT, tronco), h = new THREE.Mesh(gH, hojas);
    t.castShadow = h.castShadow = true;
    P.add(t, h); h.scale.set(1, 1 / s, 1); h.position.y = 11 * s - 11;       // el penacho no se estira
    gTh.add(P);
  }
  return gP;
}

// Estatua ecuestre (v0.11b, Gus: «impresentable… agregá más polígonos»). La malla sale de
// tools/estatua_artigas.mjs (data/estatua_artigas.bin): una escultura de superficies suaves, hecha con una
// función de distancia y «surface nets», mirando fotos de Commons (S59). Es una REPRESENTACIÓN, no un escaneo
// de la obra de Zanelli (no hay escaneo libre). De frente hacia +x. `alto`: del casco a la cabeza.
function estatua(m, alto, bin) {
  const G = new THREE.Group();
  if (!bin) return G;
  const dv = new DataView(bin), nV = dv.getUint32(0, true), nI = dv.getUint32(4, true);
  const mn = [dv.getFloat32(8, true), dv.getFloat32(12, true), dv.getFloat32(16, true)], esc = dv.getFloat32(20, true);
  const q = new Uint16Array(bin, 24, nV * 3), pos = new Float32Array(nV * 3);
  for (let k = 0; k < nV * 3; k++) pos[k] = mn[k % 3] + q[k] * esc;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, 24 + nV * 6 + (nV * 6) % 4, nI), 1));
  g.computeVertexNormals();
  const s = alto / 2.63; g.scale(s, s, s);
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; G.add(mesh);
  // riendas (muy finas para la malla): de las manos a la boca
  const rg = [];
  for (const z of [-0.1, 0.1]) {
    const c = new THREE.CatmullRomCurve3([[0.37, 1.85, z], [0.85, 1.72, z * 0.6], [1.33, 1.73, z * 0.5]].map((p) => new THREE.Vector3(...p).multiplyScalar(s)));
    rg.push(new THREE.TubeGeometry(c, 12, 0.012 * s, 5, false));
  }
  const rm = new THREE.Mesh(mergeGeometries(rg), m); G.add(rm);
  return G;
}

// Friso del Éxodo en relieve (v0.11): una procesión de figuras en bulto alrededor del cuerpo del
// pedestal (gente a pie, alguna a caballo y alguna carreta), sobre el fondo del friso. GENÉRICO: muestra
// cómo es el friso de Zanelli (alto relieve de bronce de casi 2 m, S57) pero no copia sus figuras.
function frisoRelieve(m, w, d, h, y0) {
  const r = rng(1811), geos = [];
  const lados = [[[-w / 2, d / 2], [w / 2, d / 2], [0, 1]], [[w / 2, d / 2], [w / 2, -d / 2], [1, 0]], [[w / 2, -d / 2], [-w / 2, -d / 2], [0, -1]], [[-w / 2, -d / 2], [-w / 2, d / 2], [-1, 0]]];
  const persona = (x, z, nx, nz, s, ang) => {
    const b = new THREE.CylinderGeometry(0.1 * s, 0.16 * s, 0.95 * s, 6); b.translate(0, y0 + 0.12 + 0.475 * s, 0);
    const c = new THREE.SphereGeometry(0.09 * s, 6, 5); c.translate(0, y0 + 0.12 + 1.03 * s, 0);
    for (const q of [b, c]) { q.scale(1, 1, 0.6); q.rotateY(ang); q.translate(x + nx * 0.12, 0, z + nz * 0.12); geos.push(q.toNonIndexed()); }
  };
  const jinete = (x, z, nx, nz, ang) => {
    const c = new THREE.SphereGeometry(1, 8, 6); c.scale(0.42, 0.22, 0.14); c.translate(0, y0 + 0.75, 0);
    const p = new THREE.CylinderGeometry(0.1, 0.13, 0.5, 6); p.translate(0, y0 + 1.15, 0);
    const k = new THREE.SphereGeometry(0.08, 6, 5); k.translate(0, y0 + 1.45, 0);
    const cu = new THREE.CylinderGeometry(0.05, 0.07, 0.4, 5); cu.rotateZ(-0.7); cu.translate(0.4, y0 + 0.95, 0);
    for (const q of [c, p, k, cu]) { q.rotateY(ang); q.translate(x + nx * 0.14, 0, z + nz * 0.14); geos.push(q.toNonIndexed()); }
    for (const dx of [-0.28, 0.28]) { const l = new THREE.CylinderGeometry(0.03, 0.03, 0.55, 4); l.translate(dx, y0 + 0.35, 0); l.rotateY(ang); l.translate(x + nx * 0.14, 0, z + nz * 0.14); geos.push(l.toNonIndexed()); }
  };
  for (const [[ax, az], [bx, bz], [nx, nz]] of lados) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ang = Math.atan2(-uz, ux);
    for (let t = 0.3; t < L - 0.2; t += 0.34 + r() * 0.12) {
      const x = ax + ux * t, z = az + uz * t;
      if (r() < 0.1 && t < L - 1) { jinete(x + ux * 0.4, z + uz * 0.4, nx, nz, ang); t += 0.7; continue; }
      persona(x, z, nx, nz, 0.85 + r() * 0.35, ang);
      if (r() < 0.5) persona(x + ux * 0.15 - nx * 0.06, z + uz * 0.15 - nz * 0.06, nx * 0.4, nz * 0.4, 0.7 + r() * 0.3, ang);   // segunda fila
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(geos), m); mesh.castShadow = true;
  return mesh;
}

// Palmera de ~11 m: tronco algo más grueso abajo y un penacho de 14 hojas arqueadas.
function palmera() {
  const gT = new THREE.CylinderGeometry(0.24, 0.32, 11, 8); gT.translate(0, 5.5, 0);
  const hs = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, caida = 0.25 + (i % 3) * 0.25;
    const h = new THREE.PlaneGeometry(4.2, 0.7, 4, 1);
    const p = h.attributes.position;
    // la hoja: de 0 a 4,2 m desde el tronco, angostándose hacia la punta, que cae
    for (let k = 0; k < p.count; k++) { const x = p.getX(k) + 2.1, w = p.getY(k) * (1 - x / 5); p.setXYZ(k, x, -caida * x * x / 4.2, w); }
    h.computeVertexNormals();
    h.rotateY(a); h.translate(0, 11, 0); hs.push(h);
  }
  const gH = mergeGeometries(hs);
  return { gT, gH };
}
