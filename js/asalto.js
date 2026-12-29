// =====================================================================
//  El asalto inglés de 1807: un recorrido de siete paradas (Gus, 26/12/2026: guion aprobado, para los 220
//  años, el 3 de febrero de 2027). Los textos, las cámaras, las medidas y sus fuentes están en ASALTO (js/data.js).
// ---------------------------------------------------------------------
//  buildAsalto(): las piezas (barcos, baterías, brecha, cueros). Se arman con el mundo, siguen el relieve y
//  quedan escondidas: `userData.recorrido` hace que la línea de tiempo no las muestre nunca.
//  crearAsalto(): el recorrido. Pone 1807, prende las piezas de cada parada, mueve la cámara y al salir deja
//  todo como estaba. Enlace directo: ?recorrido=1807
//  No hay soldados ni caminos por las calles: ninguna fuente consultada los da.
// =====================================================================
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ASALTO, MURALLAS } from './data.js';
import { extrude, bandPolygon, rng } from './geom.js';
import { alturaEn } from './relieve.js';
import { t } from './i18n.js';

const $ = (s) => document.querySelector(s);

// El punto de la brecha: a `desde` metros del portón, sobre el primer tramo del muro que baja al río
function lugarBrecha() {
  const [a, b] = MURALLAS.sur[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], en = (s) => [a[0] + u[0] * s, a[1] + u[1] * s];
  return { u, en, fuera: [u[1], -u[0]], c: en(ASALTO.brecha.desde) };   // fuera: hacia el campo
}

export function buildAsalto({ group, add, M, W, makeCannon }) {
  const A = ASALTO, B = lugarBrecha(), r = rng(1807);
  // pos: dónde va el cartel (la caja del grupo no sirve: incluye las líneas de tiro o el muro entero)
  const carteles = { asalto_flota: A.barcos[1], asalto_bateria_ciudadela: A.bateriaCiudadela, asalto_bateria_sur: A.bateriaSur, asalto_brecha: B.c, asalto_cueros: B.c };
  const pieza = (id) => {
    const f = A.fichas[id];
    const g = group(id, f.certeza, Object.assign(f, { id, pos: carteles[id].slice(0, 2), anios: [A.anio, A.anio + 1], fotos: ['asalto_flota', 'asalto_cueros'].includes(id) ? [] : [A.plano] }));
    g.userData.recorrido = 'asalto'; g.visible = false; return g;
  };
  // tierra suelta: sin el plano de 1810 calcado encima
  const tierra = M.earth.clone(); tierra.userData = { ...M.earth.userData, sinPlano: true }; tierra.polygonOffset = false; tierra.side = THREE.DoubleSide;
  const caja = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; return m; };
  const partes = { humo: [] };

  // ---------------- la flota ----------------
  // Los mismos barcos genéricos de la bahía, más grandes, sin el pabellón español y sin otro en su lugar.
  {
    const g = pieza('asalto_flota'), molde = W.barcos.find((b) => b.tipo === 'fragata')?.S;
    if (molde) for (const [x, z, s, giro] of A.barcos) {
      const S = molde.clone(true); S.userData = { sinRelieve: true };
      const fuera = []; S.traverse((o) => { if (o.material === M.flag) fuera.push(o); }); fuera.forEach((o) => o.removeFromParent());
      S.position.set(x, -0.7, z); S.rotation.set(0, giro, 0); S.scale.setScalar(s); g.add(S);
      W.animators.push((dt, tt) => { if (g.visible) { S.position.y = -0.7 + Math.sin(tt * 0.8 + x) * 0.12; S.rotation.z = Math.sin(tt * 0.6 + z) * 0.015; } });
    }
    partes.flota = [g];
  }

  // ---------------- las baterías ----------------
  // Seis cañones cada una (S74). Parapeto de tierra con cañoneras, cestones y plataforma: forma SUPUESTA.
  function bateria(id, [x, z], blanco, altoBlanco) {
    const g = pieza(id), ang = Math.atan2(blanco[1] - z, blanco[0] - x), PASO = 6.4, canones = [];
    g.userData.info.pos = [x + Math.cos(ang) * 3.4, z + Math.sin(ang) * 3.4];   // el cartel apunta al parapeto
    const perfil = new THREE.Shape([[-1.6, -2], [-1.4, 1.9], [1.2, 1.7], [3.4, -2]].map(([a, b]) => new THREE.Vector2(a, b)));
    const bajo = new THREE.Shape([[-1.6, -2], [-1.4, 0.7], [1.2, 0.6], [3, -2]].map(([a, b]) => new THREE.Vector2(a, b)));
    const cestos = [];
    for (let k = 0; k < 6; k++) {
      const lado = (k - 2.5) * PASO, G = new THREE.Group();   // cada cañón con su pedazo de parapeto sube entero a su lugar
      G.position.set(x - Math.sin(ang) * lado, 0, z + Math.cos(ang) * lado); G.rotation.y = -ang; G.userData.entero = [0, 0]; g.add(G);
      for (const [sh, ancho, z0] of [[perfil, PASO / 2 - 0.7, -PASO / 2], [perfil, PASO / 2 - 0.7, 0.7], [bajo, 1.4, -0.7]]) {
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: ancho + 0.02, bevelEnabled: false }), tierra); m.position.set(3.4, 0, z0); m.castShadow = m.receiveShadow = true; G.add(m);
      }
      for (const cz of [-2.7, -1.6, 1.6, 2.7]) { const c = new THREE.CylinderGeometry(0.48, 0.44, 1.7, 9); c.translate(1.45, 0.5, cz); cestos.push([G, c]); }
      G.add(caja(4.6, 0.7, 3, M.wood, -0.7, -0.55, 0));   // plataforma de tablones, metida en el suelo
      const can = makeCannon(1.1); can.position.set(-0.3, 0.15, 0); G.add(can); canones.push(can);
      const pila = []; for (let q = 0; q < 5; q++) { const e = new THREE.SphereGeometry(0.11, 7, 5); e.translate(-2.4 + (q % 2) * 0.22, 0.1 + (q > 3 ? 0.19 : 0), 2.1 + Math.floor(q / 2) * 0.22); pila.push(e); }
      G.add(new THREE.Mesh(mergeGeometries(pila), M.iron));
    }
    for (const G of new Set(cestos.map(([G]) => G))) { const m = new THREE.Mesh(mergeGeometries(cestos.filter(([H]) => H === G).map(([, c]) => c)), M.wood); m.castShadow = true; G.add(m); }
    // líneas de tiro, como las que dibuja Luffman (S42): una por cañón. Son un dibujo, no la trayectoria de la bala.
    const tubos = [], y1 = alturaEn(...blanco) + altoBlanco;
    for (let k = 0; k < 6; k++) {
      const lado = (k - 2.5) * PASO, px = x - Math.sin(ang) * lado, pz = z + Math.cos(ang) * lado;
      const p0 = new THREE.Vector3(px + Math.cos(ang) * 6, alturaEn(px, pz) + 1.8, pz + Math.sin(ang) * 6);
      const p1 = new THREE.Vector3(blanco[0] - Math.sin(ang) * (k - 2.5) * 0.9, y1, blanco[1] + Math.cos(ang) * (k - 2.5) * 0.9);
      const medio = p0.clone().lerp(p1, 0.5); medio.y = Math.max(p0.y, p1.y) + 16;   // apenas arqueada, para que no corte la loma
      tubos.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, medio, p1), 40, 0.13, 4));
    }
    const lineas = new THREE.Mesh(mergeGeometries(tubos), M.dark); lineas.userData.sinRelieve = true; lineas.userData.sinCaja = true; g.add(lineas);
    return { g, canones, lineas, blanco: new THREE.Vector3(blanco[0], y1, blanco[1]) };
  }
  // baluarte sureste de la Ciudadela: la punta de la traza más hacia afuera en esa esquina
  const traza = W.ciudadela.trace.outer || W.ciudadela.trace, se = traza.reduce((m, q) => (q[0] + q[1] > m[0] + m[1] ? q : m));
  partes.bateriaCiudadela = bateria('asalto_bateria_ciudadela', A.bateriaCiudadela, se, 8);
  partes.bateriaSur = bateria('asalto_bateria_sur', A.bateriaSur, [B.c[0] + B.fuera[0] * 4, B.c[1] + B.fuera[1] * 4], 5);

  // ---------------- la brecha ----------------
  // El tramo entero del muro (W.tramoBrecha) se cambia por: lo que queda a cada lado + un paño de 16 m roto.
  {
    const g = pieza('asalto_brecha'), T = MURALLAS.sur[1], { altura: H, ancho, parapeto } = MURALLAS, s0 = A.brecha.desde, MED = 8;
    for (const tramo of [[T[0], B.en(s0 - MED)], [B.en(s0 + MED), ...T.slice(1)]]) {
      for (const m of [extrude(bandPolygon(tramo, ancho), 0, H, M.stone), extrude(bandPolygon(tramo, 1.1, -(ancho / 2 - 0.55)), H, H + parapeto, M.stone)]) { m.userData.seguir = true; add(g, m); }
    }
    const giro = Math.atan2(-B.u[1], B.u[0]), pie = A.brecha.pie, a = A.brecha.ancho / 2;   // local: x a lo largo del muro, -z hacia el campo
    const borde = [[-MED, 0], [MED, 0], [MED, H], [5.2, H], [4.7, 6.9], [3.5, 6.7], [3, 5.8], [a + 0.3, 5.4], [a, pie], [0.4, pie - 0.15], [-a, pie], [-a - 0.3, 5.5], [-2.8, 5.8], [-3.3, 6.8], [-4.7, 7], [-5, H], [-MED, H]];
    const roto = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(borde.map(([p, q]) => new THREE.Vector2(p, q))), { depth: ancho, bevelEnabled: false }).translate(0, 0, -ancho / 2), M.stone);
    roto.position.set(B.c[0], 0, B.c[1]); roto.rotation.y = giro; roto.castShadow = roto.receiveShadow = true; roto.userData.seguir = true; add(g, roto);
    // escombros: una rampa del lado del campo, por donde se trepaba, y casi nada adentro, donde había que saltar
    const E = new THREE.Group(); E.position.copy(roto.position); E.rotation.y = giro; E.userData.entero = [0, 0]; g.add(E);
    const alto = (x, d) => (pie + 0.1) * Math.max(0, 1 - d / 11) * Math.exp(-((x / (3.2 + d * 0.28)) ** 2));   // d: metros desde la cara del muro
    const geo = new THREE.PlaneGeometry(22, 15, 30, 22); geo.rotateX(-Math.PI / 2);
    const P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), d = 7.5 - P.getZ(i); P.setXYZ(i, x, d < 0.4 ? alto(x, 0) - 0.05 : alto(x, d) + (r() - 0.5) * 0.35 - 0.45 * Math.min(1, d / 9), -(d + ancho / 2 - 0.6)); }
    geo.computeVertexNormals();
    const rampa = new THREE.Mesh(geo, tierra); rampa.receiveShadow = true; E.add(rampa);
    const piedras = [];
    const piedra = (x, y, z, s) => { const q = new THREE.BoxGeometry(s * (0.8 + r() * 0.7), s * (0.55 + r() * 0.35), s * (0.7 + r() * 0.5)); q.rotateX(r() * 1.2 - 0.6); q.rotateY(r() * 6); q.rotateZ(r() * 1.2 - 0.6); q.translate(x, y, z); piedras.push(q); };
    for (let i = 0; i < 230; i++) { const d = Math.pow(r(), 0.8) * 12, x = (r() + r() - 1) * (3.6 + d * 0.5); piedra(x, Math.max(0, alto(x, d) - 0.45 * Math.min(1, d / 9)) + 0.12, -(ancho / 2 + d - 0.3), 0.35 + r() * 0.65); }
    for (let i = 0; i < 26; i++) piedra((r() - 0.5) * 9, 0.12, ancho / 2 + 0.4 + r() * 3, 0.3 + r() * 0.5);
    for (let i = 0; i < 16; i++) piedra((r() - 0.5) * 2.6, pie + 0.05, (r() - 0.5) * ancho * 0.9, 0.2 + r() * 0.25);
    const mp = new THREE.Mesh(mergeGeometries(piedras), M.stone); mp.castShadow = mp.receiveShadow = true; E.add(mp);
    partes.brecha = [g];

    // los cueros: doblados y apilados hasta tapar el hueco (que existieron es dato; cómo estaban puestos, no)
    const gc = pieza('asalto_cueros'), C = new THREE.Group(); C.position.copy(roto.position); C.rotation.y = giro; C.userData.entero = [0, 0]; gc.add(C);
    const tonos = [0xe0c09a, 0xcfa87e, 0xeed4b0, 0xf6e4c8].map((color) => ({ m: Object.assign(new THREE.MeshLambertMaterial({ color }), { userData: { tipo: 'pintado' } }), q: [] }));
    for (let fila = 0; fila < 13; fila++) {
      const y = pie + 0.12 + fila * 0.21, medio = y < 5.4 ? 1.55 : y < 5.8 ? 2.4 : y < 6.7 ? 3.1 : 4.5;
      for (const hondo of [-2.6, -1.5]) for (let x = -medio + 0.55; x <= medio - 0.4; x += 1.05) {
        const q = new THREE.CylinderGeometry(0.72, 0.78, 0.24, 7); q.scale(1, 1, 0.85); q.rotateY(r() * 6); q.rotateX((r() - 0.5) * 0.22); q.rotateZ((r() - 0.5) * 0.22); q.translate(x + (r() - 0.5) * 0.3, y, hondo + (r() - 0.5) * 0.3); tonos[Math.floor(r() * 4)].q.push(q);
      }
    }
    for (const { m, q } of tonos) if (q.length) { const o = new THREE.Mesh(mergeGeometries(q), m); o.castShadow = o.receiveShadow = true; C.add(o); }
    partes.cueros = [gc];
  }
  W.asalto = partes;
}

// ---------------------------------------------------------------- EL RECORRIDO
export function crearAsalto(app, interfaz) {
  const { W, map, camera, scene, flyTo, showInfo, labels } = app, A = ASALTO, X = W.asalto;
  const panel = $('#paseo'), rango = $('#anio');
  const E = { on: false, i: 0, k: 0, fase: 'vuelo', t: 0, pausa: false, anio: null, antes: null };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const mallas = (p) => (Array.isArray(p) ? p : [p.g]);

  // humo: bocanadas que se agrandan y se apagan (ambientación)
  const humo = [], esfera = new THREE.SphereGeometry(1, 8, 6);
  function bocanada(p, dir, n, tam, color = 0xdedad2) {
    for (let i = 0; i < n && humo.length < 160; i++) {
      const m = new THREE.Mesh(esfera, new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.8 }));
      m.position.copy(p); m.scale.setScalar(tam * 0.4);
      m.userData = { t: -i * 0.03, tam, v: new THREE.Vector3(dir.x * (3 + Math.random() * 7) + (Math.random() - 0.5) * 2, 0.8 + Math.random() * 1.6, dir.z * (3 + Math.random() * 7) + (Math.random() - 0.5) * 2) };
      scene.add(m); humo.push(m);
    }
  }
  const limpiarHumo = () => { for (const m of humo.splice(0)) { scene.remove(m); m.material.dispose(); } };
  const tiros = []; let salva = 0;
  function fuego(dt, bat) {
    salva -= dt;
    if (salva <= 0) { salva = 5.5; bat.canones.forEach((c, k) => tiros.push({ c, t: 0.3 + k * 0.42 + Math.random() * 0.15 })); }
    for (let i = tiros.length - 1; i >= 0; i--) {
      if ((tiros[i].t -= dt) > 0) continue;
      const c = tiros.splice(i, 1)[0].c, boca = c.userData.tubo.localToWorld(new THREE.Vector3(2.1, 0, 0)), dir = bat.blanco.clone().sub(boca).setY(0).normalize();
      bocanada(boca, dir, 7, 1.5);
      bocanada(bat.blanco.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 4)), dir.negate(), 3, 1.2, 0xb9a888);
    }
  }

  // el cartel de la calle de hoy, para la última toma
  const calle = new CSS2DObject(Object.assign(document.createElement('div'), { className: 'label lugar c-documentado', textContent: 'Calle Brecha' }));
  calle.position.set(A.calleBrecha[0], alturaEn(...A.calleBrecha) + 12, A.calleBrecha[1]); calle.visible = false; scene.add(calle);

  const parada = () => A.paradas[E.i], toma = () => parada().camaras[E.k];
  // qué se ve en este momento: las piezas de la parada, el muro sano o roto, el año, la luz y los carteles
  function poner(abierta) {
    const P = parada(), C = toma(), anio = C.anio || A.anio, pasado = anio === A.anio;
    if (E.anio !== anio) { E.anio = anio; rango.value = anio; interfaz.ponerAnio(anio); }
    const rota = pasado && (P.ver.includes('brecha') || abierta);
    for (const n of ['flota', 'bateriaCiudadela', 'bateriaSur', 'brecha', 'cueros']) {
      const si = pasado && (n === 'brecha' ? rota : P.ver.includes(n) && !(n === 'cueros' && E.k >= (P.sinCuerosDesde ?? 9)));
      for (const g of mallas(X[n])) g.visible = si;
    }
    for (const b of [X.bateriaSur, X.bateriaCiudadela]) b.lineas.visible = !!P.fuego && X[P.fuego] === b;
    for (const m of W.tramoBrecha) m.visible = !rota;
    for (const l of labels) l.oculto = !(pasado && l.kind === 'lugar' && W.groups[l.grupo]?.visible && P.carteles.includes(l.grupo));
    calle.visible = !!C.rotulo;
    document.body.classList.toggle('asalto-noche', pasado && P.luz === 'noche');
    document.body.classList.toggle('asalto-alba', pasado && P.luz === 'alba');
    app.pedirDibujo();
  }
  function mostrar() {
    const P = parada(), C = toma();
    panel.innerHTML = `<p class="ronda">${t('El asalto de 1807')} · ${t('Parada {i} de {n}', { i: E.i + 1, n: A.paradas.length })} · ${esc(t(C.rotulo || P.fecha))}</p>
      <h3>${esc(t(P.titulo))}</h3><p class="texto">${esc(t(P.texto))}</p><p class="supuesto"><b>${t('Supuesto:')}</b> ${esc(t(P.supuesto))}</p>
      <div class="ctl"><button id="as-ant" aria-label="${t('Parada anterior')}" title="${t('Anterior')}"${E.i ? '' : ' disabled'}>‹</button><button id="as-pausa">${E.pausa ? '▶ ' + t('Seguir') : '❚❚ ' + t('Pausa')}</button><button id="as-sig" aria-label="${t('Parada siguiente')}" title="${t('Siguiente')}"${E.i < A.paradas.length - 1 ? '' : ' disabled'}>›</button><button id="as-ficha">${t('Fuentes')}</button><button id="as-salir">${t('Salir')}</button></div>
      <div class="barra"><i></i></div>`;
    $('#as-ant').onclick = () => ir(E.i - 1);
    $('#as-sig').onclick = () => ir(E.i + 1);
    $('#as-pausa').onclick = () => { E.pausa = !E.pausa; mostrar(); };
    $('#as-salir').onclick = salir;
    $('#as-ficha').onclick = () => { E.pausa = true; mostrar(); showInfo(W.groups[P.ficha]?.userData.info || A.fichas[P.ficha]); };
    avance();
  }
  const total = (P) => P.camaras.reduce((s, c) => s + c.vuelo + c.espera, 0);
  function avance() {
    const P = parada(), hechas = P.camaras.slice(0, E.k).reduce((s, c) => s + c.vuelo + c.espera, 0);
    const b = panel.querySelector('.barra i'); if (b) b.style.width = Math.min(100, Math.round(100 * (hechas + (E.fase === 'espera' ? toma().vuelo : 0) + E.t) / total(P))) + '%';
  }
  function volar() {
    const C = toma(), vertical = innerWidth < innerHeight, [x, y, z] = C.p, T = C.t;
    // en el teléfono parado el panel tapa la mitad de abajo: la vista se corre hacia la cámara, y lo que importa queda arriba
    const f = vertical ? 1.12 : 1, c = vertical ? 0.24 : 0, dx = x - T[0], dz = z - T[2];
    flyTo([T[0] + dx * (f + c), y * f, T[2] + dz * (f + c)], [T[0] + dx * c, T[1], T[2] + dz * c], C.vuelo);
    E.fase = 'vuelo'; E.t = 0;
  }
  function ir(i) {
    if (i < 0 || i >= A.paradas.length) return;
    E.i = i; E.k = 0; tiros.length = 0; salva = 1.5; E.pausa = false;
    $('#info').classList.remove('abierto');
    poner(false); mostrar(); volar();
  }
  function empezar() {
    interfaz.salirPaseo(); if (document.body.classList.contains('con-esquina')) app.esquina.cerrar();
    if (E.on) return ir(0);
    if (app.modo() !== 'aereo') app.setMode('aereo');
    $('#modal').classList.remove('abierto', 'bienvenida');
    interfaz.ponerPlano(false);
    E.antes = +rango.value; E.on = true; E.anio = null;
    document.body.classList.add('paseo', 'asalto'); panel.hidden = false;
    const u = new URL(location.href); u.searchParams.set('recorrido', '1807'); history.replaceState(null, '', u);   // para poder copiar el enlace
    ir(0);
  }
  function salir() {
    if (!E.on) return;
    E.on = false; panel.hidden = true; limpiarHumo(); tiros.length = 0;
    document.body.classList.remove('paseo', 'asalto', 'asalto-noche', 'asalto-alba');
    for (const m of W.tramoBrecha) m.visible = true;
    calle.visible = false;
    rango.value = E.antes; interfaz.ponerAnio(E.antes);   // también esconde las piezas y devuelve los carteles
    const u = new URL(location.href); u.searchParams.delete('recorrido'); history.replaceState(null, '', u);
    app.pedirDibujo();
  }
  app.animators.push((dt) => {
    for (let i = humo.length - 1; i >= 0; i--) {
      const m = humo[i], d = m.userData; d.t += dt; if (d.t < 0) continue;
      m.position.addScaledVector(d.v, dt); d.v.multiplyScalar(0.965); m.scale.setScalar(d.tam * (0.4 + d.t)); m.material.opacity = Math.max(0, 0.8 - d.t * 0.28);
      if (d.t > 2.9) { scene.remove(m); m.material.dispose(); humo.splice(i, 1); }
    }
    if (!E.on) return;
    if (app.modo() !== 'aereo') { salir(); return; }   // se puso a caminar: el recorrido termina
    if (E.pausa) return;
    const P = parada();
    if (P.fuego) fuego(dt, X[P.fuego]);
    E.t += dt; avance();
    if (E.fase === 'vuelo') { if (!app.volando()) { E.fase = 'espera'; E.t = 0; } return; }
    // espera: la cámara gira muy despacio alrededor del punto
    const v = camera.position.clone().sub(map.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.018); camera.position.copy(map.target).add(v);
    if (P.abre && E.k === P.camaras.length - 1 && E.t > 2.5 && !X.brecha[0].visible) {
      const p = X.bateriaSur.blanco; for (let k = 0; k < 4; k++) bocanada(p.clone().add(new THREE.Vector3((k - 1.5) * 2, k - 1, 0)), new THREE.Vector3(0.6, 0, 0.7), 8, 2.2, 0xb9a888);
      poner(true);
    }
    if (E.t < toma().espera) return;
    if (E.k < P.camaras.length - 1) { E.k++; poner(P.abre && X.brecha[0].visible); if (toma().rotulo) mostrar(); volar(); }
    else if (E.i < A.paradas.length - 1) ir(E.i + 1);
    else { E.pausa = true; mostrar(); }
  });
  for (const ev of ['pointerdown', 'wheel']) app.lienzo.addEventListener(ev, () => { if (E.on && !E.pausa) { E.pausa = true; mostrar(); } }, { passive: true });
  const antes = app.ocupado;
  app.ocupado = () => antes?.() || humo.length > 0 || (E.on && !E.pausa);
  return { empezar, salir, ir, estado: E, paradas: A.paradas, saltar: (i, k = 0, abierta = false) => { ir(i); E.k = k; poner(abierta); volar(); if (toma().rotulo) mostrar(); } };   // saltar: para probar una toma
}
