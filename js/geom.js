// Utilidades geométricas. Convención: puntos 2D [x, z] en metros (planta).
import * as THREE from 'three';

export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function shapeFrom(points, holes = []) {
  const s = new THREE.Shape();
  points.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  for (const h of holes) {
    const p = new THREE.Path();
    h.forEach(([x, z], i) => (i ? p.lineTo(x, -z) : p.moveTo(x, -z)));
    p.closePath();
    s.holes.push(p);
  }
  return s;
}

// Extruye una planta entre y0 e y1. UVs en metros.
export function extrude(points, y0, y1, mat, holes = []) {
  const g = new THREE.ExtrudeGeometry(shapeFrom(points, holes), { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function flat(points, y, mat, holes = []) {
  const g = new THREE.ShapeGeometry(shapeFrom(points, holes));
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

// Normal "derecha" de un segmento: para dirección (dx,dz) -> (dz,-dx)... ver nota:
// con +z hacia el sur, una muralla trazada de norte a sur tiene su derecha al oeste.
// Usamos n = (-dz, dx) normalizado (izquierda en planta con z hacia abajo = este para N->S).
export function offsetPolyline(pts, d) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const n1 = segNormal(i > 0 ? pts[i - 1] : p, i > 0 ? p : b);
    const n2 = segNormal(i < pts.length - 1 ? p : a, i < pts.length - 1 ? b : p);
    let nx = n1[0] + n2[0], nz = n1[1] + n2[1];
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const k = d / Math.max(0.3, nx * n1[0] + nz * n1[1]);
    out.push([p[0] + nx * k, p[1] + nz * k]);
  }
  return out;
}

export function segNormal(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const l = Math.hypot(dx, dz) || 1;
  return [-dz / l, dx / l];
}

// Banda (muro) a lo largo de una polilínea, de ancho w centrado.
export function bandPolygon(pts, w, shift = 0) {
  const L = offsetPolyline(pts, shift + w / 2);
  const R = offsetPolyline(pts, shift - w / 2);
  return [...L, ...R.reverse()];
}

export function pointInPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > pt[1]) !== (zj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function lineIntersect(p1, p2, p3, p4) {
  const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
  if (Math.abs(d) < 1e-9) return [(p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2];
  const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / d;
  return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
}

// Traza abaluartada cuadrada. Devuelve puntos en planta (mundo).
//  L: lado de punta a punta; ret: retiro de la cortina; sh: {u, v} hombro.
//  Lados s=0..3: oeste, norte, este, sur.
export function bastionTrace(cx, cz, L, ret, sh, rot = 0) {
  const h = L / 2;
  const sides = [];
  for (let s = 0; s < 4; s++) {
    const th = Math.PI + s * Math.PI / 2 + rot;
    const n = [Math.cos(th), Math.sin(th)];
    const t = [-Math.sin(th), Math.cos(th)];
    const P = (u, v) => [cx + n[0] * (h - v) + t[0] * u, cz + n[1] * (h - v) + t[1] * u];
    sides.push({ n, t, P });
  }
  const outer = [];
  for (const sd of sides) {
    outer.push(sd.P(-h, 0), sd.P(-sh.u, sh.v), sd.P(-sh.u, ret), sd.P(sh.u, ret), sd.P(sh.u, sh.v));
  }
  return { outer, sides, h };
}

// Contraescarpa: paralela a las caras de los baluartes, a distancia W.
export function counterscarp(trace, sh, W, extraEast = null) {
  const { sides, h } = trace;
  const faceOff = (s, which) => {
    const sd = sides[s];
    const a = which < 0 ? sd.P(-h, 0) : sd.P(sh.u, sh.v);
    const b = which < 0 ? sd.P(-sh.u, sh.v) : sd.P(h, 0);
    const nn = sd.n; // hacia afuera aproximadamente
    // normal exacta de la cara, orientada hacia afuera
    let [nx, nz] = segNormal(a, b);
    if (nx * nn[0] + nz * nn[1] < 0) { nx = -nx; nz = -nz; }
    return [[a[0] + nx * W, a[1] + nz * W], [b[0] + nx * W, b[1] + nz * W]];
  };
  const pts = [];
  for (let s = 0; s < 4; s++) {
    const prev = (s + 3) % 4;
    const fA = faceOff(prev, 1), fB = faceOff(s, -1);
    pts.push(lineIntersect(fA[0], fA[1], fB[0], fB[1])); // saliente
    const f1 = faceOff(s, -1), f2 = faceOff(s, 1);
    if (extraEast && s === 2) {
      for (const [u, v] of extraEast) pts.push(sides[2].P(u, v));
    } else {
      pts.push(lineIntersect(f1[0], f1[1], f2[0], f2[1])); // entrante
    }
  }
  return pts;
}

// Constructor de geometría por cuadriláteros (para fusionar miles de casas).
export class QuadBuilder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; }
  quad(p, uvs, color, hint) {
    // p: 4 vértices [x,y,z]; triángulos (0,1,2) (0,2,3)
    const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2];
    const vx = p[2][0] - p[0][0], vy = p[2][1] - p[0][1], vz = p[2][2] - p[0][2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) {
      p = [p[0], p[3], p[2], p[1]]; uvs = [uvs[0], uvs[3], uvs[2], uvs[1]];
      nx = -nx; ny = -ny; nz = -nz;
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...p[i]); this.nor.push(nx, ny, nz); this.uv.push(...uvs[i]);
      this.col.push(color.r, color.g, color.b);
    }
  }
  tri(p, uvs, color, hint) {
    const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2];
    const vx = p[2][0] - p[0][0], vy = p[2][1] - p[0][1], vz = p[2][2] - p[0][2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) {
      p = [p[0], p[2], p[1]]; uvs = [uvs[0], uvs[2], uvs[1]]; nx = -nx; ny = -ny; nz = -nz;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    for (let i = 0; i < 3; i++) {
      this.pos.push(...p[i]); this.nor.push(nx / l, ny / l, nz / l); this.uv.push(...uvs[i]);
      this.col.push(color.r, color.g, color.b);
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// Desplazamiento de un polígono cerrado (con esquinas a inglete).
export function offsetRing(poly, d) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = poly[i], a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n];
    const n1 = segNormal(a, p), n2 = segNormal(p, b);
    let nx = n1[0] + n2[0], nz = n1[1] + n2[1];
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const k = d / Math.max(0.25, nx * n1[0] + nz * n1[1]);
    out.push([p[0] + nx * k, p[1] + nz * k]);
  }
  return out;
}
export function ringAreaAbs(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; }
  return Math.abs(a / 2);
}
export function offsetInside(poly, d) {
  const a = offsetRing(poly, d), b = offsetRing(poly, -d);
  return ringAreaAbs(a) < ringAreaAbs(b) ? a : b;
}
export function offsetOutside(poly, d) {
  const a = offsetRing(poly, d), b = offsetRing(poly, -d);
  return ringAreaAbs(a) > ringAreaAbs(b) ? a : b;
}
