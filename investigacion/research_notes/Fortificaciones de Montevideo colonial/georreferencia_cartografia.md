# Georreferencia y cartografía histórica de Montevideo colonial (Ciudad Vieja, c. 1810)

> Nota de método (importante para quien use estas notas): desde este entorno estaban **bloqueados** por el proxy: nominatim.openstreetmap.org (403 / robots), overpass-api.de (403), wikidata.org (403 / url_not_found), la API de es.wikipedia (`api.php`, `rest_v1`), commons.wikimedia.org (url_not_found), davidrumsey.com y maps.princeton.edu (pantallas de verificación anti-bot). Tampoco se pudieron abrir los PDF largos de gub.uy (URL demasiado larga para el proxy). Por eso solo hay **3 coordenadas verificadas** (sacadas de infobox de en.wikipedia). El resto queda como laguna y se indica cómo obtenerlo. No se inventó ninguna coordenada.

## 1. Coordenadas WGS84 de puntos de anclaje

### Takeaway
Solo se pudieron verificar con fuente tres puntos (Puerta de la Ciudadela, Cabildo, Mercado del Puerto), todos con precisión de segundo de arco (~25–30 m). Los demás puntos (Mausoleo Artigas, esquinas de Plaza Independencia, Plaza Matriz, Catedral, Plaza Zabala, Cubo del Sur, Templo Inglés, Muralla Abierta, punta oeste, cruces de calles) **no se pudieron obtener** por el bloqueo de OSM/Wikidata y hay que sacarlos de OSM o del SIG de la IM en otro entorno.

### Cited Findings
| Punto | Lat | Lon | Precisión / nota | Fuente |
|---|---|---|---|---|
| Puerta de la Ciudadela (posición actual, reubicada en 1959 "a pocos metros" de la original) | -34.906500 | -56.200778 | DMS 34°54′23.4″S 56°12′2.8″W | [en.wikipedia – Gateway of the Citadel](https://en.wikipedia.org/wiki/Gateway_of_the_Citadel) |
| Cabildo de Montevideo | -34.906500 | -56.202694 | DMS 34°54′23.4″S 56°12′9.7″W | [en.wikipedia – Cabildo of Montevideo](https://en.wikipedia.org/wiki/Cabildo_of_Montevideo) |
| Mercado del Puerto | -34.9057 | -56.2117 | DMS 34°54′21″S 56°12′42″W (redondeado al segundo, ~±30 m) | [en.wikipedia – Mercado del Puerto](https://en.wikipedia.org/wiki/Mercado_del_Puerto) |

- La Puerta de la Ciudadela hoy está en un cantero junto a Plaza Independencia, en el arranque de la peatonal Sarandí. En 1877 se desmontó y pasó a ser portón trasero de la Escuela de Artes y Oficios (UTU, calle Gonzalo Ramírez). En 1959 se restauró y se trasladó al final de Sarandí, "a pocos metros de su emplazamiento original", con un contrafuerte de apoyo. Se volvió a restaurar en 2009. — [es.wikipedia – Puerta de la Ciudadela](https://es.wikipedia.org/wiki/Puerta_de_la_Ciudadela)
- En en.wikipedia la Puerta figura al oeste de Plaza Independencia, junto a la entrada de la peatonal Sarandí. El Mausoleo de Artigas es subterráneo, bajo el monumento, y se abrió el 19 de junio de 1977. — [en.wikipedia – Plaza Independencia](https://en.wikipedia.org/wiki/Plaza_Independencia)
- La Catedral Metropolitana está en Ituzaingó 1373, frente a Plaza Constitución (Matriz). La piedra fundamental es de 1790 y se consagró en 1804. Se atribuye a Tomás Toribio (autoría discutida). Ninguna de las dos Wikipedias da coordenadas en el texto extraído. — [en.wikipedia](https://en.wikipedia.org/wiki/Montevideo_Metropolitan_Cathedral), [es.wikipedia](https://es.wikipedia.org/wiki/Catedral_Metropolitana_de_Montevideo)
- Plaza Zabala ocupa el solar del Fuerte (Fuerte Grande / Casa de Gobierno colonial). La Casa de Gobierno se demolió por decreto de 1878 y la plaza se inauguró el 31-12-1890. El Fuerte de San José estaba más al noroeste y no quedan restos. — [es.wikipedia – Plaza Zabala](https://es.wikipedia.org/wiki/Plaza_Zabala)
- El tramo de muralla más largo que se conserva está en la esquina Bartolomé Mitre y Piedras (predio del Banco de Seguros). En un relevamiento de 1989 quedaban 341 m de muralla, y en 2008 se abrió un tramo al público. — [Baroffio, Seminario Cidades Fortificadas 2010 (PDF)](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf)
- La Ciudadela se construyó en el lado oeste de la actual Plaza Independencia, unos 500 m al este del sitio que había propuesto Petrarca (que estaba en el actual cruce 18 de Julio y Río Negro). — [Baroffio 2010](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf)

### Inferences
- La Puerta y el Cabildo tienen exactamente la misma latitud (34°54′23.4″) en Wikipedia. Es posible, pero también puede ser una coincidencia de redondeo, así que conviene verificarlo. Con esos valores, la Puerta queda unos 175 m al este del Cabildo (0.001916° × ~91.3 km/° a esta latitud), lo que encaja con unas 2–3 cuadras.
- Si una calle uniera de verdad dos puntos con la misma latitud, su rumbo sería 90°/270°. **No** hay que deducir de esto el rumbo de Sarandí, porque el Cabildo no está sobre el eje de Sarandí sino sobre Juan Carlos Gómez, frente a la plaza.
- Precisión: 0.1″ de latitud equivale a ~3 m, pero las coordenadas de Wikipedia suelen marcar el centroide del edificio y no un punto preciso. Hay que tratarlas como ±15–30 m.

### Gaps
- Faltan, por bloqueo, las coordenadas de: centro de Plaza Independencia / Mausoleo Artigas, esquinas de la plaza, centro de Plaza Matriz, fachada de la Catedral, centro de Plaza Zabala, Cubo del Sur, Templo Inglés, Espacio Muralla Abierta, punta oeste (Punta San José / Rambla 25 de Agosto) y los cruces Sarandí×Juncal, Sarandí×Ituzaingó, 25 de Mayo×Juncal y Reconquista×Juncal.
- Para obtenerlas, se recomienda en un entorno con acceso:
  - Consulta Overpass `node(around:…)` con `highway` + `name` para los cruces.
  - Nominatim `search?q=...&format=json`.
  - IM SIG: https://sig.montevideo.gub.uy/ o los geoservicios WFS de la IM (ejes de calles y manzanas en SIRGAS-ROU98 / UTM 21S, EPSG:32721 / 5382).

## 2. Rumbo de calle Sarandí y de las perpendiculares

### Takeaway
No se pudo obtener con fuente. Hay que calcularlo a partir de la geometría OSM de `way` "Sarandí" (o del eje de calles de la IM), con dos nodos extremos y el acimut geodésico.

### Cited Findings
- Ninguna fuente consultada da el rumbo numérico.

### Inferences
- Método recomendado: tomar los nodos de Sarandí en Juncal y en Ituzaingó (o en la Rambla) y calcular el acimut, por ejemplo con `pyproj.Geod(ellps='WGS84').inv`. Las perpendiculares (Juncal, Bartolomé Mitre, Juan Carlos Gómez, Ituzaingó, Treinta y Tres…) tienen rumbo +90°.
- No se da ningún valor para no inventarlo.

### Gaps
- El rumbo exacto queda pendiente de los datos OSM/IM, que estaban bloqueados.

## 3. Línea de costa c. 1810 vs. actual

### Takeaway
Las fuentes confirman a grandes rasgos que la muralla y las baterías corrían por el borde del agua en la bahía (norte) y el río (sur). Luego vinieron los rellenos del puerto (norte, obras de comienzos del s. XX) y de la Rambla Sur (sur, "comienzos del s. XX"). No se encontró ninguna cifra verificada del desplazamiento en metros.

### Cited Findings
- El frente de tierra se cerró, y hacia el río y la bahía las obras se completaron en la década de 1750. Había ocho baterías a orilla del agua (San Felipe → Fuerte de San José, San Francisco en la actual calle Yacaré, San Joaquín, Santo Tomás, Isla de Ratas) y un Cubo "sobre el agua" en la bahía. — [Baroffio 2010](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf)
- La Batería de San Francisco estaba en la actual calle Yacaré, lo que sirve como indicio de la costa norte antigua. — [Baroffio 2010](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf)
- La Rambla Sur se construyó a comienzos del s. XX y transformó el borde sur de Ciudad Vieja / Barrio Sur. La Rambla F. D. Roosevelt separa parte del puerto de Ciudad Vieja. — [en.wikipedia – Rambla of Montevideo](https://en.wikipedia.org/wiki/Rambla_of_Montevideo)
- Las Bóvedas se usaron como depósitos del puerto y desaparecieron a comienzos del s. XX. Eran 34 bóvedas a prueba de bomba, construidas desde 1794, y las dos primeras volaron en 1815. — [Baroffio 2010](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf)
- Fuentes candidatas para la historia del relleno portuario y la costa, que no se leyeron:
  - [FING – Historia del Puerto de Montevideo (PDF)](https://www.fing.edu.uy/sites/default/files/Historia%20del%20Puerto%20de%20Montevideo.pdf)
  - [Mata et al. 2020, "Espacios de cotidianidad al sur de Ciudad Vieja" (MEC)](https://www.gub.uy/ministerio-educacion-cultura/sites/ministerio-educacion-cultura/files/documentos/publicaciones/Espacios%20de%20cotidianidad%20al%20sur%20de%20Ciudad%20Vieja.%20Mata%20et%20al.%202020_compressed.pdf)
  - Mata et al. 2013, "El sistema de fortificación colonial de Montevideo…" (MEC, PDF; no se pudo abrir, URL demasiado larga)
  - [IM – "Segundo episodio: historia urbana y arqueología" (PDF)](https://montevideo.gub.uy/sites/default/files/biblioteca/segundoepisodiohistoriaurbanayarqueologia.pdf)

### Inferences
- Para el modelo, la costa de 1810 se puede trazar siguiendo el pie exterior de la muralla, las baterías y las Bóvedas, sobre un plano georreferenciado de c. 1812 (José del Pozo) o el de 1783. Todo lo que queda al norte de la línea Yacaré / Bóvedas y al sur del frente de la muralla sur es relleno posterior.

### Gaps
- Falta el desplazamiento cuantitativo en metros, tanto en el norte (puerto, obras de 1901–1909) como en el sur (Rambla Sur, años 1920–30). No se verificó con fuente.

## 4. Cartografía histórica digitalizada (1720–1830)

### Takeaway
Hay planos clave identificados: Petrarca 1719/1725/1730, Bougainville 1763, plano anónimo de 1783 (Museo Naval, Madrid; edición IGN), grabado de Brambila 1789 (expedición Malaspina), Bauzá 1789, plano de 1803 del ejido, plano francés de 1806 (RMG), atlas de las campañas inglesas 1806–07 (JCB), José del Pozo 1812, plano portugués de 1820 y Cisplatina c. 1817. No se pudo confirmar la licencia de la mayoría, ni encontrar las URL de PARES/BDH de los planos de Montevideo, por el bloqueo de esos sitios.

### Cited Findings
| Plano | Fecha | Autor | Escala | Dónde / URL | Licencia | ¿Ciudadela? |
|---|---|---|---|---|---|---|
| "Plano de la ciudad de Montevideo" | 1783 | Anónimo | Escala gráfica en varas castellanas | Original en el Museo Naval de Madrid (51×74,5 cm). Edición facsímil IGN 1990, sig. 12-L-25(60-MAPA10): [ficha IGN (PDF)](https://www.ign.es/web/catalogo-cartoteca/resources/pdfcards/card023404.pdf) | No indicada | Sí: muestra el primer tramo de contraescarpa ([Baroffio](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf)) |
| "[Montevideo]" (manuscrito), defensas, líneas de tiro y fondeadero | 1806 (papel con filigrana de 1805) | Anónimo, "dibujado por un francés" | ca. 1:37.500 | Royal Museums Greenwich, GREN85/13: [rmg.co.uk](https://rmg.co.uk/collections/objects/rmgc-object-542357) | Licencia comercial vía RMG Images | Escala pequeña, defensas generales |
| "Plan of the Harbour of Monte-Video… surveyed in the year 1789" (mapa 8 del atlas manuscrito de las campañas inglesas 1806–07) | 1789 (atlas de 1806–07) | Probablemente Felipe Bauzá | — | John Carter Brown Library, mostrado por el CdF: [cdf.montevideo.gub.uy/fotosexposicion/39165](https://cdf.montevideo.gub.uy/fotosexposicion/39165?page=2) | No indicada | Bahía y puerto |
| "Plano orizontal… bajo el tiro de Cañon de Montevideo… año 1803" (manuscrito, tinta y aguada sobre tela, 18,5×14,3 in) | c. 1803 | Anónimo | — | Comercio Barry Ruderman: [raremaps.com](https://raremaps.com/gallery/detail/56783hs/plano-orizontal-en-que-se-manifiesta-el-terreno-comprendido-) | Comercial | Solo el contorno de la Ciudadela y 151 edificios del ejido extramuros |
| "Plano da Cidade de Montevideo" (propietarios, arbolado) | 1820 (ocupación portuguesa) | No indicado | — | John Carter Brown Library: [jcblibrary.org](https://jcblibrary.org/news/montevideo-city-between-empires/) (imagen de baja resolución: [webp](https://nyc3.digitaloceanspaces.com/americanaplatform/media/images/Plano-da-cidade-de-Montevideo.width-465.format-webp.webp)) | No indicada | Muestra calles y fortificaciones, sin detalle confirmado |
| Otros planos citados por Baroffio: Petrarca 1719, 1725, 1730; Bougainville 1763 ("distorsionado"); grabado de Brambila 1789 (Malaspina, vista desde la Aguada); José del Pozo 1812; plano portugués de Cisplatina c. 1817 (base del grabado de Carlos Menck Freire) | — | — | — | Citados en [Baroffio 2010](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf), sin signatura de archivo | — | José del Pozo 1812 es el más cercano a c. 1810 |
| "Plano topográfico de la antigua ciudad…" (Risso, dibujado a mano) | s. XIX | Risso | — | [raremaps.com/…/65076](https://raremaps.com/gallery/detail/65076/hand-drawn-map-of-montevideo-plano-topografico-de-la-anti-risso) | Comercial | No verificado |
| Plano del Sitio Grande (Guerra Grande) | 1843–1851 | Anónimo (de la *Gran Enciclopedia del Uruguay*) | — | Commons File:PlanoMontevideoSitioGrande.JPG ([espejo](https://download.osmand.net/wiki/File:PlanoMontevideoSitioGrande.JPG)) | Dominio público (PD Mark 1.0) | Posterior a la demolición |
| Plano de Montevideo 1867 | 1867 | — | — | [File:PlanoMontevideo1867.jpg](https://www.wikipedia.com/wiki/File:PlanoMontevideo1867.jpg) | Probablemente PD (no verificado) | La Ciudadela todavía existía como mercado (demolida a fines de los años 1870) |

- Hay otra carta en la David Rumsey Map Collection ("Chart of the Rio de la Plata…"), pero no se pudo leer por la verificación anti-bot: [davidrumsey.com](https://www.davidrumsey.com/luna/servlet/detail/RUMSEY~8~1~351151~90118696:Chart-of-the-Rio-de-la-Plata--The-C)
- Hay un registro en Princeton de un mapa posiblemente georreferenciado (gisogm), que no se pudo leer: [maps.princeton.edu/catalog/princeton-g445cj13n](https://maps.princeton.edu/catalog/princeton-g445cj13n) y [geodata MIT](https://geodata.libraries.mit.edu/record/gisogm:edu.princeton.arks:cd1492d1a4ba)
- National Archives (UK), registro C4559951, sobre 1806–07: [beta.nationalarchives.gov.uk](https://beta.nationalarchives.gov.uk/catalogue/id/C4559951)
- Bridgeman tiene un "Montevideo 1805" manuscrito coloreado, con licencia comercial: [bridgemanimages.com](https://www.bridgemanimages.com/it/unknown-artist/montevideo-1805-coloured-manuscript/coloured-manuscript/asset/7295441)
- Sobre la Ciudadela: obras desde 1741 (primeras piedras en octubre), planta cuadrada, muros de granito de ~6 m, cuatro baluartes con 50 cañones y foso de 17 m de ancho y 13 m de profundidad. Según es.wikipedia se demolió totalmente en 1877. — [es.wikipedia – Ciudadela de Montevideo](https://es.wikipedia.org/wiki/Ciudadela_de_Montevideo). Las fuentes no coinciden en la fecha: Baroffio dice que en 1829 la Constituyente decidió la demolición, que en 1833 el predio pasó a ser mercado y que el resto se demolió a fines de los años 1870 ([Baroffio](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf)).

### Inferences
- Para georreferenciar el modelo c. 1810, el mejor candidato es el plano de José del Pozo de 1812, o como alternativa el de 1783 del Museo Naval. Los puntos de control serían la Catedral, el Cabildo, las esquinas de Plaza Matriz, Plaza Zabala (Fuerte) y la muralla de Mitre/Piedras.
- Las fichas de PARES devueltas por el buscador (show/21216 y 25987) resultaron ser de San Juan de Ulúa (MP-MEXICO,347BIS) y de Altagracia (MP-VENEZUELA,72), **no** de Montevideo. Los planos de Montevideo del AGI suelen estar en la serie MP-BUENOS_AIRES, pero no se pudieron localizar.

### Gaps
- No se obtuvieron URL ni signaturas verificadas de PARES (AGI MP-Buenos Aires), de la BDH (BNE), de la BNU, de la LoC ni de la British Library.
- La categoría de Commons "Old maps of Montevideo" no estaba accesible.
- No se confirmó la licencia de los planos de la JCB ni del CdF.

## 5. Fotografías y pinturas históricas (Ciudadela, murallas, portones, Bóvedas, Cubo del Sur)

### Takeaway
El CdF publica exposiciones con planos de 1806–07 y tiene una guía de su archivo, pero no se encontraron fichas concretas de fotos de la Ciudadela con licencia verificada. Solo se halló una foto moderna con licencia CC BY-NC.

### Cited Findings
- Foto moderna de los restos de la Puerta de la Ciudadela (Brittany Erwin), CC BY-NC 4.0: [worldhistorycommons.org/node/2569](https://worldhistorycommons.org/node/2569); imagen: https://worldhistorycommons.org/sites/default/files/IMG_1718.JPG
- Guía del archivo del CdF, útil para buscar fondos del s. XIX: [guiadelarchivocdf.pdf](https://montevideo.gub.uy/sites/default/files/biblioteca/guiadelarchivocdf.pdf)
- Foto en Commons "Cerro de Montevideo desde la ciudad. Año 1865", vista temprana del puerto: [File](https://Www.Wikipedia.org/wiki/File:Cerro_de_Montevideo_desde_la_ciudad._A%C3%B1o_1865_(no_watermark).jpg)
- La maqueta de la Ciudadela del Museo Histórico Municipal (Cabildo) es la imagen que ilustra es.wikipedia: [es.wikipedia](https://es.wikipedia.org/wiki/Ciudadela_de_Montevideo)
- Grabado de Brambila de 1789 (expedición Malaspina), con la vista de la muralla desde la Aguada: citado en [Baroffio 2010](https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf)

### Inferences
- Las fotografías de la Ciudadela tienen que ser anteriores a ~1877, así que en Uruguay su autor sería de dominio público (plazo vida + 50 años). Aun así, conviene confirmar la política de reutilización del CdF caso por caso.

### Gaps
- Faltan URL de fichas concretas del CdF, del Museo Histórico Nacional y de Commons (Category:Ciudadela de Montevideo) con fotos de la Ciudadela, los portones, las Bóvedas y el Cubo del Sur, por el bloqueo de Commons y por falta de resultados en el buscador.
