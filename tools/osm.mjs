// Edificios de hoy (OpenStreetMap, © colaboradores de OSM, licencia ODbL) -> metros del modelo.
//   node tools/osm.mjs [edificios.json] [partes-y-costa.json]   → data/osm2026.json
// El segundo archivo (opcional) trae las partes de edificio (building:part: la torre del Palacio Salvo, por
// ejemplo) y la costa de hoy (natural=coastline), que da la tierra ganada al río después de 1810.
// El archivo de entrada es la respuesta de Overpass («out geom») que Gus bajó el 25/11/2026 con
//   [out:json];(way["building"](-34.9152,-56.2170,-34.8992,-56.1951);relation["building"](...););out geom;
// y que se guarda tal cual en data/fuentes/osm_edificios_2026-11-25.json.
// Alturas: se usa «height» si está; si no, «building:levels» × 3,2 m (+ «roof:levels» × 2,5);
// si no hay ninguno de los dos, la altura queda null y el visor usa una por defecto que SE MARCA
// como supuesta en la ficha. Nada se inventa en el archivo.
import fs from 'node:fs';
import { aModelo } from '../js/geo.js';

const entrada = process.argv[2] || new URL('../data/fuentes/osm_edificios_2026-11-25.json', import.meta.url);
const d = JSON.parse(fs.readFileSync(entrada, 'utf8'));
const r1 = (v) => Math.round(v * 10) / 10;
const anillo = (geom) => geom.filter(Boolean).map((g) => aModelo(g.lat, g.lon).map(r1));

function area(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; }
  return a / 2;
}
// une tramos abiertos de una relación en anillos cerrados
function unir(tramos) {
  const out = []; const t = tramos.map((s) => s.slice());
  while (t.length) {
    let cur = t.shift();
    let cambio = true;
    while (cambio && !(cur.length > 3 && cur[0][0] === cur.at(-1)[0] && cur[0][1] === cur.at(-1)[1])) {
      cambio = false;
      for (let i = 0; i < t.length; i++) {
        const s = t[i], a = cur.at(-1), b = cur[0];
        const eq = (p, q) => p[0] === q[0] && p[1] === q[1];
        if (eq(a, s[0])) cur = cur.concat(s.slice(1));
        else if (eq(a, s.at(-1))) cur = cur.concat(s.slice(0, -1).reverse());
        else if (eq(b, s.at(-1))) cur = s.concat(cur.slice(1));
        else if (eq(b, s[0])) cur = s.slice().reverse().concat(cur.slice(1));
        else continue;
        t.splice(i, 1); cambio = true; break;
      }
    }
    out.push(cur);
  }
  return out;
}

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const edif = [];
for (const e of d.elements) {
  const tg = e.tags || {};
  let exteriores = [], interiores = [];
  if (e.type === 'way' && e.geometry) exteriores = [anillo(e.geometry)];
  else if (e.type === 'relation' && e.members) {
    const out = [], inn = [];
    for (const m of e.members) {
      if (m.type !== 'way' || !m.geometry) continue;
      (m.role === 'inner' ? inn : out).push(anillo(m.geometry));
    }
    exteriores = unir(out); interiores = unir(inn);
  }
  const lv = num(tg['building:levels']), rl = num(tg['roof:levels']), h = num(tg.height);
  const minLv = num(tg['building:min_level']), minH = num(tg.min_height);
  let alto = h ?? (lv != null ? lv * 3.2 + (rl ?? 0) * 2.5 : null);
  let base = minH ?? (minLv != null ? minLv * 3.2 : 0);
  for (const p of exteriores) {
    if (p.length > 1 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]) p.pop();
    if (p.length < 3 || Math.abs(area(p)) < 4) continue;
    const huecos = interiores.map((q) => { if (q.length > 1 && q[0][0] === q.at(-1)[0] && q[0][1] === q.at(-1)[1]) q.pop(); return q; })
      .filter((q) => q.length >= 3);
    edif.push({
      id: `${e.type}/${e.id}`, p, ...(huecos.length ? { h: huecos } : {}),
      alto: alto != null ? r1(alto) : null, ...(base ? { base: r1(base) } : {}),
      ...(lv != null ? { pisos: lv } : {}),
      tipo: tg.building, ...(tg.name ? { nombre: tg.name } : {}),
      ...(tg['building:material'] ? { material: tg['building:material'] } : {}),
      ...(tg['roof:shape'] ? { techo: tg['roof:shape'] } : {}),
      ...(tg.historic || tg.heritage ? { patrimonio: true } : {}),
    });
  }
}
// partes de edificio: sólo las que tienen altura en OSM (las de techo o sin altura no aportan volumen)
const archivo2 = process.argv[3] || new URL('../data/fuentes/osm_partes_y_costa_2026-11-25.json', import.meta.url);
let costaHoy = null, partes = 0;
if (fs.existsSync(archivo2)) {
  const d2 = JSON.parse(fs.readFileSync(archivo2, 'utf8'));
  const tramos = [];
  for (const e of d2.elements) {
    const tg = e.tags || {};
    if (tg.natural === 'coastline' && e.geometry) { tramos.push({ a: e.nodes[0], b: e.nodes.at(-1), p: anillo(e.geometry) }); continue; }
    if (!tg['building:part'] || tg['building:part'] === 'roof') continue;
    const lv = num(tg['building:levels']), h = num(tg.height);
    const alto = h ?? (lv != null ? lv * 3.2 : null); if (alto == null) continue;
    const minH = num(tg.min_height) ?? (num(tg['building:min_level']) != null ? num(tg['building:min_level']) * 3.2 : 0);
    const ext = e.type === 'way' ? [anillo(e.geometry)] : unir(e.members.filter((m) => m.type === 'way' && m.geometry && m.role !== 'inner').map((m) => anillo(m.geometry)));
    for (const p of ext) {
      if (p.length > 1 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]) p.pop();
      if (p.length < 3 || Math.abs(area(p)) < 2) continue;
      edif.push({ id: `${e.type}/${e.id}`, p, alto: r1(alto), ...(minH ? { base: r1(minH) } : {}), ...(lv != null ? { pisos: lv } : {}), tipo: 'parte', parte: true, ...(tg.name ? { nombre: tg.name } : {}), ...(tg['roof:shape'] || tg['building:roof:shape'] ? { techo: tg['roof:shape'] || tg['building:roof:shape'] } : {}) });
      partes++;
    }
  }
  // la costa: los tramos se encadenan por sus nodos de punta (la tierra queda a la izquierda) y se cierran
  // por el este, lejos del modelo, con un rectángulo
  if (tramos.length) {
    const porA = new Map(tramos.map((t) => [t.a, t])), esB = new Set(tramos.map((t) => t.b));
    let t = tramos.find((x) => !esB.has(x.a)) || tramos[0]; const cad = [...t.p];
    const vistos = new Set([t]);
    while (porA.has(t.b) && !vistos.has(porA.get(t.b))) { t = porA.get(t.b); vistos.add(t); cad.push(...t.p.slice(1)); }
    if (vistos.size !== tramos.length) console.warn(`costa: quedaron ${tramos.length - vistos.size} tramos sueltos`);
    const [x0, z0] = cad[0], [x1, z1] = cad.at(-1), E = Math.max(x0, x1) + 600;
    costaHoy = [...cad, [E, z1], [E, z0]];
  }
}

const res = {
  fuente: 'OpenStreetMap (© colaboradores de OpenStreetMap, ODbL 1.0), consulta Overpass del ' + (d.osm3s?.timestamp_osm_base || '?'),
  nota: 'Alturas: height, o building:levels × 3,2 m; null = sin dato en OSM.',
  edificios: edif,
  ...(costaHoy ? { costaHoy } : {}),
};
fs.writeFileSync(new URL('../data/osm2026.json', import.meta.url), JSON.stringify(res));
const conAlto = edif.filter((e) => e.alto != null).length;
console.log(`edificios ${edif.length} (partes ${partes}), con altura ${conAlto}, costa ${costaHoy ? costaHoy.length + ' puntos' : 'no'}, bytes ${JSON.stringify(res).length}`);
