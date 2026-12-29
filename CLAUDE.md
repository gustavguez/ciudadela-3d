# CLAUDE.md: Montevideo amurallado, c. 1810

Reconstrucción 3D navegable de la Ciudadela y del Montevideo colonial amurallado hacia 1810. La pidió Gus, y lo
primero es el **respeto por la historia**. Cada detalle cuenta: lo que se ve en pantalla es una afirmación sobre el
pasado. Si algo no tiene fuente, se dice. Si algo está mal armado, se arregla antes de publicar.

Todo se escribe en español rioplatense: código, comentarios, interfaz y documentación. La versión en inglés se
agrega aparte con un diccionario (ver «Idiomas» en la sección 3).

## 1. Rigor histórico: reglas que no se rompen

1. **Nada sin fuente o sin marca.** Cada lugar, medida o elemento lleva `fuentes: ['S..']` (ver `FUENTES` en
   `js/data.js`) y una `certeza`:
   - `documentado`: posición y forma apoyadas en una fuente directa.
   - `aproximado`: existe en las fuentes, pero la forma o las medidas son estimadas.
   - `conjetural`: reconstrucción plausible sin fuente directa.
   - `ambientacion`: relleno genérico (casas generadas, barcos, suelo).
   Si inventás algo, va como `conjetural` y lo explica la nota. Nunca se presenta un supuesto como dato.
2. **Fecha del corte: c. 1810.** Una fuente de otra fecha (Capurro 1867, Reyes 1829, el Mercado de 1837) se usa
   avisando la diferencia en la nota. Lo que no existía en 1810 no va, o va con su `anios` en la línea de tiempo.
3. **Las medidas se explican.** Cada número en `data.js` tiene al lado un comentario con de dónde sale y cómo se
   midió (escala del plano, toesas o varas, cuántos píxeles). Equivalencias: 1 vara ≈ 0,859 m; 1 toesa ≈ 1,949 m.
4. **Las fuentes se citan bien**: autor, fecha, archivo y signatura, URL y licencia. Las imágenes con licencia
   desconocida se citan pero no se muestran en el visor. Las de la Biblioteca Nacional son de dominio público
   (anteriores a 1900), pero la imagen digital es de la BN y hay que citarla.
5. **Si dos fuentes no coinciden**, se elige una, se dice cuál y por qué, y la otra queda en la nota.
6. **Heráldica, banderas y símbolos:** sólo diseños de la época.
   - Bandera: la roja y gualda de 1785, que desde 1793 se usó en las plazas marítimas.
   - Escudo de la tarja de la puerta: CONJETURAL, porque ninguna fuente lo describe.
8. **La línea de tiempo no tiene huecos (Gus, 25/11/2026: «esto es historia»).** Cuando algo se demuele o se
   termina, lo que vino después tiene que aparecer en su año, aunque sea simplificado y marcado `aproximado`.
   Nunca dejar pasto, tierra vacía o la versión de otra época en años donde había otra cosa (ej.: la Ciudadela
   demolida en 1877-79 no deja un pasto verde hasta 2026: ahí se trazó la Plaza Independencia; la Catedral y el
   Cabildo no siguen con andamios después de terminarse). Si no hay datos para un tramo, se dice en la nota.
   Revisar cada cambio en al menos un año intermedio (p. ej. 1867, 1900, 1930), no sólo 1810 y 2026.
7. **Nada de tecnología moderna a la vista.** Ni íconos de interfaz actuales dentro de la escena 3D, ni colores
   saturados, ni tipografías de sistema. Los marcadores son cartelas de papel y tinta, como en los planos de la
   época.

## 2. Cuidado con cada detalle (lista de control antes de publicar)

Gus revisa caminando con el celular y ve todo. Antes de publicar, recorrer de cerca lo que se tocó:

- **Nada flota ni se despega.** Un objeto chico hecho de varias piezas (un puesto de feria: mesa, postes y
  toldo) va en UN `THREE.Group`; si van sueltas, el relieve sube cada pieza a su propia altura y se separan.
  `userData.entero` va en coordenadas LOCALES del grupo.
- **El relieve.** El relieve (`js/relieve.js`) sube cada objeto chico a la altura de su propio
  centro. Por eso un conjunto que tiene que moverse junto (puente: pilares, tablero, barandas, hoja y cadenas)
  va en UN `THREE.Group` con `userData.entero = [x, z]`. Los postes apoyan en el tablero, los pasamanos sobre los
  postes y los pilares llegan del fondo del foso al tablero.
- **Las texturas de fachada entran justas.** Una fachada dibujada (`facadeTexture` = una planta,
  `facade2Texture` = dos plantas) se estira para entrar UNA vez en la altura del muro: `worldUV(..., 6, h)`.
  Si no, arriba asoma media planta repetida (pasó en los cuarteles de 5,2 m con un módulo de 4,5 m).
- **Nada de líneas de un píxel** (`THREE.Line`) para cosas reales como cadenas o cuerdas: se ven como un error.
  Van como cilindros finos, con su argolla o anclaje visible.
- **Lo documentado manda sobre lo supuesto.** Antes de agregar algo supuesto (una rampa, una escalera, un
  depósito), mirar el plano primario (para la Ciudadela, Cardozo 1744, S29, en `docs/referencias/imagenes/planos/`).
  Un supuesto nunca puede tapar, mover ni pisar un elemento con fuente. (25/11/2026: una rampa inventada tapaba el
  aljibe de Cardozo. Cardozo no dibuja rampas sino escaleras dentro de los cuarteles, y así quedó.)
- **Control automático:** las piezas del interior de la Ciudadela se registran con `qa(malla, nombre)` y, si dos se
  pisan en planta, `W.avisosQA` lo avisa en la consola. Al agregar piezas, registrarlas y revisar que la lista
  quede vacía.
- **Nada atraviesa nada.** Ni rampas por delante de puertas, ni casas sobre la Matriz (zonas `W.exclusion`), ni
  piezas que se cruzan.
- **Escala humana.** Puertas de unos 2,2 a 2,6 m, plantas de unos 4,2 a 5 m, pretil de 0,55 m, calles de 10 m.
- **El texto de «dónde estás» tiene que ser verdad** (por ejemplo «Dentro de la Ciudadela»).
- **Editar archivos con cuidado.** Un script que reescribe `data.js` tiene que conservar el resto del archivo
  (25/11/2026 se truncó por un error y se rehízo desde la copia publicada): después de escribir, contar las
  líneas y cargar el módulo con node.
- **Probar en desktop y en celular** (390 × 780), en vista aérea y caminando, con capturas.

## 3. Cómo está hecho

- **Three.js 0.170** vendorizado en `vendor/`, sin paso de build. Se abre `index.html` con un servidor estático.
- **`js/data.js`** tiene todos los datos (lugares, murallas, Ciudadela, cuadrícula, fuentes, paseo). Los cambios
  de contenido se hacen acá, no en el render.
- **`js/world.js`** arma la geometría.
- **`js/tinta.js`** es el dibujo a tinta (de baires-interactivo, MIT, fuente S33). Lo que es cada material lo dice
  `material.userData.tipo`.
- **`js/interfaz.js`** tiene el buscador, «dónde estás», «lo de hoy», el color, el plano, la línea de tiempo y el
  paseo.
- **`js/relieve.js`** aplica el relieve. **`js/main.js`** tiene la cámara, la caminata, los marcadores y el
  minimapa.
- **Coordenadas:** x = este, z = sur, en metros. El origen es la Puerta de la Ciudadela.
  - Cuadrícula: `CUADRICULA.xTransversal(i)` y `zLongitudinal(k)`. B. Mitre es i = 0 y Sarandí es k = 0.
  - Manzana (i, k): entre xT(i+1) y xT(i), y entre zL(k) y zL(k+1).
- **Casas:**
  - Manzanas con catastro de Capurro (S40, `data/capurro.json`, `tools/capurro.py`): lotes reales. Son 63
    manzanas de los libros 1 a 4. Los libros 1 a 3 tienen el rosa muy lavado y la luz despareja: se leen en
    Lab contra el color del papel ajustado en cada lámina (`fondo()`); el libro 4, en HSV como antes. Cada
    corrida imprime la proporción de lo leído contra la manzana del modelo y marca «REVISAR» si difiere más
    de 15 %: mirar los controles (`control_<libro>_<n>.jpg`). Donde un lado de la manzana cae sobre una calle
    que el modelo no midió (25 de Agosto, el sur de Reconquista, el oeste de Guaraní), manda la proporción
    de Capurro. Afuera, a propósito: las manzanas cortadas por diagonales o por la costa, las de tierra
    ganada al río después de 1810 y la del Mercado del Puerto (obra de 1865-1868). Las manzanas 19 y 20
    están en el libro 5, que falta.
  - El resto: solares generados al estilo Capurro, con la densidad de Reyes 1829 (S43,
    `TEJIDO.densidadReyes`, calce en `tools/reyes_fit.py`).
- **Murallas y baterías:** el plano de José del Pozo (marzo de 1812, S54, calce en `tools/pozo_fit.py`)
  da qué estaba hecho (rosa) y qué era proyecto (amarillo), y los nombres y el orden de las 22 baterías.
  Sus calles calzan a 3 m, pero las obras de afuera están dibujadas de forma esquemática (hasta 60 m de
  corrimiento): sirve para nombres, orden y existencia, no para medidas.
- **Hoy (2026):** (desde v59, en la Ciudad Vieja y el Centro mandan los datos medidos: ver v59 en la sección 5.) `js/hoy2026.js` levanta los edificios de OpenStreetMap (S56). El archivo bajado está en
  `data/fuentes/osm_edificios_2026-11-25.json` y `tools/osm.mjs` lo pasa a `data/osm2026.json`. Altura:
  `height`, o `building:levels` × 3,2 m. Sin dato en OSM, la altura es supuesta según el tipo y el edificio va
  al grupo `hoy2026_supuestos` (aproximado). Las fachadas son genéricas: ventanas por piso, y vidrio en
  oficinas y hoteles. En 2026 se ocultan `tejido` y `capurro`. Sobre lo que sigue en pie no se levanta
  nada (cajas de los grupos visibles en 2026). OSM no tiene todos los edificios: lo que falta queda vacío
  y no se rellena. Para renovar los datos, bajar otra vez la consulta de Overpass, que figura en
  `tools/osm.mjs`, y correr `node tools/osm.mjs`.
  - Un segundo archivo (`data/fuentes/osm_partes_y_costa_2026-11-25.json`) trae dos cosas:
    - las partes de edificio con altura, como la torre del Salvo (105 m);
    - la costa de hoy, que da la tierra ganada al río.
  - El suelo de 2026 tiene calzadas sobre los ejes de la Intendencia y el resto pavimentado.
  - En 2026 se ocultan la costa fortificada, las baterías, el Muelle Viejo y los barcos: hoy no están, pero
    no hay fuente para cuándo se fueron.
- **Ciudad Nueva (1867):** `tools/capurro_cn.py` hace tres pasos:
  1. Ubica cada manzana del libro 5 (V Sección) con las calles de hoy: rectas locales y retiro de 7,5 m, o de
     9,5 m en 18 de Julio.
  2. Lee la lámina con `leer()` de `tools/capurro.py`.
  3. Escribe `data/capurro_cn.json`, con las esquinas en metros.
  - El grupo es `ciudad_nueva`, con anios [1867, 2026].
  - Libro 6: el resto de la V Sección al este de Río Negro, sin plano propio. Las calles de Capurro
    equivalen a las de hoy así: Queguay = Paraguay, Ibicuy = H. Gutiérrez Ruiz, Cuareim = Z. Michelini y
    Santa Lucía = Santiago de Chile.
  - Cuando la proporción de lo pintado no coincide (frentes sin edificar, casas sueltas), `rectLineas()` busca
    el borde dibujado. Toma el rectángulo de líneas más chico que contiene lo pintado, con la proporción a
    menos del 6 % y el tamaño a escala 1:500 (2 mm por metro) a menos del 12 %. Hay que mirar los controles:
    la 61 y la 64 tomaban la calle y quedaron marcadas a mano.
  - Las calles salen de `data/calles_osm.json` (OSM, `tools/osm_calles.mjs`, archivo bajado por Gus el
    25/11/2026); si no está, de `data/hoy.json`. Al sur de 18 de Julio, Yí se llama Carlos Quijano y Yaguarón
    Aquiles R. Lanza (verificado por los cruces con Soriano: Michelini 862, Quijano 960, Lanza 1059, Ejido 1159).
  - `revisar` = no se dibuja. Con las calles de OSM: 47, 45, 60, 61, 64, 69, 67, 66, 82, 83, 89, 88, 86, 85,
    109, 110, 148, 145 y 118; la 111 y la 146 no tienen nada pintado. Quedan 48 manzanas dibujadas.
  - Equivalencias, por posición: Arapey = Río Branco, Daymán = J. Herrera y Obes, Isla de Flores = Carlos
    Gardel (en OSM, Carlos Gardel termina en x 842 donde empieza Isla de Flores: son una sola calle).
    Río Branco no figura al sur de 18 de Julio: se interpola entre Convención y J. Herrera y Obes.
- **Plaza Independencia de hoy (v0.9):** `js/plaza2026.js`, con `data/plaza2026.json` (de `tools/plaza.mjs`,
  OSM bajado por Gus el 25/11/2026 a `data/fuentes/osm_plaza_2026-11-25.json`). Dónde va cada cosa es de OSM:
  estatua, contorno del mausoleo, 4 fuentes, 6 canteros, 41 árboles y un memorial sin nombre.
  - Monumento a Artigas (`monumento_artigas`, 1923): 17 m entre basamento y estatua (S57). El reparto de alturas,
    la planta y que mira al oeste salen de fotos de Commons (S59): aproximado. La estatua y el friso son
    figuras genéricas.
  - Mausoleo (`mausoleo_artigas`, 1977, S58): gradas, dos escalinatas y la mastaba al oeste; disposición por
    fotos. No se excava el terreno: las escalinatas se ven a nivel.
  - Plaza (`plaza_independencia_hoy`, 2026): árboles como palmeras de ~11 m (supuesto: OSM no da la especie).
    Sin faroles ni bancos porque OSM no los tiene.
- **Caminar (v0.9):** lo que el año elegido esconde no se pisa ni choca (`seVe` en main.js). Los edificios de
  OSM (`userData.salible`) dejan salir desde adentro. Todos los cañones se disparan, con bala y estela
  ilustrativas (no es balística de la época).
- **Puertas, postigos y personajes (v0.9):** `fachada()` anota cada hoja en `B.aberturas` y pone el vano
  oscuro detrás; main.js gira la hoja 90° hacia adentro sobre la bisagra (lado supuesto). `js/personajes.js`:
  7 personajes, cada uno detrás de una puerta al azar de la ciudad vieja (es un juego, el lugar no es dato).
  Cada dato está verificado en la Wikipedia citada (25/11/2026). Sólo
  aparecen en los años de `anios`.
- **Interiores (v0.10):** las casas no tienen el vano hueco (la puerta está pintada sobre la pared). Al abrir,
  un «portal» en el vano (`MeshBasicMaterial` sin color que escribe `gl_FragDepth = 1.0`, `depthFunc` Always,
  renderOrder 10) borra la profundidad, y después se dibujan la pieza (renderOrder 11), la hoja abierta y el
  personaje (12). La pieza está vacía, con la sola luz de la puerta en colores por vértice (`luzPieza` en
  main.js): no hay datos de cómo era cada casa por dentro, así que no se ponen muebles.
- **Retratos y ficha (v0.10):** `data/retratos/*.jpg` (sepia, 170 px de alto) bajados de Wikimedia Commons,
  todos de dominio público; cada personaje lleva `retrato: { img, texto (autor y fecha), licencia, enlace }`.
  La ficha (`#ficha`) se abre sola al encontrarlo y con E al lado suyo. Desde v0.11 NO hay figura 3D (Gus: «quedan
  poco serios»): en la pieza flota el retrato real en un marco dorado con placa de nombre y fechas (`cuadro()` en
  js/personajes.js, materiales Basic para que se lea en la penumbra; el marco toma la proporción de la imagen).
- **Plaza Matriz de hoy y Catedral/Cabildo terminados (v0.11):** `js/plazaMatriz2026.js` con
  `data/plazamatriz2026.json` (de `tools/plaza_matriz.mjs`; OSM crudo en `data/fuentes/osm_plaza_matriz_2026-11-25.json`,
  bajado por Overpass desde el navegador de Gus): contorno, senderos en diagonal y anillo, fuente, 32 bancos. La
  fuente de 1871 (S60) está simplificada y medida a ojo (S61); plátanos, faroles, papeleras y bolas salen de fotos
  (S61), con número y lugar SUPUESTOS porque OSM no los tiene. `matriz` (1790-1860) y `cabildo` (1804-1869) son
  las versiones en obra; `catedral_hoy` (1860-) y `cabildo_hoy` (1869-) las terminadas (`hoy: true` en
  `buildIglesia`/`buildCabildo`: pórtico de tres arcos, reloj; cornisa, pretil, frontón, balcón corrido, sin torre;
  `TX.cabildoHoyTexture`). La plaza de 1810 (`plaza_matriz`) va hasta 2026 y la feria es su propio grupo
  (`feria_verdura`, hasta 1829, S31). Entre 1851 y 2025 la plaza sigue dibujada como la colonial: falta una capa
  1851-1871 (diagonales, árboles, faroles; fuente desde 1871).
- **Caminar fluido (v0.10):** `vendor/three-mesh-bvh` (MIT, 0.8.3): `computeBoundsTree` en las mallas que se
  pisan o frenan (perezoso, por la función `bvh(lista)`) y `acceleratedRaycast`. Bajó de ~130 ms a ~4 ms por
  cuadro. Al abrir una puerta se hace `boundsTree.refit()` de la malla de la casa.
- **Después de las demoliciones (v0.9):** `relleno_ciudadela` (desde 1877) y `relleno_foso_norte` (desde 1833:
  foso, murallas, baluartes, portones y Cubo del Norte) tapan los huecos del terreno con pasto apenas encima
  (`sinPlano`: no calca el plano). Y el plano que calca el suelo se redibuja según el año
  (`dibujarPlano(W, s, { anio })` saca los lugares que ya no estaban, la Ciudadela y las murallas), porque si
  no las murallas demolidas seguían pintadas en el pasto.
- **Bote y barcos (v0.9, v0.10):** un bote de remos atado en la punta del Muelle Viejo; se rema por la bahía
  (W/S, A/D) y junto a un barco se sube a bordo. Barcos de época (v0.10): dos fragatas (3 palos, franja ocre
  con 13 portas por banda) y dos bergantines (2 palos, botavara y cangrejo), con casco de secciones en U y
  popa de espejo, alcázar y castillo un escalón más altos (pisables), borda, cofas, vergas con las velas
  aferradas (están fondeados), obenques y estayes, bauprés, cable del ancla y el pabellón de 1785 en popa.
  Son genéricos, con medidas aproximadas. En 1810 no había carabelas (eran de los siglos XV y XVI).
- **Muelle Viejo (v0.10):** arranca en z = -456, donde termina el terreno de la playa (antes empezaba en
  -466,6 y quedaba a 9 m del agua: no se podía subir caminando).
- **Misiones (v0.9, `js/juego.js`):** botón «Misiones». Encontrar a los 7 personajes con una pista (la calle
  colonial de su puerta, con el nombre de hoy), llegar a la Plaza Matriz, al Cabildo y a la Ciudadela,
  disparar un cañón, abrir 10 puertas, tomar el bote y subir a un barco. Se juega en 1810.
- **Fuentes de la Biblioteca Nacional:** `docs/referencias/BIBLIOTECA_NACIONAL.md` (S41 a S53).

- **Idiomas (v54, Gus: «comienza a traducirlo a inglés, ojo con los nombres históricos, y poné en la bienvenida y en
  la UI un switch a inglés»):** `js/i18n.js` y `js/i18n_en.js`. Se sigue escribiendo en español; en inglés, `t(texto)`
  busca ese MISMO texto en el diccionario y, si no está, deja el español (si se corrige un dato en español, la
  traducción vieja deja de calzar y no se muestra un dato viejo). Variables con `{n}`: `t('Encontraste a {n}.', { n })`.
  - **No editar `js/i18n_en.js` a mano:** se agrega la traducción en `tools/i18n/ui_en.py` (interfaz) o
    `tools/i18n/datos_en.py` (data.js, por `id.campo`) y se corre `python3 tools/i18n/construir.py`, que avisa lo
    que quedó sin traducir de data.js. En el navegador, `window.__faltaTraducir` lista lo que se vio sin traducción.
  - **Nombres históricos: no se traducen** los nombres propios de lugares, edificios, calles y personas
    (Ciudadela, Cabildo, Plaza Matriz, Las Bóvedas, Calle de San Carlos, Fuerte de San José…); van en la lista
    `NOMBRES` de ui_en.py. Los nombres que describen (Terreno de las murallas, Calles asfaltadas) sí se traducen.
    En el texto en inglés se escribe «the Ciudadela» (no «the Citadel») y el título es «Walled Montevideo»: los dos
    aprobados por Gus el 28/11/2026. «Calle San Pedro (today 25 de Mayo)». Las fuentes se citan
    como están publicadas.
  - Selector ES/EN arriba a la derecha de la cartela y «Español / English» arriba de la bienvenida. Cambiar
    recarga la página con `?lang=en|es` (también se guarda en el navegador); desde la cartela se salta la bienvenida.
    Sin elección, español. En `world.js` la función se importa como `tr` porque `t` es nombre de variable ahí.
  - Traducido (v54): interfaz, bienvenida, «Fuentes y método», buscador, «dónde estás», línea de tiempo y sus
    hitos, paseo, misiones, acciones al caminar, fichas de js/data.js (lugares, Ciudadela, Puerta) y de los 7
    personajes. **Falta:** las fichas armadas en otros módulos (world.js: escalera, aljibe, capilla, murallas,
    baterías; edificiosCentro.js; plaza2026.js; plazaMatriz2026.js; puerto2026.js; hoy2026.js), los pies de
    js/fotosEpoca.js, las notas de `FUENTES` y el cuadro 3D de los personajes.

- **SEO (5/12/2026, Gus: «análisis de SEO y mejoralo»):** cada idioma tiene su dirección para que los buscadores
  indexen las dos: `/` (español) y `/en/` (inglés). `en/index.html` NO se edita a mano: lo arma
  `node tools/seo/en.mjs` desde `index.html` y `js/i18n_en.js` (correrlo después de tocar index.html o las
  traducciones; corta con error si falta traducir un texto de la cabecera). index.html lleva `hreflang`, datos
  estructurados (JSON-LD: la obra y Gustavo Rodríguez como autor) y el link «Sobre el proyecto». En el sitio
  publicado `js/i18n.js` toma el idioma de la página y el selector lleva a la otra dirección; en el artifact y en
  las vistas previas sigue con `?lang=`. Páginas de texto para buscadores: `acerca/` y `en/about/` (a mano, con
  `css/acerca.css`); si cambia un dato que dicen (fechas, fuentes), corregirlas también. `robots.txt` y
  `sitemap.xml` en la raíz: sumar ahí cada página nueva.

- **«Tu esquina en 1810» (v56, 26/12/2026, Gus: «ese sí lo vamos a mergear y promocionar»):** `js/esquina.js`. Se pone una
  dirección o una esquina de Ciudad Vieja, el mapa vuela ahí, dice qué había hacia 1810 (cada frase con su certeza) y arma una
  imagen de 1080 × 1350 con la misma vista en 1810 y en 2026 para descargar o compartir.
  - Direcciones: `data/direcciones.json` (S73; `tools/direcciones_bajar.py` → `tools/direcciones.mjs`), con la dirección hacia adentro
    del lote. El número que no figura se cambia por el más cercano de la misma vereda, y se avisa.
  - `queHabia()` sale de js/data.js. NUNCA dice qué casa había en un número: no hay registro casa por casa de 1810. Las
    direcciones con restos de muralla (S13, `RESTOS`) mandan sobre el trazado del modelo; a menos de 40 m de la muralla dice «el borde
    de la ciudad», porque el trazado puede errar unas decenas de metros.
  - `foto()` en main.js dibuja la escena desde otra cámara y tamaño sin tocar la vista. La cámara se elige en 2026, donde una
    torre puede tapar el lugar.
  - Links: `/#esquina=sarandi-650` abre el mapa ahí. Lo que se comparte es `/esquina/#sarandi-650` (en inglés `/en/your-corner/`), que
    tiene su propia vista previa en las redes (`img/og-esquina.jpg`) y pasa al mapa. Las dos páginas se editan a mano.
  - v57 (Gus, desde el iPhone: «No se pudo dibujar la imagen en este equipo»): no se reprodujo en Chromium ni en WebKitGTK; la
    causa es SUPUESTA (tope de memoria de canvas del iPhone). El plano viejo y las fotos se sueltan con `soltarLienzo` (de ~126 a
    ~53 MB), si falla se prueba otra vez al 60 %, y si vuelve a fallar aparece «Probar de nuevo» con el motivo en letra chica. En el
    celular la ficha ocupa media pantalla y se guardan el buscador de arriba y la botonera.
  - v58 (Gus: «agregar la esquina en google view tmb»): botón «Ver en Street View» (`streetView(P)`): link de Maps URLs, sin clave,
    con el punto en la calle y el rumbo hacia la fachada. Las fotos de Google no se incrustan ni entran en la imagen.

## 4. Publicar

Se publica como Artifact (https://claude.ai/artifact/26gTs2uiDTLYcDdiVtcDTx), desde una copia en el scratchpad:

1. Copiar `index.html` y los archivos cambiados.
2. `artifact.html` = el `<head>` sin las líneas de charset y viewport, después
   `<script>document.body.dataset.modo = "aereo";</script>`, y después el `<body>`.
3. Publicar con `root` y el mapa `files` al mismo URL.

## 5. Lo que pidió Gus (historial)

- Rigor histórico. Que no se vea todo «rojo» en la capa de certeza: por eso existe `ambientacion`.
- Todo dibujado a tinta, como baires-interactivo.
- Controles de juego en el celular: joystick a la izquierda y acciones a la derecha.
- Un paseo en vuelo por los lugares importantes, en lugar de un juego.
- Más verde en el mapa: aguada verde en el pasto y los árboles, como en los planos iluminados a mano.
- Todas las manzanas llenas.
- «Tener mucho cuidado con todo… mucho respeto con cada detalle. Recuerda esto es historia» (25/11/2026).
- Línea de tiempo hasta hoy, con la opción libre (OpenStreetMap) para el presente, no Google (25/11/2026).
  Cada lugar lleva `anios` ([desde, hasta] o varios tramos) con fuente; el tejido de casas no cambia entre
  1867 y hoy porque no hay fuente cargada; en 2026 entran los edificios de OSM.
- Plaza Matriz prolija y documentada: en 1810 era tierra, sin árboles ni fuente; veredas de 3 varas con
  postes de madera; feria de verdura del lado sur (25/11/2026).
- Reemplazar las manzanas de ambientación por lotes reales de Capurro (libros 1 a 3) y usar el plano de
  del Pozo de 1812 para baluartes y murallas (25/11/2026).
- En 2026, que los edificios sean de hoy y no queden las texturas de 1800 (25/11/2026). Se hizo con
  OpenStreetMap: la planta y los pisos son reales, y las fachadas son genéricas modernas.
- Plaza Independencia y Monumento a Artigas en 2026 «bien con detalles» (25/11/2026): con OSM y fuentes.
- Poder caminar sin quedar atrapado, abrir puertas y ventanas, personajes históricos escondidos en lugares
  cerrados al azar con la ficha visible sólo de cerca, y disparar todos los cañones viendo la bala (25/11/2026).
- Un zip del proyecto para migrarlo a un repositorio de GitHub (25/11/2026).
- Rellenar los pozos que dejan la Ciudadela y las murallas demolidas; poder subir a un barco; luz adentro de
  las casas mostrando si hay un personaje o no; un modo juego con misiones y pistas (25/11/2026). Al final,
  un artículo de blog con las etapas del proyecto.
- Techos de 2026 (v0.10, Gus: «no son de tejas»): azoteas planas en grises de hormigón o membrana, color supuesto (OSM no lo tiene); antes usaban el material de azotea colonial, que en color salía como ladrillo.
- Baterías de la costa (v0.10): la normal hacia el agua medía 4 m en vez de 1 y las plataformas y cañones quedaban 16 m adentro del agua; corregido, con parapeto bajo «a barbeta» (supuesto).
- Plaza Matriz (v0.11, Gus: «mejorar la plaza matriz en 2026 y en 1800»): en 2026 la plaza, la Catedral y el Cabildo salían como en 1810 (tierra, feria y andamios). Ahora hoy tiene senderos, fuente, bancos (OSM), plátanos y faroles (fotos), y la Catedral y el Cabildo terminados; en 1810 la feria lleva canastos. Fuentes S60-S63.
- Personajes como cuadros (v0.11, Gus: «no hacer modelo los personajes… un cuadro flotante que dé respeto a la historia»).
- Escalinatas del Mausoleo (v35, Gus: «se ve raro»): ya no son tablas a nivel; se ven por un pozo de stencil (boca → borrar profundidad → peldaños, renderOrder 20-22; el target de tinta.js tiene stencil). Profundidad ~4,3 m: SUPUESTA.
- Edificios que faltaban en 2026 (v36, Gus: «faltan muchos edificios el puerto etc»): 7.310 huellas de Overture Maps (S64; tools/overture_bajar.py → tools/overture.mjs → data/overture2026.json), sólo las que no están en osm2026.json. Fuentes: OSM fuera de la consulta vieja, Microsoft ML Buildings, Google Open Buildings (licencia abierta; se le preguntó a Gus si las quiere: `FUENTES_EXTRA` en main.js). Sin altura: SUPUESTA. El contenedor llega a overturemaps-us-west-2.s3 por HTTPS (duckdb no: extensiones bloqueadas; se lee el parquet con pyarrow y pedidos Range).
- Plaza Independencia por etapas (v37, Gus: «entre 1877 y 2026… no había nada?»): explanada vacía 1877-1905, jardín de Thays desde 1905 (canteros, fuentes y palmeras en las posiciones de OSM: SUPUESTO que no se movieron), cantero circular 1905-1923, balasto 1905-1977, granito desde 1977 (fecha supuesta). S65. Hueco conocido: entre 1867 y 2026 el resto del Centro sigue siendo el catastro de 1867 (falta Palacio Estévez, edificios de borde, etc.).
- Teatro Solís (1856; alas 1874, supuesto) y Palacio Salvo (1928) en js/edificiosCentro.js, con planta de OSM; volúmenes aproximados (S66, S67). `W.reemplazos`: las casas de Capurro en su terreno se van ese año (grupos antes_*).
- Calles por época (v38, Gus: «solo veo un salto en 2026 en la calle»): `buildCallesPorEpoca` en hoy2026.js, sobre los ejes de hoy (S34): tierra hasta 1835, empedrado de cuña 1835-1920 (Ciudad Nueva desde 1867), asfalto 1920-2026 (S68, Cronología IMM). Adoquín de granito: sin fecha en fuentes, no se dibuja. Hueco: la Plaza Matriz sigue de tierra hasta 2026 (la fuente es de 1871, S60).
- v39 (Gus: «continuá del 1 al 5»): Palacio Estévez (S69; OSM way/386344066 sin nombre, ubicado por coordenadas) con miradores 1874-1880 y frontón con escudo desde 1880; `rellenoCentro` en edificiosCentro.js: plantas de hoy como casas de 2 plantas (SUPUESTO) fuera del tejido y de Capurro, desde 1867 (Ciudad Nueva), 1909 (puerto, S70) y 1935 (Rambla Sur, año supuesto), con la tierra ganada (`tierraGanada`) en esos años; Plaza Matriz con trazado desde 1851 y fuente desde 1871 (LUGAR plaza_matriz hasta 1851); Ciudadela: bandera española hasta 1814, artillería hasta 1836, ficha «Mercado Viejo» 1836-1877.
- v40 (Gus: «en años lo que dice ocultarlo, poner un ver eventos…» y «están raros todos esos edificios en la plaza independencia 2026»): el panel de Años muestra una línea y un botón «Ver eventos» que abre el modal con el hito, lo que no estaba y la lista de hitos (clic = ir al año). `paredes()` de edificiosCentro.js tenía los triángulos al revés (sólo se veían desde adentro): arreglado (Solís, Salvo, Estévez). Techo del Salvo sobre la mansarda retirada. main.js descarta huellas de Overture que no son de OSM con el centro dentro de la Plaza Independencia o la Plaza Matriz (Google tomaba el monumento por edificio).
- v41: el puerto de 2026 (js/puerto2026.js, tools/puerto.mjs, data/puerto2026.json, S71 OSM bajado desde el navegador de Gus con la API map.json porque Overpass da 406): grúas de muelle (forma genérica SUPUESTA, pluma al agua según el borde de costa más cercano), grúas antiguas, 12 tanques (altura SUPUESTA; tapan la huella de Overture), escollera, muelle con cinta, vías en uso y en desuso, y la tierra al norte del puerto (costa OSM 1250864166) en el suelo de hoy. Todo sólo en 2026 (no hay fecha). Gus: «desde 1836 a 1876 conviven las calles y la fortaleza»: el relleno y los empedrados a menos de 30 m del foso de la Ciudadela (margen SUPUESTO) entran en 1877 (`relleno_explanada`, `calles_empedrado_explanada`).
- v42 (Gus: «está raro ese desnivel en 2026»): el relieve de 1810 corta a cero en la costa de 1810 y en su cierre artificial del este (x = 1400): barrancos de hasta 40 m bajo la ciudad de hoy. tools/relieve.mjs ahora también escribe data/relieve_hoy.json (tierra de 1810 + costaHoy + tierra al norte del puerto, rampa sólo a la costa de hoy, grilla x -2200..1600, z -2000..900). js/relieve.js: `alturaHoy`; los grupos que empiezan en 1860 o después siguen ése. Los edificios de hoy2026 suben enteros (punto más bajo de su planta, paredes 3 m más abajo, `userData.sinRelieve`), ya no se tuercen.
- v43 (Gus: popup al abrir con su info, web y mail; y analytics): ventana de bienvenida (`showBienvenida` en js/main.js, foto fotos/autor.jpg, texto de Gus y gustavguez.com; el contacto es el formulario de Netlify, `showContacto`, sin publicar el mail) cada vez que se abre (v45; antes una vez por visitante y Gus no la volvía a ver; `?sinbienvenida` la salta en pruebas; v46: se reabre desde «Sobre el autor y contacto» en el menú ⋯; v47: «Entrar al mapa» hacía una vuelta de 360°; v49: giro a la Puerta; v50 (Gus): el mapa arranca mirando al este con la Ciudadela arriba y «Entrar» baja a la punta oeste de la calle San Carlos (z = 0) y la recorre como un dron (~35-75 m sobre el suelo) hasta quedar de frente a la Puerta (`irAPuerta`, `SAN_CARLOS`, v51: 2 + 6,5 s con velocidad en trapecio que frena largo en la Puerta; se corta si el usuario toca el mapa)); el mismo bloque queda al final de «Fuentes y método». Google Tag Manager GTM-N32H8SLD en index.html entre comentarios `analytics:inicio/fin`; se saca al generar artifact.html porque claude.ai no deja cargar scripts de terceros. Abajo, crédito a @mormonnegro con link a su visor (https://baires.mormon.garden) y al código.
- v48 (Gus: «los carteles poner una línea que apunte bien qué es y al pasar el mouse sobre el edificio resaltarlo»): cada cartel de lugar es `.ancla` (CSS2DObject) con el botón 30 px arriba y un palo con punto hasta donde un rayo vertical toca el propio grupo. En la vista de arriba, con mouse, el rayo bajo el puntero (contra todas las mallas, casas y suelo tapan) resalta el grupo con copias rojas translúcidas que comparten geometría (`resaltar(id)`), y su cartel se invierte; pasar sobre el cartel resalta el edificio. Clic sobre lo resaltado abre la ficha (no si fue arrastre ni doble clic).
- v51 (Gus: «acelerar un poco al recorrer San Carlos y frenar en la Puerta» y «al darle clic en los lugares históricos, info del lugar y una foto del lugar en ese año»): recorrido 2 + 6,5 s con velocidad en trapecio. 51 imágenes de época de dominio público (CdF y BN vía Commons, S72) en fotos/epoca/, listadas en js/fotosEpoca.js por grupo, con `anio`, o `rango` si no hay fecha exacta, o ninguno (sólo galería). La ficha (`showInfo`) abre con la más cercana al año de la línea de tiempo (`anioVista`, 1810 si está apagada) y avisa si está lejos («La imagen más cercana a 1810 es de 1858»); abajo, «Otras imágenes» en miniaturas que la cambian. Se bajaron con el navegador de Gus (fetch a la API de Commons, canvas a JPEG, dataURL en el resultado, que se guarda en un archivo de tool-results y se decodifica acá): el contenedor no llega a Wikimedia.
- v52 (Gus: «el Entrar dejarlo fijo, si no en el celular no se ve»): el botón «Entrar al mapa» va en `.empezar-pie`, pegado al pie de la ventana de bienvenida (position: sticky); el texto se desplaza por encima.
- v53 (Gus: «el buscador, al clickear un resultado, tiene que ir hasta el edificio, hacer zoom y dejarlo abierto»): BUG de fondo: en js/interfaz.js había dos `function ir` en el mismo ámbito (buscador y paseo) y ganaba la del paseo, así que elegir un resultado llevaba a una parada del paseo o fallaba; la del buscador ahora es `irResultado`. Para un lugar llama a `app.irALugar(id)` (js/main.js): vuela al grupo con distancia según su tamaño, corre el blanco para que la ficha no lo tape (izquierda en la compu, arriba en el celular), lo deja resaltado (`resaltadoFijo`, se suelta al cerrar la ficha) y abre la ficha; si el lugar no existía en el año elegido, `app.irAlAnio` prende la línea de tiempo en su primer año. El buscador indexa también todos los grupos con cartel (Solís, Salvo, Catedral, puerto…). `flyTo` usa reloj real. OJO pruebas: en Chromium sin GPU, con la ficha abierta en el celular, el lienzo sale en blanco arriba de la ficha (no se reproduce al ocultarla); falta confirmar en un teléfono real.
- v55 (Gus: «mejorar la parte gráfica del mapa, que tenga más impacto»): sólo el modo pintado; la tinta conserva su estilo. En js/tinta.js: `CIELO` (cielo con nubes, compartido por el agua y la página), `rio()` (olas, reflejo, sol y orilla con la distancia a la costa de 1810, textura que arma main.js), sillares y manchas en la piedra, pasto pajizo por manchones, sombras de nube; en la página, bruma según la distancia, sombra de rincones (`rincones`, 8 pares, 4 en el celular) y el este del modelo que se pierde en la bruma. El sol baja a 26° pintado y sigue a 36° en tinta (`orientarSol`). Cielo, nubes, reflejos y despiezo de la piedra son AMBIENTACIÓN (dicho en «Fuentes y método»). BUG corregido: el `polygonOffset` de la tierra, de lejos y de costado, tapaba las casas bajas de media ciudad en la vista de apertura; ahora se afloja con la distancia (`correrSuelo` en main.js) y el plano cercano de la cámara se aleja con la altura. Falta medir la fluidez en un teléfono real.
- v59, 2026 con datos medidos (29/12/2026, Gus: datos de Uruguay 3D, sólo 2026, Ciudad Vieja y Centro; «los comercios van como un edificio más, sin destacar marcas»):
  - `data/medidos2026.json` (`tools/medidos.mjs`; S79 siluetas, S80 alturas de 2024): 10.543 cuerpos que en su zona (`areas`) reemplazan a OSM y Overture. `data/suelo2026.json` (`tools/suelo2026.py`, S81; js/calles2026.js): calzadas, pasto, árboles y faroles. `data/comercios2026.json` (`tools/comercios2026.mjs`, S82): sólo el lugar de cada local, sin nombre ni rubro; el frente es genérico (`buildComercios` en js/hoy2026.js). Las tres herramientas leen la carpeta `data` del proyecto uruguay-3d de la Mac de Gus.
  - js/lugares2026.js: Mercado del Puerto, Aduana y Templo Inglés, con altura de 2024 y detalles a ojo de fotos (S84). Sólo en 2026, por pedido: antes de ese año sigue el relleno genérico. Las medidas a mano están en metros de Uruguay 3D y `U()` las pasa al modelo.
  - **Licencia de S80 SIN CONFIRMAR:** no se encontró escrita. Preguntarla a la Intendencia antes de publicar.
  - Relieve: `relieve_hoy.json` llegaba a x = 1600 y caía a cero en x = 1477 (el borde de la consulta de OSM): un barranco de hasta 45 m, los «picos». Ahora llega a x = 2450, con suelo (`ESTE_HOY` en js/data.js). De 1860 a 2025 la altura sigue cortada ahí (`alturaSiglo` en js/relieve.js), porque en esos años no hay suelo dibujado más al este. La grilla de 1810 no cambió.
  - S74 a S78 están reservadas para el asalto de 1807 (PR 6): por eso las de acá empiezan en S79. Los módulos que cambian llevan `?v=` en el importmap de index.html.
  - La Puerta de hoy (Gus: «pasan 2 calles, una por delante y otra por detrás»): desde 1959 `ubicarPuerta` (js/main.js) la pone donde la marca
    OSM, en la isla entre las dos calzadas de Juncal (`isla` en suelo2026.json: ejes de OSM, borde SUPUESTO). Queda a 35 m de la de 1810 y las
    fuentes dicen «pocos metros»: diferencia sin resolver, dicha en la ficha. Entre 1959 y 2025 se ve una sola calzada (S34 trae un solo eje).
  - Mausoleo (Gus: «la escalera está en el aire»): ya no sube de una pieza. Lo que lleva `userData.seguir` se apoya en la pendiente de punta a punta.
  - Lo nuevo aparece con rebote (Gus: «como de elástico… que no sea algo brusco»): js/aparecer.js y `uNace` en js/tinta.js. Una onda sale del
    centro de la vista; lo que se va se hunde y lo que llega crece. Es sólo del dibujo. Un material que no pasa por la tinta, o una malla con
    `userData.quieto`, aparece cuando llega la onda, sin crecer. Con prefers-reduced-motion no hay animación.
    Gus: «hacerlo para cada cambio de año, no solo en 2026»: la onda sale siempre (aro claro, y `saltito` en lo que sigue en pie). Los controles de la
    línea de tiempo pasan por `pedirAnio` (js/interfaz.js), que espera a que la onda llegue; `ponerAnio` cambia en el momento.
  - Falta: probar en un teléfono real; fechas con fuente firme para la Aduana y el Templo Inglés.
- v60, el asalto de 1807 (Gus, 26/12/2026: «Si y no Mergear dejarlo en un pr»; se publica el 3/2/2027, a los 220 años): recorrido de siete paradas en js/asalto.js, con los datos en `ASALTO` de js/data.js (S42, S74 a S78). Se abre desde el menú ⋯, desde la bienvenida o con `?recorrido=1807`. Usa el año 1807 y, al final, 2026; al salir vuelve al año de antes.
  - Las piezas van en grupos con `userData.recorrido = 'asalto'`: no salen en el buscador ni en la línea de tiempo, sólo en el recorrido. `W.tramoBrecha` es el muro sano que se esconde al abrirse la brecha. `userData.seguir` hace que el relieve suba cada vértice y no el objeto entero.
  - DOCUMENTADO: cantidad y distancia de los cañones, el tramo de la brecha, los cueros, las bajas del parte. SUPUESTO (lo dice cada parada): el punto exacto de baterías y brecha, la forma de todo, el lugar y el dibujo de los barcos. La flota NO bombardeó la muralla: el agua era poca y el sitio se hizo desde tierra. No se dibujan soldados ni banderas británicas.
  - `cubo_sur_viejo` (1761 a 1808) tapa el hueco anterior al Cubo del Sur de del Pozo. Las bajas españolas no coinciden entre fuentes: van las del parte y las otras quedan en la ficha.
  - Falta: cotejar las cifras de la London Gazette 16019 con la imagen de la página (se leyó por OCR) y una fuente española directa.
  - Pruebas sin GPU: el reloj avanza a lo sumo 0,05 s por cuadro, así que el recorrido va lentísimo; conviene llamar a mano a `W.animators` o a `__app.asalto.saltar(parada, toma)`.
  - «Tu esquina» y el recorrido no conviven: abrir uno cierra el otro. Los cambios de año del recorrido llaman a `ponerAnio`, así que también hacen la onda de js/aparecer.js.
- Caché: Cloudflare guarda los .js 4 horas. Los demás módulos llevan su `?v=` en el importmap de index.html (en/index.html lo copia): si cambia uno, subirlo o sumarlo ahí. Si se cambian js/main.js y js/tinta.js a la vez, subir el `?v=` en index.html, en/index.html, artifact.html y en el import de tinta.js, para que no se mezcle uno nuevo con uno viejo.
- Puerto (Gus: «del puerto usá Google también»): los depósitos ya vienen de Google Open Buildings; grúas y muelles necesitan Overpass por el navegador de Gus (el dispositivo estaba desconectado el 25/11 a las 17:40).
- Que el mapa arranque pintado (en color) por defecto, y poder apuntar el cañón: cerca de uno, la cureña gira (±35°) y el tubo se eleva (-3° a 20°) adonde mirás; E dispara (`W.apuntar` en world.js) (25/11/2026).
- Retratos reales en la ficha de cada personaje y la figura más realista; caminar sin trancarse; las piezas
  vacías con la sola luz de la puerta; poder subir al Muelle Viejo desde la tierra; barcos de la época con
  más detalle (25/11/2026).
