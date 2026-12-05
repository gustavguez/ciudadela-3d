// =====================================================================
//  SEO (5/12/2026): arma en/index.html, la portada en inglés, a partir de index.html.
//  Correr después de cada cambio en index.html o en las traducciones:   node tools/seo/en.mjs
//
//  Es la misma página con <base href="/"> (los archivos se cargan de la raíz), <html lang="en">, canonical y
//  og:url en /en/, y los textos estáticos ya en inglés (título, descripción, Open Graph, botones), sacados del
//  diccionario de js/i18n_en.js. Así un buscador ve la versión en inglés aunque no ejecute el JavaScript.
//  Si un texto de la cabecera no tiene traducción, se corta con error: no se publica una mezcla.
// =====================================================================
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITIO = 'https://ciudadela.gustavguez.com';
const { EN } = await import(pathToFileURL(join(RAIZ, 'js/i18n_en.js')).href);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const des = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const tr = (s, obligatorio) => {
  const k = des(s).trim(); const en = EN[k];
  if (en == null && obligatorio) throw new Error('falta la traducción de: ' + k);
  return en == null ? s : s.replace(s.trim(), esc(en));
};

let h = readFileSync(join(RAIZ, 'index.html'), 'utf8');
const una = (de, a) => { if (!h.includes(de)) throw new Error('no está en index.html: ' + de); h = h.replace(de, a); };

una('<html lang="es">', '<html lang="en">\n<!-- GENERADO por tools/seo/en.mjs desde index.html: no editar a mano -->');
una('<meta charset="utf-8">', '<meta charset="utf-8">\n  <base href="/">');
h = h.replace(/<title>([^<]*)<\/title>/, (m, s) => `<title>${tr(s, true)}</title>`);
// metas con texto: descripción, Open Graph y Twitter
h = h.replace(/(<meta (?:name|property)="(?:description|og:title|og:description|og:image:alt|twitter:title|twitter:description)" content=")([^"]*)(")/g,
  (m, a, s, b) => a + tr(s, true) + b);
una(`<link rel="canonical" href="${SITIO}/">`, `<link rel="canonical" href="${SITIO}/en/">`);
una(`<meta property="og:url" content="${SITIO}/">`, `<meta property="og:url" content="${SITIO}/en/">`);
una('<meta property="og:locale" content="es_UY">\n  <meta property="og:locale:alternate" content="en_US">',
  '<meta property="og:locale" content="en_US">\n  <meta property="og:locale:alternate" content="es_UY">');
una(`href="${SITIO}/acerca/">`, `href="${SITIO}/en/about/">`);
// datos estructurados: la misma obra, con la dirección y la descripción en inglés
h = h.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (m, a, json, b) => {
  const d = JSON.parse(json); const app = d['@graph'].find((x) => x['@type'] === 'WebApplication');
  app['@id'] = `${SITIO}/en/#mapa`; app.url = `${SITIO}/en/`;
  app.name = EN[app.name] ?? app.name; app.description = EN[app.description] ?? app.description;
  app.operatingSystem = 'Any (web browser with WebGL)';
  app.keywords = 'colonial Montevideo, Ciudadela de Montevideo, walled Montevideo, Montevideo walls, Ciudad Vieja, history of Montevideo, 1810, 3D map, historical reconstruction';
  return `${a}\n  ${JSON.stringify(d, null, 2).replace(/\n/g, '\n  ')}\n  ${b}`;
});
// el cuerpo: textos y atributos que se leen (lo mismo que hace traducirDOM en js/i18n.js al cargar)
const i = h.indexOf('<body');
let cuerpo = h.slice(i);
cuerpo = cuerpo.replace(/<script[\s\S]*?<\/script>|>([^<>]+)</g, (m, s) => (s == null || !s.trim() ? m : `>${tr(s)}<`));
cuerpo = cuerpo.replace(/ (title|placeholder|aria-label|alt)="([^"]*)"/g, (m, a, s) => ` ${a}="${tr(s)}"`);
h = h.slice(0, i) + cuerpo;

mkdirSync(join(RAIZ, 'en'), { recursive: true });
writeFileSync(join(RAIZ, 'en/index.html'), h);
console.log('en/index.html listo');
