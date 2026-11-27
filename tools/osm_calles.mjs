// Calles de hoy según OpenStreetMap (© colaboradores de OSM, ODbL; S56) → data/calles_osm.json, en el mismo
// formato que data/hoy.json ({ n, t, p }). Más completo que el archivo de la Intendencia de 2010 (S34), que
// corta Yí, Yaguarón y Santiago de Chile en San José. Lo usan tools/capurro_cn.py y el suelo de 2026.
// Entrada: la respuesta de Overpass que bajó Gus el 25/11/2026 con
//   [out:json];way["highway"]["name"](-34.9200,-56.2250,-34.8950,-56.1750);out geom;
//   node tools/osm_calles.mjs [archivo]
import fs from 'node:fs';
import { aModelo } from '../js/geo.js';
const f = process.argv[2] || new URL('../data/fuentes/osm_calles_2026-11-25.json', import.meta.url);
const d = JSON.parse(fs.readFileSync(f, 'utf8'));
const r1 = (v) => Math.round(v * 10) / 10;
const calles = d.elements.filter((e) => e.type === 'way' && e.geometry && e.tags?.name)
  .map((e) => ({ n: e.tags.name, t: e.tags.highway, p: e.geometry.filter(Boolean).map((g) => aModelo(g.lat, g.lon).map(r1)) }));
const out = { fuente: 'OpenStreetMap (© colaboradores de OpenStreetMap, ODbL 1.0), consulta Overpass del ' + (d.osm3s?.timestamp_osm_base || '?'), calles };
fs.writeFileSync(new URL('../data/calles_osm.json', import.meta.url), JSON.stringify(out));
console.log('tramos', calles.length, 'KB', (JSON.stringify(out).length / 1024).toFixed(0));
