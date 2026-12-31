// =====================================================================
//  Las fachadas y las azoteas de hoy (2026)
// ---------------------------------------------------------------------
//  Gus, 31/12/2026: los edificios de 2026 «parecen una maqueta de PSX1».
//  DATO: la planta y la altura de cada edificio (js/hoy2026.js).
//  Sale de la planta: qué pared da a la calle, cuál a un patio y cuál es
//  medianera (tiene otro edificio pegado). Las medianeras van ciegas.
//  SUPUESTO: todo lo demás. El tipo de fachada (casa, casa de renta, bloque
//  moderno, torre, oficina, galpón) se elige por la altura, el uso y el azar;
//  ventanas, cortinas, balcones, cornisas, pretiles, tanques, equipos de aire
//  y colores son genéricos y NO copian el edificio real.
//  Las ventanas las dibuja el sombreador, hundidas en el muro y con el cielo
//  reflejado. Balcones y cornisas son volúmenes y sólo se dibujan de cerca.
// =====================================================================
import * as THREE from 'three';
import { pointInPoly } from './geom.js';

export const CASA = 0, GALPON = 1, RENTA = 2, MODERNO = 3, TORRE = 4, OFICINA = 5, CIEGO = 6;
export const FRENTE = 0, FONDO = 1, MEDIANERA = 2;

// ---------------------------------------------------------------- EL DIBUJO (lo incluye js/tinta.js en los materiales de tipo «fachada», «azoteahoy», «obra» y «reja»)
export const VERTICE_HOY = /* glsl */ `attribute vec4 aFach; varying vec4 vF; varying vec2 vUF; varying vec3 vNw;`;
export const DIBUJO_HOY = /* glsl */ `
  varying vec4 vF; varying vec2 vUF; varying vec3 vNw;
  /** Cuánto del píxel (de ancho w) cae entre a y b: bordes limpios a cualquier distancia. */
  float tramo(float x, float a, float b, float w) { return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }
  float hoja(vec2 q, vec2 a, vec2 b, vec2 w) { return tramo(q.x, a.x, b.x, w.x) * tramo(q.y, a.y, b.y, w.y); }
  /** Lo que refleja un vidrio: cielo hacia arriba, la vereda de enfrente hacia abajo. */
  vec3 reflejo(vec3 R, float alto) { return mix(vec3(0.40, 0.39, 0.37), cieloLiso(normalize(vec3(R.x, abs(R.y) + 0.03, R.z))), smoothstep(-0.05, 0.3, R.y + min(alto, 60.0) * 0.006)); }

  /** pinta: el color mate. vidrio: el color propio del vidrio (no lo cambia la sombra). gl: cuánto hay de vidrio. */
  void fachadaHoy(vec3 muro, out vec3 pinta, out vec3 vidrio, out float gl) {
    float cod = floor(vF.z + 0.5), n = floor(cod / 32.0), tc = cod - 32.0 * n, tipo = floor(tc / 4.0), clase = tc - 4.0 * tipo;
    float L = vF.x, piso = vF.y, sem = vF.w, alto = n * piso;
    vec2 p = vUF, w = max(fwidth(p), vec2(1e-4)); float px = max(w.x, w.y), cerca = 1.0 - smoothstep(0.04, 0.16, px);
    vec3 N = normalize(vNw), T = vec3(-N.z, 0.0, N.x), V = normalize(vMundo - cameraPosition);
    gl = 0.0; vidrio = vec3(0.0);
    // el revoque: despareja suave, chorreaduras bajo el pretil y la humedad del pie
    float mancha = cfbm(p * 0.22 + sem * 90.0), chorro = cn(vec2(p.x * 1.7 + sem * 40.0, p.y * 0.09));
    pinta = muro * (0.90 + 0.18 * mancha);
    pinta *= 1.0 - (clase > 1.5 ? 0.13 : 0.08) * smoothstep(0.45, 0.95, chorro) * smoothstep(-9.0, 0.5, p.y - alto);
    pinta *= mix(1.0, 0.97 + 0.06 * cn(p * 17.0), cerca);
    pinta *= mix(0.74, 1.0, smoothstep(-0.5, 2.6, p.y));
    bool ladrillo = tipo > 3.5 && tipo < 4.5 && fract(sem * 7.0) > 0.62 && clase < 1.5;
    if (ladrillo) {
      vec2 l = p / vec2(0.25, 0.075); l.x += 0.5 * mod(floor(l.y), 2.0); vec2 fl = abs(fract(l) - 0.5) * 2.0;
      pinta *= mix(vec3(1.0), vec3((0.86 + 0.26 * c21(floor(l))) * (1.0 - 0.18 * max(smoothstep(0.86, 0.96, fl.x), smoothstep(0.72, 0.9, fl.y)))), 1.0 - smoothstep(0.015, 0.05, px));
    }
    if (clase > 1.5) pinta = mix(pinta, vec3(dot(pinta, vec3(0.333))) * vec3(1.0, 0.97, 0.92), 0.45) * 0.95;   // medianera: revoque sin pintar
    if (!gl_FrontFacing || clase > 1.5 || p.y > alto || p.y < 0.0 || L < 1.7) return;

    // ---- la grilla de vanos
    bool frente = clase < 0.5;
    float ancho = tipo < 0.5 ? 3.0 : tipo < 1.5 ? 5.6 : tipo < 2.5 ? 2.8 : tipo < 3.5 ? 3.3 : tipo < 4.5 ? 3.7 : tipo < 5.5 ? 1.7 : 5.2; if (!frente && tipo < 4.5) ancho = 3.4;
    float nb = max(1.0, floor(L / ancho + 0.5)), b = L / nb;
    vec2 cel = vec2(min(floor(p.x / b), nb - 1.0), min(floor(p.y / piso), n - 1.0)), q = p - cel * vec2(b, piso);
    float az = c21(cel + floor(sem * 977.0)), col = c21(vec2(cel.x, floor(sem * 1571.0))), hw = 0.6, y0 = 0.95, y1 = piso - 0.6, hondo = 0.2; bool pb = cel.y < 0.5, vano = true, puerta = false;
    if (tipo > 5.5) {   // iglesias y otros: pilastras y una ventana alta por paño
      pinta *= 1.0 - 0.16 * (1.0 - tramo(abs(q.x - b * 0.5), 0.0, b * 0.5 - 0.4, w.x)) * (1.0 - smoothstep(0.5, 1.5, px)); tipo = 2.0; frente = false;
      hw = 0.65; y0 = piso * 0.42; y1 = piso * 0.80; vano = L > 6.0; hondo = 0.3; pb = false;
    }
    else if (tipo > 4.5) { hw = b * 0.5 - 0.04; y0 = pb ? 0.1 : 0.85; y1 = piso - 0.1; hondo = 0.06; }
    else if (!frente) { bool chica = col > 0.68; hw = chica ? 0.32 : 0.62; y0 = chica ? 1.45 : 0.95; y1 = min(piso - 0.55, y0 + (chica ? 0.7 : 1.4)); vano = az > 0.1 && col > 0.12; hondo = 0.14; }
    else if (tipo < 0.5) { puerta = pb && abs(cel.x - floor(fract(sem * 31.0) * nb)) < 0.5; hw = puerta ? 0.62 : 0.52; y0 = puerta ? 0.05 : pb ? 0.85 : 0.2; y1 = min(piso - 0.95, 2.95); hondo = 0.26; }
    else if (tipo < 1.5) { puerta = pb && mod(cel.x + floor(sem * 9.0), 3.0) < 0.5; hw = puerta ? min(1.8, b * 0.4) : b * 0.3; y0 = puerta ? 0.0 : piso * 0.55; y1 = puerta ? min(3.4, piso - 0.5) : piso - 0.55; hondo = 0.16; }
    else if (tipo < 2.5) { hw = 0.58; y0 = pb ? 0.75 : 0.12; y1 = piso - 0.6; hondo = 0.26; puerta = pb && abs(cel.x - floor(nb * 0.5)) < 0.5; if (puerta) y0 = 0.05; }
    else if (tipo < 3.5) { bool cinta = fract(sem * 13.0) > 0.6; hw = cinta ? b * 0.5 - 0.07 : min(b * 0.5 - 0.45, 1.05); if (pb) { y0 = 0.35; hw = b * 0.5 - 0.3; } }
    else { bool balcon = mod(cel.x + floor(sem * 5.0), 2.0) < 0.5; hw = balcon ? min(1.25, b * 0.5 - 0.3) : 0.72; y0 = balcon ? 0.06 : 0.95; y1 = piso - 0.5; if (pb) { y0 = 0.15; hw = b * 0.5 - 0.25; } }
    y1 = max(y1, y0 + 0.5);
    float lejos = smoothstep(0.28, 0.75, max(w.x / b, w.y / piso)), medio = vano ? 2.0 * hw * (y1 - y0) / (b * piso) : 0.0;
    vec2 a = vec2(b * 0.5 - hw, y0), c = vec2(b * 0.5 + hw, y1);

    // ---- lo que rodea al vano
    vec3 claro = mix(muro, vec3(0.95, 0.93, 0.88), 0.55);
    if (frente && (tipo < 0.5 || (tipo > 1.5 && tipo < 2.5))) {
      if (vano) { float marco = hoja(q, a - vec2(0.17, puerta ? 0.0 : 0.1), c + vec2(0.17, 0.2), w); pinta = mix(pinta, claro * (0.92 + 0.1 * mancha), marco * (1.0 - lejos)); }
      pinta *= 1.0 - 0.3 * hoja(q, vec2(a.x - 0.24, y1 + 0.13), vec2(c.x + 0.24, y1 + 0.2), w) * (1.0 - lejos);
      pinta = mix(pinta, pinta * 0.74, tramo(p.y, -1.0, 0.6, w.y));                                    // zócalo
      if (tipo > 1.5 && pb) pinta *= 1.0 - 0.2 * tramo(mod(p.y, 0.52), 0.0, 0.05, w.y) * cerca;          // almohadillado
      if (!pb) pinta = mix(pinta, claro, tramo(q.y, 0.0, 0.14, w.y));                                  // imposta
    } else if (tipo > 2.5 && tipo < 4.5) {
      pinta = mix(pinta, mix(claro, vec3(0.70, 0.69, 0.66), 0.5), tramo(q.y, 0.0, 0.2, w.y) * (ladrillo ? 0.9 : 0.5));   // canto de losa
      pinta *= 1.0 - 0.22 * tramo(q.y, piso - 0.05, piso, w.y);
      if (tipo < 3.5 && fract(sem * 13.0) > 0.6 && !pb) pinta = mix(pinta, muro * 0.80, tramo(q.y, y0, y1, w.y));
    } else if (tipo > 4.5) pinta = mix(muro * 0.62, vec3(0.50, 0.53, 0.55), 0.55);
    if (!vano) return;
    if (!puerta && tipo < 4.5) pinta = mix(pinta, claro * 0.95, hoja(q, vec2(a.x - 0.1, y0 - 0.09), vec2(c.x + 0.1, y0), w) * (1.0 - lejos));   // antepecho

    // ---- el vano, hundido en el muro
    float hueco = hoja(q, a, c, w), vn = max(-dot(V, N), 0.12);
    vec2 g = q + vec2(dot(V, T), V.y) / vn * hondo, dg = c - a; float dentroV = hoja(g, a, c, w);
    float sn = dot(uSol, N); vec2 s = g + vec2(dot(uSol, T), uSol.y) / max(sn, 0.12) * hondo; float sol = sn > 0.0 ? hoja(s, a, c, max(w, vec2(0.04))) : 0.0;
    vec3 jamba = muro * (g.y > c.y ? 0.46 : g.y < a.y ? 0.86 : 0.64);
    // cortina de enrollar: cada ventana a su altura
    float baja = tipo > 4.5 || puerta || (pb && tipo > 2.5) ? 0.0 : az < 0.34 ? 0.0 : az < 0.58 ? 0.28 : az < 0.8 ? 0.55 : 1.0; if (tipo < 1.5 && tipo > 0.5) baja = 0.0;
    float yp = c.y - baja * dg.y, cort = tramo(g.y, yp, c.y + 1.0, w.y) * step(0.01, baja);
    float tono = fract(sem * 53.0); vec3 tela = tono < 0.45 ? vec3(0.88, 0.86, 0.80) : tono < 0.7 ? vec3(0.72, 0.69, 0.62) : tono < 0.88 ? vec3(0.50, 0.38, 0.27) : vec3(0.42, 0.49, 0.43);
    tela *= 1.0 - 0.22 * tramo(mod(g.y, 0.07), 0.0, 0.018, w.y) * (1.0 - smoothstep(0.012, 0.04, px)) - 0.25 * smoothstep(0.10, 0.0, g.y - yp) * cerca;
    // carpintería
    vec3 carp = tipo > 4.5 ? vec3(0.62, 0.65, 0.66) : tipo < 2.5 ? (tono < 0.5 ? vec3(0.86, 0.84, 0.78) : vec3(0.36, 0.28, 0.21)) : (tono < 0.6 ? vec3(0.74, 0.75, 0.75) : vec3(0.27, 0.27, 0.28));
    float gm = tipo > 4.5 ? 0.03 : 0.055, hojas = hoja(g, a + gm, c - gm, w); hojas *= 1.0 - tramo(abs(g.x - b * 0.5), 0.0, gm * 0.6, w.x);
    if (tipo < 2.5) hojas *= 1.0 - tramo(abs(g.y - mix(a.y, c.y, 0.72)), 0.0, 0.03, w.y);
    if (puerta) { hojas *= tramo(g.y, mix(a.y, c.y, 0.78), c.y, w.y); carp = tipo > 0.5 && tipo < 1.5 ? vec3(0.42, 0.46, 0.47) : mix(vec3(0.30, 0.20, 0.13), vec3(0.20, 0.27, 0.23), step(0.6, fract(sem * 17.0))); carp *= 1.0 - 0.2 * tramo(mod(g.x, 0.31), 0.0, 0.03, w.x) * cerca; }
    // el vidrio: adentro oscuro o con visillo, y el reflejo encima
    vec3 Nr = normalize(N + (vec3(c21(cel + 5.0), c21(cel + 9.0), c21(cel + 3.0)) - 0.5) * 0.05), R = reflect(V, Nr);
    float F = 0.16 + 0.74 * pow(1.0 - clamp(-dot(V, Nr), 0.0, 1.0), 3.2); if (tipo > 4.5) F = 0.34 + 0.6 * F;
    float vis = tipo > 4.5 ? 0.0 : step(0.45, fract(az * 7.3)) * (0.55 + 0.45 * smoothstep(0.1, 0.35, abs(g.x - b * 0.5) / (2.0 * hw)));
    vec3 pieza = mix(vec3(0.15, 0.155, 0.17), vec3(0.60, 0.57, 0.50), vis * 0.8) * (0.75 + 0.45 * sol);
    if (tipo > 4.5) pieza = mix(vec3(0.13, 0.18, 0.21), vec3(0.20, 0.24, 0.26), az);
    vidrio = mix(pieza, reflejo(R, p.y), F);
    vec3 mate = mix(mix(carp, vec3(0.0), 0.0), tela, cort) * mix(0.62, 1.0, sol);
    float vi = hojas * (1.0 - cort);
    // de cerca, cada parte; de lejos, el promedio de la pared con sus ventanas
    vec3 enVano = mix(jamba, mate, dentroV);
    pinta = mix(mix(pinta, enVano, hueco), mix(pinta, mix(carp, tela, 0.4) * 0.8, medio * 0.45), lejos);
    gl = mix(hueco * dentroV * vi, medio * (tipo > 4.5 ? 0.95 : 0.6), lejos);
  }
  /** Azotea: membrana en paños, con parches y agua estancada. */
  vec3 azoteaHoy(vec3 base) {
    vec2 q = mat2(vNw.y, 0.0, 0.0, 1.0) * vMundo.xz, w = fwidth(q); float px = max(w.x, w.y), cerca = 1.0 - smoothstep(0.05, 0.3, px);
    float parche = cfbm(q * 0.16), junta = tramo(mod(q.x + 0.3 * floor(q.y / 9.0), 1.05), 0.0, 0.05, w.x);
    vec3 c = base * (0.80 + 0.36 * parche) * (1.0 - 0.13 * junta * cerca) * mix(1.0, 0.95 + 0.1 * c21(floor(vec2(q.x / 1.05, q.y / 9.0))), cerca);
    return c * (1.0 - 0.13 * smoothstep(0.45, 0.85, cfbm(q * 0.23 + 4.0) * 1.15));
  }
  /** Vidriera de un local: adentro en penumbra, más claro hacia el fondo de arriba, y la calle reflejada. */
  void vidrieraHoy(out vec3 pinta, out vec3 vidrio, out float gl) {
    vec3 N = normalize(vNw), V = normalize(vMundo - cameraPosition); float F = 0.20 + 0.7 * pow(1.0 - clamp(-dot(V, N), 0.0, 1.0), 3.0);
    pinta = vec3(0.3); gl = 1.0; vidrio = mix(mix(vec3(0.17, 0.165, 0.16), vec3(0.50, 0.45, 0.36), smoothstep(0.35, 1.0, vUF.y) * 0.7), reflejo(reflect(V, N), 3.0), F);
  }
  void rejaHoy() {
    float w = length(fwidth(vMundo)), u = dot(vMundo.xz, vec2(-vNw.z, vNw.x));
    if (w < 0.035) { if (abs(fract(u / 0.12) - 0.5) < 0.38) discard; }
    else if (fract(dot(gl_FragCoord.xy, vec2(0.7549, 0.5698))) > 0.24) discard;
  }`;

// ---------------------------------------------------------------- QUÉ PARED ES CADA UNA
const raizDe = (id) => String(id).split('~')[0];
export function azarDe(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }

/** `cuerpos`: [{ id, p, alto }]. `calles`: ejes [{ p: [[x, z], …] }]. Devuelve clasificar(cuerpo, a, b, nx, nz). */
export function crearVecinos(cuerpos, calles) {
  const CEL = 24, grilla = new Map(), ejes = new Map(), k = (i, j) => i * 100003 + j, meter = (M, x0, z0, x1, z1, v) => { for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++) { const c = k(i, j), l = M.get(c); if (l) l.push(v); else M.set(c, [v]); } };
  for (const e of cuerpos) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of e.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    meter(grilla, x0, z0, x1, z1, { e, p: e.p, h: e.h || [], alto: e.alto, raiz: raizDe(e.id), x0, z0, x1, z1 });
  }
  for (const c of calles) for (let i = 0; i + 1 < c.p.length; i++) { const [ax, az] = c.p[i], [bx, bz] = c.p[i + 1]; meter(ejes, Math.min(ax, bx) - 9, Math.min(az, bz) - 9, Math.max(ax, bx) + 9, Math.max(az, bz) + 9, [ax, az, bx, bz]); }
  const en = (x, z, yo, raiz, alto) => {
    for (const v of grilla.get(k(Math.floor(x / CEL), Math.floor(z / CEL))) || []) {
      if (v.e === yo || x < v.x0 || x > v.x1 || z < v.z0 || z > v.z1 || v.alto < 3.5) continue;
      if (v.raiz === raiz && v.alto < alto) continue;                 // un cuerpo más bajo del mismo edificio no tapa: es un retiro
      if (pointInPoly([x, z], v.p) && !v.h.some((q) => pointInPoly([x, z], q))) return v;
    }
    return null;
  };
  const calleCerca = (x, z) => (ejes.get(k(Math.floor(x / CEL), Math.floor(z / CEL))) || []).some(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz) < 8; });
  return (e, [x1, z1], [x2, z2], nx, nz) => {
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2, raiz = raizDe(e.id);
    if (en(x + nx * 0.7, z + nz * 0.7, e, raiz, e.alto)) return MEDIANERA;
    let libre = 0; for (const d of [2.2, 4.5, 7, 10, 14, 19]) { if (en(x + nx * d, z + nz * d, e, raiz, e.alto)) break; libre = d; }
    if (libre < 2.2 && Math.hypot(x2 - x1, z2 - z1) > 6) return MEDIANERA;
    return libre >= 19 || (libre >= 7 && calleCerca(x + nx * 7.5, z + nz * 7.5)) ? FRENTE : FONDO;
  };
}

/** El tipo de fachada: por uso y altura, y el resto al azar (SUPUESTO). */
export function tipoDe(e, alto, sup, s) {
  if (['church', 'cathedral', 'chapel', 'ruins', 'gate'].includes(e.tipo)) return CIEGO;
  if (['office', 'commercial'].includes(e.tipo) || (e.tipo === 'hotel' && alto > 25)) return OFICINA;
  if (['warehouse', 'industrial', 'garage', 'garages', 'shed', 'transportation', 'roof', 'service'].includes(e.tipo) || (alto < 11 && sup > 750)) return GALPON;
  if (alto < 9.5) return s < 0.8 ? CASA : MODERNO;
  if (alto < 21) return s < 0.45 ? RENTA : s < 0.8 ? MODERNO : TORRE;
  return s < 0.3 ? MODERNO : s < 0.93 ? TORRE : OFICINA;
}
// colores tal como se ven (el dibujo no pasa por la conversión de sRGB): a ojo, SUPUESTOS
export const C = (h) => new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace);
const VIEJOS = [0xe9ddc3, 0xe2cfa9, 0xd9c7a8, 0xefe8d8, 0xd8b896, 0xc9c3b4, 0xdcc9b4, 0xe6d9c9, 0xc8b79d, 0xd3d1c6].map(C), NUEVOS = [0xe6e2d9, 0xd8d3c8, 0xcfcac0, 0xeae7e0, 0xc4bfb5, 0xdccfba, 0xbfb6a8, 0xd2d4d2].map(C), LADRILLOS = [0xae8a75, 0xa17f6c, 0xb79885].map(C);
const AZOTEAS = [0xbdbbb5, 0xd0cfca, 0xa9a69f, 0xc8c2b6, 0xb2aca1, 0xdedcd6, 0x9c9a95].map(C), HIERRO = C(0x45423d), LOSA = C(0xd2cec4), EQUIPO = C(0xdfdedA);
const uno = (l, s) => l[Math.floor(s * l.length) % l.length];
export const colorDe = (tipo, s) => (tipo === TORRE && (s * 7) % 1 > 0.62 ? uno(LADRILLOS, (s * 101) % 1) : uno(tipo === CASA || tipo === RENTA || tipo === CIEGO ? VIEJOS : NUEVOS, (s * 101) % 1)).clone().multiplyScalar(0.93 + ((s * 211) % 1) * 0.1);
export const azoteaDe = (s) => uno(AZOTEAS, (s * 307) % 1);

// ---------------------------------------------------------------- PAREDES Y VOLÚMENES
/** Paredes: u y v en metros; aFach = [largo, piso, tipo·4 + clase + 32·pisos, azar]. */
export class Paredes {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.f = []; }
  pared([x1, z1], [x2, z2], y0, yT, suelo, nx, nz, color, piso, pisos, tipo, clase, s) {
    if (-(x2 - x1) * nz + (z2 - z1) * nx < 0) [x1, z1, x2, z2] = [x2, z2, x1, z1];   // u corre siempre hacia el mismo lado visto de afuera
    const L = Math.hypot(x2 - x1, z2 - z1), a = [x1, y0, z1], b = [x2, y0, z2], c = [x2, yT, z2], d = [x1, yT, z1], v0 = y0 - suelo, v1 = yT - suelo, F = [L, piso, tipo * 4 + clase + 32 * pisos, s];
    const orden = [a, c, b, a, d, c], U = new Map([[a, [0, v0]], [b, [L, v0]], [c, [L, v1]], [d, [0, v1]]]);
    for (const q of orden) { this.pos.push(...q); this.nor.push(nx, 0, nz); this.uv.push(...U.get(q)); this.col.push(color.r, color.g, color.b); this.f.push(...F); }
  }
  build() {
    const g = new THREE.BufferGeometry(); for (const [n, l, k] of [['position', this.pos, 3], ['uv', this.uv, 2], ['aFach', this.f, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, k));
    // normal y color en un byte por componente: la mitad de memoria (el iPhone tiene poca)
    const n4 = new Int8Array(this.nor.length / 3 * 4), c4 = new Uint8Array(n4.length); for (let i = 0; i < n4.length / 4; i++) for (let j = 0; j < 3; j++) { n4[i * 4 + j] = Math.round(this.nor[i * 3 + j] * 127); c4[i * 4 + j] = Math.round(Math.min(1, this.col[i * 3 + j]) * 255); }
    g.setAttribute('normal', new THREE.BufferAttribute(n4, 4, true)); for (let i = 3; i < c4.length; i += 4) c4[i] = 255; g.setAttribute('color', new THREE.BufferAttribute(c4, 4, true));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
// una caja de 1 × 1 × 1 apoyada en la pared (sin la cara de atrás)
const CAJA = (() => { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); g.translate(0, 0.5, 0.5); const q = (n) => { const a = g.attributes[n], k = a.itemSize, o = []; for (let i = 0; i < a.count; i++) if (g.attributes.normal.getZ(i) > -0.5) for (let j = 0; j < k; j++) o.push(a.array[i * k + j]); return new THREE.Float32BufferAttribute(o, k); }, r = new THREE.BufferGeometry(); const at = ['position', 'normal', 'uv'].map((n) => [n, q(n)]); for (const [n, v] of at) r.setAttribute(n, v); return r; })();

/** Los volúmenes de cerca de una zona: balcones, cornisas y equipos de aire. */
export class Volumenes {
  constructor() { this.obra = []; this.reja = []; }
  /** frente que va de (x1, z1) a lo largo de t, con normal n; u0-u1 a lo largo, y0-y1 de alto, d0-d1 hacia afuera */
  caja(lista, o, u0, u1, y0, y1, d0, d1, color) { lista.push([o, (u0 + u1) / 2, u1 - u0, y0, y1 - y0, d0, d1 - d0, color]); }
  balcon(o, u0, u1, y, vuelo, macizo, color) {
    this.caja(this.obra, o, u0, u1, y - 0.15, y + 0.03, 0, vuelo, LOSA);
    if (macizo) { this.caja(this.obra, o, u0, u1, y, y + 0.95, vuelo - 0.1, vuelo, color); for (const u of [u0, u1 - 0.1]) this.caja(this.obra, o, u, u + 0.1, y, y + 0.95, 0, vuelo - 0.1, color); return; }
    this.caja(this.reja, o, u0, u1, y, y + 0.95, vuelo - 0.05, vuelo - 0.03, HIERRO);
    this.caja(this.obra, o, u0, u1, y + 0.95, y + 1.0, vuelo - 0.07, vuelo - 0.01, HIERRO); for (const u of [u0, u1 - 0.05]) this.caja(this.obra, o, u, u + 0.05, y + 0.95, y + 1.0, 0, vuelo - 0.05, HIERRO);
  }
  /** Lo que lleva una pared del frente (y los equipos de aire del fondo). `yT`: el techo; `pretil`: lo que sube sobre él. */
  vestir(o, L, suelo, yT, piso, pisos, base, tipo, clase, s, color, pretil) {
    if (clase === MEDIANERA || L < 1.7) return;
    const claro = color.clone().lerp(C(0xf2eee4), 0.55), r = (k) => azarDe(`${s}|${o[0]}|${k}`), top = yT + pretil;
    this.caja(this.obra, o, 0, L, top - 0.06, top + 0.05, -0.28, 0.07, tipo === CASA || tipo === RENTA ? claro : LOSA);   // tapa del pretil
    if (clase === FONDO) { if (tipo !== GALPON && tipo !== CIEGO) for (let k = 1; k < pisos; k++) if (r(k) < 0.3 && L > 3) { const u = 0.3 + r(k + 50) * (L - 1.4); this.caja(this.obra, o, u, u + 0.8, suelo + k * piso + 0.2, suelo + k * piso + 0.75, 0, 0.32, EQUIPO); } return; }
    const desde = Math.max(1, Math.ceil(base / piso));
    if (tipo === CASA || tipo === RENTA) {
      this.caja(this.obra, o, -0.05, L + 0.05, yT - 0.12, yT + 0.12, 0, 0.42, claro); this.caja(this.obra, o, 0, L, yT - 0.34, yT - 0.12, 0, 0.22, claro);
      const b = L / Math.max(1, Math.floor(L / (tipo === CASA ? 3 : 2.8) + 0.5)), n = Math.round(L / b);
      for (let k = desde; k < pisos; k++) {
        if (tipo === RENTA && k === desde && L > 6 && s % 0.1 > 0.04) { this.balcon(o, 0.5, L - 0.5, suelo + k * piso, 0.75, false, color); continue; }
        for (let i = 0; i < n; i++) if (tipo === CASA ? s % 0.02 > 0.008 : (i + k) % 2 === 0) this.balcon(o, (i + 0.5) * b - 0.85, (i + 0.5) * b + 0.85, suelo + k * piso + (tipo === CASA ? 0.15 : 0.05), 0.5, false, color);
      }
    } else if (tipo === TORRE) {
      const nb = Math.max(1, Math.floor(L / 3.7 + 0.5)), b = L / nb, par = Math.floor(s * 5), macizo = (s * 19) % 1 > 0.55, corrido = L > 7 && (s * 23) % 1 > 0.6;
      for (let k = desde; k < pisos; k++) {
        const y = suelo + k * piso + 0.03;
        if (corrido) { this.balcon(o, 0.3, L - 0.3, y, 1.1, macizo, color); continue; }
        for (let i = 0; i < nb; i++) if ((i + par) % 2 < 0.5) this.balcon(o, i * b + 0.12, (i + 1) * b - 0.12, y, 1.1, macizo, color); else if (r(k * 40 + i) < 0.12) this.caja(this.obra, o, (i + 0.5) * b - 0.4, (i + 0.5) * b + 0.4, y + 0.2, y + 0.72, 0, 0.32, EQUIPO);
      }
    } else if (tipo === MODERNO) {
      if ((s * 29) % 1 > 0.45) for (let k = desde; k <= pisos; k++) this.caja(this.obra, o, 0, L, suelo + k * piso - 0.12, suelo + k * piso + 0.12, 0, 0.3, LOSA);
      if (pisos > 1) this.caja(this.obra, o, L * 0.5 - Math.min(1.6, L * 0.4), L * 0.5 + Math.min(1.6, L * 0.4), suelo + Math.min(piso, 3.4) - 0.25, suelo + Math.min(piso, 3.4) - 0.08, 0, 1.0, LOSA);
    }
  }
  /** InstancedMesh de una lista (una sola caja repetida). */
  malla(lista, mat, sombra) {
    if (!lista.length) return null;
    const I = new THREE.InstancedMesh(CAJA, mat, lista.length), M = new THREE.Matrix4(), tono = new Uint8ClampedArray(lista.length * 4).fill(255);
    lista.forEach(([[x, z, tx, tz, nx, nz], u, du, y, dy, d, dd, color], i) => {
      M.set(-tx * du, 0, nx * dd, x + tx * u + nx * d, 0, dy, 0, y, -tz * du, 0, nz * dd, z + tz * u + nz * d, 0, 0, 0, 1);
      I.setMatrixAt(i, M); tono.set([color.r * 255, color.g * 255, color.b * 255], i * 4);
    });
    I.instanceColor = new THREE.InstancedBufferAttribute(tono, 4, true);
    I.castShadow = sombra; I.receiveShadow = true; I.computeBoundingSphere(); I.userData.sinRelieve = true; I.userData.certeza = 'ambientacion'; I.raycast = () => {};   // (el mouse y el paseo tocan la pared, no cada balcón)
    return I;
  }
}
