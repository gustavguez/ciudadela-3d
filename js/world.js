// Construcción del mundo 3D a partir de data.js
import * as THREE from 'three';
import {
  COSTA, CUADRICULA, CIUDADELA, PUERTA, MURALLAS, LUGARES, TEJIDO, CERTEZA,
} from './data.js';
import {
  rng, extrude, flat, bandPolygon, offsetPolyline, pointInPoly, bastionTrace, counterscarp, QuadBuilder, offsetInside, offsetOutside,
} from './geom.js';
import * as TX from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fachada } from './casas.js';
import { buildAsalto } from './asalto.js';
import { buildHoy2026 } from './hoy2026.js';
import { buildPlaza2026 } from './plaza2026.js';
import { buildEdificiosCentro } from './edificiosCentro.js';
import { buildPuerto2026, cajasPuerto, tierraPuerto } from './puerto2026.js';
import { buildPlazaMatriz2026 } from './plazaMatriz2026.js';
import { alturaEn } from './relieve.js';
import { t as tr } from './i18n.js';   // (como `tr`: acá `t` es nombre de variable en muchas funciones)

export function buildWorld(scene, extra = {}) {
  const W = {
    colliders: [],      // mallas que bloquean el paso
    walkables: [],      // mallas sobre las que se camina
    interactables: [],  // { pos: Vector3, radio, etiqueta(), accion(), id }
    groups: {},         // id -> Group (para capa de certeza y etiquetas)
    barcos: [],         // barcos fondeados que se pueden abordar (buildBarcos)
    animators: [],      // funciones (dt) => void
    exclusion: [],      // cajas 2D donde no se generan casas
    intramuros: null,
  };

  // ---------------- MATERIALES ----------------
  // v0.5: dibujo a tinta (js/tinta.js, idea de S33). Cada material dice QUÉ es (piedra, pared, teja,
  // azotea, tierra, pasto, roca, madera, agua, tinta) y el dibujo decide cómo se ve, en tinta o en color.
  const pbr = (tipo, opts = {}) => {
    const { repeat, normalScale, ...rest } = opts; void repeat; void normalScale;
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, ...rest });
    m.userData.tipo = tipo;
    return m;
  };
  const plN = () => null, woodN = () => null;
  const ink = (tipo, opts) => { const m = new THREE.MeshLambertMaterial(opts); m.userData.tipo = tipo; return m; };
  const M = {
    stone: pbr('piedra', {}),
    stoneDark: pbr('piedra', { color: 0xcac6be, repeat: 3.5 }),
    portal: pbr('piedra', { color: 0xfffaf0, repeat: 2.5 }),
    portalSmooth: pbr('piedra', { color: 0xffffff, repeat: 2, normalScale: 0.6 }),
    plaster: pbr('pared', { color: 0xf1ead8 }),
    earth: pbr('tierra', {}),
    ditch: pbr('roca', {}),
    grass: pbr('pasto', {}),
    garden: pbr('pasto', { color: 0xd8dcc0, repeat: 4 }),
    rock: pbr('roca', { color: 0xb0a898, repeat: 6 }),
    wood: pbr('madera', { color: 0x6e4e33 }),
    woodDark: pbr('madera', { color: 0x413020 }),
    doorGreen: pbr('madera', { color: 0x3f4d38 }),
    iron: ink('tinta', { color: 0x2a2a2a }),
    bronze: ink('tinta', { color: 0x4b4a3c }),
    dark: ink('tinta', { color: 0x1d1a16 }),
    tile: pbr('teja', { side: THREE.DoubleSide }),
    azotea: pbr('azotea', { side: THREE.DoubleSide }),
    sail: ink('pared', { color: 0xeee6d2, side: THREE.DoubleSide }),
    // Río de la Plata: agua dulce y barrosa, pardo-verdosa
    water: ink('agua', { color: 0x6b6247 }),
    flag: ink('pintado', { map: TX.flagTexture(), side: THREE.DoubleSide }),
  };
  // Con relieve, el suelo de tierra y el pasto se deforman con triángulos distintos y el pasto puede
  // asomar unos centímetros: la tierra se dibuja "por delante" con un corrimiento de profundidad.
  for (const m of [M.earth, M.garden]) { m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -8; }
  W.materials = M;

  const add = (parent, mesh, { solid = false, walk = false } = {}) => {
    parent.add(mesh);
    if (solid) W.colliders.push(mesh);
    if (walk) W.walkables.push(mesh);
    return mesh;
  };
  const box = (w, h, d, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z); m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  const group = (id, certeza, info) => {
    const g = new THREE.Group();
    g.name = id; g.userData = { id, certeza, info };
    scene.add(g); W.groups[id] = g;
    return g;
  };

  // ---------------- AGUA Y TERRENO ----------------
  const land = [...COSTA.norte, ...COSTA.sur];
  // Agua: plano grande con un hueco con la forma de la tierra (así no inunda el foso)
  const water = flat([[-5000, -5000], [5000, -5000], [5000, 5000], [-5000, 5000]], -0.9, M.water, [land]);
  scene.add(water);
  W.water = water;

  // Ciudadela: traza
  const C = CIUDADELA;
  const cx = C.ladoExterior / 2 - C.retiroCortina; // centro (cortina oeste en x=0)
  const trace = bastionTrace(cx, 0, C.ladoExterior, C.retiroCortina, C.hombro);
  const ravelin = [[-30, -6], [0, -48], [30, -6]];
  const csc = counterscarp(trace, C.hombro, C.anchoFoso, [[-46, -14], [0, -66], [46, -14]]);
  W.ciudadela = { cx, trace, csc };

  const terrain = group('terreno', 'aproximado', {
    nombre: 'Costa y terreno', certeza: 'aproximado', fuentes: COSTA.fuentes,
    descripcion: 'Línea de costa trazada sobre el plano ilustrativo (S2) y corrida con la cuadrícula. Relieve (v0.5): curvas de nivel actuales cada 2 m (S35), muy suavizadas; da la forma general de la loma, no el detalle de 1810.',
  });
  // Terreno en dos piezas (triangulación más robusta): tierra con un hueco
  // rectangular, y un "delantal" alrededor de la Ciudadela con el hueco del foso.
  terrain.userData.capa = 'ambientacion'; // en la capa de certeza el suelo va neutro
  const apron = [[-75, -140], [215, -140], [215, 140], [-75, 140]];
  // v0.6: el foso del frente norte (MURALLAS.foso), hueco en el terreno
  const FO = MURALLAS.foso;
  const lineaFoso = (() => {
    const pts = [...MURALLAS.norte[0], ...MURALLAS.norte[1]].filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1);
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i];
      if (q[1] <= FO.hastaZ) { out.push(q); continue; }
      const a = pts[i - 1], t = (FO.hastaZ - a[1]) / (q[1] - a[1]);
      out.push([a[0] + (q[0] - a[0]) * t, FO.hastaZ]); break;
    }
    // el primer punto, un poco hacia el agua, para que el foso llegue a la costa
    out[0] = [out[0][0] - (out[1][0] - out[0][0]) * 0.15, out[0][1] - (out[1][1] - out[0][1]) * 0.15];
    return out;
  })();
  const huecoFoso = bandPolygon(lineaFoso, FO.ancho, -(MURALLAS.ancho / 2 + FO.ancho / 2));
  W.foso = { linea: lineaFoso, hueco: huecoFoso };
  add(terrain, extrude(land, -3, 0, M.grass, [apron, huecoFoso]), { walk: true });
  add(terrain, extrude(apron, -3, 0, M.grass, [csc]), { walk: true });
  W.terrainMeshes = [...terrain.children];

  // Intramuros (tierra apisonada)
  // armar polígono ordenado: norte (E->O), punta, sur (O->E), murallas
  const cuboN = MURALLAS.norte[0][0], cuboS = MURALLAS.sur[1][MURALLAS.sur[1].length - 1];
  const norteO = COSTA.norte.filter(([x]) => x < cuboN[0] - 4).slice().reverse();
  const surE = COSTA.sur.filter(([x]) => x < cuboS[0] - 12).slice().reverse(); // de oeste a este
  const sur1 = MURALLAS.sur[1].slice().reverse(), sur0 = MURALLAS.sur[0].slice().reverse();
  const norte1 = MURALLAS.norte[1], norte0 = MURALLAS.norte[0].slice().reverse();
  W.intramuros = [
    [cuboN[0], cuboN[1] - 6], ...norteO, ...surE, [cuboS[0] - 4, cuboS[1] + 10], ...sur1, ...sur0,
    [-44, 60], [-34, 20], [-34, -20], [-44, -60],
    ...norte1.slice().reverse(), ...norte0.slice(0, -1),
  ];
  // limpiar duplicados consecutivos
  W.intramuros = W.intramuros.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.5);
  add(terrain, flat(W.intramuros, 0.03, M.earth), { walk: true });

  // ---------------- CIUDADELA ----------------
  buildCiudadela();
  buildPuerta();

  // ---------------- MURALLAS ----------------
  buildMurallas();
  // v0.9: los huecos del terreno (foso de la Ciudadela y foso del frente norte) se rellenan cuando esas obras
  // ya no están: si no, después de 1833 y de 1877 quedaba un pozo sin fondo (lo vio Gus en 1966). Que se
  // rellenaron es seguro (hoy es la Plaza Independencia y la Ciudad Nueva); el suelo de tierra es SUPUESTO.
  // sin el plano de 1810 encima (el suelo de tierra del dibujo calca el plano, que tiene las murallas en negro)
  const tierraLisa = M.grass.clone(); tierraLisa.userData = { ...M.grass.userData, sinPlano: true };
  tierraLisa.polygonOffset = true; tierraLisa.polygonOffsetFactor = -4; tierraLisa.polygonOffsetUnits = -8;   // tapa el plano de 1810 del terreno de abajo
  for (const [id, nombre, poly, anios, fechas] of [
    ['relleno_ciudadela', 'Terreno de la Ciudadela demolida', csc, [1877, null], 'La Ciudadela (Mercado Viejo) se demolió en 1877 (S38).'],
    ['relleno_foso_norte', 'Terreno de las murallas y su foso', [W.foso.hueco, ...[...MURALLAS.norte, ...MURALLAS.sur].map((t) => bandPolygon(t, MURALLAS.ancho + 1)), ...LUGARES.filter((L) => L.tipo === 'baluarte' && L.anios?.[1] === 1833).map((L) => L.poly),
      // portones y Cubo del Norte: un cuadro de 18 m alrededor del punto, para tapar el hueco de la muralla en el dibujo
      ...LUGARES.filter((L) => (L.tipo === 'porton' || L.tipo === 'cubo') && L.pos).map(({ pos: [x, z] }) => [[x - 9, z - 9], [x + 9, z - 9], [x + 9, z + 9], [x - 9, z + 9]])], [1833, null], 'Las murallas se derribaron desde 1833.'],
  ]) {
    const gR = group(id, 'aproximado', { id, nombre, certeza: 'aproximado', fuentes: ['S38', 'S9'], anios, fechas, descripcion: `${fechas} Donde estaban la obra y su foso queda terreno llano, al nivel de alrededor. Cómo era el suelo en cada época no está documentado en el modelo: se dibuja tierra (supuesto).` });
    for (const p of Array.isArray(poly[0][0]) ? poly : [poly]) add(gR, flat(p, 0.04, tierraLisa), { walk: true });   // apenas encima, con polygonOffset: tapa el dibujo de 1810 que el terreno de abajo calca
  }

  // ---------------- LUGARES ----------------
  for (const L of LUGARES) buildLugar(L);

  // Teatro Solís (1856) y Palacio Salvo (1928), con la planta de OSM (js/edificiosCentro.js); antes del tejido
  // (las casas del catastro que estaban en su terreno se van ese año: W.reemplazos) y de lo de hoy
  if (extra.osm) buildEdificiosCentro(extra.osm, { group, add, W }, extra);
  // ---------------- TEJIDO URBANO ----------------
  buildCiudad();
  buildBarcos();
  buildAsalto({ group, add, M, W, makeCannon });   // el asalto de 1807: sólo se ve en su recorrido
  // ---------------- HOY (2026) ----------------
  // v0.9: con los edificios de OpenStreetMap cargados, las casas de 1810 y de 1867 se van en 2026 y entran
  // los de hoy; no se levanta nada de OSM sobre lo que sigue en pie (js/hoy2026.js).
  if (extra.osm?.edificios?.length) {
    const quedan = [];
    const caja = new THREE.Box3();
    for (const [id, gr] of Object.entries(W.groups)) {
      const an = gr.userData.info?.anios;
      if (!an || ['terreno', 'tejido', 'capurro', 'ciudad_nueva', 'hoy2026', 'hoy2026_supuestos', 'hoy2026_suelo', 'plaza_matriz_hoy', 'feria_verdura', 'relleno_ciudadela', 'relleno_foso_norte'].includes(id) || LUGARES.find((L) => L.id === id)?.tipo === 'plaza') continue;
      const tr = Array.isArray(an[0]) ? an : [an];
      if (!tr.some((t) => (t[0] == null || 2026 >= t[0]) && (t[1] == null || 2026 < t[1]))) continue;
      caja.setFromObject(gr); if (caja.isEmpty()) continue;
      quedan.push([caja.min.x - 1, caja.min.z - 1, caja.max.x + 1, caja.max.z + 1]);
    }
    // v0.13: el puerto (js/puerto2026.js): donde hay tanques no se levanta la huella de Overture, y la tierra al
    // norte del puerto (costa de OSM) entra en el suelo de hoy
    quedan.push(...cajasPuerto(extra.puerto));
    if (buildHoy2026(extra.osm, { group, add, pbr, W, medidos: extra.medidos, suelo: extra.suelo, comercios: extra.comercios, hoy: extra.hoy, tierraNueva: [...(extra.osm.costaHoy ? [extra.osm.costaHoy] : []), ...tierraPuerto(extra.puerto)] }, quedan)) {
      for (const id of ['tejido', 'capurro']) { const i = W.groups[id]?.userData.info; if (i) i.anios = [null, 2026]; }
      { const i = W.groups.ciudad_nueva?.userData.info; if (i) i.anios = [1867, 2026]; }
    }
  }
  if (extra.puerto) W.puerto2026 = buildPuerto2026(extra.puerto, { group, add });
  // Plaza Independencia de hoy, Monumento a Artigas (1923) y Mausoleo (1977), con OSM (js/plaza2026.js)
  if (extra.plaza) buildPlaza2026(extra.plaza, { group, add, W });
  // Plaza Matriz de hoy: senderos, fuente de 1871 y bancos de OSM (js/plazaMatriz2026.js)
  if (extra.plazaMatriz) buildPlazaMatriz2026(extra.plazaMatriz, { group, add, W });
  metreUVs(scene);

  return W;

  // Las cajas (BoxGeometry) traen UV 0..1 por cara; para los materiales PBR, cuyas
  // texturas se repiten por metro, se reescriben en metros según la orientación de la cara.
  function metreUVs(root) {
    const done = new Set();
    root.traverse((o) => {
      if (!o.isMesh || o.geometry.type !== 'BoxGeometry' || done.has(o.geometry)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (!mats.some((m) => m.normalMap && m.map && m.map.isDataTexture)) return;
      const g = o.geometry; done.add(g);
      const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
      const groups = g.groups.length ? g.groups : [{ start: 0, count: g.index.count, materialIndex: 0 }];
      const sx = o.scale.x, sy = o.scale.y, sz = o.scale.z;
      for (const gr of groups) {
        const m = mats[gr.materialIndex] || mats[0];
        if (!(m.normalMap && m.map && m.map.isDataTexture)) continue;
        for (let k = gr.start; k < gr.start + gr.count; k++) {
          const i = g.index.getX(k);
          const x = pos.getX(i) * sx, y = pos.getY(i) * sy, z = pos.getZ(i) * sz;
          const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
          if (ny > 0.5) uv.setXY(i, x, z);
          else if (nx > 0.5) uv.setXY(i, z, y);
          else uv.setXY(i, x, y);
        }
      }
      uv.needsUpdate = true;
    });
  }

  // =====================================================================
  function buildCiudadela() {
    const g = group('ciudadela', C.certeza, C);
    const yB = -C.profundidadFoso, yT = C.alturaMuro;
    const gw = 1.8; // medio ancho del pasaje de la puerta
    const court = C.ladoExterior / 2 - C.retiroCortina - C.terraplen; // medio lado del patio
    const x0 = cx - court, x1 = cx + court;

    // Polígono en "C": traza exterior con un pasaje hasta el patio
    const o = trace.outer; // lado oeste: índices 0..4 ; cortina 2->3 (z decreciente)
    const poly = [];
    for (let i = 0; i < o.length; i++) {
      poly.push(o[i]);
      if (i === 2) {
        // de cortina (z=+..) entrar por el pasaje sur del vano
        poly.push([0, gw], [x0, gw], [x0, court], [x1, court], [x1, -court], [x0, -court], [x0, -gw], [0, -gw]);
      }
    }
    add(g, extrude(poly, yB, yT, M.stone), { solid: true, walk: true });
    // Techo del pasaje
    add(g, extrude([[0, -gw], [x0, -gw], [x0, gw], [0, gw]], 4.9, yT, M.stone), { solid: true, walk: true });

    // Parapeto con troneras
    const outerRing = o;
    const area = ringArea(outerRing);
    for (let i = 0; i < outerRing.length; i++) {
      const a = outerRing[i], b = outerRing[(i + 1) % outerRing.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const isFace = i % 5 === 0 || i % 5 === 4;
      const dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const nIn = area > 0 ? [-dir[1], dir[0]] : [dir[1], -dir[0]];
      const step = isFace ? 5 : 6;
      for (let s = 0; s < len - 0.1; s += step) {
        const segL = Math.min(step - (isFace ? 1.2 : 0), len - s);
        if (segL <= 0.2) continue;
        const mid = s + segL / 2;
        let px = a[0] + dir[0] * mid + nIn[0] * 0.75, pz = a[1] + dir[1] * mid + nIn[1] * 0.75;
        // no tapar la portada
        if (Math.abs(px) < 3 && Math.abs(pz) < 6) continue;
        const m = box(segL, C.alturaParapeto, 1.5, M.stone, px, yT, pz, -Math.atan2(dir[1], dir[0]));
        add(g, m, { solid: true });
      }
    }

    // Revellín (este)
    const rv = ravelin.map(([u, v]) => trace.sides[2].P(u, v));
    add(g, extrude(rv, yB, yT - 1, M.stone), { solid: true, walk: true });
    // fondo del foso
    add(g, flat(csc, yB + 0.02, M.ditch), { walk: true });
    // contraescarpa (muro de piedra del lado exterior del foso)
    // muro de contraescarpa (cara hacia el foso) y albardilla, con quads explícitos
    {
      const qw = new QuadBuilder(), qc = new QuadBuilder(); const wc = new THREE.Color(0xffffff);
      const n = csc.length; let along = 0;
      for (let i = 0; i < n; i++) {
        const a = csc[i], b = csc[(i + 1) % n];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        let nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (!pointInPoly([mx + nx * 0.5, mz + nz * 0.5], csc)) { nx = -nx; nz = -nz; } // n apunta al foso
        const top = 0.08, w = 1.3;
        qw.quad([[a[0], yB, a[1]], [b[0], yB, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]],
          [[along, yB], [(along + len), yB], [(along + len), top], [along, top]], wc, [nx, 0, nz]);
        qc.quad([[a[0], top, a[1]], [b[0], top, b[1]], [b[0] - nx * w, top, b[1] - nz * w], [a[0] - nx * w, top, a[1] - nz * w]],
          [[along, 0], [(along + len), 0], [(along + len), w], [along, w]], wc, [0, 1, 0]);
        along += len;
      }
      // doble cara: si no, el rayo de colisión no la ve desde el lado del foso y se atraviesa
      const wallMat = M.stoneDark.clone(); wallMat.side = THREE.DoubleSide;
      const wall = new THREE.Mesh(qw.build(), wallMat); wall.receiveShadow = true; wall.castShadow = true;
      add(g, wall, { solid: true });
      const cop = new THREE.Mesh(qc.build(), M.stoneDark); cop.receiveShadow = true; g.add(cop);

      // Rampas de bajada al foso (CONJETURAL en número y posición): una en cada uno de los
      // 4 tramos más largos de la contraescarpa, para poder entrar y salir caminando.
      const edges = csc.map((a, i) => { const b = csc[(i + 1) % n]; return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) }; })
        .sort((p, q) => q.len - p.len).slice(0, 4);
      const rampMat = M.stoneDark.clone(); rampMat.side = THREE.DoubleSide;
      const run = 9, wid = 3.4;
      for (const { a, b, len } of edges) {
        if (len < wid + 4) continue;
        const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
        let nx = -dz, nz = dx;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (!pointInPoly([mx + nx * 0.5, mz + nz * 0.5], csc)) { nx = -nx; nz = -nz; }
        // rampa perpendicular a la contraescarpa: arriba pegada al muro, abajo en el fondo del foso
        const qr = new QuadBuilder();
        const P = (t, o, y) => [mx + dx * t + nx * o, y, mz + dz * t + nz * o];
        const h0 = -wid / 2, h1 = wid / 2, top = 0.08;
        qr.quad([P(h0, 0, top), P(h1, 0, top), P(h1, run, yB), P(h0, run, yB)], [[0, 0], [wid, 0], [wid, run], [0, run]], wc, [0, 1, 0]);
        qr.tri([P(h0, 0, top), P(h0, 0, yB), P(h0, run, yB)], [[0, 4], [0, 0], [run, 0]], wc, [-dx, 0, -dz]);
        qr.tri([P(h1, 0, top), P(h1, 0, yB), P(h1, run, yB)], [[0, 4], [0, 0], [run, 0]], wc, [dx, 0, dz]);
        const ramp = new THREE.Mesh(qr.build(), rampMat); ramp.castShadow = ramp.receiveShadow = true;
        add(g, ramp, { walk: true });
        // abertura en la albardilla: no hace falta, la rampa llega al nivel del terreno
      }
    }

    // Pisos: patio y pasaje
    add(g, extrude([[x0, -court], [x1, -court], [x1, court], [x0, court]], yB, 0.02, M.earth), { walk: true });
    add(g, extrude([[0, -gw], [x0, -gw], [x0, gw], [0, gw]], yB, 0.02, M.stoneDark), { walk: true });

    // Edificios interiores. Su DISPOSICIÓN sale del plano de Diego Cardozo de 1744 (S29):
    // cuarteles de bóveda para 10 compañías (I) a lo largo de las cortinas; del lado de la
    // campaña, la iglesia (F) en el centro con la casa del capellán (G) y la del gobernador (H)
    // a sus lados; del lado de la puerta, alojamiento de oficiales (J) y cocinas (O); en los
    // baluartes de la puerta, el almacén de víveres (K, San Fernando) y el de pertrechos
    // (L, Santa Bárbara). El perfil 1-2-3 muestra cuerpos de dos plantas. Medidas: aproximadas.
    const facade1 = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, map: TX.facadeTexture(31), color: 0xf0e8d6 });
    const roofH = yT;
    const blk = (xa, xb, za, zb, h, mat = facade1, y0 = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, h, zb - za), [mat, mat, M.azotea, M.azotea, mat, mat]);
      m.position.set((xa + xb) / 2, y0 + h / 2, (za + zb) / 2); m.castShadow = m.receiveShadow = true;
      // la fachada dibujada entra UNA vez en la altura del muro (si no, asoma media planta repetida arriba)
      worldUV(m.geometry, xb - xa, h, zb - za, 6, h);
      return m;
    };
    // Control de calidad: cada pieza del interior se registra con su nombre y, al final, se avisa en la consola
    // si dos se pisan en planta (una rampa sobre un aljibe, un edificio dentro de otro). Ver CLAUDE.md.
    const piezasQA = [];
    const qa = (m, nombre) => { m.userData.qa = nombre; piezasQA.push(m); return m; };
    add(g, qa(blk(x0 + 9, x1, -court, -court + 9, roofH), 'cuartel norte'), { solid: true, walk: true });   // cuarteles norte (I)
    add(g, qa(blk(x0 + 9, x1, court - 9, court, roofH), 'cuartel sur'), { solid: true, walk: true });       // cuarteles sur (I)
    const f2 = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, map: TX.facade2Texture(32), color: 0xe9dcc0 });
    // lado de la puerta: oficiales (J) y cocinas (O), a los dos lados del pasaje
    // Cardozo (S29) dibuja en esta fila, a cada lado de la puerta (E): cuartel (y), oficiales (J) y cocina (O), y
    // una ESCALERA dentro del cuartel, a unos 12,5 m del eje de la puerta. Por ahí se subía al terraplén: el plano
    // no muestra rampas. La escalera va en un hueco de 2,4 m que corta el edificio.
    const ESC_Z = 12.6, ESC_A = 2.4;
    for (const sz of [-1, 1]) {
      const tramos = [[gw + 1.2, ESC_Z - ESC_A / 2], [ESC_Z + ESC_A / 2, court]];
      for (const [za, zb] of tramos) {
        const [z0, z1] = sz < 0 ? [-zb, -za] : [za, zb];
        add(g, qa(blk(x0, x0 + 9, z0, z1, 8.4, f2), sz < 0 ? 'fila de la puerta, norte' : 'fila de la puerta, sur'), { solid: true });
      }
      // la escalera: 30 peldaños de piedra del patio (x0+9) al terraplén (x0), con el tramo alto entre los muros
      const n = 30, huella = 9 / n, alza = roofH / n, zc = sz * ESC_Z;
      const esc = new THREE.Group();
      for (let i = 0; i < n; i++) {
        const st = box(huella + 0.02, alza * (i + 1), ESC_A, M.stoneDark, x0 + 9 - huella * (i + 0.5), 0, zc);
        esc.add(st); W.walkables.push(st);
      }
      esc.userData.qa = 'escalera'; g.add(esc); piezasQA.push(esc);
      W.interactables.push({ id: 'escalera', pos: new THREE.Vector3(x0 + 10.5, 1, zc), radio: 3, etiqueta: () => 'Ver: escalera al terraplén', accion: () => ({ info: {
        nombre: 'Escalera al terraplén', certeza: 'aproximado', fuentes: ['S29'],
        descripcion: 'El plano de Diego Cardozo de 1744 (S29) dibuja escaleras dentro de los cuarteles: dos en la fila de la puerta, a cada lado del pasaje, y otras en los cuarteles de los costados y en las casas del lado de la campaña. Por ellas se subía a los altos y al terraplén de la muralla. El plano no muestra rampas. El lugar sale del plano; el ancho y la forma de los peldaños son supuestos.' } }) });
    }
    // lado de la campaña: casa del gobernador (H) y del capellán (G), a los lados de la iglesia
    add(g, qa(blk(x1 - 10, x1, -court + 9, -7.5, 8.4, f2), 'casa del gobernador'), { solid: true });
    add(g, qa(blk(x1 - 10, x1, 7.5, court - 9, 8.4, f2), 'casa del capellán'), { solid: true });
    // almacenes en los baluartes del lado de la puerta (K víveres al norte, L pertrechos al sur)
    for (const sz of [-1, 1]) {
      const bx = cx - C.ladoExterior / 2 + 21, bz = sz * (C.ladoExterior / 2 - 21);
      const alm = blk(-6, 6, -3.5, 3.5, 3.6, facade1, yT);
      alm.position.x += bx; alm.position.z += bz; alm.rotation.y = sz * Math.PI / 4;
      add(g, alm, { solid: true });
    }
    // capilla (lado opuesto a la puerta: documentado en S1)
    buildCapilla(g, x1 - 14, x1, -7, 7);
    // aljibes
    // Cardozo 1744 (S29) marca los aljibes (P) con un círculo chico en las dos esquinas del patio del lado de la
    // puerta: delante de la fila de la puerta (a 1,5 m de su fachada) y junto a los cuarteles de los costados.
    const ax = x0 + 9 + 2.6;
    for (const z of [-(court - 9 - 2.4), court - 9 - 2.4]) {
      const al = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.9, 16), M.stone);
      al.position.set(ax, 0.45, z); al.castShadow = true; add(g, qa(al, 'aljibe'), { solid: true });
      const arco = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 6, 16, Math.PI), M.iron);
      arco.position.set(ax, 0.9, z); g.add(arco);
      W.interactables.push({ id: 'aljibe', pos: new THREE.Vector3(ax, 1, z), radio: 3, etiqueta: () => 'Ver: aljibe', accion: () => ({ info: {
        nombre: 'Aljibe de la Ciudadela', certeza: 'aproximado', fuentes: ['S12', 'S29'],
        descripcion: 'S12 menciona dos grandes aljibes en la Ciudadela para juntar agua de lluvia. El plano de Diego Cardozo de 1744 (S29) los marca con la letra P y un círculo chico en las dos esquinas del patio del lado de la puerta, donde la fila de la puerta se junta con los cuarteles de los costados. El depósito era subterráneo; la forma del brocal es supuesta.' } }) });
    }
    {
      const bb = piezasQA.map((m) => { m.updateMatrixWorld(); const b = new THREE.Box3().setFromObject(m); b.min.y = b.max.y = 0; b.expandByScalar(-0.15); return [m.userData.qa, b]; });
      for (let i = 0; i < bb.length; i++) for (let j = i + 1; j < bb.length; j++) if (bb[i][1].intersectsBox(bb[j][1])) (W.avisosQA ||= []).push(`${bb[i][0]} pisa ${bb[j][0]}`);
      if (W.avisosQA?.length) console.warn('Ciudadela, piezas que se pisan:', W.avisosQA);
    }
    // mástil y bandera. v0.12: la bandera española, hasta 1814 (los españoles dejan Montevideo); la artillería, hasta
    // 1836, cuando la Ciudadela pasa a ser el Mercado (que se la desartilló entonces es SUPUESTO: no hay fecha cargada)
    const gBan = group('ciudadela_bandera', 'aproximado', { id: 'ciudadela_bandera', nombre: 'Bandera de la Ciudadela', certeza: 'aproximado', fuentes: ['S9'], anios: [1741, 1814],
      fechas: 'Hasta 1814, cuando las tropas españolas dejan Montevideo.', descripcion: 'La bandera española en el mástil de la Ciudadela. Qué bandera hubo después (portuguesa, brasileña, oriental) no está cargado en el modelo: el mástil queda vacío desde 1814.' });
    const gArt = group('ciudadela_artilleria', 'aproximado', { id: 'ciudadela_artilleria', nombre: 'Artillería de la Ciudadela', certeza: 'aproximado', fuentes: ['S41'], anios: [1741, 1836],
      fechas: 'Hasta 1836, cuando la Ciudadela pasa a ser el Mercado (fecha de retiro de los cañones: SUPUESTA).', descripcion: 'Los cañones y morteros de la Ciudadela (S41, c. 1806). Desde 1836 la obra fue mercado: se dibuja sin artillería, aunque cuándo se retiró no está documentado aquí.' });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 20, 8), M.wood);
    mast.position.set(cx + 8, 10, 0); g.add(mast);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3, 12, 1), M.flag);
    flag.position.set(cx + 8, 18.4, 2.3); flag.rotation.y = Math.PI / 2; gBan.add(flag);
    const fpos = flag.geometry.attributes.position; const fbase = fpos.array.slice();
    W.animators.push((dt, t) => {
      for (let i = 0; i < fpos.count; i++) {
        const x = fbase[i * 3];
        fpos.array[i * 3 + 2] = Math.sin(t * 3 + x * 1.4) * 0.25 * (x + 2.25) / 4.5;
      }
      fpos.needsUpdate = true;
    });

    // Artillería: el NÚMERO y los calibres son de S41 (c. 1806): 2 cañones de 36, 4 de 12 y 6 de 8, y 2 morteros
    // de 8 pulgadas. Dónde iba cada uno: SUPUESTO. Los grandes miran a la campaña, de donde venía el ataque
    // (dos por cara en los baluartes del este, uno por cara en los de la puerta).
    const calibres = { este: [36, 12, 12, 8, 36, 12, 12, 8], oeste: [8, 8, 8, 8] };
    const nCal = { este: 0, oeste: 0 };
    for (let i = 0; i < o.length; i++) {
      if (!(i % 5 === 0 || i % 5 === 4)) continue;
      const a = o[i], b = o[(i + 1) % o.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const nOut = area > 0 ? [dir[1], -dir[0]] : [-dir[1], dir[0]];
      const lado = (a[0] + b[0]) / 2 > cx ? 'este' : 'oeste';
      for (const f of lado === 'este' ? [0.35, 0.7] : [0.55]) {
        const cal = calibres[lado][nCal[lado]++ % calibres[lado].length];
        const s = Math.floor(len * f / 5) * 5 + 4.4;
        const p = [a[0] + dir[0] * s - nOut[0] * 3.2, a[1] + dir[1] * s - nOut[1] * 3.2];
        const can = makeCannon(cal === 36 ? 1.25 : cal === 12 ? 1 : 0.88);
        can.position.set(p[0], yT, p[1]);
        can.rotation.y = Math.atan2(-nOut[1], nOut[0]) ;
        gArt.add(can);
        if (p[0] < cx) {
          const cpos = new THREE.Vector3(p[0], yT + 1, p[1]);
          W.interactables.push({ id: 'canon', obj: can, pos: cpos, radio: 3.5, etiqueta: () => 'Disparar cañonazo de cierre (apuntá mirando)', accion: () => { fireCannon(can, nOut, cal); return { toast: 'Al ponerse el sol, un cañonazo anunciaba el cierre de los portones (S10).' }; } });
        } else {
          // v0.9 (pedido de Gus): todos se pueden disparar. El tiro es un juego: no recrea ningún hecho.
          W.interactables.push({ id: 'canon', obj: can, pos: new THREE.Vector3(p[0], yT + 1, p[1]), radio: 3.5, etiqueta: () => tr('Disparar cañón de a {cal} (apuntá mirando)', { cal }), accion: () => { fireCannon(can, nOut, cal); return { toast: tr('Cañón de a {cal} (libras de bala). La Ciudadela tenía 2 de 36, 4 de 12, 6 de 8 y 2 morteros (S41, c. 1806). El tiro es un juego, no un hecho histórico.', { cal }) }; } });
        }
      }
    }
    // los dos morteros de 8 pulgadas, en el terraplén del lado de la campaña (lugar: SUPUESTO)
    for (const sz of [-1, 1]) {
      const mo = new THREE.Group();
      const lecho = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.4), M.woodDark); lecho.position.y = 0.25; mo.add(lecho);
      const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.1, 14), M.bronze);
      tubo.position.y = 0.95; tubo.rotation.z = -Math.PI / 4; mo.add(tubo);
      mo.position.set(cx + court + 7, yT, sz * 14); gArt.add(mo);
    }

    group('mercado_viejo', 'aproximado', { id: 'mercado_viejo', nombre: 'Mercado Viejo (la antigua Ciudadela)', certeza: 'aproximado', fuentes: ['S45', 'S46', 'S47', 'S4', 'S38'], anios: [1836, 1877], pos: [cx, 0],
      fechas: 'La Ciudadela fue mercado desde 1836 hasta su demolición en 1877-1879 (S38).', descripcion: 'Desde 1836 la Ciudadela fue el Mercado de la ciudad, que después se llamó Mercado Viejo: los puestos ocupaban los cuarteles alrededor del patio (S46, S47); Carlo Zucchi proyectó en 1837 la plaza exterior (S45). La Puerta seguía en su sitio (foto de 1868, S4). Cómo eran los puestos por dentro no está en el modelo.' })
      .add(new THREE.Mesh(new THREE.BoxGeometry(court * 2, 8, court * 2).translate(cx, 4, 0), new THREE.MeshBasicMaterial({ visible: false })));   // sólo para ubicar la etiqueta
    // Puente sobre el foso + puente levadizo (interactivo). Todo el puente va en UN grupo (userData.entero):
    // el relieve lo sube entero a la altura del umbral de la puerta, así pilares, tablero, barandas, hoja y
    // cadenas quedan pegados entre sí (antes cada pieza subía a la altura de su propio centro y se despegaban).
    const PG = new THREE.Group(); PG.userData.entero = [-3, 0]; g.add(PG);
    const xa = -30, xb = -6, yT0 = -0.45; // tablero: de yT0 a 0
    add(PG, box(xb - xa, 0.45, 4.4, M.wood, (xa + xb) / 2, yT0, 0), { walk: true });
    // pilares de piedra desde el fondo del foso hasta debajo del tablero, con una viga de madera encima
    for (const px of [-22, -14]) {
      for (const pz of [-1.8, 1.8]) PG.add(box(0.8, yT0 - yB, 0.8, M.stoneDark, px, yB, pz));
      PG.add(box(0.5, 0.3, 4.6, M.woodDark, px, yT0 - 0.3, 0));
    }
    // barandas: postes apoyados en el tablero y pasamanos encima de los postes
    const hB = 1.05;
    for (let px = xa + 0.1; px <= xb; px += 3) for (const pz of [-2.08, 2.08]) PG.add(box(0.14, hB, 0.14, M.wood, px, 0, pz));
    for (const pz of [-2.08, 2.08]) {
      PG.add(box(xb - xa, 0.1, 0.16, M.wood, (xa + xb) / 2, hB, pz));        // pasamanos
      PG.add(box(xb - xa, 0.07, 0.1, M.wood, (xa + xb) / 2, 0.5, pz));       // travesaño
    }
    const pivot = new THREE.Group(); pivot.position.set(0, 0, 0); PG.add(pivot);
    const leaf = box(6, 0.4, 3.8, M.woodDark, -3, -0.4, 0);
    pivot.add(leaf); W.walkables.push(leaf); W.colliders.push(leaf);
    for (let k = -2.5; k <= 2.5; k += 1) pivot.add(box(0.12, 0.06, 3.8, M.iron, -3 + k, 0.0, 0));
    // cadenas de hierro: de la punta de la hoja a dos argollas sobre el arco de la portada (por donde pasaban
    // al torno del cuerpo de guardia). Son eslabones de verdad (cilindros), no una línea de un píxel.
    const ANCLA_Y = 5.6, ANCLA_X = -0.5;
    for (const z of [-1.7, 1.7]) {
      const arg = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12), M.iron);
      arg.position.set(ANCLA_X + 0.05, ANCLA_Y, z); arg.rotation.y = Math.PI / 2; PG.add(arg);
      const placa = box(0.08, 0.36, 0.36, M.iron, ANCLA_X + 0.12, ANCLA_Y - 0.18, z); PG.add(placa);
    }
    const chains = [-1.7, 1.7].map(() => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6), M.iron);
      m.castShadow = true; PG.add(m); return m;
    });
    const A = new THREE.Vector3(), B = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const ponerCadenas = (tip) => chains.forEach((m, i) => {
      const z = i ? 1.7 : -1.7;
      A.set(tip.x, tip.y, z); B.set(ANCLA_X, ANCLA_Y, z);
      m.position.copy(A).add(B).multiplyScalar(0.5);
      m.scale.set(1, A.distanceTo(B), 1);
      m.quaternion.setFromUnitVectors(Y, B.clone().sub(A).normalize());
    });
    ponerCadenas(new THREE.Vector3(-5.8, 0.1, 0));
    const bridge = { up: false, ang: 0 };
    W.animators.push((dt) => {
      const target = bridge.up ? Math.PI / 2 * 0.92 : 0;
      bridge.ang += (target - bridge.ang) * Math.min(1, dt * 1.2);
      pivot.rotation.z = -bridge.ang;
      const tip = new THREE.Vector3(-5.8, 0.1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -bridge.ang);
      ponerCadenas(tip);
    });
    W.interactables.push({ id: 'puente', pos: new THREE.Vector3(-8, 1.2, 0), radio: 5, etiqueta: () => bridge.up ? 'Bajar el puente levadizo' : 'Levantar el puente levadizo', accion: () => { bridge.up = !bridge.up; return { toast: bridge.up ? 'Puente levadizo levantado.' : 'Puente levadizo bajado.' }; } });
    W.bridge = bridge;
  }

  function buildCapilla(g, xa, xb, za, zb) {
    const h = 7.5;
    const body = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, h, zb - za), M.plaster);
    body.position.set((xa + xb) / 2, h / 2, (za + zb) / 2); body.castShadow = body.receiveShadow = true;
    worldUV(body.geometry, xb - xa, h, zb - za, 3, 3);
    add(g, body, { solid: true });
    // techo a dos aguas (teja)
    const roof = gableRoof(xb - xa, zb - za, 2.6, 'x');
    roof.position.set((xa + xb) / 2, h, (za + zb) / 2); g.add(roof);
    // espadaña sobre la fachada (oeste)
    const esp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4, 5), M.plaster);
    esp.position.set(xa + 0.4, h + 2.6 + 0.2, (za + zb) / 2); esp.castShadow = true; g.add(esp);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.5, 0.7, 12), M.bronze);
    bell.position.set(xa + 0.4, h + 3.4, (za + zb) / 2); g.add(bell);
    // puerta
    const door = box(0.1, 3.2, 2, M.doorGreen, xa - 0.05, 0, (za + zb) / 2); g.add(door);
    W.interactables.push({ id: 'capilla', pos: new THREE.Vector3(xa - 1, 1.5, (za + zb) / 2), radio: 4, etiqueta: () => 'Ver: capilla de la Ciudadela', accion: () => ({ info: {
      nombre: 'Iglesia de la Ciudadela', certeza: 'aproximado', fuentes: ['S1', 'S12', 'S29'],
      descripcion: 'S1: "En el lado opuesto a la puerta de entrada había una capilla, en el lugar donde hoy está el monumento a General José Artigas". El plano de Diego Cardozo de 1744 (S29) la pone igual: la iglesia (F) en el centro del lado de la campaña, con la casa del capellán (G) y la del gobernador (H) a los lados. Su perfil la dibuja con frontón y una espadaña chica arriba, entre cuerpos de dos plantas. Las medidas son supuestas.',
      fotos: [{ archivo: 'fotos/maqueta_ciudadela.jpg', pie: 'Maqueta de la Ciudadela: los cuarteles alrededor del patio y la iglesia enfrente de la puerta.', autor: 'Centro de Fotografía de Montevideo (foto de la maqueta)', fecha: 's. f.', licencia: 'CC0 (dominio público)', url: 'https://cdf.montevideo.gub.uy/' }] } }) });
  }

  // =====================================================================
  function buildPuerta() {
    const g = group('puerta', PUERTA.certeza, PUERTA);
    const P = new THREE.Group();
    P.rotation.y = -Math.PI / 2; // local +z -> mundo -x (mira a la ciudad)
    P.position.set(0, 0, 0);
    g.add(P);
    const S = M.portal, S2 = M.portalSmooth;
    const md = PUERTA.medidas;
    const hw = md.anchoTotal / 2, ow = md.vanoAncho / 2, spring = md.vanoAlto - ow;
    const cxCol = md.entreEjesColumnas / 2;
    const ent0 = md.entablamento[0], ent1 = md.entablamento[1];

    // Muro de la portada con vano en arco
    const sh = new THREE.Shape();
    sh.moveTo(-hw, 0); sh.lineTo(-ow, 0); sh.lineTo(-ow, spring);
    sh.absarc(0, spring, ow, Math.PI, 0, true);
    sh.lineTo(ow, 0); sh.lineTo(hw, 0); sh.lineTo(hw, ent0); sh.lineTo(-hw, ent0); sh.closePath();
    const wallG = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false, curveSegments: 24 });
    const wall = new THREE.Mesh(wallG, S); wall.castShadow = wall.receiveShadow = true;
    P.add(wall); W.colliders.push(wall);
    // Rosca del arco (dovelas) y clave
    const ring = new THREE.Shape();
    ring.absarc(0, spring, ow + 0.45, Math.PI, 0, true);
    ring.lineTo(ow, spring); ring.absarc(0, spring, ow, 0, Math.PI, false); ring.closePath();
    const ringM = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.85, bevelEnabled: false, curveSegments: 24 }), S2);
    ringM.castShadow = true; P.add(ringM);
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.75, 0.95), S2); key.position.set(0, md.vanoAlto + 0.3, 0.48); P.add(key);
    // impostas
    for (const sx of [-1, 1]) { const im = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.85), S2); im.position.set(sx * (ow + 0.2), spring, 0.42); P.add(im); }

    // Pilastras, pedestales y columnas toscanas
    for (const sx of [-1, 1]) {
      const x = sx * cxCol;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.35, ent0, 0.35), S); pil.position.set(x, ent0 / 2, 0.85); pil.castShadow = true; P.add(pil);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.3, md.pedestal, 1.3), S2); ped.position.set(x, md.pedestal / 2, 1.45); ped.castShadow = true; P.add(ped); W.colliders.push(ped);
      const cor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 1.45), S2); cor.position.set(x, md.pedestal - 0.09, 1.45); P.add(cor);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.3, 24), S2); base.position.set(x, md.pedestal + 0.15, 1.45); P.add(base);
      const shaftH = md.columnaTope - md.pedestal - 0.3 - 0.55;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.43, shaftH, 24), S2);
      shaft.position.set(x, md.pedestal + 0.3 + shaftH / 2, 1.45); shaft.castShadow = true; P.add(shaft);
      const ech = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.38, 0.3, 24), S2); ech.position.set(x, md.columnaTope - 0.4, 1.45); P.add(ech);
      const aba = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.25, 1.15), S2); aba.position.set(x, md.columnaTope - 0.125, 1.45); P.add(aba);
      // resalto del entablamento sobre la columna
      const res = new THREE.Mesh(new THREE.BoxGeometry(1.5, ent1 - ent0, 0.9), S); res.position.set(x, (ent0 + ent1) / 2, 1.5); res.castShadow = true; P.add(res);
      const cr = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 1.15), S2); cr.position.set(x, ent1 + 0.1, 1.55); P.add(cr);
      // jarrón lateral (remate)
      const ped2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.75), S2); ped2.position.set(x, ent1 + 0.52, 1.5); P.add(ped2);
      const urn = new THREE.Mesh(latheUrn(0.38, 1.25), S2); urn.position.set(x, ent1 + 0.8, 1.5); urn.castShadow = true; P.add(urn);
    }
    // Entablamento
    const ent = new THREE.Mesh(new THREE.BoxGeometry(md.anchoTotal + 0.3, ent1 - ent0, 1.05), S); ent.position.set(0, (ent0 + ent1) / 2, 0.52); ent.castShadow = true; P.add(ent);
    const corn = new THREE.Mesh(new THREE.BoxGeometry(md.anchoTotal + 0.8, 0.28, 1.35), S2); corn.position.set(0, ent1 + 0.1, 0.6); P.add(corn);
    // Tarja con el escudo (CONJETURAL: diseño simplificado)
    const tarja = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.1, 0.22), [S2, S2, S2, S2, new THREE.MeshLambertMaterial({ map: TX.escudoTexture() }), S2]);
    tarja.position.set(0, md.vanoAlto + 0.55 + 1.05, 0.8); P.add(tarja);

    // Frontón curvo con abertura en arco en la cúspide
    const chord = md.anchoTotal - 0.6, sag = md.fronton - ent1 - 0.25;
    const R = (chord * chord / 4 + sag * sag) / (2 * sag);
    const cyR = md.fronton - R - 0.05;
    const a0 = Math.asin(chord / 2 / R);
    const tym = new THREE.Shape();
    tym.moveTo(-chord / 2, ent1 + 0.24);
    tym.absarc(0, cyR, R, Math.PI / 2 + a0, Math.PI / 2 - a0, true);
    tym.lineTo(chord / 2, ent1 + 0.24); tym.closePath();
    const hole = new THREE.Path();
    const wy = md.fronton - 1.15; hole.moveTo(-0.42, ent1 + 0.75); hole.lineTo(0.42, ent1 + 0.75); hole.lineTo(0.42, wy); hole.absarc(0, wy, 0.42, 0, Math.PI, false); hole.closePath();
    tym.holes.push(hole);
    const tymM = new THREE.Mesh(new THREE.ExtrudeGeometry(tym, { depth: 0.6, bevelEnabled: false, curveSegments: 32 }), S);
    tymM.position.z = 0.25; tymM.castShadow = true; P.add(tymM);
    const band = new THREE.Shape();
    const a1 = a0 + 0.06;
    band.absarc(0, cyR, R + 0.45, Math.PI / 2 + a1, Math.PI / 2 - a1, true);
    band.absarc(0, cyR, R - 0.02, Math.PI / 2 - a1, Math.PI / 2 + a1, false);
    band.closePath();
    const bandM = new THREE.Mesh(new THREE.ExtrudeGeometry(band, { depth: 1.25, bevelEnabled: false, curveSegments: 40 }), S2);
    bandM.position.z = 0.05; bandM.castShadow = true; P.add(bandM);
    // Remate central
    const rp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.9), S2); rp.position.set(0, md.fronton + 0.45, 0.65); P.add(rp);
    const rem = new THREE.Mesh(latheFinial(0.42, md.remate - md.fronton - 0.65), S2); rem.position.set(0, md.fronton + 0.67, 0.65); rem.castShadow = true; P.add(rem);

    // Hojas de la puerta (madera, CONJETURAL) — interactivas
    const leaves = [];
    for (const sx of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(sx * ow, 0, -0.15); P.add(hinge);
      const lw = ow, lh = md.vanoAlto - 0.25;
      const lf = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, 0.14), M.woodDark);
      lf.position.set(-sx * lw / 2, lh / 2, 0); lf.castShadow = true; hinge.add(lf);
      for (let k = 0.6; k < lh; k += 0.9) { const b = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.08, 0.18), M.iron); b.position.set(-sx * lw / 2, k, 0); hinge.add(b); }
      leaves.push({ hinge, sx, mesh: lf });
      W.colliders.push(lf);
    }
    const door = { open: true, t: 1 };
    W.animators.push((dt) => {
      door.t += ((door.open ? 1 : 0) - door.t) * Math.min(1, dt * 2);
      for (const l of leaves) l.hinge.rotation.y = -l.sx * door.t * (Math.PI / 2 * 0.95);
    });
    W.interactables.push({ id: 'puerta_hojas', pos: new THREE.Vector3(-1.5, 1.5, 0), radio: 5, etiqueta: () => door.open ? 'Cerrar la Puerta de la Ciudadela' : 'Abrir la Puerta de la Ciudadela', accion: () => { door.open = !door.open; return { toast: door.open ? 'Puerta abierta.' : 'Puerta cerrada.' }; } });
    W.interactables.push({ id: 'puerta_info', pos: new THREE.Vector3(-16, 1.6, 0), radio: 9, etiqueta: () => 'Ver: Puerta de la Ciudadela', accion: () => ({ info: PUERTA }) });
    W.puertaDoor = door;
  }

  // =====================================================================
  function buildMurallas() {
    const g = group('murallas', MURALLAS.certeza, {
      nombre: 'Murallas (frente de tierra)', certeza: MURALLAS.certeza, fuentes: MURALLAS.fuentes, descripcion: MURALLAS.nota,
      fechas: 'Siglo XVIII-1810. Demolición decidida en 1829; derribadas desde 1833.', anios: [null, 1833],
    });
    const { altura, ancho, parapeto } = MURALLAS;
    const tramos = [...MURALLAS.norte, ...MURALLAS.sur];
    for (const t of tramos) {
      const muro = add(g, extrude(bandPolygon(t, ancho), 0, altura, M.stone), { solid: true, walk: true });
      const pret = add(g, extrude(bandPolygon(t, 1.1, -(ancho / 2 - 0.55)), altura, altura + parapeto, M.stone), { solid: true });
      if (t === MURALLAS.sur[1]) W.tramoBrecha = [muro, pret];   // js/asalto.js lo cambia por el tramo con la brecha
      // escalinata interior en cada tramo (para subir al adarve) — CONJETURAL
    }
    // Foso seco del frente norte (v0.6): fondo, escarpa bajo el terreno y contraescarpa
    {
      const FO = MURALLAS.foso, L0 = W.foso.linea, d = -FO.profundidad;
      add(g, flat(W.foso.hueco, d, M.ditch), { walk: true });
      const qb = new QuadBuilder(), wc = new THREE.Color(0xffffff);
      for (const [off, n] of [[-(MURALLAS.ancho / 2), 1], [-(MURALLAS.ancho / 2 + FO.ancho), -1]]) {
        const line = offsetPolyline(L0, off);
        let along = 0;
        for (let i = 0; i < line.length - 1; i++) {
          const a = line[i], b = line[i + 1], Lg = Math.hypot(b[0] - a[0], b[1] - a[1]);
          // la normal apunta al foso: hacia el este en la escarpa, hacia el oeste en la contraescarpa
          const nx = -(b[1] - a[1]) / Lg * -n, nz = (b[0] - a[0]) / Lg * -n;
          qb.quad([[a[0], d, a[1]], [b[0], d, b[1]], [b[0], 0.05, b[1]], [a[0], 0.05, a[1]]], [[along, d], [along + Lg, d], [along + Lg, 0], [along, 0]], wc, [nx, 0, nz]);
          along += Lg;
        }
      }
      const mat = M.stoneDark.clone(); mat.side = THREE.DoubleSide;
      const muros = new THREE.Mesh(qb.build(), mat); muros.castShadow = muros.receiveShadow = true;
      add(g, muros, { solid: true });
      // puente sobre el foso frente al Portón de San Pedro (forma SUPUESTA)
      const P = LUGARES.find((L) => L.id === 'porton_san_pedro');
      if (P) {
        const w0 = MURALLAS.ancho / 2, len = FO.ancho + 2;
        const puente = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, 4.2), M.wood);
        puente.position.set(P.pos[0] + w0 + len / 2 - 1, -0.2, P.pos[1]);
        puente.rotation.y = Math.atan2(P.dir[0], P.dir[1]); // perpendicular al muro
        puente.castShadow = puente.receiveShadow = true;
        add(g, puente, { walk: true });
      }
    }
    // Muralla baja de costa con sus baterías (v0.7: documentada como hecha en del Pozo 1812, S54)
    const gc = group('costa_muro', MURALLAS.costa.certeza, {
      nombre: 'Línea de costa fortificada', certeza: MURALLAS.costa.certeza, fuentes: MURALLAS.costa.fuentes,
      descripcion: 'El plano de José del Pozo (marzo de 1812, S54) dibuja en rosa, como obra hecha, una línea continua que va del Cubo del Sur por toda la punta hasta el puerto, con sus baterías: San Juan, San Rafael, Santo Tomás, San Joaquín, Nuestra Señora del Carmen, San Carlos, San José (el fuerte), San Ruperto, San Francisco y San Antonio. Más afuera, en amarillo, dibuja la muralla «que debe darse a esta Plaza por la parte de mar en lo sucesivo»: un proyecto que no se hizo y no está en el modelo. El trazado sigue la costa del modelo; la altura (3,2 m) y el ancho (4 m) son supuestos. No hay fuente cargada para la fecha en que desapareció: la línea de tiempo la muestra hasta antes de hoy, porque en 2026 la costa es otra (Rambla Sur y puerto).',
      anios: [null, 2026],
    });
    const centro = [-600, 0];
    const inward = (pts, d) => {
      const a = offsetPolyline(pts, d), b = offsetPolyline(pts, -d);
      const da = Math.hypot(a[1][0] - centro[0], a[1][1] - centro[1]);
      const db = Math.hypot(b[1][0] - centro[0], b[1][1] - centro[1]);
      return da < db ? d : -d;
    };
    const bov = LUGARES.find((l) => l.id === 'bovedas'), mue = LUGARES.find((l) => l.id === 'muelle');
    const cuboS = MURALLAS.sur[1][MURALLAS.sur[1].length - 1];
    const xb = bov.hasta[0], xm = mue.desde[0];
    const norteA = COSTA.norte.filter(([x]) => x < xb - 4 && x > xm + 10).reverse();
    const norteB = COSTA.norte.filter(([x]) => x < xm - 10).reverse();
    const sur = [...COSTA.norte.filter(([x]) => x < -1200).slice(0, 1), ...COSTA.sur.filter(([x]) => x < cuboS[0] - 14).reverse()].reverse();
    const tramosCosta = [];
    for (const pts of [[[xb, bov.hasta[1] - 6], ...norteA], norteB, sur]) {
      if (pts.length < 2) continue;
      const s = inward(pts, 4);
      add(gc, extrude(bandPolygon(pts, MURALLAS.costa.ancho, s), -1, MURALLAS.costa.altura, M.stoneDark), { solid: true });
      tramosCosta.push({ pts, s });
    }
    // Baterías (S54): cada una en el punto de la línea de costa más cercano a donde la pone del Pozo, como
    // una plataforma en saliente redondeado hacia el agua (así dibuja del Pozo la de San Juan y la de San
    // Rafael) con dos cañones. Tamaño y número de cañones: SUPUESTOS.
    for (const B of MURALLAS.baterias || []) {
      let mejor = null;
      for (const { pts, s } of tramosCosta) for (let q = 0; q < pts.length - 1; q++) {
        const [a, b] = [pts[q], pts[q + 1]];
        const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((B.pozo[0] - a[0]) * dx + (B.pozo[1] - a[1]) * dz) / L2));
        const p = [a[0] + t * dx, a[1] + t * dz], d = Math.hypot(p[0] - B.pozo[0], p[1] - B.pozo[1]);
        if (!mejor || d < mejor.d) {
          const L = Math.sqrt(L2), sg = Math.sign(s), nx = dz / L * sg, nz = -dx / L * sg;      // normal unitaria hacia el agua (v0.10: antes medía 4 m y los cañones quedaban 16 m adentro del agua)
          mejor = { d, p, out: [nx, nz] };
        }
      }
      if (!mejor) continue;
      const [px, pz] = mejor.p, [ox, oz] = mejor.out, h = MURALLAS.costa.altura;
      const gb = group(`bateria_${B.n}`, 'aproximado', {
        nombre: `Batería de ${B.nombre}`, certeza: 'aproximado', fuentes: ['S54', 'S9'],
        descripcion: `N.º ${B.n} de la «Explicación de las Baterías» del plano de José del Pozo (1812, S54), que las numera desde el Cubo del Sur. El nombre y el orden son del plano; el lugar es aproximado (el plano es esquemático fuera de las calles: se puso en el punto de la costa más cercano, a ${Math.round(mejor.d)} m de donde lo marca del Pozo). La forma de la plataforma y los dos cañones son supuestos. Sin fuente cargada para cuándo desapareció: se muestra hasta antes de hoy.`,
        anios: [null, 2026],
      });
      gb.userData.entero = [px, pz];
      const R = 7, cx = px + ox * 2, cz = pz + oz * 2, ang = Math.atan2(oz, ox);
      const arco = [];
      for (let q = 0; q <= 16; q++) { const a = ang - Math.PI / 2 + Math.PI * q / 16; arco.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
      arco.push([px - ox * 3 - Math.sin(ang) * R, pz - oz * 3 + Math.cos(ang) * R]);   // el fondo, del lado del muro
      arco.push([px - ox * 3 + Math.sin(ang) * R, pz - oz * 3 - Math.cos(ang) * R]);
      add(gb, extrude(arco, -1.6, h, M.stone), { solid: true, walk: true });
      // v0.10: parapeto bajo de piedra por el borde (los cañones tiran «a barbeta», por encima): sin él la
      // plataforma se leía como agua y los cañones parecían flotar (Gus). Alto y espesor: SUPUESTOS.
      {
        const curva = arco.slice(0, 17), prueba = offsetPolyline(curva, 0.4)[8];
        const sg = Math.hypot(prueba[0] - cx, prueba[1] - cz) < R ? 1 : -1;
        add(gb, extrude(bandPolygon(curva, 0.7, sg * 0.35), h, h + 0.75, M.stoneDark), { solid: true });
      }
      W.exclusion.push([Math.min(...arco.map((q) => q[0])) - 4, Math.min(...arco.map((q) => q[1])) - 4, Math.max(...arco.map((q) => q[0])) + 4, Math.max(...arco.map((q) => q[1])) + 4]);
      for (const lado of [-2.4, 2.4]) {
        const can = makeCannon(0.9);
        can.position.set(cx + ox * 2 - Math.sin(ang) * lado, h, cz + oz * 2 + Math.cos(ang) * lado);
        can.rotation.y = -ang; gb.add(can);
        W.interactables.push({ id: 'canon', obj: can, pos: new THREE.Vector3(can.position.x, h + 1, can.position.z), radio: 3.5, etiqueta: () => 'Disparar cañón de la batería (apuntá mirando)', accion: () => { fireCannon(can, [ox, oz], 12); return { toast: `Batería de ${B.nombre} (S54). Los dos cañones y su calibre son supuestos. El tiro es un juego, no un hecho histórico.` }; } });
      }
      (W.baterias ||= []).push({ n: B.n, nombre: B.nombre, pos: [cx, cz], corrimiento: Math.round(mejor.d) });
    }
  }

  // =====================================================================
  function buildLugar(L) {
    const g = group(L.id, L.certeza, L);
    switch (L.tipo) {
      case 'porton': buildPorton(g, L); break;
      case 'baluarte':
        add(g, extrude(L.poly, 0, MURALLAS.altura, M.stone), { solid: true, walk: true });
        break;
      case 'cubo': {
        const [x, z] = L.pos;
        if (L.forma === 'redondo') {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(L.radio, L.radio + 1, L.altura + 2, 40), M.stone);
          m.position.set(x, L.altura / 2 - 1, z); m.castShadow = m.receiveShadow = true; add(g, m, { solid: true, walk: true });
          const p = new THREE.Mesh(new THREE.CylinderGeometry(L.radio, L.radio, 1.3, 40, 1, true), M.stone);
          p.position.set(x, L.altura + 0.65, z); p.material.side = THREE.DoubleSide; add(g, p, { solid: true });
        } else {
          add(g, box(L.tam[0], L.altura + 1, L.tam[1], M.stone, x, -1, z), { solid: true, walk: true });
          for (const [dx, dz, w, d] of [[0, -L.tam[1] / 2 + 0.5, L.tam[0], 1], [0, L.tam[1] / 2 - 0.5, L.tam[0], 1], [-L.tam[0] / 2 + 0.5, 0, 1, L.tam[1]], [L.tam[0] / 2 - 0.5, 0, 1, L.tam[1]]])
            add(g, box(w, 1.3, d, M.stone, x + dx, L.altura, z + dz), { solid: true });
        }
        break;
      }
      case 'bovedas': buildBovedas(g, L); break;
      case 'fuerte': buildFuerte(g, L); break;
      case 'iglesia': buildIglesia(g, L); break;
      case 'cabildo': buildCabildo(g, L); break;
      case 'casaGobierno': buildCasaGobierno(g, L); break;
      case 'galpon': buildGalpon(g, L); break;
      case 'plaza': {
        const [x0, z0, x1, z1] = L.rect;
        add(g, flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.05, pbr('tierra', { color: 0xfff4e6, repeat: 6, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 })), { walk: true });
        W.exclusion.push([x0 - 2, z0 - 2, x1 + 2, z1 + 2]);
        // Veredas de la Plaza Mayor: 3 varas (≈2,5 m), de piedra o ladrillo, con postes de madera (Fucé 2017,
        // en la ficha 20 de investigacion/). La plaza misma era un descampado de tierra, sin pavimento, árboles
        // ni fuente (todo eso es de 1851 y 1868-71). Alto del cordón y distancia entre postes: SUPUESTOS.
        const VER = 2.5, hv = 0.18;
        const ver = [[x0, z0, x1, z0 + VER], [x0, z1 - VER, x1, z1], [x0, z0 + VER, x0 + VER, z1 - VER], [x1 - VER, z0 + VER, x1, z1 - VER]];
        for (const [a0, b0, a1, b1] of ver) {
          add(g, box(a1 - a0, hv, b1 - b0, M.stone, (a0 + a1) / 2, 0, (b0 + b1) / 2), { walk: true });   // el relieve la deforma punto por punto
        }
        // postes de madera sobre el borde de la vereda que da a la calle, cada 4 m (cada uno sube a su lugar)
        const poste = (px, pz) => g.add(box(0.16, 0.95, 0.16, M.woodDark, px, hv, pz));
        for (let xx = x0 + 0.3; xx <= x1 - 0.3; xx += 4) { poste(xx, z0 + 0.3); poste(xx, z1 - 0.3); }
        for (let zz = z0 + 4.3; zz <= z1 - 4.3; zz += 4) { poste(x0 + 0.3, zz); poste(x1 - 0.3, zz); }
        // Feria de verdura y fruta, por la mañana, del lado sur, sobre San Carlos (Sarandí) (De María, S31):
        // «toldos de feria sin construcción fija». Cada puesto es UN grupo (mesa, cuatro postes y toldo) que el
        // relieve sube entero (es chico: sube a la altura de su centro); el toldo apoya en los postes, más alto atrás para que escurra. Forma: SUPUESTA.
        // La feria se hizo en la plaza hasta 1829 (De María, S31): va en su propio grupo, con sus años.
        const gF = group('feria_verdura', 'aproximado', { id: 'feria_verdura', nombre: 'Feria de verdura y fruta', certeza: 'aproximado', fuentes: ['S31'], anios: [1726, 1830], fechas: 'Por las mañanas, sobre el costado sur de la plaza, hasta 1829 (S31).', descripcion: 'Puestos de verdura y fruta, «toldos de feria sin construcción fija» (De María, S31), del lado de San Carlos (Sarandí), donde hoy está el Club Uruguay. Forma, cantidad y lugar exacto de cada puesto: SUPUESTOS.' });
        const r = rng(77);
        const toldo = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, color: 0xe9dfc6, side: THREE.DoubleSide });
        const canasto = new THREE.MeshLambertMaterial({ userData: { tipo: 'madera' }, color: 0xa88a5a });
        const cosecha = [0x7d9a4a, 0x5f7f3a, 0xc9822e, 0xb8a04a, 0x9a3b2a].map((c) => new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, color: c }));
        for (let i = 0; i < 12; i++) {
          const px = x0 + 9 + (i + 0.2 + r() * 0.6) * ((x1 - x0 - 18) / 12), pz = z1 - VER - 6 - (i % 3) * 4.5 - r() * 1.5;
          const P = new THREE.Group(); P.position.set(px, 0, pz); P.rotation.y = (r() - 0.5) * 0.12;
          P.add(box(2.8, 0.85, 1.6, M.wood, 0, 0, 0.1));                       // mesa
          const hA = 2.45, hD = 2.05, zA = -1.0, zD = 1.0, xp = 1.55;         // postes: atrás más altos
          for (const sx of [-xp, xp]) { P.add(box(0.08, hA, 0.08, M.woodDark, sx, 0, zA)); P.add(box(0.08, hD, 0.08, M.woodDark, sx, 0, zD)); }
          const L = Math.hypot(zD - zA, hA - hD) + 0.5, ang = Math.atan2(hA - hD, zD - zA);
          const t = new THREE.Mesh(new THREE.BoxGeometry(xp * 2 + 0.4, 0.03, L), toldo);
          t.position.set(0, (hA + hD) / 2 + 0.03, (zA + zD) / 2); t.rotation.x = ang; t.castShadow = true;
          P.add(t);
          // sobre la mesa, canastos con verdura y fruta (bultos; qué se vendía en cada uno: SUPUESTO)
          for (let k = 0; k < 3; k++) {
            const cx = -0.9 + k * 0.9, cz = 0.1 + (r() - 0.5) * 0.4;
            const can = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.22, 10), canasto); can.position.set(cx, 0.96, cz); P.add(can);
            const pila = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), cosecha[Math.floor(r() * cosecha.length)]); pila.position.set(cx, 1.07, cz); P.add(pila);
          }
          gF.add(P);
        }
        break;
      }
      case 'edificio': {
        const [x, z] = L.pos, [w, d] = L.tam;
        const f = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, map: L.altura > 6 ? TX.facade2Texture(41) : TX.facadeTexture(42), color: 0xece2cc });
        if (L.patio) {
          const t = 7;
          for (const [bx, bz, bw, bd] of [[x, z - d / 2 + t / 2, w, t], [x, z + d / 2 - t / 2, w, t], [x - w / 2 + t / 2, z, t, d - 2 * t], [x + w / 2 - t / 2, z, t, d - 2 * t]]) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(bw, L.altura, bd), [f, f, M.azotea, M.azotea, f, f]);
            m.position.set(bx, L.altura / 2, bz); m.castShadow = m.receiveShadow = true; worldUV(m.geometry, bw, L.altura, bd, 6, L.altura);
            add(g, m, { solid: true });
          }
        } else {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, L.altura, d), [f, f, M.azotea, M.azotea, f, f]);
          m.position.set(x, L.altura / 2, z); m.castShadow = m.receiveShadow = true; worldUV(m.geometry, w, L.altura, d, 6, L.altura);
          add(g, m, { solid: true });
        }
        W.exclusion.push([x - w / 2 - 3, z - d / 2 - 3, x + w / 2 + 3, z + d / 2 + 3]);
        break;
      }
      case 'muelle': {
        const [x0, z0] = L.desde, [x1, z1] = L.hasta;
        const len = Math.hypot(x1 - x0, z1 - z0);
        const ang = Math.atan2(z1 - z0, x1 - x0);
        const deck = box(len, 0.5, L.ancho, M.wood, (x0 + x1) / 2, 0.1, (z0 + z1) / 2, -ang);
        add(g, deck, { walk: true });
        for (let s = 0; s < len; s += 6) for (const o of [-1, 1]) {
          const px = x0 + Math.cos(ang) * s - Math.sin(ang) * o * (L.ancho / 2 - 0.3);
          const pz = z0 + Math.sin(ang) * s + Math.cos(ang) * o * (L.ancho / 2 - 0.3);
          g.add(box(0.5, 2.2, 0.5, M.woodDark, px, -2, pz));
        }
        break;
      }
    }
    // punto de información junto a cada lugar
    const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
    g.userData.center = c;
    if (L.tipo !== 'plaza' && L.tipo !== 'muelle') {
      const bb = new THREE.Box3().setFromObject(g);
      if (!['porton'].includes(L.tipo)) W.exclusion.push([bb.min.x - 3, bb.min.z - 3, bb.max.x + 3, bb.max.z + 3]);
    }
  }

  function buildPorton(g, L) {
    const [x, z] = L.pos;
    const dl = Math.hypot(L.dir[0], L.dir[1]);
    const dir = [L.dir[0] / dl, L.dir[1] / dl];
    const P = new THREE.Group();
    P.position.set(x, 0, z);
    P.rotation.y = Math.atan2(-dir[1], dir[0]); // local x -> dirección de la muralla
    g.add(P);
    const len = 16, h = MURALLAS.altura + 1.2, ow = 2.2, spring = 3.3, depth = MURALLAS.ancho + 1;
    const sh = new THREE.Shape();
    sh.moveTo(-len / 2, 0); sh.lineTo(-ow, 0); sh.lineTo(-ow, spring); sh.absarc(0, spring, ow, Math.PI, 0, true);
    sh.lineTo(ow, 0); sh.lineTo(len / 2, 0); sh.lineTo(len / 2, h); sh.lineTo(-len / 2, h); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 20 }), M.portal);
    m.position.z = -depth / 2; m.castShadow = m.receiveShadow = true; P.add(m); W.colliders.push(m);
    // frontis simple
    const fr = new THREE.Mesh(new THREE.BoxGeometry(7, 1.6, depth + 0.6), M.portalSmooth); fr.position.set(0, h + 0.5, 0); P.add(fr);
    // hojas
    const leaves = [];
    for (const sx of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(sx * ow, 0, 0); P.add(hinge);
      const lf = new THREE.Mesh(new THREE.BoxGeometry(ow, spring + ow * 0.6, 0.15), M.woodDark);
      lf.position.set(-sx * ow / 2, (spring + ow * 0.6) / 2, 0); lf.castShadow = true; hinge.add(lf);
      leaves.push({ hinge, sx }); W.colliders.push(lf);
    }
    const st = { open: true, t: 1 };
    W.animators.push((dt) => {
      st.t += ((st.open ? 1 : 0) - st.t) * Math.min(1, dt * 2);
      for (const l of leaves) l.hinge.rotation.y = l.sx * st.t * (Math.PI / 2 * 0.92);
    });
    // camino que sale del portón (CONJETURAL)
    const nOut = [dir[1], -dir[0]];
    const sgn = (x + nOut[0] * 10) > x ? 1 : 1;
    const road0 = [[x, z], [x + nOut[0] * 90 * sgn, z + nOut[1] * 90 * sgn], [x + nOut[0] * 260 + 60, z + nOut[1] * 260]];
    // v0.6: el camino se corta en tramos de 6 m (para que siga el relieve punto por punto) y termina
    // donde termina la tierra (antes se metía en el río y el relieve lo levantaba en picos).
    const road = [road0[0]];
    for (let i = 1; i < road0.length; i++) {
      const a = road0[i - 1], b = road0[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
      for (let k = 1; k <= n; k++) road.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    let fin = road.findIndex((q, i) => i > 2 && !pointInPoly(q, land));
    if (fin > 0) road.length = Math.max(3, fin - 2);
    add(g, extrude(bandPolygon(road, 7), 0, 0.04, M.earth), { walk: true });
    W.interactables.push({ id: L.id, pos: new THREE.Vector3(x, 1.5, z), radio: 6, etiqueta: () => tr(st.open ? 'Cerrar {n}' : 'Abrir {n}', { n: tr(L.nombre) }), accion: () => { st.open = !st.open; return { toast: `${tr(L.nombre)}: ${st.open ? tr('abierto') : tr('cerrado')}.` }; } });
  }

  function buildBovedas(g, L) {
    const [x0, z0] = L.desde, [x1, z1] = L.hasta;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    const depth = L.profundidad || 10, h = L.altura || 5.5;
    const nIn = [-Math.sin(ang), Math.cos(ang)];
    // hacia el sur (ciudad)
    const s = nIn[1] > 0 ? 1 : -1;
    const cxm = (x0 + x1) / 2 + nIn[0] * s * depth / 2, czm = (z0 + z1) / 2 + nIn[1] * s * depth / 2;
    const b = box(len, h, depth, M.stone, cxm, 0, czm, -ang);
    add(g, b, { solid: true, walk: true });
    const tex = TX.vaultFacadeTexture(); tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(L.cantidad, 1);
    const fac = new THREE.Mesh(new THREE.PlaneGeometry(len, h), new THREE.MeshLambertMaterial({ map: tex }));
    fac.position.set(cxm + nIn[0] * s * (depth / 2 + 0.03), h / 2, czm + nIn[1] * s * (depth / 2 + 0.03));
    fac.rotation.y = -ang + (s > 0 ? 0 : Math.PI);
    g.add(fac);
    // parapeto
    add(g, box(len, 1.2, 1, M.stone, (x0 + x1) / 2 + nIn[0] * s * 0.6, h, (z0 + z1) / 2 + nIn[1] * s * 0.6, -ang), { solid: true });
  }

  function buildFuerte(g, L) {
    const [x, z] = L.pos;
    const s = L.tam;
    const tr = bastionTrace(x, z, s, s * 0.17, { u: s * 0.2, v: s * 0.06 }, L.rot || 0);
    const inner = [];
    const ih = s / 2 - s * 0.17 - 5;
    for (const [u, v] of [[-ih, -ih], [ih, -ih], [ih, ih], [-ih, ih]]) {
      const c = Math.cos(L.rot || 0), sn = Math.sin(L.rot || 0);
      inner.push([x + u * c - v * sn, z + u * sn + v * c]);
    }
    add(g, extrude(tr.outer, -1, L.altura, M.stone, [inner]), { solid: true, walk: true });
    add(g, flat(inner, 0.04, M.earth), { walk: true });
    if (L.conCasa) {
      const f2 = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, map: TX.facade2Texture(51), color: 0xeadfc8 });
      const w = ih * 1.5, d = 10;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 8.5, d), [f2, f2, M.azotea, M.azotea, f2, f2]);
      m.position.set(x, 4.25, z); m.rotation.y = -(L.rot || 0); m.castShadow = m.receiveShadow = true;
      worldUV(m.geometry, w, 8.5, d, 6, 8.5); add(g, m, { solid: true });
    }
    for (let i = 0; i < 4; i++) {
      const can = makeCannon(); const p = tr.outer[i * 5];
      can.position.set(p[0] + (x - p[0]) * 0.12, L.altura, p[1] + (z - p[1]) * 0.12);
      can.rotation.y = Math.atan2(-(p[1] - z), p[0] - x); g.add(can);
    }
  }

  function buildIglesia(g, L) {
    const [x, z] = L.pos;
    const col = new THREE.Color(L.color || '#eee4cf');
    const mat = pbr('pared', { color: col });
    const G = new THREE.Group(); G.position.set(x, 0, z);
    G.rotation.y = { este: 0, norte: Math.PI / 2, oeste: Math.PI, sur: -Math.PI / 2 }[L.frente] || 0;
    g.add(G);
    const len = L.largo, wid = L.ancho;
    const hN = Math.max(7, wid * 0.5);
    const nave = new THREE.Mesh(new THREE.BoxGeometry(len, hN, wid), mat);
    nave.position.set(0, hN / 2, 0); nave.castShadow = nave.receiveShadow = true; worldUV(nave.geometry, len, hN, wid, 3, 3);
    add(G, nave, { solid: true });
    if (!L.unaTorre) {
      // crucero
      const cr = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.7, hN, wid * 1.6), mat);
      cr.position.set(-len * 0.2, hN / 2, 0); cr.castShadow = true; worldUV(cr.geometry, wid * 0.7, hN, wid * 1.6, 3, 3); add(G, cr, { solid: true });
    }
    const roof = gableRoof(len, wid, wid * 0.22, 'x'); roof.position.set(0, hN, 0); G.add(roof);
    // fachada (frontis)
    const fx = len / 2;
    const front = new THREE.Mesh(new THREE.BoxGeometry(1.2, hN + 4, wid * (L.unaTorre ? 1 : 0.62)), mat);
    front.position.set(fx + 0.3, (hN + 4) / 2, 0); front.castShadow = true; G.add(front);
    const ped = new THREE.Shape(); const pw = wid * (L.unaTorre ? 0.5 : 0.31);
    ped.moveTo(-pw, 0); ped.lineTo(pw, 0); ped.lineTo(0, wid * 0.16); ped.closePath();
    const pedM = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 1.2, bevelEnabled: false }), mat);
    pedM.rotation.y = Math.PI / 2; pedM.position.set(fx - 0.3, hN + 4, 0); G.add(pedM);
    // portada oscura (puerta)
    const door = new THREE.Mesh(new THREE.PlaneGeometry(wid * 0.14, Math.min(6, hN * 0.6)), M.woodDark);
    door.rotation.y = Math.PI / 2; door.position.set(fx + 0.92, Math.min(6, hN * 0.6) / 2, 0); G.add(door);
    if (L.hoy) porticoHoy(G, L, fx, wid, hN, mat);
    // torres
    const tw = L.unaTorre ? Math.max(3.5, wid * 0.32) : wid * 0.27;
    const tPos = L.unaTorre ? [[fx - tw / 2, -wid / 2 + tw / 2]] : [[fx - tw / 2 + 0.6, -wid / 2 + tw / 2], [fx - tw / 2 + 0.6, wid / 2 - tw / 2]];
    for (const [tx, tz] of tPos) {
      if (L.enObra) {
        // 1810: torres empezadas en 1809, apenas sobre la nave (S22, S23)
        const tb = hN + 3.5;
        const t = new THREE.Mesh(new THREE.BoxGeometry(tw, tb, tw), mat);
        t.position.set(tx, tb / 2, tz); t.castShadow = true; worldUV(t.geometry, tw, tb, tw, 3, 3); add(G, t, { solid: true });
        addScaffold(G, tx, tz, tw + 2.4, tw + 2.4, tb + 4);
        continue;
      }
      const tb = L.torres * 0.62;
      const t = new THREE.Mesh(new THREE.BoxGeometry(tw, tb, tw), mat);
      t.position.set(tx, tb / 2, tz); t.castShadow = true; worldUV(t.geometry, tw, tb, tw, 3, 3); add(G, t, { solid: true });
      const bel = new THREE.Mesh(new THREE.CylinderGeometry(tw * 0.42, tw * 0.48, L.torres * 0.22, 8), mat);
      bel.position.set(tx, tb + L.torres * 0.11, tz); bel.castShadow = true; G.add(bel);
      for (let k = 0; k < 4; k++) {
        const op = new THREE.Mesh(new THREE.PlaneGeometry(tw * 0.25, L.torres * 0.12), M.dark);
        const a = k * Math.PI / 2; op.position.set(tx + Math.cos(a) * tw * 0.47, tb + L.torres * 0.11, tz + Math.sin(a) * tw * 0.47);
        op.rotation.y = -a + Math.PI / 2; G.add(op);
      }
      const cup = new THREE.Mesh(new THREE.SphereGeometry(tw * 0.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      cup.position.set(tx, tb + L.torres * 0.22, tz); cup.castShadow = true; G.add(cup);
      addCross(G, tx, tb + L.torres * 0.22 + tw * 0.42, tz);
      if (L.hoy && tz < 0) {   // reloj en la torre norte (fotos S61)
        const rel = new THREE.Mesh(new THREE.CircleGeometry(tw * 0.22, 24), M.dark);
        rel.rotation.y = Math.PI / 2; rel.position.set(tx + tw / 2 + 0.03, tb - tw * 0.45, tz); G.add(rel);
      }
    }
    if (L.cupula > 0) {
      const r = wid * 0.27;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L.cupula * 0.35, 16), mat);
      drum.position.set(-len * 0.2, hN + L.cupula * 0.175, 0); drum.castShadow = true; G.add(drum);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.tile);
      dome.position.set(-len * 0.2, hN + L.cupula * 0.35, 0); dome.castShadow = true; G.add(dome);
      const lan = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 2.6, 8), mat); lan.position.set(-len * 0.2, hN + L.cupula * 0.35 + r, 0); G.add(lan);
      addCross(G, -len * 0.2, hN + L.cupula * 0.35 + r + 1.3, 0);
    }
    G.updateMatrixWorld(true);
    W.interactables.push({ id: L.id, pos: G.localToWorld(new THREE.Vector3(fx + 3, 1.5, 0)).clone(), radio: 8, etiqueta: () => tr('Ver: {n}', { n: tr(L.nombre) }), accion: () => ({ info: L }) });
    if (L.id === 'matriz' || L.id === 'catedral_hoy') {
      const xa = CUADRICULA.xTransversal(3) + 5, xb2 = CUADRICULA.xTransversal(2) - 5;
      W.exclusion.push([xa, CUADRICULA.zLongitudinal(-1) + 5, xb2, CUADRICULA.zLongitudinal(0) - 5]);
    }
  }

  // Frente de hoy de la Catedral (fotos S61): cuerpo bajo de ancho completo con tres arcos entre pares de
  // columnas, escalinata, cuerpo alto con óculo y frontón con estatuas (bultos). Proporciones: A OJO.
  function porticoHoy(G, L, fx, wid, hN, mat) {
    const hP = hN + 1.5, wC = wid * 0.62, x0 = fx + 1.2;
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.6, hP, wid * 0.98), mat); cuerpo.position.set(x0 + 0.2, hP / 2, 0); cuerpo.castShadow = true; add(G, cuerpo, { solid: true });
    for (let i = -1; i <= 1; i++) {
      const zz = i * wC / 3, ar = new THREE.Shape(), aw = wC / 3 * 0.48, ah = hP * 0.62;
      ar.moveTo(-aw / 2, 0); ar.lineTo(aw / 2, 0); ar.lineTo(aw / 2, ah - aw / 2); ar.absarc(0, ah - aw / 2, aw / 2, 0, Math.PI, false); ar.lineTo(-aw / 2, 0);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(ar, 12), M.dark); m.rotation.y = Math.PI / 2; m.position.set(x0 + 1.02, 0.6, zz); G.add(m);
    }
    for (const zz of [-wC / 2, -wC / 6, wC / 6, wC / 2]) for (const dz of [-0.55, 0.55]) {   // pares de columnas
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, hP - 1.2, 12), mat); c.position.set(x0 + 1.4, 0.6 + (hP - 1.2) / 2, zz + dz); c.castShadow = true; G.add(c);
    }
    const ent = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, wC + 2.4), mat); ent.position.set(x0 + 1.4, hP - 0.15, 0); G.add(ent);   // entablamento
    for (let k = 0; k < 4; k++) { const e = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, wC + 1), mat); e.position.set(x0 + 2.4 + k * 0.4, 0.075 + k * 0.15, 0); e.receiveShadow = true; G.add(e); }   // escalinata
    const alto = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6, wC), mat); alto.position.set(x0 + 0.5, hP + 3, 0); alto.castShadow = true; add(G, alto, { solid: true });
    const oc = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), M.dark); oc.rotation.y = Math.PI / 2; oc.position.set(x0 + 1.23, hP + 3, 0); G.add(oc);
    const fr = new THREE.Shape(); fr.moveTo(-wC / 2 - 0.4, 0); fr.lineTo(wC / 2 + 0.4, 0); fr.lineTo(0, 3.2); fr.closePath();
    const frM = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: 1.4, bevelEnabled: false }), mat); frM.rotation.y = Math.PI / 2; frM.position.set(x0 - 0.2, hP + 6, 0); frM.castShadow = true; G.add(frM);
    for (const zz of [-wC / 2, 0, wC / 2]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.8, 8), mat); st.position.set(x0 + 0.6, hP + 6 + (zz ? 0.9 : 4.1), zz); G.add(st); }
  }

  function buildCabildo(g, L) {
    const [x, z] = L.pos; const w = L.ancho, d = L.fondo, h = L.enObra ? 6.5 : 13;
    const mat = pbr('pared', { color: L.hoy ? 0xc9c5bc : 0xece4d2 });
    const fac = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, map: L.hoy ? TX.cabildoHoyTexture() : TX.cabildoTexture() });
    const t = 9;
    for (const [bx, bz, bw, bd, front] of [
      [x - w / 2 + t / 2, z, t, d, true], [x + w / 2 - t / 2, z, t, d], [x, z - d / 2 + t / 2, w - 2 * t, t], [x, z + d / 2 - t / 2, w - 2 * t, t],
    ]) {
      const mats = front ? [mat, fac, M.azotea, M.azotea, mat, mat] : [mat, mat, M.azotea, M.azotea, mat, mat];
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, h, bd), mats);
      m.position.set(bx, h / 2, bz); m.castShadow = m.receiveShadow = true; worldUV(m.geometry, bw, h, bd, 3, 3, front ? 'nx' : null);
      add(g, m, { solid: true });
    }
    if (L.enObra) {
      // 1810: obra sin coronamiento (cornisa, pretil y frontón son de 1867-69, S21)
      addScaffold(g, x - w / 2 - 1.5, z, 3, d * 0.7, h + 2);
      addScaffold(g, x + 6, z - d / 2 - 1.5, w * 0.6, 3, h + 2);
      W.interactables.push({ id: L.id, pos: new THREE.Vector3(x - w / 2 - 4, 1.5, z), radio: 10, etiqueta: () => tr('Ver: {n}', { n: tr(L.nombre) }), accion: () => ({ info: L }) });
      return;
    }
    if (L.hoy) { cabildoHoy(g, L, x, z, w, d, h, mat); return; }
    // frontis central y torre del reloj (simplificado; CONJETURAL en detalle)
    const fr = new THREE.Shape(); fr.moveTo(-6, 0); fr.lineTo(6, 0); fr.lineTo(0, 2.6); fr.closePath();
    const frM = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: 1.2, bevelEnabled: false }), mat);
    frM.rotation.y = -Math.PI / 2; frM.position.set(x - w / 2 - 0.2, h, z); g.add(frM);
    const tw = new THREE.Mesh(new THREE.BoxGeometry(4, 5, 4), mat); tw.position.set(x - w / 2 + 4, h + 2.5, z); tw.castShadow = true; g.add(tw);
    const tc = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.tile); tc.position.set(x - w / 2 + 4, h + 5, z); g.add(tc);
    W.interactables.push({ id: L.id, pos: new THREE.Vector3(x - w / 2 - 3, 1.5, z), radio: 10, etiqueta: () => tr('Ver: {n}', { n: tr(L.nombre) }), accion: () => ({ info: L }) });
  }

  // Cabildo de hoy (S63, fotos S61): cornisa y pretil (1867-69) en todo el contorno, cuerpo central saliente
  // con pilastras y frontón triangular con su grupo escultórico (un bulto), balcón corrido de hierro en la
  // planta alta y puerta en arco al centro. Sin torre. Proporciones A OJO.
  function cabildoHoy(g, L, x, z, w, d, h, mat) {
    const xf = x - w / 2;                                  // la fachada mira al oeste, a la plaza
    for (const [bx, bz, bw, bd] of [[xf, z, 0.8, d + 0.8], [x + w / 2, z, 0.8, d + 0.8], [x, z - d / 2, w, 0.8], [x, z + d / 2, w, 0.8]]) {
      g.add(box(bw + 0.3, 0.7, bd + 0.3, mat, bx, h - 0.1, bz));            // cornisa
      g.add(box(bw * 0.5 + 0.1, 1.1, bd * (bw > 1 ? 0.5 : 1), mat, bx, h + 0.6, bz));   // pretil
    }
    const cw = 14;                                         // cuerpo central
    add(g, box(1.2, h, cw, mat, xf - 0.6, 0, z), { solid: true });
    for (const zz of [-cw / 2 + 0.6, -cw / 6, cw / 6, cw / 2 - 0.6]) g.add(box(0.5, h - 0.8, 0.8, mat, xf - 1.35, 0, z + zz));   // pilastras
    g.add(box(1.6, 0.8, cw + 0.6, mat, xf - 0.8, h - 0.2, z));
    const fr = new THREE.Shape(); fr.moveTo(-cw / 2 - 0.3, 0); fr.lineTo(cw / 2 + 0.3, 0); fr.lineTo(0, 3.4); fr.closePath();
    const frM = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: 1.6, bevelEnabled: false }), mat);
    frM.rotation.y = -Math.PI / 2; frM.position.set(xf - 1.6 + 1.6, h + 0.6, z); frM.castShadow = true; g.add(frM);
    const grupo = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat); grupo.scale.set(0.5, 0.9, 2.2); grupo.position.set(xf - 1.2, h + 1.8, z); g.add(grupo);
    const arco = new THREE.Shape(); arco.moveTo(-1.4, 0); arco.lineTo(1.4, 0); arco.lineTo(1.4, 3.4); arco.absarc(0, 3.4, 1.4, 0, Math.PI, false); arco.lineTo(-1.4, 0);
    const pu = new THREE.Mesh(new THREE.ShapeGeometry(arco, 12), M.woodDark); pu.rotation.y = -Math.PI / 2; pu.position.set(xf - 1.25, 0.05, z); g.add(pu);
    // balcón corrido de la planta alta (losa y baranda de hierro)
    const hierro = new THREE.MeshLambertMaterial({ userData: { tipo: 'tinta' }, color: 0x2a2a2a });
    g.add(box(0.9, 0.18, d - 4, mat, xf - 1.6, h / 2 + 0.3, z));
    { const bg = []; const largo = d - 4;
      for (const y of [h / 2 + 0.42, h / 2 + 1.42]) { const q = new THREE.BoxGeometry(0.06, 0.06, largo); q.translate(xf - 2.0, y, z); bg.push(q); }
      for (let k = 0; k <= largo / 0.22; k++) { const q = new THREE.BoxGeometry(0.03, 1.0, 0.03); q.translate(xf - 2.0, h / 2 + 0.92, z - largo / 2 + k * 0.22); bg.push(q); }
      g.add(new THREE.Mesh(mergeGeometries(bg), hierro)); }
    W.interactables.push({ id: L.id, pos: new THREE.Vector3(xf - 4, 1.5, z), radio: 10, etiqueta: () => tr('Ver: {n}', { n: tr(L.nombre) }), accion: () => ({ info: L }) });
  }

  // Andamio de madera (postes, travesaños y tablones), para obras en curso hacia 1810
  function addScaffold(parent, cx0, cz0, w, d, h) {
    const posts = [];
    const nx = Math.max(2, Math.round(w / 3)), nz = Math.max(2, Math.round(d / 3));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      if (i > 0 && i < nx && j > 0 && j < nz) continue;
      posts.push([cx0 - w / 2 + (w * i) / nx, cz0 - d / 2 + (d * j) / nz]);
    }
    for (const [px, pz] of posts) parent.add(box(0.16, h, 0.16, M.wood, px, 0, pz));
    for (let y = 2; y < h; y += 2.2) {
      parent.add(box(w, 0.1, 0.12, M.wood, cx0, y, cz0 - d / 2));
      parent.add(box(w, 0.1, 0.12, M.wood, cx0, y, cz0 + d / 2));
      parent.add(box(0.12, 0.1, d, M.wood, cx0 - w / 2, y, cz0));
      parent.add(box(0.12, 0.1, d, M.wood, cx0 + w / 2, y, cz0));
    }
  }

  // Casa de Gobierno (El Fuerte): cuerpo bajo de piedra con patio y techo de teja,
  // eje N-S girado; anexo de dos plantas (1808) en la mitad oeste del frente norte (S24).
  function buildCasaGobierno(g, L) {
    const [x, z] = L.pos, [w, d] = L.tam, h = L.altura, t = 9;
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = -(L.rot || 0); g.add(G);
    const mat = pbr('pared', { color: 0xe6dccb });
    const f2 = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, map: TX.facade2Texture(51), color: 0xeee6d6 });
    const alas = [
      [0, d / 2 - t / 2, w, t], [-w / 2 + t / 2, 0, t, d - 2 * t], [w / 2 - t / 2, 0, t, d - 2 * t], [w / 4, -d / 2 + t / 2, w / 2, t],
    ];
    for (const [bx, bz, bw, bd] of alas) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, h, bd), mat);
      m.position.set(bx, h / 2, bz); m.castShadow = m.receiveShadow = true; worldUV(m.geometry, bw, h, bd, 3, 3);
      add(G, m, { solid: true });
      const roof = gableRoof(bw, bd, 2.2, bw >= bd ? 'x' : 'z'); roof.position.set(bx, h, bz); G.add(roof);
    }
    // anexo de 1808 (dos plantas, azotea)
    const ah = 9;
    const an = new THREE.Mesh(new THREE.BoxGeometry(w / 2, ah, t + 2), [f2, f2, M.azotea, M.azotea, f2, f2]);
    an.position.set(-w / 4, ah / 2, -d / 2 + t / 2); an.castShadow = an.receiveShadow = true; worldUV(an.geometry, w / 2, ah, t + 2, 6, 9);
    add(G, an, { solid: true });
    // portada al norte
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6), M.woodDark);
    door.rotation.y = Math.PI; door.position.set(w / 4, 1.8, -d / 2 - 0.05); G.add(door);
    add(G, flat([[-w / 2 + t, -d / 2 + t], [w / 2 - t, -d / 2 + t], [w / 2 - t, d / 2 - t], [-w / 2 + t, d / 2 - t]], 0.05, M.earth), { walk: true });
    G.updateMatrixWorld(true);
    W.interactables.push({ id: L.id, pos: G.localToWorld(new THREE.Vector3(w / 4, 1.5, -d / 2 - 4)).clone(), radio: 9, etiqueta: () => tr('Ver: {n}', { n: tr(L.nombre) }), accion: () => ({ info: L }) });
  }

  // Galpón con techo a dos aguas (Casa de Comedias: "techo de tablillas", S25)
  function buildGalpon(g, L) {
    const [x, z] = L.pos, [w, d] = L.tam, h = L.altura;
    const mat = pbr('pared', { color: 0xe9e1d0 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; worldUV(m.geometry, w, h, d, 3, 3);
    add(g, m, { solid: true });
    const shingle = pbr('madera', { color: 0x5c4834, side: THREE.DoubleSide });
    const roof = gableRoof(w, d, d * 0.3, 'x', shingle); roof.position.set(x, h, z); g.add(roof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.8), M.woodDark);
    door.rotation.y = 0; door.position.set(x, 1.9, z + d / 2 + 0.05); g.add(door);
    W.interactables.push({ id: L.id, pos: new THREE.Vector3(x, 1.5, z + d / 2 + 4), radio: 9, etiqueta: () => tr('Ver: {n}', { n: tr(L.nombre) }), accion: () => ({ info: L }) });
  }

  // =====================================================================
  function buildCiudad() {
    const T = TEJIDO;
    const g = group('tejido', T.certeza, {
      nombre: 'Casas (tejido urbano)', certeza: T.certeza, fuentes: T.fuentes, descripcion: T.nota,
      fechas: 'Representación genérica c. 1810.',
    });
    const r = rng(T.semilla);
    const qbWall = new QuadBuilder(), FB = { wall: qbWall, door: new QuadBuilder(), shut: new QuadBuilder(), iron: new QuadBuilder(), trim: new QuadBuilder(), aberturas: [] };
    const qb1 = new QuadBuilder(), qb2 = new QuadBuilder(), qbRoof = new QuadBuilder(), qbTile = new QuadBuilder(), qbPlain = new QuadBuilder(), qbGarden = new QuadBuilder();
    // Mallas por zonas de 190 m: lo que queda fuera de la vista no se dibuja (idea de src/trozos.js del
    // visor de Buenos Aires, S33). Cada zona junta sus casas en una malla por material.
    const CEL = 190, celdas = new Map(), celdasC = new Map(), reempl = new Map();
    const celda = (x, z, mapa = celdas) => {
      const k = `${Math.floor(x / CEL)},${Math.floor(z / CEL)}`;
      if (!mapa.has(k)) mapa.set(k, { wall: new QuadBuilder(), door: new QuadBuilder(), shut: new QuadBuilder(), iron: new QuadBuilder(), trim: new QuadBuilder(), roof: new QuadBuilder(), tile: new QuadBuilder(), plain: new QuadBuilder(), aberturas: [] });
      return mapa.get(k);
    };
    // Manzanas con lo edificado del catastro de Capurro (S40, data/capurro.json): en esas no se generan casas.
    const CAP = new Map((extra.capurro?.manzanas || []).map((M) => [`${M.i},${M.k}`, M]));
    // opts (v0.9, Ciudad Nueva): quad = las cuatro esquinas [NO, NE, SE, SO] en metros (la lámina se lleva
    // a ese cuadrilátero, u al este y v al sur) y mapa = las celdas donde va (otro grupo de la línea de tiempo).
    function manzanaCapurro(M, bx0, bz0, bx1, bz1, opts = {}) {
      // Donde un lado de la manzana cae sobre una calle que el modelo no midió (el norte de la fila de
      // 25 de Agosto, el sur de la de Reconquista, el oeste de Guaraní), manda la forma del plano de
      // Capurro: se conserva el lado medido y el otro se pone según la proporción de la lámina.
      const CU = CUADRICULA, iM = M.i, kM = M.k;
      if (M.proporcion) {
        if (CU.zs[kM] === undefined) bz0 = bz1 - (bx1 - bx0) / M.proporcion;
        else if (CU.zs[kM + 1] === undefined) bz1 = bz0 + (bx1 - bx0) / M.proporcion;
        else if (iM + 1 >= CU.xs.length) bx0 = bx1 - (bz1 - bz0) * M.proporcion;
      }
      const Q = opts.quad;
      const aM = Q ? ([u, v]) => [0, 1].map((j) => (1 - u) * (1 - v) * Q[0][j] + u * (1 - v) * Q[1][j] + u * v * Q[2][j] + (1 - u) * v * Q[3][j])
        : ([u, v]) => [bx0 + u * (bx1 - bx0), bz0 + v * (bz1 - bz0)];
      const dentroSolido = (q, ext, hs) => pointInPoly(q, ext) && !hs.some((hh) => pointInPoly(q, hh));
      const piezas = [...M.casas.map((c) => ({ ...c, baja: false })), ...(M.bajas || []).map((c) => ({ ...c, baja: true }))];
      for (const c of piezas) {
        const ext = c.p.map(aM), hs = (c.h || []).map((hh) => hh.map(aM));
        if (ext.length < 3) continue;
        let cx = 0, cz = 0; for (const [x, z] of ext) { cx += x / ext.length; cz += z / ext.length; }
        if (!Q && !pointInPoly([cx, cz], poly)) continue;                    // fuera de las murallas de 1810
        if (!Q && !ext.every((q) => pointInPoly(q, dentroMuro))) continue;   // ni encima del muro de costa
        const xs = ext.map((q) => q[0]), zs = ext.map((q) => q[1]);
        const bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
        const area = (bb[2] - bb[0]) * (bb[3] - bb[1]) || 1;
        const pisa = W.exclusion.reduce((a, [e0, e1, e2, e3]) => a + Math.max(0, Math.min(bb[2], e2) - Math.max(bb[0], e0)) * Math.max(0, Math.min(bb[3], e3) - Math.max(bb[1], e1)), 0);
        if (pisa > area * 0.25) continue;                               // no pisar la Matriz, el Cabildo…
        // v0.12: las casas del catastro que estaban donde después se levantó el Solís o el Salvo se van en ese año
        const rep = (W.reemplazos || []).find((R) => bb[0] < R.caja[2] && bb[2] > R.caja[0] && bb[1] < R.caja[3] && bb[3] > R.caja[1] && (ext.some((q) => pointInPoly(q, R.poly)) || pointInPoly(R.centro, ext)));
        let mapa = opts.mapa || celdasC;
        if (rep) { const k = `${rep.id}|${mapa === celdasC ? 'c' : 'cn'}`; if (!reempl.has(k)) reempl.set(k, { R: rep, desde: mapa === celdasC ? null : 1867, mapa: new Map() }); mapa = reempl.get(k).mapa; }
        const Z = celda(cx, cz, mapa);
        const nearCenter = Math.hypot(cx + 247, cz + 47) < 260;
        // altura: SUPUESTO (Capurro no la da en el plano). Mismas proporciones que el resto del modelo.
        const two = !c.baja && r() < (nearCenter ? 0.1 : 0.04);
        const h = c.baja ? 3.4 + r() * 0.4 : two ? 8 + r() * 1.2 : 4.2 + r() * 0.9;
        const col = palette[Math.floor(r() * palette.length)].clone().multiplyScalar(0.94 + r() * 0.08);
        const anillos = [ext, ...hs];
        for (const ring of anillos) {
          for (let q = 0; q < ring.length; q++) {
            const a = ring[q], b = ring[(q + 1) % ring.length];
            const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
            const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
            let nx = uz, nz = -ux;
            const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
            if (dentroSolido([mx + nx * 0.3, mz + nz * 0.3], ext, hs)) { nx = -nx; nz = -nz; }
            const off = r();
            Z.wall.quad([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], [[off, 0], [off + L / 3, 0], [off + L / 3, 1], [off, 1]], col, [nx, 0, nz]);
            if (ring !== ext) continue;
            // pretil de la azotea
            const ph = 0.55, ix = -nx * 0.25, iz = -nz * 0.25;
            Z.plain.quad([[a[0], h, a[1]], [b[0], h, b[1]], [b[0], h + ph, b[1]], [a[0], h + ph, a[1]]], [[0, h], [L, h], [L, h + ph], [0, h + ph]], col, [nx, 0, nz]);
            Z.plain.quad([[a[0], h + ph, a[1]], [b[0], h + ph, b[1]], [b[0] + ix, h + ph, b[1] + iz], [a[0] + ix, h + ph, a[1] + iz]], [[0, 0], [L, 0], [L, 0.25], [0, 0.25]], col, [0, 1, 0]);
            // fachada: el lado que da a la calle (los dos extremos sobre el borde de la manzana)
            const borde = Q ? (q2) => Math.min(...Q.map((A, j) => distSeg(q2, A, Q[(j + 1) % 4])))
              : (q2) => Math.min(Math.abs(q2[0] - bx0), Math.abs(q2[0] - bx1), Math.abs(q2[1] - bz0), Math.abs(q2[1] - bz1));
            const haciaCalle = Q ? !pointInPoly([mx + nx * 3, mz + nz * 3], Q)
              : Math.abs(mx + nx * 3 - (bx0 + bx1) / 2) > (bx1 - bx0) / 2 || Math.abs(mz + nz * 3 - (bz0 + bz1) / 2) > (bz1 - bz0) / 2;
            if (!c.baja && L > 3.5 && borde(a) < 2 && borde(b) < 2 && haciaCalle) fachada(Z, a, [ux, uz], [nx, nz], L, h, two, r, col, true);
          }
        }
        // azotea: el polígono con sus patios, en triángulos
        const v2 = (q) => new THREE.Vector2(q[0], q[1]);
        const contorno = ext.map(v2), agujeros = hs.map((hh) => hh.map(v2));
        const todos = [...ext, ...hs.flat()];
        const rc = new THREE.Color(0xffffff).multiplyScalar(0.85 + r() * 0.2);
        for (const [i0, i1, i2] of THREE.ShapeUtils.triangulateShape(contorno, agujeros)) {
          const t = [todos[i0], todos[i1], todos[i2]];
          Z.roof.tri(t.map((q) => [q[0], h, q[1]]), t.map((q) => [q[0], q[1]]), rc, [0, 1, 0]);
        }
      }
    }
    const palette = T.coloresCal.map((c) => new THREE.Color(c));
    const roofCol = new THREE.Color(0xffffff);
    const poly = W.intramuros;
    const shrink = offsetInside(poly, 8);
    const dentroMuro = offsetInside(poly, MURALLAS.costa.ancho + 1);   // las casas de Capurro, del lado de adentro del muro
    const inside = (x, z) => pointInPoly([x, z], shrink);
    const excluded = (x0, z0, x1, z1) => W.exclusion.some(([a, b, c, d]) => x1 > a && x0 < c && z1 > b && z0 < d);
    const P = CUADRICULA.paso, hw = CUADRICULA.anchoCalle / 2;
    const VARA = 0.859; // vara castellana en metros

    const house = (x0, z0, x1, z1, front, density) => {
      if (r() > density) return;
      if (!inside(x0, z0) || !inside(x1, z1) || !inside(x0, z1) || !inside(x1, z0)) return;
      if (excluded(x0, z0, x1, z1)) return;
      const Z = celda((x0 + x1) / 2, (z0 + z1) / 2);
      const qbWall = Z.wall, FB = Z, qbRoof = Z.roof, qbTile = Z.tile, qbPlain = Z.plain;
      const nearCenter = Math.hypot((x0 + x1) / 2 + 247, (z0 + z1) / 2 + 47) < 260;
      // De María: hacia 1800 ~300 casas de azotea de un piso y ~60 "de alto" (S31): 5-8 % de dos plantas
      const two = r() < (nearCenter ? 0.1 : 0.03);
      const h = two ? 8 + r() * 1.2 : 4.2 + r() * 0.9;
      const col = palette[Math.floor(r() * palette.length)].clone().multiplyScalar(0.94 + r() * 0.08);
      const walls = [[[x0, z0], [x0, z1], [-1, 0, 0]], [[x0, z1], [x1, z1], [0, 0, 1]], [[x1, z1], [x1, z0], [1, 0, 0]], [[x1, z0], [x0, z0], [0, 0, -1]]];
      for (const [[ax, az], [bx, bz], n] of walls) {
        const L = Math.hypot(bx - ax, bz - az);
        const off = r();
        qbWall.quad([[ax, 0, az], [bx, 0, bz], [bx, h, bz], [ax, h, az]], [[off, 0], [off + L / 3, 0], [off + L / 3, 1], [off, 1]], col, n);
      }
      // azotea mayoritaria en el centro, teja en el Bajo y el oeste (S31, S27; proporción estimada)
      const tile = !two && r() < (nearCenter ? 0.35 : 0.75);
      // fachada principal hacia la calle, con puerta, ventanas con reja, cornisa y caños
      const F = { n: [[x0, z0], [1, 0], [0, -1], x1 - x0], s: [[x1, z1], [-1, 0], [0, 1], x1 - x0], w: [[x0, z1], [0, -1], [-1, 0], z1 - z0], e: [[x1, z0], [0, 1], [1, 0], z1 - z0] }[front];
      if (F) fachada(FB, F[0], F[1], F[2], F[3], h, two, r, col, !tile);
      if (tile) {
        const rh = 1.6 + r() * 0.6;
        const alongX = (x1 - x0) >= (z1 - z0);
        if (alongX) {
          const zm = (z0 + z1) / 2;
          qbTile.quad([[x0, h, z0], [x1, h, z0], [x1, h + rh, zm], [x0, h + rh, zm]], [[0, 0], [x1 - x0, 0], [x1 - x0, zm - z0], [0, zm - z0]], roofCol, [0, 1, -1]);
          qbTile.quad([[x0, h, z1], [x1, h, z1], [x1, h + rh, zm], [x0, h + rh, zm]], [[0, 0], [x1 - x0, 0], [x1 - x0, z1 - zm], [0, z1 - zm]], roofCol, [0, 1, 1]);
          qbPlain.tri([[x0, h, z0], [x0, h, z1], [x0, h + rh, zm]], [[0, 0], [1, 0], [0.5, 0.4]], col, [-1, 0, 0]);
          qbPlain.tri([[x1, h, z0], [x1, h, z1], [x1, h + rh, zm]], [[0, 0], [1, 0], [0.5, 0.4]], col, [1, 0, 0]);
        } else {
          const xm = (x0 + x1) / 2;
          qbTile.quad([[x0, h, z0], [x0, h, z1], [xm, h + rh, z1], [xm, h + rh, z0]], [[0, 0], [z1 - z0, 0], [z1 - z0, xm - x0], [0, xm - x0]], roofCol, [-1, 1, 0]);
          qbTile.quad([[x1, h, z0], [x1, h, z1], [xm, h + rh, z1], [xm, h + rh, z0]], [[0, 0], [z1 - z0, 0], [z1 - z0, x1 - xm], [0, x1 - xm]], roofCol, [1, 1, 0]);
          qbPlain.tri([[x0, h, z0], [x1, h, z0], [xm, h + rh, z0]], [[0, 0], [1, 0], [0.5, 0.4]], col, [0, 0, -1]);
          qbPlain.tri([[x0, h, z1], [x1, h, z1], [xm, h + rh, z1]], [[0, 0], [1, 0], [0.5, 0.4]], col, [0, 0, 1]);
        }
      } else {
        const rc = new THREE.Color(0xffffff).multiplyScalar(0.85 + r() * 0.2);
        qbRoof.quad([[x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0]], [[x0, z0], [x0, z1], [x1, z1], [x1, z0]], rc, [0, 1, 0]);
        // pretil
        const ph = 0.55;
        for (const [[ax, az], [bx, bz], n] of walls) {
          const ix = n[0] * -0.25, iz = n[2] * -0.25;
          const Lp = Math.hypot(bx - ax, bz - az);
          qbPlain.quad([[ax, h, az], [bx, h, bz], [bx, h + ph, bz], [ax, h + ph, az]], [[0, h], [Lp, h], [Lp, h + ph], [0, h + ph]], col, n);
          qbPlain.quad([[ax + ix, h, az + iz], [bx + ix, h, bz + iz], [bx + ix, h + ph, bz + iz], [ax + ix, h + ph, az + iz]], [[0, h], [Lp, h], [Lp, h + ph], [0, h + ph]], col, [-n[0], 0, -n[2]]);
          qbPlain.quad([[ax, h + ph, az], [bx, h + ph, bz], [bx + ix, h + ph, bz + iz], [ax + ix, h + ph, az + iz]], [[0, 0], [Lp, 0], [Lp, 0.25], [0, 0.25]], col, [0, 1, 0]);
        }
      }
    };

    const T0 = CUADRICULA.transversales.length;
    for (let i = 0; i < T0; i++) {
      for (let k = -5; k <= 3; k++) {
        const bx1 = CUADRICULA.xTransversal(i) - hw, bx0 = CUADRICULA.xTransversal(i + 1) + hw;
        const bz0 = CUADRICULA.zLongitudinal(k) + hw, bz1 = CUADRICULA.zLongitudinal(k + 1) - hw;
        const cxb = (bx0 + bx1) / 2, czb = (bz0 + bz1) / 2;
        if (CAP.has(`${i},${k}`)) { manzanaCapurro(CAP.get(`${i},${k}`), bx0, bz0, bx1, bz1); continue; }
        const xFactor = THREE.MathUtils.clamp((cxb + 1150) / 700, 0, 1);
        let density = 0.5 + 0.42 * xFactor;
        if (Math.hypot(cxb + 247, czb + 47) < 230) density = 0.97;
        // "El Bajo" (al sur de San Sebastián / Buenos Aires): poco edificado hacia 1810
        if (czb > CUADRICULA.zLongitudinal(1)) density *= 0.5;
        // con el plano de Reyes de 1829 (S43): lo edificado medido en cada manzana
        const dR = T.densidadReyes?.[`${i},${k}`];
        if (dR != null) density = Math.min(1, 0.2 + 0.85 * dR);
        // huerta / patio interior
        const corners = [[bx0, bz0], [bx1, bz0], [bx1, bz1], [bx0, bz1]];
        const nIn = corners.filter(([a, b]) => inside(a, b)).length;
        if (nIn >= 3 && !excluded(bx0 + 10, bz0 + 10, bx1 - 10, bz1 - 10)) {
          (W.patios ||= []).push({ x0: bx0, z0: bz0, x1: bx1, z1: bz1, densidad: density });
          const gc = new THREE.Color(0xffffff).multiplyScalar(0.85 + r() * 0.2);
          qbGarden.quad([[bx0 + 6, 0.2, bz0 + 6], [bx0 + 6, 0.2, bz1 - 6], [bx1 - 6, 0.2, bz1 - 6], [bx1 - 6, 0.2, bz0 + 6]], [[bx0, bz0], [bx0, bz1], [bx1, bz1], [bx1, bz0]].map(([a, b]) => [a / 10, b / 10]), gc, [0, 1, 0]);
        }
        // Lotes (v0.6): la manzana se parte en solares que van desde la calle hacia adentro, por las
        // diagonales (cada punto pertenece a la calle más cercana), como en el catastro de Capurro (S40).
        // Esquinas: un solar cuadrado. En cada solar, la casa de patio de la época: crujía a la calle,
        // un ala sobre una medianera y, a veces, una crujía al fondo que cierra el patio (S27, S31).
        // Anchos en múltiplos de 5 varas; fondos y alas medidos a ojo sobre Capurro. Todo: SUPUESTO.
        const bw = bx1 - bx0, bh = bz1 - bz0;
        const rect = (lado, s0, s1, t0, t1) => {
          if (lado === 'n') return [s0, bz0 + t0, s1, bz0 + t1];
          if (lado === 's') return [s0, bz1 - t1, s1, bz1 - t0];
          if (lado === 'w') return [bx0 + t0, s0, bx0 + t1, s1];
          return [bx1 - t1, s0, bx1 - t0, s1];
        };
        const pieza = (lado, s0, s1, t0, t1, frente) => {
          const [x0, z0, x1, z1] = rect(lado, s0, s1, t0, t1);
          if (x1 - x0 > 1.5 && z1 - z0 > 1.5) house(x0, z0, x1, z1, frente ? lado : null, 1);
        };
        const solar = (lado, s0, s1, D) => {
          if (r() > density) return;                          // solar baldío, huerta o corral
          const w = s1 - s0, f = Math.min(D, 6 + r() * 2.5);  // crujía a la calle
          pieza(lado, s0, s1, 0, f, true);
          if (D - f < 5 || w < 6.5) { if (D - f >= 5 && r() < 0.5) pieza(lado, s0, s1, D - 4.5, D, false); return; }
          const ala = 3.6 + r() * 1.4, fondo = f + (D - f) * (0.55 + r() * 0.45);
          const izq = r() < 0.5;
          pieza(lado, izq ? s0 : s1 - ala, izq ? s0 + ala : s1, f, fondo, false);
          if (r() < 0.45 && fondo - f > 9) pieza(lado, izq ? s0 + ala : s0, izq ? s1 : s1 - ala, fondo - 4.5, fondo, false);
        };
        const C = Math.min(20, bw / 3, bh / 3);               // solar de esquina
        const hilera = (lado, a0, a1, Dmax) => {
          let s0 = a0;
          while (a1 - s0 > 6) {
            let w = VARA * 5 * (2 + Math.floor(r() * 3));
            if (a1 - (s0 + w) < 6) w = a1 - s0;
            const s1 = s0 + w;
            // por las diagonales: el fondo no pasa la línea que va de la esquina al centro
            const D = Math.min(Dmax, s0 - a0 + C, a1 - s1 + C);
            solar(lado, s0, s1, D);
            s0 = s1;
          }
        };
        hilera('n', bx0 + C, bx1 - C, bh / 2); hilera('s', bx0 + C, bx1 - C, bh / 2);
        hilera('w', bz0 + C, bz1 - C, bw / 2); hilera('e', bz0 + C, bz1 - C, bw / 2);
        // esquinas: casa en L sobre las dos calles
        for (const [lx, lz] of [['w', 'n'], ['e', 'n'], ['w', 's'], ['e', 's']]) {
          if (r() > Math.min(1, density + 0.15)) continue;    // la esquina se edificaba primero
          const f = 6.5 + r() * 2;
          const sx = lx === 'w' ? [bx0, bx0 + C] : [bx1 - C, bx1];
          pieza(lz, sx[0], sx[1], 0, f, true);
          const sz = lz === 'n' ? [bz0 + f, bz0 + C] : [bz1 - C, bz1 - f];
          pieza(lx, sz[0], sz[1], 0, f, true);
        }
      }
    }
    const f1 = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, map: TX.facadeTexture(5), vertexColors: true, side: THREE.DoubleSide });
    const f2 = new THREE.MeshLambertMaterial({ userData: { tipo: 'pintado' }, map: TX.facade2Texture(6), vertexColors: true, side: THREE.DoubleSide });
    const plain = pbr('pared', { vertexColors: true, side: THREE.DoubleSide });
    const roofM = pbr('azotea', { vertexColors: true, side: THREE.DoubleSide });
    const gardenM = pbr('pasto', { vertexColors: true, repeat: 4 });
    const wallM = pbr('pared', { vertexColors: true, side: THREE.DoubleSide });
    const doorM = ink('madera', { map: TX.doorTexture(), vertexColors: true });
    const shutM = ink('madera', { map: TX.shutterTexture(), vertexColors: true });
    const ironTex = TX.ironBarsTexture(); ironTex.wrapS = THREE.RepeatWrapping; ironTex.repeat.set(1, 1);
    const ironM = ink('tinta', { map: ironTex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
    const trimM = pbr('pared', { vertexColors: true });
    const lista = [[qb1, f1, true], [qb2, f2, true], [qbGarden, gardenM, false, true]];
    const deCeldas = (mapa, grupo) => { for (const Z of mapa.values()) lista.push(...[[Z.wall, wallM, true], [Z.door, doorM, false], [Z.shut, shutM, false], [Z.iron, ironM, false], [Z.trim, trimM, false], [Z.roof, roofM, false], [Z.tile, M.tile, false], [Z.plain, plain, false]].map((e) => [...e, false, grupo])); };
    for (const { R, desde, mapa } of reempl.values()) {
      const gR = group(`antes_${R.id}`, 'aproximado', {
        id: `antes_${R.id}`, nombre: `Casas del catastro donde después estuvo el ${R.nombre}`, certeza: 'aproximado', fuentes: ['S40'], anios: [desde, R.desde],
        fechas: `Hasta ${R.desde}, cuando en ese terreno se levantó el ${R.nombre}.`,
        descripcion: `Lo que el catastro de Capurro (c. 1867) pinta como edificado en el terreno que después ocupó el ${R.nombre}. Se dibuja hasta ${R.desde}; cuándo se demolió cada casa no se sabe.`,
      });
      deCeldas(mapa, gR);
    }
    deCeldas(celdas, g);
    // v0.9: la Ciudad Nueva de 1867 (libros 5 a 8 de Capurro, data/capurro_cn.json, tools/capurro_cn.py):
    // manzanas fuera de las murallas, ubicadas con las calles de hoy. Aparecen en 1867 en la línea de tiempo.
    const celdasCN = new Map();
    for (const Mn of (extra.capurroCN?.manzanas || []).filter((m) => !m.revisar)) manzanaCapurro(Mn, 0, 0, 0, 0, { quad: Mn.esquinas, mapa: celdasCN });
    if (celdasCN.size) {
      const gN = group('ciudad_nueva', 'aproximado', {
        id: 'ciudad_nueva', nombre: 'Ciudad Nueva según el catastro de Capurro', certeza: 'aproximado', fuentes: ['S40', 'S34'], anios: [1867, null],
        fechas: 'Trazada desde 1829-1836 sobre el terreno de las murallas; catastro de c. 1865-1867.',
        descripcion: 'Las manzanas de la Ciudad Nueva, al este de la vieja, con lo edificado lote por lote según el catastro de Juan Capurro (libros 5 y 6, V Sección: al sur de 18 de Julio, de la Plaza Independencia hacia el este). Cada manzana se ubica con las calles de hoy, porque la cuadrícula de la Ciudad Nueva casi no cambió. Aparece en 1867, el año del catastro: no se sabe qué casa ya estaba antes. Las alturas y las fachadas son supuestas; las láminas dibujan los alzados de cada frente, que todavía no se leyeron.',
      });
      deCeldas(celdasCN, gN);
      // el suelo de cada manzana con media calle alrededor (8 m): la costa de 1810 del modelo es esquemática al
      // este de la Ciudadela y las manzanas del sur caerían al agua; en 1867 ya eran tierra (Capurro las dibuja)
      const qbP = new QuadBuilder(), bl = new THREE.Color(0xffffff);
      for (const Mn of extra.capurroCN.manzanas.filter((m) => !m.revisar)) {
        const Q = Mn.esquinas, cx = Q.reduce((a, q) => a + q[0], 0) / 4, cz = Q.reduce((a, q) => a + q[1], 0) / 4;
        const E = Q.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x + (x - cx) / d * 11.3, 0.04, z + (z - cz) / d * 11.3]; });
        qbP.quad(E, E.map(([x, , z]) => [x / 4, z / 4]), bl, [0, 1, 0]);
      }
      const pad = new THREE.Mesh(qbP.build(), M.earth); pad.receiveShadow = true; add(gN, pad, { walk: true });
    }
    if (celdasC.size) {
      const gC = group('capurro', 'aproximado', {
        nombre: 'Casas según el catastro de Capurro', certeza: 'aproximado', fuentes: ['S40'],
        fechas: 'Catastro de c. 1865-1867: lo edificado medio siglo después de 1810.',
        descripcion: 'En estas manzanas del sureste de la Ciudad Vieja, las casas no se generan: siguen lo que el catastro de Juan Capurro pinta como edificado, lote por lote, con sus patios. Es la ciudad de 1867, no la de 1810: muchas casas se levantaron o se reformaron después, pero los lotes suelen ser los coloniales. Las alturas y las fachadas son supuestas.',
      });
      deCeldas(celdasC, gC);
    }
    for (const [qb, mat, solid, walk, grupo = g] of lista) {
      if (!qb.pos.length) continue;
      const m = new THREE.Mesh(qb.build(), mat);
      m.castShadow = qb !== qbGarden; m.receiveShadow = true;
      add(grupo, m, { solid, walk });
      qb.mesh = m;
    }
    // puertas y postigos que se abren (main.js): cada uno sabe en qué malla está su hoja
    W.aberturas = [...[...celdas.values(), ...celdasCN.values(), ...celdasC.values()].flatMap((Z) => Z.aberturas), ...FB.aberturas].filter((a) => a.qb.mesh);
    W.stats = { triangulosCasas: [...celdas.values()].flatMap((Z) => Object.values(Z)).filter((q) => q.pos).reduce((a, q) => a + q.pos.length / 9, 0), zonas: celdas.size };
  }

  function buildBarcos() {
    const g = group('barcos', 'ambientacion', {
      nombre: 'Embarcaciones', certeza: 'ambientacion', fuentes: [],
      descripcion: 'Ambientación: dos fragatas y dos bergantines fondeados en la bahía, con las velas aferradas. Son los buques de vela de la época: hacia 1810 Montevideo era el apostadero de la Real Armada en el Río de la Plata. Las carabelas no corresponden: son de los siglos XV y XVI. Los barcos son genéricos (casco, arboladura y portas típicos de fines del siglo XVIII, con medidas aproximadas), no embarcaciones concretas. Llevan el pabellón de la Armada de 1785 en el asta de popa. No se muestran en 2026.',
      anios: [null, 2026],
    });
    const tablas = ink('madera', { color: 0xe2c9a0 });   // cubierta: tablas claras (en tinta, la madera se aguada según lo oscura)
    const franja = ink('madera', { color: 0xc9a45c });   // franja de las portas, ocre
    const cabo = new THREE.LineBasicMaterial({ color: 0x3a3029 });
    const cascoMat = M.woodDark.clone(); cascoMat.side = THREE.DoubleSide; const bordaMat = M.wood.clone(); bordaMat.side = THREE.DoubleSide;
    const Y = 2.43;   // cubierta, en coordenadas del barco (proa hacia +x)
    // tipo: eslora en cubierta, manga, palos [x, alto del palo macho, alto total], portas por banda
    const TIPOS = {
      fragata: { L: 32, B: 8.6, palos: [[9.5, 13, 27], [0, 15, 31], [-9, 11, 22]], portas: 13, bauprés: 13 },
      bergantin: { L: 24, B: 7, palos: [[6, 11, 22], [-3.5, 12, 24]], portas: 0, bordas: 6, bauprés: 10 },
    };
    const SHIPS = [[-620, -600, 'fragata', 1], [-280, -640, 'fragata', 1.05], [-900, -560, 'bergantin', 1], [-460, -720, 'bergantin', 1]];
    const r = rng(99);
    for (const [x, z, tipo, s] of SHIPS) {
      const T = TIPOS[tipo], L = T.L, B = T.B;
      const S = new THREE.Group(); S.position.set(x, -0.7, z); S.rotation.y = r() * Math.PI * 2; S.scale.setScalar(s); S.userData.entero = [0, 0]; g.add(S);   // entero: el relieve no lo deforma (flota)
      // media manga a lo largo de la eslora: popa de espejo, el ancho máximo hacia el medio, proa fina
      const media = (xx) => { const t = (xx + L / 2) / L; return B / 2 * (t < 0.45 ? 0.74 + 0.26 * Math.sin(t / 0.45 * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((t - 0.45) / 0.55 * Math.PI / 2)), 0.75)); };
      const NX = 28, NK = 7, yQuilla = -0.25;
      // casco: secciones en U, de la regala a la quilla
      {
        const pos = [], idx = [], fila = NK * 2 + 1;
        for (let i = 0; i <= NX; i++) {
          const xx = -L / 2 + (L * i) / NX, b = media(xx), yq = yQuilla + 0.5 * Math.pow((xx + L / 2) / L, 6);   // la quilla sube un poco en la proa
          for (let k = -NK; k <= NK; k++) {
            const a = (Math.abs(k) / NK) * Math.PI / 2, sg = Math.sign(k) || 1;
            pos.push(xx, Y + 0.02 - (Y + 0.02 - yq) * (1 - Math.cos(a)), sg * b * Math.pow(Math.max(0, Math.cos(a)), 0.45) * (k === 0 ? 0 : 1));
          }
        }
        for (let i = 0; i < NX; i++) for (let k = 0; k < fila - 1; k++) { const q = i * fila + k; idx.push(q, q + fila, q + 1, q + 1, q + fila, q + fila + 1); }
        // espejo de popa: abanico desde el centro de la primera sección
        const c0 = pos.length / 3; pos.push(-L / 2, (Y + yQuilla) / 2, 0);
        for (let k = 0; k < fila - 1; k++) idx.push(c0, k + 1, k);
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        const hull = new THREE.Mesh(geo, cascoMat); S.add(hull);
      }
      // contorno de la cubierta
      const borde = []; for (let i = 0; i <= NX; i++) { const xx = -L / 2 + (L * i) / NX; borde.push([xx, media(xx)]); }
      const contorno = [...borde, ...borde.slice().reverse().map(([a, b]) => [a, -b])];
      const losa = (desde, hasta, alto, y0) => {   // una cubierta (o el alcázar y el castillo, más altos), pisable
        const pts = contorno.filter(([a]) => a >= desde - 1e-6 && a <= hasta + 1e-6);
        const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
        const geo = new THREE.ExtrudeGeometry(sh, { depth: alto, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, y0 + alto, 0);
        const m = new THREE.Mesh(geo, tablas); add(S, m, { walk: true }); return m;
      };
      losa(-L / 2, L / 2, 0.12, Y - 0.1);
      const xAlc = -L / 2 + L * 0.24, xCas = L / 2 - L * 0.2;
      losa(-L / 2, xAlc, 0.45, Y);   // alcázar, a popa: un escalón de 45 cm
      losa(xCas, L / 2 - 0.6, 0.45, Y);   // castillo de proa
      // borda: una cinta que sigue el contorno, más alta en popa y en proa
      {
        const pos = [], idx = []; const alt = (xx) => (xx < xAlc || xx > xCas ? 1.45 : 1.0);
        const anillo = [...contorno, contorno[0]];
        for (let k = 0; k < anillo.length; k++) { const [a, b] = anillo[k]; pos.push(a, Y - 0.1, b, a, Y + alt(a), b); }
        for (let k = 0; k < anillo.length - 1; k++) { const q = k * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, bordaMat); add(S, m, { solid: true });
      }
      // franja ocre con las portas de la batería (fragata) o portas en la borda (bergantín)
      const enCasco = (xx, yy, sg, ancho, alto, mat, sal = 0.03) => {
        const b = media(xx), db = (media(xx + 0.3) - media(xx - 0.3)) / 0.6;
        const o = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, 0.06), mat);
        o.position.set(xx, yy, sg * (b * 0.985 + sal)); o.rotation.y = -sg * Math.atan(db); S.add(o); return o;
      };
      if (T.portas) {
        for (const sg of [-1, 1]) {
          for (let xx = -L / 2 + 1; xx < L / 2 - 3; xx += 0.9) enCasco(xx, 1.55, sg, 0.95, 0.75, franja, 0.0);
          for (let k = 0; k < T.portas; k++) { const xx = -L / 2 + 3 + k * ((L - 8) / (T.portas - 1)); enCasco(xx, 1.55, sg, 0.62, 0.55, M.iron, 0.05); }
        }
      } else {
        for (const sg of [-1, 1]) for (let k = 0; k < T.bordas; k++) { const xx = -L / 2 + 5 + k * ((L - 10) / (T.bordas - 1)); const b = media(xx); const o = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.08), M.iron); o.position.set(xx, Y + 0.5, sg * (b + 0.02)); S.add(o); }
      }
      // espejo de popa con su fila de ventanas, timón y asta con el pabellón
      for (let k = -2; k <= 2; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.55), M.sail); w.position.set(-L / 2 - 0.02, Y - 0.55, k * media(-L / 2) * 0.33); S.add(w); }
      const timon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.2, 0.25), M.woodDark); timon.position.set(-L / 2 - 0.25, 0.8, 0); S.add(timon);
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6, 6), M.wood); asta.position.set(-L / 2 - 0.4, Y + 3.4, 0); asta.rotation.z = 0.25; S.add(asta);
      const pab = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8, 8, 1), M.flag); pab.position.set(-L / 2 - 2.9, Y + 5.2, 0); pab.rotation.y = Math.PI; S.add(pab);   // el escudo, del lado del asta
      { const fp = pab.geometry.attributes.position, fb = fp.array.slice(); W.animators.push((dt, t) => { for (let q = 0; q < fp.count; q++) { const xx = fb[q * 3]; fp.array[q * 3 + 2] = Math.sin(t * 2.4 + xx * 1.3 + x) * 0.22 * (xx + 2.1) / 4.2; } fp.needsUpdate = true; }); }
      // arboladura: palo macho, cofa, mastelero y mastelerillo; vergas con las velas aferradas
      const lineas = [];
      const verga = (px, y, largo, gr = 0.12) => {
        const v = new THREE.Mesh(new THREE.CylinderGeometry(gr * 0.6, gr, largo, 6), M.wood); v.rotation.x = Math.PI / 2; v.position.set(px + 0.35, y, 0); S.add(v);
        const vela = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, largo * 0.86, 8), M.sail); vela.rotation.x = Math.PI / 2; vela.scale.set(1, 1, 1.25); vela.position.set(px + 0.4, y - 0.28, 0); S.add(vela);
        lineas.push([px + 0.35, y, -largo / 2], [px, y + 2.2, 0], [px + 0.35, y, largo / 2], [px, y + 2.2, 0]);   // amantes
      };
      T.palos.forEach(([px, hm, ht], n) => {
        const macho = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, hm, 8), M.wood); macho.position.set(px, Y + hm / 2, 0); add(S, macho, { solid: true });
        const cofa = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 2.6), M.wood); cofa.position.set(px, Y + hm, 0); S.add(cofa);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, (ht - hm) * 0.62, 7), M.wood); mast.position.set(px - 0.1, Y + hm + (ht - hm) * 0.31, 0); S.add(mast);
        const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, (ht - hm) * 0.45, 6), M.wood); mast2.position.set(px - 0.1, Y + hm + (ht - hm) * 0.78, 0); S.add(mast2);
        const ancho = B * (n === T.palos.length - 1 && tipo === 'fragata' ? 1.45 : 1.85);
        verga(px, Y + hm * 0.82, ancho, 0.2);                       // verga mayor (o de trinquete)
        verga(px - 0.1, Y + hm + (ht - hm) * 0.45, ancho * 0.72, 0.15);   // gavia
        verga(px - 0.1, Y + hm + (ht - hm) * 0.8, ancho * 0.48, 0.1);     // juanete
        // obenques: del calcés a las mesas de guarnición de cada banda
        for (const sg of [-1, 1]) for (let k = -2; k <= 2; k++) lineas.push([px, Y + hm, sg * 0.3], [px + k * 0.55 - 0.6, Y + 0.9, sg * (media(px + k * 0.55 - 0.6) + 0.35)]);
        for (const sg of [-1, 1]) for (let k = -1; k <= 1; k++) lineas.push([px - 0.1, Y + ht * 0.97, 0], [px - 0.1 + k * 0.4 - 0.5, Y + hm, sg * 1.2]);
      });
      // bergantín: botavara y cangrejo en el palo mayor, con la cangreja aferrada
      if (tipo === 'bergantin') {
        const [px, hm] = T.palos[1];
        const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 10, 6), M.wood); bot.rotation.z = Math.PI / 2; bot.position.set(px - 5.2, Y + 2.2, 0); S.add(bot);
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.5, 6), M.wood); can.rotation.z = Math.PI / 2 - 0.45; can.position.set(px - 3, Y + hm - 1.2, 0); S.add(can);
        const ve = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 9, 8), M.sail); ve.rotation.z = Math.PI / 2; ve.position.set(px - 5.2, Y + 2.55, 0); S.add(ve);
      }
      // bauprés y botalón, con los estayes de cada palo hacia proa
      const ang = 0.38, bl = T.bauprés;
      const bau = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.3, bl, 7), M.wood); bau.rotation.z = -Math.PI / 2 + ang; bau.position.set(L / 2 - 1 + Math.cos(ang) * bl / 2, Y + 0.6 + Math.sin(ang) * bl / 2, 0); S.add(bau);
      const punta = [L / 2 - 1 + Math.cos(ang) * bl, Y + 0.6 + Math.sin(ang) * bl, 0];
      const pal = T.palos;
      lineas.push([pal[0][0], Y + pal[0][1], 0], [punta[0] - 2, punta[1] - 0.8, 0], [pal[0][0] - 0.1, Y + pal[0][2] * 0.95, 0], punta);
      for (let k = 1; k < pal.length; k++) lineas.push([pal[k][0], Y + pal[k][1], 0], [pal[k - 1][0], Y + 1.2, 0], [pal[k][0] - 0.1, Y + pal[k][2] * 0.95, 0], [pal[k - 1][0] - 0.1, Y + pal[k - 1][1] + 1, 0]);
      lineas.push(punta, [L / 2 - 0.5, Y - 1.4, 0]);   // moco del bauprés
      // fondeado: el cable del ancla sale por el escobén y entra al agua
      lineas.push([L / 2 - 1.5, Y - 0.3, 1.2], [L / 2 + 9, -0.2, 3.5], [L / 2 - 1.5, Y - 0.3, -1.2], [L / 2 + 8, -0.2, -2.5]);
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lineas.flat(), 3));
      S.add(new THREE.LineSegments(lg, cabo));
      W.animators.push((dt, t) => { S.position.y = -0.7 + Math.sin(t * 0.8 + x) * 0.12; S.rotation.z = Math.sin(t * 0.6 + z) * 0.015; });
      W.barcos.push({ S, x, z, escala: s, tipo });
    }

    // Bote de remos para ir hasta los barcos (juego). Atado al final del Muelle Viejo, del lado de afuera.
    const mue = LUGARES.find((L) => L.id === 'muelle');
    if (mue) {
      const gb = group('bote', 'ambientacion', {
        id: 'bote', nombre: 'Bote de remos', certeza: 'ambientacion', fuentes: [], anios: mue.anios,
        descripcion: 'Ambientación y juego: un bote genérico para remar por la bahía y subir a los barcos fondeados. No es un dato histórico.',
      });
      const B = new THREE.Group();
      const casco = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 1.6), M.woodDark); casco.position.y = 0.35; B.add(casco);
      const proa = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.4, 4), M.woodDark); proa.rotation.z = -Math.PI / 2; proa.rotation.x = Math.PI / 4; proa.position.set(3, 0.4, 0); proa.scale.set(1, 1, 0.75); B.add(proa);
      const fondo = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 1.3), M.wood); fondo.position.y = 0.72; B.add(fondo);
      for (const bx of [-1, 0.6]) { const banco = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 1.5), M.wood); banco.position.set(bx, 0.9, 0); B.add(banco); }
      for (const o of [-1, 1]) { const remo = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3, 5), M.wood); remo.rotation.x = Math.PI / 2 - 0.5 * o; remo.rotation.z = 0.25; remo.position.set(0, 0.9, o * 1.2); B.add(remo); }
      B.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      const [x1, z1] = mue.hasta, casa = [x1 + mue.ancho / 2 + 2.2, z1 + 6];
      B.position.set(casa[0], -0.95, casa[1]); B.rotation.y = Math.PI / 2; gb.add(B);
      W.bote = { obj: B, casa, yaw: Math.PI / 2, muelle: [x1 + mue.ancho / 2 - 1.2, z1 + 6] };
      W.animators.push((dt, t) => { if (!W.bote.remando) B.position.y = -0.95 + Math.sin(t * 1.3) * 0.05; });
    }
  }

  // ---------------- utilidades locales ----------------
  function gableRoof(w, d, rh, axis, mat = M.tile) {
    // cumbrera paralela a x; con axis 'z' se gira el conjunto
    if (axis === 'z') {
      const r = gableRoof(d, w, rh, 'x', mat);
      const g = new THREE.Group(); r.rotation.y = Math.PI / 2; g.add(r); return g;
    }
    const qb = new QuadBuilder(); const c = new THREE.Color(0xffffff);
    const x0 = -w / 2 - 0.4, x1 = w / 2 + 0.4, z0 = -d / 2 - 0.4, z1 = d / 2 + 0.4;
    qb.quad([[x0, 0, z0], [x1, 0, z0], [x1, rh, 0], [x0, rh, 0]], [[0, 0], [w, 0], [w, d / 2], [0, d / 2]], c, [0, 1, -1]);
    qb.quad([[x0, 0, z1], [x1, 0, z1], [x1, rh, 0], [x0, rh, 0]], [[0, 0], [w, 0], [w, d / 2], [0, d / 2]], c, [0, 1, 1]);
    const m = new THREE.Mesh(qb.build(), mat); m.castShadow = true;
    const gq = new QuadBuilder();
    gq.tri([[-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [-w / 2, rh, 0]], [[0, 0], [1, 0], [0.5, 0.5]], c, [-1, 0, 0]);
    gq.tri([[w / 2, 0, -d / 2], [w / 2, 0, d / 2], [w / 2, rh, 0]], [[0, 0], [1, 0], [0.5, 0.5]], c, [1, 0, 0]);
    m.add(new THREE.Mesh(gq.build(), M.plaster));
    return m;
  }

  function addCross(G, x, y, z) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.8, 0.15), M.iron); v.position.set(x, y + 0.9, z); G.add(v);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.9), M.iron); h.position.set(x, y + 1.3, z); G.add(h);
  }

  function makeCannon(escala = 1) {
    const c = new THREE.Group(); c.scale.setScalar(escala);
    const car = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 1.0), M.wood); car.position.y = 0.45; car.castShadow = true; c.add(car);
    for (const sz of [-0.55, 0.55]) for (const sx of [-0.6, 0.6]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), M.woodDark); wh.rotation.x = Math.PI / 2; wh.position.set(sx, 0.28, sz); c.add(wh);
    }
    // v0.10: el tubo gira sobre los muñones para la elevación (W.apuntar), y toda la cureña para la dirección
    const tubo = new THREE.Group(); tubo.position.set(0.35, 0.95, 0); c.add(tubo);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.7, 12), M.bronze);
    barrel.rotation.z = -Math.PI / 2; barrel.position.set(0.55, 0, 0); barrel.castShadow = true; tubo.add(barrel);
    c.userData.tubo = tubo; W.apuntar = apuntar;
    return c;
  }

  // Apuntar (v0.10, pedido de Gus): la cureña gira hasta 35° a cada lado de la tronera y el tubo se eleva de
  // -3° a 20°. Es un juego: los ángulos no son los de la artillería de la época.
  function apuntar(can, yawMundo, elev) {
    if (can.userData.yaw0 === undefined) can.userData.yaw0 = can.rotation.y;
    let d = yawMundo - can.userData.yaw0; d = Math.atan2(Math.sin(d), Math.cos(d));
    can.rotation.y = can.userData.yaw0 + THREE.MathUtils.clamp(d, -0.6, 0.6);
    if (can.userData.tubo) can.userData.tubo.rotation.z = THREE.MathUtils.clamp(elev, -0.05, 0.35);
  }
  function fireCannon(can, _nOut, cal = 12) {
    can.updateMatrixWorld(true);
    const tubo = can.userData.tubo || can;
    const wp = tubo.localToWorld(new THREE.Vector3(tubo === can ? 2.4 : 1.95, tubo === can ? 0.95 : 0, 0));
    const boca = tubo.localToWorld(new THREE.Vector3(0, tubo === can ? 0.95 : 0, 0));
    const dir = wp.clone().sub(boca).normalize();
    const nOut = [dir.x, dir.z];
    const puffs = [];
    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshLambertMaterial({ color: 0xdedad2, transparent: true, opacity: 0.85 }));
      p.position.copy(wp);
      p.userData.v = new THREE.Vector3(nOut[0] * (4 + Math.random() * 6) + (Math.random() - 0.5) * 2, 1 + Math.random() * 2, nOut[1] * (4 + Math.random() * 6) + (Math.random() - 0.5) * 2);
      scene.add(p); puffs.push(p);
    }
    const flash = new THREE.PointLight(0xffb060, 400, 30); flash.position.copy(wp); scene.add(flash);
    // la bala: hierro, del tamaño del calibre (una bala de 36 libras mide unos 17 cm), sale con la
    // elevación del tubo y cae con la gravedad; al tocar el agua o el suelo levanta un chorro o una polvareda.
    // Va más lenta que una de verdad (60 m/s, para que se la vea volar) y deja una estela de humo: velocidad,
    // alcance y estela son ILUSTRATIVOS, el visor no simula la balística de la época.
    const rb = 0.055 * Math.cbrt(cal || 12);
    const bala = new THREE.Mesh(new THREE.SphereGeometry(rb, 10, 8), M.iron); bala.position.copy(wp); scene.add(bala);
    bala.add(new THREE.Mesh(new THREE.SphereGeometry(rb * 2.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1d1a16, transparent: true, opacity: 0.35 })));   // para que se la vea de lejos
    const vb = dir.clone().multiplyScalar(60); if (!can.userData.tubo) { vb.set(nOut[0], 0, nOut[1]).normalize().multiplyScalar(60 * Math.cos(0.2)); vb.y = 60 * Math.sin(0.2); }
    const estela = [], humoE = new THREE.MeshLambertMaterial({ color: 0xcfcac0, transparent: true, opacity: 0.55 });
    let tE = 0;
    let enVuelo = true;
    const impacto = (pt, agua) => {
      enVuelo = false; scene.remove(bala); bala.geometry.dispose();
      const gotas = [];
      for (let i = 0; i < 18; i++) {
        const q = new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), new THREE.MeshLambertMaterial({ color: agua ? 0xe8eef0 : 0xb9a888, transparent: true, opacity: 0.9 }));
        q.position.copy(pt); q.userData.v = new THREE.Vector3((Math.random() - 0.5) * 6, 5 + Math.random() * 7, (Math.random() - 0.5) * 6);
        scene.add(q); gotas.push(q);
      }
      let t = 0;
      const fx = (dt) => {
        t += dt;
        for (const q of gotas) { q.userData.v.y -= 9.8 * dt; q.position.addScaledVector(q.userData.v, dt); q.material.opacity = Math.max(0, 0.9 - t * 0.5); q.scale.setScalar(1 + t); }
        if (t > 1.8) { gotas.forEach((q) => { scene.remove(q); q.geometry.dispose(); q.material.dispose(); }); W.animators.splice(W.animators.indexOf(fx), 1); }
      };
      W.animators.push(fx);
    };
    let life = 0;
    const fn = (dt) => {
      life += dt;
      if (enVuelo) {
        tE += dt;
        if (tE > 0.03) {                        // estela: una bocanada cada 3 centésimas, que se agranda y se apaga
          tE = 0; const q = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 5), humoE.clone()); q.position.copy(bala.position); scene.add(q); estela.push({ q, t: 0 });
        }
        for (let k = 0; k < 4; k++) {          // pasos chicos: así no se saltea el suelo
          const h = dt / 4; vb.y -= 9.8 * h; bala.position.addScaledVector(vb, h);
          const suelo = alturaEn(bala.position.x, bala.position.z);
          if (bala.position.y <= Math.max(suelo, 0)) { const agua = suelo <= 0.2; bala.position.y = Math.max(suelo, 0); impacto(bala.position.clone(), agua); break; }
        }
        if (enVuelo && life > 8) { enVuelo = false; scene.remove(bala); }
      }
      for (let i = estela.length - 1; i >= 0; i--) {
        const e = estela[i]; e.t += dt; e.q.scale.setScalar(1 + e.t * 3); e.q.material.opacity = Math.max(0, 0.55 - e.t * 0.35);
        if (e.t > 1.6) { scene.remove(e.q); e.q.geometry.dispose(); e.q.material.dispose(); estela.splice(i, 1); }
      }
      flash.intensity = Math.max(0, 400 - life * 3000);
      for (const p of puffs) {
        p.position.addScaledVector(p.userData.v, dt); p.userData.v.multiplyScalar(0.96);
        p.scale.setScalar(1 + life * 2.5); p.material.opacity = Math.max(0, 0.85 - life * 0.3);
      }
      if (life > 3 && !enVuelo && !estela.length) {
        puffs.forEach((p) => { scene.remove(p); p.geometry.dispose(); p.material.dispose(); });
        scene.remove(flash);
        W.animators.splice(W.animators.indexOf(fn), 1);
      }
    };
    W.animators.push(fn);
    if (W.onCannon) W.onCannon(wp);
  }
}

// ---------------- funciones auxiliares ----------------
function ringArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; }
  return a / 2;
}


// Reescala las UV de un BoxGeometry a metros (módulos de mu x mv).
// Orden de caras: px, nx, py, ny, pz, nz (4 vértices cada una).
function worldUV(geo, w, h, d, mu, mv, only) {
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const names = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
  for (let f = 0; f < 6; f++) {
    let [a, b] = dims[f];
    let su = a / mu, sv = b / mv;
    if (only && names[f] === only) { su = 1; sv = 1; }
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
}

function latheUrn(r, h) {
  const pts = [];
  const prof = [[0, 0], [0.55, 0.02], [0.4, 0.12], [0.75, 0.35], [0.95, 0.55], [0.7, 0.78], [0.45, 0.85], [0.55, 0.9], [0.2, 0.95], [0.25, 1], [0, 1]];
  for (const [a, b] of prof) pts.push(new THREE.Vector2(a * r, b * h));
  return new THREE.LatheGeometry(pts, 20);
}

function latheFinial(r, h) {
  const prof = [[0, 0], [0.9, 0], [0.7, 0.08], [1, 0.25], [0.6, 0.42], [0.35, 0.5], [0.55, 0.58], [0.3, 0.7], [0.15, 0.8], [0.08, 1], [0, 1]];
  return new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * r, b * h)), 20);
}

function distSeg(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}

export { ringArea };
