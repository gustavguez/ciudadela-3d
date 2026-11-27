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
//  como la capa de certeza).
// =====================================================================
import * as THREE from 'three';

const TIPOS = { piedra: 0, pared: 1, teja: 2, azotea: 3, tierra: 4, pasto: 5, roca: 6, madera: 7, agua: 8, tinta: 9, pintado: 10, arbol: 11, crudo: 12 };

const COMUN = /* glsl */ `
  uniform vec3 uPaper; uniform vec3 uInk; uniform vec3 uSombra; uniform float uColor; uniform float uFlat; uniform float uVerde;
  uniform sampler2D tPlano; uniform vec4 uArea; uniform float uAcostar; uniform float uTipo;
  uniform sampler2D tHoy; uniform float uHoy; uniform vec3 uRojo;
  varying vec3 vMundo;
  float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;

const FRAG = /* glsl */ `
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
  vec3 luzColor(float luz) { return mix(vec3(0.5, 0.53, 0.64), vec3(1.07, 1.01, 0.9), smoothstep(0.3, 0.95, luz)); }
  /** Rayado: líneas paralelas de paso p (en las unidades de v), que se funden en gris cuando se apiñan. */
  float rayado(float v, float ancho) { float w = fwidth(v), l = abs(fract(v) - 0.5) * 2.0;
    return mix(0.5, 1.0 - smoothstep(ancho - w, ancho + w, l), clamp(1.0 / (w + 0.6) - 0.35, 0.0, 1.0)); }`;

/** Crea el dibujo. Devuelve { U, preparar(material), recorrer(escena), plano(textura) }. */
export function crearTinta() {
  const U = {
    uPaper: { value: new THREE.Color(0xf7eedb) }, uInk: { value: new THREE.Color(0x2e2620) }, uSombra: { value: new THREE.Color(0.6, 0.57, 0.6) },
    uColor: { value: 0 }, uVerde: { value: 1 }, uFlat: { value: 0.6 }, tPlano: { value: null }, uArea: { value: new THREE.Vector4(0, 0, 1, 1) }, uAcostar: { value: 0 },
    tHoy: { value: null }, uHoy: { value: 0 }, uRojo: { value: new THREE.Color(0.66, 0.17, 0.1) },
  };
  const hechos = new WeakSet();

  function preparar(m) {
    if (!m || hechos.has(m) || !m.isMeshLambertMaterial) return m;
    hechos.add(m);
    const tipo = TIPOS[m.userData.tipo] ?? (m.map ? TIPOS.pintado : TIPOS.crudo);
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uTipo = { value: tipo }; sh.uniforms.uSinPlano = { value: m.userData.sinPlano ? 1 : 0 };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${COMUN}`)
        .replace('#include <project_vertex>', /* glsl */ `
          vec4 tw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            tw = instanceMatrix * tw;
          #endif
          tw = modelMatrix * tw;
          // acostada: la ciudad se aplasta sobre el plano (modo «Plano»). El suelo queda apenas debajo.
          if (uAcostar > 0.0) { float suelo = (uTipo > 3.5 && uTipo < 6.5) || uTipo > 7.5 && uTipo < 8.5 ? 1.0 : 0.0; tw.y = mix(tw.y, suelo > 0.5 ? -0.3 : max(tw.y * 0.01, 0.0), uAcostar); }
          vMundo = tw.xyz;
          vec4 mvPosition = viewMatrix * tw;
          gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${COMUN}\n${FRAG}\nuniform float uSinPlano;`)
        .replace('#include <opaque_fragment>', /* glsl */ `
          // acostada del todo, sólo queda el plano
          if (uAcostar > 0.97 && !((uTipo > 3.5 && uTipo < 6.5) || (uTipo > 7.5 && uTipo < 8.5))) discard;
          float base = max(dot(diffuseColor.rgb, vec3(0.3333)), 0.03);
          float luz = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.3333)) / base / uFlat;
          float k = smoothstep(0.3, 0.92, luz);
          vec2 xz = vMundo.xz;
          float n = n3(vec3(xz * 0.045, 1.0)) * 0.6 + n3(vec3(xz * 0.3, 2.0)) * 0.4, nf = n3(vec3(vMundo * 1.9));
          // la sombra propia de las paredes, rayada como en el grabado
          float raya = rayado((dot(xz, vec2(0.7071)) + vMundo.y * 1.4) / 0.42, 0.42);
          vec3 col, pinta;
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
            vec3 pasto = mix(vec3(0.36, 0.43, 0.2), vec3(0.6, 0.57, 0.31), n) * (0.9 + 0.2 * nf);
            float ola = n3(vec3(xz.x * 0.018, xz.y * 0.07, 7.0)) * 0.65 + n3(vec3(xz.x * 0.09, xz.y * 0.33, 9.0)) * 0.35;
            vec3 agua = mix(vec3(0.37, 0.35, 0.3), vec3(0.57, 0.54, 0.46), ola);
            vec3 azotea = mix(vec3(0.58, 0.33, 0.25), vec3(0.74, 0.53, 0.42), n3(vec3(floor(xz / 7.0), 3.0))) * (0.88 + 0.24 * n3(vec3(xz * 0.55, 5.0)));
            vec3 roca = mix(vec3(0.45, 0.43, 0.4), vec3(0.62, 0.6, 0.55), n3(vec3(vMundo * 0.5)));
            pinta = T == 4 ? tierra : T == 5 ? pasto : T == 8 ? agua : T == 3 ? azotea : roca;
            pinta *= mix(0.86, 1.0, papel);
          } else if (T == 11) {
            // árbol: follaje en tres tonos (sombra, media tinta y luz), con el borde de cada mancha movido como a mano
            vec3 q = vMundo * vec3(0.8, 1.1, 0.8);
            float tono = smoothstep(0.2, 1.0, luz) * 0.74 + (n3(q) * 0.6 + n3(q * 2.7) * 0.4) * 0.42;
            float banda = smoothstep(0.31, 0.36, tono) * 0.5 + smoothstep(0.6, 0.65, tono) * 0.5;
            col = mix(mix(uInk, uPaper, 0.1), mix(uInk, uPaper, 0.76), banda);
            pinta = mix(vec3(0.13, 0.2, 0.09), mix(vec3(0.36, 0.46, 0.17), vec3(0.47, 0.5, 0.2), n), smoothstep(0.22, 0.78, tono)) / max(luzColor(luz), vec3(0.3));
          } else if (T == 9) {
            col = uInk * 1.12; pinta = diffuseColor.rgb * 0.9;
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
              pinta = vec3(0.9, 0.87, 0.8) * min(diffuseColor.rgb * 1.08, 1.0); // cal
            }
          }
          // en color: lo mismo pintado, con la luz tibia y la sombra azulada; el rayado queda apenas
          if (uColor > 0.0) {
            vec3 c2 = pinta * luzColor(luz);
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
export function crearPagina(renderer) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // con stencil: las escalinatas del Mausoleo se ven por un «pozo» que sólo se dibuja dentro de su boca
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4, depthBuffer: true, stencilBuffer: true });
  target.depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedInt248Type);
  target.depthTexture.format = THREE.DepthStencilFormat;
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: target.texture }, tDepth: { value: target.depthTexture }, uSize: { value: size.clone() }, uNear: { value: 1 }, uFar: { value: 1000 }, uPix: { value: 0.001 }, uInk: { value: new THREE.Color(0x2e2620) }, uLine: { value: 1 }, uColor: { value: 0 } },
    vertexShader: /* glsl */ `out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec2 vUv; layout(location = 0) out vec4 outC;
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uSize; uniform float uNear; uniform float uFar; uniform float uPix; uniform vec3 uInk; uniform float uLine; uniform float uColor;
      float d(vec2 uv) { return texture(tDepth, uv).r; }
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 t = uLine / uSize;
        float c = d(vUv), l = d(vUv - vec2(t.x, 0.0)), r = d(vUv + vec2(t.x, 0.0)), u = d(vUv + vec2(0.0, t.y)), b = d(vUv - vec2(0.0, t.y));
        float k = (uFar - uNear) / (uNear * uFar), z = 1.0 / max(1.0 / uNear - c * k, 1e-6);
        // el salto, en metros, contra lo que mide un píxel a esa distancia
        float lap = max(abs(l + r - 2.0 * c), abs(u + b - 2.0 * c)) * k * z * z, pix = z * uPix * uLine;
        float edge = smoothstep(0.35, 1.1, lap / pix);
        // (lejos, donde una casa son dos píxeles, las líneas se aflojan)
        edge *= clamp(1.25 - pix * 0.55, 0.0, 1.0) * step(c, 0.99999);
        vec3 col = texture(tColor, vUv).rgb;
        col = mix(col, mix(uInk, col * 0.45, uColor), edge * mix(0.82, 0.5, uColor));
        col = mix(col, vec3(0.8, 0.78, 0.72), uColor * step(c, 0.99999) * 0.5 * (1.0 - exp(-z / 6000.0)));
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
      renderer.setRenderTarget(target); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.render(stage, flat);
    },
  };
}
