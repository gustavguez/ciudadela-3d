// =====================================================================
//  «Tu esquina en 1810» (Gus, 25/12/2026): ponés una dirección o una esquina de Ciudad Vieja, ves qué había ahí
//  hacia 1810 y te llevás una imagen del antes y el ahora para compartir.
// ---------------------------------------------------------------------
//  - Dónde queda cada número de puerta de hoy: data/direcciones.json (S73, tools/direcciones.mjs).
//  - Qué había ahí sale de los mismos datos del modelo (js/data.js). Cada frase lleva su grado de certeza, y lo que
//    no se sabe se dice: no hay un registro casa por casa de 1810, así que NUNCA se afirma qué casa había en un número.
//  - La imagen son dos vistas del mismo modelo desde la misma cámara, en 1810 y en 2026, armadas en un canvas.
//    No sale nada del navegador: la dirección va en el # del link, que no se manda al servidor.
// =====================================================================
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { CERTEZA, CIUDADELA, COSTA, CUADRICULA, LUGARES, MURALLAS, PUERTA, TEJIDO } from './data.js';
import { estaba } from './plano.js';
import { t, EN_INGLES } from './i18n.js';
import { aLatLon } from './geo.js';

const ANIO = 1810, HOY = 2026;
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const slug = (s) => norm(s).replace(/ /g, '-');

// ------------------------------------------------------------ geometría en planta
function dentro([x, z], p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; }
  return c;
}
function aSegmento([x, z], [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * u, z - az - dz * u);
}
const aLinea = (q, pts) => Math.min(...pts.slice(1).map((b, i) => aSegmento(q, pts[i], b)));
const aPoligono = (q, p) => (dentro(q, p) ? 0 : aLinea(q, [...p, p[0]]));
/** Metros desde un punto hasta la planta de un lugar de js/data.js (0 = adentro). */
export function distancia(q, L) {
  if (L.poly) return aPoligono(q, L.poly);
  if (L.rect) { const [a, b, c, d] = L.rect; return aPoligono(q, [[a, b], [c, b], [c, d], [a, d]]); }
  if (L.desde) return Math.max(0, aLinea(q, [L.desde, L.hasta]) - (L.profundidad ?? L.ancho ?? 8) / 2);
  if (!L.pos) return Infinity;
  if (L.radio) return Math.max(0, Math.hypot(q[0] - L.pos[0], q[1] - L.pos[1]) - L.radio);
  let [w, d] = Array.isArray(L.tam) ? L.tam : L.tam ? [L.tam, L.tam] : L.largo ? [L.largo, L.ancho] : L.ancho ? [L.ancho, L.fondo] : [12, 12];
  if (L.frente === 'sur' || L.frente === 'norte') [w, d] = [d, w];
  const c = Math.cos(L.rot || 0), s = Math.sin(L.rot || 0), x = q[0] - L.pos[0], z = q[1] - L.pos[1];
  const u = x * c + z * s, v = -x * s + z * c;
  return Math.hypot(Math.max(0, Math.abs(u) - w / 2), Math.max(0, Math.abs(v) - d / 2));
}

// ------------------------------------------------------------ las calles de 1810
const TRANS = CUADRICULA.transversales, LONGI = CUADRICULA.longitudinales;
const variante = (c, x, z) => (c.sur && z > c.sur.desdeZ ? c.sur : c.oeste && x < c.oeste.desdeX ? c.oeste : c);
/** El nombre de 1810 de una calle de hoy, o null si el modelo no lo tiene. */
export function nombreColonial(hoy) {
  const n = norm(hoy);
  for (const c of [...TRANS, ...LONGI]) for (const v of [c, c.sur, c.oeste]) if (v && norm(v.actual) === n) return v.nombre;
  return null;
}

/** La manzana (i, k) de CUADRICULA que contiene un punto. */
const manzana = ([x, z]) => ({ i: TRANS.findIndex((c) => x > CUADRICULA.xTransversal(c.i + 1)), k: [-5, -4, -3, -2, -1, 0, 1, 2, 3].filter((n) => CUADRICULA.zLongitudinal(n) <= z).pop() ?? -5 });

// Cómo se nombra cada lugar en una frase
const FRASE = {
  porton_san_pedro: 'el Portón de San Pedro', porton_san_juan: 'el Portón de San Juan', baluarte_san_pascual: 'el Baluarte de San Pascual',
  baluarte_san_luis: 'el Baluarte de San Luis', baluarte_san_sebastian: 'el Baluarte de San Sebastián', parque_artilleria: 'el Parque de Artillería',
  cubo_norte: 'el Cubo del Norte', cubo_sur: 'el Cubo del Sur, todavía en obra', bovedas: 'Las Bóvedas', fuerte_san_jose: 'el Fuerte de San José',
  casa_gobierno: 'el Fuerte, la casa de los gobernadores', matriz: 'la Iglesia Matriz, con las torres en obra', cabildo: 'el Cabildo, todavía en obra',
  plaza_matriz: 'la Plaza Mayor, hoy Plaza Matriz', franciscanos: 'el Convento de San Francisco', caridad: 'el Hospital de Caridad', jesuitas: 'la Capilla de los Jesuitas',
  comedias: 'la Casa de Comedias, el primer teatro', cuartel_ingenieros: 'el Cuartel de Ingenieros', muelle: 'el Muelle Viejo', puerta: 'la Puerta de la Ciudadela',
};
const DE_LA_MURALLA = new Set(['porton_san_pedro', 'porton_san_juan', 'baluarte_san_pascual', 'baluarte_san_luis', 'baluarte_san_sebastian', 'parque_artilleria', 'cubo_norte', 'cubo_sur']);

// Direcciones donde todavía hay restos de la muralla, según Tierno (S13). Mandan sobre el dibujo: el trazado del
// modelo en ese frente es aproximado y puede errar unas decenas de metros.
const RESTOS = { 'Bartolomé Mitre': [1556, 1578, 1582], Piedras: [668], Rincón: [681, 690] }, RESTOS_FOSO = { '25 de Mayo': [678, 680, 682] };

/**
 * Qué había en un punto hacia 1810. P: { x, z, nx, nz, calle } (nx, nz: hacia adentro del lote; 0 en una esquina).
 * Devuelve { titular, tipo, frases: [{ texto, certeza }], fuentes, ciudad }.
 */
export function queHabia(P, W, capurro) {
  const q = [P.x + P.nx * 7, P.z + P.nz * 7];   // un punto del lote, no de la vereda
  const tierra = [...COSTA.norte, ...COSTA.sur], ciudad = dentro(q, W.intramuros);
  const frases = [], fuentes = new Set();
  const decir = (texto, certeza, f = []) => { frases.push({ texto, certeza }); f.forEach((s) => fuentes.add(s)); };
  const existen = LUGARES.filter((L) => FRASE[L.id] && estaba(L.anios, ANIO));
  const cerca = existen.map((L) => ({ L, d: distancia(q, L) })).sort((a, b) => a.d - b.d);
  const muralla = Math.max(0, Math.min(...[...MURALLAS.norte, ...MURALLAS.sur].map((m) => aLinea(q, m))) - MURALLAS.ancho / 2);
  const costa = aLinea(q, [...tierra, tierra[0]]);
  let tipo, aca = null;

  if (RESTOS[P.calle]?.includes(P.numero)) {
    tipo = 'muralla'; decir(t('Acá pasaba la muralla, y todavía quedan restos.'), 'documentado', ['S13']);
  } else if (RESTOS_FOSO[P.calle]?.includes(P.numero)) {
    tipo = 'foso'; decir(t('Acá estaba el foso de la muralla, y todavía quedan restos de su muro.'), 'documentado', ['S13']);
  } else if (dentro(q, W.ciudadela.trace.outer || W.ciudadela.trace)) {
    tipo = 'ciudadela'; decir(t('Acá estaba la Ciudadela, la fortaleza que cerraba la ciudad del lado del campo.'), 'aproximado', ['S9', 'S29', 'S46']);
  } else if (dentro(q, W.ciudadela.csc)) {
    tipo = 'foso'; decir(q[0] > W.ciudadela.cx + 45 ? t('Acá estaban las defensas de la Ciudadela del lado del campo: el foso seco y el revellín.') : t('Acá estaba el foso seco de la Ciudadela.'), 'aproximado', ['S9', 'S16', 'S29']);
  } else if (cerca[0].d <= 2) {
    aca = cerca[0].L; tipo = 'lugar'; decir(t('Acá estaba {lugar}.', { lugar: t(FRASE[aca.id]) }), aca.certeza, aca.fuentes);
  } else if (muralla <= 3) {
    tipo = 'muralla'; decir(t('Por acá pasaba la muralla.'), 'aproximado', ['S9', 'S13']);
  } else if (W.foso && dentro(q, W.foso.hueco)) {
    tipo = 'foso'; decir(t('Acá estaba el foso de la muralla, tallado en la roca.'), 'aproximado', ['S9', 'S17']);
  } else if (!dentro(q, tierra)) {
    tipo = 'agua';
    decir(costa < 25 ? t('Acá estaba la orilla: la costa de 1810 pasaba a pocos metros.') : q[1] < -262 ? t('Acá había agua: era la bahía.') : t('Acá había agua: era el Río de la Plata.'), 'aproximado', COSTA.fuentes);
    if (costa >= 25) decir(t('Este terreno se le ganó al agua después.'), 'documentado', ['S70']);
  } else if (muralla < 40) {
    tipo = 'borde'; decir(t('Acá era el borde de la ciudad, junto a la muralla.'), 'aproximado', ['S9', 'S13']);
  } else if (ciudad) {
    tipo = 'casas';
    const { i, k } = manzana(q);
    const den = TEJIDO.densidadReyes[`${i},${k}`];
    decir(t('Acá era la ciudad, adentro de la muralla.'), 'documentado', ['S13', 'S14']);
    // (sólo los extremos: el calce del plano de Reyes tiene un error de hasta un tercio de manzana)
    if (P.esquina) { /* una esquina toca cuatro manzanas */ } else if (den >= 0.8) decir(t('En 1829 esta manzana ya estaba casi toda edificada (plano de Reyes).'), 'aproximado', ['S43']);
    else if (den < 0.4) decir(t('En 1829 esta manzana todavía tenía pocas casas y mucho baldío (plano de Reyes).'), 'aproximado', ['S43']);
  } else {
    tipo = 'campo'; decir(t('Acá era campo, fuera de la muralla.'), 'aproximado', ['S27']); decir(t('Era el terreno a tiro de cañón, donde no se podía edificar.'), 'aproximado', ['S27']);
  }

  // el nombre de la calle (sólo si la calle ya estaba adentro de la ciudad)
  if (ciudad || (aca && !DE_LA_MURALLA.has(aca.id))) {
    if (P.esquina) decir(t('Era la esquina de las calles {a} y {b}.', { a: P.esquina[0].nombre, b: P.esquina[1].nombre }), 'documentado', ['S13', 'S14']);
    else {
      const n = nombreColonial(P.calle);
      if (n) { P.colonial = n; decir(t('La calle {hoy} se llamaba {n}.', { hoy: P.calle, n }), 'documentado', ['S13', 'S14']); }
    }
  }
  if (['casas', 'borde'].includes(tipo) && ciudad && !P.esquina) {
    const { i, k } = manzana(q), real = capurro?.manzanas?.some((m) => m.i === i && m.k === k);
    decir(real ? t('La casa que ves es supuesta: su planta sigue el catastro de c. 1867. De 1810 no tenemos un registro casa por casa.')
      : t('La casa que ves es supuesta: de 1810 no tenemos un registro casa por casa.'), 'conjetural', [real ? 'S40' : 'S27']);
  }

  // qué quedaba cerca (en línea recta)
  const vecinos = cerca.filter((c) => c.L !== aca && c.L.certeza !== 'conjetural' && !DE_LA_MURALLA.has(c.L.id) && c.d > 2).map((c) => ({ n: t(FRASE[c.L.id]), d: c.d, c: c.L.certeza, f: c.L.fuentes }));
  if (!['ciudadela', 'foso'].includes(tipo)) vecinos.push({ n: t(FRASE.puerta), d: Math.hypot(q[0], q[1]), c: 'documentado', f: PUERTA.fuentes.filter((s) => s !== 'S56') });
  if (!['muralla', 'borde'].includes(tipo) && !(aca && DE_LA_MURALLA.has(aca.id))) vecinos.push({ n: t('la muralla'), d: muralla, c: 'aproximado', f: MURALLAS.fuentes });
  const lista = vecinos.sort((a, b) => a.d - b.d).slice(0, 3).filter((v) => v.d < 400);
  const metros = (d) => (d < 20 ? t('a pocos metros') : t('a unos {m} m', { m: Math.round(d / 10) * 10 }));
  // el titular: qué era y lo más cercano que se puede nombrar
  const titular = ['casas', 'campo'].includes(tipo) && lista[0] ? `${frases[0].texto} ${t('{m} estaba {lugar}.', { m: metros(lista[0].d).replace(/^./, (c) => c.toUpperCase()), lugar: lista[0].n })}` : frases[0].texto;
  return { tipo, titular, frases, ciudad, cerca: lista.map((v) => ({ texto: v.n, metros: metros(v.d), certeza: v.c })), fuentes: [...fuentes, 'S73'] };
}

// ------------------------------------------------------------ direcciones y esquinas
function crearBuscador(calles) {
  const indice = Object.keys(calles).map((n) => ({ n, pal: norm(n).split(' ') }));
  /** Las calles que calzan con lo escrito: cada palabra es el comienzo de una palabra del nombre («b mitre», «perez cast»). */
  function calle(q) {
    const w = norm(q).replace(/^(calle|c) /, '').split(' ').filter(Boolean); if (!w.length) return [];
    return indice.filter((c) => { let i = 0; return w.every((p) => { while (i < c.pal.length && !c.pal[i].startsWith(p)) i++; return i++ < c.pal.length; }); })
      .sort((a, b) => (a.pal.length - w.length) - (b.pal.length - w.length) || a.n.localeCompare(b.n, 'es'));
  }
  const puerta = (n, [num, x, z, g], pedido) => ({ slug: slug(`${n} ${num}`), titulo: `${n} ${num}`, calle: n, numero: num, pedido, x, z, nx: Math.cos(g * Math.PI / 180), nz: Math.sin(g * Math.PI / 180) });
  // las esquinas de la cuadrícula de 1810 (con el nombre que tiene hoy cada calle en ese lugar)
  const esquinas = [];
  for (const T of TRANS) for (const L of LONGI) {
    const x = CUADRICULA.xTransversal(T.i), z = CUADRICULA.zLongitudinal(L.k), a = variante(L, x, z), b = variante(T, x, z);
    const y = t('{a} y {b}', { a: a.actual, b: b.actual });
    esquinas.push({ slug: slug(`${a.actual} y ${b.actual}`), titulo: y, x, z, nx: 0, nz: 0, esquina: [a, b], na: norm(a.actual), nb: norm(b.actual) });
  }
  const calza = (q, n) => { const p = n.split(' '); let i = 0; return norm(q).split(' ').filter(Boolean).every((w) => { while (i < p.length && !p[i].startsWith(w)) i++; return i++ < p.length; }); };

  /** Devuelve { opciones: [lugar…], calle } para lo escrito. */
  return function buscar(texto) {
    const limpio = norm(String(texto).split(',')[0]);
    if (limpio.length < 2) return { opciones: [] };
    const w = limpio.split(' '), opciones = [];
    // «Sarandí y Ituzaingó» («Treinta y Tres» también lleva una «y»: se prueban todos los cortes)
    for (let i = 1; i < w.length - 1; i++) {
      if (!['y', 'e', 'and', 'esq', 'esquina', 'corner'].includes(w[i])) continue;
      const a = w.slice(0, i).join(' '), b = w.slice(i + 1).join(' ').replace(/^(esq|esquina) /, '');
      for (const e of esquinas) if (((calza(a, e.na) && calza(b, e.nb)) || (calza(a, e.nb) && calza(b, e.na))) && !opciones.includes(e)) opciones.push(e);
    }
    if (opciones.length) return { opciones: opciones.slice(0, 6) };
    // «25 de Mayo 506»: se prueba cada número como número de puerta, desde el último
    for (let i = w.length - 1; i > 0; i--) {
      if (!/^\d{1,4}$/.test(w[i])) continue;
      const cs = calle(w.slice(0, i).join(' ')); if (!cs.length) continue;
      const num = +w[i];
      for (const c of cs.slice(0, 3)) {
        const l = calles[c.n], exacta = l.find((p) => p[0] === num);
        if (exacta) { opciones.push(puerta(c.n, exacta)); continue; }
        // no está ese número: el más cercano de la misma vereda, y se avisa
        const misma = l.filter((p) => p[0] % 2 === num % 2), m = (misma.length ? misma : l).reduce((a, b) => (Math.abs(b[0] - num) < Math.abs(a[0] - num) ? b : a));
        if (Math.abs(m[0] - num) <= 30) opciones.push(puerta(c.n, m, num));
      }
      if (opciones.length) return { opciones: opciones.sort((a, b) => !!a.pedido - !!b.pedido) };
      return { opciones, calle: cs[0].n, rango: [calles[cs[0].n][0][0], calles[cs[0].n].at(-1)[0]] };
    }
    const cs = calle(limpio);
    return cs.length ? { opciones, calle: cs[0].n, rango: [calles[cs[0].n][0][0], calles[cs[0].n].at(-1)[0]] } : { opciones };
  };
}

// ------------------------------------------------------------ la herramienta
export function crearEsquina(app, interfaz) {
  const $ = (s) => document.querySelector(s), panel = $('#esquina'), boton = $('#btn-esquina');
  const { W, map, camera, scene } = app;
  let buscar = null, cargando = null, actual = null, turno = 0, pin = null, imagen = null;

  const cargar = () => (cargando ??= fetch('data/direcciones.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => { buscar = crearBuscador(d.calles); }).catch((e) => { cargando = null; throw e; }));
  // el buscador del mapa también entiende direcciones
  app.buscarDireccion = (q) => {
    if (!/\d/.test(q)) return [];
    if (!buscar) { cargar().catch(() => {}); return []; }
    return buscar(q).opciones.slice(0, 3).map((P) => ({ tipo: 'dirección', n: P.titulo, sub: t('qué había ahí en 1810'), dir: P }));
  };
  app.verEsquina = (P) => { abrir(false); ver(P); };

  // ---- el panel
  const badge = (c) => `<span class="badge" style="--c:${CERTEZA[c].color}">${t(CERTEZA[c].etiqueta)}</span>`;
  function pintar(cuerpo = '', valor = '') {
    panel.innerHTML = `<div class="cabeza"><button type="button" class="cerrar" aria-label="${t('Cerrar')}">×</button><h2>${t('Tu esquina en 1810')}</h2>
      <form autocomplete="off"><input type="search" enterkeyhint="search" spellcheck="false" placeholder="${t('Sarandí 650, o Rincón y Misiones')}" aria-label="${t('Dirección o esquina de Ciudad Vieja')}" value="${esc(valor)}"><button type="submit" class="boton">${t('Ver')}</button><ul hidden></ul></form></div>
      <div class="cuerpo">${cuerpo}</div>`;
    const f = panel.querySelector('form'), caja = f.querySelector('input'), ul = f.querySelector('ul');
    let op = [], sel = 0;
    const listar = () => {
      if (!buscar) return;
      const r = buscar(caja.value); op = r.opciones; sel = 0;
      const aviso = r.calle ? t('{calle}: agregá el número (del {a} al {b}) o la otra calle de la esquina.', { calle: r.calle, a: r.rango[0], b: r.rango[1] })
        : t('No la encontramos. Probá con una dirección de Ciudad Vieja, como «Sarandí 650», o una esquina, como «Rincón y Misiones».');
      ul.innerHTML = op.map((p, i) => `<li data-i="${i}" class="${i === sel ? 'sel' : ''}"><b>${esc(p.titulo)}</b>${p.pedido ? `<small>${t('el {n} no figura: éste es el más cercano', { n: p.pedido })}</small>` : ''}</li>`).join('') || `<li class="vacio">${esc(aviso)}</li>`;
      ul.hidden = norm(caja.value).length < 2;
    };
    const marcar = () => ul.querySelectorAll('li').forEach((l, i) => l.classList.toggle('sel', i === sel));
    caja.addEventListener('focus', () => { cargar().then(() => { if (document.activeElement === caja && caja.value !== valor) listar(); }).catch(() => { panel.querySelector('.cuerpo').innerHTML = `<p>${t('No se pudieron cargar las direcciones. Probá de nuevo en un rato.')}</p>`; }); });
    caja.addEventListener('input', listar);
    caja.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { sel = Math.max(0, Math.min(op.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); marcar(); e.preventDefault(); }
      if (e.key === 'Escape') { if (ul.hidden) cerrar(); else ul.hidden = true; }
    });
    caja.addEventListener('blur', () => setTimeout(() => { ul.hidden = true; }, 150));
    ul.addEventListener('pointerdown', (e) => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); ver(op[+li.dataset.i]); } });
    f.addEventListener('submit', async (e) => { e.preventDefault(); try { await cargar(); } catch { return; } listar(); if (op[sel]) { caja.blur(); ver(op[sel]); } else ul.hidden = false; });
    panel.querySelector('.cerrar').onclick = cerrar;
    return caja;
  }

  function abrir(enfocar = true) {
    app.asalto?.salir();   // el recorrido de 1807 y esta ficha no conviven
    if (app.modo() !== 'aereo') app.setMode('aereo');
    if (interfaz.paseo.on) $('#btn-paseo').click();
    if (document.body.classList.contains('con-tiempo')) $('#btn-tiempo').click();
    if (document.body.classList.contains('plano')) $('#btn-plano').click();
    app.cerrarInfo();
    panel.hidden = false; boton.classList.add('on'); document.body.classList.add('con-esquina');
    const caja = pintar(`<p>${t('Poné una dirección o una esquina de Ciudad Vieja y mirá qué había ahí hacia 1810. Después te llevás la imagen del antes y el ahora.')}</p>`);
    cargar().catch(() => {});
    if (enfocar) caja.focus({ preventScroll: true });
  }
  function cerrar() {
    turno++; actual = null;
    panel.hidden = true; boton.classList.remove('on'); document.body.classList.remove('con-esquina');
    if (pin) { scene.remove(pin); pin = null; }
    if (imagen) { URL.revokeObjectURL(imagen.url); imagen = null; }
    if (app.anioVista() !== ANIO && !document.body.classList.contains('con-tiempo')) interfaz.ponerAnio(ANIO);
    if (location.hash.startsWith('#esquina=')) history.replaceState(null, '', location.pathname + location.search);
  }
  boton.onclick = () => (panel.hidden ? abrir() : cerrar());

  // ---- dónde se para la cámara: del lado de la calle, mirando a la fachada; de las que no tapa ningún edificio
  function camaras(P) {
    const base = P.nx || P.nz ? Math.atan2(-P.nz, -P.nx) : Math.PI * 0.25, giros = P.nx || P.nz ? [28, -28, 50, -50, 5] : [0, 90, 180, 270];
    return giros.map((g) => { const a = base + g * Math.PI / 180; return new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); });
  }
  const lote = (P) => [P.x + P.nx * 7, P.z + P.nz * 7];
  function techo(P) {
    const [x, z] = lote(P), h = app.rayoVisible(new THREE.Vector3(x, 400, z), new THREE.Vector3(0, -1, 0), 800);
    return new THREE.Vector3(x, Math.max(h ? h.point.y : -Infinity, app.alturaEn(x, z), -0.9), z);
  }
  const ALTO = 118, LEJOS = 112;
  // `alto`: lo que mide hoy el edificio; si es una torre, la cámara se aleja y apunta más arriba para que entre el techo
  const ubicar = (P, dir, alto = 0) => { const [x, z] = lote(P), y = app.alturaEn(x, z), k = 1 + Math.max(0, alto - 22) / 60; return { pos: new THREE.Vector3(x + dir.x * LEJOS * k, y + ALTO * k, z + dir.z * LEJOS * k), mira: new THREE.Vector3(x, y + Math.max(4, alto * 0.45), z) }; };
  const despejada = (P, dir, punta, alto) => { const { pos } = ubicar(P, dir, alto), v = punta.clone().sub(pos), d = v.length(); const h = app.rayoVisible(pos, v.normalize(), d + 10); return !h || h.distance > d - 4; };

  // ---- ver un lugar
  const cuadro = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  async function anioListo(a) { interfaz.ponerAnio(a); do await espera(60); while (!app.planoListo()); }

  function clavar(P) {
    if (pin) scene.remove(pin);
    const ancla = document.createElement('div'); ancla.className = 'ancla tu-esquina';
    ancla.innerHTML = `<span class="label lugar">${esc(P.titulo)}</span><i class="palo"></i>`;
    pin = new CSS2DObject(ancla); pin.position.copy(techo(P)); scene.add(pin);
  }
  function volar(P, dir) {
    const { pos, mira } = ubicar(P, dir), movil = innerWidth <= 640 || innerWidth < innerHeight;
    // el blanco se corre para que el lugar quede en la parte de la pantalla que el panel no tapa
    const upp = 2 * pos.distanceTo(mira) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / innerHeight;
    const off = movil ? dir.clone().multiplyScalar(innerHeight * 0.2 * upp * 1.4) : new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(210 * upp);
    pos.add(off); mira.add(off);
    app.flyTo([pos.x, pos.y - mira.y, pos.z], [mira.x, 0, mira.z], 1.8);
  }

  async function ver(P) {
    const yo = ++turno, sigue = () => yo === turno;
    actual = P;
    if (imagen) { URL.revokeObjectURL(imagen.url); imagen = null; }
    history.replaceState(null, '', `${location.pathname}${location.search}#esquina=${P.slug}`);
    const Q = queHabia(P, W, app.capurro);
    const hechos = Q.frases.slice(1).map((f) => `<li>${esc(f.texto)} ${badge(f.certeza)}</li>`).join('');
    pintar(`${P.pedido ? `<p class="tenue">${t('El {n} no figura entre los números de hoy: te mostramos el más cercano.', { n: P.pedido })}</p>` : ''}
      <h3>${esc(P.titulo)}</h3><p class="titular">${esc(Q.titular)} ${badge(Q.frases[0].certeza)}</p>
      <div class="lamina"><p class="espera">${t('Dibujando el antes y el ahora…')}</p></div>
      <div class="acciones" hidden></div>
      ${hechos ? `<ul class="hechos">${hechos}</ul>` : ''}
      ${Q.cerca.length ? `<h4>${t('Qué quedaba cerca')}</h4><ul class="cerca">${Q.cerca.map((c) => `<li>${esc(c.texto[0].toUpperCase() + c.texto.slice(1))}, <span>${c.metros}</span></li>`).join('')}</ul>` : ''}
      <details><summary>${t('Fuentes')}</summary>${app.fuentesHTML(Q.fuentes)}</details>`, P.titulo);
    panel.scrollTop = 0;
    interfaz.ponerAnio(ANIO);
    const dirs = camaras(P);
    clavar(P); volar(P, dirs[0]);
    await espera(2000); if (!sigue()) return;
    // si el teléfono no llega con la memoria, se prueba otra vez con la imagen más chica
    let falla = null;
    for (const k of [1, 0.6]) {
      try {
        const blob = await dibujar(P, Q, dirs, k, sigue); if (!blob) return;
        imagen = { blob, url: URL.createObjectURL(blob), nombre: `${P.slug}-1810.jpg` }; falla = null; break;
      } catch (e) { console.error(e); if (!sigue()) return; falla = e; await espera(900); if (!sigue()) return; }
    }
    if (app.anioVista() !== ANIO) interfaz.ponerAnio(ANIO);
    if (imagen) mostrarImagen(P, Q); else mostrarFalla(P, Q, falla);
  }

  // arma la imagen de antes y ahora; `k` es el tamaño (1 = 1080 × 1350). Devuelve null si mientras tanto se eligió otro lugar
  async function dibujar(P, Q, dirs, k, sigue) {
    const lienzos = [];
    const sacar = (cam) => { const f = app.foto(cam); lienzos.push(f.lienzo); return f; };
    try {
      // primero 2026: ahí es donde un edificio alto puede tapar el lugar, y de eso depende la cámara de las dos vistas
      await anioListo(HOY); if (!sigue()) return null;
      const p2 = techo(P), alto = p2.y - app.alturaEn(p2.x, p2.z), dir = dirs.find((d) => despejada(P, d, p2, alto)) ?? dirs[0];
      const cam = { w: 1080 * k, h: 500 * k, ...(k < 1 && { nitidez: 1 }), ...ubicar(P, dir, alto) };
      const f2 = sacar(cam); await cuadro(); if (!sigue()) return null;
      await anioListo(ANIO); if (!sigue()) return null;
      const p1 = techo(P), f1 = sacar(cam);
      if (dir !== dirs[0]) volar(P, dir);
      const pin = (f, p) => f.enPantalla(p).map((v) => v / k);
      const lienzo = componer(P, Q, { lienzo: f1.lienzo, pin: pin(f1, p1) }, { lienzo: f2.lienzo, pin: pin(f2, p2) }, k); lienzos.push(lienzo);
      const blob = await new Promise((r) => lienzo.toBlob(r, 'image/jpeg', 0.9)); if (!sigue()) return null;
      if (!blob) throw new Error('toBlob sin datos');
      return blob;
    } finally { lienzos.forEach(app.soltarLienzo); }
  }

  function mostrarFalla(P, Q, e) {
    const l = panel.querySelector('.lamina'); if (!l) return;
    l.innerHTML = `<div class="espera"><p>${t('No se pudo dibujar la imagen en este equipo.')}</p><button type="button" class="boton">${t('Probar de nuevo')}</button><small>${esc(String(e?.message || e).slice(0, 140))}</small></div>`;
    l.querySelector('button').onclick = () => ver(P);
    acciones(P, Q);
  }

  function mostrarImagen(P, Q) {
    const l = panel.querySelector('.lamina'); if (!l) return;
    l.classList.add('lista'); l.innerHTML = `<img src="${imagen.url}" width="1080" height="1350" alt="${esc(t('{lugar}: arriba, hacia 1810; abajo, hoy', { lugar: P.titulo }))}">`;
    acciones(P, Q);
  }
  // el link que se comparte: la página de «Tu esquina» (con su propia vista previa en las redes) si estamos en el sitio publicado
  function link(P) {
    const pagina = document.querySelector(`link[data-esquina="${EN_INGLES ? 'en' : 'es'}"]`)?.href;
    return pagina && new URL(pagina).origin === location.origin ? `${pagina}#${P.slug}` : `${location.href.split('#')[0]}#esquina=${P.slug}`;
  }
  // Google Street View, por link (Maps URLs: no pide clave). El punto es el medio de la calle frente a la puerta y el rumbo mira a la
  // fachada; en una esquina no se fija el rumbo. No se copia ninguna foto de Google: se abre en su sitio o en su app.
  function streetView(P) {
    const dir = P.nx || P.nz, [lat, lon] = aLatLon(P.x - P.nx * 5, P.z - P.nz * 5), [lat2, lon2] = aLatLon(P.x + P.nx * 5, P.z + P.nz * 5);
    const rumbo = Math.round((Math.atan2((lon2 - lon) * Math.cos(lat * Math.PI / 180), lat2 - lat) * 180 / Math.PI + 360) % 360);
    return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lon.toFixed(6)}${dir ? `&heading=${rumbo}&pitch=10` : ''}`;
  }
  function acciones(P, Q) {
    const a = panel.querySelector('.acciones'); if (!a) return;
    const archivo = imagen && new File([imagen.blob], imagen.nombre, { type: 'image/jpeg' });
    const comparte = archivo && navigator.canShare?.({ files: [archivo] });
    a.innerHTML = `${comparte ? `<button type="button" class="boton lleno" data-a="compartir">${t('Compartir')}</button>` : ''}
      ${imagen ? `<a class="boton${comparte ? '' : ' lleno'}" href="${imagen.url}" download="${imagen.nombre}">${t('Descargar imagen')}</a>` : ''}
      <button type="button" class="boton" data-a="link">${t('Copiar link')}</button>
      <button type="button" class="boton" data-a="anio">${t('Ver en 2026')}</button>
      <a class="boton" href="${esc(streetView(P))}" target="_blank" rel="noopener">${t('Ver en Street View')}</a>
      ${Q.ciudad ? `<button type="button" class="boton" data-a="caminar">${t('Caminar ahí')}</button>` : ''}`;
    a.hidden = false;
    a.onclick = async (e) => {
      const que = e.target.closest('[data-a]')?.dataset.a;
      if (que === 'compartir') navigator.share({ files: [archivo], text: `${t('{lugar}, en 1810 y hoy.', { lugar: P.titulo })} ${link(P)}` }).catch(() => {});
      if (que === 'link') navigator.clipboard.writeText(link(P)).then(() => app.toast('Link copiado.')).catch(() => prompt(t('Copiá el link:'), link(P)));
      if (que === 'anio') { const otro = app.anioVista() === ANIO ? HOY : ANIO; interfaz.ponerAnio(otro); pin.position.copy(techo(P)); e.target.textContent = otro === ANIO ? t('Ver en 2026') : t('Ver en 1810'); app.pedirDibujo(); }
      if (que === 'caminar') { const { x, z, nx, nz } = P; cerrar(); app.caminarEn(x - nx * 6, z - nz * 6, nx || nz ? Math.atan2(-nx, -nz) : -Math.PI / 2); }
    };
  }

  // ---- la lámina: 1080 × 1350 (entra entera en Instagram, X y WhatsApp)
  function componer(P, Q, antes, ahora, k = 1) {
    const c = document.createElement('canvas'); c.width = 1080 * k; c.height = 1350 * k;
    const g = c.getContext('2d'); g.scale(k, k);
    const PAPEL = '#f1e6cd', TINTA = '#2a221b', ROJO = '#a03220', SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
    const texto = (s, x, y, px, { estilo = '', color = TINTA, ancho = 1000, alinear = 'left' } = {}) => {
      g.fillStyle = color; g.textAlign = alinear; g.textBaseline = 'alphabetic';
      do g.font = `${estilo} ${px}px ${SERIF}`; while (g.measureText(s).width > ancho && (px -= 1) > 14);
      g.fillText(s, x, y);
    };
    g.fillStyle = PAPEL; g.fillRect(0, 0, 1080, 1350);
    texto(P.titulo, 40, 84, 62);
    texto(Q.titular, 40, 132, 31, { estilo: 'italic' });
    const vista = (f, y, anio, nombre) => {
      g.drawImage(f.lienzo, 0, y, 1080, 500);
      g.strokeStyle = TINTA; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(1080, y); g.moveTo(0, y + 500); g.lineTo(1080, y + 500); g.stroke();
      // el lugar: un alfiler de tinta roja sobre el techo
      const [u, v] = [f.pin[0], y + Math.min(490, Math.max(92, f.pin[1]))];
      g.strokeStyle = PAPEL; g.lineWidth = 7; g.beginPath(); g.moveTo(u, v); g.lineTo(u, v - 58); g.stroke();
      g.strokeStyle = ROJO; g.lineWidth = 3.5; g.beginPath(); g.moveTo(u, v); g.lineTo(u, v - 58); g.stroke();
      for (const [r, col] of [[17, PAPEL], [13, ROJO], [4.5, PAPEL]]) { g.fillStyle = col; g.beginPath(); g.arc(u, v - 64, r, 0, 7); g.fill(); }
      // la cartela con el año
      g.font = `38px ${SERIF}`; const wa = g.measureText(anio).width; g.font = `italic 25px ${SERIF}`; const wn = nombre ? g.measureText(nombre).width + 16 : 0;
      g.fillStyle = PAPEL; g.fillRect(28, y + 28, wa + wn + 36, 58); g.strokeStyle = TINTA; g.lineWidth = 1.5; g.strokeRect(28, y + 28, wa + wn + 36, 58);
      texto(anio, 46, y + 70, 38); if (nombre) texto(nombre, 46 + wa + 16, y + 69, 25, { estilo: 'italic', ancho: 700 });
    };
    const colonial = P.esquina && Q.ciudad ? t('{a} y {b}', { a: P.esquina[0].nombre, b: P.esquina[1].nombre }) : P.colonial ? t('Calle {n}', { n: P.colonial }) : '';
    vista(antes, 160, 'c. 1810', colonial);
    vista(ahora, 672, String(HOY), P.esquina ? P.titulo : P.calle);
    texto('ciudadela.gustavguez.com/esquina', 40, 1230, 34);
    texto(t('Buscá tu esquina de Ciudad Vieja'), 1040, 1230, 27, { estilo: 'italic', alinear: 'right', ancho: 440 });
    texto(t('Reconstrucción 3D con fuentes. Las casas de 1810 y las fachadas de 2026 son supuestas.'), 40, 1278, 23, { color: '#2a221bcc' });
    texto(t('Ciudadela 3D, de Gustavo Rodríguez. Edificios de hoy: © OpenStreetMap, Overture Maps e Intendencia de Montevideo.'), 40, 1312, 21, { color: '#2a221bcc' });
    return c;
  }

  // ---- entrar con un link: #esquina=sarandi-650 (o sólo #esquina, para abrir el buscador)
  function abrirDelLink() {
    const m = location.hash.match(/^#esquina(?:=(.*))?$/); if (!m) return false;
    let q = ''; try { q = decodeURIComponent(m[1] || '').replace(/[-+]/g, ' ').trim(); } catch { /* link roto: queda el buscador */ }
    abrir(!q);
    if (q) cargar().then(() => {
      const r = buscar(q);
      if (r.opciones[0]) ver(r.opciones[0]);
      else { const caja = pintar(`<p>${t('No la encontramos. Probá con una dirección de Ciudad Vieja, como «Sarandí 650», o una esquina, como «Rincón y Misiones».')}</p>`, q); caja.focus({ preventScroll: true }); }
    }).catch(() => {});
    return true;
  }
  addEventListener('hashchange', abrirDelLink);
  return { abrir, cerrar, ver, abrirDelLink, cargar, buscar: (q) => buscar?.(q), queHabia: (P) => queHabia(P, W, app.capurro), actual: () => actual, imagen: () => imagen };
}
