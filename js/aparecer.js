// =====================================================================
//  Lo nuevo aparece creciendo del suelo, con un rebote de elástico (Gus, 29/12/2026: «que no sea algo brusco»)
// ---------------------------------------------------------------------
//  Cuando cambia el año, una onda sale del centro de la vista: a su paso lo que se va se hunde en el suelo y lo que
//  llega crece, se pasa un poco y se acomoda. Lo que sigue en pie da un saltito: la onda se ve en todos los cambios de año. Es sólo una transición: no dice cómo ni en cuánto tiempo se construyó nada.
//  Lo hace el dibujo (js/tinta.js, uNace): el modelo no se mueve, así que caminar y chocar andan igual desde el primer cuadro.
//   - lo que llega usa, mientras dura, un gemelo de su material con uNace = 1 (mismo programa: no se compila de nuevo);
//   - lo que se va ya está apagado: se dibujan copias que comparten la geometría, con uNace = 2, y al final se sacan.
//  Si el equipo pide menos movimiento (prefers-reduced-motion), el cambio es directo.
// =====================================================================
import * as THREE from 'three';
import { VERTICE_NACE } from './tinta.js?v=61';

const DURA = 1.15, SALE = 0.32, VIAJE = 0.75;   // s: el rebote, lo que tarda en irse lo viejo, y lo que tarda la onda en llegar lejos

export function crearAparecer({ scene, tinta, sinRelieve }) {
  const U = tinta.U, gemelos = [null, new WeakMap(), new WeakMap()], quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const sombra = [null, 1, 2].map((n) => {
    if (!n) return null;
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.uniforms.uNace = { value: n }; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERTICE_NACE}`)
      .replace('#include <project_vertex>', 'vec4 tw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n tw = instanceMatrix * tw;\n#endif\n tw = nacer(modelMatrix * tw);\n vec4 mvPosition = viewMatrix * tw; gl_Position = projectionMatrix * mvPosition;'); };
    m.customProgramCacheKey = () => 'sombra-nace';
    return m;
  });
  function gemelo(m, n) {
    let g = gemelos[n].get(m);
    if (!g) { g = tinta.preparar(m.clone(), n); gemelos[n].set(m, g); }
    g.polygonOffsetFactor = m.polygonOffsetFactor; g.polygonOffsetUnits = m.polygonOffsetUnits;   // (main.js los afloja con la distancia)
    return g;
  }
  const dibujable = (o) => o.isMesh && !o.userData.quieto && [o.material].flat().every((m) => m?.isMeshLambertMaterial);
  const con = (m, n) => (Array.isArray(m) ? m.map((x) => gemelo(x, n)) : gemelo(m, n));
  const visibles = (raiz, fn) => { if (!raiz.visible) return; fn(raiz); for (const c of raiz.children) visibles(c, fn); };

  let cambiados = [], tarde = [], fantasmas = null;
  /** Deja todo como queda al final (antes de una foto, de otro cambio de año o de la capa de certeza). */
  function terminar() {
    for (const [o, antes, nuevo] of cambiados) { if (o.material === nuevo) o.material = antes; o.customDepthMaterial = undefined; }
    for (const [o] of tarde) o.visible = true;
    if (fantasmas) scene.remove(fantasmas);
    cambiados = []; tarde = []; fantasmas = null; U.uReloj.value = 1e3;
  }
  /** `salen`, `entran`: grupos. `foco`: de dónde sale la onda. `radio`: hasta dónde viaja. `medio`: qué correr entre uno y otro. */
  function cambiar({ salen, entran, foco, radio, medio }) {
    terminar();
    if (quieto.matches || sinRelieve) { medio?.(); return; }
    fantasmas = new THREE.Group();
    for (const g of salen) {
      const antes = g.visible; g.visible = true; g.updateMatrixWorld();
      visibles(g, (o) => {
        if (!dibujable(o)) return;
        let c; const m = con(o.material, 2);
        if (o.isInstancedMesh) { c = new THREE.InstancedMesh(o.geometry, m, 0); c.instanceMatrix = o.instanceMatrix; c.instanceColor = o.instanceColor; c.count = o.count; c.boundingSphere = o.boundingSphere; }
        else c = new THREE.Mesh(o.geometry, m);
        c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrix.copy(o.matrixWorld); c.matrixWorld.copy(o.matrixWorld);
        c.castShadow = o.castShadow; c.receiveShadow = o.receiveShadow; c.frustumCulled = o.frustumCulled; c.renderOrder = o.renderOrder; c.customDepthMaterial = sombra[2];
        fantasmas.add(c);
      });
      g.visible = antes;
    }
    scene.add(fantasmas);
    medio?.();
    U.uOnda.value.set(foco.x, foco.z, VIAJE / radio, VIAJE);
    const caja = new THREE.Box3(), p = new THREE.Vector3();
    for (const g of entran) {
      g.updateMatrixWorld();
      visibles(g, (o) => {
        if (dibujable(o)) { const m = con(o.material, 1); cambiados.push([o, o.material, m]); o.material = m; o.customDepthMaterial = sombra[1]; }
        else if (o.isMesh || o.isLine || o.isSprite || o.isPoints) { caja.setFromObject(o).getCenter(p); tarde.push([o, Math.min(VIAJE, Math.hypot(p.x - foco.x, p.z - foco.z) * VIAJE / radio) + DURA * 0.6]); }
      });
    }
    for (const [o] of tarde) o.visible = false;
    U.uReloj.value = -SALE;
  }
  const activo = () => fantasmas !== null;
  /** La onda ya llegó a todos lados y sólo queda el final del rebote: se puede empezar otra sin que se note el corte. */
  const libre = () => !activo() || U.uReloj.value > VIAJE + 0.5;
  /** Un cuadro. Devuelve true mientras dura. */
  function avanzar(dt) {
    if (!activo()) return false;
    const r = (U.uReloj.value += dt);
    for (const [o, t] of tarde) if (r >= t) o.visible = true;
    if (r >= VIAJE + DURA) terminar();
    return true;
  }
  return { cambiar, terminar, avanzar, activo, libre };
}
