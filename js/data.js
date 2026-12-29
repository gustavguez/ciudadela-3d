// =====================================================================
//  DATOS HISTÓRICOS DEL MODELO — Montevideo amurallado, c. 1810
// ---------------------------------------------------------------------
//  Todo lo que se dibuja sale de este archivo. Para corregir el modelo
//  a medida que aparezcan fuentes nuevas, se edita aquí (coordenadas,
//  alturas, fechas, certeza, fuentes) sin tocar el código de render.
//
//  SISTEMA DE COORDENADAS (metros):
//   - Origen (0,0): cara exterior de la Puerta de la Ciudadela, sobre el
//     eje de la calle San Carlos (hoy Sarandí).
//   - +x: hacia el este (hacia la Ciudadela / actual Av. 18 de Julio),
//         paralelo a la calle San Carlos.
//   - +z: hacia el sur (Río de la Plata). -z: hacia el norte (bahía).
//   - Es un sistema "de cuadrícula": el norte verdadero está girado
//     unos 11° (ver GEO.gridRotationDeg). Valor aproximado.
//
//  CERTEZA:
//   'documentado' = posición y forma apoyadas en fuente directa
//   'aproximado'  = existencia documentada; forma/medidas estimadas
//   'conjetural'  = reconstrucción plausible sin fuente directa
// =====================================================================

export const META = {
  titulo: 'Montevideo amurallado',
  subtitulo: 'La Ciudadela y la ciudad colonial, c. 1810',
  epoca: 'c. 1810',
  version: '0.5.0',
  nota:
    'Se representa la plaza fuerte hacia 1810: Ciudadela terminada (1780), Bóvedas (1794-1806), ' +
    'Cubo del Sur (1808-1810, en obra), Iglesia Matriz consagrada en 1804 pero con torres y cúpula en ' +
    'construcción (se empezaron en 1809), y Cabildo sin terminar (sin el coronamiento, que es de 1867-69). ' +
    'v0.2: cuadrícula y fortificaciones reubicadas sobre las calles actuales según S13 y S11/S21. ' +
    'Las murallas se demolieron desde 1829-1833 y la Ciudadela en 1877.',
};

export const GEO = {
  // Coordenadas de la Puerta según Wikipedia (ubicación de la reconstrucción
  // de 1959, "con una leve diferencia" respecto de la original).
  origenLatLon: [-34.9065, -56.200778],
  // v0.5: CALCE CONTRA LAS CALLES DE HOY (tools/calce.mjs, S34). La traza de la Ciudad Vieja es la
  // colonial: se tomaron los ejes de 19 calles de la cartografía de la Intendencia (S34) y se buscó
  // el giro que las deja derechas. El norte de la cuadrícula (-z) está girado 21,85° AL OESTE del norte
  // verdadero (antes se usaba 11° al este, a ojo: estaba mal). Escala 1 (metros reales).
  // El corrimiento deja la calle San Carlos (Sarandí) en z = 0 y San Telmo (B. Mitre) en x = -106,
  // como en las versiones anteriores, así la Ciudadela no se mueve.
  // Método tomado del visor de Buenos Aires (S33): calzar la traza de hoy sobre la vieja.
  gridRotationDeg: -21.85,
  ajuste: { rotacion: -21.85, escala: 1, dx: 3.1, dz: 33.0 },
  calce: 'Dispersión de cada calle de hoy alrededor de su eje recto: 0,5 a 7 m (Piedras, Juncal y Reconquista, más curvas: 12 a 20 m).',
};

export const CERTEZA = {
  documentado: { color: '#2e9e5b', etiqueta: 'Documentado' },
  aproximado: { color: '#e0a800', etiqueta: 'Aproximado' },
  conjetural: { color: '#d0453a', etiqueta: 'Conjetural' },
  // Relleno genérico (casas generadas, barcos, terreno): no pretende reconstruir nada concreto.
  ambientacion: { color: '#c9c4ba', etiqueta: 'Ambientación genérica' },
};

// ---------------------------------------------------------------------
//  FUENTES
// ---------------------------------------------------------------------
export const FUENTES = {
  S1: { titulo: '"La Puerta de la Ciudadela" (Monumentos Montevideo)', autor: 'La Izquierda Diario', url: 'https://www.laizquierdadiario.com.uy/La-Puerta-de-la-Ciudadela', archivo: 'docs/referencias/textos/texto_puerta_ciudadela_laizquierdadiario.txt', tipo: 'texto' },
  S2: { titulo: 'Plano de Montevideo Colonial. Principales edificios y fortificaciones (ilustración, firma ilegible)', archivo: 'docs/referencias/imagenes/planos/plano_montevideo_colonial_bn.jpg', tipo: 'plano', nota: 'Base del trazado de costa, murallas y cuadrícula. Esquemático.' },
  S3: { titulo: 'Plano del Montevideo colonial (ilustración a color, libro)', archivo: 'docs/referencias/imagenes/planos/plano_montevideo_colonial_color.jpg', tipo: 'plano', nota: 'Ubica las Bóvedas "a la altura de Juan Carlos Gómez".' },
  S4: { titulo: 'Fotografía "Entrada del Mercado Viejo", 1868', archivo: 'docs/referencias/imagenes/fotos/foto_1868_entrada_mercado_viejo.jpg', tipo: 'foto', nota: 'La Puerta en su sitio original. Base de la forma del portal.' },
  S5: { titulo: 'Fotografía actual de la Puerta (Plaza Independencia)', archivo: 'docs/referencias/imagenes/fotos/foto_puerta_actual.jpg', tipo: 'foto' },
  S6: { titulo: 'Superposición de la Ciudadela sobre el catastro actual', archivo: 'docs/referencias/imagenes/planos/catastro_superposicion_ciudadela.jpg', tipo: 'plano', nota: 'Planta estrellada de 4 baluartes con revellín al este.' },
  S7: { titulo: 'Dibujo: el mercado visto desde el mirador de Juan M. Pérez', archivo: 'docs/referencias/imagenes/grabados/dibujo_mercado_desde_mirador.jpg', tipo: 'grabado' },
  S8: { titulo: 'Fotos de la Puerta en la Escuela de Artes y Oficios (1892-1959)', archivo: 'docs/referencias/imagenes/fotos/foto_puerta_en_escuela_1.jpg', tipo: 'foto' },
  S9: { titulo: 'Espacio Muralla Abierta (ponencia, VI Seminario de Ciudades Fortificadas, 2010)', autor: 'Eduardo Baroffio Burastero', url: 'https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2010_6sem_palestra_murallas_Baroffio_revisto_02.pdf', tipo: 'texto' },
  S10: { titulo: 'Caminatour Ciudad Vieja (folleto)', autor: 'Intendencia de Montevideo', url: 'https://montevideo.gub.uy/sites/default/files/documentos/caminatour-web.pdf', tipo: 'texto' },
  S11: { titulo: 'Gateway of the Citadel', autor: 'Wikipedia (EN)', url: 'https://en.wikipedia.org/wiki/Gateway_of_the_Citadel', tipo: 'texto' },
  S12: { titulo: '280 años de la construcción de la Ciudadela de Montevideo', autor: 'Daniel Torena, La Mañana (2021)', url: 'https://www.xn--lamaana-7za.uy/cultura/280-anos-de-la-construccion-de-la-ciudadela-de-montevideo', tipo: 'texto', nota: 'Leído parcialmente; los datos tomados de aquí deben verificarse.' },
  // --- v0.2 (investigación del 24/11/2026; ver investigacion/ y docs/FUENTES_Y_CERTEZA.md) ---
  S13: { titulo: 'Montevideo amurallada (con nomenclatura colonial y ubicación de cada obra sobre calles actuales)', autor: 'Héctor Tierno (2013)', url: 'https://hectortierno.blogspot.com/2013/08/montevideo-amurallada.html', tipo: 'texto', nota: 'Fuente principal de la v0.2 para calles y posición de baluartes, portones y cubos.' },
  S14: { titulo: 'Nomenclatura de la Ciudad Vieja (1778-1843)', autor: 'Héctor Tierno', url: 'https://www.hectortierno.org/DocApuntes/CiudadVieja_Nomeclatura.pdf', tipo: 'texto' },
  S15: { titulo: '"Acerca de patrimonios varios": la Ciudadela (cita el informe de Joseph Antonio de Borja: lado exterior de 70 toesas)', autor: 'Blog en Montevideo.com.uy (2009)', url: 'http://blogs.montevideo.com.uy/blognoticia_23865_1.html', tipo: 'texto' },
  S16: { titulo: 'El regreso de la Puerta de la Ciudadela (cita Mundo Uruguayo nº 2052, 1958: muros de 7 varas de espesor y 11 de alto, foso de 20 varas)', autor: 'Montevideo Antiguo', url: 'https://www.montevideoantiguo.net/el-regreso-de-la-puerta-ciudadela/', tipo: 'texto' },
  S17: { titulo: 'Visitando el Montevideo antiguo (reconstrucción virtual de J. Grompone: muralla de 12 varas)', autor: 'Revista Raíces', url: 'https://www.raicesuruguay.com/raices/visitando_mvdantiguo.html', tipo: 'texto' },
  S18: { titulo: 'Las fortificaciones de Montevideo (ponencia, I Seminario de Ciudades Fortificadas, 2005)', autor: 'Álvarez', url: 'https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2005_1sem_palestra_Alvarez_ponencia.pdf', tipo: 'texto' },
  S19: { titulo: 'Montevideo 300 años, Fascículo 03 (incluye el dibujo de Brambila "Montevideo desde la aguada", c. 1789-1794)', autor: 'Municipio C / Intendencia de Montevideo', url: 'https://municipioc.montevideo.gub.uy/sites/municipioc/files/300A-Fasciculo03.pdf', tipo: 'texto' },
  S20: { titulo: 'Complejo Cultural Muralla Abierta: historia del predio (escarpa y contraescarpa de San Pascual)', autor: 'MUMI, Intendencia de Montevideo', url: 'https://mumi.montevideo.gub.uy/complejo-cultural-muralla-abierta/historia-del-predio', tipo: 'texto' },
  S21: { titulo: 'Cabildo de Montevideo', autor: 'Wikipedia (ES)', url: 'https://es.wikipedia.org/wiki/Cabildo_de_Montevideo', tipo: 'texto' },
  S22: { titulo: 'Catedral Metropolitana de Montevideo', autor: 'Wikipedia (ES)', url: 'https://es.wikipedia.org/wiki/Catedral_Metropolitana_de_Montevideo', tipo: 'texto' },
  S23: { titulo: 'La Iglesia Matriz (historia de la obra, 1790-1804 y torres posteriores)', autor: 'Blog Memoria Viva (2008)', url: 'http://memoriaviva5.blogspot.com/2008/08/la-iglesia-matriz.html', tipo: 'texto' },
  S24: { titulo: 'Casa del Gobernador (Montevideo)', autor: 'Wikipedia (ES)', url: 'https://es.wikipedia.org/wiki/Casa_del_Gobernador_(Montevideo)', tipo: 'texto' },
  S25: { titulo: 'Casa de Comedias (Montevideo)', autor: 'Wikipedia (ES)', url: 'https://es.wikipedia.org/wiki/Casa_de_Comedias_(Montevideo)', tipo: 'texto' },
  S26: { titulo: 'Las Bóvedas', autor: 'Blog Montevideo Ciudad Vieja (2009) y Montevideo Antiguo', url: 'https://mvdciudadvieja.blogspot.com/2009/06/bovedas.html', tipo: 'texto', nota: 'También https://www.montevideoantiguo.net/las-bovedas/' },
  S27: { titulo: 'Evolución urbana de Montevideo en el siglo XVIII', autor: 'Emilio Luque Azcona (1999)', url: 'https://www.americanistas.es/wp-content/uploads/2024/07/s02-006-Luque-Azcona-Emilio-Evolucion-urbana-de-Montevideo-en-el-siglo-XVIII-un-mundo-de-frontera-luchas-y-contrabando-Simposio-de-Medina-1999.pdf', tipo: 'texto', nota: 'Manzanas de 100 varas, calles de 12 varas; casas de una planta con azotea o teja.' },
  S28: { titulo: 'Picturesque Illustrations of Buenos Ayres and Monte Video', autor: 'Emeric Essex Vidal (1820)', url: 'https://archive.org/details/picturesqueillus00vida', tipo: 'grabado', archivo: 'docs/referencias/imagenes/grabados/vidal_1820_monte_video_desde_el_fondeadero.jpg', nota: 'Acuarelas de época (dominio público). Consultado en la v0.6 (copia aportada por Gus): la lámina «Monte Video, from the anchorage outside the harbour» muestra la ciudad desde el río, con el Cerro a la izquierda. El texto describe casas de piedra y ladrillo de un piso con azotea y sin chimeneas, calles anchas sin empedrar y la Ciudadela con cuarteles «a prueba de bomba».' },
  S29: { titulo: 'Plano de la Ciudadela de San Felipe de Montevideo, con vista del frente principal y perfil (Montevideo, 28 de octubre de 1744)', autor: 'Diego Cardozo; Archivo General de Indias, MP-BUENOS_AIRES,56 (imagen: © Archivos Estatales, PARES)', url: 'https://pares.mcu.es/ParesBusquedas20/catalogo/description/16839', archivo: 'docs/referencias/imagenes/planos/cardozo_1744_ciudadela_1.jpg', tipo: 'plano', nota: 'Consultado en la v0.6 (copia aportada por Gus). Fuente primaria: confirma el nombre de cada baluarte (San Felipe y Santa Isabel del lado de la campaña, San Fernando y Santa Bárbara del de la puerta), el revellín frente a la campaña y la disposición del interior (leyenda A-R). Escalas de 30 toesas (plano) y 15 toesas (perfil). Lo colorado estaba hecho en 1744 y lo amarillo faltaba. El original es de dominio público; la imagen digital es de PARES: se cita, no se muestra en el visor.' },
  S37: { titulo: 'Plano de Montevideo de 1840 (manuscrito, con referencias A-O y nombres de las calles)', autor: 'Anónimo; fotocopia de un manuscrito de la colección de J. M. Fernández Saldaña (Biblioteca Nacional de Uruguay, D.02.218)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/6477', archivo: 'docs/referencias/imagenes/planos/plano_1840_montevideo.jpg', tipo: 'plano', nota: 'Aportado por Gus. Confirma los nombres coloniales de las calles y su orden (San Fernando, San Juan, San Joaquín, San Felipe, San Francisco, Santiago, San Benito, San Vicente, Santo Tomás, San José; San Miguel, San Luis, San Pedro, San Gabriel, San Carlos, San Sebastián, San Ramón). Ubica la Matriz, San Francisco, la Caridad, el Cabildo, el Fuerte, el Fuerte de San José, el Cuartel y el Mercado. Omite las fortificaciones del lado de la campaña «por estar acabado el derribo». Dominio público (1840).' },
  S38: { titulo: 'Demolición del Mercado Viejo (la Ciudadela), foto 0873FMHB', autor: 'Centro de Fotografía de Montevideo (CdF), Grupo de Series Históricas', url: 'https://cdf.montevideo.gub.uy/catalogo', archivo: 'fotos/demolicion_ciudadela.jpg', tipo: 'foto', nota: 'Licencia CC0 (dominio público), según los metadatos del archivo del CdF. Muestra los muros de mampostería de piedra durante la demolición de 1877-1879.' },
  S39: { titulo: 'Maqueta de la Ciudadela, foto 0341FMHA', autor: 'Centro de Fotografía de Montevideo (CdF), Grupo de Series Históricas', url: 'https://cdf.montevideo.gub.uy/catalogo', archivo: 'fotos/maqueta_ciudadela.jpg', tipo: 'foto', nota: 'Licencia CC0 (dominio público). Maqueta posterior (reconstrucción, sin autor ni fecha en los metadatos): cuarteles de dos plantas con arcos alrededor del patio, iglesia con cúpula enfrente de la puerta, revellín y contraescarpa. Se usa como apoyo, no como fuente primaria.' },
  S40: { titulo: 'Plano Catastro de Montevideo, secciones 1.ª a 4.ª (libros 1 a 4: plano de cada sección, planos de cada manzana y planillas de referencia)', autor: 'Catastro de Juan Capurro (c. 1865-1867)', archivo: '(PDF aportados por Gus: «Editado Catastro Capurro Libro 1.pdf» a «… Libro 4.pdf», 134, 172, 150 y 160 páginas)', tipo: 'plano', nota: 'Libro 1: el noreste de la Ciudad Vieja (de la Ciudadela a Misiones, de Rincón al norte). Libro 2: el noroeste (de Misiones al oeste, de Washington y Rincón al norte). Libro 3: el suroeste. Libro 4: el sureste, con la calle de la Brecha y el Cubo del Sur. Cada manzana tiene su plano lote por lote, con lo edificado en rosa, y una planilla con propietarios y medidas. Es de 1867: muchas casas son posteriores a 1810, pero los lotes suelen ser los coloniales. Dominio público. v0.7: 63 manzanas leídas con tools/capurro.py (data/capurro.json); quedan afuera las cortadas por calles diagonales o por la costa, las de tierra ganada al río después de 1810 y la del Mercado del Puerto (1865-1868). Las manzanas 19 y 20 están en el libro 5, que todavía no está.' },
  // --- Biblioteca Nacional de Uruguay (revisado el 25/11/2026) ---
  S41: { titulo: 'Plano de Montevideo en el Río de la Plata ... en que se manifiesta el orden de su defensa (manuscrito)', autor: 'Anónimo; Biblioteca Nacional, I.01.383 (s. f. (c. 1806-1807: la BN lo fecha «18--»))', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5495', archivo: 'docs/referencias/imagenes/planos/bn_c1806_orden_de_defensa.jpg', tipo: 'plano', nota: 'Lista numerada de las 16 baterías y obras con calibres y número de cañones (Ciudadela, San Luis, Cubo del Norte, Batería Nueva, del Muelle, San Francisco, Fuerte San José, San Carlos, San Joaquín, Santo Tomás, San Juan, Cubo del Sur, Rastrillo, Isla, Santa Bárbara al pie de la plaza) y los buques del puerto. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S42: { titulo: 'Monte-Video taken by assault, by the British forces ... Jany. 20th 1807', autor: 'John Luffman (Londres, 17 abr. 1807); Biblioteca Nacional (1807)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5577', archivo: 'docs/referencias/imagenes/planos/bn_1807_luffman_monte_video.jpg', tipo: 'plano', nota: 'Esquema: Ciudadela, Fuerte San Felipe, muelle y la brecha de 1807 al sur del Portón de San Juan; posición de las baterías británicas. Sin escala útil. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S43: { titulo: 'Plano de Montevideo por el coronel de ingenieros D. José M. Reyes', autor: 'José María Reyes; litografía Oriental, copia del original de la Biblioteca Pública; Biblioteca Nacional (1829)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5539', archivo: 'docs/referencias/imagenes/planos/bn_1829_reyes_plano_montevideo.jpg', tipo: 'plano', nota: 'Manzanas edificadas (rayado) de toda la Ciudad Vieja: la densidad de casas más cercana a 1810 de todo el catálogo. Ciudadela, Fuerte, Matriz, Cubo del Sur, batería y muelle. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S44: { titulo: 'Plano topográfico del pueblo de Montevideo', autor: 'J. M. Castaño, copia del de Bacle y Cía. (Buenos Aires, 1829); Biblioteca Nacional (1829)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5506', archivo: 'docs/referencias/imagenes/planos/bn_1829_castano_plano_topografico.jpg', tipo: 'plano', nota: 'Calles con sus nombres coloniales (San Ramón, San Sebastián, San Carlos, San Gabriel, San Pedro, San Luis, San Miguel; San Fernando a San José) y referencias A-O: Matriz, San Francisco, Caridad, Hospital, Aduana, Muelle, Cabildo, Cuartel, Mercado, Plaza, Fuerte, Fuerte San José. Omite las fortificaciones del lado de la campaña. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S45: { titulo: 'Plano de reforma de la traza de la plaza exterior del Mercado Viejo y de sus adyacencias (proyecto de C. Zucchi, decreto del 28 ene. 1837)', autor: 'Carlo Zucchi; Biblioteca Nacional (1837)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5596', archivo: 'docs/referencias/imagenes/planos/bn_1837_zucchi_plaza_mercado_viejo.jpg', tipo: 'plano', nota: 'Planta del Mercado (la Ciudadela) con escala en metros y las alineaciones del plan de J. M. Reyes; sirve para medir el cuadrado de la Ciudadela y su posición respecto del Cabildo. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S46: { titulo: 'Copia del plano topográfico de la Ciudadela con los terrenos y calles que la rodean, abrazando también parte de la nueva población', autor: 'Dirección General de Obras Públicas (copia fiel del original de su archivo); Biblioteca Nacional (copia del 14 may. 1866 de un original posterior a 1836)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5557', archivo: 'docs/referencias/imagenes/planos/bn_ciudadela_plano_topografico_copia_1866.jpg', tipo: 'plano', nota: 'La pieza más útil para la Ciudadela: planta del Mercado (cuarteles alrededor del patio), escala en varas, Antiplaza de la Ciudadela, Casa del Cabildo, Casa de Policía, calles San Carlos, San Gabriel y San Fernando, y las manzanas edificadas de la ciudad vieja en tinta oscura. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S47: { titulo: 'Plano que demuestra las reformas de la traza de la Ciudad que propone al Superior Gobierno la Comisión Topográfica con respecto al Mercado y sus inmediaciones', autor: 'Comisión Topográfica; Biblioteca Nacional (hay otra copia en alta resolución, handle 5523) (c. 1860)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5522', archivo: 'docs/referencias/imagenes/planos/bn_1860_reformas_mercado.jpg', tipo: 'plano', nota: 'Contorno del Mercado (D) y de las manzanas vecinas antes de la demolición; manzanas numeradas de la Ciudad Nueva. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S48: { titulo: 'Plano de la Plazoleta de la Ciudadela', autor: 'Dirección General de Obras Públicas; Biblioteca Nacional (c. 1860)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5538', archivo: 'docs/referencias/imagenes/planos/bn_1860_plazoleta_ciudadela.jpg', tipo: 'plano', nota: 'Lotes N.º 1 a 4 de la plazoleta frente a la Ciudadela, con su área y escala; dos lotes parecen rotulados «Foso»: sirve para ubicar el foso y el revellín (verificar en alta resolución). Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S49: { titulo: 'Plano topográfico de la ciudad y cercanías de Montevideo en el que se demuestra las posiciones de las fuerzas de la plaza y las del ejército sitiador', autor: 'Agrimensor Pedro Pico; Biblioteca Nacional (hay versión de 36 MB) (1846)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5610', archivo: 'docs/referencias/imagenes/planos/bn_1846_pico_plano_topografico.jpg', tipo: 'plano', nota: 'Costa, relieve y caminos de toda la bahía con escala en varas; baterías de la Defensa (San José, San Sebastián, etc.). Útil para la costa y el entorno, no para la ciudad. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S50: { titulo: 'Plano de Montevideo, antigua y nueva ciudad', autor: 'Anónimo; Biblioteca Nacional (versión original de 12 MB) (1848)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5632', archivo: 'docs/referencias/imagenes/planos/bn_1848_antigua_y_nueva_ciudad.jpg', tipo: 'plano', nota: 'Clave para el catastro: numera TODAS las manzanas de la Ciudad Vieja (1 a 122) con la misma numeración que Capurro (46 = Matriz, 25 = Cabildo, 54, 53, 47, 36...) y marca las secciones. Permite ubicar en el modelo cualquier manzana citada por número. Índice de calles con su nombre antiguo. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S51: { titulo: 'Colección «Planos Catastrales»: planos de lotes y casas de la «antigua ciudad» (manzanas 4, 16, 23, 29, 36, 61, 72, 86, 105, 108...)', autor: 'Agrimensores varios; Biblioteca Nacional (1865-1873)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/33802', tipo: 'plano', nota: 'Lotes y plantas de casas manzana por manzana (por ejemplo 33810: manzana 4, calle de la Ciudadela; 33879: manzana 36, Plaza Constitución; 33824 y 33828: manzana 61). Cada uno pesa 20-46 MB: bajarlos sólo cuando haga falta una manzana. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S52: { titulo: 'Plano de la ciudad de Montevideo y sus alrededores hasta el Paso Molino, el camino Larrañaga y el arroyo de los Pocitos', autor: 'P. D\'Albenas (litografía Lemercier) (1867)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5566', tipo: 'plano', nota: 'Plano general de la época del catastro de Capurro; referencia para calzar el trazado. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S53: { titulo: 'Último plano de Montevideo ampliado según los datos oficiales...', autor: 'G. Monegal (Mége y Aubriot) (1877)', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5588', tipo: 'plano', nota: 'Plano general del momento de la demolición de la Ciudadela. Dominio público (obra anterior a 1900); imagen de la Biblioteca Nacional: citar.' },
  S54: { titulo: 'Plano de la Ciudad de Montevideo (con «Explicación» de 16 lugares, 26 calles y 22 baterías)', autor: 'José del Pozo (firmado en Montevideo, marzo de 1812); manuscrito a pluma y acuarela, con sello del Depósito Topográfico de Ingenieros; Archivo General Militar de Madrid, URY-1/3', url: 'https://bibliotecavirtual.defensa.gob.es (registro 115531)', licencia: 'CC BY 4.0 (Biblioteca Virtual de Defensa)', archivo: '(PDF aportado por Gus: «pozo_1812_213254.pdf», 1 página)', tipo: 'plano', nota: 'Plano militar del sitio de 1812. Escala gráfica de 600 varas. Leyenda: lo lavado de amarillo es la fortificación proyectada por el lado del mar, no la hecha. Las calles calzan con el modelo con un error medio de 3 m (tools/pozo_fit.py), pero las obras fuera de la cuadrícula están dibujadas de forma esquemática (hasta 50-60 m de corrimiento: la Ciudadela, por ejemplo). Se usa para la existencia, el orden y los nombres de las baterías y de la línea de costa, no para medidas. Se usa con atribución, según su licencia CC BY 4.0.' },
  S55: { titulo: 'Iglesia y convento de San Francisco (San Bernardino): fechas de la demolición', autor: 'Blog Amigos del Museo San Bernardino; Revista Raíces, «Postales del Montevideo colonial»', url: 'http://amigosmuseosanbernardino.blogspot.com/ ; https://www.raicesuruguay.com/raices/postales_mvdcolonial.html', tipo: 'texto', nota: 'Una da 1838 y la otra 1863 (para la Bolsa de Comercio). El modelo toma 1863 para la iglesia: el claustro pudo cerrar en 1838 (conciliación conjetural).' },
  S56: { titulo: 'Edificios de OpenStreetMap (Centro y Ciudad Vieja de Montevideo)', autor: '© colaboradores de OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', licencia: 'ODbL 1.0 (Open Database License): uso libre con atribución', archivo: 'data/fuentes/osm_edificios_2026-11-25.json (respuesta de Overpass del 25/11/2026, bajada por Gus) → data/osm2026.json (tools/osm.mjs)', tipo: 'datos', nota: '1.011 edificios con su planta; 411 con altura (height o building:levels). Se usa sólo para el año 2026. Faltan muchos edificios en OSM: no se rellenan. Las fachadas del modelo son genéricas.' },
  S57: { titulo: 'Monumento a Artigas (artículo) y Monumento a Artigas (Montevideo Antiguo)', autor: 'Wikipedia en español; Montevideo Antiguo', url: 'https://es.wikipedia.org/wiki/Monumento_a_Artigas', url2: 'https://www.montevideoantiguo.net/monumento-a-artigas/', tipo: 'texto', nota: 'Consultado el 25/11/2026. Obra de Angelo Zanelli, fundida en Italia; inaugurada el 28 de febrero de 1923. «Entre el basamento y la escultura alcanzan los 17 metros». Zócalo escalonado y basamento de granito gris pulido; friso de bronce de casi 2 m con el Éxodo del Pueblo Oriental. Artigas con poncho, las riendas en la izquierda y las Instrucciones del Año XIII en la derecha. No dan la altura de cada parte ni las medidas en planta.' },
  S58: { titulo: 'Plaza Independencia (artículo)', autor: 'Wikipedia en inglés', url: 'https://en.wikipedia.org/wiki/Plaza_Independencia', tipo: 'texto', nota: 'Consultado el 25/11/2026. Mausoleo aprobado el 27/9/1974 e inaugurado el 19/6/1977, de los arquitectos Lucas Ríos Demalde y Alejandro Morón: dos anchas escalinatas de granito bajan a la cámara subterránea, y una mastaba de granito hace de lucernario. Guardia de honor de Blandengues. Palmeras y cuatro canteros a la francesa con fuentes (paisajismo de Carlos Thays, comienzos del siglo XX).' },
  S59: { titulo: 'Fotos del Monumento a Artigas y del Mausoleo (Wikimedia Commons)', autor: 'Felipe Restrepo Acosta (2016) y Mike Peel (2023), en Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/Category:Monumento_a_Artigas', licencia: 'CC BY-SA 4.0', tipo: 'foto', nota: 'Se miraron (no se copian) para las proporciones del pedestal (escalones, zócalo, cuerpo, friso, remate), para hacia dónde mira la estatua (al oeste, hacia la Ciudad Vieja: en las fotos tomadas con el Palacio Salvo a la izquierda y el Palacio Estévez a la derecha, el caballo va de perfil hacia la derecha) y para la escalinata hundida del mausoleo, con la mastaba al oeste. Medidas a ojo: APROXIMADAS.' },
  S60: { titulo: 'Plaza Matriz (artículo, sección «Fuente») y Constitution Square', autor: 'Wikipedia en español y en inglés', url: 'https://es.wikipedia.org/wiki/Plaza_Matriz', url2: 'https://en.wikipedia.org/wiki/Constitution_Square,_Montevideo', tipo: 'texto', nota: 'Consultado el 25/11/2026. Fuente de mármol de Juan Ferrari, reinaugurada el 18/7/1871 con el agua corriente (la primera es de 1867); descripción de estanque, platos y figuras. Plaza: descampado hasta fines del s. XVIII; trazado en diagonal, árboles, bancos y faroles en 1851. Fuente restaurada en 2011 (gub.uy).' },
  S61: { titulo: 'Fotos de la Plaza Constitución, la Catedral, el Cabildo y la fuente (Wikimedia Commons)', autor: 'Varios autores, en Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/Category:Plaza_Constitución,_Montevideo', tipo: 'foto', nota: 'Vistas el 25/11/2026 para medir a ojo y reconocer formas (plátanos, faroles, reja de la fuente, torres, pórtico y frontón). No se copian al modelo.' },
  S62: { titulo: 'Catedral Metropolitana de Montevideo (artículo)', autor: 'Wikipedia en español', url: 'https://es.wikipedia.org/wiki/Catedral_Metropolitana_de_Montevideo', tipo: 'texto', nota: 'Consultado el 25/11/2026. Piedra fundamental 1790, consagrada 1804; Bernardo Poncini le dio la fisonomía actual; catedral en 1878; sepulturas.' },
  S63: { titulo: 'Cabildo de Montevideo (MTOP) y Cabildo de Montevideo (artículo)', autor: 'Ministerio de Transporte y Obras Públicas; Wikipedia en español', url: 'https://www.gub.uy/ministerio-transporte-obras-publicas/comunicacion/publicaciones/cabildo-montevideo', url2: 'https://es.wikipedia.org/wiki/Cabildo_de_Montevideo', tipo: 'texto', nota: 'Consultado el 25/11/2026. Dos niveles, cuatro patios, dórico y jónico, cornisa, pretil y frontón de 1867-69; restauraciones 1957-59 y 2012-16.' },
  S64: { titulo: 'Overture Maps, tema buildings (release 2026-11-18.0)', autor: 'Overture Maps Foundation; datos de OpenStreetMap, Microsoft ML Buildings y Google Open Buildings', url: 'https://docs.overturemaps.org/guides/buildings/', tipo: 'datos', nota: 'Bajado el 25/11/2026 (tools/overture_bajar.py). Huellas de edificios; las de Microsoft y Google se detectaron en fotos satelitales con aprendizaje automático. Licencias: ODbL 1.0 (OSM, Microsoft) y CC BY 4.0 / ODbL (Google). Sin alturas en esta zona.' },
  S65: { titulo: 'Historia de la Plaza Independencia; Plaza de la Independencia (Inventario Patrimonial Ciudad Vieja); Plaza Independencia (Montevideo) (artículo); M. Montañez, «La memoria de Thays en Montevideo»', autor: 'Intendencia de Montevideo; Wikipedia en español; Margarita Montañez (CIC-BA)', url: 'https://montevideo.gub.uy/sites/default/files/biblioteca/historiadelaplazaindependencia.pdf', url2: 'https://es.wikipedia.org/wiki/Plaza_Independencia_(Montevideo)', url3: 'https://digital.cic.gba.gob.ar/bitstreams/4c4b0d2b-d864-4efc-89cf-d1ef717405d1/download', tipo: 'texto', nota: 'Consultado el 25/11/2026 (investigacion/research_notes/plaza_independencia_salvo_solis.md). 1878: demolición de la Ciudadela; hasta 1905 la explanada «completamente vacía»; Thays, proyecto del 1/8/1905: caminos sobre las medianas, cuatro canteros con estanque y un cantero circular grande en el centro; 33 palmeras; 1916-1923 fuente Los Ríos en el centro (las fuentes no concuerdan); 1923 Monumento a Artigas; 1977 Mausoleo.' },
  S66: { titulo: 'Teatro Solís: Intendencia de Montevideo (cultura e institucional), Inventario del Patrimonio de la Ciudad Vieja, Centro de Fotografía («170 años del Teatro Solís»), Wikipedia', autor: 'Intendencia de Montevideo; CdF; Wikipedia en español e inglés; F. Robles Cairo', url: 'https://montevideo.gub.uy/areas-tematicas/cultura-y-tiempo-libre/teatro-solis', url2: 'https://montevideo.gub.uy/sites/default/files/biblioteca/inventariodelpatrimoniodelaciudadvieja-teatrosolis.pdf', url3: 'https://es.wikipedia.org/wiki/Teatro_Sol%C3%ADs', tipo: 'texto', nota: 'Consultado el 25/11/2026 (investigacion/research_notes/plaza_independencia_salvo_solis.md). Garmendia y Clemente César; 1842-1856; alas de Rabu (fechas en conflicto, 1868-1885); peristilo de ocho columnas corintias con frontón; restauración 1998-2008. Sin planos ni alturas libres.' },
  S67: { titulo: 'Palacio Salvo: Wikipedia (es, en), Intendencia de Montevideo, Resolución MEC 1144/996, CTBUH, M. Bonicatto', autor: 'Wikipedia; Intendencia de Montevideo; IMPO; Council on Tall Buildings and Urban Habitat', url: 'https://es.wikipedia.org/wiki/Palacio_Salvo', url2: 'https://www.impo.com.uy/bases/resoluciones/1144-1996/1', url3: 'https://montevideo.gub.uy/areas-tematicas/turismo/palacio-salvo', tipo: 'texto', nota: 'Consultado el 25/11/2026. Mario Palanti; inaugurado el 12/10/1928; lote de 33,50 × 53,70 m; 31 plantas; torre en la esquina oeste con cúpula, linterna y faro; altura 95-120 m según la fuente. Sin planos libres.' },
  S68: { titulo: 'Cronología de Montevideo 1724-1990', autor: 'Intendencia Municipal de Montevideo (1990), copia en Montevideo Antiguo', url: 'https://montevideoantiguo.net/images/libros/cronologia/Cronologia_de_Montevideo.pdf', tipo: 'texto', nota: 'Consultado el 25/11/2026 (texto escaneado: algunos años ilegibles). Calles: 1835, se resuelve el empedrado; c. 1850, empedrado de cuña en la Ciudad Vieja y macadam o cuña en la Nueva; 1911, ley del asfaltado; 1920, asfalto y hormigón. Alumbrado: 1796 velas, c. 1852 gas, 1886 eléctrico.' },
  S69: { titulo: 'Estévez Palace (artículo)', autor: 'Wikipedia en inglés', url: 'https://en.wikipedia.org/wiki/Est%C3%A9vez_Palace', tipo: 'texto', nota: 'Consultado el 25/11/2026. Residencia de F. Estévez, de Manoel de Castel; terminada en mayo de 1874; comprada por el Estado en 1878; Casa de Gobierno desde el 25/5/1880 hasta 1985; reforma con frontón y escudo y sin los miradores; neoclásico, fachada dórica, pórtico de columnas. Coordenadas 34.907111 S, 56.199389 O.' },
  S70: { titulo: 'Puerto de Montevideo (artículo, copia de Wikipedia en español)', autor: 'Wikipedia en español (vía Hispanopedia)', url: 'https://es.hispanopedia.com/wiki/Puerto_de_Montevideo', tipo: 'texto', nota: 'Consultado el 25/11/2026. Primera piedra de las obras del puerto moderno el 18/7/1901; inauguración el 25/8/1909.' },
  S71: { titulo: 'OpenStreetMap: el puerto de Montevideo (grúas, tanques, escollera, muelle, cinta y vías)', autor: 'Colaboradores de OpenStreetMap (licencia ODbL)', url: 'https://www.openstreetmap.org/relation/2747806', tipo: 'datos', nota: 'API 0.6 (map.json) bajada el 26/11/2026; filtrado en data/fuentes/osm_puerto_2026-11-26.json y pasado al modelo con tools/puerto.mjs. OSM da el lugar de cada grúa (no el tipo ni el tamaño), la planta de tanques, escollera y muelle, y el trazado de las vías.' },
  S72: { titulo: 'Fotografías y grabados de época de Montevideo (1857-1954), en las fichas de los lugares', autor: 'Centro de Fotografía de Montevideo (CdF) y Biblioteca Nacional, vía Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/Category:Images_from_Centro_de_Fotograf%C3%ADa_de_Montevideo', tipo: 'foto', nota: 'Dominio público. Cada imagen lleva en la ficha su fecha según la fuente, su enlace a Commons y, si es del CdF, a su catálogo. Se eligen según el año de la línea de tiempo (js/fotosEpoca.js).' },
  S73: { titulo: 'Direcciones oficiales de Montevideo (números de puerta)', autor: 'Intendencia de Montevideo e Infraestructura de Datos Espaciales del Uruguay, vía OpenAddresses y Overture Maps (release 2026-12-16.0)', url: 'https://catalogodatos.gub.uy/dataset/ide-direcciones-geograficas-del-uruguay', licencia: 'Licencia de Datos Abiertos del Uruguay (con atribución)', archivo: 'data/fuentes/overture_direcciones_2026-12-16.json', tipo: 'datos', nota: 'Dónde está hoy cada número de puerta, para «Tu esquina en 1810» (tools/direcciones.mjs). Son las direcciones de hoy: no dicen nada de la numeración de 1810.' },
  // --- el asalto de 1807 (js/asalto.js) ---
  S74: { titulo: 'London Gazette Extraordinary n.º 16019 (13 abr. 1807): partes de Auchmuty y Stirling, con las listas de bajas', autor: 'Samuel Auchmuty y Charles Stirling (Montevideo, febrero de 1807)', url: 'https://www.thegazette.co.uk/London/issue/16019/data.pdf', tipo: 'texto', nota: 'Fuente primaria británica. La copia digital se lee mal en algunas cifras; las bajas del asalto se controlaron sumándolas contra el total impreso.' },
  S75: { titulo: 'The Autobiography of Lieutenant-General Sir Harry Smith, cap. I', autor: 'Harry Smith, oficial del 95 (ed. 1902; Project Gutenberg)', url: 'https://gutenberg.org/files/57094/57094-h/57094-h.htm', tipo: 'texto', nota: 'Testigo del asalto. Escribió sus memorias años después. Por la brecha entraban sólo tres hombres a la par.' },
  S76: { titulo: 'La toma de Montevideo por los británicos (ponencia, III Seminario de Ciudades Fortificadas, 2007)', autor: 'Carlos A. Bauzá Araújo', url: 'https://cidadesfortificadas.paginas.ufsc.br/files/2011/03/2007_3sem_palestra_La-toma-de-Montevideo-por-los-britanicos.pdf', tipo: 'texto', nota: 'Traduce los partes y las crónicas de The Times de abril de 1807.' },
  S77: { titulo: 'En los 200 años de la invasión inglesa al Plata (Humanidades, año VI, n.º 1, 2006)', autor: 'Oscar Abadie-Aicardi', url: 'https://dialnet.unirioja.es/descarga/articulo/2943678.pdf', tipo: 'texto', nota: 'Cita a Francisco Bauzá y a Pérez Castellano, que no se consultaron en forma directa.' },
  S78: { titulo: 'Battle of Montevideo (1807)', autor: 'Wikipedia en inglés', url: 'https://en.wikipedia.org/wiki/Battle_of_Montevideo_(1807)', tipo: 'texto', nota: 'Consultada el 26/12/2026: la muerte del capitán Renny y el fin de la ocupación en septiembre de 1807.' },
  S79: { titulo: 'Siluetas de edificios (consulta del 29/12/2026)', autor: 'Intendencia de Montevideo, Servicio de Geomática', url: 'https://montevideo.gub.uy/app/geoserver/ows?service=WFS&version=1.1.0&request=GetCapabilities', licencia: 'Licencia de Datos Abiertos del Uruguay (con atribución)', archivo: 'data/medidos2026.json (tools/medidos.mjs)', tipo: 'datos', nota: 'La planta de casi todos los edificios de la Ciudad Vieja y el Centro. Se usa sólo para el año 2026.' },
  S80: { titulo: 'Modelo Digital de Superficie 2024, hojas K-29-D-6-O y P', autor: 'Intendencia de Montevideo', url: 'https://imnube.montevideo.gub.uy/share/s/fIPLluw1TRuBoBCLJHNhBQ', archivo: 'data/medidos2026.json (tools/medidos.mjs)', tipo: 'datos', nota: 'La altura de los edificios de 2026 en la Ciudad Vieja y el Centro, medida desde un avión con una medida cada 10 centímetros. No se encontró escrita la licencia de estas hojas: falta confirmarla con la Intendencia.' },
  S81: { titulo: 'Aceras, espacios públicos, árboles y luminarias (consulta del 29/12/2026)', autor: 'Intendencia de Montevideo', url: 'https://montevideo.gub.uy/app/geoserver/ows?service=WFS&version=1.1.0&request=GetCapabilities', licencia: 'Licencia de Datos Abiertos del Uruguay (con atribución)', archivo: 'data/suelo2026.json (tools/suelo2026.py)', tipo: 'datos', nota: 'El borde de las veredas, el pasto de las plazas y el lugar de cada árbol y farol en la Ciudad Vieja y el Centro. Se usa sólo para el año 2026. Los que caían sobre la calzada se corrieron a la vereda más cercana.' },
  S82: { titulo: 'OpenStreetMap: comercios de la Ciudad Vieja y el Centro (consulta del 29/12/2026)', autor: 'Colaboradores de OpenStreetMap (licencia ODbL)', url: 'https://www.openstreetmap.org/copyright', licencia: 'ODbL 1.0', archivo: 'data/comercios2026.json (tools/comercios2026.mjs)', tipo: 'datos', nota: 'Sólo dónde hay un local con puerta a la calle. El nombre y el rubro no se guardan ni se muestran.' },
  S83: { titulo: 'Mercado del Puerto', autor: 'Wikipedia en inglés', url: 'https://en.wikipedia.org/wiki/Mercado_del_Puerto', tipo: 'texto', nota: 'Consultada el 29/12/2026: la inauguración del 10 de octubre de 1868 y las piezas de hierro hechas en Liverpool.' },
  S84: { titulo: 'Fotos del Mercado del Puerto (2016), la Aduana (2016 y 2023) y el Templo Inglés', autor: 'Felipe Restrepo Acosta (CC BY-SA 4.0), JacobinoWunsh (CC BY-SA 4.0) y Hoverfish (CC BY-SA 3.0), en Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:2016_Mercado_del_Puerto_de_Montevideo.jpg', tipo: 'foto', nota: 'Se usaron para mirar arcos, ventanas, columnas y colores. No se muestran en el visor. Los otros archivos: 2016_Aduana_de_Montevideo.jpg, Edificio_de_Aduanas_-_Montevideo.jpg y Anglican_Church,_Montevideo.jpg.' },
  S85: { titulo: 'Aduanas: 243 años de historia', autor: 'Ministerio de Economía y Finanzas del Uruguay', url: 'https://www.gub.uy/ministerio-economia-finanzas/comunicacion/noticias/aduanas-243-anos-historia', tipo: 'texto', nota: 'El concurso del edificio, que ganó Jorge Herrán. No da el año de la obra.' },
  S31: { titulo: 'Montevideo antiguo. Tradiciones y recuerdos (t. 1)', autor: 'Isidoro De María (1887-95; ed. 1957)', url: 'https://archive.org/stream/montevideo-antiguo-tomo-1-isidoro-de-maria-1957/MONTEVIDEO%20ANTIGUO%20TOMO%201%20%20Isidoro%20de%20Maria%201957_djvu.txt', tipo: 'texto', nota: 'Dominio público. ~300 casas de azotea de un piso y ~60 de alto hacia 1800; feria en la plaza; calles de tierra.' },
  S32: { titulo: 'Memoria histórica del Hospital de Caridad de Montevideo', autor: 'Comisión del Hospital (s. XIX)', url: 'https://archive.org/stream/b30471059/b30471059_djvu.txt', tipo: 'texto', nota: 'Lote de media cuadra al N con 50 varas de fondo; capilla iniciada en 1796.' },
  // --- v0.5 ---
  S33: { titulo: 'Buenos Aires, de 1867 a 1950 (visor 3D del plano topográfico de 1867; código MIT)', autor: '@mormonnegro', url: 'https://github.com/mormonnegro/baires-interactivo', tipo: 'texto', nota: 'Fuente de MÉTODO y de CÓDIGO, no de datos de Montevideo. Código adaptado (licencia MIT, con su crédito en cada archivo): el dibujo a tinta y su versión en color (src/tinta.js → js/tinta.js) y la pasada de contorno y papel (src/pagina.js → js/tinta.js). Ideas tomadas: el calce de la traza de hoy sobre la vieja, «Ver lo de hoy», el relieve con curvas de nivel municipales, los patios con árboles y aljibes, los frentes en múltiplos de varas, el dibujo bajo demanda, las mallas en trozos, la carga por etapas, el buscador, el juego de ubicar, la línea de tiempo y la separación entre dato y supuesto.' },
  S34: { titulo: 'Calles de Montevideo (cartografía de la Intendencia de Montevideo, pasada a formato OpenStreetMap en 2010)', autor: 'Intendencia de Montevideo; conversión del usuario de GitHub maxm', url: 'https://github.com/maxm/mvdgis', archivo: 'fuentes/hoy/montevideo-im-2010.osm', tipo: 'plano', nota: 'Ejes de las calles actuales con nombre. Base del calce de la cuadrícula (v0.5) y de «Ver lo de hoy».' },
  S35: { titulo: 'Curvas de nivel de Montevideo cada 2 m (GeoJSON)', autor: 'liber-dovat (github.com/liber-dovat/mapa-topologico, 2016)', url: 'https://github.com/liber-dovat/mapa-topologico', archivo: 'fuentes/relieve/montevideo_a2mts.geojson', tipo: 'plano', nota: 'Derivadas de un modelo de elevación de unos 90 m de resolución (por la grilla de 3 segundos de arco de sus vértices, probablemente SRTM): mide el suelo de hoy con edificios y rellenos. Sirve para la forma general de la loma, no para el detalle.' },
  S36: { titulo: 'Espacios de cotidianidad al sur de Ciudad Vieja', autor: 'Mata et al. (2020), MEC', url: 'https://www.gub.uy/ministerio-educacion-cultura/sites/ministerio-educacion-cultura/files/documentos/publicaciones/Espacios%20de%20cotidianidad%20al%20sur%20de%20Ciudad%20Vieja.%20Mata%20et%20al.%202020_compressed.pdf', tipo: 'texto', nota: 'Aljibes de patio rectangulares y abovedados (pp. 121-122); colores de revoques (s. XIX).' },
  S30: { titulo: 'Montevideo fortificado "de cubo a cubo"', autor: 'CIPETUR', url: 'https://www.cipetur.com/index.php/espacio-de-socios/item/344-montevideo-fortificado-%E2%80%9Cde-cubo-a-cubo%E2%80%9D', tipo: 'texto' },
};

// ---------------------------------------------------------------------
//  TERRITORIO (trazado sobre S2, convertido a metros)
// ---------------------------------------------------------------------
// Costa norte (bahía), de oeste a este, y costa sur (Río de la Plata), de este a oeste.
// La ciudad de hoy al este de lo que cubría la consulta de OSM (que cierra en x = 1477): un rectángulo de tierra firme hasta
// donde llegan los edificios de Overture (x 2425). Sólo da suelo y altura en 2026 (js/hoy2026.js, tools/relieve.mjs).
export const ESTE_HOY = { x0: 1470, x1: 2450, z0: -1459.5, z1: 1497.8 };
export const COSTA = {
  certeza: 'aproximado',
  fuentes: ['S2', 'S13'],
  nota: 'Trazada sobre S2 y corrida hasta 39 m al oeste (v0.2) para coincidir con los puntos de control de GEO. Sigue siendo esquemática.',
  norte: [[-1159.9, -262.7], [-1141.9, -340.9], [-1079.9, -365.6], [-988, -386.6], [-852.4, -418.6], [-719.1, -429.6], [-556.2, -440.6], [-476.1, -451.6], [-341, -471.6], [-236.5, -467.6], [-120.8, -449.6], [-42, -438.6], [90, -409.6], [224, -422.6], [600, -438.6], [1400, -478.6]],
  sur: [[1400, 531.8], [600, 481.8], [224, 452.8], [-120.8, 425.8], [-341, 389.8], [-442.7, 362.8], [-510.6, 336.8], [-624.6, 284.8], [-713.3, 273.8], [-782.2, 217.8], [-920.6, 162.8], [-1014.9, 109.5], [-1081.9, 16.6], [-1126.9, -104.5]],
};

// ---------------------------------------------------------------------
//  CUADRÍCULA DE CALLES (nombres coloniales)
// ---------------------------------------------------------------------
// Pitch de 94 m (manzana ~84 m + calle ~10 m): medido sobre S2. El ancho de
// calle y la medida de manzana en varas no están confirmados (CONJETURAL).
export const CUADRICULA = {
  // Manzanas de 100 varas (83,6 m) y calles de 12 varas (10 m): paso ≈ 94 m (S27, S13).
  // La cuadrícula sigue la "curva solar" de las Leyes de Indias: no está alineada al norte.
  paso: 94,
  anchoCalle: 10,
  certeza: 'aproximado',
  fuentes: ['S2', 'S13', 'S14', 'S27'],
  nota: 'Nombres puestos en 1778 y sustituidos por los actuales en 1843 (S13, S14).',
  // Calles paralelas a la costa (este-oeste). Posición: zs[k] (v0.5, medida).
  longitudinales: [
    { k: -4, nombre: 'San Miguel', actual: 'Piedras', certezaActual: 'documentado' },
    { k: -3, nombre: 'San Luis', actual: 'Cerrito', certezaActual: 'documentado' },
    { k: -2, nombre: 'San Pedro', actual: '25 de Mayo', certezaActual: 'documentado', nota: 'Conducía al Portón de San Pedro.' },
    { k: -1, nombre: 'San Gabriel', actual: 'Rincón', certezaActual: 'documentado', nota: 'Al oeste de San Francisco (Zabala) la misma línea se llamaba San Diego (hoy Washington).', oeste: { nombre: 'San Diego', actual: 'Washington', desdeX: -576 } },
    { k: 0, nombre: 'San Carlos', actual: 'Sarandí', certezaActual: 'documentado', nota: 'Antes "Calle de la Carrera"; San Carlos a fines del s. XVIII; Sarandí desde 1843 (S10).' },
    { k: 1, nombre: 'San Sebastián', actual: 'Buenos Aires', certezaActual: 'documentado' },
    { k: 2, nombre: 'San Ramón', actual: 'Reconquista', certezaActual: 'documentado' },
  ],
  // Calles transversales (norte-sur), de este a oeste. Posición: xs[i] (v0.5, medida).
  transversales: [
    { i: 0, nombre: 'San Telmo', actual: 'Bartolomé Mitre', certezaActual: 'documentado' },
    { i: 1, nombre: 'San Fernando', actual: 'Juan Carlos Gómez', certezaActual: 'documentado', nota: 'Lado este de la Plaza Matriz (frente del Cabildo).' },
    { i: 2, nombre: 'San Juan', actual: 'Ituzaingó', certezaActual: 'documentado', nota: 'Lado oeste de la Plaza Matriz (frente de la Iglesia Matriz).' },
    { i: 3, nombre: 'San Joaquín', actual: 'Treinta y Tres', certezaActual: 'documentado' },
    { i: 4, nombre: 'San Felipe', actual: 'Misiones', certezaActual: 'documentado' },
    { i: 5, nombre: 'San Francisco', actual: 'Zabala', certezaActual: 'documentado' },
    {
      i: 6, nombre: 'Santiago', actual: 'Solís', certezaActual: 'documentado',
      // v0.5: el calce mostró que Solís y Alzáibar son la MISMA línea (a 4 m una de otra): Solís al norte
      // de Washington/Rincón y Alzáibar al sur. Hasta la v0.4 el modelo tenía una calle de más.
      sur: { nombre: 'San Agustín', actual: 'Alzáibar', desdeZ: -102 },
      nota: 'Al sur de San Gabriel (Rincón) la misma línea se llamaba San Agustín (hoy Alzáibar). Dónde cambiaba el nombre en 1810 no está verificado.',
    },
    { i: 7, nombre: 'San Benito', actual: 'Colón', certezaActual: 'documentado' },
    { i: 8, nombre: 'San Vicente', actual: 'Pérez Castellano', certezaActual: 'documentado' },
    { i: 9, nombre: 'Santo Tomás', actual: 'Maciel', certezaActual: 'documentado' },
    { i: 10, nombre: 'San José', actual: 'Guaraní', certezaActual: 'documentado' },
  ],
  // v0.5: posición de cada calle medida sobre la cartografía de la Intendencia (S34) con tools/calce.mjs.
  // Las cuadras no son todas iguales: entre B. Mitre y J. C. Gómez hay 82 m; entre las demás, 89 a 102 m.
  xs: [-106, -187.6, -287.6, -388.0, -483.2, -578.5, -674.7, -772.8, -871.2, -966.0, -1059.9],
  zs: { '-4': -384.6, '-3': -295.3, '-2': -199.5, '-1': -102.4, 0: 0, 1: 97.5, 2: 199.8 },
  // Juncal (borde oeste de la Plaza Independencia) queda en x ≈ +4 (calle curva).
  xTransversal(i) { const a = this.xs; if (i < 0) return a[0] - 95 * i; if (i < a.length) return a[i]; return a[a.length - 1] - 95 * (i - a.length + 1); },
  zLongitudinal(k) { const z = this.zs[k]; if (z !== undefined) return z; return k < -4 ? this.zs['-4'] + 95 * (k + 4) : this.zs[2] + 95 * (k - 2); },
};

// ---------------------------------------------------------------------
//  CIUDADELA (1741-1780)
// ---------------------------------------------------------------------
export const CIUDADELA = {
  id: 'ciudadela',
  nombre: 'Ciudadela de Montevideo',
  anios: [1741, 1877], // línea de tiempo: de la piedra fundamental a la demolición del Mercado Viejo (S38)
  fechas: 'Piedra fundamental 1741 (Diego Cardozo); interior terminado 1780; mercado desde 1835; demolida 1877.',
  certeza: 'aproximado',
  fuentes: ['S1', 'S6', 'S9', 'S10', 'S11', 'S12', 'S15', 'S16', 'S17', 'S29', 'S38', 'S39', 'S41', 'S45', 'S46'],
  descripcion:
    'Fortaleza de planta cuadrada con cuatro baluartes en las esquinas, foso seco y revellín, ' +
    'que ocupaba la mitad oeste de la actual Plaza Independencia. El foso era seco: a fines de la década de 1740 estaba "terminado su perímetro y rebellín, rodeados de su foso seco" (S9). La puerta miraba a la ciudad, ' +
    'hacia la actual Peatonal Sarandí, con puente levadizo sobre el foso. Frente a la puerta, ' +
    'del lado opuesto, estaba la iglesia (donde hoy está el monumento a Artigas). El plano de Diego Cardozo de 1744 (S29) ' +
    'muestra cuarteles de bóveda para diez compañías a lo largo de las cortinas, la iglesia con las casas del capellán y del ' +
    'gobernador del lado de la campaña, alojamiento de oficiales y cocinas a los lados de la puerta, y un almacén en cada ' +
    'baluarte de ese lado.',
  fotos: [
    { archivo: 'fotos/maqueta_ciudadela.jpg', pie: 'Maqueta de la Ciudadela (reconstrucción posterior).', autor: 'Centro de Fotografía de Montevideo, 0341FMHA', licencia: 'CC0', url: 'https://cdf.montevideo.gub.uy/catalogo' },
    { archivo: 'fotos/demolicion_ciudadela.jpg', pie: 'La demolición del Mercado Viejo, que había sido la Ciudadela: muros de mampostería de piedra.', autor: 'Centro de Fotografía de Montevideo, 0873FMHB', fecha: 'c. 1877-1879', licencia: 'CC0', url: 'https://cdf.montevideo.gub.uy/catalogo' },
  ],
  // Geometría. Lado exterior: "no excede 70 toesas" (informe de Borja, S15) ≈ 136 m.
  // Foso de 20 varas ≈ 17 m (S16). Baluartes y cortinas: sin medidas publicadas (conjetural).
  // v0.6: 140 m. Cardozo 1744 (S29) da unas 72 toesas (≈140 m) y la planta del Mercado con escala en varas (S46,
  // copia de 1866) da un cuadrado de unos 91 m entre cortinas y un patio de 58 × 64 m, que con el retiro de 26 m
  // también lleva a ≈140 m de punta a punta. Borja (S15) decía «no excede 70 toesas» (≈136 m).
  ladoExterior: 140,      // de punta a punta de baluarte
  // v0.6: retiro y hombro medidos en el plano de Cardozo de 1744 (S29), con su escala de 30 toesas y
  // llevados a los 136 m de lado (en el plano da unas 72 toesas, ≈140 m). Aproximados (±10 %).
  retiroCortina: 26,      // distancia de la línea de puntas a la cortina (v0.5: 22, supuesto)
  hombro: { u: 33, v: 12 },// fin de la cara del baluarte (u desde el centro del lado; v0.5: 30, 8, supuestos)
  terraplen: 14,          // ancho del terraplén interior
  alturaMuro: 5.2,        // nivel del terraplén sobre el terreno
  alturaParapeto: 1.5,
  profundidadFoso: 4.0,
  anchoFoso: 17,
  notasMedidas:
    'Altura total del muro desde el fondo del foso ≈ 9,2-10,8 m: 11 varas (S16), 12 varas (S17), "diez metros" (S10). ' +
    'Muros de granito gris de unas 7 varas (≈6 m) de espesor (S16). 50 bocas de fuego: 22 hacia la campaña y 28 hacia la ciudad (S12, S16). ' +
    'La foto de 1868 (S4, con el foso ya rellenado) muestra el muro unos 6-7 m sobre el suelo, por eso ' +
    'se usa 5,2 m + 1,5 m de parapeto sobre el terreno y 4 m de foso. S10 menciona "13 m de profundidad" ' +
    'para el foso (15 varas en S16): dato no conciliado. Lado exterior 136 m (70 toesas, S15). ' +
    'El revellín lo dibuja Cardozo en 1744 (S29) frente a la cortina de la campaña. Lado exterior: Borja da 70 toesas (S15); ' +
    'medido en el plano de Cardozo da unas 72 (≈140 m); se deja 136 m. El perfil de Cardozo acota 24 pies (≈6,7 m) de muro: ' +
    'no queda claro desde qué nivel, así que no se cambió la altura. Las formas de los baluartes salen de ese plano; las alturas, no.',
  baluartes: [
    { esquina: 'NO', nombre: 'Baluarte de San Fernando (del Príncipe)' },
    { esquina: 'NE', nombre: 'Baluarte de Santa Isabel (de la Reina)' },
    { esquina: 'SE', nombre: 'Baluarte de San Felipe (del Rey)' },
    { esquina: 'SO', nombre: 'Baluarte de Santa Bárbara (de la Princesa)' },
  ],
  notaBaluartes: 'Nombres por esquina confirmados en el plano de Diego Cardozo de 1744 (S29): A San Felipe y B Santa Isabel del lado de la campaña; C San Fernando y D Santa Bárbara del lado de la puerta, que coincide con S13. Forma de caras y flancos medida en ese plano (aproximada). El revellín, al este hacia la campaña, está en Cardozo y en Baroffio (S9: "perímetro y rebellín, rodeados de su foso seco"); su tamaño es aproximado. Interior de dos cuerpos con escaleras en los ángulos NE y SE y capilla en el centro del lado este, frente a la puerta (S31). Las baterías de los baluartes tenían nombre propio: el plano de José del Pozo de 1812 (S54) llama San Diego a la del NE, San Felipe a la del SE, Santa Bárbara a la del SO y Concepción a la del NO, y marca dentro de la Ciudadela los «cuarteles a prueba de bomba».',
};

export const PUERTA = {
  id: 'puerta',
  nombre: 'Puerta de la Ciudadela',
  // línea de tiempo: en su lugar hasta que se desarmó (1877) y de nuevo desde 1959, a pocos metros (S1, S16);
  // entre 1892 y 1959 estuvo en la Escuela de Artes y Oficios, fuera del modelo.
  anios: [[1746, 1877], [1959, null]],
  fechas: 'c. 1746-1760 (portada de la Ciudadela). Desmontada 1877; rearmada 1892 en la Escuela de Artes y Oficios; trasladada a Plaza Independencia 1959-1960.',
  certeza: 'documentado',
  fuentes: ['S1', 'S4', 'S5', 'S8', 'S11', 'S16', 'S56'],
  descripcion:
    'Portada de piedra con vano de arco, dos columnas toscanas sobre pedestales, entablamento, ' +
    'frontón curvo con una pequeña abertura en arco en su cúspide, remate central y dos jarrones ' +
    'laterales. En el centro, la tarja con el escudo de armas de la Corona (sustituido por una ' +
    'ventana en 1892 y hoy por una lápida lisa). Desde 1959 se dibuja donde la ubica OpenStreetMap (S56), entre las dos ' +
    'calzadas de Juncal: una pasa por delante y la otra por detrás. En el modelo queda a unos 35 m de la de 1810, y las ' +
    'fuentes hablan de pocos metros (S1, S16): alguna de las dos posiciones tiene ese error.',
  medidas: { anchoTotal: 9.0, vanoAncho: 3.6, vanoAlto: 4.8, entreEjesColumnas: 6.6, pedestal: 1.4, columnaTope: 7.8, entablamento: [7.8, 8.8], fronton: 10.8, remate: 12.2 },
  notasMedidas:
    'Medidas estimadas por proporciones en S4 (1868) y S5 (actual), usando personas como escala. ' +
    'Las dos fotos difieren ~20% en la altura relativa del vano (la reconstrucción de 1892 bajó el frontón ' +
    'según S1). Se usan valores intermedios: ±15%.',
  escudo: 'conjetural',
  notaEscudo: 'Ninguna fuente consultada describe la tarja original (en 1892 se cambió por una ventana). Se dibujan las armas reales de los Borbones como en otras puertas y fuertes de la época: cuartelado de Castilla y León, Granada en punta, escusón de Borbón con tres lises, corona real y collar del Toisón. CONJETURAL.',
};

// ---------------------------------------------------------------------
//  MURALLAS Y OBRAS DEL FRENTE DE TIERRA
// ---------------------------------------------------------------------
export const MURALLAS = {
  certeza: 'aproximado',
  fuentes: ['S9', 'S13', 'S17', 'S20', 'S30'],
  altura: 7.5, ancho: 8, parapeto: 1.4,
  nota:
    'v0.2: trazado reubicado sobre las calles actuales según S13. De norte a sur: Cubo del Norte (Rambla 25 de Agosto ' +
    'y B. Mitre) → Baluarte de San Pascual (Piedras/Juncal/25 de Mayo/B. Mitre) → Portón de San Pedro (25 de Mayo entre ' +
    'B. Mitre y Juncal) → Baluarte de San Luis (Rincón y Juncal) → Ciudadela → Baluarte de San Sebastián (Buenos Aires y ' +
    'B. Mitre) → Parque de Artillería (Reconquista y J. C. Gómez) → Portón de San Juan → Cubo del Sur. Escarpa de ~12 varas ' +
    '(≈10 m) desde el fondo de un foso seco tallado en la roca en el sector norte (S9, S17); aquí 7,5 m sobre el terreno. ' +
    'v0.6: foso seco y contraescarpa del tramo norte (1794-1806), de 2,5 m bajo el terreno para dar unos 10 m de escarpa; el ancho (17 m) es supuesto. El del sur no se dibuja: en 1810 no estaba terminado (contraescarpa de 1817).',
  // Tramo norte: del Cubo del Norte hacia la Ciudadela (cortado por el Portón de San Pedro)
  norte: [[[-106, -434.6], [-98, -388.6], [-80, -331.4], [-68, -267.8], [-62, -206.6]], [[-61, -192.3], [-58, -160.2], [-56, -134.4], [-54, -112.7]]],
  // Tramo sur: de la Ciudadela al Cubo del Sur (cortado por el Portón de San Juan)
  sur: [[[-54, 108.4], [-84, 121.4], [-118.2, 138.9], [-161.6, 167.2], [-203.6, 193.3], [-277, 217.8]], [[-290.8, 223.8], [-332.5, 261.8], [-364.5, 303.8], [-383.7, 341.8]]],
  // v0.6: foso seco del frente norte, tallado en la roca entre 1794 y 1806 (S9, S17). En 1810 el del sur no
  // estaba hecho (la contraescarpa del Portón de San Juan es de 1817, S9): no se dibuja.
  // Profundidad: la escarpa medía unas 12 varas (≈10 m) desde el fondo del foso (S17) y el muro del modelo
  // tiene 7,5 m sobre el terreno, así que el foso baja 2,5 m. Ancho: SUPUESTO, 20 varas como el de la
  // Ciudadela (S16). Se corta antes de llegar a la Ciudadela, donde empieza su propio foso.
  foso: { ancho: 17, profundidad: 2.5, hastaZ: -150, certeza: 'aproximado' },
  // Muralla baja de costa (línea de baterías). v0.7: el plano de José del Pozo (marzo de 1812, S54) la dibuja
  // continua y en rosa, es decir HECHA, desde el Cubo del Sur, por la punta, hasta el puerto; en amarillo
  // (proyectada, «la fortificación que debe darse a esta Plaza por la parte de mar en lo sucesivo») dibuja
  // otra línea más afuera, sobre las piedras, que NO se construyó y no va en el modelo. Altura y ancho: SUPUESTOS.
  costa: { altura: 3.2, ancho: 4, certeza: 'aproximado', fuentes: ['S54', 'S9', 'S2'] },
  // Baterías de la línea de costa con sus nombres y su número en la «Explicación de las Baterías» de del Pozo
  // (S54), que las cuenta desde el Cubo del Sur. pozo: posición del número en el plano, pasada a metros con
  // tools/pozo_fit.py (calce de las calles: error medio 3 m; pero fuera de la cuadrícula el plano es
  // esquemático: el Cubo del Norte, el del Sur y el Fuerte de San José le quedan a 17-48 m de su lugar).
  // Por eso cada batería se pone en el punto de la línea de costa del modelo más cercano a esa posición.
  // Las demás del plano ya estaban: 1 San Fernando (Cubo del Sur), 8 San José (Fuerte de San José),
  // 12 Santiago (Cubo del Norte), 13 San Pascual, 14 San Luis, 18 San Sebastián, 19 N. S. del Rosario
  // (Parque de Artillería), y en la Ciudadela 15 San Diego, 16 San Felipe, 17 Santa Bárbara y 21 Concepción.
  // La 20 (San Roque) no se encontró en el dibujo. La 22 son los «cuarteles a prueba de bomba».
  baterias: [
    { n: 2, nombre: 'San Juan', pozo: [-701.0, 273.3] },
    { n: 3, nombre: 'San Rafael', pozo: [-893.5, 219.9] },
    { n: 4, nombre: 'Santo Tomás', pozo: [-1061.2, 193.1] },
    { n: 5, nombre: 'San Joaquín', pozo: [-1134.8, 69.1] },
    { n: 6, nombre: 'Nuestra Señora del Carmen', pozo: [-1169.1, -64.5] },
    { n: 7, nombre: 'San Carlos', pozo: [-1180.0, -230.7] },
    { n: 9, nombre: 'San Ruperto', pozo: [-1006.4, -368.8] },
    { n: 10, nombre: 'San Francisco', pozo: [-815.4, -445.5] },
    { n: 11, nombre: 'San Antonio', pozo: [-469.7, -506.3] },
  ],
};

export const LUGARES = [
  {
    id: 'porton_san_pedro', anios: [null, 1829], nombre: 'Portón de San Pedro', tipo: 'porton', pos: [-61.5, -199.5], dir: [1, 14],
    fechas: 'Siglo XVIII; demolido c. 1829-1833.', certeza: 'aproximado', fuentes: ['S9', 'S13', 'S19'],
    descripcion: 'Puerta norte del frente de tierra, al final de la calle San Pedro (25 de Mayo), entre B. Mitre y Juncal (S13). Se ve en el dibujo de Brambila "Montevideo desde la aguada" (S19). Se abría al amanecer y se cerraba a la puesta del sol con un cañonazo (S10). Forma del portón conjetural.',
  },
  {
    id: 'porton_san_juan', anios: [null, 1829], nombre: 'Portón de San Juan', tipo: 'porton', pos: [-283.9, 220.8], dir: [-13, 6],
    fechas: 'Siglo XVIII; por la brecha de este sector entraron los británicos en 1807; demolido c. 1829-1833.', certeza: 'conjetural', fuentes: ['S9', 'S13'],
    descripcion: 'Puerta sur del frente de tierra. Su ubicación es discutida: Reconquista e Ituzaingó, o Brecha y Camacuá (S13). Se usa la primera. Contraescarpa frente al portón recién en 1817 (S9).',
  },
  {
    id: 'baluarte_san_pascual', anios: [null, 1833], nombre: 'Baluarte de San Pascual', tipo: 'baluarte', poly: [[-90, -361.8], [-48, -352.3], [-42, -312.4], [-76, -302.9]],
    fechas: 'Siglo XVIII; escarpa mejorada y contraescarpa 1794-1806 (S9).', certeza: 'aproximado', fuentes: ['S9', 'S13', 'S20'],
    descripcion: 'En la manzana de Piedras, Juncal, 25 de Mayo y B. Mitre (S13). Quedan restos de escarpa y contraescarpa en el predio Muralla Abierta (Piedras y B. Mitre), el tramo más largo en pie (~60 m) (S20). Forma en planta conjetural.',
  },
  {
    id: 'baluarte_san_luis', anios: [null, 1833], nombre: 'Baluarte de San Luis', tipo: 'baluarte', poly: [[-58, -162.3], [-24, -156.1], [-20, -125.1], [-55, -118.9]],
    fechas: 'Siglo XVIII; contraescarpa de San Luis a San Pedro desde 1783 (S9).', certeza: 'aproximado', fuentes: ['S9', 'S13', 'S30'],
    descripcion: 'Al norte de la Ciudadela, en Rincón y Juncal; restos de contraescarpa en 25 de Mayo 678-682 y de escarpa en Rincón 681 y 690 (S13). Forma en planta conjetural.',
  },
  {
    id: 'baluarte_san_sebastian', anios: [null, 1833], nombre: 'Baluarte de San Sebastián', tipo: 'baluarte', poly: [[-122.5, 141], [-95, 125.8], [-83, 156.3], [-112.1, 171.5]],
    fechas: 'Siglo XVIII.', certeza: 'aproximado', fuentes: ['S13', 'S30'],
    descripcion: 'Al sur de la Ciudadela, simétrico de San Luis, en Buenos Aires y B. Mitre; hay restos con placa en la esquina SO (S13). Forma conjetural.',
  },
  {
    id: 'parque_artilleria', anios: [null, 1833], nombre: 'Parque de Artillería (Batería de N. S. del Rosario)', tipo: 'baluarte', poly: [[-206.7, 194.4], [-163.3, 168.2], [-151.1, 203.8], [-189.7, 227.8]],
    fechas: 'Siglo XVIII.', certeza: 'aproximado', fuentes: ['S13', 'S30'],
    descripcion: 'Obra del frente sur, simétrica de San Pascual, con puerta hacia Brecha, Ituzaingó y Reconquista; contraescarpa en Reconquista y J. C. Gómez. Hoy hay una reconstrucción parcial en la Plaza España (S13, S30). Forma conjetural.',
  },
  {
    id: 'cubo_norte', anios: [null, 1833], nombre: 'Cubo del Norte (Batería de Santiago)', tipo: 'cubo', pos: [-106, -438.6], forma: 'rect', tam: [30, 26], altura: 7.5,
    fechas: 'Cubo viejo circular; rehecho en 1794-1806 como cuerpo rectilíneo ampliado a semibaluarte (Lecocq y García Martínez de Cáceres).', certeza: 'aproximado', fuentes: ['S9', 'S13'],
    descripcion: 'Remate norte del frente de tierra, sobre la bahía, en la actual Rambla 25 de Agosto y B. Mitre (S13). Quedan restos de muralla en B. Mitre 1556-1582.',
  },
  {
    id: 'cubo_sur', anios: [1808, null], nombre: 'Cubo del Sur (Batería de San Fernando)', tipo: 'cubo', pos: [-388, 355.8], forma: 'redondo', radio: 13, altura: 7.5,
    fechas: '1808-1810 (José del Pozo), terminado 1811-1812. Terreno vendido en 1843.', certeza: 'aproximado', fuentes: ['S1', 'S9', 'S13'],
    descripcion: 'Remate sur del frente de tierra, sobre el Río de la Plata, en la Rambla Gran Bretaña y Treinta y Tres. Hoy hay una reconstrucción sobre restos originales (S13). En 1810 estaba en obra.',
  },
  {
    // Diámetro: 18 m, el único publicado (del cubo de hoy, que del Pozo levantó sobre éste). Alto: SUPUESTO, menor que
    // el del nuevo (7,5 m) porque en 1770 ya lo juzgaban demasiado bajo.
    id: 'cubo_sur_viejo', anios: [1761, 1808], nombre: 'Cubo del Sur viejo', tipo: 'cubo', pos: [-388, 355.8], forma: 'redondo', radio: 9, altura: 5.5,
    fechas: 'Empezado en 1761 y modificado en 1770; en 1807 amenazaba ruina.', certeza: 'conjetural', fuentes: ['S42', 'S9'],
    descripcion: 'El cubo anterior al que levantó José del Pozo desde 1808 sobre el mismo lugar. El plano de Luffman de 1807 (S42) dibuja ahí un cubo redondo. Medidas supuestas.',
  },
  {
    id: 'bovedas', anios: [1794, null], nombre: 'Las Bóvedas', tipo: 'bovedas', desde: [-119.9, -444.6], hasta: [-306.8, -460.6], cantidad: 34, profundidad: 14, altura: 8,
    fechas: '1794-1806. Dos explotaron en 1815; desaparecieron a inicios del s. XX; quedan dos en la Rambla 25 de Agosto y J. C. Gómez.', certeza: 'aproximado', fuentes: ['S3', 'S9', 'S13', 'S26'],
    descripcion: '34 casamatas a prueba de bomba en línea sobre la bahía, desde el Cubo del Norte hacia el oeste unas "dos cuadras" (S26). Cada una de ~16 × 6 × 4 varas (≈13,5 × 5 × 3,5 m) con muros de 3 varas; muro exterior de ~8 m y cubierta en terraza artillada (S9, S26). Usadas como cuarteles y depósitos.',
  },
  {
    id: 'fuerte_san_jose', anios: [1724, 1879], nombre: 'Fuerte de San José', tipo: 'fuerte', pos: [-1099.9, -329.5], rot: 0.35, tam: 48, altura: 6,
    fechas: 'Origen en la batería provisoria de San Felipe (1724).', certeza: 'aproximado', fuentes: ['S1', 'S9', 'S13'],
    descripcion: 'Batería de la punta noroeste que defendía la entrada del puerto, en la manzana de L. Cuestas, Cerrito, Guaraní y Piedras, con un perímetro "quizás superior a los trescientos metros" y puerta hacia la ciudad (S13). Forma esquemática.',
  },
  {
    id: 'casa_gobierno', anios: [1724, 1880], nombre: 'El Fuerte (Casa de Gobierno)', tipo: 'casaGobierno', pos: [-626.6, -150.9], rot: 0.52, tam: [46, 58], altura: 5.5,
    fechas: 'Fuerte de 1724-25; casa de los gobernadores desde 1768; anexo de dos plantas en 1808; demolida en el s. XIX. Hoy Plaza Zabala.', certeza: 'aproximado', fuentes: ['S1', 'S9', 'S13', 'S24'],
    descripcion: 'Edificio bajo de piedra con techo de teja, con eje norte-sur girado respecto de la cuadrícula y puerta principal al norte, frente a la Casa de Comedias. En 1808 un anexo de dos plantas sustituyó la mitad oeste del frente (S24). Proporciones y patio conjeturales.',
  },
  {
    id: 'matriz', anios: [1790, 1860], nombre: 'Iglesia Matriz', tipo: 'iglesia', pos: [-327.1, -51.2], frente: 'este', largo: 63, ancho: 21, torres: 34, cupula: 0, enObra: true,
    fechas: 'Obra 1790-1804 (José Custodio de Saá y Faría); consagrada en 1804. Torres y cúpula empezadas en 1809: en 1810 estaban en obra (torre del reloj 1818, torre sur 1858). Hoy Catedral Metropolitana.', certeza: 'aproximado', fuentes: ['S2', 'S10', 'S22', 'S23', 'S28'],
    fotos: [{ archivo: 'fotos/vidal_1820_montevideo.jpg', pie: 'Montevideo desde el fondeadero, c. 1816-1818. Arriba, una cúpula con torres que tomamos por la Matriz: la vista es posterior a 1810, cuando ya estaban hechas.', autor: 'Emeric Essex Vidal (grabado de T. Sutherland)', fecha: '1820', licencia: 'Dominio público', url: 'https://archive.org/details/picturesqueillus00vida' }],
    descripcion: 'Templo de tres naves con crucero, de 75 × 25 varas (≈63 × 21 m) (S22, S23), frente a la Plaza Matriz sobre San Juan (Ituzaingó). Hacia 1810 las torres estaban a medio levantar y la cúpula no existía: se muestran con andamios. La fachada actual es posterior; forma y color de la fachada colonial son CONJETURALES.',
    color: '#ece2cc',
  },
  {
    id: 'cabildo', anios: [1804, 1869], nombre: 'Cabildo y Reales Cárceles', tipo: 'cabildo', pos: [-165.9, -34.9], ancho: 40, fondo: 40, enObra: true,
    fechas: 'Obra iniciada en 1804 (Tomás Toribio). En 1810-12 seguía sin terminar; cornisa, pretil y frontón son de 1867-69.', certeza: 'aproximado', fuentes: ['S2', 'S10', 'S21'],
    descripcion: 'Sede del gobierno municipal y cárcel, frente a la Plaza Matriz sobre San Fernando (J. C. Gómez). Dos plantas de ladrillo revocado, órdenes dórico y jónico (S21). En 1810 estaba en obra: la obra se detuvo con los sucesos de 1810 y se retomó en 1830. Se muestra sólo la planta baja levantada, con andamios, sin planta alta, frontón ni torre (conjetural en el detalle).',
  },
  {
    id: 'catedral_hoy', anios: [1860, null], nombre: 'Catedral Metropolitana (Iglesia Matriz)', tipo: 'iglesia', pos: [-327.1, -51.2], frente: 'este', largo: 63, ancho: 21, torres: 38, cupula: 0, hoy: true,
    fechas: 'La Matriz de 1790-1804, con su fisonomía actual de mediados del s. XIX (Bernardo Poncini; fachada terminada hacia 1860). Catedral desde 1878; Monumento Histórico Nacional desde 1975.', certeza: 'aproximado', fuentes: ['S62', 'S61'],
    descripcion: 'La misma Iglesia Matriz, ya terminada: dos torres cuadradas con campanario y remate de cúpula, reloj en una de ellas, y en el frente un pórtico de tres arcos entre pares de columnas, con frontón arriba (fotos S61). Bernardo Poncini le dio la fisonomía actual (S62). Aquí guardan sus restos, entre otros, Rivera, Lavalleja, Suárez y Larrañaga (S62). La planta es la de 1810; la altura de las torres (~38 m) y las proporciones del frente se tomaron A OJO de fotos: APROXIMADAS. No se dibuja cúpula sobre el crucero porque no la pudimos confirmar.',
    color: '#eadcc0',
  },
  {
    id: 'cabildo_hoy', anios: [1869, null], nombre: 'Cabildo (Museo Histórico Cabildo)', tipo: 'cabildo', pos: [-165.9, -34.9], ancho: 40, fondo: 40, hoy: true,
    fechas: 'Iniciado en 1804 (Tomás Toribio), terminado en 1869 con la cornisa, el pretil y el frontón triangular. Restaurado en 1957-59 y en 2012-2016. Museo desde 1958.', certeza: 'aproximado', fuentes: ['S63', 'S61'],
    descripcion: 'Dos plantas de ladrillo revocado con elementos de piedra, casi simétrico, con cuatro patios; en el cuerpo central, órdenes dórico abajo y jónico arriba, y el frontón triangular con su grupo escultórico; cornisa y pretil de 1867-69 (S63). Aberturas rectas con balcones de hierro en la planta alta (fotos S61). Aquí se juró la primera Constitución el 18 de julio de 1830. No tiene torre. Volúmenes y proporciones: APROXIMADOS (planta de 40 × 40 m, la de 1810).',
  },
  {
    id: 'plaza_matriz', anios: [1726, 1851], nombre: 'Plaza Matriz (Plaza Mayor)', tipo: 'plaza', rect: [-282.3, -97, -192.9, -5.4],
    fechas: 'Trazada en la fundación (1726). Hoy Plaza Constitución.', certeza: 'documentado', fuentes: ['S2', 'S10', 'S13'],
    descripcion: 'Plaza mayor de la ciudad, entre San Juan (Ituzaingó), San Fernando (J. C. Gómez), San Gabriel (Rincón) y San Carlos (Sarandí). Llamada también "de las verduras" por el mercado que se hacía en ella.',
  },
  {
    id: 'franciscanos', anios: [1740, 1863], nombre: 'Convento de San Francisco', tipo: 'iglesia', pos: [-615.3, -345.7], frente: 'este', largo: 40, ancho: 16, torres: 24, cupula: 0, unaTorre: true,
    fechas: 'Hospicio 1740; iglesia y convento 1760; demolido en el s. XIX (1838 o 1863 según la fuente).', certeza: 'aproximado', fuentes: ['S2', 'S31'],
    descripcion: 'Iglesia de San Bernardino y convento franciscano, en la esquina de San Miguel (Piedras) y San Francisco (Zabala), donde después estuvieron la Bolsa de Comercio y el BROU. No es la iglesia actual de Cerrito y Solís (1864-70). Techo de teja y pórtico; tamaño y torre conjeturales.', color: '#f1ead8',
  },
  {
    id: 'caridad', anios: [1788, 1825], nombre: 'Capilla y Hospital de Caridad', tipo: 'iglesia', pos: [-1013, -150.9], frente: 'este', largo: 26, ancho: 11, torres: 14, cupula: 0, unaTorre: true,
    fechas: 'Hospital fundado en 1788; capilla desde 1796 (consagrada c. 1807?); demolido en 1825.', certeza: 'aproximado', fuentes: ['S2', 'S13', 'S32'],
    descripcion: 'En la manzana de San Pedro (25 de Mayo), Santo Tomás (Maciel), San Diego (Washington) y San José (Guaraní), donde hoy está el Hospital Maciel. Lote de media cuadra al norte con 50 varas de fondo (≈42 × 42 m), de piedra y teja; capilla iniciada en 1796 (maestro José Aldao) (S32). Plantas y forma conjeturales.', color: '#f3eee2',
  },
  {
    id: 'jesuitas', nombre: 'Capilla de los Jesuitas', tipo: 'iglesia', pos: [-259.9, -144.8], frente: 'sur', largo: 22, ancho: 10, torres: 12, cupula: 0, unaTorre: true,
    fechas: 'Siglo XVIII (orden expulsada en 1767).', certeza: 'conjetural', fuentes: ['S2'],
    descripcion: 'Posición según S2, corrida con la cuadrícula; forma conjetural.', color: '#f0e6d2',
  },
  {
    id: 'comedias', anios: [1793, 1905], nombre: 'Casa de Comedias', tipo: 'galpon', pos: [-626.6, -247.4], tam: [36, 18], altura: 6,
    fechas: '1793.', certeza: 'aproximado', fuentes: ['S2', 'S13', 'S25'],
    descripcion: 'Primer teatro de la ciudad: un gran galpón con techo de tablillas, en la manzana del actual Palacio Taranco, frente a la Casa de Gobierno (S25). Medidas conjeturales.',
  },
  {
    id: 'cuartel_ingenieros', nombre: 'Cuartel de Ingenieros', tipo: 'edificio', pos: [-78, -52.3], tam: [20, 20], altura: 6, patio: true,
    fechas: 'Siglo XVIII.', certeza: 'conjetural', fuentes: ['S2'],
    descripcion: 'Entre la ciudad y la Ciudadela según S2. Forma conjetural.',
  },
  {
    // anios: hoy no está (el puerto actual lo cubre); no hay fuente cargada para cuándo desapareció
    id: 'muelle', anios: [null, 2026], nombre: 'Muelle Viejo', tipo: 'muelle', desde: [-435.6, -456], hasta: [-435.6, -568.6], ancho: 9,   // v0.10: arranca en la orilla del terreno (antes quedaba a 9 m de la playa y no se podía subir)
    fechas: 'Siglo XVIII.', certeza: 'aproximado', fuentes: ['S2', 'S13'],
    descripcion: 'Muelle sobre la bahía entre San Felipe (Misiones) y San Joaquín (Treinta y Tres) (S13). Largo y materiales conjeturales.',
  },
];

// ---------------------------------------------------------------------
//  TEJIDO URBANO (PROCEDURAL, CONJETURAL)
// ---------------------------------------------------------------------
export const TEJIDO = {
  certeza: 'ambientacion',
  fuentes: ['S2', 'S27', 'S40', 'S43'],
  nota:
    'Las casas NO corresponden a lotes reales: se generan por manzana con una semilla fija. ' +
    'Desde la v0.6 la manzana se parte en solares como en el catastro de Capurro (S40): cada solar va de la calle hacia adentro, con esquinas cuadradas, y lleva la casa de patio (crujía a la calle, un ala sobre la medianera y a veces una crujía al fondo). Donde Capurro tiene el dato, se usa el lote real (capa «Casas según el catastro de Capurro»). ' +
    'Tipología de fines del s. XVIII: casas de patio de una planta con azotea o teja, algunos "altos" de dos ' +
    'plantas (S27, S31). Fachada principal con puerta de zaguán con ventanillo, ventanas con rejas muy salientes, zócalo, cornisa, pretil y caños de desagüe; balcones en las casas de altos (De María, S31; modelo general: casas Lavalleja, Montero, Rivera, Toribio). Medidas de vanos estimadas. Hacia 1805 predominaba el encalado blanco: los colores fuertes son del s. XIX, por eso la ' +
    'paleta es casi toda blanca. Densidad mayor cerca de la Plaza Matriz y del puerto; el "Bajo" del sur, poco edificado.',
  // v0.6: lo edificado de cada manzana (0 a 1) medido sobre el plano de Reyes de 1829 (S43): fracción rayada en el
  // centro de la manzana, con el plano calzado al modelo por tools/reyes_fit.py (error de hasta un tercio de
  // manzana). Clave 'i,k' como en CUADRICULA. Es 1829, no 1810: se usa como la mejor aproximación disponible.
  densidadReyes: {"0,-5":0.77,"0,-4":0.9,"0,-3":0.92,"0,-2":0.68,"0,-1":0.96,"0,0":0.69,"0,1":0.92,"0,2":0.24,"0,3":0.07,"1,-5":0.67,"1,-4":0.98,"1,-3":0.89,"1,-2":0.79,"1,-1":0.03,"1,0":0.69,"1,1":0.47,"1,2":0.79,"1,3":0.2,"2,-5":0.74,"2,-4":0.75,"2,-3":0.84,"2,-2":0.83,"2,-1":0.58,"2,0":0.62,"2,1":0.58,"2,2":0.64,"2,3":0.32,"3,-5":0.73,"3,-4":0.9,"3,-3":0.84,"3,-2":0.87,"3,-1":0.92,"3,0":0.85,"3,1":0.65,"3,2":0.35,"3,3":0.06,"4,-5":0.76,"4,-4":1,"4,-3":0.66,"4,-2":0.92,"4,-1":0.95,"4,0":0.8,"4,1":1,"4,2":0.5,"4,3":0.85,"5,-5":0.89,"5,-4":0.91,"5,-3":0.72,"5,-2":0.54,"5,-1":1,"5,0":0.98,"5,1":0.54,"5,2":0.8,"5,3":0.85,"6,-5":0.39,"6,-4":0.98,"6,-3":0.92,"6,-2":1,"6,-1":0.95,"6,0":0.95,"6,1":1,"6,2":0.93,"6,3":0.9,"7,-5":0.95,"7,-4":0.6,"7,-3":1,"7,-2":0.85,"7,-1":1,"7,0":1,"7,1":1,"7,2":1,"7,3":1.0,"8,-5":0.99,"8,-4":0.82,"8,-3":0.75,"8,-2":0.72,"8,-1":0.61,"8,0":0.53,"8,1":0.51,"8,2":0.39,"8,3":0.45,"9,-5":0.93,"9,-4":0.55,"9,-3":0.69,"9,-2":0.91,"9,-1":0.79,"9,0":0.73,"9,1":0.84,"9,2":0.6,"9,3":0.39,"10,-5":0.38,"10,-4":0.34,"10,-3":0.96,"10,-2":0.9,"10,-1":0.86,"10,0":0.77,"10,1":0.52,"10,2":0.26,"10,3":0.08},
  semilla: 1810,
  coloresCal: ['#f4f1e8', '#f2eee4', '#f6f3ec', '#efe9dc', '#f3efe6', '#ece4d2', '#f0ebe0', '#e9dfca'],
  colorTeja: '#a4532f',
};

// ---------------------------------------------------------------------
// LÍNEA DE TIEMPO (v0.5, idea de S33). El modelo es la ciudad de c. 1810:
// mover el año sólo saca lo que todavía no existía o ya no existía, según
// el campo `anios` de cada lugar (que sale de sus `fechas`, con fuente).
// No agrega lo que se construyó después de 1810. Las casas no tienen fecha
// (son ambientación) y se muestran siempre.
// ---------------------------------------------------------------------
export const LINEA_DE_TIEMPO = {
  // v0.8: hasta hoy. Cada lugar desaparece en su año (anios en LUGARES); el tejido de casas del modelo es
  // el de 1810 con los lotes de Capurro (1867) y no cambia hasta «hoy», donde se reemplaza por los
  // edificios de OpenStreetMap (si están cargados): entre 1905 y hoy no hay fuente cargada para las casas.
  desde: 1724, hasta: 2026, inicial: 1810,
  hitos: [
    { anio: 1724, texto: 'Batería de San Felipe y primer fuerte: el origen del Fuerte de San José y de la Casa de Gobierno.' },
    { anio: 1726, texto: 'Fundación: se traza la Plaza Mayor.' },
    { anio: 1741, texto: 'Piedra fundamental de la Ciudadela (Diego Cardozo).' },
    { anio: 1788, texto: 'Se funda el Hospital de Caridad.' },
    { anio: 1790, texto: 'Empieza la obra de la Iglesia Matriz.' },
    { anio: 1794, texto: 'Bóvedas, escarpas y contraescarpas del frente de tierra (hasta 1806).' },
    { anio: 1804, texto: 'Se consagra la Matriz y empieza la obra del Cabildo.' },
    { anio: 1807, texto: 'Los británicos entran por la brecha junto al Portón de San Juan.' },
    { anio: 1810, texto: 'La ciudad que muestra el modelo.' },
    { anio: 1812, texto: 'José del Pozo dibuja la plaza sitiada, con sus 22 baterías (S54).' },
    { anio: 1825, texto: 'Se demuele el Hospital de Caridad.' },
    { anio: 1829, texto: 'Se decide demoler las murallas; caen los portones (S9).' },
    { anio: 1833, texto: 'Se derriban las murallas, los baluartes y el Cubo del Norte; la Ciudadela pasa a ser mercado (1833-1836), con el patio abierto (S9). Quedan el Cubo del Sur y las Bóvedas. Sobre el terreno de las murallas crece la Ciudad Nueva, que el modelo no dibuja.' },
    { anio: 1863, texto: 'Se demuele la iglesia de San Francisco para la Bolsa de Comercio (otra fuente da 1838, S55).' },
    { anio: 1867, texto: 'Catastro de Juan Capurro: el modelo toma de él los lotes de 63 manzanas (S40).' },
    { anio: 1877, texto: 'Se demuele la Ciudadela (Mercado Viejo); la Puerta se desarma y se numera pieza por pieza (S38, S1).' },
    { anio: 1879, texto: 'Hacia este año se demuele el Fuerte de San José (S31).' },
    { anio: 1880, texto: 'Se demuele la Casa de Gobierno (el Fuerte); su solar es hoy la Plaza Zabala (S24).' },
    { anio: 1892, texto: 'La Puerta se rearma en la Escuela de Artes y Oficios, más baja y con una ventana en lugar del escudo (S8, S1).' },
    { anio: 1905, texto: 'Se demuele la Casa de Comedias (S25).' },
    { anio: 1923, texto: 'Se inaugura en la Plaza Independencia el Monumento a Artigas, de Angelo Zanelli (S57).' },
    { anio: 1959, texto: 'La Puerta vuelve a la Plaza Independencia, a pocos metros de su lugar original (S1, S16).' },
    { anio: 1977, texto: 'Se inaugura el Mausoleo de Artigas, bajo el monumento (S58).' },
    { anio: 2026, texto: 'Hoy. Quedan la Matriz, el Cabildo, la Puerta, el Cubo del Sur y parte de las Bóvedas. Las casas de 1810 y 1867 dejan lugar a los edificios de hoy con su planta y con la altura medida en 2024 (S79, S80).' },
  ],
};

// ---------------------------------------------------------------------
// EL PASEO (v0.6): las paradas del recorrido en vuelo, como un bus
// turístico. t: el punto que se mira [x, z]; az: desde dónde se lo mira
// (grados; 0 = desde el sur, 90 = desde el este, 180 = desde el norte,
// 270 = desde el oeste); dist y alto: la cámara, en metros. p: cámara fija.
// El texto es la descripción del lugar (la de su ficha), salvo que se dé otro.
// ---------------------------------------------------------------------
export const PASEO = {
  paradas: [
    { id: 'ciudad', nombre: 'Montevideo amurallado, c. 1810', p: [230, 330, 430], t: [-260, -20],
      texto: 'Una ciudad de unos diez mil habitantes sobre una península, cerrada por una muralla del lado de la campaña. Al este, la Ciudadela; al norte, la bahía y el puerto; al sur, el río abierto. El paseo recorre sus lugares principales de este a oeste y vuelve por la costa sur.' },
    { id: 'ciudadela', t: [46, 0], az: 235, dist: 190, alto: 120 },
    { id: 'puerta', p: [-34, 6, 14], t: [0, 0], ty: 6.5 },
    { id: 'cabildo', t: [-166, -35], az: 120, dist: 95, alto: 45 },
    { id: 'plaza_matriz', t: [-238, -51], az: 200, dist: 120, alto: 70 },
    { id: 'matriz', t: [-327, -51], az: 95, dist: 110, alto: 55 },
    { id: 'jesuitas', t: [-260, -145], az: 160, dist: 90, alto: 50 },
    { id: 'porton_san_pedro', t: [-61, -199], az: 100, dist: 110, alto: 50 },
    { id: 'cubo_norte', t: [-106, -439], az: 120, dist: 140, alto: 60 },
    { id: 'bovedas', t: [-215, -444], az: 150, dist: 120, alto: 50 },
    { id: 'franciscanos', t: [-615, -346], az: 150, dist: 120, alto: 60 },
    { id: 'casa_gobierno', t: [-627, -151], az: 120, dist: 140, alto: 70 },
    { id: 'comedias', t: [-627, -247], az: 60, dist: 90, alto: 45 },
    { id: 'caridad', t: [-1013, -151], az: 120, dist: 150, alto: 70 },
    { id: 'fuerte_san_jose', t: [-1100, -329], az: 140, dist: 160, alto: 75 },
    { id: 'cubo_sur', t: [-388, 356], az: 20, dist: 140, alto: 60 },
    { id: 'porton_san_juan', t: [-284, 221], az: 60, dist: 110, alto: 50 },
    { id: 'parque_artilleria', t: [-178, 199], az: 70, dist: 110, alto: 50 },
  ],
};

// ---------------------------------------------------------------------
// EL ASALTO DE 1807 (js/asalto.js). Guion aprobado por Gus el 26/12/2026, para los 220 años (3/2/2027).
// Las piezas se ven sólo durante el recorrido (en 1807), y nunca en la línea de tiempo.
//  - Distancias: del parte de Auchmuty (S74): 600 yardas ≈ 549 m del muro y 1.000 yardas ≈ 914 m del
//    baluarte sureste de la Ciudadela. Direcciones: del plano de Luffman (S42), que es esquemático.
//  - La brecha: en el tramo de MURALLAS.sur que va del Portón de San Juan al río (S74, S42); el punto es aproximado.
//  - No se dibujan soldados ni recorridos por las calles: ninguna fuente consultada da las calles.
// camaras: p = cámara y t = punto que se mira (metros, la altura se cuenta desde el suelo del blanco); vuelo y
// espera en segundos. `anio` cambia la línea de tiempo en ese tramo.
// ---------------------------------------------------------------------
export const ASALTO = {
  anio: 1807,
  brecha: { desde: 28, pie: 4.7, ancho: 3 },   // desde: metros desde el Portón de San Juan (SUPUESTO, mitad del tramo). pie: 15-16 pies de salto hacia adentro (S76). ancho: tres hombres a la par (S75), unos 3 m
  bateriaSur: [215, 400],          // a 549 m de la brecha; Luffman la pone unos 6° más al sur, que en el modelo es la orilla
  bateriaCiudadela: [1028, 90],    // a 914 m del baluarte sureste
  calleBrecha: [-248.7, 178.2],    // un punto de la calle Brecha de hoy (OSM, data/calles_osm.json)
  // Barcos: a unas dos millas de la ciudad (S74). El lugar exacto, el número y el dibujo son SUPUESTOS.
  barcos: [[900, 2560, 1.3, 2.7], [1090, 2690, 1.35, 2.9], [1290, 2600, 1.3, 2.6], [1180, 2440, 1.0, 2.8], [1480, 2720, 1.35, 3.0], [1420, 2480, 1.0, 2.7], [760, 2700, 1.0, 2.8]],
  paradas: [
    { titulo: 'La flota', fecha: 'Desde el 18 de enero de 1807', ficha: 'asalto_flota', carteles: ['asalto_flota'], ver: ['flota'],
      texto: 'Los británicos desembarcaron el 18 de enero cerca de Punta Carretas. La escuadra de Stirling fondeó a unas dos millas de la ciudad. El agua era poca y los barcos no podían acercarse lo suficiente para batir las murallas: el sitio se hizo desde tierra.',
      supuesto: 'El lugar exacto, la cantidad y el dibujo de los barcos.',
      camaras: [{ p: [1560, 95, 3010], t: [900, 0, 2150], vuelo: 5, espera: 15 }] },
    { titulo: 'Los cañones contra la Ciudadela', fecha: '25 al 28 de enero', ficha: 'asalto_bateria_ciudadela', carteles: ['asalto_bateria_ciudadela', 'ciudadela'], ver: ['bateriaCiudadela'], fuego: 'bateriaCiudadela',
      texto: 'El 25 abrieron fuego cuatro cañones de 24 libras y dos morteros. El 28 se sumó una batería de seis cañones, a unos 900 metros del baluarte sureste de la Ciudadela. El parapeto cayó, pero la muralla casi no sufrió.',
      supuesto: 'La forma de la batería y su punto exacto. La del 25 no se dibuja: el parte no dice dónde estaba.',
      camaras: [{ p: [1072, 17, 128], t: [990, 0, 86], vuelo: 5, espera: 8 }, { p: [420, 85, 190], t: [90, 0, 50], vuelo: 5, espera: 7 }] },
    { titulo: 'El punto débil', fecha: 'Fines de enero y comienzos de febrero', ficha: 'asalto_bateria_sur', carteles: ['asalto_bateria_sur', 'asalto_brecha', 'porton_san_juan', 'cubo_sur_viejo'], ver: ['bateriaSur'], fuego: 'bateriaSur', abre: true,
      texto: 'Entonces cambiaron de blanco. Seis cañones, a unos 550 metros, apuntaron al tramo de muralla que iba del Portón de San Juan al río. Ahí se abrió la brecha.',
      supuesto: 'El punto exacto de la batería y de la brecha.',
      camaras: [{ p: [262, 17, 432], t: [180, 0, 390], vuelo: 5, espera: 6 }, { p: [-215, 48, 345], t: [-305, 3, 246], vuelo: 6, espera: 7 }] },
    { titulo: 'La noche del 2 de febrero', fecha: '2 de febrero', ficha: 'asalto_cueros', carteles: ['asalto_cueros'], ver: ['bateriaSur', 'brecha', 'cueros'], luz: 'noche',
      texto: 'El gobernador Pascual Ruiz Huidobro no contestó la intimación a rendirse. Durante la noche, los defensores taparon la brecha con cueros.',
      supuesto: 'La forma de la barrera de cueros.',
      camaras: [{ p: [-279, 13, 272], t: [-312, 4, 242], vuelo: 3.5, espera: 13 }] },
    { titulo: 'El asalto', fecha: '3 de febrero, antes de que aclarara', ficha: 'asalto_brecha', carteles: ['asalto_brecha'], ver: ['bateriaSur', 'brecha', 'cueros'], luz: 'noche', sinCuerosDesde: 1,
      texto: 'Atacaron antes de que aclarara. En la oscuridad confundieron los cueros con la muralla y pasaron un cuarto de hora bajo fuego, hasta que el capitán Renny encontró la brecha. Murió al subirla. Harry Smith, que estuvo ahí, contó que sólo entraban tres hombres a la par.',
      supuesto: 'La forma de la brecha y de los escombros.',
      camaras: [{ p: [-240, 24, 320], t: [-309, 4, 245], vuelo: 3, espera: 8 }, { p: [-303, 12, 251], t: [-322, 3, 230], vuelo: 5, espera: 2 }, { p: [-341, 17, 209], t: [-312, 4, 241], vuelo: 5, espera: 6 }] },
    { titulo: 'El Portón de San Pedro', fecha: '3 de febrero, antes de que aclarara', ficha: 'asalto_san_pedro', carteles: ['porton_san_pedro'], ver: ['brecha'], luz: 'noche',
      texto: 'En la otra punta de la muralla, el regimiento 87 tenía que esperar a que le abrieran el portón desde adentro. No esperó: escaló el muro.',
      supuesto: 'La forma del portón y el lugar por donde escalaron.',
      camaras: [{ p: [330, 130, 90], t: [60, 0, -40], vuelo: 5, espera: 0 }, { p: [55, 38, -245], t: [-58, 2, -199], vuelo: 5, espera: 9 }] },
    { titulo: 'El amanecer', fecha: '3 de febrero de 1807', ficha: 'asalto_amanecer', carteles: ['matriz', 'ciudadela'], ver: ['brecha'], luz: 'alba',
      texto: 'Los rifleros subieron al techo de la iglesia y desde ahí tiraron sobre la Ciudadela, que se rindió poco después de aclarar. El asalto les costó a los británicos 118 muertos y unos 280 heridos. Auchmuty calculó unos 800 muertos y 500 heridos entre los defensores. La ocupación duró hasta septiembre. En la Ciudad Vieja, una calle todavía se llama Brecha.',
      supuesto: 'En 1807 la iglesia estaba en obra: se ve como la muestra el mapa hacia 1810.',
      camaras: [{ p: [-415, 62, -5], t: [-300, 14, -40], vuelo: 6, espera: 8 }, { p: [-140, 70, 60], t: [40, 0, 0], vuelo: 6, espera: 8 }, { p: [-338, 88, 262], t: [-240, 0, 170], vuelo: 5, espera: 10, anio: 2026, rotulo: 'La calle Brecha, hoy' }] },
  ],
  fichas: {
    asalto_flota: { nombre: 'La escuadra de Stirling', certeza: 'conjetural', fuentes: ['S74', 'S76'], fechas: 'Enero y febrero de 1807.',
      descripcion: 'El parte del contralmirante Charles Stirling dice que fondeó frente a la bahía Chico, a unas dos millas de la ciudad. La lista de bajas nombra, entre otros, al Diadem, Ardent, Raisonable, Lancaster, Unicorn, Medusa, Daphne, Howe, Charwell, Pheasant, Encounter y Staunch. Desembarcaron cañones y unos 800 marineros e infantes de marina.',
      nota: 'Los barcos dibujados son genéricos: su lugar exacto, su número y su forma son supuestos. No llevan bandera porque ninguna fuente consultada describe cuál izaban.' },
    asalto_bateria_ciudadela: { nombre: 'Batería contra la Ciudadela', certeza: 'aproximado', fuentes: ['S74', 'S76', 'S42'], fechas: '28 de enero de 1807.',
      descripcion: 'Seis cañones de 24 libras a mil yardas (unos 914 metros) del baluarte sureste de la Ciudadela, según el parte de Auchmuty. La dirección sale del plano de Luffman, que es un esquema.',
      nota: 'El parapeto de tierra, los cestones y las plataformas son supuestos. Las líneas de tiro repiten las que dibuja Luffman.' },
    asalto_bateria_sur: { nombre: 'Batería que abrió la brecha', certeza: 'aproximado', fuentes: ['S74', 'S76', 'S42'], fechas: 'Fines de enero o comienzos de febrero de 1807.',
      descripcion: 'Seis cañones a seiscientas yardas (unos 549 metros) del muro que unía el portón del sur con el río, según el parte de Auchmuty. Luffman la dibuja con sus líneas de tiro hasta la brecha.',
      nota: 'El plano de Luffman la pone un poco más al sur, en lo que acá es la orilla: se la corrió hasta tierra firme, a la misma distancia. La forma de la batería es supuesta.' },
    asalto_brecha: { nombre: 'La brecha', certeza: 'aproximado', fuentes: ['S74', 'S42', 'S75', 'S76', 'S9'], fechas: '3 de febrero de 1807.',
      descripcion: 'Estaba en el muro entre el Portón de San Juan y el río: el tramo lo dan el parte de Auchmuty y el plano de Luffman. Harry Smith contó que entraban sólo tres hombres a la par. Un corresponsal escribió que, después de trepar, había que saltar de 15 a 16 pies (unos 4,7 metros) hacia adentro.',
      nota: 'El punto exacto dentro del tramo, el contorno y los escombros son supuestos. El título del plano de Luffman pone 20 de enero; los partes dan el 3 de febrero, que es la fecha que se usa.' },
    asalto_cueros: { nombre: 'La barrera de cueros', certeza: 'conjetural', fuentes: ['S74', 'S76'], fechas: 'Noche del 2 al 3 de febrero de 1807.',
      descripcion: 'El parte de Auchmuty dice que los defensores taparon la brecha con cueros durante la noche, y que en la oscuridad los atacantes la confundieron con la muralla sana.',
      nota: 'Que existió está documentado. Cómo estaba armada no: acá son cueros apilados, por suposición.' },
    asalto_san_pedro: { nombre: 'El regimiento 87 en el Portón de San Pedro', certeza: 'aproximado', fuentes: ['S74', 'S76'], fechas: '3 de febrero de 1807.',
      descripcion: 'El 87 esperaba junto al portón del norte a que las tropas de la brecha se lo abrieran. Escaló las murallas y entró antes. El portón del norte se identifica acá con el de San Pedro.',
      nota: 'Las fuentes no dicen por qué punto del muro subieron: no se dibuja.' },
    asalto_amanecer: { nombre: 'La rendición y las bajas', certeza: 'documentado', fuentes: ['S74', 'S76', 'S77', 'S78'], fechas: '3 de febrero de 1807.',
      descripcion: 'La lista británica del asalto suma 118 muertos y unos 280 heridos. Para los defensores, Auchmuty calculó 800 muertos y 500 heridos; Francisco Bauzá da 400 muertos y más de 300 heridos, y Pérez Castellano también da 400 muertos. Bauzá cuenta 560 muertos británicos.',
      nota: 'Las cifras no coinciden: el recorrido usa las del parte. A Bauzá y a Pérez Castellano se los cita a través de Abadie-Aicardi (S77).' },
  },
  plano: { archivo: 'fotos/luffman_1807.jpg', pie: 'Plano de John Luffman con las baterías, sus líneas de tiro y la brecha.', autor: 'John Luffman, Londres, 17 de abril de 1807', licencia: 'Dominio público; imagen de la Biblioteca Nacional de Uruguay', url: 'https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/5577' },
};
