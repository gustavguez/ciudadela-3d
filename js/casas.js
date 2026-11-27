// =====================================================================
//  Fachadas de las casas coloniales (v0.3)
// ---------------------------------------------------------------------
//  Detalles en 3D sobre la fachada que da a la calle. Sólo la fachada
//  principal tiene aberturas: los costados y el fondo son medianeras ciegas.
//
//  Base documental (ver docs/FUENTES_Y_CERTEZA.md):
//   - De María, "Montevideo antiguo" (S31): rejas muy salientes, vidrios
//     pequeños, ventanillo con cruz de hierro en la puerta, balcones macizos,
//     zaguán ancho, pretil de azotea; caños que vertían el agua a la calle
//     (Pierrotti). Casas de altos con balcón en la planta alta.
//   - Casas que existían en 1810 y se usan como modelo general: Lavalleja,
//     Montero, Rivera (primer cuerpo), Toribio y Vázquez.
//  Las medidas exactas de vanos (puerta ~1,8 x 3 m, ventana ~1,15 x 1,6 m,
//  antepecho ~0,95 m) son estimaciones a partir de esas casas: CONJETURALES.
// =====================================================================
import * as THREE from 'three';

const DOOR_COLS = ['#5b3e27', '#4b3423', '#3e4a37', '#6a4a2f', '#41454a', '#5a4632'].map((c) => new THREE.Color(c));
const WHITE = new THREE.Color(0xffffff);
const STONE = new THREE.Color(0xb8ad97);
const OSCURO = new THREE.Color(0x1d1712);

// B: { wall, door, shut, iron, trim } (QuadBuilder)
// A: esquina de inicio de la fachada [x,z]; u: dirección a lo largo; n: normal hacia la calle
export function fachada(B, A, u, n, L, h, two, r, wallCol, azotea) {
  const P = (s, y, o) => [A[0] + u[0] * s + n[0] * o, y, A[1] + u[1] * s + n[1] * o];
  const N = [n[0], 0, n[1]], U = [u[0], 0, u[1]], Um = [-u[0], 0, -u[1]];
  const trimCol = wallCol.clone().lerp(WHITE, 0.5);
  const plane = (qb, s0, s1, y0, y1, o, uv, col) =>
    qb.quad([P(s0, y0, o), P(s1, y0, o), P(s1, y1, o), P(s0, y1, o)], uv || [[0, 0], [1, 0], [1, 1], [0, 1]], col, N);
  const box = (qb, s0, s1, y0, y1, o0, o1, col) => {
    const ds = s1 - s0, dy = y1 - y0, dd = o1 - o0;
    qb.quad([P(s0, y0, o1), P(s1, y0, o1), P(s1, y1, o1), P(s0, y1, o1)], [[0, 0], [ds, 0], [ds, dy], [0, dy]], col, N);
    qb.quad([P(s0, y1, o0), P(s1, y1, o0), P(s1, y1, o1), P(s0, y1, o1)], [[0, 0], [ds, 0], [ds, dd], [0, dd]], col, [0, 1, 0]);
    qb.quad([P(s0, y0, o0), P(s1, y0, o0), P(s1, y0, o1), P(s0, y0, o1)], [[0, 0], [ds, 0], [ds, dd], [0, dd]], col, [0, -1, 0]);
    qb.quad([P(s0, y0, o0), P(s0, y0, o1), P(s0, y1, o1), P(s0, y1, o0)], [[0, 0], [dd, 0], [dd, dy], [0, dy]], col, Um);
    qb.quad([P(s1, y0, o0), P(s1, y0, o1), P(s1, y1, o1), P(s1, y1, o0)], [[0, 0], [dd, 0], [dd, dy], [0, dy]], col, U);
  };
  const wood = DOOR_COLS[Math.floor(r() * DOOR_COLS.length)].clone().multiplyScalar(0.9 + r() * 0.2);
  const woodCol = wood; // la textura es blanca: el color de vértice tiñe la madera

  // ---- vanos de planta baja: bahías iguales, una es la puerta del zaguán
  const k = Math.max(2, Math.round(L / 4));
  const bw = L / k;
  const doorBay = k === 2 ? (r() < 0.5 ? 0 : 1) : 1 + Math.floor(r() * (k - 2));
  const y1 = two ? 4.4 : h;                     // tope de la planta baja
  for (let i = 0; i < k; i++) {
    const sc = bw * (i + 0.5);
    if (i === doorBay) {
      // Puerta de zaguán con marco de piedra o revoque y umbral
      const dw = Math.min(1.9, bw - 0.9), dh = Math.min(3.1, y1 - 0.9);
      const s0 = sc - dw / 2, s1 = sc + dw / 2;
      vano(B.door, 'puerta', s0, s1, 0, dh);
      plane(B.door, s0, s1, 0, dh, 0.03, null, woodCol);
      box(B.trim, s0 - 0.3, s0, 0, dh + 0.05, 0, 0.1, trimCol);
      box(B.trim, s1, s1 + 0.3, 0, dh + 0.05, 0, 0.1, trimCol);
      box(B.trim, s0 - 0.38, s1 + 0.38, dh, dh + 0.38, 0, 0.14, trimCol);
      box(B.trim, s0 - 0.15, s1 + 0.15, 0, 0.14, 0, 0.4, STONE);
      continue;
    }
    if (bw < 2.3 || r() < 0.12) continue;      // a veces un paño ciego
    ventanaReja(sc, 0.95, 1.15, 1.6);
  }

  // ---- planta alta (casas de altos): puertas-ventana con balcón
  if (two) {
    for (let i = 0; i < k; i++) {
      const sc = bw * (i + 0.5);
      if (bw < 2.3) continue;
      const ww = 1.1, wh = 2.3, yb = 4.55, s0 = sc - ww / 2, s1 = sc + ww / 2;
      vano(B.shut, 'puerta-ventana', s0, s1, yb, yb + wh);
      plane(B.shut, s0, s1, yb, yb + wh, 0.03, null, woodCol);
      box(B.trim, s0 - 0.18, s0, yb, yb + wh, 0, 0.08, trimCol);
      box(B.trim, s1, s1 + 0.18, yb, yb + wh, 0, 0.08, trimCol);
      box(B.trim, s0 - 0.3, s1 + 0.3, yb + wh, yb + wh + 0.3, 0, 0.12, trimCol);
      if (i === doorBay || r() < 0.75) {
        // balcón: losa de piedra y baranda de hierro (De María: "balcones macizos")
        const b0 = s0 - 0.35, b1 = s1 + 0.35, d = 0.65, yr = yb + 1.0;
        box(B.trim, b0, b1, yb - 0.16, yb, 0, d, STONE);
        plane(B.iron, b0, b1, yb, yr, d, [[0, 0], [b1 - b0, 0], [b1 - b0, 1], [0, 1]], WHITE);
        B.iron.quad([P(b0, yb, 0), P(b0, yb, d), P(b0, yr, d), P(b0, yr, 0)], [[0, 0], [d, 0], [d, 1], [0, 1]], WHITE, Um);
        B.iron.quad([P(b1, yb, 0), P(b1, yb, d), P(b1, yr, d), P(b1, yr, 0)], [[0, 0], [d, 0], [d, 1], [0, 1]], WHITE, U);
      }
    }
    // imposta entre plantas
    box(B.trim, 0, L, 4.25, 4.45, 0, 0.1, trimCol);
  }

  // ---- cornisa y pretil
  box(B.trim, 0, L, h - 0.42, h - 0.22, 0, 0.14, trimCol);
  // caños de desagüe de la azotea que vierten a la calle
  if (azotea) {
    for (let s = 2 + r() * 2; s < L - 1; s += 4.5 + r() * 2) box(B.trim, s - 0.08, s + 0.08, h - 0.2, h - 0.05, 0, 0.6, STONE);
  }

  // v0.9 (pedido de Gus): puertas y postigos que se abren. Detrás de cada hoja va el vano oscuro (zaguán o
  // cuarto en penumbra; el modelo no tiene interiores) y se anota dónde está la hoja en la malla para que
  // main.js la pueda girar sobre su bisagra, hacia adentro. Qué lado lleva la bisagra: SUPUESTO.
  function vano(qb, tipo, s0, s1, y0, y1) {
    plane(B.trim, s0, s1, y0, y1, 0.012, null, OSCURO);
    if (!B.aberturas) return;
    const c = P((s0 + s1) / 2, 0, 0.6);
    B.aberturas.push({ qb, i0: qb.pos.length / 3, tipo, bisagra: [A[0] + u[0] * s0 + n[0] * 0.03, A[1] + u[1] * s0 + n[1] * 0.03], u: [u[0], u[1]], n: [n[0], n[1]], ancho: s1 - s0, y0, y1, centro: [c[0], c[2]] });
  }

  function ventanaReja(sc, yb, ww, wh) {
    const s0 = sc - ww / 2, s1 = sc + ww / 2, yt = yb + wh;
    vano(B.shut, 'ventana', s0, s1, yb, yt);
    plane(B.shut, s0, s1, yb, yt, 0.03, null, woodCol);
    box(B.trim, s0 - 0.2, s0, yb, yt, 0, 0.08, trimCol);
    box(B.trim, s1, s1 + 0.2, yb, yt, 0, 0.08, trimCol);
    box(B.trim, s0 - 0.28, s1 + 0.28, yt, yt + 0.28, 0, 0.12, trimCol);
    // reja saliente ("rejas muy salientes"): caja de hierro de ~0,35 m sobre un poyo
    const d = 0.36, r0 = s0 - 0.08, r1 = s1 + 0.08, ry0 = yb - 0.12, ry1 = yt + 0.1;
    box(B.trim, r0 - 0.06, r1 + 0.06, ry0 - 0.1, ry0, 0, d + 0.06, STONE);
    plane(B.iron, r0, r1, ry0, ry1, d, [[0, 0], [r1 - r0, 0], [r1 - r0, 1], [0, 1]], WHITE);
    B.iron.quad([P(r0, ry0, 0), P(r0, ry0, d), P(r0, ry1, d), P(r0, ry1, 0)], [[0, 0], [d, 0], [d, 1], [0, 1]], WHITE, Um);
    B.iron.quad([P(r1, ry0, 0), P(r1, ry0, d), P(r1, ry1, d), P(r1, ry1, 0)], [[0, 0], [d, 0], [d, 1], [0, 1]], WHITE, U);
    B.iron.quad([P(r0, ry1, 0), P(r1, ry1, 0), P(r1, ry1, d), P(r0, ry1, d)], [[0, 0], [r1 - r0, 0], [r1 - r0, 0.12], [0, 0.12]], WHITE, [0, 1, 0]);
  }
}
