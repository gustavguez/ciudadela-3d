// =====================================================================
//  La tinta: cómo se dibuja todo (v0.5)
// ---------------------------------------------------------------------
//  Tomado del visor de Buenos Aires de 1867 (S33: github.com/mormonnegro/
//  baires-interactivo, licencia MIT, archivos src/tinta.js y src/pagina.js),
//  adaptado a este modelo. Un solo criterio, el del grabado: papel, tinta y
//  nada más.
//   - El suelo es el plano (js/plano.js). Las azoteas también: vista desde
//     arriba, la ciudad levantada se lee como el plano.
//   - Las paredes son papel; la sombra se dibuja con rayado. Puertas, rejas
//     y vanos van en tinta llena.
//   - De las luces de three sólo se usa cuánta luz llega a cada punto (y la
//     sombra arrojada), nunca su color.
//  Y un segundo criterio, que se prende aparte (uColor): la misma ciudad
//  pintada, con azoteas coloradas, paredes de cal, tierra y río pardo.
//  Por último, una pasada sobre toda la pantalla (la «página»): la línea de
//  contorno donde la profundidad pega un salto, el grano del papel y los
//  bordes de la hoja un poco más oscuros.
//
//  Cada material dice QUÉ es en material.userData.tipo (lo pone world.js):
//  piedra · pared · teja · azotea · tierra · pasto · roca · madera · agua ·
//  tinta · pintado (fachadas con dibujo) · arbol · crudo (colores planos,
//  como la capa de certeza) · fachada, azoteahoy, obra, reja y vidriera (los edificios
//  de 2026, js/fachadas2026.js).
// =====================================================================
import * as THREE from 'three';
import { VERTICE_HOY, DIBUJO_HOY } from './fachadas2026.js';

const TIPOS = { piedra: 0, pared: 1, teja: 2, azotea: 3, tierra: 4, pasto: 5, roca: 6, madera: 7, agua: 8, tinta: 9, pintado: 10, arbol: 11, crudo: 12,
  fachada: 13, azoteahoy: 14, obra: 15, reja: 16, vidriera: 17 };

// ---- El aire del modo pintado (v55): cielo de media tarde con nubes a la acuarela. Es AMBIENTACIÓN: no
// representa el tiempo de un día documentado. Lo usan el agua (que lo refleja) y la página (que lo pinta).
const CIELO = /* glsl */ `
  uniform vec3 uSol; uniform float uTiempo;
  float c21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float cn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(c21(i), c21(i + vec2(1, 0)), f.x), mix(c21(i + vec2(0, 1)), c21(i + vec2(1, 1)), f.x), f.y); }
  float cfbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * cn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }
  /** La bruma del horizonte en una dirección: dorada hacia el sol, celeste grisácea del otro lado. */
  vec3 bruma(vec3 d) {
    float s = dot(normalize(vec2(d.x, d.z) + 1e-5), normalize(uSol.xz)) * 0.5 + 0.5;
    return mix(vec3(0.75, 0.83, 0.87), vec3(0.97, 0.85, 0.66), s * s);
  }
  vec3 cieloLiso(vec3 d) {
    float h = clamp(d.y, 0.0, 1.0), s = max(dot(d, uSol), 0.0);
    vec3 c = mix(bruma(d), vec3(0.56, 0.69, 0.77), smoothstep(0.0, 0.22, h));
    c = mix(c, vec3(0.30, 0.46, 0.62), smoothstep(0.12, 0.85, h));
    return c + vec3(1.0, 0.72, 0.38) * (0.22 * pow(s, 8.0) + 0.3 * pow(s, 90.0));
  }
  vec3 cielo(vec3 d) {
    vec3 c = cieloLiso(d);
    if (d.y > 0.012) {
      vec2 q = d.xz / (d.y + 0.16) * 1.15 + vec2(uTiempo * 0.0016, 0.0);
      float n = cfbm(q + cfbm(q * 0.6) * 0.7), n2 = cfbm(q + normalize(uSol.xz) * 0.13 + cfbm(q * 0.6) * 0.7);
      float m = smoothstep(0.50, 0.74, n) * smoothstep(0.012, 0.13, d.y);
      float luz = clamp(0.62 + (n - n2) * 3.6, 0.0, 1.0);          // el lado de la nube que da al sol
      float s = max(dot(d, uSol), 0.0);
      vec3 nube = mix(vec3(0.60, 0.63, 0.71), mix(vec3(0.97, 0.94, 0.88), vec3(1.0, 0.90, 0.72), s), luz);
      c = mix(c, nube, m * 0.88);
      c = mix(c, c + vec3(1.0, 0.8, 0.5) * 0.25, pow(s, 40.0));
    }
    return c;
  }`;

// ---- Lo que aparece y lo que se va al cambiar de año (js/aparecer.js). `t` es el tiempo desde que la onda pasó por el punto.
// uNace: 0 quieto · 1 llega (crece desde el suelo y rebota) · 2 se va (se hunde).
export const VERTICE_NACE = /* glsl */ `
  uniform float uNace; uniform float uReloj; uniform vec4 uOnda; uniform sampler2D tAlto; uniform vec4 uAlto;
  float tNace(vec2 xz) { return uReloj - min(distance(xz, uOnda.xy) * uOnda.z, uOnda.w); }
  vec4 nacer(vec4 w) {
    if (uNace < 0.5) return w;
    float t = tNace(w.xz), s;
    if (uNace > 1.5) s = 1.0 - smoothstep(-0.32, 0.0, t);
    else { float k = clamp(t / 1.15, 0.0, 1.0); s = k <= 0.0 ? 0.0 : mix(1.0 - exp(-6.8 * k) * cos(10.0 * k), 1.0, smoothstep(0.8, 1.0, k)); }
    float g = texture2D(tAlto, (w.xz - uAlto.xy) * uAlto.zw).r, h = w.y - g;
    if (h > 0.35) w.y = g + 0.35 * min(s, 1.0) + (h - 0.35) * s;   // el suelo y lo que está enterrado no se mueven
    return w;
  }
  /** Lo que sigue en pie da un saltito cuando le pasa la onda: así se ve en todos los años, también en los que nada cambia. */
  vec4 saltito(vec4 w) {
    if (uNace > 0.5 || uReloj > 50.0) return w;
    float k = tNace(w.xz) / 0.9; if (k <= 0.0 || k >= 1.0) return w;
    float h = w.y - texture2D(tAlto, (w.xz - uAlto.xy) * uAlto.zw).r;
    if (h > 0.35) w.y += min(h - 0.35, 22.0) * 0.28 * exp(-4.5 * k) * sin(12.566 * k) * (1.0 - k);
    return w;
  }`;

const COMUN = /* glsl */ `
  uniform vec3 uPaper; uniform vec3 uInk; uniform vec3 uSombra; uniform float uColor; uniform float uFlat; uniform float uVerde;
  uniform sampler2D tPlano; uniform vec4 uArea; uniform float uAcostar; uniform float uTipo;
  uniform sampler2D tHoy; uniform float uHoy; uniform vec3 uRojo;
  varying vec3 vMundo;
  float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;

const FRAG = /* glsl */ `${CIELO}
  uniform sampler2D tOrilla; uniform vec4 uOrilla;

  /** El plano en un punto del mundo: 0 tinta, 1 papel (fuera de la lámina, papel). */
  float plano(vec2 xz) {
    vec2 uv = (xz - uArea.xy) / uArea.zw;
    if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return 1.0;
    float l = dot(texture2D(tPlano, vec2(uv.x, 1.0 - uv.y)).rgb, vec3(0.299, 0.587, 0.114));
    return smoothstep(0.03, 0.80, l);
  }
  /** Lo de hoy (las calles actuales, js/plano.js dibujarHoy), estampado en rojo de sello sobre el plano. */
  vec3 hoy(vec3 col, vec2 xz) {
    if (uHoy <= 0.0) return col;
    vec2 uv = (xz - uArea.xy) / uArea.zw;
    if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return col;
    float a = texture2D(tHoy, vec2(uv.x, 1.0 - uv.y)).a;
    return mix(col, uRojo, uHoy * a * 0.9);
  }
  /** La luz, en color: tibia al sol, azulada a la sombra. */
  vec3 luzColor(float luz) { return mix(vec3(0.52, 0.55, 0.68), vec3(1.13, 1.03, 0.88), smoothstep(0.3, 0.95, luz)); }
  /** Metros hasta la costa de 1810 (0 a 160), de la textura que arma main.js. */
  float orilla(vec2 xz) { vec2 uv = (xz - uOrilla.xy) / uOrilla.zw; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 160.0; return texture2D(tOrilla, uv).r * 160.0; }
  /** Pendiente de las olas: tres escalas, cada una se apaga cuando ya no entra en un píxel. */
  vec2 olas(vec2 p, float px) {
    vec2 g = vec2(0.0); float t = uTiempo;
    for (int i = 0; i < 3; i++) {
      float L = i == 0 ? 34.0 : i == 1 ? 11.0 : 3.2, v = i == 0 ? 0.10 : i == 1 ? 0.22 : 0.5;
      float a = i == 0 ? 0.5 : i == 1 ? 0.95 : 1.5;
      mat2 R = i == 0 ? mat2(0.94, 0.34, -0.34, 0.94) : i == 1 ? mat2(0.77, -0.64, 0.64, 0.77) : mat2(1.0, 0.0, 0.0, 1.0);
      vec2 q = R * p / vec2(L, L * 0.45) + vec2(t * v, t * v * 0.4); float e = 0.12;
      float c = cn(q), x = cn(q + vec2(e, 0.0)), z = cn(q + vec2(0.0, e));
      g += vec2(x - c, z - c) / e * a * (1.0 - smoothstep(0.12, 0.6, px / L));
    }
    return g;
  }
  /** El Río de la Plata pintado: agua parda, más clara en la orilla, con el cielo reflejado y el sol encima. */
  vec3 rio(vec3 p, float sombra) {
    vec3 v = p - cameraPosition; float dist = length(v); v /= dist;
    float px = length(fwidth(p.xz));
    vec2 g = olas(p.xz, px) * 0.085;
    vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
    float F = 0.03 + 0.72 * pow(1.0 - max(dot(-v, N), 0.0), 3.6);
    float o = orilla(p.xz), parche = cfbm(p.xz * 0.0032 + uTiempo * 0.002);
    vec3 fondo = mix(vec3(0.36, 0.36, 0.29), vec3(0.54, 0.48, 0.345), smoothstep(0.25, 0.75, parche));
    fondo = mix(vec3(0.66, 0.57, 0.41), fondo, smoothstep(0.0, 150.0, o + parche * 20.0));
    vec3 R = reflect(v, N); R.y = abs(R.y) + 0.02; R = normalize(R);
    vec3 col = mix(fondo * mix(0.72, 1.0, sombra), cieloLiso(R) * 0.94, F * mix(0.75, 1.0, sombra));
    float s = max(dot(R, uSol), 0.0);
    // lejos las olas no se ven una por una: el camino del sol se dibuja con motas
    float mota = cn(p.xz / exp2(ceil(log2(max(px * 1.4, 0.35)))) + uTiempo * 0.9);
    col += vec3(1.0, 0.83, 0.55) * sombra * (pow(s, 26.0) * 0.20 + pow(s, 90.0) * smoothstep(0.55, 0.9, mota) * 0.75);
    // espuma: dos líneas finas que llegan a la orilla, cortadas
    float w = max(px * 0.8, 0.5), corte = smoothstep(0.42, 0.62, cn(p.xz * 0.055 + uTiempo * 0.03));
    float l1 = 3.0 + 1.6 * sin(uTiempo * 0.5 + p.x * 0.03), l2 = 12.0 + 3.0 * sin(uTiempo * 0.35 + p.z * 0.02);
    float esp = (1.0 - smoothstep(0.9, 0.9 + w, abs(o - l1))) + (1.0 - smoothstep(0.6, 0.6 + w, abs(o - l2))) * corte * 0.35 * (1.0 - smoothstep(0.4, 1.6, px));
    return mix(col, vec3(0.93, 0.89, 0.79) * mix(0.6, 1.0, sombra), clamp(esp, 0.0, 1.0) * 0.5 * (1.0 - smoothstep(1.5, 6.0, px)));
  }
  /** Rayado: líneas paralelas de paso p (en las unidades de v), que se funden en gris cuando se apiñan. */
  float rayado(float v, float ancho) { float w = fwidth(v), l = abs(fract(v) - 0.5) * 2.0;
    return mix(0.5, 1.0 - smoothstep(ancho - w, ancho + w, l), clamp(1.0 / (w + 0.6) - 0.35, 0.0, 1.0)); }`;

/** Crea el dibujo. Devuelve { U, preparar(material), recorrer(escena), plano(textura) }. */
export function crearTinta() {
  const U = {
    uPaper: { value: new THREE.Color(0xf7eedb) }, uInk: { value: new THREE.Color(0x2e2620) }, uSombra: { value: new THREE.Color(0.6, 0.57, 0.6) },
    uColor: { value: 0 }, uVerde: { value: 1 }, uFlat: { value: 0.6 }, tPlano: { value: null }, uArea: { value: new THREE.Vector4(0, 0, 1, 1) }, uAcostar: { value: 0 },
    tHoy: { value: null }, uHoy: { value: 0 }, uRojo: { value: new THREE.Color(0.66, 0.17, 0.1) },
    uSol: { value: new THREE.Vector3(0, 1, 0) }, uTiempo: { value: 0 }, tOrilla: { value: null }, uOrilla: { value: new THREE.Vector4(0, 0, 1, 1) },
    uReloj: { value: 1e3 }, uOnda: { value: new THREE.Vector4() }, tAlto: { value: null }, uAlto: { value: new THREE.Vector4(0, 0, 1, 1) },
  };
  const hechos = new WeakSet();

  function preparar(m, nace = 0) {
    if (!m || hechos.has(m) || !m.isMeshLambertMaterial) return m;
    hechos.add(m);
    const tipo = TIPOS[m.userData.tipo] ?? (m.map ? TIPOS.pintado : TIPOS.crudo);
    const hoyT = tipo >= 13;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uTipo = { value: tipo }; sh.uniforms.uNace = { value: nace }; sh.uniforms.uSinPlano = { value: m.userData.sinPlano ? 1 : 0 };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${COMUN}\n${VERTICE_NACE}\n varying float vNace;\n${hoyT ? VERTICE_HOY : ''}`)
        .replace('#include <project_vertex>', /* glsl */ `
          vec4 tw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            tw = instanceMatrix * tw;
          #endif
          tw = modelMatrix * tw;
          vNace = uNace < 0.5 ? 1.0 : uNace > 1.5 ? -tNace(tw.xz) : tNace(tw.xz);
          tw = nacer(tw);
          if (!((uTipo > 3.5 && uTipo < 6.5) || (uTipo > 7.5 && uTipo < 8.5))) tw = saltito(tw);
          // acostada: la ciudad se aplasta sobre el plano (modo «Plano»). El suelo queda apenas debajo.
          if (uAcostar > 0.0) { float suelo = (uTipo > 3.5 && uTipo < 6.5) || uTipo > 7.5 && uTipo < 8.5 ? 1.0 : 0.0; tw.y = mix(tw.y, suelo > 0.5 ? -0.3 : max(tw.y * 0.01, 0.0), uAcostar); }
          vMundo = tw.xyz;
          ${hoyT ? `vUF = uv; vF = ${tipo === 13 ? 'aFach' : 'vec4(0.0)'};
          #ifdef USE_INSTANCING
            vNw = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * (objectNormal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz))));
          #else
            vNw = normalize(mat3(modelMatrix) * objectNormal);
          #endif` : ''}
          vec4 mvPosition = viewMatrix * tw;
          gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${COMUN}\n${FRAG}\n${hoyT ? DIBUJO_HOY : ''}\nuniform float uSinPlano; varying float vNace; uniform float uReloj; uniform vec4 uOnda;`)
        .replace('#include <opaque_fragment>', /* glsl */ `
          if (vNace < 0.0) discard;   // la onda todavía no llegó (o ya pasó, para lo que se va)
          // acostada del todo, sólo queda el plano
          if (uAcostar > 0.97 && !((uTipo > 3.5 && uTipo < 6.5) || (uTipo > 7.5 && uTipo < 8.5))) discard;
          float base = max(dot(diffuseColor.rgb, vec3(0.3333)), 0.03);
          float luz = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.3333)) / base / uFlat;
          float k = smoothstep(0.3, 0.92, luz);
          vec2 xz = vMundo.xz;
          float n = n3(vec3(xz * 0.045, 1.0)) * 0.6 + n3(vec3(xz * 0.3, 2.0)) * 0.4, nf = n3(vec3(vMundo * 1.9));
          // la sombra propia de las paredes, rayada como en el grabado
          float raya = rayado((dot(xz, vec2(0.7071)) + vMundo.y * 1.4) / 0.42, 0.42);
          vec3 col, pinta, vidrio = vec3(0.0); float gl = 0.0;
          int T = int(uTipo + 0.5);
          if (T == 4 || T == 5 || T == 6 || T == 8 || T == 3) {
            // suelo, agua y azoteas: el plano, y encima la sombra
            // sinPlano: suelo de después (relleno de murallas y foso), que no calca el plano de 1810
            float papel = uSinPlano > 0.5 ? 0.93 : plano(xz);
            if (T == 3) {
              // en la azotea, de cerca, el rayado cruzado de las manzanas vuelto a trazar con líneas limpias
              vec2 d = xz * 0.7071 / 2.1, r = vec2(d.x + d.y, d.x - d.y), rw = fwidth(r);
              vec2 l = smoothstep(0.42 - rw, 0.42 + rw, abs(fract(r) - 0.5) * 2.0);
              float cerca = 1.0 - smoothstep(0.1, 0.45, length(fwidth(xz)));
              papel = mix(papel, mix((1.0 - l.x) * (1.0 - l.y), 0.2, clamp(max(rw.x, rw.y) * 1.2 - 0.2, 0.0, 1.0)), cerca);
              papel = mix(papel, 1.0, 0.25 + 0.2 * n);
            }
            // de cerca, el relleno del plano se vuelve una mancha: se aclara (queda el dibujo, tenue)
            if (T != 3 && T != 8) papel = mix(papel, 0.55 + 0.45 * papel, 1.0 - smoothstep(0.04, 0.3, length(fwidth(xz))));
            if (T == 6) papel *= 0.82 + 0.18 * n3(vec3(vMundo * 0.7));
            col = mix(uInk, uPaper, papel) * mix(uSombra, vec3(1.0), smoothstep(0.42, 0.94, luz));
            vec3 tierra = mix(vec3(0.6, 0.5, 0.375), vec3(0.75, 0.655, 0.5), n) * (0.94 + 0.12 * nf);
            float grano = cn(xz * 13.0) * 0.6 + cn(xz * 31.0) * 0.4, pie = smoothstep(0.012, 0.07, length(fwidth(xz)));   // pedregullo y briznas, sólo a los pies
            // pasto de campo: manchones grandes, verde en lo bajo y pajizo en lo seco, con matas de cerca
            float campo = cfbm(xz * 0.0065), mata = cn(xz * 1.3) * 0.6 + cn(xz * 4.1) * 0.4, lej = smoothstep(0.1, 0.7, length(fwidth(xz)));
            vec3 pasto = mix(vec3(0.29, 0.355, 0.185), vec3(0.47, 0.48, 0.265), n);
            pasto = mix(pasto, vec3(0.66, 0.58, 0.34), smoothstep(0.42, 0.72, campo) * 0.62) * (0.9 + 0.2 * nf) * mix(0.8 + 0.4 * mata, 1.0, lej);
            tierra = mix(tierra, vec3(dot(tierra, vec3(0.333))), 0.22);
            tierra *= mix(0.80 + 0.36 * grano, 1.0, pie); pasto *= mix(0.68 + 0.6 * grano, 1.0, pie);
            tierra *= (0.93 + 0.14 * cfbm(xz * 0.03)) * mix(0.93 + 0.14 * mata, 1.0, lej);
            float ola = n3(vec3(xz.x * 0.018, xz.y * 0.07, 7.0)) * 0.65 + n3(vec3(xz.x * 0.09, xz.y * 0.33, 9.0)) * 0.35;
            vec3 agua = mix(vec3(0.37, 0.35, 0.3), vec3(0.57, 0.54, 0.46), ola);
            vec3 azotea = mix(vec3(0.58, 0.33, 0.25), vec3(0.74, 0.53, 0.42), n3(vec3(floor(xz / 7.0), 3.0))) * (0.88 + 0.24 * n3(vec3(xz * 0.55, 5.0)));
            vec3 roca = mix(vec3(0.45, 0.43, 0.4), vec3(0.62, 0.6, 0.55), n3(vec3(vMundo * 0.5)));
            pinta = T == 4 ? tierra : T == 5 ? pasto : T == 8 ? agua : T == 3 ? azotea : roca;
            pinta *= mix(T == 8 ? 1.0 : 0.86, 1.0, papel);
          } else if (T == 11) {
            // árbol: follaje en tres tonos (sombra, media tinta y luz), con el borde de cada mancha movido como a mano
            vec3 q = vMundo * vec3(0.8, 1.1, 0.8);
            float tono = smoothstep(0.2, 1.0, luz) * 0.74 + (n3(q) * 0.6 + n3(q * 2.7) * 0.4) * 0.42;
            float banda = smoothstep(0.31, 0.36, tono) * 0.5 + smoothstep(0.6, 0.65, tono) * 0.5;
            col = mix(mix(uInk, uPaper, 0.1), mix(uInk, uPaper, 0.76), banda);
            pinta = mix(vec3(0.13, 0.2, 0.09), mix(vec3(0.36, 0.46, 0.17), vec3(0.47, 0.5, 0.2), n), smoothstep(0.22, 0.78, tono)) / max(luzColor(luz), vec3(0.3));
          } else if (T == 9) {
            col = uInk * 1.12; pinta = diffuseColor.rgb * 0.9;
          ${hoyT ? `} else if (T > 12) {
            // los edificios de 2026 (js/fachadas2026.js)
            ${tipo === 13 ? 'fachadaHoy(diffuseColor.rgb, pinta, vidrio, gl);' : tipo === 14 ? 'pinta = azoteaHoy(diffuseColor.rgb);' : tipo === 16 ? 'rejaHoy(); pinta = diffuseColor.rgb;' : tipo === 17 ? 'vidrieraHoy(pinta, vidrio, gl);' : 'pinta = diffuseColor.rgb;'}
            float claridad = dot(mix(pinta, vec3(0.16), gl), vec3(0.3333));
            col = mix(uInk, uPaper, smoothstep(0.08, 0.72, claridad)) * mix(0.72, 1.045, k);
            col = mix(col, uInk, raya * (1.0 - k) * 0.3);` : ''}
          } else if (T == 12) {
            col = diffuseColor.rgb * mix(0.65, 1.05, k); pinta = diffuseColor.rgb;
          } else {
            // paredes, piedra, madera, tejas y fachadas dibujadas
            col = uPaper * mix(0.7, 1.045, k);
            col = mix(col, uInk, raya * (1.0 - k) * 0.34);
            if (T == 0) {
              // piedra: un gris de papel, con las hiladas marcadas
              float hil = rayado(vMundo.y / 0.55, 0.1);
              col = mix(uInk, uPaper, 0.8) * mix(0.68, 1.05, k);
              col = mix(col, uInk, raya * (1.0 - k) * 0.3 + hil * 0.12);
              pinta = mix(vec3(0.6, 0.56, 0.48), vec3(0.72, 0.68, 0.6), n3(vec3(vMundo * 0.9))) * min(diffuseColor.rgb * 1.1, 1.0);
              // de cerca, los sillares: hiladas trabadas con cada piedra de su tono (despiezo de AMBIENTACIÓN)
              vec3 Np = abs(normalize(cross(dFdx(vMundo), dFdy(vMundo))));
              if (Np.y < 0.6) {
                vec2 st = vec2(Np.x > Np.z ? vMundo.z : vMundo.x, vMundo.y) / vec2(0.95, 0.5); st.x += 0.5 * mod(floor(st.y), 2.0) + 0.22 * h11(floor(st.y));
                vec2 cel = floor(st), fr = abs(fract(st) - 0.5) * 2.0, fw = fwidth(st) * 2.0;
                float lejS = smoothstep(0.35, 1.1, max(fw.x, fw.y)), junta = max(smoothstep(0.90 - fw.x, 0.97, fr.x), smoothstep(0.84 - fw.y, 0.95, fr.y));
                pinta *= mix((0.88 + 0.22 * c21(cel)) * (1.0 - 0.24 * junta), 0.93, lejS) * mix(vec3(1.0), vec3(1.04, 0.99, 0.9), c21(cel + 3.0));
              }
              pinta *= 0.86 + 0.24 * cfbm(vec2(xz.x + xz.y, vMundo.y * 0.6) * 0.16);   // manchas de humedad
            } else if (T == 2) {
              // tejas: tono medio con las hiladas
              float hil = rayado(vMundo.y / 0.3, 0.2);
              col = mix(uInk, uPaper, 0.55) * mix(0.66, 1.08, k);
              col = mix(col, uInk, hil * 0.3);
              pinta = mix(vec3(0.6, 0.32, 0.22), vec3(0.72, 0.42, 0.3), n3(vec3(floor(xz / 6.0), 2.0))) * (1.0 - 0.15 * hil);
            } else if (T == 7) {
              // madera: tinta aguada, según lo oscuro de la pieza
              col = mix(uInk, uPaper, clamp(base * 1.4, 0.15, 0.55)) * mix(0.75, 1.05, k);
              pinta = diffuseColor.rgb;
            } else if (T == 10) {
              // fachada dibujada (ventanas, rejas, portadas): el dibujo pasa a tinta según lo oscuro
              float t = smoothstep(0.18, 0.62, base);
              col = mix(uInk * 1.1, col, t);
              pinta = diffuseColor.rgb;
            } else {
              pinta = vec3(0.93, 0.885, 0.79) * min(diffuseColor.rgb * 1.08, 1.0) * (0.93 + 0.12 * cfbm(vec2(xz.x + xz.y, vMundo.y * 0.35) * 0.5)); // cal, apenas despareja
            }
          }
          // en color: lo mismo pintado, con la luz tibia y la sombra azulada; el rayado queda apenas
          if (uColor > 0.0) {
            // sombras de nube, muy grandes y suaves, que corren despacio sobre el suelo y los techos
            float nub = T == 12 ? 1.0 : mix(0.82, 1.0, smoothstep(0.36, 0.56, cfbm(xz * 0.0017 + vec2(uTiempo * 0.0035, 3.1))));
            vec3 c2 = pinta * luzColor(luz) * mix(vec3(1.0), vec3(nub, nub, mix(nub, 1.0, 0.25)), smoothstep(0.4, 0.9, luz) * (1.0 - uAcostar));
            if (T == 8 && uAcostar < 0.5) c2 = rio(vMundo, smoothstep(0.42, 0.94, luz) * mix(0.4, 1.0, nub));
            if (T > 12) {
              // sombra más clara que la del resto: en una calle angosta rebota la luz de enfrente
              c2 = pinta * mix(vec3(0.60, 0.62, 0.70), vec3(1.10, 1.02, 0.90), smoothstep(0.3, 0.95, luz)) * mix(1.0, nub, smoothstep(0.4, 0.9, luz));
              c2 = mix(c2, vidrio, gl);
            }
            if (T <= 2 || T == 7 || T == 10) c2 = mix(c2, c2 * 0.7, raya * (1.0 - k) * 0.35);
            col = mix(col, c2, uColor);
          }
          // aguada verde en el pasto, las huertas y los árboles, como en los planos iluminados a mano de la época
          // (los verdes de S46 y del plano de 1840): el resto queda en tinta. uVerde = 0 la saca.
          if (uVerde > 0.0 && uColor < 1.0) {
            vec3 aguada = T == 5 ? mix(vec3(0.74, 0.86, 0.6), vec3(0.82, 0.9, 0.68), n) : T == 11 ? vec3(0.66, 0.82, 0.54) : vec3(1.0);
            col = mix(col, col * aguada, uVerde * (1.0 - uColor));
          }
          if (T == 3 || T == 4 || T == 5 || T == 6) col = hoy(col, xz);
          // el frente de la onda del cambio de año: un aro claro que se apaga al alejarse
          if (uReloj > 0.0 && uReloj < 2.0) {
            float viaje = distance(xz, uOnda.xy) * uOnda.z, tr = uReloj - viaje;
            col = mix(col, uPaper, 0.55 * smoothstep(0.0, 0.006, tr) * (1.0 - smoothstep(0.006, 0.07, tr)) * (1.0 - smoothstep(0.55, 1.0, viaje / uOnda.w)));
          }
          outgoingLight = col;
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'tinta' + tipo;
    m.needsUpdate = true;
    return m;
  }

  /** Pasa todos los materiales de la escena a tinta (los MeshStandard que queden, a Lambert). */
  function recorrer(raiz) {
    raiz.traverse((o) => {
      if (!o.isMesh || o.isSprite) return;
      const arr = Array.isArray(o.material);
      const ms = (arr ? o.material : [o.material]).map((m) => {
        if (m && (m.isMeshStandardMaterial || m.isMeshPhongMaterial)) {
          const l = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits });
          l.userData = { ...m.userData };
          m = l;
        }
        return preparar(m);
      });
      o.material = arr ? ms : ms[0];
    });
  }
  return { U, preparar, recorrer, ponerPlano(tex, area) { U.tPlano.value = tex; U.uArea.value.set(area.x0, area.z0, area.ancho, area.alto); } };
}

// =====================================================================
//  La página (de src/pagina.js de S33, MIT): la ciudad se dibuja con su
//  profundidad y después, en una sola pasada, el contorno donde la
//  profundidad salta o se quiebra, el grano del papel y la viñeta.
// =====================================================================
export function crearPagina(renderer, liviano = false) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // con stencil: las escalinatas del Mausoleo se ven por un «pozo» que sólo se dibuja dentro de su boca
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4, depthBuffer: true, stencilBuffer: true });
  target.depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedInt248Type);
  target.depthTexture.format = THREE.DepthStencilFormat;
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: target.texture }, tDepth: { value: target.depthTexture }, uSize: { value: size.clone() }, uNear: { value: 1 }, uFar: { value: 1000 }, uPix: { value: 0.001 }, uInk: { value: new THREE.Color(0x2e2620) }, uLine: { value: 1 }, uColor: { value: 0 },
      uSol: { value: new THREE.Vector3(0, 1, 0) }, uTiempo: { value: 0 }, uCam: { value: new THREE.Vector3() }, uDer: { value: new THREE.Vector3() }, uArr: { value: new THREE.Vector3() }, uAde: { value: new THREE.Vector3() }, uAO: { value: 1 }, uPlanoK: { value: 0 } },
    defines: { PARES: liviano ? 4 : 8 },
    vertexShader: /* glsl */ `out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec2 vUv; layout(location = 0) out vec4 outC;
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uSize; uniform float uNear; uniform float uFar; uniform float uPix; uniform vec3 uInk; uniform float uLine; uniform float uColor;
      uniform vec3 uCam; uniform vec3 uDer; uniform vec3 uArr; uniform vec3 uAde; uniform float uAO; uniform float uPlanoK;
      ${CIELO}
      /** Aire entre el ojo y el punto: más espeso abajo que arriba. */
      float aire(float dist, float y) { return 1.0 - exp(-max(dist - 120.0, 0.0) / mix(4600.0, 15000.0, clamp((uCam.y + y) / 900.0, 0.0, 1.0))); }
      /** Sombra de los rincones: pares de puntos opuestos; en un plano la profundidad es lineal y da cero justo. */
      float rincones(vec2 uv, float c, float z, float k) {
        float rad = min(5.0 / (z * uPix), 90.0), oc = 0.0, m = rad * z * uPix; if (rad < 3.0) return 0.0;   // m: el radio en metros
        float giro = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 3.14159;
        for (int i = 0; i < PARES; i++) {
          float f = (float(i) + 0.5) / float(PARES), a = giro + f * 3.14159 * 2.4;
          vec2 o = floor(vec2(cos(a), sin(a)) * rad * (0.15 + 0.85 * f) + 0.5) / uSize;   // en píxeles enteros: los dos puntos quedan a la misma distancia
          float h = (2.0 * c - texture(tDepth, uv + o).r - texture(tDepth, uv - o).r) * k * z * z, R = m * (0.15 + 0.85 * f);
          oc += smoothstep(0.04, 0.9, h / R) * (1.0 - smoothstep(3.0, 9.0, h / R));
        }
        return oc / float(PARES) * smoothstep(3.0, 9.0, rad);
      }
      float d(vec2 uv) { return texture(tDepth, uv).r; }
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        // v61: el paso va en píxeles enteros. Con 1,5 (pantallas retina) un vecino caía a 1 píxel y el otro a 2, y las paredes y los techos salían rayados
        float paso = max(1.0, floor(uLine + 0.5)); vec2 t = paso / uSize;
        float c = d(vUv), l = d(vUv - vec2(t.x, 0.0)), r = d(vUv + vec2(t.x, 0.0)), u = d(vUv + vec2(0.0, t.y)), b = d(vUv - vec2(0.0, t.y));
        float k = (uFar - uNear) / (uNear * uFar), z = 1.0 / max(1.0 / uNear - c * k, 1e-6);
        // el salto, en metros, contra lo que mide un píxel a esa distancia
        float lap = max(abs(l + r - 2.0 * c), abs(u + b - 2.0 * c)) * k * z * z, pix = z * uPix * paso;
        float edge = smoothstep(0.35, 1.1, lap / pix);
        // (lejos, donde una casa son dos píxeles, las líneas se aflojan)
        edge *= clamp(1.25 - pix * 0.55, 0.0, 1.0) * step(c, 0.99999);
        vec3 col = texture(tColor, vUv).rgb;
        vec2 nd = vUv * 2.0 - 1.0; vec3 rayo = uAde + uDer * nd.x + uArr * nd.y; float lr = length(rayo); rayo /= lr;
        bool fondo = c > 0.99999;
        if (uColor > 0.0 && !fondo && uAO > 0.0) col *= mix(vec3(1.0), vec3(0.50, 0.49, 0.56), rincones(vUv, c, z, k) * uColor * uAO * (1.0 - smoothstep(700.0, 2200.0, z)));
        col = mix(col, mix(uInk, col * 0.45, uColor), edge * mix(0.82, 0.5 - 0.24 * smoothstep(0.35, 1.0, pix), uColor));
        if (uColor > 0.0 && uPlanoK < 0.5) {
          vec3 pint;
          if (fondo) {
            pint = cielo(rayo);
            // debajo del horizonte, más allá del modelo: agua hasta perderse en la bruma
            if (rayo.y < 0.0) { float lejos = uCam.y / max(-rayo.y, 1e-4); pint = mix(mix(vec3(0.56, 0.57, 0.53), cieloLiso(rayo), aire(lejos, 0.0)), cieloLiso(rayo), smoothstep(500.0, 1390.0, uCam.x + rayo.x * lejos)); }
          } else {
            float dist = z * lr; vec3 P = uCam + rayo * dist;
            pint = mix(col, cieloLiso(rayo), aire(dist, max(P.y, 0.0)) * 0.94);
            // al este el modelo se termina (x = 1400): en vez de un corte recto, se pierde en la bruma
            float este = smoothstep(500.0, 1390.0, P.x); pint = mix(pint, cieloLiso(rayo), este * este * smoothstep(250.0, 900.0, dist));
          }
          // el tono final: un poco de contraste y de color
          pint = mix(pint, pint * pint * (3.0 - 2.0 * pint), 0.26);
          pint = mix(vec3(dot(pint, vec3(0.299, 0.587, 0.114))), pint, 1.12);
          col = mix(col, pint, uColor);
        }
        vec2 p = gl_FragCoord.xy;
        float g = vnoise(p * 0.9) * 0.5 + vnoise(p * 0.23) * 0.3 + vnoise(p * vec2(0.03, 0.4)) * 0.2;
        col *= mix(0.955, 0.98, uColor) + mix(0.075, 0.03, uColor) * g;
        vec2 q = vUv - 0.5; q.x *= uSize.x / uSize.y * 0.8;
        col *= 1.0 - 0.2 * smoothstep(0.4, 1.05, length(q));
        outC = vec4(col, 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); quad.frustumCulled = false;
  const stage = new THREE.Scene(); stage.add(quad);
  const flat = new THREE.Camera();
  return {
    U: material.uniforms,
    resize() { renderer.getDrawingBufferSize(size); target.setSize(size.x, size.y); material.uniforms.uSize.value.copy(size); },
    render(scene, camera) {
      const U = material.uniforms;
      U.uNear.value = camera.near; U.uFar.value = camera.far; U.uPix.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / size.y; U.uLine.value = Math.max(1, size.y / 1000);
      // la base de la cámara, para saber hacia dónde mira cada píxel
      const e = camera.matrixWorld.elements, tg = Math.tan((camera.fov * Math.PI) / 360);
      U.uDer.value.set(e[0], e[1], e[2]).multiplyScalar(tg * camera.aspect); U.uArr.value.set(e[4], e[5], e[6]).multiplyScalar(tg); U.uAde.value.set(-e[8], -e[9], -e[10]); U.uCam.value.set(e[12], e[13], e[14]);
      // la niebla de papel es sólo de la tinta: pintado, el aire lo pone la página
      if (scene.fog) { scene.fog.near = 900 + 4e4 * U.uColor.value; scene.fog.far = 6000 + 8e4 * U.uColor.value; }
      renderer.setRenderTarget(target); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.render(stage, flat);
    },
  };
}
