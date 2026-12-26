# Montevideo amurallado, c. 1810 — v0.6

Un visor en el navegador de la Ciudadela y la ciudad colonial amurallada hacia **1810**. El plano está tendido sobre la
mesa y la ciudad se levanta encima, **dibujada a tinta** como un grabado. Se puede recorrer desde arriba o a pie, pasar
a color, ver encima las calles de hoy, mover los años y hacer un paseo en vuelo por los lugares importantes. Cada pieza dice **qué tan segura es**
y **de dónde sale**.

> **Fuente de método y de código: el visor de Buenos Aires de 1867 de @mormonnegro**
> (<https://github.com/mormonnegro/baires-interactivo>, licencia MIT, fuente **S33** en `js/data.js`).
> De ahí se tomó la forma de dibujar (la tinta, el rayado, el contorno y el papel: código adaptado en `js/tinta.js`),
> y las ideas de «Ver lo de hoy», el color, la ciudad que se acuesta sobre el plano, el buscador, la línea de tiempo,
> el relieve con curvas municipales, los patios con árboles y aljibes, el calce de la traza de hoy sobre la
> vieja, el dibujo bajo demanda, las mallas en trozos, la carga por etapas y la separación entre **dato** y
> **supuesto**. También la forma de escribir esta documentación. La licencia del código tomado está en
> [`LICENCIAS.md`](LICENCIAS.md). No se tomó ningún dato de Buenos Aires.

## Cómo se maneja

- **Desde arriba**: arrastrá para moverte, rueda o pellizco para acercarte, botón derecho o dos dedos para girar.
  Doble clic en el suelo para caminar ahí. Tocá un nombre para abrir su ficha.
- **Caminar**: `WASD` o flechas, mouse para mirar, `Shift` correr, `Espacio` saltar, **`E` interactuar**, `V` volver
  arriba, `Esc` pausa. En el teléfono, joystick a la izquierda y botones a la derecha.
- **Buscar** (`/`): un lugar, una calle con su nombre de 1810 o de hoy («San Carlos», «Sarandí»), o una esquina
  («Sarandí y Ituzaingó»). Debajo del buscador, **dónde estás**: la calle colonial, su nombre de hoy y entre qué
  calles.
- **Ver el plano** (`P`): la ciudad se acuesta y queda sólo el plano. Otra vez, se levanta.
- **Ver lo de hoy** (`H`): las calles actuales, en rojo de sello, encima del plano.
- **Color** (`K`, la gota): la misma ciudad pintada; azoteas coloradas, cal, tierra y río pardo.
- **Años**: la línea de tiempo, de 1724 a 1830.
- **Paseo** (v0.6): como un bus turístico. Vuela de un lugar importante al siguiente (18 paradas, de la Ciudadela al
  Fuerte de San José y de vuelta por el sur), da una vuelta lenta y cuenta qué era. Se puede pausar, saltar, abrir la
  ficha o bajarse. Si se arrastra la vista, se pausa. Las paradas están en `PASEO` de `js/data.js`. Reemplaza al juego
  «¿Dónde queda?» de la v0.5.
- **El asalto de 1807** (v57, en el menú ⋯ o con `?recorrido=1807`): siete paradas sobre el sitio y el asalto británico a
  Montevideo, del 18 de enero al 3 de febrero de 1807. Cada parada dice qué es supuesto. Los datos están en `ASALTO` de
  `js/data.js` y el recorrido en `js/asalto.js`.
- **⋯**: ir a un lugar, la capa **Qué es dato y qué supuesto** (`C`), el minimapa (`M`) y **Cómo está hecho y fuentes**.
- Interacciones a pie: la Puerta de la Ciudadela, el puente levadizo, los portones de San Pedro y San Juan, el cañonazo
  de cierre y las fichas de la capilla, los aljibes, la Matriz, el Cabildo y otros.

## Cómo está hecho

Es un sitio estático, sin compilación. Three.js 0.170 viene incluido en `vendor/three/` (MIT).

    python3 -m http.server 8000     # y abrir http://localhost:8000

    js/data.js       TODOS los datos: coordenadas, medidas, años, textos, certeza y fuentes. Es lo que se corrige.
    js/world.js      levanta el mundo a partir de data.js: Ciudadela, Puerta, murallas, lugares, casas, barcos, y
                     las interacciones. Cada material dice qué es (piedra, pared, teja, azotea, tierra…), no cómo se ve.
    js/tinta.js      el dibujo (de S33): papel, tinta y rayado; el suelo y las azoteas llevan el plano; el color
                     aparte; y la pasada final: el contorno donde la profundidad salta, el grano y la viñeta.
    js/plano.js      el plano de 1810, dibujado con los mismos datos (costa con olas, manzanas rayadas, murallas,
                     nombres coloniales, cartela, escala en varas y norte), y la lámina de «lo de hoy».
    js/relieve.js    la altura del terreno en cada punto y cómo se apoya todo encima.
    js/patios.js     los frutales, las parras y los aljibes de los patios.
    js/interfaz.js   buscador, dónde estás, lo de hoy, color, plano, línea de tiempo y el paseo.
    js/geo.js        de latitud y longitud a metros del modelo, y al revés.
    js/main.js       cámara, controles (arriba, a pie, táctil), fichas, minimapa y el bucle de dibujo.
    tools/calce.mjs  el calce: las calles de hoy (S34) contra la cuadrícula del modelo → GEO.ajuste en data.js
    tools/relieve.mjs las curvas de nivel (S35) → data/relieve.json
    tools/hoy.mjs    las calles de hoy (S34) → data/hoy.json
    tools/ubicar.mjs una esquina o una latitud y longitud → metros del modelo, manzana y plantilla de lugar
    tools/capurro.py el catastro de Capurro (PDF, S40) → data/capurro.json: lo edificado de cada manzana
    docs/            fuentes y decisiones (FUENTES_Y_CERTEZA.md), cómo agregar un lugar (AGREGAR_LUGAR.md), capturas
    fuentes/         los datos crudos de terceros que usan las herramientas, con su procedencia
    fotos/           las fotos de los lugares, cada una con su .json de procedencia

**El calce.** La traza de la Ciudad Vieja es la colonial. Se tomaron los ejes de 19 calles de la cartografía de la
Intendencia (S34) y se buscó el giro y el corrimiento que mejor los ponen sobre la cuadrícula del modelo: 21,85° y
33 m. Así salieron también las posiciones medidas de cada calle. El calce mostró que el modelo anterior tenía una
calle de más: Solís y Alzáibar son la misma línea.

**El relieve.** Sale de las curvas de nivel de 2 m (S35), interpoladas, con las casas de hoy limadas y el agua de
1810 a nivel cero. Es **aproximado**. `?relieve=0` lo apaga y `?relieve=2` lo exagera.

**Lo que no se ve no se dibuja.** Las casas van en 26 trozos por zona. Con la vista quieta, la página dibuja 8 cuadros
por segundo, y a los 6 segundos, 2. Si el equipo no llega, achica el dibujo hasta el 60 %.

## Qué es dato y qué es supuesto

**Dato** es lo que dice una fuente que se puede volver a abrir: dónde estaba algo, de cuándo es, quién lo hizo, una
medida publicada. **Supuesto** es lo que se completó para que el modelo cierre. En el visor se ve con la capa
**Qué es dato y qué supuesto** (verde documentado, amarillo aproximado, rojo conjetural, gris ambientación).

- **Dato**: el trazado de las calles y sus nombres de 1810 y de hoy (S13, S14, S34); la posición de la Ciudadela, la
  Puerta, la Matriz, el Cabildo, los portones y los cubos (ver cada ficha); los años de la línea de tiempo, que salen
  de las `fechas` de cada lugar; el relieve (aproximado).
- **Supuesto**: **las casas** (no son lotes reales: se generan por manzana con una semilla fija; los frentes, en
  múltiplos de 5 varas), salvo en nueve manzanas del sureste, donde siguen lo edificado del catastro de Capurro de
  c. 1867 (S40: **aproximado**, porque es medio siglo posterior); **los árboles, las parras y los aljibes de los patios** (sabemos que había, no dónde);
  las alturas que ninguna fuente da; la forma de los baluartes; los barcos.
- **El plano dibujado no es un documento de época**: está hecho con los mismos datos del modelo y lo dice en su
  cartela. Cuando se consiga un plano escaneado con licencia libre (del Pozo 1812, CC BY 4.0, pendiente), se calza
  con puntos de control (`PLANOS_ESCANEADOS` en `js/plano.js`) y lo reemplaza.
- **La línea de tiempo sólo saca**: el modelo es la ciudad de 1810, y mover el año oculta lo que todavía no existía o
  ya no existía. No agrega lo que se construyó después (las torres de la Matriz, 1818 y 1858). Lo que no tiene años
  conocidos se muestra siempre.

Las contradicciones entre fuentes, las decisiones y lo que falta están en
[`docs/FUENTES_Y_CERTEZA.md`](docs/FUENTES_Y_CERTEZA.md).

## Las casas del catastro de Capurro (v0.6)

Los libros 1 a 4 del catastro de Juan Capurro (c. 1865-1867, S40) traen las secciones 1.ª a 4.ª manzana por manzana: un plano con cada
lote y lo edificado pintado de rosa, y una planilla. `tools/capurro.py` lee nueve de esas manzanas (las que estaban
dentro de las murallas: entre Misiones, Rincón, J. C. Gómez y Reconquista), separa el rosa del patio y del papel, corta
cada lote por sus líneas finas y guarda los contornos en `data/capurro.json`, en coordenadas de la manzana. El visor
los levanta como casas con sus patios, en lugar de las generadas.

    python3 tools/capurro.py /mnt/project-files   # carpeta con los cuatro libros; escribe data/capurro.json y controles en /tmp/capurro

Es la ciudad de 1867, no la de 1810: es lo más cercano y documentado que hay lote por lote, y por eso va como
**aproximado**. La altura (una o dos plantas) y las fachadas son supuestas. Lo que el plano pinta de amarillo se levanta
como construcción baja (lectura nuestra). Las piezas fuera de las murallas de 1810 o que pisan un edificio con nombre
(la Matriz, el Cabildo) se descartan.

## Cómo agregar un lugar con una foto

Se manda una **foto** (con su autor, fecha y licencia) y **dónde estaba**: una esquina («Rincón y Zabala»), una
latitud y longitud, o las dos. Lo demás es un camino fijo, contado paso por paso en
[`docs/AGREGAR_LUGAR.md`](docs/AGREGAR_LUGAR.md):

    node tools/ubicar.mjs "Rincón" "Zabala" --punto -34.9075 -56.2075

Devuelve los metros del modelo por dos caminos que se controlan entre sí (la cuadrícula de 1810 y el cruce de las
calles de hoy), la manzana, lo que ya hay cerca y una plantilla para pegar en `LUGARES`.

## Fuentes

Todas están en `FUENTES` de `js/data.js` (S1 a S40) y en la ficha **Cómo está hecho y fuentes** del visor. Las de esta
versión:

- **S33** — Visor de Buenos Aires de 1867, @mormonnegro, <https://github.com/mormonnegro/baires-interactivo> (MIT).
  Método y código del dibujo; ver arriba.
- **S34** — Calles de Montevideo, cartografía de la Intendencia de Montevideo pasada a OpenStreetMap (2010), vía
  <https://github.com/maxm/mvdgis>. Para el calce, «lo de hoy» y el buscador.
- **S35** — Curvas de nivel de Montevideo cada 2 m, <https://github.com/liber-dovat/mapa-topologico>. Para el relieve.
- **S36** — Mata et al. (2020), *Espacios de cotidianidad al sur de Ciudad Vieja*, MEC. Aljibes y patios.

## Lo que falta

- El plano escaneado de José del Pozo (1812), para ponerlo de base en lugar del dibujado.
- Más fotos y grabados con licencia libre en las fichas.
- Pasar al modelo el resto de las manzanas de Capurro: la 51 (colores lavados en el escaneo), las cortadas por la
  calle de la Brecha y las otras secciones del catastro.
- Las medidas de los baluartes del frente de tierra (el foso del tramo norte ya está, con el ancho supuesto).
- Un repositorio público y una dirección propia.
