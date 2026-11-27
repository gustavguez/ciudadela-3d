// =====================================================================
//  Georreferencia: latitud y longitud <-> metros del modelo
// ---------------------------------------------------------------------
//  Origen en la Puerta (GEO.origenLatLon). +x al este y +z al sur de la
//  cuadrícula; el norte de la cuadrícula (-z) está girado GEO.gridRotationDeg
//  al este del norte verdadero. Proyección local equirectangular: el error
//  dentro de 3 km es de centímetros, muy por debajo del de la georreferencia.
//  La comparten el navegador (buscador, "lo de hoy") y las herramientas.
// =====================================================================
import { GEO } from './data.js';

const R = 6371008.8;
const rad = Math.PI / 180;
const [lat0, lon0] = GEO.origenLatLon;
const kx = R * rad * Math.cos(lat0 * rad), ky = R * rad;

export function aModelo(lat, lon) {
  const e = (lon - lon0) * kx, n = (lat - lat0) * ky;   // metros al este y al norte verdaderos
  const a = (GEO.ajuste?.rotacion ?? GEO.gridRotationDeg) * rad;
  // girar al marco de la cuadrícula
  const xg = e * Math.cos(a) - n * Math.sin(a);
  const ng = e * Math.sin(a) + n * Math.cos(a);
  const s = GEO.ajuste?.escala ?? 1, dx = GEO.ajuste?.dx ?? 0, dz = GEO.ajuste?.dz ?? 0;
  return [xg * s + dx, -ng * s + dz];
}

export function aLatLon(x, z) {
  const a = (GEO.ajuste?.rotacion ?? GEO.gridRotationDeg) * rad;
  const s = GEO.ajuste?.escala ?? 1, dx = GEO.ajuste?.dx ?? 0, dz = GEO.ajuste?.dz ?? 0;
  const xg = (x - dx) / s, ng = -(z - dz) / s;
  const e = xg * Math.cos(a) + ng * Math.sin(a);
  const n = -xg * Math.sin(a) + ng * Math.cos(a);
  return [lat0 + n / ky, lon0 + e / kx];
}
