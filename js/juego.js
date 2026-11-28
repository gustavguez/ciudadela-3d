// =====================================================================
//  Modo juego: «Misiones» (v0.9, pedido de Gus)
// ---------------------------------------------------------------------
//  Una lista de misiones que se van cumpliendo mientras se camina: encontrar
//  a los personajes escondidos (con una pista: la calle colonial de su
//  puerta), disparar un cañón, remar hasta un barco, llegar a lugares.
//  Es un JUEGO: dónde se esconde cada personaje es al azar y cambia cada vez;
//  las fichas de los personajes y los nombres de las calles sí son datos.
// =====================================================================
import { CUADRICULA, LUGARES } from './data.js';
import { t } from './i18n.js';

// La calle de la puerta y sus dos esquinas, con los nombres de 1810 (y el de hoy entre paréntesis).
export function calleDe(a) {
  const [x, z] = a.centro, [nx, nz] = a.n;
  const L = CUADRICULA.longitudinales, T = CUADRICULA.transversales;
  const nomL = (l) => (l.oeste && x < l.oeste.desdeX ? l.oeste : l);
  const nomT = (t) => (t.sur && z > t.sur.desdeZ ? t.sur : t);
  const hoy = (o) => (o.actual ? ` (${t('hoy')} ${o.actual})` : '');
  if (Math.abs(nz) >= Math.abs(nx)) {
    // la puerta mira a una calle longitudinal (z fija): la más cercana del lado al que mira
    const calle = [...L].sort((p, q) => Math.abs(CUADRICULA.zLongitudinal(p.k) - z) - Math.abs(CUADRICULA.zLongitudinal(q.k) - z))[0];
    const xs = T.map((t) => [t, CUADRICULA.xTransversal(t.i)]);
    const este = xs.filter(([, xt]) => xt > x).sort((p, q) => p[1] - q[1])[0], oeste = xs.filter(([, xt]) => xt < x).sort((p, q) => q[1] - p[1])[0];
    const c = nomL(calle);
    return `Calle de ${c.nombre}${hoy(c)}${este && oeste ? ', ' + t('entre {a} y {b}', { a: nomT(este[0]).nombre, b: nomT(oeste[0]).nombre }) : ''}`;
  }
  const calle = [...T].sort((p, q) => Math.abs(CUADRICULA.xTransversal(p.i) - x) - Math.abs(CUADRICULA.xTransversal(q.i) - x))[0];
  const zs = L.map((l) => [l, CUADRICULA.zLongitudinal(l.k)]);
  const norte = zs.filter(([, zl]) => zl < z).sort((p, q) => q[1] - p[1])[0], sur = zs.filter(([, zl]) => zl > z).sort((p, q) => p[1] - q[1])[0];
  const c = nomT(calle);
  return `Calle de ${c.nombre}${hoy(c)}${norte && sur ? ', ' + t('entre {a} y {b}', { a: nomL(norte[0]).nombre, b: nomL(sur[0]).nombre }) : ''}`;
}

export function crearJuego({ W, escondidos, toast, player, anioActual, modo, caminar }) {
  const plaza = LUGARES.find((L) => L.id === 'plaza_matriz'), cabildo = LUGARES.find((L) => L.id === 'cabildo');
  const enRect = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];
  const M = [
    ...escondidos.map((a) => ({ id: 'p_' + a.personaje.id, grupo: 'Personajes escondidos', titulo: t('Encontrar a {n}', { n: a.personaje.nombre }), pista: t('Pista: está detrás de una puerta de la {calle}. Abrí las puertas de esa cuadra.', { calle: calleDe(a) }) })),
    { id: 'plaza', grupo: 'Recorrido', titulo: 'Llegar a pie a la Plaza Matriz', pista: 'Entre las calles de San Fernando, San Juan, San Gabriel y San Carlos.', lugar: (x, z) => plaza && enRect(plaza.rect, x, z) },
    { id: 'cabildo', grupo: 'Recorrido', titulo: 'Llegar al Cabildo', pista: 'Frente a la Plaza Matriz, del otro lado de la Calle de San Fernando. En 1810 todavía estaba en obra.', lugar: (x, z) => cabildo && Math.hypot(x - cabildo.pos[0], z - cabildo.pos[1]) < 28 },
    { id: 'ciudadela', grupo: 'Recorrido', titulo: 'Entrar a la Ciudadela', pista: 'Por su puerta, del lado de la ciudad, cruzando el puente sobre el foso.', lugar: (x, z) => W.ciudadela && Math.hypot(x - (W.ciudadela.cx ?? 70), z) < 45 && player.pos.y > -1 },
    { id: 'canon', grupo: 'Acción', titulo: 'Disparar un cañón', pista: 'Hay cañones en la Ciudadela y en las baterías: acercate a uno y apretá E.' },
    { id: 'puertas', grupo: 'Acción', titulo: 'Abrir 10 puertas o postigos', pista: 'Cualquier puerta o ventana de las casas.', meta: 10 },
    { id: 'bote', grupo: 'Al agua', titulo: 'Tomar el bote del Muelle Viejo', pista: 'El muelle sale hacia la bahía entre las calles de San Felipe (hoy Misiones) y San Joaquín (hoy Treinta y Tres). El bote está atado en la punta.' },
    { id: 'barco', grupo: 'Al agua', titulo: 'Remar hasta un barco y subir a bordo', pista: 'Los barcos están fondeados en la bahía, al norte del muelle.' },
  ];
  const hecho = new Set(), cuenta = { puertas: 0 };
  let activo = false;

  // panel
  const P = document.createElement('div'); P.id = 'misiones'; P.className = 'panel'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', t('Misiones'));
  document.body.appendChild(P);
  function pintar() {
    const total = M.length, n = M.filter((m) => hecho.has(m.id)).length;
    let html = `<header><b>${t('Misiones')}</b> <span>${t('{n} de {total}', { n, total })}</span><button type="button" class="cerrar" aria-label="${t('Cerrar')}">×</button></header>`;
    html += `<p class="nota">${t('Jugá en 1810: ese año andaban todos por Montevideo. Dónde se esconde cada personaje es al azar y cambia cada vez que se abre el visor; sus fichas son datos verificados.')}</p>`;
    let g = '';
    for (const m of M) {
      if (m.grupo !== g) { g = m.grupo; html += `<h4>${t(g)}</h4>`; }
      const ok = hecho.has(m.id), extra = m.meta ? ` (${Math.min(cuenta[m.id] || 0, m.meta)}/${m.meta})` : '';
      html += `<div class="mision${ok ? ' ok' : ''}"><span class="marca">${ok ? '✓' : '○'}</span><div>${t(m.titulo)}${extra}${ok ? '' : `<small>${t(m.pista)}</small>`}</div></div>`;
    }
    if (n === total) html += `<p class="fin">${t('¡Cumpliste todas las misiones!')}</p>`;
    if (modo() !== 'caminar') html += `<button type="button" class="empezar">${t('Caminar para jugar')}</button>`;
    P.innerHTML = html;
    P.querySelector('.cerrar').onclick = () => abrir(false);
    const e = P.querySelector('.empezar'); if (e) e.onclick = () => { caminar(); pintar(); };
  }
  function abrir(on = !P.classList.contains('abierto')) { P.classList.toggle('abierto', on); if (on) { activo = true; pintar(); } document.querySelector('#btn-misiones')?.classList.toggle('on', on); }
  function cumplir(id) {
    if (hecho.has(id)) return;
    const m = M.find((q) => q.id === id); if (!m) return;
    hecho.add(id); activo = true;
    const n = hecho.size;
    toast(n === M.length ? t('Misión cumplida: {m}. ¡Completaste las {total}!', { m: t(m.titulo), total: M.length }) : t('Misión cumplida: {m} ({n} de {total}).', { m: t(m.titulo), n, total: M.length }));
    if (P.classList.contains('abierto')) pintar();
  }
  function evento(tipo, dato) {
    if (tipo === 'encontrado') cumplir('p_' + dato);
    else if (tipo === 'puerta') { if (dato?.abierta) { cuenta.puertas++; if (cuenta.puertas >= 10) cumplir('puertas'); else if (P.classList.contains('abierto')) pintar(); } }
    else cumplir(tipo);
  }
  let reloj = 0;
  function tick(dt) {
    if (modo() !== 'caminar') return;
    reloj += dt; if (reloj < 0.5) return; reloj = 0;
    for (const m of M) if (m.lugar && !hecho.has(m.id) && m.lugar(player.pos.x, player.pos.z)) cumplir(m.id);
  }
  return { evento, tick, abrir, pintar, misiones: M, hecho, get activo() { return activo; } };
}
