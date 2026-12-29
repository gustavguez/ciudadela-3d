# Licencias

## Código de este visor

Licencia MIT, © 2026 Gustavo Rodríguez (ver `LICENSE`). Cubre el código del visor y las herramientas; los datos, fotos e imágenes de terceros conservan su propia licencia, detallada abajo.

## Código de terceros incluido o adaptado

- **Three.js 0.170** (`vendor/three/`): MIT, © 2010-2024 three.js authors.
- **three-mesh-bvh 0.8.3** (`vendor/three-mesh-bvh/`): MIT, © 2018 Garrett Johnson (ver `vendor/three-mesh-bvh/LICENSE`).

## Retratos de los personajes (`data/retratos/`)

Reducciones en sepia de imágenes de Wikimedia Commons, todas de dominio público. Autor, fecha y enlace de
cada una están en `js/personajes.js` (campo `retrato`) y se muestran en la ficha.
- **Visor de Buenos Aires de 1867** (S33, https://github.com/mormonnegro/baires-interactivo): partes de `src/tinta.js` y `src/pagina.js` adaptadas en `js/tinta.js`; el estilo de los carteles en `css/style.css`. Licencia MIT:

```
MIT License

Copyright (c) 2026 mormonnegro and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Datos de terceros

- **S34**, calles de la Intendencia de Montevideo (vía github.com/maxm/mvdgis): `fuentes/hoy/`, `data/hoy.json`.
- **S35**, curvas de nivel (github.com/liber-dovat/mapa-topologico): `fuentes/relieve/`, `data/relieve.json`.
- **S56**, edificios de OpenStreetMap, © colaboradores de OpenStreetMap, licencia ODbL 1.0 (https://www.openstreetmap.org/copyright): `data/fuentes/osm_edificios_2026-11-25.json`, `data/osm2026.json`. Se usan sólo para el año 2026 de la línea de tiempo.
- **S73**, números de puerta de Montevideo: Intendencia de Montevideo e IDE Uruguay, Licencia de Datos Abiertos del Uruguay (con atribución), vía OpenAddresses y Overture Maps (release 2026-12-16.0): `data/fuentes/overture_direcciones_2026-12-16.json`, `data/direcciones.json`.
- **S79 y S81**, siluetas de edificios, aceras, espacios públicos, árboles y luminarias: Intendencia de Montevideo, Licencia de Datos Abiertos del Uruguay (con atribución), consulta del 29/12/2026: `data/medidos2026.json` y `data/suelo2026.json`. Parte de las plantas es de OpenStreetMap (ODbL 1.0). Se usan sólo para 2026.
- **S80**, alturas del Modelo Digital de Superficie 2024 de la Intendencia de Montevideo: `data/medidos2026.json`. **Licencia SIN CONFIRMAR: no se encontró escrita en ningún lado (buscado el 29/12/2026). Preguntarla a la Intendencia antes de publicar.** Son de esa fuente todas las alturas de los edificios, las de los tres lugares de `js/lugares2026.js` y las de algunos árboles.
- **S82**, comercios de OpenStreetMap, © colaboradores de OpenStreetMap, ODbL 1.0, consulta del 29/12/2026: `data/comercios2026.json` (sólo el lugar, sin nombres).
- **S84**, fotos de Wikimedia Commons usadas para mirar (CC BY-SA): no están incluidas en el sitio.
- Las fotos de `fotos/` llevan cada una su licencia en su `.json`.


## Imágenes de época (fotos/epoca/, v51)

51 fotografías y grabados de Montevideo (1857-1954) bajados de Wikimedia Commons, todos marcados como dominio público; la mayoría son digitalizaciones del Centro de Fotografía de Montevideo (CdF). La lista con el enlace de cada una está en `js/fotosEpoca.js` (campos `url` y `catalogo`). Fuente S72.

## Plano de Luffman (fotos/luffman_1807.jpg, v60)

Plano de Montevideo de John Luffman, Londres, 1807. Dominio público; la imagen digital es de la Biblioteca Nacional de
Uruguay (fuente S42 en `js/data.js`). Se muestra reducida en las fichas del recorrido del asalto de 1807.
