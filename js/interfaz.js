// =====================================================================
//  La interfaz de la v0.5: buscador, «dónde estás», «lo de hoy», color,
//  plano, línea de tiempo y el paseo por los lugares importantes (v0.6;
//  reemplaza al juego «¿Dónde queda?» de la v0.5).
// ---------------------------------------------------------------------
//  Las ideas son del visor de Buenos Aires de 1867 (S33: github.com/
//  mormonnegro/baires-interactivo, MIT): su buscador (src/buscar.js), «Ver
//  lo de hoy», el botón «Color», la ciudad que se acuesta sobre el plano,
//  y la línea de tiempo (src/epocas.js).
//  Los años de la línea de tiempo NO se escriben acá: salen del campo
//  `anios` de cada lugar en js/data.js, que a su vez sale de sus `fechas`
//  (con fuente). Lo que no tiene años conocidos se muestra siempre.
// =====================================================================
import * as THREE from 'three';
import { CUADRICULA, LUGARES, CIUDADELA, PUERTA, LINEA_DE_TIEMPO, PASEO } from './data.js';
import { aLatLon } from './geo.js';
import { dibujarHoy } from './plano.js';
import { t } from './i18n.js';

const $ = (s) => document.querySelector(s);
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function crearInterfaz(app) {
  const { W, tinta, grabado, camera, map, flyTo, toast, showInfo, pedirDibujo } = app;

  // ------------------------------------------------------------ animaciones suaves de los uniformes
  const anim = [];
  function animar(obj, valor, dur = 0.9) { const i = anim.findIndex((a) => a.obj === obj); if (i >= 0) anim.splice(i, 1); anim.push({ obj, v0: obj.value, v1: valor, t: 0, dur }); }
  app.animators.push((dt) => {
    for (let i = anim.length - 1; i >= 0; i--) {
      const a = anim[i]; a.t = Math.min(1, a.t + dt / a.dur); const e = a.t < 0.5 ? 2 * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 2) / 2;
      a.obj.value = a.v0 + (a.v1 - a.v0) * e; pedirDibujo();
      if (a.t >= 1) anim.splice(i, 1);
    }
  });
  app.ocupado = () => anim.length > 0;

  // ------------------------------------------------------------ color ⇄ tinta
  const bColor = $('#btn-color');
  let color = false;
  function ponerColor(on) {
    color = on; bColor.classList.toggle('on', on); bColor.setAttribute('aria-pressed', on);
    animar(tinta.U.uColor, on ? 1 : 0); animar(grabado.U.uColor, on ? 1 : 0);
  }
  bColor.onclick = () => ponerColor(!color);
  // v0.10: por defecto, pintado (pedido de Gus); K o la gota vuelven a la tinta
  color = true; bColor.classList.add('on'); bColor.setAttribute('aria-pressed', 'true'); tinta.U.uColor.value = 1; grabado.U.uColor.value = 1;

  // ------------------------------------------------------------ lo de hoy
  const bHoy = $('#btn-hoy');
  let hoy = false, hoyCargado = null;
  async function ponerHoy(on) {
    hoy = on; bHoy.classList.toggle('on', on); document.body.classList.toggle('hoy', on);
    if (on && !hoyCargado) {
      hoyCargado = fetch('data/hoy.json').then((r) => r.json()).then((d) => { tinta.U.tHoy.value = dibujarHoy(d, app.escalaPlano); });
    }
    if (on) await hoyCargado;
    animar(tinta.U.uHoy, hoy ? 1 : 0, 0.6);
  }
  bHoy.onclick = () => ponerHoy(!hoy);

  // ------------------------------------------------------------ plano ⇄ ciudad
  const bPlano = $('#btn-plano');
  let acostada = false;
  function ponerPlano(on) {
    acostada = on; bPlano.classList.toggle('on', on);
    bPlano.querySelector('.rot').textContent = on ? t('Levantar la ciudad') : t('Ver el plano');
    document.body.classList.toggle('plano', on);
    if (app.modo() !== 'aereo') app.setMode('aereo');
    animar(tinta.U.uAcostar, on ? 1 : 0, 1.6);
    app.sombra(on ? 0 : 1);
    if (on) { const t = map.target; flyTo([t.x + 1, 1350, t.z + 260], [t.x, 0, t.z], 1.6); }
  }
  bPlano.onclick = () => ponerPlano(!acostada);

  // ------------------------------------------------------------ buscador
  // índice: los lugares, las calles (nombre colonial y de hoy) y las esquinas «X y Y»
  const entradas = [];
  const centro = (L) => L.pos || (L.rect ? [(L.rect[0] + L.rect[2]) / 2, (L.rect[1] + L.rect[3]) / 2] : L.poly ? L.poly.reduce((a, p) => [a[0] + p[0] / L.poly.length, a[1] + p[1] / L.poly.length], [0, 0]) : null);
  for (const L of [CIUDADELA, PUERTA, ...LUGARES]) {
    const c = L === CIUDADELA ? [W.ciudadela.cx, 0] : L === PUERTA ? [0, 0] : centro(L);
    if (!c) continue;
    entradas.push({ tipo: 'lugar', id: L.id, n: t(L.nombre), sub: t(L.fechas || ''), c, texto: norm(L.nombre + ' ' + t(L.nombre) + ' ' + (L.otrosNombres || []).join(' ')) });
  }
  // v53: también los lugares que no están en LUGARES (Teatro Solís, Palacio Salvo, Catedral y Cabildo de hoy, puerto…):
  // todo grupo con nombre que tenga cartel en el mapa
  { const ya = new Set(entradas.map((e) => e.id));
    for (const l of app.labels) {
      if (l.kind !== 'lugar' || ya.has(l.grupo)) continue; ya.add(l.grupo);
      const g = W.groups[l.grupo], I = g?.userData.info; if (!I?.nombre) continue;
      entradas.push({ tipo: 'lugar', id: l.grupo, n: t(I.nombre), sub: t(I.fechas || ''), c: [l.o.position.x, l.o.position.z], texto: norm(I.nombre + ' ' + t(I.nombre) + ' ' + (I.otrosNombres || []).join(' ')) });
    } }
  const calles = [];
  for (const t of CUADRICULA.transversales) {
    const x = CUADRICULA.xTransversal(t.i);
    calles.push({ eje: 'x', v: x, n: t.nombre, hoy: t.actual }); if (t.sur) calles.push({ eje: 'x', v: x, n: t.sur.nombre, hoy: t.sur.actual, sur: true });
  }
  for (const l of CUADRICULA.longitudinales) {
    const z = CUADRICULA.zLongitudinal(l.k);
    calles.push({ eje: 'z', v: z, n: l.nombre, hoy: l.actual }); if (l.oeste) calles.push({ eje: 'z', v: z, n: l.oeste.nombre, hoy: l.oeste.actual, oeste: true });
  }
  for (const c of calles) {
    const p = c.eje === 'x' ? [c.v, c.sur ? 100 : -150] : [c.oeste ? -800 : -420, c.v];
    entradas.push({ tipo: 'calle', n: `Calle ${c.n}`, sub: `${t('hoy')} ${c.hoy}`, c: p, texto: norm(c.n + ' ' + c.hoy) });
  }
  const calleDe = (q) => { const n = norm(q).replace(/^calle /, ''); return calles.find((c) => norm(c.n) === n || norm(c.hoy) === n) || calles.find((c) => norm(c.n).startsWith(n) || norm(c.hoy).startsWith(n)); };
  function buscar(q) {
    const n = norm(q); if (n.length < 2) return [];
    // «Sarandí y Treinta y Tres», «San Carlos esquina San Juan»
    const partes = q.split(/\s+(?:y|and|&|esq\.?|esquina|corner|e)\s+(?=[^y])/i);   // v54: también en inglés
    const res = (app.buscarDireccion?.(q) || []);   // «Sarandí 650»: abre «Tu esquina en 1810» (js/esquina.js)
    if (partes.length >= 2) {
      for (let k = 1; k < partes.length; k++) {
        const a = calleDe(partes.slice(0, k).join(' y ')), b = calleDe(partes.slice(k).join(' y '));
        if (a && b && a.eje !== b.eje) {
          const x = a.eje === 'x' ? a.v : b.v, z = a.eje === 'z' ? a.v : b.v;
          res.push({ tipo: 'esquina', n: t('{a} y {b}', { a: a.n, b: b.n }), sub: `${t('hoy')} ${t('{a} y {b}', { a: a.hoy, b: b.hoy })}`, c: [x, z] }); break;
        }
      }
    }
    const pal = n.split(' ');
    for (const e of entradas) {
      if (pal.every((p) => e.texto.includes(p))) res.push({ ...e, peso: e.texto.startsWith(n) ? 0 : 1 });
    }
    return res.sort((a, b) => (a.peso ?? -1) - (b.peso ?? -1)).slice(0, 8);
  }
  const caja = $('#buscar'), lista = $('#resultados');
  let res = [], sel = 0;
  function pintarLista() {
    lista.innerHTML = res.map((r, i) => `<li role="option" data-i="${i}" class="${i === sel ? 'sel' : ''}"><b>${esc(r.n)}</b><small>${esc(t(r.tipo))} · ${esc(r.sub)}</small></li>`).join('')
      || (caja.value.trim().length > 1 ? `<li class="vacio">${t('No está en el modelo. Probá con una calle, una esquina («Sarandí y Ituzaingó») o un lugar.')}</li>` : '');
    lista.hidden = !lista.innerHTML;
  }
  // v53: se llamaba `ir`, igual que la función del paseo más abajo; en el mismo ámbito ganaba la del paseo
  // y al elegir un resultado del buscador la cámara saltaba a una parada del paseo (o fallaba).
  function irResultado(r) {
    if (!r) return;
    if (r.dir) { caja.value = ''; res = []; pintarLista(); caja.blur(); app.verEsquina(r.dir); return; }
    caja.value = ''; res = []; pintarLista(); caja.blur();
    if (acostada) ponerPlano(false);
    if (app.modo() !== 'aereo') app.setMode('aereo');
    if (r.tipo === 'lugar' && app.irALugar(r.id)) return;   // v53: vuela al edificio, lo resalta y deja la ficha abierta
    const [x, z] = r.c, lejos = r.tipo === 'calle' ? 420 : 170;
    flyTo([x + lejos * 0.55, lejos * 0.75, z + lejos * 0.7], [x, 0, z], 1.6);
    if (r.tipo === 'lugar') { const L = W.groups[r.id]?.userData.info; if (L) setTimeout(() => showInfo(L), 900); }
    else toast(`${r.n} (${r.sub})`);
  }
  caja.addEventListener('input', () => { res = buscar(caja.value); sel = 0; pintarLista(); });
  caja.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); pintarLista(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); pintarLista(); e.preventDefault(); }
    if (e.key === 'Enter') irResultado(res[sel]);
    if (e.key === 'Escape') { caja.value = ''; res = []; pintarLista(); caja.blur(); }
  });
  lista.addEventListener('pointerdown', (e) => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); irResultado(res[+li.dataset.i]); } });
  caja.addEventListener('blur', () => setTimeout(() => { lista.hidden = true; }, 150));
  caja.addEventListener('focus', () => pintarLista());
  addEventListener('keydown', (e) => { if (e.key === '/' && document.activeElement !== caja && app.modo() === 'aereo') { caja.focus(); e.preventDefault(); } });

  // ------------------------------------------------------------ dónde estás
  const donde = $('#donde');
  let ultimoDonde = '';
  function dondeEstas() {
    const p = app.modo() === 'caminar' ? app.player.pos : map.target;
    const x = p.x, z = p.z;
    if (Math.abs(x - W.ciudadela.cx) < CIUDADELA.ladoExterior / 2 && Math.abs(z) < CIUDADELA.ladoExterior / 2) return `<b>${t(W.groups.ciudadela.visible ? 'Dentro de la Ciudadela' : 'Donde estaba la Ciudadela')}</b>`;   // (demolida en 1877)
    if (!app.dentro([x, z])) {
      const d = Math.hypot(x - W.ciudadela.cx, z);
      return d < 260 && W.groups.ciudadela.visible ? t('Junto a la Ciudadela, fuera de la muralla') : t('Extramuros');
    }
    // la calle más cercana y entre qué calles
    let mejor = null;
    for (const c of calles) {
      if (c.sur !== undefined || c.oeste !== undefined) continue;
      const d = Math.abs((c.eje === 'x' ? x : z) - c.v);
      if (!mejor || d < mejor.d) mejor = { ...c, d };
    }
    const nombreEn = (c) => {
      if (c.eje === 'x') { const t = CUADRICULA.transversales.find((t) => t.nombre === c.n); return t.sur && z > t.sur.desdeZ ? { n: t.sur.nombre, hoy: t.sur.actual } : c; }
      const l = CUADRICULA.longitudinales.find((l) => l.nombre === c.n); return l.oeste && x < l.oeste.desdeX ? { n: l.oeste.nombre, hoy: l.oeste.actual } : c;
    };
    const otras = calles.filter((c) => c.eje !== mejor.eje && c.sur === undefined && c.oeste === undefined).map((c) => ({ ...c, s: (c.eje === 'x' ? x : z) - c.v })).sort((a, b) => Math.abs(a.s) - Math.abs(b.s));
    const a = otras.find((c) => c.s >= 0), b = otras.find((c) => c.s < 0);
    const m = nombreEn(mejor);
    if (mejor.d > 25) return t('Dentro de la manzana, cerca de {n} (hoy {hoy})', { n: m.n, hoy: m.hoy });
    const ent = a && b ? ' ' + t('entre {a} y {b}', { a: nombreEn(a).n, b: nombreEn(b).n }) : '';
    return `<b>Calle ${m.n}</b> <span>${t('hoy')} ${m.hoy}</span>${ent ? `<i>${ent}</i>` : ''}`;
  }
  app.animators.push(() => {
    if ((app.cuadro = (app.cuadro || 0) + 1) % 15) return;
    const t = dondeEstas();
    if (t !== ultimoDonde) { ultimoDonde = t; donde.innerHTML = t; }
  });

  // ------------------------------------------------------------ línea de tiempo
  const LT = LINEA_DE_TIEMPO;
  const rango = $('#anio'), rotulo = $('#anio-rotulo'), pie = $('#tiempo-pie');
  rango.min = LT.desde; rango.max = LT.hasta; rango.value = LT.inicial;
  // (cada hito es una rayita; el año se escribe sólo si no se pisa con el anterior)
  let ultimoX = -1;
  $('#tiempo-marcas').innerHTML = LT.hitos.map((h) => {
    const x = ((h.anio - LT.desde) / (LT.hasta - LT.desde)) * 100, ve = x - ultimoX > 9 || h.anio === LT.inicial; if (ve) ultimoX = x;
    return `<button data-a="${h.anio}" class="${ve ? '' : 'sin'}" style="left:${x}%" title="${h.anio}: ${esc(t(h.texto))}" aria-label="${h.anio}">${h.anio}</button>`;
  }).join('');
  $('#tiempo-marcas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { rango.value = b.dataset.a; pedirAnio(+b.dataset.a, true); } });
  // Una sola onda por movimiento (Gus, 29/12/2026): mientras se arrastra la barra cambian el año y el hito escritos, y la ciudad
  // cambia al soltar. Con las flechas del teclado, cuando se deja de apretar. Si todavía corre la onda anterior, la nueva la espera.
  let pedido = null, quieta = 0;
  const pintarHito = (a) => {
    const h = [...LT.hitos].reverse().find((h) => h.anio <= a);
    pie.innerHTML = h ? `<b>${h.anio}</b> ${esc(t(h.texto))}` : ''; pie.title = h ? `${h.anio}: ${t(h.texto)}` : '';
    return h;
  };
  function pedirAnio(a, contar = false) {
    rotulo.textContent = a;
    if (app.ondaLibre()) ponerAnio(a, contar); else pedido = [a, contar];
  }
  app.animators.push(() => { if (pedido && app.ondaLibre()) ponerAnio(...pedido); });
  function ponerAnio(a, contar = false) {
    pedido = null; clearTimeout(quieta);
    rotulo.textContent = a;
    const fuera = [], salen = [], entran = [];
    for (const [id, g] of Object.entries(W.groups)) {
      const an = g.userData.info?.anios; if (!an) continue;
      // anios: [desde, hasta] o una lista de tramos [[desde, hasta], …] (la Puerta se fue y volvió)
      const tramos = Array.isArray(an[0]) ? an : [an];
      const esta = tramos.some((t) => (t[0] == null || a >= t[0]) && (t[1] == null || a < t[1]));
      if (g.visible !== esta) (esta ? entran : salen).push(g);
      g.visible = esta; if (!esta) fuera.push(t(g.userData.info.nombre));
    }
    for (const l of app.labels) if (l.grupo) l.oculto = !W.groups[l.grupo].visible;
    // v0.13 (Gus: «en años lo que dice ocultarlo, poner un ver eventos y abre en otro popup»): en el panel queda
    // sólo una línea; el hito entero, la lista de hitos y lo que no estaba se leen en la ventana de «Ver eventos»
    const h = pintarHito(a);
    estadoAnio = { a, h, fuera };
    if (contar && fuera.length) toast(`${a}: ${fuera.length} ${fuera.length === 1 ? t('lugar no estaba') : t('lugares no estaban')}.`);
    app.alCambiarAnio?.(a, { salen, entran });
    pedirDibujo();
  }
  let estadoAnio = null;
  function verEventos() {
    const { a, h, fuera } = estadoAnio;
    $('#modal-cuerpo').innerHTML = `<h2>${a}</h2>${h ? `<p><b>${h.anio}.</b> ${esc(t(h.texto))}</p>` : ''}`
      + (fuera.length ? `<h3>${a < LT.inicial ? t('Todavía no estaban') : t('No estaban (todavía o ya no)')}</h3><p>${esc(fuera.join(', '))}.</p>` : '')
      + `<h3>${t('Los hitos')}</h3><ul class="hitos">${LT.hitos.map((x) => `<li><button type="button" data-a="${x.anio}" class="${x === h ? 'actual' : ''}"><b>${x.anio}</b> ${esc(t(x.texto))}</button></li>`).join('')}</ul>`;
    $('#modal').classList.add('abierto');
  }
  $('#ver-eventos').onclick = verEventos;
  $('#modal-cuerpo').addEventListener('click', (e) => { const b = e.target.closest('.hitos button'); if (!b) return; rango.value = b.dataset.a; pedirAnio(+b.dataset.a, true); $('#modal').classList.remove('abierto'); });
  rango.addEventListener('input', () => { clearTimeout(quieta); pedido = null; rotulo.textContent = rango.value; pintarHito(+rango.value); });
  rango.addEventListener('change', () => { clearTimeout(quieta); quieta = setTimeout(() => pedirAnio(+rango.value), 220); });
  rango.addEventListener('keydown', (e) => e.stopPropagation());
  ponerAnio(LT.inicial);
  // v53: el buscador lleva a un lugar que en el año elegido no existía: se prende la línea de tiempo en un año en que sí
  app.irAlAnio = (a) => {
    a = Math.max(LT.desde, Math.min(LT.hasta, a));
    if (!document.body.classList.contains('con-tiempo')) { document.body.classList.add('con-tiempo'); $('#btn-tiempo').classList.add('on'); }
    rango.value = a; ponerAnio(a); toast(t('La línea de tiempo pasa a {a}, cuando ese lugar ya existía.', { a }));
  };
  $('#btn-tiempo').onclick = () => { const on = document.body.classList.toggle('con-tiempo'); $('#btn-tiempo').classList.toggle('on', on); if (!on) { rango.value = LT.inicial; ponerAnio(LT.inicial); } };

  // ------------------------------------------------------------ el paseo (v0.6)
  // Como un bus turístico: vuela de un lugar importante al siguiente, da una vuelta lenta
  // alrededor y sigue. Las paradas están en PASEO (js/data.js); el texto de cada parada es
  // la descripción del lugar (la misma de su ficha), recortada.
  const panel = $('#paseo');
  const porId = Object.fromEntries([CIUDADELA, PUERTA, ...LUGARES].map((L) => [L.id, L]));
  const PZ = { on: false, i: 0, pausa: false, fase: 'vuelo', t: 0 };
  const DEMORA = 11; // segundos dando la vuelta en cada parada
  const recorte = (txt = '') => {
    const limpio = txt.replace(/\s*\((?:S\d+[^)]*)\)/g, '').replace(/\s+/g, ' ').trim();
    const frases = limpio.match(/[^.]+[.]+(\s|$)/g) || [limpio];
    let out = ''; for (const f of frases) { if (out && (out + f).length > 260) break; out += f; }
    return out.trim();
  };
  const paradas = PASEO.paradas.filter((P) => P.id === 'ciudad' || porId[P.id]);
  function camaraDe(P) {
    if (P.id === 'puerta') { const [px, py, pz] = app.puertaAhora(P.p), [tx, , tz] = app.puertaAhora([P.t[0], 0, P.t[1]]); return { p: [px, py, pz], t: [tx, P.ty ?? 0, tz] }; }   // (desde 1959, en su lugar de hoy)
    const [x, z] = P.t, a = THREE.MathUtils.degToRad(P.az ?? 210), d = P.dist ?? 120;
    return { p: P.p || [x + Math.sin(a) * d, P.alto ?? 70, z + Math.cos(a) * d], t: [x, P.ty ?? 0, z] };
  }
  function mostrar() {
    const P = paradas[PZ.i], L = porId[P.id];
    const nombre = t(P.nombre || L?.nombre || 'Montevideo');
    const texto = P.texto ? t(P.texto) : recorte(t(L?.descripcion));
    const visible = !L || W.groups[L.id]?.visible !== false;
    panel.innerHTML = `<p class="ronda">${t('Parada {i} de {n}', { i: PZ.i + 1, n: paradas.length })}${L?.fechas ? ' · ' + esc(t(L.fechas).split(/[.;]/)[0]) : ''}</p>
      <h3>${esc(nombre)}</h3><p class="texto">${esc(texto)}${visible ? '' : ` <i>${t('(No existía en el año elegido en la línea de tiempo.)')}</i>`}</p>
      <div class="ctl"><button id="pz-ant" aria-label="${t('Parada anterior')}" title="${t('Anterior')}">‹</button><button id="pz-pausa" aria-label="${PZ.pausa ? t('Seguir') : t('Pausa')}">${PZ.pausa ? '▶ ' + t('Seguir') : '❚❚ ' + t('Pausa')}</button><button id="pz-sig" aria-label="${t('Parada siguiente')}" title="${t('Siguiente')}">›</button>${L ? `<button id="pz-ficha">${t('Ficha')}</button>` : ''}<button id="pz-salir">${t('Bajar')}</button></div>
      <div class="barra"><i style="width:${PZ.fase === 'vuelta' ? Math.round(100 * PZ.t / DEMORA) : 0}%"></i></div>`;
    $('#pz-ant').onclick = () => ir(PZ.i - 1);
    $('#pz-sig').onclick = () => ir(PZ.i + 1);
    $('#pz-pausa').onclick = () => { PZ.pausa = !PZ.pausa; mostrar(); };
    $('#pz-salir').onclick = salir;
    if (L) $('#pz-ficha').onclick = () => { PZ.pausa = true; mostrar(); showInfo(W.groups[L.id]?.userData.info || L); };
  }
  function ir(i) {
    PZ.i = (i + paradas.length) % paradas.length;
    const P = paradas[PZ.i], c = camaraDe(P);
    const dist = camera.position.distanceTo(new THREE.Vector3(...c.p));
    flyTo(c.p, c.t, THREE.MathUtils.clamp(dist / 160, 2.2, 6));
    PZ.fase = 'vuelo'; PZ.t = 0; mostrar();
  }
  function empezar() {
    if (app.modo() !== 'aereo') app.setMode('aereo');
    if (acostada) ponerPlano(false);
    PZ.on = true; PZ.pausa = false;
    document.body.classList.add('paseo'); $('#btn-paseo').classList.add('on');
    panel.hidden = false; ir(0);
  }
  function salir() {
    PZ.on = false; panel.hidden = true;
    document.body.classList.remove('paseo'); $('#btn-paseo').classList.remove('on');
  }
  app.animators.push((dt) => {
    if (!PZ.on || PZ.pausa) return;
    if (PZ.fase === 'vuelo') { if (!app.volando()) { PZ.fase = 'vuelta'; PZ.t = 0; } return; }
    // la vuelta: la cámara gira despacio alrededor del lugar
    PZ.t += dt;
    const v = camera.position.clone().sub(map.target);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.07);
    camera.position.copy(map.target).add(v);
    const barra = panel.querySelector('.barra i'); if (barra) barra.style.width = Math.round(100 * PZ.t / DEMORA) + '%';
    if (PZ.t >= DEMORA) ir(PZ.i + 1);
  });
  // si la persona toma el control (arrastra, rueda), el paseo se pausa
  for (const ev of ['pointerdown', 'wheel']) app.lienzo.addEventListener(ev, () => { if (PZ.on && !PZ.pausa) { PZ.pausa = true; mostrar(); } }, { passive: true });
  $('#btn-paseo').onclick = () => (PZ.on ? salir() : empezar());
  const ocupadoAntes = app.ocupado;
  app.ocupado = () => ocupadoAntes() || (PZ.on && !PZ.pausa);
  app.alTocar = () => false;

  // ------------------------------------------------------------ atajos
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey) return;
    if (e.code === 'KeyH') ponerHoy(!hoy);
    if (e.code === 'KeyK') ponerColor(!color);
    if (e.code === 'KeyP' && app.modo() === 'aereo') ponerPlano(!acostada);
  });

  // dónde está el centro de la vista, en latitud y longitud (para el pie de «Fuentes»)
  app.latLonVista = () => aLatLon(map.target.x, map.target.z);
  return { ponerColor, ponerHoy, ponerPlano, ponerAnio, paseo: PZ };
}
