// =====================================================================
//  El plano de 1810, dibujado (v0.5)
// ---------------------------------------------------------------------
//  Un plano "de época" dibujado a partir de los mismos datos del modelo
//  (costa, calles con sus nombres coloniales, manzanas, murallas, Ciudadela
//  y edificios con nombre), con el lenguaje de los planos militares de la
//  época: papel, tinta, rayado y olas. Va tendido sobre el suelo en el modo
//  «Plano» (idea del visor de Buenos Aires, S33, donde la ciudad se levanta
//  del plano de 1867).
//  NO es un documento de época: es una reconstrucción y lo dice en el
//  cartucho. Cuando se consiga un plano escaneado (del Pozo 1812, Cavallo
//  1820), se calza con puntos de control (PLANOS_ESCANEADOS) y lo reemplaza.
// =====================================================================
import * as THREE from 'three';
import { COSTA, CUADRICULA, LUGARES, MURALLAS, GEO } from './data.js';

export const AREA = { x0: -1450, z0: -700, ancho: 2900, alto: 1400 };   // metros del modelo que cubre la lámina

// Planos escaneados para calzar (vacío hasta que se consigan). Cada uno:
// { id, archivo, fuente, controles: [{ px: [u, v], x, z }, ...] }  (u, v en píxeles; x, z en metros del modelo)
// Con 3 o más controles se ajusta una transformación afín por mínimos cuadrados (ajusteAfin).
export const PLANOS_ESCANEADOS = [];

export function ajusteAfin(controles) {
  // resuelve x,z -> u,v: u = a x + b z + c ; v = d x + e z + f
  const n = controles.length; if (n < 3) return null;
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bu = [0, 0, 0], bv = [0, 0, 0];
  for (const { px, x, z } of controles) { const r = [x, z, 1]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; bu[i] += r[i] * px[0]; bv[i] += r[i] * px[1]; } }
  const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const solve = (b) => { const D = det3(A); return [0, 1, 2].map((k) => det3(A.map((row, i) => row.map((v, j) => (j === k ? b[i] : v)))) / D); };
  return { u: solve(bu), v: solve(bv) };
}

// ¿Estaba en ese año? (la misma regla que la línea de tiempo: [desde, hasta) o una lista de tramos)
export function estaba(anios, anio) {
  if (!anios || anio == null) return true;
  return (Array.isArray(anios[0]) ? anios : [anios]).some((t) => (t[0] == null || anio >= t[0]) && (t[1] == null || anio < t[1]));
}
// Año desde el que ya no se dibujan la Ciudadela (demolida en 1877, S38) y las murallas (se derriban desde 1833).
const DEMOLIDAS = { ciudadela: 1877, murallas: 1833 };

// anio: sin anio es el plano de 1810. Con un año posterior, el plano deja afuera lo que ya no estaba
// (la tinta del suelo calca este plano: si no, las murallas demolidas seguirían pintadas en el pasto).
export function dibujarPlano(W, escala = 1, { sinTexto = false, anio = null } = {}) {
  const s = escala; // píxeles por metro
  const c = document.createElement('canvas');
  c.width = Math.round(AREA.ancho * s); c.height = Math.round(AREA.alto * s);
  const g = c.getContext('2d');
  if (sinTexto) g.fillText = () => {}; // (para el juego: el plano sin nombres)
  const P = (x, z) => [(x - AREA.x0) * s, (z - AREA.z0) * s];
  const TINTA = '#2b2118', PAPEL = '#eee3c9', AGUA = '#e3d8bd';
  // papel con manchas
  g.fillStyle = PAPEL; g.fillRect(0, 0, c.width, c.height);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(150,120,70,${0.02 + rnd() * 0.04})`; g.beginPath(); g.arc(rnd() * c.width, rnd() * c.height, (20 + rnd() * 120) * s, 0, 7); g.fill(); }
  const camino = (pts, cerrar, seguir = false) => { if (!seguir) g.beginPath(); pts.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); }); if (cerrar) g.closePath(); };
  const tierra = [...COSTA.norte, ...COSTA.sur];

  // agua: fondo y líneas de olas paralelas a la costa (como en los planos de la época)
  g.save(); g.fillStyle = AGUA; g.fillRect(0, 0, c.width, c.height);
  camino(tierra, true); g.fillStyle = PAPEL; g.fill();
  g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, c.width, c.height); camino(tierra, true, true); g.clip('evenodd');
  g.strokeStyle = 'rgba(43,33,24,0.55)'; g.lineWidth = Math.max(0.6, 0.9 * s);
  // (los ecos de la costa van después de las olas: cada uno borra el agua de adentro y deja su línea)
  g.globalAlpha = 1; g.setLineDash([]);
  // olas: renglones horizontales cortos
  g.strokeStyle = 'rgba(43,33,24,0.28)'; g.lineWidth = Math.max(0.5, 0.7 * s);
  for (let v = 0; v < c.height; v += 7 * s) for (let u = (v / (7 * s)) % 2 ? 0 : 12 * s; u < c.width; u += 34 * s) { g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + 6 * s, v - 2 * s, u + 14 * s, v); g.stroke(); }
  for (let k = 7; k >= 1; k--) {
    const w = 2 * k * 8 * s;
    g.setLineDash(k > 3 ? [6 * s, 5 * s] : []); g.lineJoin = 'round';
    g.globalAlpha = 1 - k * 0.1; g.strokeStyle = TINTA; g.lineWidth = w; camino(tierra, true); g.stroke();
    g.globalAlpha = 1; g.setLineDash([]); g.strokeStyle = AGUA; g.lineWidth = w - Math.max(1, 0.8 * s); g.stroke();
  }
  g.restore();
  // costa: trazo grueso y dos ecos hacia el agua
  g.strokeStyle = TINTA; g.lineJoin = 'round';
  for (const [w, a] of [[3.2, 1], [1, 0.5], [0.8, 0.3]]) { g.lineWidth = w * s; g.globalAlpha = a; camino(tierra, true); g.stroke(); }
  g.globalAlpha = 1;

  // manzanas: rayado diagonal dentro de cada una (lo edificado), con su contorno
  const hw = CUADRICULA.anchoCalle / 2;
  const enCiudad = (x, z) => W.intramuros && dentro([x, z], W.intramuros);
  for (let i = 0; i < CUADRICULA.transversales.length + 1; i++) for (let k = -5; k <= 3; k++) {
    const x1 = CUADRICULA.xTransversal(i) - hw, x0 = CUADRICULA.xTransversal(i + 1) + hw;
    const z0 = CUADRICULA.zLongitudinal(k) + hw, z1 = CUADRICULA.zLongitudinal(k + 1) - hw;
    const esq = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    if (esq.filter(([x, z]) => enCiudad(x, z)).length < 3) continue;
    const plaza = LUGARES.find((L) => L.tipo === 'plaza' && L.rect && Math.abs((L.rect[0] + L.rect[2]) / 2 - (x0 + x1) / 2) < 30 && Math.abs((L.rect[1] + L.rect[3]) / 2 - (z0 + z1) / 2) < 30);
    const [u0, v0] = P(x0, z0), [u1, v1] = P(x1, z1);
    g.save(); g.beginPath(); g.rect(u0, v0, u1 - u0, v1 - v0); g.clip();
    if (!plaza) { g.strokeStyle = 'rgba(43,33,24,0.55)'; g.lineWidth = Math.max(0.5, 0.8 * s); for (let d = -(v1 - v0); d < u1 - u0; d += 3.2 * s) { g.beginPath(); g.moveTo(u0 + d, v1); g.lineTo(u0 + d + (v1 - v0), v0); g.stroke(); } }
    g.restore();
    g.strokeStyle = TINTA; g.lineWidth = 1.4 * s; g.strokeRect(u0, v0, u1 - u0, v1 - v0);
    if (plaza) { g.fillStyle = TINTA; g.font = `italic ${11 * s}px Georgia, serif`; g.textAlign = 'center'; g.fillText('Plaza Mayor', (u0 + u1) / 2, (v0 + v1) / 2); }
  }
  // edificios con nombre: macizos de tinta
  g.fillStyle = TINTA;
  for (const L of LUGARES) {
    if (!estaba(L.anios, anio)) continue;
    if (L.poly) { camino(L.poly, true); g.fill(); continue; }
    if (!L.pos) continue;
    const [w, d] = L.tam ? (Array.isArray(L.tam) ? L.tam : [L.tam, L.tam]) : L.largo ? [L.largo, L.ancho] : L.ancho ? [L.ancho, L.fondo] : L.radio ? [L.radio * 2, L.radio * 2] : [0, 0];
    if (!w) continue;
    const [u, v] = P(L.pos[0], L.pos[1]);
    g.save(); g.translate(u, v); g.rotate(L.rot || 0);
    if (L.forma === 'redondo') { g.beginPath(); g.arc(0, 0, L.radio * s, 0, 7); g.fill(); } else g.fillRect(-w / 2 * s, -d / 2 * s, w * s, d * s);
    g.restore();
  }
  if (W.ciudadela && !(anio >= DEMOLIDAS.ciudadela)) { camino(W.ciudadela.trace.outer || W.ciudadela.trace, true); g.lineWidth = 2.2 * s; g.strokeStyle = TINTA; g.stroke(); g.setLineDash([4 * s, 3 * s]); g.lineWidth = 1.2 * s; g.strokeStyle = TINTA; camino(W.ciudadela.csc, true); g.stroke(); g.setLineDash([]); }
  // murallas
  g.strokeStyle = TINTA; g.lineCap = 'round';
  if (!(anio >= DEMOLIDAS.murallas)) for (const tramo of [...MURALLAS.norte, ...MURALLAS.sur]) { g.lineWidth = MURALLAS.ancho * s; camino(tramo, false); g.stroke(); }
  // nombres de las calles (coloniales)
  g.fillStyle = TINTA; g.font = `italic ${9 * s}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const L of CUADRICULA.longitudinales) for (const x of [-170, -630, -1010]) {
    const n = L.oeste && x < L.oeste.desdeX ? L.oeste.nombre : L.nombre; const z = CUADRICULA.zLongitudinal(L.k);
    if (!enCiudad(x, z)) continue; const [u, v] = P(x, z); g.fillStyle = PAPEL; g.fillRect(u - 34 * s, v - 4.5 * s, 68 * s, 9 * s); g.fillStyle = TINTA; g.fillText(`Calle de ${n}`, u, v);
  }
  for (const T of CUADRICULA.transversales) for (const z of [-240, 150]) {
    const n = T.sur && z > T.sur.desdeZ ? T.sur.nombre : T.nombre; const x = CUADRICULA.xTransversal(T.i);
    if (!enCiudad(x, z)) continue; const [u, v] = P(x, z); g.save(); g.translate(u, v); g.rotate(-Math.PI / 2); g.fillStyle = PAPEL; g.fillRect(-34 * s, -4.5 * s, 68 * s, 9 * s); g.fillStyle = TINTA; g.fillText(`Calle de ${n}`, 0, 0); g.restore();
  }
  // rótulos de agua
  g.font = `italic ${26 * s}px Georgia, serif`; g.fillStyle = 'rgba(43,33,24,0.8)';
  { const [u, v] = P(-500, -620); g.fillText('B a h í a   d e   M o n t e v i d e o', u, v); }
  { const [u, v] = P(-300, 560); g.fillText('R í o   d e   l a   P l a t a', u, v); }
  // cartucho
  {
    const [u, v] = P(700, -560); const w = 520 * s, h = 150 * s;
    g.fillStyle = PAPEL; g.fillRect(u - w / 2, v - h / 2, w, h); g.strokeStyle = TINTA; g.lineWidth = 3 * s; g.strokeRect(u - w / 2, v - h / 2, w, h); g.lineWidth = 1 * s; g.strokeRect(u - w / 2 + 6 * s, v - h / 2 + 6 * s, w - 12 * s, h - 12 * s);
    g.fillStyle = TINTA; g.font = `${30 * s}px Georgia, serif`; g.fillText('PLANO DE MONTEVIDEO', u, v - 34 * s);
    g.font = `italic ${17 * s}px Georgia, serif`; g.fillText(anio > 1810 ? `sin lo que ya no estaba en ${anio}` : 'con su Ciudadela y frente de tierra · hacia 1810', u, v + 2 * s);
    g.font = `${12 * s}px Georgia, serif`; g.fillText('Reconstrucción dibujada a partir de las fuentes del modelo. No es un documento de época.', u, v + 36 * s);
  }
  // escala de 100 varas y flecha del norte verdadero
  {
    const [u, v] = P(700, -420); const vara = 0.859; g.strokeStyle = TINTA; g.fillStyle = TINTA; g.lineWidth = 2 * s;
    for (let k = 0; k < 4; k++) { const a = u + k * 100 * vara * s; if (k % 2 === 0) g.fillRect(a, v, 100 * vara * s, 6 * s); g.strokeRect(a, v, 100 * vara * s, 6 * s); }
    g.font = `${11 * s}px Georgia, serif`; g.fillText('400 varas', u + 200 * vara * s, v + 20 * s);
    const [nu, nv] = P(1250, -420); const a = (GEO.gridRotationDeg * Math.PI) / 180; // el norte verdadero, girado respecto de la cuadrícula
    g.save(); g.translate(nu, nv); g.rotate(-a); g.beginPath(); g.moveTo(0, -60 * s); g.lineTo(12 * s, 20 * s); g.lineTo(0, 8 * s); g.lineTo(-12 * s, 20 * s); g.closePath(); g.fill(); g.font = `${20 * s}px Georgia, serif`; g.fillText('N', 0, -74 * s); g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function dentro([x, z], poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; }
  return c;
}

// ---------------------------------------------------------------------
//  Lo de hoy (v0.5): las calles actuales (data/hoy.json, Intendencia de
//  Montevideo vía mvdgis, S34) en una lámina transparente del mismo tamaño
//  que el plano. El dibujo (js/tinta.js) la estampa en rojo de sello. Idea
//  del botón «Ver lo de hoy» del visor de Buenos Aires (S33).
// ---------------------------------------------------------------------
export function dibujarHoy(hoy, escala = 1) {
  const s = escala;
  const c = document.createElement('canvas');
  c.width = Math.round(AREA.ancho * s); c.height = Math.round(AREA.alto * s);
  const g = c.getContext('2d');
  const P = (x, z) => [(x - AREA.x0) * s, (z - AREA.z0) * s];
  g.strokeStyle = '#000'; g.fillStyle = '#000'; g.lineCap = 'round'; g.lineJoin = 'round';
  const ancho = { primary: 2.4, secondary: 2, tertiary: 1.7, residential: 1.4, pedestrian: 1.2, living_street: 1.2, service: 0.8 };
  for (const calle of hoy.calles) {
    g.lineWidth = (ancho[calle.t] ?? 1) * s; g.beginPath();
    calle.p.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); });
    g.stroke();
  }
  // los nombres: uno por calle cada 250 m, a lo largo del tramo más largo de cada pedazo
  g.font = `${7 * s}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom';
  const puestos = [];
  for (const calle of hoy.calles) {
    if (!calle.n) continue;
    for (let k = 1; k < calle.p.length; k++) {
      const [a, b] = [calle.p[k - 1], calle.p[k]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 45) continue;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (puestos.some((q) => q.n === calle.n && Math.hypot(q.m[0] - m[0], q.m[1] - m[1]) < 250)) continue;
      if (puestos.some((q) => Math.hypot(q.m[0] - m[0], q.m[1] - m[1]) < 30)) continue;
      puestos.push({ n: calle.n, m });
      let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      const [u, v] = P(m[0], m[1]);
      g.save(); g.translate(u, v); g.rotate(ang); g.fillText(calle.n, 0, -1.6 * s); g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
