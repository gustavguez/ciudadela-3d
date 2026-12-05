// =====================================================================
//  Idiomas (v54, Gus: «comienza a traducirlo a inglés, ojo con los nombres históricos, y poné en la
//  bienvenida y en la UI un switch a inglés»).
// ---------------------------------------------------------------------
//  El texto se sigue escribiendo en español en el código y en js/data.js. En inglés, t(texto) busca ese
//  MISMO texto en el diccionario de js/i18n_en.js y devuelve la traducción; si no la encuentra, devuelve el
//  español. Así, si alguien corrige un dato en español, la traducción vieja deja de calzar y se ve el texto
//  corregido en español hasta que se traduzca otra vez: nunca queda en pantalla un dato viejo en inglés.
//  Lo que falta traducir se junta en window.__faltaTraducir (para revisar desde la consola).
//
//  Nombres históricos: los nombres propios de lugares, edificios, calles y personas NO se traducen
//  (Ciudadela, Cabildo, Plaza Matriz, Las Bóvedas, Calle de San Carlos…). Ver «Idiomas» en CLAUDE.md.
//
//  Elegir el idioma: ?lang=en o ?lang=es en la dirección; si no, el que se eligió la última vez (guardado
//  en el navegador); si no, español. Cambiar de idioma recarga la
//  página (la escena se arma con los textos ya puestos); desde la interfaz se salta la bienvenida.
// =====================================================================
import { EN, SIN_TRADUCIR } from './i18n_en.js';

const CLAVE = 'ciudadela-idioma';
const leer = (s, k) => { try { return s.getItem(k); } catch { return null; } };
const escribir = (s, k, v) => { try { v == null ? s.removeItem(k) : s.setItem(k, v); } catch { /* sin almacenamiento */ } };

const valido = (l) => ['es', 'en'].includes(l);
const pedido = new URLSearchParams(location.search).get('lang');
const guardado = leer(localStorage, CLAVE);
// SEO (5/12/2026): en el sitio publicado cada idioma tiene su dirección (/ en español, /en/ en inglés) para que
// los buscadores indexen las dos. index.html las anuncia con <link rel="alternate" hreflang>; si apuntan a este
// mismo origen, el idioma lo da la página (<html lang>) y cambiar de idioma lleva a la otra dirección. En el
// artifact y en las vistas previas de Netlify (otro origen) todo sigue como antes, con ?lang=.
const ALTERNAS = Object.fromEntries([...document.querySelectorAll('link[rel="alternate"][hreflang]')]
  .filter((l) => valido(l.hreflang) && new URL(l.href).origin === location.origin).map((l) => [l.hreflang, l.href]));
const DE_LA_PAGINA = ALTERNAS.es && ALTERNAS.en && valido(document.documentElement.lang) ? document.documentElement.lang : null;
// quien eligió inglés y entra por la dirección en español va a /en/ (sólo en la portada en español, sin ?lang)
if (DE_LA_PAGINA === 'es' && !valido(pedido) && guardado === 'en') location.replace(ALTERNAS.en + location.hash);
// sin elección previa, español (el sitio es en español; el inglés se elige con el selector, con /en/ o con ?lang=en)
export const IDIOMA = valido(pedido) ? pedido : DE_LA_PAGINA ?? (valido(guardado) ? guardado : 'es');
export const EN_INGLES = IDIOMA === 'en';

const falta = (window.__faltaTraducir = new Set());
const YA_EN_INGLES = new Set(Object.values(EN));   // (un texto que ya pasó por t() no cuenta como faltante)
const espacios = (s) => String(s).replace(/\s+/g, ' ').trim();

// t('Encontraste a {n}.', { n: 'Artigas' })
export function t(texto, vars) {
  if (texto == null || texto === '') return texto;
  let s = String(texto);
  if (EN_INGLES) {
    const en = EN[s] ?? EN[espacios(s)];
    if (en != null) s = en; else if (!SIN_TRADUCIR.has(s) && !YA_EN_INGLES.has(s) && /[a-záéíóúñ]{3}/i.test(s)) falta.add(s);
  }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
}

// Traduce lo escrito a mano en index.html: textos y los atributos que se leen (title, placeholder, aria-label, alt).
export function traducirDOM(raiz = document.body) {
  document.documentElement.lang = IDIOMA;
  if (!EN_INGLES) return;
  document.title = t(document.title);
  const desc = document.querySelector('meta[name="description"]'); if (desc) desc.content = t(desc.content);
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const s = n.nodeValue.trim(); if (!s || n.parentElement?.closest('script, style, noscript')) continue;
    const en = t(s); if (en !== s) n.nodeValue = n.nodeValue.replace(s, en);
  }
  for (const el of raiz.querySelectorAll('[title], [placeholder], [aria-label], [alt]'))
    for (const a of ['title', 'placeholder', 'aria-label', 'alt']) if (el.hasAttribute(a)) el.setAttribute(a, t(el.getAttribute(a)));
}

// El selector de idioma. `completo`: con las palabras enteras (bienvenida); si no, ES / EN (cartela).
export function selectorIdioma({ completo = false, enBienvenida = false } = {}) {
  const op = [['es', completo ? 'Español' : 'ES'], ['en', completo ? 'English' : 'EN']];
  return `<div class="idioma${completo ? ' completo' : ''}" role="group" aria-label="Idioma / Language">${op.map(([l, r]) =>
    `<button type="button" data-lang="${l}" lang="${l}" aria-pressed="${l === IDIOMA}"${l === IDIOMA ? ' class="on"' : ''}${enBienvenida ? ' data-bienvenida="1"' : ''}>${r}</button>`).join('')}</div>`;
}

export function cambiarIdioma(l, { saltarBienvenida = true } = {}) {
  if (l === IDIOMA) return;
  escribir(localStorage, CLAVE, l);
  if (saltarBienvenida) escribir(sessionStorage, 'ciudadela-sin-bienvenida', '1');
  // el idioma también va en la dirección: sirve aunque el navegador no deje guardar nada, y el link compartido lo conserva
  if (DE_LA_PAGINA) { location.replace(ALTERNAS[l]); return; }   // sitio publicado: la dirección de cada idioma
  const u = new URL(location.href); u.searchParams.set('lang', l);
  location.replace(u.href);
}
// la bienvenida se salta una sola vez, después de cambiar el idioma desde la interfaz
export function saltarBienvenidaUnaVez() {
  const s = leer(sessionStorage, 'ciudadela-sin-bienvenida') === '1';
  escribir(sessionStorage, 'ciudadela-sin-bienvenida', null);
  return s;
}

// cualquier botón [data-lang] de la página cambia el idioma
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('.idioma button[data-lang]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  cambiarIdioma(b.dataset.lang, { saltarBienvenida: !b.dataset.bienvenida });
});
