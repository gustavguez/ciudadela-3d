// Texturas procedurales (canvas). Sin imágenes externas.
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(c, repeatMeters, anisotropy = 8) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  if (repeatMeters) t.repeat.set(1 / repeatMeters[0], 1 / repeatMeters[1]);
  return t;
}

function noise(ctx, w, h, amount, r) {
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * amount;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

// Sillería de piedra (muros de fortificación). 1 tile = 4 m x 4 m
export function stoneTexture(base = [176, 165, 145], seed = 1) {
  const r = rng(seed);
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = `rgb(${base})`; ctx.fillRect(0, 0, 512, 512);
  const rows = 8; const rh = 512 / rows;
  for (let y = 0; y < rows; y++) {
    let x = (y % 2) * -40 - r() * 30;
    while (x < 512) {
      const w = 60 + r() * 70;
      const v = (r() - 0.5) * 34;
      ctx.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * 0.9})`;
      ctx.fillRect(x + 2, y * rh + 2, w - 4, rh - 4);
      x += w;
    }
  }
  ctx.strokeStyle = 'rgba(70,62,50,0.55)'; ctx.lineWidth = 3;
  for (let y = 0; y <= rows; y++) { ctx.beginPath(); ctx.moveTo(0, y * rh); ctx.lineTo(512, y * rh); ctx.stroke(); }
  noise(ctx, 512, 512, 26, r);
  return toTex(c, [4, 4]);
}

// Revoque a la cal (casas). 1 tile = 3 m
export function plasterTexture(seed = 2) {
  const r = rng(seed);
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(150,130,100,${r() * 0.07})`;
    ctx.beginPath(); ctx.arc(r() * 256, r() * 256, 10 + r() * 40, 0, Math.PI * 2); ctx.fill();
  }
  noise(ctx, 256, 256, 14, r);
  return toTex(c, [3, 3]);
}

// Tierra apisonada / calles sin empedrar. 1 tile = 8 m
export function earthTexture(base = [168, 140, 102], seed = 3, tile = 8) {
  const r = rng(seed);
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = `rgb(${base})`; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const v = (r() - 0.5) * 40;
    ctx.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`;
    ctx.beginPath(); ctx.arc(r() * 512, r() * 512, 1 + r() * 9, 0, Math.PI * 2); ctx.fill();
  }
  noise(ctx, 512, 512, 22, r);
  return toTex(c, [tile, tile]);
}

export function grassTexture(seed = 4) {
  const r = rng(seed);
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = '#7d8f4e'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    const g = 110 + r() * 60;
    ctx.fillStyle = `rgba(${g * 0.75},${g},${g * 0.45},0.35)`;
    ctx.fillRect(r() * 512, r() * 512, 1 + r() * 2, 2 + r() * 5);
  }
  noise(ctx, 512, 512, 18, r);
  return toTex(c, [12, 12]);
}

// Fachada de casa colonial (blanco: se tiñe con vertexColors).
// Un "módulo" = 6 m de ancho x 4.5 m (una planta). Puerta + ventana con reja.
export function facadeTexture(seed = 5) {
  const r = rng(seed);
  const W = 512, H = 384;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(140,120,90,${r() * 0.06})`;
    ctx.beginPath(); ctx.arc(r() * W, r() * H, 10 + r() * 40, 0, Math.PI * 2); ctx.fill();
  }
  // zócalo
  ctx.fillStyle = 'rgba(120,105,85,0.35)'; ctx.fillRect(0, H - 34, W, 34);
  // pretil de azotea (cornisa)
  ctx.fillStyle = 'rgba(90,80,65,0.25)'; ctx.fillRect(0, 0, W, 14);
  ctx.fillStyle = 'rgba(60,50,40,0.25)'; ctx.fillRect(0, 14, W, 4);
  // puerta (madera verde oscura) con marco
  const dx = 70, dw = 112, dh = 250;
  ctx.fillStyle = 'rgba(120,105,85,0.5)'; ctx.fillRect(dx - 10, H - dh - 10, dw + 20, dh + 10);
  ctx.fillStyle = '#3d4a36'; ctx.fillRect(dx, H - dh, dw, dh);
  ctx.strokeStyle = '#2a3326'; ctx.lineWidth = 4;
  ctx.strokeRect(dx + 8, H - dh + 8, dw / 2 - 12, dh - 16); ctx.strokeRect(dx + dw / 2 + 4, H - dh + 8, dw / 2 - 12, dh - 16);
  // ventana con reja de hierro
  const wx = 300, wy = 120, ww = 120, wh = 150;
  ctx.fillStyle = 'rgba(120,105,85,0.5)'; ctx.fillRect(wx - 8, wy - 8, ww + 16, wh + 16);
  ctx.fillStyle = '#4a3a2a'; ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = '#20252a'; ctx.fillRect(wx + 8, wy + 8, ww - 16, wh - 16);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(wx + i * ww / 6, wy); ctx.lineTo(wx + i * ww / 6, wy + wh); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
  noise(ctx, W, H, 10, r);
  const t = toTex(c, null);
  return t;
}

// Bóvedas: arco de medio punto con puerta, módulo de 5 m
export function vaultFacadeTexture() {
  const W = 256, H = 256;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#b8ab92'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#a39780';
  ctx.beginPath(); ctx.moveTo(40, H); ctx.lineTo(40, 110); ctx.arc(128, 110, 88, Math.PI, 0); ctx.lineTo(216, H); ctx.fill();
  ctx.fillStyle = '#4a3b2b';
  ctx.beginPath(); ctx.moveTo(70, H); ctx.lineTo(70, 140); ctx.arc(128, 140, 58, Math.PI, 0); ctx.lineTo(186, H); ctx.fill();
  noise(ctx, W, H, 18, rng(9));
  return toTex(c, null);
}

// Tejas coloniales (canal). 1 tile = 2 m
export function tileTexture() {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#9c4d2c'; ctx.fillRect(0, 0, 256, 256);
  const r = rng(11);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = (r() - 0.5) * 40;
    const g = ctx.createLinearGradient(x * 32, 0, x * 32 + 32, 0);
    g.addColorStop(0, `rgb(${120 + v},${55 + v / 2},${32})`);
    g.addColorStop(0.5, `rgb(${175 + v},${90 + v / 2},${55})`);
    g.addColorStop(1, `rgb(${120 + v},${55 + v / 2},${32})`);
    ctx.fillStyle = g; ctx.fillRect(x * 32 + 1, y * 32 + (x % 2) * 16, 30, 32);
  }
  return toTex(c, [2, 2]);
}

// Escudo de la Corona (simplificado) para la tarja de la Puerta. CONJETURAL.
export function escudoTexture() {
  // Armas reales de los Borbones (Fernando VI / Carlos III) en piedra, como las de las puertas y fuertes de la
  // época: cuartelado de Castilla y León, Granada en punta, escusón oval con las tres lises de Borbón, corona real
  // y collar del Toisón. CONJETURAL: no se conoce ninguna imagen de la tarja original de esta puerta.
  const W = 256, H = 320;
  const [c, ctx] = canvas(W, H);
  const fondo = '#bdb19a', relieve = '#a3977f', hondo = '#8d8270';
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = hondo; ctx.lineWidth = 8; ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.lineWidth = 3;
  // corona real cerrada
  ctx.fillStyle = relieve;
  ctx.beginPath(); ctx.moveTo(72, 96); ctx.lineTo(68, 62); ctx.quadraticCurveTo(128, 20, 188, 62); ctx.lineTo(184, 96); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = hondo; ctx.fillRect(70, 84, 116, 10);
  ctx.beginPath(); ctx.moveTo(128, 96); ctx.lineTo(128, 40); ctx.moveTo(98, 92); ctx.quadraticCurveTo(100, 50, 128, 42); ctx.moveTo(158, 92); ctx.quadraticCurveTo(156, 50, 128, 42); ctx.stroke();
  ctx.fillStyle = relieve; ctx.beginPath(); ctx.arc(128, 32, 7, 0, 6.3); ctx.fill(); ctx.stroke();
  // escudo
  const sh = () => { ctx.beginPath(); ctx.moveTo(66, 104); ctx.lineTo(190, 104); ctx.lineTo(190, 210); ctx.quadraticCurveTo(190, 262, 128, 280); ctx.quadraticCurveTo(66, 262, 66, 210); ctx.closePath(); };
  sh(); ctx.fillStyle = '#b2a68f'; ctx.fill(); ctx.stroke();
  ctx.save(); sh(); ctx.clip();
  ctx.beginPath(); ctx.moveTo(128, 104); ctx.lineTo(128, 280); ctx.moveTo(66, 188); ctx.lineTo(190, 188); ctx.stroke();
  ctx.fillStyle = '#958a75';
  const castle = (x, y) => { ctx.fillRect(x - 16, y - 8, 32, 26); ctx.fillRect(x - 20, y - 20, 9, 13); ctx.fillRect(x - 5, y - 27, 10, 20); ctx.fillRect(x + 11, y - 20, 9, 13); };
  const lion = (x, y) => { ctx.beginPath(); ctx.ellipse(x, y + 5, 17, 11, 0, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(x + 12, y - 11, 8, 0, 6.3); ctx.fill(); };
  castle(97, 150); lion(159, 145); lion(97, 225); castle(159, 225);
  // Granada en punta
  ctx.fillStyle = fondo; ctx.beginPath(); ctx.moveTo(100, 280); ctx.quadraticCurveTo(128, 236, 156, 280); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#958a75'; ctx.beginPath(); ctx.arc(128, 266, 8, 0, 6.3); ctx.fill();
  ctx.restore();
  // escusón de Borbón con tres lises
  ctx.beginPath(); ctx.ellipse(128, 188, 19, 24, 0, 0, 6.3); ctx.fillStyle = relieve; ctx.fill(); ctx.stroke();
  const lis = (x, y) => { ctx.fillStyle = hondo; ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 3, y); ctx.closePath(); ctx.fill(); ctx.fillRect(x - 5, y + 1, 10, 2); };
  lis(120, 180); lis(136, 180); lis(128, 197);
  // collar del Toisón
  ctx.strokeStyle = hondo; ctx.setLineDash([6, 4]); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(56, 106); ctx.lineTo(56, 214); ctx.quadraticCurveTo(58, 278, 128, 296); ctx.quadraticCurveTo(198, 278, 200, 214); ctx.lineTo(200, 106); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = relieve; ctx.fillRect(118, 292, 20, 14); ctx.strokeRect(118, 292, 20, 14);
  noise(ctx, W, H, 16, rng(12));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Bandera de las plazas marítimas y castillos de costa (Real Decreto de 28 de mayo de 1785, extendida a las
// plazas marítimas en 1793): roja, amarilla y roja, la amarilla del doble de ancho; en la amarilla, cerca del
// asta, el escudo reducido: un óvalo con Castilla (castillo de oro sobre rojo) y León (león púrpura sobre
// blanco), con la corona real. Diseño del decreto; el dibujo de detalle es aproximado.
export function flagTexture() {
  const W = 384, H = 256;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#ad1519'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f2c018'; ctx.fillRect(0, H / 4, W, H / 2);
  const ex = 108, ey = 132, rx = 30, ry = 40;
  // corona
  ctx.fillStyle = '#d8a514'; ctx.strokeStyle = '#7a5a0a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ex - 26, ey - ry - 2); ctx.lineTo(ex - 30, ey - ry - 22); ctx.lineTo(ex - 14, ey - ry - 12); ctx.lineTo(ex, ey - ry - 28);
  ctx.lineTo(ex + 14, ey - ry - 12); ctx.lineTo(ex + 30, ey - ry - 22); ctx.lineTo(ex + 26, ey - ry - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ad1519'; ctx.fillRect(ex - 24, ey - ry - 8, 48, 5);
  ctx.beginPath(); ctx.arc(ex, ey - ry - 31, 4, 0, 6.3); ctx.fillStyle = '#d8a514'; ctx.fill();
  // óvalo partido: Castilla | León
  ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, 6.3); ctx.clip();
  ctx.fillStyle = '#ad1519'; ctx.fillRect(ex - rx, ey - ry, rx, 2 * ry);
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(ex, ey - ry, rx, 2 * ry);
  ctx.fillStyle = '#e3b21a'; const cx = ex - 15, cy = ey + 2;
  ctx.fillRect(cx - 10, cy - 4, 20, 18); ctx.fillRect(cx - 12, cy - 12, 6, 9); ctx.fillRect(cx - 3, cy - 18, 6, 15); ctx.fillRect(cx + 6, cy - 12, 6, 9);
  ctx.fillStyle = '#ad1519'; ctx.fillRect(cx - 2, cy + 6, 4, 8);
  ctx.fillStyle = '#6b2a6a'; const lx = ex + 15, ly = ey + 2;
  ctx.beginPath(); ctx.ellipse(lx, ly + 4, 8, 11, 0.2, 0, 6.3); ctx.fill();
  ctx.beginPath(); ctx.arc(lx - 2, ly - 10, 6, 0, 6.3); ctx.fill();
  ctx.fillRect(lx - 9, ly + 10, 4, 9); ctx.fillRect(lx + 4, ly + 10, 4, 9); ctx.fillRect(lx - 12, ly - 6, 5, 4);
  ctx.restore();
  ctx.strokeStyle = '#7a5a0a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, 6.3); ctx.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Fachada de dos plantas ("altos"): módulo 6 m x 9 m. Planta baja con puerta,
// planta alta con puerta-ventana y balcón de hierro.
export function facade2Texture(seed = 6) {
  const r = rng(seed);
  const W = 512, H = 768;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(140,120,90,${r() * 0.06})`;
    ctx.beginPath(); ctx.arc(r() * W, r() * H, 10 + r() * 40, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,105,85,0.35)'; ctx.fillRect(0, H - 34, W, 34);
  ctx.fillStyle = 'rgba(90,80,65,0.28)'; ctx.fillRect(0, 0, W, 16);
  ctx.fillStyle = 'rgba(90,80,65,0.22)'; ctx.fillRect(0, 372, W, 12); // imposta entre pisos
  // planta baja: puerta y ventana
  ctx.fillStyle = '#3d4a36'; ctx.fillRect(70, H - 260, 112, 260);
  ctx.fillStyle = '#20252a'; ctx.fillRect(310, H - 240, 110, 140);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(310 + i * 110 / 6, H - 240); ctx.lineTo(310 + i * 110 / 6, H - 100); ctx.stroke(); }
  // planta alta: dos puertas-ventana con balcón
  for (const x of [80, 310]) {
    ctx.fillStyle = 'rgba(120,105,85,0.5)'; ctx.fillRect(x - 8, 92, 116, 248);
    ctx.fillStyle = '#4b5a44'; ctx.fillRect(x, 100, 100, 240);
    ctx.fillStyle = '#26302a'; ctx.fillRect(x + 10, 110, 35, 120); ctx.fillRect(x + 55, 110, 35, 120);
    ctx.fillStyle = 'rgba(80,70,60,0.6)'; ctx.fillRect(x - 18, 336, 136, 10);
    ctx.strokeStyle = '#151515'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 16, 270); ctx.lineTo(x + 116, 270); ctx.stroke();
    for (let i = 0; i <= 11; i++) { ctx.beginPath(); ctx.moveTo(x - 16 + i * 12, 270); ctx.lineTo(x - 16 + i * 12, 336); ctx.stroke(); }
  }
  noise(ctx, W, H, 10, r);
  return toTex(c, null);
}

// Fachada del Cabildo (simplificada): dos plantas, recova de arcos abajo,
// ventanas con balcón arriba, frontis central. Módulo completo = 40 m x 13 m.
export function cabildoTexture() {
  const W = 2048, H = 666;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#ece4d2'; ctx.fillRect(0, 0, W, H);
  const m = W / 40; // px por metro
  ctx.fillStyle = 'rgba(120,105,80,0.25)'; ctx.fillRect(0, H - 6.4 * m, W, 8); ctx.fillRect(0, 0, W, 0.8 * m);
  // recova: 9 arcos
  const n = 9, aw = 3.2 * m, gap = (W - n * aw) / (n + 1);
  for (let i = 0; i < n; i++) {
    const x = gap + i * (aw + gap);
    ctx.fillStyle = '#3b352c';
    ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, H - 3.6 * m); ctx.arc(x + aw / 2, H - 3.6 * m, aw / 2, Math.PI, 0); ctx.lineTo(x + aw, H); ctx.fill();
    // pilastras
    ctx.fillStyle = 'rgba(150,135,110,0.5)'; ctx.fillRect(x - gap * 0.7, H - 6.2 * m, gap * 0.4, 6.2 * m);
    // ventanas altas con balcón
    ctx.fillStyle = '#3e4a3a'; ctx.fillRect(x + aw * 0.2, 1.8 * m, aw * 0.6, 3.4 * m);
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 4.4 * m); ctx.lineTo(x + aw, 4.4 * m); ctx.stroke();
    for (let k = 0; k <= 10; k++) { ctx.beginPath(); ctx.moveTo(x + k * aw / 10, 4.4 * m); ctx.lineTo(x + k * aw / 10, 5.3 * m); ctx.stroke(); }
    ctx.fillStyle = 'rgba(110,95,75,0.6)'; ctx.fillRect(x - 4, 5.3 * m, aw + 8, 6);
  }
  noise(ctx, W, H, 10, rng(21));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Cabildo de hoy (S63, fotos S61): revoque gris símil piedra, aberturas rectas («adinteladas») con
// chambrana lisa, puertas-ventana con guardapolvo en la planta alta (el balcón corrido va en 3D),
// zócalo de piedra. Nueve vanos por lado del cuerpo central (cantidad A OJO). 40 m × 13 m.
export function cabildoHoyTexture() {
  const W = 2048, H = 666;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#c9c5bc'; ctx.fillRect(0, 0, W, H);
  const m = W / 40;
  // juntas de sillería simuladas en la planta baja y zócalo
  ctx.strokeStyle = 'rgba(90,88,82,0.25)'; ctx.lineWidth = 2;
  for (let y = H - 0.45 * m; y > H - 6.4 * m; y -= 0.45 * m) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(80,78,72,0.35)'; ctx.fillRect(0, H - 0.7 * m, W, 0.7 * m);
  ctx.fillStyle = 'rgba(80,78,72,0.3)'; ctx.fillRect(0, H - 6.6 * m, W, 0.3 * m);       // faja entre plantas
  const vanos = [2.2, 5.6, 9.0, 12.4, 27.6, 31.0, 34.4, 37.8];                            // el centro lo ocupa el cuerpo saliente
  for (const xm of vanos) {
    const x = xm * m, aw = 1.5 * m;
    // planta baja: ventana con reja
    ctx.fillStyle = '#9d988d'; ctx.fillRect(x - aw / 2 - 0.2 * m, H - 5.2 * m, aw + 0.4 * m, 3.5 * m);
    ctx.fillStyle = '#2e2c28'; ctx.fillRect(x - aw / 2, H - 5.0 * m, aw, 3.1 * m);
    ctx.strokeStyle = '#151515'; ctx.lineWidth = 3;
    for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x - aw / 2 + k * aw / 6, H - 5.0 * m); ctx.lineTo(x - aw / 2 + k * aw / 6, H - 1.9 * m); ctx.stroke(); }
    // planta alta: puerta-ventana con chambrana y guardapolvo
    ctx.fillStyle = '#9d988d'; ctx.fillRect(x - aw / 2 - 0.2 * m, 1.5 * m, aw + 0.4 * m, 4.0 * m);
    ctx.fillStyle = '#2a2f2a'; ctx.fillRect(x - aw / 2, 1.7 * m, aw, 3.8 * m);
    ctx.fillStyle = '#b3aea4'; ctx.fillRect(x - aw / 2 - 0.45 * m, 1.0 * m, aw + 0.9 * m, 0.35 * m);
  }
  noise(ctx, W, H, 8, rng(23));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------------------------------------------------------------------
//  Casas coloniales (v0.3). Referencias: De María, "Montevideo antiguo" (S31):
//  rejas muy salientes, puertas de zaguán con ventanillo y cruz de hierro,
//  zócalo, pretil de azotea, caños que vierten a la calle. Casas Lavalleja,
//  Montero, Rivera y Toribio como modelo general.
// ---------------------------------------------------------------------

// Muro encalado: u = metros/3 (repite), v = 0 (suelo) .. 1 (tope del muro).
// Zócalo oscuro abajo (~0,6 m en una casa de 4,5 m), manchas de humedad y cal gastada.
export function wallTexture(seed = 11) {
  const r = rng(seed);
  const W = 256, H = 256;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(150,135,110,${r() * 0.06})`;
    ctx.beginPath(); ctx.ellipse(r() * W, r() * H, 8 + r() * 30, 6 + r() * 22, 0, 0, Math.PI * 2); ctx.fill();
  }
  // humedad que sube del suelo
  const g = ctx.createLinearGradient(0, H, 0, H - 70);
  g.addColorStop(0, 'rgba(110,100,80,0.28)'); g.addColorStop(1, 'rgba(110,100,80,0)');
  ctx.fillStyle = g; ctx.fillRect(0, H - 70, W, 70);
  // zócalo
  ctx.fillStyle = 'rgba(128,116,96,0.55)'; ctx.fillRect(0, H - 34, W, 34);
  ctx.fillStyle = 'rgba(70,60,48,0.35)'; ctx.fillRect(0, H - 36, W, 3);
  // chorreaduras bajo el pretil
  for (let i = 0; i < 10; i++) {
    const x = r() * W, l = 20 + r() * 60;
    const gr = ctx.createLinearGradient(0, 8, 0, 8 + l);
    gr.addColorStop(0, 'rgba(90,85,70,0.18)'); gr.addColorStop(1, 'rgba(90,85,70,0)');
    ctx.fillStyle = gr; ctx.fillRect(x, 8, 3 + r() * 6, l);
  }
  // cornisa / pretil
  ctx.fillStyle = 'rgba(80,72,58,0.22)'; ctx.fillRect(0, 0, W, 9);
  noise(ctx, W, H, 12, r);
  return toTex(c, null);
}

// Puerta de zaguán de dos hojas con tableros, clavos y ventanillo con cruz de hierro.
export function doorTexture(seed = 12) {
  const r = rng(seed);
  const W = 128, H = 256;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  // vetas
  for (let i = 0; i < 160; i++) {
    ctx.strokeStyle = `rgba(60,40,20,${0.05 + r() * 0.08})`; ctx.lineWidth = 1;
    const x = r() * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (r() - 0.5) * 6, H); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(W / 2 - 1.5, 0, 3, H);         // junta entre hojas
  for (const x0 of [6, W / 2 + 6]) {
    const w = W / 2 - 12;
    for (const [y0, h] of [[10, 70], [92, 70], [174, 72]]) {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      for (const [cx, cy] of [[x0 + 6, y0 + 6], [x0 + w - 6, y0 + 6], [x0 + 6, y0 + h - 6], [x0 + w - 6, y0 + h - 6]]) { ctx.beginPath(); ctx.arc(cx, cy, 2, 0, 7); ctx.fill(); }
    }
  }
  // ventanillo con cruz de hierro (hoja derecha)
  const vx = W / 2 + 14, vy = 30, vw = 34, vh = 30;
  ctx.fillStyle = '#15120e'; ctx.fillRect(vx, vy, vw, vh);
  ctx.strokeStyle = '#3b3b3b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(vx + vw / 2, vy); ctx.lineTo(vx + vw / 2, vy + vh); ctx.moveTo(vx, vy + vh / 2); ctx.lineTo(vx + vw, vy + vh / 2); ctx.stroke();
  // aldaba y cerradura
  ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(W / 2 - 10, 140, 5, 0, 7); ctx.fill();
  ctx.fillRect(W / 2 + 6, 136, 6, 14);
  noise(ctx, W, H, 10, r);
  return toTex(c, null);
}

// Postigos de ventana (dos hojas con tableros), sobre vidrio oscuro pequeño.
export function shutterTexture(seed = 13) {
  const r = rng(seed);
  const W = 128, H = 192;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 100; i++) {
    ctx.strokeStyle = `rgba(60,40,20,${0.04 + r() * 0.07})`;
    const x = r() * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(W / 2 - 1.5, 0, 3, H);
  // vidrios pequeños en la parte alta (De María: "vidrios pequeños")
  for (const x0 of [8, W / 2 + 6]) {
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 2; gx++) {
      ctx.fillStyle = 'rgba(25,30,35,0.92)'; ctx.fillRect(x0 + gx * 25, 10 + gy * 26, 21, 22);
      ctx.fillStyle = 'rgba(200,210,220,0.18)'; ctx.fillRect(x0 + gx * 25 + 2, 12 + gy * 26, 6, 18);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(x0, 100, W / 2 - 14, 80);
  }
  noise(ctx, W, H, 10, r);
  return toTex(c, null);
}

// Reja de hierro forjado (canal alfa). u = metros (1 tile = 1 m), v = 0..1 en el alto.
export function ironBarsTexture() {
  const W = 128, H = 256;
  const [c, ctx] = canvas(W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#1b1b1b';
  for (let i = 0; i < 8; i++) ctx.fillRect(i * 16 + 6, 0, 5, H);       // barrotes cada ~12 cm
  for (const y of [0, H / 2 - 3, H - 8]) ctx.fillRect(0, y, W, 8);      // planchuelas
  // remates en lanza arriba
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 16 + 3, 14); ctx.lineTo(i * 16 + 8.5, 4); ctx.lineTo(i * 16 + 14, 14); ctx.fill(); }
  const t = toTex(c, null, 4); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// v0.9: fachadas de hoy (capa 2026, edificios de OpenStreetMap). Un módulo = un vano de 3,6 m por un
// piso de 3,2 m; la malla repite el módulo con u = metros / 3,6 y v = metros / 3,2.
// 'muro': hormigón o revoque con una ventana por módulo; 'vidrio': muro cortina de oficinas.
export function modernFacadeTexture(tipo = 'muro', seed = 21) {
  const r = rng(seed);
  const W = 128, H = 128;
  const [c, ctx] = canvas(W, H);
  if (tipo === 'vidrio') {
    ctx.fillStyle = '#5d6a74'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfd3d4'; ctx.fillRect(0, 0, W, 14);          // losa
    ctx.fillStyle = '#9aa1a5'; ctx.fillRect(0, 0, 4, H); ctx.fillRect(W / 2 - 2, 14, 4, H - 14); // parantes
  } else {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) { ctx.fillStyle = `rgba(120,120,120,${r() * 0.05})`; ctx.fillRect(r() * W, r() * H, 10 + r() * 30, 6 + r() * 20); }
    ctx.fillStyle = 'rgba(90,90,90,0.18)'; ctx.fillRect(0, 0, W, 5);   // canto de losa
    const wx = 22, ww = W - 44, wy = 30, wh = 72;
    ctx.fillStyle = 'rgba(70,70,70,0.45)'; ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);   // marco
    ctx.fillStyle = '#39424a'; ctx.fillRect(wx, wy, ww, wh);                            // vidrio
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(wx, wy, ww, wh / 3);
    ctx.fillStyle = '#8b9095'; ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);               // carpintería
    ctx.fillStyle = 'rgba(80,80,80,0.35)'; ctx.fillRect(wx - 6, wy + wh + 4, ww + 12, 5); // antepecho
  }
  noise(ctx, W, H, 8, r);
  return toTex(c, null);
}

// Friso de bronce del Monumento a Artigas (S57: «el Éxodo del Pueblo Oriental», casi 2 m de alto).
// Es una REPRESENTACIÓN genérica (una columna de gente a pie, a caballo y en carretas, hacia un lado),
// no una copia del relieve de Zanelli. Un paño = 8 m de friso.
// Letras de bronce sobre fondo transparente (la inscripción del monumento).
export function letrasTexture(texto) {
  const [c, ctx] = canvas(1024, 160);
  ctx.clearRect(0, 0, 1024, 160);
  ctx.font = '600 120px Georgia, "Times New Roman", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.letterSpacing = '24px';
  ctx.fillStyle = '#2f362b'; ctx.fillText(texto, 514, 84);
  ctx.fillStyle = '#5d6a52'; ctx.fillText(texto, 512, 80);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function frisoTexture(seed = 1923) {
  const r = rng(seed);
  const W = 512, H = 128;
  const [c, ctx] = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4d5545'); g.addColorStop(1, '#353b30');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2b3027'; ctx.fillRect(0, 0, W, 6); ctx.fillRect(0, H - 8, W, 8);   // listeles
  const figura = (x, s, luz) => {
    ctx.fillStyle = luz ? '#7d8a6c' : '#5f6a52';
    const y = H - 10;
    ctx.beginPath(); ctx.ellipse(x, y - 78 * s, 7 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();       // cabeza
    ctx.beginPath(); ctx.moveTo(x - 12 * s, y); ctx.lineTo(x - 9 * s, y - 68 * s); ctx.lineTo(x + 9 * s, y - 68 * s); ctx.lineTo(x + 14 * s, y); ctx.fill(); // cuerpo con poncho
  };
  const caballo = (x, s) => {
    ctx.fillStyle = '#6e7a5e'; const y = H - 10;
    ctx.beginPath(); ctx.ellipse(x, y - 42 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 22 * s, y - 40 * s, 4 * s, 40 * s); ctx.fillRect(x + 18 * s, y - 40 * s, 4 * s, 40 * s);
    ctx.save(); ctx.translate(x + 22 * s, y - 50 * s); ctx.rotate(-0.7); ctx.fillRect(0, -5 * s, 26 * s, 10 * s); ctx.restore();
    figura(x - 2 * s, s * 0.8, true);
  };
  const carreta = (x, s) => {
    const y = H - 10; ctx.fillStyle = '#5a6450';
    ctx.fillRect(x - 34 * s, y - 62 * s, 68 * s, 36 * s);
    ctx.strokeStyle = '#7d8a6c'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(x, y - 22 * s, 20 * s, 0, Math.PI * 2); ctx.stroke();
  };
  let x = 10;
  while (x < W - 10) {
    const k = r();
    if (k < 0.12) { carreta(x + 34, 1); x += 80; } else if (k < 0.3) { caballo(x + 26, 1); x += 60; } else { figura(x + 10, 0.85 + r() * 0.2, r() < 0.5); x += 16 + r() * 10; }
  }
  noise(ctx, W, H, 10, r);
  return toTex(c, null);
}

// Pavimento de la Plaza Independencia: baldosas de piedra (OSM: surface=paving_stones). El dibujo (paños de
// 3 m con junta clara) es GENÉRICO: no se relevó el de la plaza. Un paño de textura = 3 m.
export function pavimentoPlazaTexture(seed = 5) {
  const r = rng(seed);
  const W = 128, H = 128;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#e3e0da'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#cfcac2'; ctx.fillRect(6, 6, W - 12, H - 12);
  ctx.strokeStyle = 'rgba(90,85,80,0.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(6 + i * (W - 12) / 4, 6); ctx.lineTo(6 + i * (W - 12) / 4, H - 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6, 6 + i * (H - 12) / 4); ctx.lineTo(W - 6, 6 + i * (H - 12) / 4); ctx.stroke(); }
  noise(ctx, W, H, 10, r);
  return toTex(c, null);
}

// Fachada de edificio histórico del Centro (Teatro Solís, Palacio Salvo): un vano por tile (1 tile = un vano
// de ancho × un piso de alto). Revoque que imita sillería (juntas horizontales y verticales), ventana con
// marco y moldura; `vano`: 'recta' | 'arco' | 'ciego' (paño con pilastra, sin ventana). Genérico: no reproduce
// el dibujo real de cada fachada.
export function fachadaHistoricaTexture({ color = '#e2d8c4', vano = 'recta', seed = 31 } = {}) {
  const r = rng(seed);
  const W = 128, H = 128;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(70,60,45,0.22)'; ctx.lineWidth = 1.2;
  for (let y = 0; y < H; y += 16) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
    for (let x = (y / 16) % 2 ? 0 : 21; x < W; x += 42) { ctx.beginPath(); ctx.moveTo(x + 0.5, y); ctx.lineTo(x + 0.5, y + 16); ctx.stroke(); } }
  ctx.fillStyle = 'rgba(60,50,40,0.18)'; ctx.fillRect(0, H - 8, W, 8);          // cornisa de piso
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, H - 10, W, 2);
  if (vano === 'ciego') {
    ctx.fillStyle = 'rgba(60,50,40,0.12)'; ctx.fillRect(W / 2 - 10, 0, 20, H - 8);   // pilastra
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(W / 2 - 10, 0, 3, H - 8);
  } else {
    const wx = 44, ww = W - 88, wy = 30, wh = 64;
    const camino = (x, y, w, h) => { ctx.beginPath(); if (vano === 'arco') { ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); } else ctx.rect(x, y, w, h); ctx.closePath(); };
    ctx.fillStyle = 'rgba(90,78,60,0.45)'; camino(wx - 6, wy - 6, ww + 12, wh + 6); ctx.fill();     // moldura
    ctx.fillStyle = color; camino(wx - 3, wy - 3, ww + 6, wh + 3); ctx.fill();
    ctx.fillStyle = '#4b4d50'; camino(wx, wy, ww, wh); ctx.fill();                                    // vidrio en sombra
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(wx, wy + wh * 0.35, ww, wh * 0.2);
    ctx.fillStyle = 'rgba(180,170,150,0.9)'; ctx.fillRect(wx + ww / 2 - 1.5, wy + (vano === 'arco' ? ww / 2 : 0), 3, wh - (vano === 'arco' ? ww / 2 : 0));
    ctx.fillStyle = 'rgba(80,70,55,0.5)'; ctx.fillRect(wx - 10, wy + wh, ww + 20, 6);                  // alféizar
    if (vano === 'recta') { ctx.fillStyle = 'rgba(80,70,55,0.45)'; ctx.fillRect(wx - 10, wy - 14, ww + 20, 6); }   // guardapolvo
  }
  noise(ctx, W, H, 10, r);
  return toTex(c, null);
}

// Empedrado de cuña: piedras irregulares, redondeadas, en hiladas sueltas. 1 tile = 2 m × 2 m. Genérico.
export function empedradoTexture(seed = 1835) {
  const r = rng(seed);
  const W = 256, H = 256;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#8f877a'; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H + 16; y += 18) {
    let x = -r() * 20;
    while (x < W + 10) {
      const w = 14 + r() * 12, h = 12 + r() * 6, g = 160 + r() * 45;
      for (const dx of [0, -W, W]) for (const dy of [0, -H, H]) {
        ctx.fillStyle = `rgb(${g + 8},${g + 2},${g - 10})`;
        ctx.beginPath(); ctx.ellipse(x + w / 2 + dx, y + (r() - 0.5) * 3 + dy, w / 2 - 1.5, h / 2 - 1.5, (r() - 0.5) * 0.4, 0, Math.PI * 2); ctx.fill();
      }
      x += w + 1 + r() * 2;
    }
  }
  noise(ctx, W, H, 14, r);
  return toTex(c, null);
}
