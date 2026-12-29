import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildWorld } from './world.js';
import { crearTinta, crearPagina } from './tinta.js?v=59';   // ?v: Cloudflare guarda los .js 4 h; así no se mezcla un main nuevo con una tinta vieja
import { dibujarPlano, AREA, estaba } from './plano.js';
import { crearInterfaz } from './interfaz.js';
import { cargarRelieve, aplicarRelieve, alturaEn, alturaHoy, texturaAltura } from './relieve.js';
import { crearAparecer } from './aparecer.js';
import { sembrarPatios } from './patios.js';
import { PERSONAJES, cuadro } from './personajes.js';
import { crearJuego } from './juego.js';
import { crearAsalto } from './asalto.js';
import { crearEsquina } from './esquina.js?v=60';
import { LUGARES } from './data.js';
import { FOTOS_EPOCA } from './fotosEpoca.js';
import { computeBoundsTree, acceleratedRaycast } from '../vendor/three-mesh-bvh/index.module.js';
import { META, GEO, CERTEZA, FUENTES, CUADRICULA, COSTA, MURALLAS, CIUDADELA } from './data.js';
import { t, traducirDOM, selectorIdioma, saltarBienvenidaUnaVez, EN_INGLES } from './i18n.js';

// v54: idiomas (js/i18n.js). Lo escrito en index.html se traduce antes de armar nada.
traducirDOM();
document.querySelector('#cartela').insertAdjacentHTML('beforeend', selectorIdioma());

const $ = (s) => document.querySelector(s);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

// ---------------------------------------------------------------- RENDER
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping; // (la tinta no lleva corrección de exposición: papel es papel)
$('#app').appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
labelRenderer.domElement.className = 'labels';
$('#app').appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.3, 14000);
camera.rotation.order = 'YXZ';

// Sol: tarde, desde el noroeste (hemisferio sur). Ilumina la fachada de la Puerta.
const sunBearing = THREE.MathUtils.degToRad(305 - GEO.gridRotationDeg);
// v55: en tinta el sol va a 36°, como siempre; pintado baja a 26° (sombras más largas y luz dorada).
const SOL_TINTA = 36, SOL_PINTADO = 26;
const sunDir = new THREE.Vector3();
function orientarSol(k) {
  const e = THREE.MathUtils.degToRad(SOL_TINTA + (SOL_PINTADO - SOL_TINTA) * k);
  sunDir.set(Math.sin(sunBearing) * Math.cos(e), Math.sin(e), -Math.cos(sunBearing) * Math.cos(e));
}
orientarSol(1);

// Dibujo a tinta (js/tinta.js, de S33): el cielo es el papel y las luces sólo dicen cuánta luz llega.
const PAPEL = new THREE.Color(0xf7eedb);
scene.background = PAPEL;
const hemi = new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 0.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 2048 : 4096, isTouch ? 2048 : 4096);
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);
scene.fog = new THREE.Fog(PAPEL, 900, 6000);
const tinta = crearTinta();
// cuánta luz recibe un suelo llano al sol: eso vale 1 en el dibujo
const medirLuz = () => { tinta.U.uFlat.value = (Math.max(sunDir.y, 0) * sun.intensity + hemi.intensity) / Math.PI; };
medirLuz();
const grabado = crearPagina(renderer, isTouch);
grabado.U.uSol = tinta.U.uSol; grabado.U.uTiempo = tinta.U.uTiempo; grabado.U.uPlanoK = tinta.U.uAcostar;   // los mismos en la escena y en la página
tinta.U.uSol.value = sunDir;
// metros hasta la costa de 1810, en una textura chica: la orilla clara y la espuma del río
{
  const a = { x0: -1700, z0: -1100, w: 3300, h: 2200 }, paso = 8, nx = Math.ceil(a.w / paso), nz = Math.ceil(a.h / paso), dat = new Uint8Array(nx * nz).fill(255), lejos = 160;
  for (const linea of [[...COSTA.norte, ...COSTA.sur]]) for (let i = 0; i < linea.length - 1; i++) {
    const [ax, az] = linea[i], [bx, bz] = linea[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - lejos - a.x0) / paso)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + lejos - a.x0) / paso));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - lejos - a.z0) / paso)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + lejos - a.z0) / paso));
    for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
      const x = a.x0 + (ii + 0.5) * paso, z = a.z0 + (j + 0.5) * paso, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
      const v = Math.min(255, Math.hypot(x - ax - dx * u, z - az - dz * u) / lejos * 255); if (v < dat[j * nx + ii]) dat[j * nx + ii] = v;
    }
  }
  const tx = new THREE.DataTexture(dat, nx, nz, THREE.RedFormat); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.unpackAlignment = 1; tx.needsUpdate = true;
  tinta.U.tOrilla.value = tx; tinta.U.uOrilla.value.set(a.x0, a.z0, nx * paso, nz * paso);
}

// ---------------------------------------------------------------- MUNDO
// Carga por etapas (idea de S33): cada paso pesado deja que la página se pinte y avise qué está haciendo.
const avisar = async (txt) => { $('#cargando').innerHTML = `<div class="cargando-caja"><b>${t('Montevideo amurallado')}</b><span>${t(txt)}</span><i></i></div>`; await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); };
await avisar('Leyendo el relieve…');
await cargarRelieve();
await avisar('Levantando la ciudad…');
// lo edificado de las manzanas del catastro de Capurro (S40), si está
const capurro = await fetch('data/capurro.json').then((r) => r.json()).catch(() => null);
// los edificios de hoy (OpenStreetMap, S56) para el año 2026, si están
const osm = await fetch('data/osm2026.json').then((r) => r.json()).catch(() => null);
// v0.12 (Gus: «faltan muchos edificios»): los que OSM no tiene, de Overture Maps (tools/overture.mjs): huellas de
// OSM fuera de la consulta original, de Microsoft ML Buildings y de Google Open Buildings (licencias abiertas).
const FUENTES_EXTRA = { osm: true, microsoft: true, google: true };
if (osm) { const ov = await fetch('data/overture2026.json').then((r) => r.json()).catch(() => null); if (ov) osm.edificios.push(...ov.edificios.filter((e) => FUENTES_EXTRA[e.fuente])); }
// plantas de la Intendencia y de OSM con la altura medida en 2024 (S79, S80), sólo para 2026 (tools/medidos.mjs)
const medidos = osm ? await fetch('data/medidos2026.json').then((r) => r.json()).catch(() => null) : null;
// calzadas, pasto, árboles y faroles de 2026 en esa zona (S81, tools/suelo2026.py)
const suelo = osm ? await fetch('data/suelo2026.json').then((r) => r.json()).catch(() => null) : null;
// dónde hay un comercio en 2026, sin nombre ni marca (S82, tools/comercios2026.mjs)
const comercios = osm ? await fetch('data/comercios2026.json').then((r) => r.json()).catch(() => null) : null;
// la Ciudad Nueva de 1867 (libros 5 a 8 de Capurro), si está
const capurroCN = await fetch('data/capurro_cn.json').then((r) => r.json()).catch(() => null);
// las calles de hoy (S34), para el suelo de 2026
const hoy = osm ? await fetch('data/hoy.json').then((r) => r.json()).catch(() => null) : null;
const plaza = await fetch('data/plaza2026.json').then((r) => r.json()).catch(() => null);
// la estatua de Artigas, esculpida aparte (tools/estatua_artigas.mjs)
if (plaza) plaza.estatuaMalla = await fetch('data/estatua_artigas.b64.txt').then((r) => (r.ok ? r.text() : null)).then((t) => (t ? Uint8Array.from(atob(t.trim()), (c) => c.charCodeAt(0)).buffer : null)).catch(() => null);
const plazaMatriz = await fetch('data/plazamatriz2026.json').then((r) => r.json()).catch(() => null);
// v0.13 (Gus: «están raros todos esos edificios en la plaza independencia»): Google Open Buildings toma por
// edificios el basamento del monumento y la boca del mausoleo. Las huellas detectadas (no las de OSM) que caen
// dentro de una plaza no se levantan.
if (osm) {
  const plazas = [plaza?.plaza?.p, plazaMatriz?.plaza?.p].filter(Boolean);
  const dentro = ([x, z], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  if (medidos) medidos.edificios = medidos.edificios.filter((e) => { if (!e.id.startsWith('i')) return true; const c = e.p.reduce((a, q) => [a[0] + q[0] / e.p.length, a[1] + q[1] / e.p.length], [0, 0]); return !plazas.some((p) => dentro(c, p)); });
  osm.edificios = osm.edificios.filter((e) => { if (!e.fuente || e.fuente === 'osm') return true; const c = e.p.reduce((a, q) => [a[0] + q[0] / e.p.length, a[1] + q[1] / e.p.length], [0, 0]); return !plazas.some((p) => dentro(c, p)); });
}
// el puerto de hoy: grúas, tanques, escollera, muelle y vías (OSM, tools/puerto.mjs)
const puerto = osm ? await fetch('data/puerto2026.json').then((r) => r.json()).catch(() => null) : null;
const W = buildWorld(scene, { capurro, capurroCN, osm, medidos, suelo, comercios, hoy, plaza, plazaMatriz, puerto });
// los edificios con nombre suben enteros; el resto sigue la pendiente punto por punto
const _ids = new Set(LUGARES.filter((L) => ['iglesia', 'cabildo', 'casaGobierno', 'galpon', 'edificio', 'fuerte', 'cubo', 'bovedas'].includes(L.tipo)).map((L) => L.id));
aplicarRelieve(W, _ids);
sembrarPatios(W, W.materials, isTouch);

await avisar('Dibujando el plano…');
const escalaPlano = Math.min(isTouch ? 1.4 : 2.4, renderer.capabilities.maxTextureSize / AREA.ancho);
tinta.ponerPlano(dibujarPlano(W, escalaPlano), AREA);
tinta.recorrer(scene);
{ const a = texturaAltura(); if (a) { tinta.U.tAlto.value = a.tex; tinta.U.uAlto.value.set(...a.area); } }
const aparecer = crearAparecer({ scene, tinta, sinRelieve: !tinta.U.tAlto.value });   // lo nuevo de cada año crece del suelo
const ray = new THREE.Raycaster();
// v0.10: caminar fluido. Los rayos de caminar (piso, choques) iban triángulo por triángulo contra
// casi un millón de triángulos: ~130 ms por cuadro. Con un BVH (three-mesh-bvh, MIT) cada rayo es casi gratis.
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;
ray.firstHitOnly = true;
const _conBVH = new WeakSet();
setTimeout(() => { bvh(W.walkables); bvh(W.colliders); bvh(W.terrainMeshes); }, 1200);   // se arma antes de caminar
function bvh(lista) {
  if (lista._bvhN === lista.length) return lista;
  for (const m of lista) { const g = m.geometry; if (!g || _conBVH.has(g) || m.isInstancedMesh) continue; _conBVH.add(g); try { g.computeBoundsTree(); } catch { /* sin BVH: rayo común */ } }
  lista._bvhN = lista.length; return lista;
}

// ---------------------------------------------------------------- ETIQUETAS
const labels = [];
const skipLabels = new Set(['terreno', 'tejido', 'capurro', 'ciudad_nueva', 'barcos', 'costa_muro', 'hoy2026', 'hoy2026_supuestos', 'hoy2026_suelo', 'arbolado2026', 'comercios2026', 'plaza_independencia_hoy', 'plaza_independencia_balasto', 'cantero_central_thays', 'calles_empedrado', 'calles_empedrado_nueva', 'calles_asfalto', 'relleno_ciudad_nueva', 'relleno_puerto', 'relleno_rambla_sur', 'tierra_puerto', 'tierra_rambla_sur', 'palacio_estevez_miradores', 'palacio_estevez_fronton', 'teatro_solis_alas', 'ciudadela_bandera', 'ciudadela_artilleria', 'relleno_ciudadela', 'relleno_foso_norte', 'vias_puerto', 'vias_puerto_desuso', 'relleno_explanada', 'calles_empedrado_explanada']);
for (const [id, g] of Object.entries(W.groups)) {
  if (skipLabels.has(id)) continue;
  const info = g.userData.info;
  const bb = new THREE.Box3().setFromObject(g);
  const c = bb.getCenter(new THREE.Vector3());
  const div = document.createElement('button');
  div.className = 'label lugar c-' + (info.certeza || g.userData.certeza);
  div.innerHTML = `<i class="c" style="background:${(CERTEZA[info.certeza || g.userData.certeza] || CERTEZA.conjetural).color}"></i>${t(info.nombre)}`;
  // MapControls captura el puntero en pointerdown y el 'click' nunca llega a la etiqueta:
  // se corta la propagación para que el control no arranque y el click sí dispare.
  div.addEventListener('pointerdown', (e) => e.stopPropagation());
  div.addEventListener('click', (e) => { e.stopPropagation(); showInfo(info); });
  // v48 (Gus: «los carteles poner una línea que apunte bien qué es»): el cartel queda arriba y una línea
  // baja hasta el punto del edificio; el punto es donde un rayo vertical toca el propio grupo (si no lo toca, su techo).
  const ancla = document.createElement('div'); ancla.className = 'ancla';
  ancla.append(div, Object.assign(document.createElement('i'), { className: 'palo' }));
  const o = new CSS2DObject(ancla);
  let [ax, az] = info.pos || [c.x, c.z];
  if (id === 'puerta') [ax, az] = [-2, 0];
  if (id === 'murallas') [ax, az] = [-72, -250];
  const r0 = new THREE.Raycaster(new THREE.Vector3(ax, bb.max.y + 50, az), new THREE.Vector3(0, -1, 0));
  const hit = r0.intersectObject(g, true).find((h) => !h.object.isLine && !h.object.isPoints);
  o.position.set(ax, hit ? hit.point.y : Math.min(bb.max.y, bb.min.y + 30), az);
  if (id === 'puerta' && !hit) o.position.y = 12 + alturaEn(-2, 0);
  if (id === 'murallas' && !hit) o.position.y = 10 + alturaEn(-72, -250);
  div.addEventListener('pointerenter', () => resaltar(id));
  div.addEventListener('pointerleave', () => resaltar(null));
  scene.add(o); labels.push({ o, kind: 'lugar', grupo: id, div });
}
// Nombres de los baluartes de la Ciudadela (por esquina)
{
  const { cx } = W.ciudadela, h = CIUDADELA.ladoExterior / 2 - 8;
  const off = { NO: [-h, -h], NE: [h, -h], SE: [h, h], SO: [-h, h] };
  for (const b of CIUDADELA.baluartes) {
    const div = document.createElement('div');
    div.className = 'label lugar c-aproximado';
    div.textContent = b.nombre.replace('Baluarte de ', '');   // (nombre propio: no se traduce)
    div.addEventListener('pointerdown', (e) => e.stopPropagation());
    div.addEventListener('click', (e) => { e.stopPropagation(); showInfo({ ...CIUDADELA, nombre: b.nombre, descripcion: CIUDADELA.notaBaluartes, notasMedidas: null, notaBaluartes: null, certeza: 'aproximado', fuentes: ['S9', 'S13', 'S31'] }); });
    const o = new CSS2DObject(div); o.position.set(cx + off[b.esquina][0], 12 + alturaEn(cx + off[b.esquina][0], off[b.esquina][1]), off[b.esquina][1]);
    scene.add(o); labels.push({ o, kind: 'calle', grupo: 'ciudadela' });  // se van con la Ciudadela en la línea de tiempo
  }
}
for (const s of CUADRICULA.longitudinales) {
  for (const x of [-153, -623, -1000]) {
    const nom = s.oeste && x < s.oeste.desdeX ? { ...s, ...s.oeste } : s;
    addStreetLabel(nom, x, CUADRICULA.zLongitudinal(s.k), false);
  }
}
for (const s of CUADRICULA.transversales) {
  for (const z of [-235, 140]) addStreetLabel(s.sur && z > s.sur.desdeZ ? { ...s, ...s.sur } : s, CUADRICULA.xTransversal(s.i), z, true);
}
function addStreetLabel(s, x, z, vertical) {
  // sólo dentro de la ciudad
  if (!inPoly([x, z], W.intramuros)) return;
  const div = document.createElement('div');
  div.className = 'label calle' + (vertical ? ' v' : '');
  div.innerHTML = `${s.nombre}${s.actual ? `<small>${t('hoy')} ${s.actual}${s.certezaActual !== 'documentado' ? '?' : ''}</small>` : ''}`;
  const o = new CSS2DObject(div); o.position.set(x, 1 + alturaEn(x, z), z); scene.add(o);
  labels.push({ o, kind: 'calle' });
}
function inPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > pt[1]) !== (zj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// ---------------------------------------------------------------- CONTROLES AÉREOS
const map = new MapControls(camera, labelRenderer.domElement);
map.enableDamping = true; map.dampingFactor = 0.08;
map.maxPolarAngle = 1.48; map.minDistance = 12; map.maxDistance = 3800;
map.screenSpacePanning = false;
map.zoomToCursor = true;
// v50 (Gus: «que el mapa arranque con la Ciudadela al norte»): se mira hacia el este, a lo largo de la
// calle San Carlos (hoy Sarandí, z = 0): la Ciudadela queda arriba en la pantalla y la ciudad delante.
map.target.set(-470, 0, 0);
{
  // (en el teléfono parado, más alto y más de arriba: la ciudad entra mejor en la pantalla angosta)
  if (innerWidth < innerHeight) camera.position.set(-1350, 1550, 0);
  else camera.position.set(-1480, 560, 0);
}
map.update();

let mode = 'aereo';
const player = { pos: new THREE.Vector3(-70, 0, 0), yaw: -Math.PI / 2, pitch: 0.05, vy: 0, eye: 1.65, run: false, onGround: true };
const keys = {};

// ---------------------------------------------------------------- UI
$('#titulo strong').textContent = t(META.titulo);
$('#subtitulo').textContent = t(META.subtitulo);
$('#btn-aereo').onclick = () => setMode('aereo');
$('#btn-caminar').onclick = () => startWalk();
$('#btn-certeza').onclick = () => toggleCerteza();
$('#btn-fuentes').onclick = () => showFuentes();
$('#btn-contacto').onclick = () => { $('#mas').hidden = true; $('#btn-mas').classList.remove('on'); showContacto(); };
$('#btn-asalto').onclick = () => { $('#mas').hidden = true; $('#btn-mas').classList.remove('on'); asalto.empezar(); };
$('#btn-autor').onclick = () => { $('#mas').hidden = true; $('#btn-mas').classList.remove('on'); showBienvenida(); };
const alternarMapa = () => { const m = $('#minimapa'); const on = isTouch || innerWidth <= 640 ? document.body.classList.toggle('mapa-abierto') : !m.classList.toggle('oculto'); $('#btn-mapa').classList.toggle('activo', on); };
$('#btn-mapa').onclick = alternarMapa;
$('#titulo').onclick = () => showFuentes();
$('#btn-mas').onclick = (e) => { e.stopPropagation(); const m = $('#mas'); m.hidden = !m.hidden; $('#btn-mas').classList.toggle('on', !m.hidden); $('#btn-mas').setAttribute('aria-expanded', !m.hidden); };
addEventListener('pointerdown', (e) => { if (!e.target.closest('#mas, #btn-mas')) { $('#mas').hidden = true; $('#btn-mas').classList.remove('on'); } });
$('#cerrar-info').onclick = () => { $('#info').classList.remove('abierto'); if (resaltadoFijo) { resaltadoFijo = null; resaltar(null); } };
$('#cerrar-modal').onclick = () => $('#modal').classList.remove('abierto', 'bienvenida');
$('#pausa-seguir').onclick = () => startWalk(true);
$('#pausa-aereo').onclick = () => setMode('aereo');

const RECORRIDOS = [
  { n: 'Toda la ciudad', p: [230, 330, 430], t: [-260, 0, -20] },
  { n: 'La Ciudadela', p: [-120, 95, 140], t: [45, 0, 0] },
  { n: 'Puerta de la Ciudadela', p: [-34, 6, 14], t: [0, 6.5, 0] },
  { n: 'Plaza Matriz', p: [-150, 45, 60], t: [-250, 0, -45] },
  { n: 'Portón de San Pedro', p: [10, 40, -150], t: [-61, 0, -188] },
  { n: 'Baluarte de San Pascual', p: [10, 45, -260], t: [-65, 0, -320] },
  { n: 'Las Bóvedas', p: [-150, 45, -360], t: [-215, 0, -444] },
  { n: 'Cubo del Sur', p: [-320, 45, 420], t: [-388, 0, 344] },
  { n: 'Casa de Gobierno y Comedias', p: [-560, 70, -60], t: [-623, 0, -180] },
  { n: 'Hospital de Caridad', p: [-1030, 60, -60], t: [-1093, 0, -141] },
  { n: 'Fuerte de San José', p: [-1110, 70, -230], t: [-1180, 0, -318] },
];
const sel = $('#recorridos');
RECORRIDOS.forEach((r, i) => { const o = document.createElement('option'); o.value = i; o.textContent = t(r.n); sel.appendChild(o); });
sel.onchange = () => { if (sel.value === '') return; const r = RECORRIDOS[+sel.value]; setMode('aereo'); if (r.n === 'Puerta de la Ciudadela') flyTo(puertaAhora(r.p), puertaAhora(r.t)); else flyTo(r.p, r.t); sel.value = ''; };

let fly = null;
let giro = null;
// v50 (Gus: «la cámara recorra la calle San Carlos hasta la Puerta de la Ciudadela»; antes, v47 360° y v49 giro a la Puerta):
// 1) baja desde donde esté hasta la entrada oeste de San Carlos; 2) avanza por encima de la calle, como un dron a ~35 m
// del suelo, y frena de frente a la Puerta. La calle San Carlos es z = 0 de punta a punta; la Puerta está en x = 0.
const SAN_CARLOS = { x0: -900, x1: 0, atras0: 150, atras1: 100, alto0: 75, alto1: 36, mira: 6 };
function camaraSanCarlos(s) {
  const C = SAN_CARLOS, L = THREE.MathUtils.lerp;
  const xt = L(C.x0, C.x1, s), xc = xt - L(C.atras0, C.atras1, s);
  // el suelo sube y baja (la ciudad está sobre una loma): la cámara toma el más alto entre ella y el blanco
  let suelo = -Infinity; for (let k = 0; k <= 4; k++) suelo = Math.max(suelo, alturaEn(L(xc, xt, k / 4), 0));
  return { p: new THREE.Vector3(xc, suelo + L(C.alto0, C.alto1, s), 0), t: new THREE.Vector3(xt, alturaEn(xt, 0) + C.mira, 0) };
}
function irAPuerta(durBajar = 2, durCalle = 6.5) {
  fly = null;
  const a = camaraSanCarlos(0);
  giro = { t0: performance.now(), durBajar, dur: durBajar + durCalle, p0: camera.position.clone(), b0: map.target.clone(), pa: a.p, ta: a.t };
}
for (const ev of ['pointerdown', 'wheel', 'touchstart']) labelRenderer.domElement.addEventListener(ev, () => { giro = null; }, { passive: true });
function flyTo(p, t, dur = 1.8) {
  // el blanco se apoya en el suelo (relieve) y la cámara sube lo mismo
  const h = alturaEn(t[0], t[2]) - t[1];
  fly = { p0: camera.position.clone(), t0: map.target.clone(), p1: new THREE.Vector3(p[0], p[1] + h, p[2]), t1: new THREE.Vector3(t[0], t[1] + h, t[2]), k: 0, dur };
}

function toast(msg) {
  const el = $('#toast'); el.textContent = t(msg); el.classList.add('visible');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('visible'), 3800);
}

function fuentesHTML(ids = []) {
  if (!ids.length) return `<p class="tenue">${t('Sin fuente directa.')}</p>`;
  return '<ul class="fuentes">' + ids.map((id) => {
    const f = FUENTES[id]; if (!f) return '';
    const link = f.url ? `<a href="${f.url}" target="_blank" rel="noopener">${t('enlace')}</a>` : '';
    const arch = f.archivo ? `<a href="${f.archivo}" target="_blank">${t('archivo')}</a>` : '';
    return `<li><b>${id}</b> ${f.titulo}${f.autor ? ' — ' + f.autor : ''} ${[link, arch].filter(Boolean).join(' · ')}${f.nota ? `<br><span class="tenue">${t(f.nota)}</span>` : ''}</li>`;
  }).join('') + '</ul>';
}

// v51 (Gus: «al darle clic en los lugares históricos, info del lugar y una foto del lugar en ese año»).
// La ficha abre con la imagen de época más cercana al año de la línea de tiempo (1810 si está apagada).
// Si la más cercana está lejos de ese año, lo dice: no hay fotos de Montevideo antes de la década de 1840.
let anioVista = 1810;
const idDeInfo = (info) => Object.keys(W.groups).find((k) => W.groups[k].userData.info === info);
function fotoDelAnio(fotos, a) {
  let mejor = null, dmin = Infinity;
  for (const f of fotos) {
    let d;
    if (f.anio != null) d = Math.abs(f.anio - a);
    else if (f.rango) { const [d0, d1] = [f.rango[0] ?? -Infinity, f.rango[1] ?? Infinity]; d = 12 + (a < d0 ? d0 - a : a > d1 ? a - d1 : 0); }   // sin fecha exacta: pesa menos
    else continue;
    if (d < dmin) { dmin = d; mejor = f; }
  }
  return mejor;
}
const creditoFoto = (f) => [f.autor, f.fecha].filter(Boolean).join(', ') + (f.licencia ? ' · ' + (f.url ? `<a href="${f.url}" target="_blank" rel="noopener">${t(f.licencia)}</a>` : t(f.licencia)) : '') + (f.catalogo ? ` · <a href="${f.catalogo}" target="_blank" rel="noopener">${t('ficha del CdF')}</a>` : '');
function figuraEpoca(f, a, soloFecha = false) {
  const fecha = t(f.fecha);
  const titulo = soloFecha ? fecha : f.anio != null
    ? (Math.abs(f.anio - a) <= 3 ? t('Así se veía ({f})', { f: fecha }) : t('La imagen más cercana a {a} es de {f}', { a, f: fecha }))
    : t('Fecha incierta: {f}', { f: fecha });
  const pie = t(f.pie);
  return `<figure class="foto epoca"><p class="epoca-titulo">${titulo}</p><a href="${f.archivo}" target="_blank" rel="noopener"><img src="${f.archivo}" alt="${pie}"></a><figcaption>${pie} <span>${creditoFoto(f)}</span></figcaption></figure>`;
}
function galeriaEpoca(fotos, actual) {
  const otras = fotos.filter((f) => f !== actual);
  if (!otras.length) return '';
  return `<h3>${t('Otras imágenes')}</h3><div class="galeria">${otras.map((f) => `<button type="button" data-foto="${f.archivo}" title="${t(f.fecha)}: ${t(f.pie)}"><img src="${f.archivo}" alt="" loading="lazy"><span>${f.anio ?? t('s. f.')}</span></button>`).join('')}</div>`;
}

function showInfo(info) {
  const c = CERTEZA[info.certeza] || CERTEZA.conjetural;
  const fe = FOTOS_EPOCA[idDeInfo(info)] || [];
  const fa = fotoDelAnio(fe, anioVista);
  const extra = [info.notasMedidas, info.nota, info.notaBaluartes].filter(Boolean).map((x) => `<p class="nota">${t(x)}</p>`).join('');
  $('#info-cuerpo').innerHTML = `
    <h2>${t(info.nombre)}</h2>
    <span class="badge" style="--c:${c.color}">${t(c.etiqueta)}</span>
    ${info.fechas ? `<p class="fechas">${t(info.fechas)}</p>` : ''}
    ${fa ? figuraEpoca(fa, anioVista) : ''}
    <p>${t(info.descripcion || '')}</p>
    ${(info.fotos || []).map((f) => `<figure class="foto"><a href="${f.archivo}" target="_blank" rel="noopener"><img src="${f.archivo}" alt="${t(f.pie || info.nombre)}" loading="lazy"></a><figcaption>${t(f.pie || '')}${f.autor || f.fecha ? ` <span>${[f.autor, f.fecha].filter(Boolean).join(', ')}</span>` : ''}${f.licencia ? ` · ${f.url ? `<a href="${f.url}" target="_blank" rel="noopener">${f.licencia}</a>` : f.licencia}` : ''}</figcaption></figure>`).join('')}
    ${extra}
    ${galeriaEpoca(fe, fa)}
    <h3>${t('Fuentes')}</h3>${fuentesHTML(info.fuentes)}${fe.length ? `<p class="tenue">${t('Imágenes de época: dominio público, en Wikimedia Commons; la mayoría digitalizadas por el Centro de Fotografía de Montevideo.')}</p>` : ''}`;
  $('#info-cuerpo').querySelector('.galeria')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-foto]'); if (!b) return;
    const f = fe.find((x) => x.archivo === b.dataset.foto);
    const fig = $('#info-cuerpo').querySelector('.foto.epoca');
    const nueva = document.createElement('div'); nueva.innerHTML = figuraEpoca(f, f.anio ?? anioVista, true);
    if (fig) fig.replaceWith(nueva.firstElementChild); else $('#info-cuerpo .fechas, #info-cuerpo .badge')?.after(nueva.firstElementChild);
    $('#info-cuerpo').scrollTop = 0;
  });
  $('#info').classList.add('abierto');
  if (mode === 'caminar' && !isTouch) document.exitPointerLock?.();
}


// v0.14 (Gus: «al abrir un popup con la info mía, la web y un mail para contactarme si tienen más información»).
// Se muestra cada vez que se abre el mapa y queda al final de «Fuentes y método».
// (cada párrafo pasa por t(): la traducción está en js/i18n_en.js)
const AUTOR_HTML = () => `
    <div class="autor">
      <img src="fotos/autor.jpg" alt="Gustavo Rodríguez" width="120" height="120">
      <div>
        <p>${t('Soy <b>Gustavo Rodríguez</b>, Gus. Hace más de 17 años que desarrollo software y me sigue gustando lo mismo: entender cómo funcionan las cosas y contarlo. Ciudadela 3D nació de esa curiosidad, aplicada a la ciudad donde vivo.')}</p>
      </div>
    </div>
    <p>${t('Es un proyecto personal, no un trabajo académico. No soy historiador: armé esta reconstrucción de Montevideo hacia 1810 con planos, catastros y fuentes libres, y por eso cada pieza dice de dónde sale y qué tan segura es. Lo que no tiene fuente está marcado como supuesto.')}</p>
    <p>${t('Si encontrás un error, tenés un plano, fotos o un dato que me falta, escribime desde el formulario. Más sobre mí y otros proyectos en <a href="https://gustavguez.com" target="_blank" rel="noopener">gustavguez.com</a>.')}</p>
    <p class="autor-links"><button type="button" class="boton" data-contacto>${t('Escribime')}</button> <a class="boton" href="https://gustavguez.com" target="_blank" rel="noopener">gustavguez.com</a></p>`;
function showBienvenida() {
  // v54: el selector de idioma va arriba de todo (Gus: «en la bienvenida y en la UI un switch a inglés»)
  $('#modal-cuerpo').innerHTML = `${selectorIdioma({ completo: true, enBienvenida: true })}<h2>${t('Montevideo amurallado')}</h2>${AUTOR_HTML()}<p class="credito">${t('El dibujo a tinta, la línea de tiempo y buena parte del método vienen del <a href="https://baires.mormon.garden" target="_blank" rel="noopener">visor de Buenos Aires de 1867</a> de @mormonnegro (<a href="https://github.com/mormonnegro/baires-interactivo" target="_blank" rel="noopener">código MIT</a>).')}</p><div class="empezar-pie"><button type="button" id="empezar" class="boton lleno">${t('Entrar al mapa')}</button><button type="button" id="empezar-esquina" class="boton">${t('Ver tu esquina en 1810')}</button><button type="button" id="empezar-asalto" class="boton">${t('El asalto de 1807')}</button></div>`;   // v52: fijo al pie (Gus: en el celular no se veía)
  $('#modal').classList.add('abierto', 'bienvenida');
  // v47-49 (Gus): al entrar, la cámara gira y se acerca hasta quedar de frente a la Puerta de la Ciudadela
  $('#empezar-esquina').onclick = () => { $('#modal').classList.remove('abierto', 'bienvenida'); esquina.abrir(); };
  $('#empezar-asalto').onclick = () => asalto.empezar();
  $('#empezar').onclick = () => { $('#modal').classList.remove('abierto', 'bienvenida'); if (mode === 'aereo') irAPuerta(); };
}

// Formulario de contacto (Gus: reclamos, mejoras, bugs y fotos de lugares, sin publicar su mail).
// Lo recibe Netlify Forms: el <form name="contacto"> oculto de index.html es el que Netlify detecta al publicar.
function showContacto() {
  const donde = $('#donde')?.textContent.trim();
  $('#modal-cuerpo').innerHTML = `
    <h2>${t('Escribime')}</h2>
    <p>${t('Contame si algo está mal o no anda, qué te gustaría que tenga, o mandame fotos de un lugar. Me llega directo.')}</p>
    <form id="form-contacto" name="contacto" method="POST" data-netlify="true" netlify-honeypot="bot-field">
      <input type="hidden" name="form-name" value="contacto">
      <input type="hidden" name="contexto" value="${`${t('Año')} ${anioVista}${donde ? `. ${donde}` : ''}`.replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`)}">
      <p hidden><label>${t('No completar:')} <input name="bot-field"></label></p>
      <label>${t('Tipo')}<select name="tipo" required>
        <option value="">${t('Elegí uno…')}</option>
        <option value="Reclamo">${t('Reclamo o pedido de cambio')}</option>
        <option value="Mejora">${t('Mejora o aporte (fotos, datos de un lugar)')}</option>
        <option value="Bug">${t('Bug: algo no anda')}</option>
      </select></label>
      <label>${t('Tu mail')}<input type="email" name="email" required autocomplete="email" placeholder="${t('para poder responderte')}"></label>
      <label>${t('Link a fotos')} <small>${t('(opcional: carpeta de Google Drive o OneDrive)')}</small><input type="url" name="fotos" inputmode="url" placeholder="https://"></label>
      <label>${t('Mensaje')}<textarea name="mensaje" rows="5" required placeholder="${t('Qué lugar, qué ves mal o qué sugerís')}"></textarea></label>
      <button type="submit" class="boton lleno">${t('Enviar')}</button>
      <p class="tenue" id="contacto-estado" aria-live="polite"></p>
    </form>`;
  const f = $('#form-contacto');
  f.addEventListener('keydown', (e) => e.stopPropagation());   // que escribir no mueva la cámara ni abra el buscador
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const estado = $('#contacto-estado'), btn = f.querySelector('button[type="submit"]');
    btn.disabled = true; estado.textContent = t('Enviando…');
    try {
      const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() });
      if (!r.ok) throw new Error(r.status);
      $('#modal-cuerpo').innerHTML = `<h2>${t('¡Gracias!')}</h2><p>${t('Me llegó tu mensaje. Si hace falta, te respondo al mail que dejaste.')}</p>`;
    } catch {
      btn.disabled = false; estado.textContent = t('No se pudo enviar. Probá de nuevo en un rato.');
    }
  });
  $('#modal').classList.remove('bienvenida');
  $('#modal').classList.add('abierto');
  if (mode === 'caminar' && !isTouch) document.exitPointerLock?.();
  f.querySelector('select').focus({ preventScroll: true });
}
$('#modal-cuerpo').addEventListener('click', (e) => { if (e.target.closest('[data-contacto]')) showContacto(); });

function showFuentes() {
  const leg = Object.values(CERTEZA).map((c) => `<li><span class="dot" style="background:${c.color}"></span>${c.etiqueta}</li>`).join('');
  $('#modal-cuerpo').innerHTML = `
    <h2>${t('Fuentes y método')}</h2>
    <p>${t(META.nota)}</p>
    <p>${t('Cada elemento del modelo tiene un <b>grado de certeza</b> (activá "Certeza" para verlo en colores):')}</p>
    <ul class="leyenda">${leg}</ul>
    <p class="tenue">${t('Documentado: forma y posición apoyadas en fuente directa. Aproximado: existe en las fuentes pero su forma o medidas se estimaron. Conjetural: reconstrucción plausible sin fuente directa (por ejemplo, las casas, que se generan por manzana y no representan lotes reales).')}</p>
    <h3>${t('Cómo está hecho')}</h3>
    <p>${t('La ciudad está dibujada a tinta sobre un plano de 1810 que se hizo con los mismos datos del modelo (no es un documento de época). La forma de dibujar y muchas ideas —«Ver lo de hoy», el color, el plano, el buscador, la línea de tiempo, el relieve y los patios— se tomaron del <a href="https://baires.mormon.garden" target="_blank" rel="noopener">visor de Buenos Aires de 1867 de @mormonnegro</a> (S33, <a href="https://github.com/mormonnegro/baires-interactivo" target="_blank" rel="noopener">código MIT</a>).')}</p>
    <p>${t('El cielo, las nubes, los reflejos del río, las sombras y el dibujo de cada piedra de la muralla son <b>ambientación</b>: no representan un día documentado ni el despiezo real de los muros.')}</p>
    <p>${t('La cuadrícula se calzó contra las calles de hoy de la Intendencia (S34): giro de {giro}° y posición medida de cada calle. El relieve sale de las curvas de nivel municipales (S35) y es aproximado. El origen de coordenadas es la Puerta de la Ciudadela ({origen}).', { giro: EN_INGLES ? String(Math.abs(GEO.ajuste.rotacion)) : String(Math.abs(GEO.ajuste.rotacion)).replace('.', ','), origen: GEO.origenLatLon.join(', ') })}</p>
    <h3>${t('Dato y supuesto')}</h3>
    <p>${t('Las casas, los árboles, las parras y los aljibes de los patios son <b>supuestos</b>: se generan por manzana y no son lotes reales. La excepción son nueve manzanas del sureste (entre Misiones, Rincón, J. C. Gómez y Reconquista): ahí las casas siguen lo edificado en el catastro de Juan Capurro de c. 1867 (S40), lote por lote, con sus patios. Es la ciudad de 1867, no la de 1810; las alturas son supuestas. La línea de tiempo sólo saca lo que todavía no existía o ya no existía; no agrega lo que se construyó después de 1810.')}</p>
    <h3>${t('Todas las fuentes')}</h3>${EN_INGLES ? `<p class="tenue">${t('Las fuentes se citan como están publicadas, casi todas en español.')}</p>` : ''}${fuentesHTML(Object.keys(FUENTES))}
    <h3>${t('Quién lo hizo')}</h3>${AUTOR_HTML()}
    <p class="tenue">${t('Versión {v}. Los datos están en <code>js/data.js</code> para poder corregirlos.', { v: META.version })}</p>`;
  $('#modal').classList.remove('bienvenida');
  $('#modal').classList.add('abierto');
}

// ---------------------------------------------------------------- CAPA DE CERTEZA
let certezaOn = false;
const certMats = Object.fromEntries(Object.entries(CERTEZA).map(([k, v]) => [k, tinta.preparar(Object.assign(new THREE.MeshLambertMaterial({ color: v.color, side: THREE.DoubleSide }), { userData: { tipo: 'crudo' } }))]));
function toggleCerteza() {
  aparecer.terminar();
  certezaOn = !certezaOn;
  $('#btn-certeza').classList.toggle('activo', certezaOn); document.body.classList.toggle('certeza', certezaOn);
  $('#leyenda').classList.toggle('oculto', !certezaOn);
  for (const g of Object.values(W.groups)) {
    const lvl = g.userData.certeza;
    g.traverse((m) => {
      if (!m.isMesh) return;
      if (certezaOn) { m.userData.orig = m.material; m.material = certMats[m.userData.certeza || g.userData.capa || lvl] || certMats.conjetural; }
      else if (m.userData.orig) m.material = m.userData.orig;
    });
  }
  // La Puerta es documentada pero sus hojas de madera y el escudo son conjeturales
  toast(certezaOn ? 'Capa de certeza: verde documentado, amarillo aproximado, rojo conjetural, gris ambientación genérica (casas generadas).' : 'Colores reales.');
}
$('#leyenda').innerHTML = Object.values(CERTEZA).map((c) => `<span><i style="background:${c.color}"></i>${t(c.etiqueta)}</span>`).join('');

// ---------------------------------------------------------------- MODOS
function setMode(m) {
  mode = m;
  document.body.dataset.modo = m;
  $('#pausa').classList.remove('abierto');
  if (m === 'aereo') {
    if (document.pointerLockElement) document.exitPointerLock();
    map.enabled = true;
    // ubicar la cámara aérea sobre el caminante
    if (lastWalkPos) { map.target.copy(lastWalkPos); camera.position.copy(lastWalkPos).add(new THREE.Vector3(60, 80, 90)); }
    camera.up.set(0, 1, 0); map.update();
    scene.fog.near = 900; scene.fog.far = 6000;
  } else {
    map.enabled = false;
    scene.fog.near = 250; scene.fog.far = 2600;
  }
  labels.forEach((l) => (l.o.visible = m === 'aereo'));
  if (m !== 'aereo') resaltar(null);
}
let lastWalkPos = null;

function startWalk(resume = false, at = null) {
  if (at) { player.pos.copy(at); player.vy = 0; }
  else if (!resume && mode !== 'caminar' && !lastWalkPos) { player.pos.set(-70, 0, 0); player.yaw = -Math.PI / 2; player.pitch = 0.08; }
  player.pos.y = groundAt(player.pos.x, player.pos.z, alturaEn(player.pos.x, player.pos.z) + 50) ?? alturaEn(player.pos.x, player.pos.z);
  setMode('caminar');
  if (!isTouch) renderer.domElement.requestPointerLock?.();
  if (!resume) toast(isTouch ? 'Joystick a la izquierda para moverte; arrastrá a la derecha para mirar.' : 'WASD para moverte, mouse para mirar, E para interactuar, Esc para pausar.');
}

document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && mode === 'caminar' && !isTouch && !$('#info').classList.contains('abierto') && !ficha.classList.contains('abierto')) $('#pausa').classList.add('abierto');
});
renderer.domElement.addEventListener('click', () => { if (mode === 'caminar' && !isTouch && !document.pointerLockElement) renderer.domElement.requestPointerLock?.(); });
document.addEventListener('mousemove', (e) => {
  if (mode !== 'caminar' || !document.pointerLockElement) return;
  player.yaw -= e.movementX * 0.0022;
  player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -1.45, 1.45);
});
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (e.code === 'KeyE' && mode === 'caminar') doAction();
  if (e.code === 'Space' && mode === 'caminar') { jump(); e.preventDefault(); }
  if (e.code === 'KeyM') alternarMapa();
  if (e.code === 'KeyC') toggleCerteza();
  if (e.code === 'KeyV') (mode === 'caminar' ? setMode('aereo') : startWalk());
});
addEventListener('keyup', (e) => { keys[e.code] = false; });

// Un toque (sin arrastrar) en la vista desde arriba (lo usaba el juego de la v0.5; queda el gancho)
{
  let ab = null;
  labelRenderer.domElement.addEventListener('pointerdown', (e) => { ab = [e.clientX, e.clientY]; });
  labelRenderer.domElement.addEventListener('pointerup', (e) => {
    if (!ab || mode !== 'aereo' || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 6) return;
    const p = pickGround(e.clientX, e.clientY); if (p && interfaz?.app.alTocar?.(p)) e.stopPropagation();
  });
}
// Doble clic en vista aérea: caminar aquí
// ---------------------------------------------------------------- IR A UN LUGAR (v53)
// Gus: «el buscador, al clickear un resultado, tiene que ir hasta el edificio, hacer zoom y dejarlo abierto».
// Vuela hasta el edificio con una distancia según su tamaño, lo deja resaltado y abre su ficha. El blanco se corre
// para que el edificio quede en la parte de la pantalla que la ficha no tapa (a la izquierda en la compu, arriba en el celular).
function primerAnio(an) {
  // anios: [desde, hasta] o lista de tramos; el primer año en que existe (o el último si sólo hay «hasta»)
  const t = Array.isArray(an?.[0]) ? an[0] : an;
  if (!t) return 1810;
  return t[0] != null ? Math.max(t[0], 1724) : Math.min(t[1] ?? 1810, 1810);
}
function irALugar(id) {
  const g = W.groups[id]; if (!g) return false;
  const info = g.userData.info;
  if (mode !== 'aereo') setMode('aereo');
  const bb = new THREE.Box3();
  g.traverse((m) => { if (m.isMesh && !m.userData.sinCaja) bb.expandByObject(m); });
  if (bb.isEmpty()) return false;
  const c = bb.getCenter(new THREE.Vector3()), tam = bb.getSize(new THREE.Vector3());
  let [cx, cz] = info.pos || [c.x, c.z];
  const lado = Math.min(Math.max(tam.x, tam.z, tam.y * 1.5), 400);
  const d = THREE.MathUtils.clamp(lado * 1.9, 70, 650);
  // mirar desde el lado de donde está la cámara ahora, a unos 35° de altura
  const v = camera.position.clone().sub(map.target); v.y = 0; if (v.lengthSq() < 1) v.set(-1, 0, 0); v.normalize();
  const altura = d * 0.58, horiz = d * 0.82;
  const ty = Math.max(bb.min.y + tam.y * 0.35, alturaEn(cx, cz));
  // corrimiento: unidades del mundo por pixel a la distancia d
  const upp = (2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / innerHeight;
  const derecha = new THREE.Vector3(v.z, 0, -v.x);   // a la derecha de la vista (v apunta del blanco a la cámara)
  const movil = innerWidth <= 640 || innerWidth < innerHeight;
  let off = new THREE.Vector3();
  if (movil) off = v.clone().multiplyScalar(innerHeight * 0.28 * upp * 1.4);          // la ficha tapa abajo: el edificio sube
  else off = derecha.clone().multiplyScalar(Math.min(420, innerWidth * 0.33) / 2 * upp); // la ficha tapa a la derecha: el edificio va a la izquierda
  const tx = cx + off.x, tz = cz + off.z;
  fly = null; giro = null;
  fly = { p0: camera.position.clone(), t0: map.target.clone(), p1: new THREE.Vector3(tx + v.x * horiz, ty + altura, tz + v.z * horiz), t1: new THREE.Vector3(tx, ty, tz), k: 0, dur: 1.8 };
  // si en el año elegido el lugar no existía, la línea de tiempo salta a un año en que sí
  if (!g.visible) app.irAlAnio?.(primerAnio(g.userData.info.anios ?? g.userData.anios));
  resaltadoFijo = id; resaltar(id);
  setTimeout(() => showInfo(info), 700);
  return true;
}

// ---------------------------------------------------------------- RESALTAR AL PASAR EL MOUSE (v48)
// Gus: «al pasar el mouse sobre el edificio resaltarlo de alguna forma». Encima de cada malla del grupo va
// una copia que comparte la geometría, pintada de rojo translúcido (no pasa por la tinta). Las casas y el
// suelo tapan: si el rayo toca primero una casa, no se resalta lo de atrás.
const RESALTE = new THREE.MeshBasicMaterial({ color: 0xc0391b, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const grupoDeMalla = new Map();
const mallasHover = [];
for (const [id, g] of Object.entries(W.groups)) {
  const conCartel = !skipLabels.has(id);
  g.traverse((m) => { if (m.isMesh) { mallasHover.push(m); if (conCartel) grupoDeMalla.set(m, id); } });
}
let resaltado = null, copias = [], resaltadoFijo = null;   // v53: lo buscado queda resaltado mientras su ficha está abierta
function resaltar(id) {
  if (id == null) id = resaltadoFijo;
  if (id === resaltado) return;
  for (const c of copias) c.parent?.remove(c);
  copias = []; resaltado = id;
  for (const l of labels) l.div?.classList.toggle('resaltado', l.grupo === id && !!id);
  labelRenderer.domElement.style.cursor = id ? 'pointer' : '';
  const mallas = []; if (id) W.groups[id].traverse((m) => { if (m.isMesh) mallas.push(m); });   // primero juntar: la copia es hija y el recorrido no debe verla
  for (const m of mallas) {
    const c = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, RESALTE, m.count) : new THREE.Mesh(m.geometry, RESALTE);
    if (m.isInstancedMesh) c.instanceMatrix = m.instanceMatrix;
    c.raycast = () => {}; c.renderOrder = 5; m.add(c); copias.push(c);
  }
  pedirDibujo();
}
const visibleDel = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
let _hoverT = 0;
labelRenderer.domElement.addEventListener('pointermove', (e) => {
  if (isTouch || e.pointerType === 'touch' || mode !== 'aereo' || e.buttons || tinta.U.uAcostar.value > 0.5) return;
  if (e.target.closest?.('.label')) return;
  const ahora = performance.now(); if (ahora - _hoverT < 50) return; _hoverT = ahora;
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  ray.firstHitOnly = false;
  const h = ray.intersectObjects(mallasHover, false).find((h) => visibleDel(h.object));
  ray.firstHitOnly = true;
  resaltar(h ? grupoDeMalla.get(h.object) ?? null : null);
});
labelRenderer.domElement.addEventListener('pointerleave', () => resaltar(null));
// clic sobre lo resaltado abre su ficha; no si fue un arrastre ni la primera mitad de un doble clic (caminar ahí)
let _abajo = null, _clicT = 0;
labelRenderer.domElement.addEventListener('pointerdown', (e) => { _abajo = [e.clientX, e.clientY]; }, { capture: true });
labelRenderer.domElement.addEventListener('click', (e) => {
  if (!resaltado || mode !== 'aereo' || e.target.closest?.('.label') || !_abajo || Math.hypot(e.clientX - _abajo[0], e.clientY - _abajo[1]) > 5) return;
  const id = resaltado; clearTimeout(_clicT);
  _clicT = setTimeout(() => showInfo(W.groups[id].userData.info), 280);
});
labelRenderer.domElement.addEventListener('dblclick', () => clearTimeout(_clicT));
setTimeout(() => bvh(mallasHover), 2500);

labelRenderer.domElement.addEventListener('dblclick', (e) => {
  if (mode !== 'aereo' || document.body.classList.contains('juego') || tinta.U.uAcostar.value > 0.5) return;
  const p = pickGround(e.clientX, e.clientY);
  if (p) { startWalk(false, p); }
});
function pickGround(cx, cy) {
  const v = new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(v, camera); ray.far = 20000;
  if (tinta.U.uAcostar.value > 0.5) { const q = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), q) ? q : null; }
  const h = ray.intersectObjects(W.walkables, false)[0];
  return h ? h.point.clone() : null;
}

// ---------------------------------------------------------------- CONTROLES TÁCTILES
const joy = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
const look = { id: null, lx: 0, ly: 0 };
if (isTouch) document.body.classList.add('tactil');
const joyEl = $('#joystick'), knob = $('#knob');
const touchLayer = $('#touch-capa');
function moveJoy(t) {
  let dx = t.clientX - joy.cx, dy = t.clientY - joy.cy; const d = Math.hypot(dx, dy), m = 55;
  if (d > m) { dx *= m / d; dy *= m / d; }
  joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px, ${dy}px)`;
}
touchLayer.addEventListener('touchstart', (e) => {
  for (const t of e.changedTouches) {
    if (t.clientX < innerWidth * 0.45 && joy.id === null) {
      // joystick anclado: el centro es siempre el del círculo fijo de la esquina
      const r = joyEl.getBoundingClientRect();
      joy.id = t.identifier; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
      joyEl.classList.add('activo');
      moveJoy(t);
    } else if (look.id === null) { look.id = t.identifier; look.lx = t.clientX; look.ly = t.clientY; }
  }
  e.preventDefault();
}, { passive: false });
touchLayer.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) moveJoy(t);
    else if (t.identifier === look.id) {
      player.yaw -= (t.clientX - look.lx) * 0.005; player.pitch = THREE.MathUtils.clamp(player.pitch - (t.clientY - look.ly) * 0.005, -1.4, 1.4);
      look.lx = t.clientX; look.ly = t.clientY;
    }
  }
  e.preventDefault();
}, { passive: false });
const endTouch = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; joyEl.classList.remove('activo'); }
    if (t.identifier === look.id) look.id = null;
  }
};
touchLayer.addEventListener('touchend', endTouch); touchLayer.addEventListener('touchcancel', endTouch);
$('#t-accion').addEventListener('click', () => doAction());
$('#t-correr').addEventListener('click', () => { player.run = !player.run; $('#t-correr').classList.toggle('activo', player.run); });
$('#t-saltar').addEventListener('click', () => jump());
$('#t-aereo').addEventListener('click', () => setMode('aereo'));
$('#t-info').addEventListener('click', () => { const n = nearestLandmark(); if (n) showInfo(n); });

// ---------------------------------------------------------------- FÍSICA SIMPLE
const DOWN = new THREE.Vector3(0, -1, 0);
// v0.9: lo que el año elegido esconde (las casas de 1810 en 2026, los edificios de hoy en 1810) no se pisa
// ni choca: el rayo de three.js no mira si el objeto está visible, así que se filtra acá.
function seVe(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
function groundAt(x, z, fromY) {
  ray.set(new THREE.Vector3(x, fromY, z), DOWN); ray.far = 80;
  const h = ray.intersectObjects(bvh(W.walkables), false).find((i) => seVe(i.object));
  return h ? h.point.y : null;
}
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3();
function blocked(from, dx, dz) {
  const len = Math.hypot(dx, dz); if (len < 1e-6) return false;
  _d.set(dx / len, 0, dz / len);
  for (const hgt of [0.7, 1.5]) {
    _o.set(from.x, from.y + hgt, from.z);
    ray.set(_o, _d); ray.far = len + 0.35;
    // los edificios de hoy no tienen puertas: si uno quedó adentro (por ejemplo al pasar de 1810 a 2026),
    // sus paredes no frenan desde adentro hacia afuera (la cara que se ve desde adentro es la de atrás)
    if (ray.intersectObjects(bvh(W.colliders), false).some((i) => seVe(i.object) && !(i.object.userData.salible && i.face && _n.copy(i.face.normal).transformDirection(i.object.matrixWorld).dot(_d) > 0))) return true;
  }
  return false;
}
function tryMove(dx, dz) {
  const p = player.pos;
  for (const [mx, mz] of [[dx, 0], [0, dz]]) {
    if (!mx && !mz) continue;
    if (blocked(p, mx, mz)) continue;
    const g = groundAt(p.x + mx, p.z + mz, p.y + 1.1);
    if (g === null) continue;              // agua / vacío
    if (g > p.y + 0.6) continue;           // escalón demasiado alto
    if (underTerrain(p.x + mx, p.z + mz, p.y)) continue; // no meterse por debajo del suelo (foso)
    p.x += mx; p.z += mz;
  }
}
// Si arriba del punto destino hay terreno por encima de la cabeza, el paso iría "por debajo del suelo".
function underTerrain(x, z, y) {
  ray.set(new THREE.Vector3(x, y + 60, z), DOWN); ray.far = 120;
  const h = ray.intersectObjects(bvh(W.terrainMeshes), false).find((i) => seVe(i.object));
  return !!h && h.point.y > y + 0.6;
}
function jump() { if (player.onGround) { player.vy = 4.3; player.onGround = false; } }

// ---------------------------------------------------------------- BOTE (v0.9, juego)
// Un bote de remos atado al Muelle Viejo: se rema por la bahía hasta los barcos fondeados y se sube a bordo.
// Es ambientación: ni el bote ni los barcos representan embarcaciones concretas.
const _bf = new THREE.Vector3();
function esAgua(x, z) { const g = groundAt(x, z, 12); return g === null || g < -0.6; }
function barcoCerca(x, z, margen = 0) {
  let best = null, bd = Infinity;
  for (const B of W.barcos) { if (!seVe(B.S)) continue; const d = Math.hypot(B.S.position.x - x, B.S.position.z - z); if (d < 17 * B.escala + margen && d < bd) { bd = d; best = B; } }
  return best;
}
function subirAlBote() {
  const o = W.bote.obj;
  player.bote = { x: o.position.x, z: o.position.z, yaw: o.rotation.y, v: 0 };
  W.bote.remando = true; W.bote.junto = null;
  player.yaw = o.rotation.y - Math.PI / 2; player.pitch = 0.02;   // mirando a proa
  juego?.evento('bote');
  return { toast: (isTouch ? 'Joystick: arriba y abajo para remar, a los costados para girar.' : 'W y S para remar, A y D para girar, el mouse para mirar.') + ' Acercate a un barco para subir a bordo. El bote y los barcos son ambientación: no son embarcaciones concretas de la época.' };
}
function bajarATierra() {
  const b = player.bote, hx = Math.cos(b.yaw), hz = -Math.sin(b.yaw);
  let dest = null;
  if (Math.hypot(b.x - W.bote.casa[0], b.z - W.bote.casa[1]) < 12) dest = W.bote.muelle;
  for (let d = 2; !dest && d <= 9; d += 1) for (const [ax, az] of [[hx, hz], [-hz, hx], [hz, -hx], [-hx, -hz]]) {
    const x = b.x + ax * d, z = b.z + az * d, g = groundAt(x, z, 12);
    if (g !== null && g > -0.6 && g < 4) { dest = [x, z]; break; }
  }
  if (!dest) return { toast: 'Acá no hay dónde bajar: acercate más a la costa o al muelle.' };
  player.bote = null; W.bote.remando = false;
  startWalk(true, new THREE.Vector3(dest[0], 0, dest[1]));
  return { toast: 'En tierra.' };
}
function subirABordo(B) {
  const b = player.bote; player.bote = null; W.bote.junto = B;
  B.S.updateMatrixWorld();
  const p = new THREE.Vector3(0, 3, 0).applyMatrix4(B.S.matrixWorld);
  startWalk(true, p);
  juego?.evento('barco');
  return { toast: 'A bordo. Barco genérico de la época (ambientación): no es una embarcación concreta. Para volver: «Bajar al bote» junto a la borda.' };
}
function bajarAlBote(B) {
  const o = W.bote.obj;
  // el bote espera al costado del barco
  player.bote = { x: o.position.x, z: o.position.z, yaw: o.rotation.y, v: 0 }; W.bote.remando = true; W.bote.junto = null;
  return { toast: 'De vuelta en el bote.' };
}
function updateBote(dt) {
  const b = player.bote, o = W.bote.obj;
  if (!seVe(o)) { player.bote = null; W.bote.remando = false; startWalk(false, new THREE.Vector3(-70, 0, 0)); return; }
  let f = 0, t = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1;
  if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyA || keys.ArrowLeft) t += 1;
  if (keys.KeyD || keys.ArrowRight) t -= 1;
  f -= joy.y; t -= joy.x;
  const run = player.run || keys.ShiftLeft || keys.ShiftRight;
  const vmax = (run ? 6 : 3.5) * (f < 0 ? 0.5 : 1);
  b.v += (f * vmax - b.v) * Math.min(1, dt * 1.2);
  const giro = t * 0.7 * dt * (0.4 + Math.min(1, Math.abs(b.v) / 2));
  b.yaw += giro; player.yaw += giro;
  const hx = Math.cos(b.yaw), hz = -Math.sin(b.yaw), dx = hx * b.v * dt, dz = hz * b.v * dt;
  const sg = Math.sign(b.v) || 1, px = b.x + dx + hx * 2.8 * sg, pz = b.z + dz + hz * 2.8 * sg;
  if (esAgua(px, pz) && !barcoCerca(px, pz, -12) && Math.abs(b.x + dx) < 2600 && Math.abs(b.z + dz) < 2600) { b.x += dx; b.z += dz; }
  else b.v *= -0.2;
  const tt = performance.now() / 1000;
  o.position.set(b.x, -0.95 + Math.sin(tt * 1.3) * 0.05, b.z); o.rotation.set(0, b.yaw, Math.sin(tt * 0.9) * 0.02);
  player.pos.set(b.x, -0.2, b.z);
  camera.position.set(b.x - hx * 0.6, 0.85 + Math.sin(tt * 1.3) * 0.05, b.z - hz * 0.6);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  lastWalkPos = player.pos.clone();
  updatePrompt();
}

function updateWalk(dt) {
  if (player.bote) { updateBote(dt); return; }
  let f = 0, s = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1;
  if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyA || keys.ArrowLeft) s -= 1;
  if (keys.KeyD || keys.ArrowRight) s += 1;
  f -= joy.y; s += joy.x;
  const mag = Math.min(1, Math.hypot(f, s));
  const run = player.run || keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > 0.95;
  const speed = (run ? 7 : 2.6) * dt;
  if (mag > 0.01) {
    const a = Math.atan2(s, f);
    const k = speed * mag;
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
    const dx = (fx * Math.cos(a) + rx * Math.sin(a)) * k, dz = (fz * Math.cos(a) + rz * Math.sin(a)) * k;
    tryMove(dx, dz);
  }
  // gravedad
  const g = groundAt(player.pos.x, player.pos.z, player.pos.y + 0.9);
  player.vy -= 9.8 * dt;
  player.pos.y += player.vy * dt;
  if (g !== null && player.pos.y <= g) { player.pos.y = g; player.vy = 0; player.onGround = true; }
  else if (g === null && player.pos.y < -20) { player.pos.set(-70, 0, 0); player.vy = 0; }
  const bob = mag > 0.01 && player.onGround ? Math.sin(performance.now() / (run ? 90 : 160)) * 0.035 : 0;
  camera.position.set(player.pos.x, player.pos.y + player.eye + bob, player.pos.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  lastWalkPos = player.pos.clone();
  updatePrompt();
}

// ---------------------------------------------------------------- INTERACCIÓN
let currentAction = null;
function updatePrompt() {
  const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  let best = null, bestScore = Infinity;
  for (const it of W.interactables) {
    const d = new THREE.Vector3().subVectors(it.pos, player.pos); d.y = 0;
    const dist = d.length();
    if (dist > it.radio) continue;
    if (Math.abs(it.pos.y - player.pos.y) > 4) continue;
    if (it.obj && !seVe(it.obj)) continue;          // lo que no está en el año elegido no se usa
    const dot = dist > 0.01 ? d.normalize().dot(fwd) : 1;
    if (dot < 0.2 && dist > 2) continue;
    const score = dist * (1.6 - dot);
    if (score < bestScore) { bestScore = score; best = it; }
  }
  // bote y barcos (v0.9, juego)
  if (W.bote && !best) {
    if (player.bote) {
      const B = barcoCerca(player.pos.x, player.pos.z, 6);
      best = B ? { etiqueta: () => 'Subir a bordo del barco', accion: () => subirABordo(B) } : { etiqueta: () => 'Bajar a tierra', accion: () => bajarATierra() };
    } else {
      const o = W.bote.obj, d = Math.hypot(o.position.x - player.pos.x, o.position.z - player.pos.z);
      const B = W.bote.junto;
      if (B && seVe(B.S) && Math.hypot(B.S.position.x - player.pos.x, B.S.position.z - player.pos.z) < 17 * B.escala && player.pos.y > 0.5) best = { etiqueta: () => 'Bajar al bote', accion: () => bajarAlBote(B) };
      else if (seVe(o) && d < 6) best = { etiqueta: () => 'Subir al bote', accion: () => subirAlBote() };
    }
  }
  // al lado de un personaje encontrado: su ficha
  if (!best) { const c = personajeCerca(); if (c) best = { etiqueta: () => t('Ver quién era {n}', { n: c.personaje.nombre }), accion: () => { abrirFicha(c.personaje); return null; } }; }
  // puertas y postigos de las casas (v0.9): la más cercana delante, a menos de 2,6 m
  if (!best && W.aberturas) {
    let ba = null, bs = Infinity;
    for (const a of W.aberturas) {
      const dx = a.centro[0] - player.pos.x, dz = a.centro[1] - player.pos.z, d2 = dx * dx + dz * dz;
      if (d2 > 6.8) continue;
      if (!seVe(a.qb.mesh)) continue;
      const dist = Math.sqrt(d2), dot = dist > 0.01 ? (dx * fwd.x + dz * fwd.z) / dist : 1;
      if (dot < 0.3) continue;
      const sc = dist * (1.6 - dot) + (a.y0 > 3 ? 1.5 : 0);
      if (sc < bs) { bs = sc; ba = a; }
    }
    if (ba) best = { etiqueta: () => t(`${ba.abierta ? 'Cerrar' : 'Abrir'} ${ba.tipo === 'puerta' ? 'la puerta' : ba.tipo === 'ventana' ? 'el postigo' : 'la puerta del balcón'}`), accion: () => abrir(ba) };
  }
  currentAction = best;
  // cañón: apunta adonde mirás (v0.10); E dispara
  if (best?.id === 'canon' && best.obj && W.apuntar) W.apuntar(best.obj, player.yaw + Math.PI / 2, player.pitch + 0.12);
  const el = $('#prompt'); const btn = $('#t-accion');
  if (best) {
    const et = t(best.etiqueta());
    el.innerHTML = (isTouch ? '' : '<kbd>E</kbd> ') + et;
    el.classList.add('visible'); btn.classList.add('listo'); btn.querySelector('span').textContent = et;
  } else {
    el.classList.remove('visible'); btn.classList.remove('listo'); btn.querySelector('span').textContent = t('Acción');
  }
}
// ---------------------------------------------------------------- PUERTAS, POSTIGOS Y PERSONAJES (v0.9)
// La hoja gira 90° hacia adentro sobre su bisagra; detrás queda el vano oscuro (el modelo no tiene interiores).
function abrir(a) {
  const pos = a.qb.mesh.geometry.attributes.position;
  if (!a.orig) {
    // la hoja está en los 6 vértices desde i0; si el relieve partió la malla y se corrieron, se la busca
    const cx = a.bisagra[0] + a.u[0] * a.ancho / 2, cz = a.bisagra[1] + a.u[1] * a.ancho / 2;
    const lejos = (i) => { let x = 0, z = 0; for (let k = 0; k < 6; k++) { x += pos.getX(i + k) / 6; z += pos.getZ(i + k) / 6; } return Math.hypot(x - cx, z - cz); };
    if (a.i0 + 6 > pos.count || lejos(a.i0) > 0.2) {
      a.i0 = -1;
      for (let i = 0; i + 6 <= pos.count; i += 6) if (lejos(i) < 0.2) { a.i0 = i; break; }
      if (a.i0 < 0) return { toast: 'Esta no se puede abrir.' };
    }
    a.orig = Array.from({ length: 6 }, (_, k) => [pos.getX(a.i0 + k), pos.getY(a.i0 + k), pos.getZ(a.i0 + k)]);
  }
  const desde = a.ang || 0, hasta = a.abierta ? 0 : Math.PI / 2 * 0.94;
  a.abierta = !a.abierta;
  if (a.abierta) mostrarInterior(a);
  let t = 0;
  const fn = (dt) => {
    t = Math.min(1, t + dt / 0.6); const th = desde + (hasta - desde) * (1 - (1 - t) * (1 - t)); a.ang = th;
    const c = Math.cos(th), s_ = Math.sin(th), [hx, hz] = a.bisagra, [ux, uz] = a.u, [nx, nz] = a.n;
    for (let k = 0; k < 6; k++) {
      const [x, y, z] = a.orig[k], dx = x - hx, dz = z - hz, au = dx * ux + dz * uz, an = dx * nx + dz * nz;
      // el borde libre (a lo largo de u) va hacia −n: adentro de la casa
      const ru = au * c + an * s_, rn = -au * s_ + an * c;
      pos.setXYZ(a.i0 + k, hx + ru * ux + rn * nx, y, hz + ru * uz + rn * nz);
    }
    pos.needsUpdate = true; pedirDibujo?.();
    if (a.hojaAdentro) { const P = a.hojaAdentro, ru = [ux * c - nx * s_, uz * c - nz * s_], rn = [nx * c + ux * s_, nz * c + uz * s_]; P.matrixAutoUpdate = false; P.matrix.set(ru[0], 0, rn[0], hx, 0, 1, 0, P.position.y, ru[1], 0, rn[1], hz, 0, 0, 0, 1); P.matrixWorldNeedsUpdate = true; }
    if (t >= 1) { W.animators.splice(W.animators.indexOf(fn), 1); if (!a.abierta && a.adentro) a.adentro.visible = false; a.qb.mesh.geometry.boundsTree?.refit(); }
  };
  W.animators.push(fn);
  if (a.personaje && a.abierta && anioActual() >= a.personaje.anios[0] && anioActual() <= a.personaje.anios[1]) mostrarPersonaje(a);
  else if (a.personaje && !a.abierta) ocultarPersonaje(a);
  const hay = a.personaje && anioActual() >= a.personaje.anios[0] && anioActual() <= a.personaje.anios[1];
  juego?.evento('puerta', a);
  return a.abierta && !hay ? { toast: 'Adentro no hay nadie: una pieza vacía, con la luz que entra por la puerta. (No hay datos de cómo era cada casa por dentro.)' } : null;
}
// Pieza detrás de la hoja (v0.10, pedido de Gus): vacía, a oscuras, con la única luz que entra por la
// puerta: un trapecio claro en el piso que se apaga hacia adentro, y las paredes en penumbra. No hay
// muebles porque no hay datos de cómo era cada casa por dentro; si hay un personaje, está ahí parado.
const _matPieza = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
// Las casas no tienen el vano hueco: la puerta está pintada sobre la pared. Un «portal» en el vano borra la
// profundidad (sin pintar nada) y después se dibujan la pieza y el personaje, que sólo se ven por ahí.
const _matPortal = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
_matPortal.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragDepth = 1.0;'); };
_matPortal.customProgramCacheKey = () => 'portal';
_matPortal.depthFunc = THREE.AlwaysDepth;   // con gl_FragDepth la prueba usa el valor escrito (1.0): tiene que pasar siempre
const _matHoja = tinta.preparar(Object.assign(new THREE.MeshLambertMaterial({ color: 0x5b4330 }), { userData: { tipo: 'madera' } }));
const ORDEN_PORTAL = 10, ORDEN_ADENTRO = 11;
function luzPieza(s, t, h, w, hd, piso) {
  // s: a lo largo de la puerta (0 = centro); t: hacia adentro; h: altura sobre el piso
  const abre = w / 2 + t * 0.32, largo = 0.55 + hd * 0.85;
  const enCono = THREE.MathUtils.smoothstep(abre + 0.25 - Math.abs(s), 0, 0.5);
  if (piso) return 0.1 + 0.68 * enCono * Math.exp(-t / largo) + 0.14 * Math.exp(-t / 1.2);
  return 0.11 + 0.3 * Math.exp(-t / 1.8) * (0.55 + 0.45 * Math.exp(-h / 2.5)) + 0.14 * enCono * Math.exp(-t / largo) * Math.exp(-h / 1.5);
}
function mostrarInterior(a) {
  if (!a.adentro) {
    const ys = a.orig.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const [hx, hz] = a.bisagra, [ux, uz] = a.u, [nx, nz] = a.n, w = a.ancho, hd = y1 - y0;
    const piso = a.tipo === 'ventana' ? y0 - 0.95 : y0;                 // bajo un postigo, el piso está a ~1 m del alféizar
    const cx = hx + ux * w / 2, cz = hz + uz * w / 2;
    const ancho = Math.min(w + 2.4, 5.2), hondo = 3.6, alto = Math.max(y1 - piso + 0.7, 3.0), t0 = 0.03;
    const pos = [], col = [], idx = [];
    const cPiso = [0.66, 0.47, 0.34], cCal = [0.94, 0.89, 0.79];
    // un plano subdividido: origen + a*(ds) + b*(dt), con su color de luz por vértice
    function plano(f, na, nb, esPiso, base) {
      const k0 = pos.length / 3;
      for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) {
        const [S, T, H] = f(i / na, j / nb);
        pos.push(cx + ux * S - nx * T, piso + H, cz + uz * S - nz * T);
        const L = luzPieza(S, T - t0, H, w, hd, esPiso);
        col.push(base[0] * L, base[1] * L, base[2] * L);
      }
      for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = k0 + j * (na + 1) + i; idx.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); }
    }
    const A = ancho / 2, T1 = t0 + hondo;
    plano((u, v) => [-A + u * ancho, t0 + v * hondo, 0], 18, 18, true, cPiso);              // piso
    plano((u, v) => [-A + u * ancho, T1, v * alto], 10, 6, false, cCal);                    // pared del fondo
    plano((u, v) => [-A, t0 + u * hondo, v * alto], 10, 6, false, cCal);                    // paredes de los costados
    plano((u, v) => [A, t0 + u * hondo, v * alto], 10, 6, false, cCal);
    plano((u, v) => [-A + u * ancho, t0 + v * hondo, alto], 6, 6, false, [0.55, 0.42, 0.32]); // techo de tirantes, en sombra
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    a.adentro = new THREE.Mesh(geo, _matPieza); a.adentro.renderOrder = ORDEN_ADENTRO; a.adentro.frustumCulled = false;
    // el portal, apenas afuera de la pared, del tamaño del vano
    const o = 0.025, q0 = [hx + nx * o, hz + nz * o], q1 = [hx + ux * w + nx * o, hz + uz * w + nz * o];
    const gp = new THREE.BufferGeometry();
    gp.setAttribute('position', new THREE.Float32BufferAttribute([q0[0], y0, q0[1], q1[0], y0, q1[1], q1[0], y1, q1[1], q0[0], y1, q0[1]], 3));
    gp.setIndex([0, 1, 2, 0, 2, 3]);
    const portal = new THREE.Mesh(gp, _matPortal); portal.renderOrder = ORDEN_PORTAL; portal.frustumCulled = false;
    a.adentro.add(portal);
    // la hoja abierta se vuelve a dibujar encima (el portal borra lo que había en el vano)
    const pivote = new THREE.Group(); pivote.position.set(hx, y0, hz);
    const hoja = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, hd, 0.06), _matHoja); hoja.position.set(w / 2, hd / 2, -0.04); hoja.renderOrder = ORDEN_ADENTRO + 1;
    pivote.add(hoja); a.adentro.add(pivote); a.hojaAdentro = pivote;
    a.qb.mesh.add(a.adentro);   // en las coordenadas de la malla de la casa, y se va con ella en otros años
  }
  a.adentro.visible = true;
}
function anioActual() { const r = document.querySelector('#anio'); return document.body.classList.contains('con-tiempo') && r ? +r.value : 1810; }
// cada personaje, detrás de una puerta de calle al azar (dentro de la ciudad vieja), distinta cada vez
const escondidos = [];
{
  const puertas = (W.aberturas || []).filter((a) => a.tipo === 'puerta' && W.intramuros && pointIn(a.centro, W.intramuros));
  for (const P of PERSONAJES) {
    if (!puertas.length) break;
    const a = puertas.splice(Math.floor(Math.random() * puertas.length), 1)[0];
    a.personaje = P; escondidos.push(a);
  }
}
function pointIn([x, z], poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; }
const encontrados = new Set();
// modo juego: misiones (js/juego.js)
const juego = crearJuego({ W, escondidos, toast, player, anioActual, modo: () => mode, caminar: () => startWalk() });
document.querySelector('#btn-misiones')?.addEventListener('click', () => juego.abrir());
function mostrarPersonaje(a) {
  if (!a.fig) {
    // v0.11: el retrato real en un marco que flota en la pieza, a la altura de los ojos, mirando a la puerta
    a.fig = cuadro(a.personaje);
    a.fig.userData.orden = ORDEN_ADENTRO + 1;                  // se ve por el portal del vano
    a.fig.userData.alListo = () => pedirDibujo?.();
    const [hx, hz] = a.bisagra, w = a.ancho;
    const x = hx + a.u[0] * w / 2 - a.n[0] * 1.1, z = hz + a.u[1] * w / 2 - a.n[1] * 1.1;
    a.fig.userData.y0 = Math.min(...a.orig.map((p) => p[1])) + 1.55;
    a.fig.position.set(x, a.fig.userData.y0, z);
    a.fig.rotation.y = Math.atan2(a.n[0], a.n[1]);
    scene.add(a.fig);
  }
  a.fig.visible = true;
  if (!encontrados.has(a.personaje.id)) { encontrados.add(a.personaje.id); juego.evento('encontrado', a.personaje.id); toast(t('Encontraste a {n} ({k} de {total}).', { n: a.personaje.nombre, k: encontrados.size, total: PERSONAJES.length })); setTimeout(() => abrirFicha(a.personaje), 900); }
  pedirDibujo?.();
}
function ocultarPersonaje(a) { if (a.fig) a.fig.visible = false; pedirDibujo?.(); }
// Ficha del personaje (v0.10): se abre sola la primera vez que se lo encuentra, y con E al lado suyo.
// El retrato es real (Wikimedia Commons, dominio público) y se dice de quién es y de cuándo.
const ficha = document.createElement('div'); ficha.id = 'ficha'; ficha.setAttribute('role', 'dialog'); ficha.setAttribute('aria-modal', 'true');
document.body.appendChild(ficha);
function abrirFicha(P) {
  const R = P.retrato;
  ficha.innerHTML = `<div class="caja panel"><button class="cerrar" aria-label="${t('Cerrar')}">×</button>
    <div class="ficha-cuerpo">
      ${R ? `<figure><a href="${R.enlace}" target="_blank" rel="noopener"><img src="${R.img}" alt="${t('Retrato de {n}', { n: P.nombre })}"></a><figcaption>${t(R.texto)} <a href="${R.enlace}" target="_blank" rel="noopener">${t(R.licencia)}, Wikimedia Commons</a>.</figcaption></figure>` : ''}
      <div><h2>${P.nombre}</h2><p class="fechas">${t(P.vida)}</p><p>${t(P.texto)}</p>
      <p class="nota">${t('Fuente: <a href="{url}" target="_blank" rel="noopener">Wikipedia</a> (consulta del 25/11/2026). Que esté en esta casa es un juego: el lugar es al azar y cambia cada vez. En la casa se lo recuerda con este mismo retrato, en un cuadro.', { url: P.fuente })}</p></div>
    </div>
    <button class="seguir">${t('Seguir caminando')}</button></div>`;
  const cerrar = () => { ficha.classList.remove('abierto'); if (mode === 'caminar') startWalk(true); };
  ficha.querySelector('.cerrar').onclick = cerrar; ficha.querySelector('.seguir').onclick = cerrar;
  ficha.classList.add('abierto');
  if (mode === 'caminar' && !isTouch) document.exitPointerLock?.();
}
let pistaDada = new Set();
function personajeCerca() {
  let cerca = null, bd = 3.5;
  for (const a of escondidos) { if (!a.fig?.visible) continue; const d = Math.hypot(a.centro[0] - player.pos.x, a.centro[1] - player.pos.z); if (d < bd) { bd = d; cerca = a; } }
  return cerca;
}
function updatePersonajes() {
  if (mode !== 'caminar') return;
  for (const a of escondidos) {
    const d = Math.hypot(a.centro[0] - player.pos.x, a.centro[1] - player.pos.z);
    const vive = anioActual() >= a.personaje.anios[0] && anioActual() <= a.personaje.anios[1];
    if (a.fig) a.fig.visible = a.abierta && vive && seVe(a.qb.mesh);
    // una pista, una vez por personaje, al pasar cerca de su puerta cerrada
    if (!a.abierta && vive && d < 9 && seVe(a.qb.mesh) && !pistaDada.has(a.personaje.id)) { pistaDada.add(a.personaje.id); toast('Se oyen pasos detrás de una puerta, muy cerca…'); }
  }
}

function doAction() {
  if (!currentAction) { toast('No hay nada cerca para interactuar.'); return; }
  const r = currentAction.accion();
  if (currentAction.id === 'canon') juego.evento('canon');
  if (r?.toast) toast(r.toast);
  if (r?.info) showInfo(r.info);
}
function nearestLandmark() {
  let best = null, bd = Infinity;
  for (const g of Object.values(W.groups)) {
    if (skipLabels.has(g.name)) continue;
    const c = g.userData.center || new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
    const d = Math.hypot(c.x - player.pos.x, c.z - player.pos.z);
    if (d < bd) { bd = d; best = g.userData.info; }
  }
  return best;
}
W.onCannon = () => { try { boom(); } catch { /* sin audio */ } };
let actx = null;
function boom() {
  actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  const len = actx.sampleRate * 1.6, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = actx.createBufferSource(); src.buffer = buf;
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
  const gn = actx.createGain(); gn.gain.value = 1.4;
  src.connect(lp).connect(gn).connect(actx.destination); src.start();
}

// ---------------------------------------------------------------- MARCADORES 3D
// Sobre cada punto de información, una cartela de papel como las de los planos de la época: óvalo de papel
// con doble filete de tinta, una «i» de imprenta en cursiva y un hilo que baja al lugar. Visible caminando,
// a menos de 70 m. (Antes era un círculo azul de interfaz moderna: desentonaba con el dibujo.)
const markerTex = (() => {
  const W2 = 128, H2 = 176;
  const c = document.createElement('canvas'); c.width = W2; c.height = H2; const x = c.getContext('2d');
  const tinta = '#2e2620', papel = '#f4ead3';
  const cx = 64, cy = 60, rx = 44, ry = 50;
  // hilo y punto
  x.strokeStyle = tinta; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy + ry); x.lineTo(cx, H2 - 12); x.stroke();
  x.fillStyle = tinta; x.beginPath(); x.arc(cx, H2 - 9, 6, 0, Math.PI * 2); x.fill();
  // óvalo de papel con sombra leve
  x.fillStyle = 'rgba(46,38,32,0.25)'; x.beginPath(); x.ellipse(cx + 3, cy + 4, rx, ry, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = papel; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = tinta; x.lineWidth = 4.5; x.stroke();
  x.lineWidth = 1.6; x.beginPath(); x.ellipse(cx, cy, rx - 7, ry - 7, 0, 0, Math.PI * 2); x.stroke();
  // adornos: dos rombos a los lados, como en las cartelas de los planos
  for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(cx + sx * (rx + 2), cy - 6); x.lineTo(cx + sx * (rx + 9), cy); x.lineTo(cx + sx * (rx + 2), cy + 6); x.closePath(); x.fillStyle = tinta; x.fill(); }
  // la «i»
  x.fillStyle = tinta; x.font = 'italic 700 62px "Cormorant Garamond", Garamond, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('i', cx, cy + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
})();
const markers = W.interactables.map((it) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerTex, depthTest: true, transparent: true, alphaTest: 0.5 }));
  s.center.set(0.5, 0); s.scale.set(0.62, 0.85, 1); s.position.copy(it.pos).add(new THREE.Vector3(0, 0.9, 0)); s.visible = false;
  s.userData.base = s.position.y; scene.add(s); it.marca = s; return s;
});
function updateMarkers() {
  const on = mode === 'caminar', t = performance.now() / 600;
  markers.forEach((s, i) => {
    const it = W.interactables[i];
    s.visible = on && s.position.distanceTo(player.pos) < (it.cerca || 70) && (!it.obj || seVe(it.obj));
    if (s.visible) s.position.y = s.userData.base + Math.sin(t + s.userData.base) * 0.05;
  });
}

// ---------------------------------------------------------------- MINIMAPA
const mm = $('#minimapa canvas'), mctx = mm.getContext('2d');
const MB = { x0: -1260, x1: 330, z0: -600, z1: 560 };
function mmXY(x, z) { return [(x - MB.x0) / (MB.x1 - MB.x0) * mm.width, (z - MB.z0) / (MB.z1 - MB.z0) * mm.height]; }
function drawPoly(pts, fill, stroke, close = true, lw = 1) {
  mctx.beginPath(); pts.forEach(([x, z], i) => { const [a, b] = mmXY(x, z); i ? mctx.lineTo(a, b) : mctx.moveTo(a, b); });
  if (close) mctx.closePath();
  if (fill) { mctx.fillStyle = fill; mctx.fill(); }
  if (stroke) { mctx.strokeStyle = stroke; mctx.lineWidth = lw; mctx.stroke(); }
}
const mmLugares = Object.entries(W.groups)
  .filter(([id, g]) => !skipLabels.has(id) && !g.userData.recorrido && id !== 'cubo_sur_viejo' && id !== 'murallas' && g.userData.info)
  .map(([id, g]) => {
    const i = g.userData.info;
    const c = i.pos ? { x: i.pos[0], z: i.pos[1] } : new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
    return { id, x: c.x, z: c.z, info: i };
  });
const mmBase = document.createElement('canvas'); mmBase.width = mm.width; mmBase.height = mm.height;
(function drawBase() {
  const save = mctx; void save;
  mctx.fillStyle = '#e3d8bd'; mctx.fillRect(0, 0, mm.width, mm.height);
  drawPoly([...COSTA.norte, ...COSTA.sur], '#f1e6cd', '#2a221b', true, 1.2);
  drawPoly(W.intramuros, '#e6d8b8');
  const P = CUADRICULA.paso; void P;
  mctx.strokeStyle = 'rgba(120,95,60,0.35)'; mctx.lineWidth = 1;
  for (const s of CUADRICULA.longitudinales) { const z = CUADRICULA.zLongitudinal(s.k); drawPoly([[-1250, z], [-40, z]], null, 'rgba(42,34,27,0.28)', false); }
  for (const s of CUADRICULA.transversales) { const x = CUADRICULA.xTransversal(s.i); drawPoly([[x, -470], [x, 400]], null, 'rgba(42,34,27,0.28)', false); }
  drawPoly(W.intramuros, null, '#2a221b88');
  for (const t of [...MURALLAS.norte, ...MURALLAS.sur]) drawPoly(t, null, '#2a221b', false, 3);
  drawPoly(W.ciudadela.csc, '#d6c8a6', '#2a221b');
  drawPoly(W.ciudadela.trace.outer, '#2a221b', '#2a221b');
  // puntos de información (todo lo que se puede usar o consultar caminando)
  for (const it of W.interactables) {
    const [a, b] = mmXY(it.pos.x, it.pos.z);
    mctx.fillStyle = '#2a221b'; mctx.strokeStyle = '#f1e6cd'; mctx.lineWidth = 1;
    mctx.beginPath(); mctx.arc(a, b, 2.4, 0, Math.PI * 2); mctx.fill(); mctx.stroke();
  }
  // edificios importantes, con el color de su certeza
  for (const L of mmLugares) {
    const [a, b] = mmXY(L.x, L.z);
    mctx.fillStyle = '#f1e6cd'; mctx.strokeStyle = '#2a221b'; mctx.lineWidth = 1.5;
    mctx.beginPath(); mctx.arc(a, b, 4, 0, Math.PI * 2); mctx.fill(); mctx.stroke();
  }
  mmBase.getContext('2d').drawImage(mm, 0, 0);
})();
function drawMinimap() {
  mctx.drawImage(mmBase, 0, 0);
  const p = mode === 'caminar' ? player.pos : map.target;
  const [a, b] = mmXY(p.x, p.z);
  const yaw = mode === 'caminar' ? player.yaw : Math.atan2(camera.position.x - map.target.x, camera.position.z - map.target.z);
  mctx.save(); mctx.translate(a, b); mctx.rotate(-yaw);
  mctx.fillStyle = 'rgba(42,34,27,0.18)'; mctx.beginPath(); mctx.moveTo(0, 0); mctx.arc(0, 0, 22, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); mctx.fill();
  mctx.fillStyle = '#a03220'; mctx.beginPath(); mctx.moveTo(0, -7); mctx.lineTo(5, 5); mctx.lineTo(-5, 5); mctx.closePath(); mctx.fill();
  mctx.restore();
  // norte verdadero (girado GEO.gridRotationDeg)
  const nr = THREE.MathUtils.degToRad(GEO.gridRotationDeg);
  mctx.save(); mctx.translate(mm.width - 16, 18); mctx.rotate(nr);
  mctx.fillStyle = '#2a221b'; mctx.font = 'italic 11px Georgia, serif'; mctx.textAlign = 'center'; mctx.fillText('N', 0, -5);
  mctx.beginPath(); mctx.moveTo(0, -2); mctx.lineTo(4, 9); mctx.lineTo(-4, 9); mctx.closePath(); mctx.fill(); mctx.restore();
}
mm.addEventListener('click', (e) => {
  const r = mm.getBoundingClientRect();
  const x = MB.x0 + (e.clientX - r.left) / r.width * (MB.x1 - MB.x0);
  const z = MB.z0 + (e.clientY - r.top) / r.height * (MB.z1 - MB.z0);
  const px = (e.clientX - r.left) * mm.width / r.width, pz = (e.clientY - r.top) * mm.height / r.height;
  const hit = mmLugares.find((L) => { const [a, b] = mmXY(L.x, L.z); return Math.hypot(a - px, b - pz) < 7; });
  if (hit) showInfo(hit.info);
  if (mode === 'caminar') {
    const g = groundAt(x, z, 60);
    if (g !== null) { player.pos.set(x, g, z); player.vy = 0; } else toast('Ahí no se puede caminar.');
  } else {
    const off = camera.position.clone().sub(map.target);
    flyTo([x + off.x, off.y, z + off.z], [x, 0, z], 1.0);
  }
});

// ---------------------------------------------------------------- BUCLE
const clock = new THREE.Clock();
let shadowSize = 0;
function setShadowExtent(s) {
  if (Math.abs(s - shadowSize) < s * 0.15) return;
  shadowSize = s; const c = sun.shadow.camera;
  c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = s * 4 + 800; c.updateProjectionMatrix();
}
const _corridos = new Map();   // material -> corrimiento original
scene.traverse((o) => { for (const m of [o.material].flat()) if (m?.polygonOffset && m.polygonOffsetFactor < 0) _corridos.set(m, [m.polygonOffsetFactor, m.polygonOffsetUnits]); });
function correrSuelo(k) { for (const [m, [f, u]] of _corridos) { m.polygonOffsetFactor = f * k; m.polygonOffsetUnits = u; } }
// ---- Dibujar sólo cuando algo cambia (idea de S33): con la vista quieta, la página casi no gasta.
// Cualquier toque, tecla o rueda pide dibujar a pleno durante 1,5 s; si no, el agua y los barcos
// se mueven a 8 cuadros por segundo, y a los 6 s quieto, a 2.
let ultimaAccion = 0, ultimoDibujo = -1, camPrev = new THREE.Matrix4();
const pedirDibujo = () => { ultimaAccion = performance.now(); };
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'keyup', 'touchstart', 'touchmove', 'resize']) addEventListener(ev, pedirDibujo, { capture: true, passive: true });
// ---- Resolución que se adapta: si el equipo no llega a ~30 cuadros por segundo, achica el dibujo
// de a pasos hasta el 60 % (idea de S33); si sobra, lo vuelve a agrandar.
const prBase = renderer.getPixelRatio(); let prK = 1, lento = 0, rapido = 0;
function adaptar(ms) {
  if (ms > 34) { lento++; rapido = 0; } else if (ms < 18) { rapido++; lento = 0; } else { lento = Math.max(0, lento - 1); rapido = Math.max(0, rapido - 1); }
  let k = prK;
  if (lento > 40 && prK > 0.6) k = Math.max(0.6, prK - 0.1);
  if (rapido > 180 && prK < 1) k = Math.min(1, prK + 0.1);
  if (k !== prK) { prK = k; lento = rapido = 0; renderer.setPixelRatio(prBase * prK); renderer.setSize(innerWidth, innerHeight); grabado.resize(); }
}
function tick() {
  const dt = Math.min(0.05, clock.getDelta()); const t = clock.elapsedTime;
  for (const a of [...W.animators]) a(dt, t);
  const naciendo = aparecer.avanzar(dt); if (naciendo) pedirDibujo();
  updateMarkers(); updatePersonajes(); juego.tick(dt);
  let focus;
  if (fly) {
    fly.w0 ??= performance.now(); fly.k = Math.min(1, (performance.now() - fly.w0) / 1000 / fly.dur);   // v53: reloj real (con pocos cuadros el vuelo no se estira)
    const e = fly.k < 0.5 ? 2 * fly.k * fly.k : 1 - Math.pow(-2 * fly.k + 2, 2) / 2;
    camera.position.lerpVectors(fly.p0, fly.p1, e); map.target.lerpVectors(fly.t0, fly.t1, e);
    if (fly.k >= 1) fly = null;
  }
  if (giro) {
    const seg = (performance.now() - giro.t0) / 1000;   // reloj real: dura lo mismo aunque haya pocos cuadros
    const suave = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2);
    if (seg < giro.durBajar) {
      const e = suave(seg / giro.durBajar);
      camera.position.lerpVectors(giro.p0, giro.pa, e); map.target.lerpVectors(giro.b0, giro.ta, e);
    } else {
      const k = Math.min(1, (seg - giro.durBajar) / (giro.dur - giro.durBajar));
      // v51 (Gus: «acelerar un poco al recorrer San Carlos y frenar en la Puerta»): velocidad en trapecio,
      // acelera en el primer 15 % del tiempo, va pareja y frena largo en el último 40 %, ya llegando a la Puerta
      const A = 0.15, F = 0.4, vmax = 1 / (1 - A / 2 - F / 2);
      const pos = k < A ? vmax * k * k / (2 * A)
        : k < 1 - F ? vmax * (k - A / 2)
        : 1 - vmax * (1 - k) ** 2 / (2 * F);
      const v = camaraSanCarlos(Math.min(1, pos));
      camera.position.copy(v.p); map.target.copy(v.t);
    }
    pedirDibujo();
    if (seg >= giro.dur || mode !== 'aereo') giro = null;
  }
  if (mode === 'aereo') {
    map.update();
    focus = map.target;
    const dist = camera.position.distanceTo(map.target);
    setShadowExtent(THREE.MathUtils.clamp(dist * 0.9, 60, 700));
    for (const l of labels) {
      const d = camera.position.distanceTo(l.o.position);
      l.o.visible = !l.oculto && (l.kind === 'calle' ? dist < 700 && d < 420 : d < 1900);
    }
  } else {
    updateWalk(dt);
    focus = player.pos;
    setShadowExtent(90);
  }
  // v55: de lejos, con el plano cercano a 0,3 m no alcanzaba la precisión de profundidad y los techos salían
  // negros a manchones (se mezclaban con lo de abajo). En la vista de arriba se aleja con la distancia.
  const cerca = mode === 'aereo' ? Math.max(THREE.MathUtils.clamp(camera.position.distanceTo(map.target) * 0.01, 0.3, 12), (camera.position.y - 170) * 0.6) : 0.3;   // (170 m: más alto que cualquier edificio)
  if (Math.abs(cerca - camera.near) > camera.near * 0.05) { camera.near = cerca; camera.updateProjectionMatrix(); }
  // v55: la tierra se dibuja «por delante» (polygonOffset, world.js) para que no asome el pasto. De lejos y de
  // costado ese corrimiento pasaba la altura de una casa y el suelo tapaba media ciudad: se afloja con la distancia.
  if (mode !== 'aereo') correrSuelo(1); else correrSuelo(THREE.MathUtils.clamp(140 / camera.position.distanceTo(map.target), 0.08, 1));
  tinta.U.uTiempo.value = t; orientarSol(tinta.U.uColor.value); medirLuz();
  sun.position.copy(focus).addScaledVector(sunDir, 900);
  sun.target.position.copy(focus);
  camera.updateMatrixWorld();
  const ahora = performance.now();
  const activo = fly || ahora - ultimaAccion < 1500 || !camPrev.equals(camera.matrixWorld) || (mode === 'caminar' && (Object.values(keys).some(Boolean) || joy.x || joy.y || Math.abs(player.vy) > 0.01)) || W.ocupado?.();
  const intervalo = activo ? 0 : ahora - ultimaAccion > 6000 ? 500 : 125;
  if (ahora - ultimoDibujo < intervalo) { requestAnimationFrame(tick); return; }
  if (activo && ultimoDibujo > 0 && !naciendo) adaptar(ahora - ultimoDibujo);
  ultimoDibujo = ahora; camPrev.copy(camera.matrixWorld);
  grabado.render(scene, camera);
  W.dibujos = (W.dibujos || 0) + 1;
  if (mode === 'aereo') labelRenderer.render(scene, camera);
  if (!$('#minimapa').classList.contains('oculto')) drawMinimap();
  requestAnimationFrame(tick);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
  grabado.resize();
});

// la interfaz de la v0.5 (js/interfaz.js)
// El plano que calca el suelo se redibuja cuando cambia lo que estaba (después de 1833 sin murallas, etc.)
// v57: el iPhone tiene un tope de memoria para los canvas y tarda en liberarlos solo: el que ya no se usa se achica a 0
// (el plano viejo, ~32 MB, antes de dibujar el nuevo)
function soltarLienzo(c) { if (c?.getContext) c.width = c.height = 0; }
let _clavePlano = '', _tPlano = null;
// La Puerta: hasta 1877 en su lugar de 1810 (0, 0); desde 1959, donde la marca OSM (data/plaza2026.json), en la isla entre las dos
// calzadas de Juncal. El giro es el de esas calzadas (OSM: de [1,7; 0,9] a [-6,9; 30,8]); mira a la ciudad, como antes.
const PUERTA_HOY = plaza?.puerta ? { x: plaza.puerta.pos[0], z: plaza.puerta.pos[1], giro: -Math.atan2(8.6, 29.9) } : null;
let puertaMovida = false;
const aHoy = ([x, y, z]) => { const { x: px, z: pz, giro: g } = PUERTA_HOY; return [px + x * Math.cos(g) + z * Math.sin(g), y, pz - x * Math.sin(g) + z * Math.cos(g)]; };
function puertaAhora(p) { return puertaMovida ? aHoy(p) : p; }
function ubicarPuerta(a) {
  const hoy = !!PUERTA_HOY && a >= 1959, g = W.groups.puerta, dy = (hoy ? alturaHoy(PUERTA_HOY.x, PUERTA_HOY.z) - alturaEn(0, 0) : 0) + (a >= 2026 ? 0.2 : 0);   // 0,2: el cordón de la isla
  g.position.set(hoy ? PUERTA_HOY.x : 0, dy, hoy ? PUERTA_HOY.z : 0); g.rotation.y = hoy ? PUERTA_HOY.giro : 0; g.updateMatrixWorld(true);
  if (hoy === puertaMovida) return;
  puertaMovida = hoy;
  const mover = (v) => { v.userData0 ??= v.clone(); const o = v.userData0, q = puertaAhora([o.x, o.y, o.z]); v.set(q[0], o.y + (hoy ? dy : 0), q[2]); };
  for (const it of W.interactables) if (it.id === 'puerta_hojas' || it.id === 'puerta_info') { mover(it.pos); it.marca.position.copy(it.pos).y += 0.9; it.marca.userData.base = it.marca.position.y; }
  const l = labels.find((q) => q.grupo === 'puerta'); if (l) mover(l.o.position);
}
function replanoPorAnio(a, cambio) {
  const otro = a !== anioVista; anioVista = a;
  const p = W.groups.puerta, seMuda = p.visible && !!PUERTA_HOY && (a >= 1959) !== puertaMovida && !cambio.entran.includes(p);
  if (!_clavePlano) ubicarPuerta(a);   // el arranque no se anima
  else if (otro) {   // (el mismo año otra vez no hace onda)
    const foco = mode === 'aereo' ? map.target : player.pos, radio = THREE.MathUtils.clamp(mode === 'aereo' ? camera.position.distanceTo(map.target) * 1.3 : 250, 200, 1800);
    aparecer.cambiar({ salen: seMuda ? [...cambio.salen, p] : cambio.salen, entran: seMuda ? [...cambio.entran, p] : cambio.entran, foco, radio, medio: () => ubicarPuerta(a) });
  }
  const clave = [a >= 1833, a >= 1877, ...LUGARES.map((L) => estaba(L.anios, a))].join();
  if (clave === _clavePlano) return;
  const primera = !_clavePlano; _clavePlano = clave;
  if (primera) return;   // el de arranque ya está dibujado
  clearTimeout(_tPlano);
  _tPlano = setTimeout(() => { _tPlano = null; const viejo = tinta.U.tPlano.value; soltarLienzo(viejo?.image); viejo?.dispose(); tinta.ponerPlano(dibujarPlano(W, escalaPlano, { anio: a }), AREA); pedirDibujo(); }, 250);
}
// ---------------------------------------------------------------- UNA FOTO DEL MAPA («Tu esquina en 1810», js/esquina.js)
// Dibuja la escena desde otra cámara, con el tamaño pedido y siempre pintada y levantada, y la devuelve en un canvas.
// La vista de la pantalla queda como estaba.
function foto({ w, h, pos, mira, fov = 36, nitidez = isTouch ? 1.25 : 2 }) {
  aparecer.terminar();
  const c = camera.clone(), d = pos.distanceTo(mira), U = tinta.U, antes = [U.uColor.value, U.uAcostar.value, grabado.U.uColor.value], sombra = shadowSize, pr = renderer.getPixelRatio();
  if (renderer.getContext().isContextLost()) throw new Error('WebGL en pausa');   // (si no, saldría una imagen vacía sin aviso)
  c.fov = fov; c.aspect = w / h; c.near = Math.max(1, d * 0.02); c.position.copy(pos); c.lookAt(mira); c.updateProjectionMatrix(); c.updateMatrixWorld();
  U.uColor.value = 1; U.uAcostar.value = 0; grabado.U.uColor.value = 1;
  orientarSol(1); medirLuz(); setShadowExtent(THREE.MathUtils.clamp(d * 0.9, 60, 700)); correrSuelo(THREE.MathUtils.clamp(140 / d, 0.08, 1));
  sun.position.copy(mira).addScaledVector(sunDir, 900); sun.target.position.copy(mira);
  renderer.setPixelRatio(nitidez); renderer.setSize(w, h, false); grabado.resize();
  grabado.render(scene, c);
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, w, h);
  [U.uColor.value, U.uAcostar.value, grabado.U.uColor.value] = antes;
  setShadowExtent(sombra || 400);
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); grabado.resize(); grabado.render(scene, camera);   // (sin esto se ve un cuadro en blanco)
  pedirDibujo();
  return { lienzo: out, enPantalla: (p) => { const v = p.clone().project(c); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; } };
}
// el primer punto que toca un rayo, sólo contra lo que se ve en el año elegido
function rayoVisible(desde, dir, largo = 2000) {
  ray.set(desde, dir); ray.far = largo;
  return ray.intersectObjects(mallasHover.filter(seVe), false)[0] ?? null;
}
const app = { puertaAhora, ondaLibre: aparecer.libre, foto, soltarLienzo, rayoVisible, alturaEn, capurro, fuentesHTML, anioVista: () => anioVista, planoListo: () => !_tPlano, cerrarInfo: () => $('#cerrar-info').onclick(),
  caminarEn: (x, z, yaw) => { startWalk(false, new THREE.Vector3(x, 0, z)); player.yaw = yaw; player.pitch = 0.08; },
  irALugar, alCambiarAnio: replanoPorAnio, W, tinta, grabado, camera, map, scene, labels, player, flyTo, toast, showInfo, pedirDibujo, setMode, escalaPlano,
  animators: W.animators, modo: () => mode, volando: () => !!fly, lienzo: labelRenderer.domElement, dentro: (p) => inPoly(p, W.intramuros), sombra: (k) => { sun.shadow.intensity = k; } };
const interfaz = { app, ...crearInterfaz(app) };
const esquina = app.esquina = crearEsquina(app, interfaz);
const asalto = app.asalto = crearAsalto(app, interfaz);   // el asalto inglés de 1807 (js/asalto.js)
W.ocupado = () => app.ocupado?.();
setMode('aereo');
$('#cargando').classList.add('oculto');
// v46 (Gus: «en los 3 … tendría que haber una forma de reverlo»): «Sobre el autor y contacto» en el menú ⋯
// v45 (Gus: «no aparece la ventana»): se muestra cada vez que se abre el mapa, no una sola vez por visitante
const pideAsalto = new URLSearchParams(location.search).get('recorrido') === '1807';   // enlace directo: ?recorrido=1807
if (pideAsalto) { saltarBienvenidaUnaVez(); asalto.empezar(); }
// (un link a una esquina, #esquina=sarandi-650, va directo a ella)
else if (!esquina.abrirDelLink() && !new URLSearchParams(location.search).has('sinbienvenida') && !saltarBienvenidaUnaVez()) showBienvenida();   // v54: no se repite al cambiar de idioma desde la interfaz
tick();
window.__app = { asalto, aparecer, esquina, irAPuerta, W, tinta, grabado, scene, Raycaster: THREE.Raycaster, interfaz, alturaEn, ir: (x, z, yaw = 0, pitch = 0.05) => { startWalk(false, new THREE.Vector3(x, 0, z)); player.yaw = yaw; player.pitch = pitch; }, camera, player, setMode, startWalk, flyTo, map, keys, step: (dt) => { for (const a of [...W.animators]) a(dt, 0); scene.updateMatrixWorld(); updateWalk(dt); }, act: () => doAction(), escondidos, juego, personajes: () => updatePersonajes(), prompt: () => currentAction && currentAction.etiqueta() };
