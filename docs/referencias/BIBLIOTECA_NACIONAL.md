# Planos de la Biblioteca Nacional: qué aporta cada uno al modelo

Revisión del 25/11/2026 de la biblioteca digital de la Biblioteca Nacional de Uruguay (BN): colección
[«Siglo XIX (Montevideo)»](https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/32186) (44 planos) y
[«Planos Catastrales»](https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/33802) (121 planos), más búsquedas
por «Plano de la ciudad de Montevideo», «Ciudadela», «fortificaciones», «Capurro» y «catastro».

Licencia de todos: obra anterior a 1900, dominio público; la imagen digital es de la BN y hay que citarla. Las fichas
completas están en [`README.md`](README.md) y [`catalogo.csv`](catalogo.csv) (S41 a S53). Las entradas para `FUENTES`
de `js/data.js` están listas para pegar en [`fuentes_bn_para_data.js.txt`](fuentes_bn_para_data.js.txt).

## Lo más útil, en orden

1. **S50, plano de 1848, «antigua y nueva ciudad»**
   ([copia de 12 MB](imagenes/planos/bn_1848_antigua_y_nueva_ciudad.jpg)). Numera **todas las manzanas de la Ciudad
   Vieja** (1 a 122) con la misma numeración que el catastro de Capurro: 46 es la Matriz, 25 el Cabildo, y 54, 53, 47,
   36, 26, 52 y 48 rodean la plaza, como en la 4.ª Sección (S40). También rotula las secciones. Con este plano se
   puede ubicar en el modelo cualquier manzana citada por número, incluidas las de los planos sueltos de S51. Trae un
   índice de calles con su nombre antiguo.
2. **S43, Reyes 1829** ([copia](imagenes/planos/bn_1829_reyes_plano_montevideo.jpg)). Rayado de lo edificado en cada
   manzana de la Ciudad Vieja: es la imagen de la densidad de casas más cercana a 1810 que tenemos (antes sólo Capurro,
   de 1867). Sirve para decidir qué manzanas del modelo deberían estar llenas y cuáles casi vacías (el «Bajo» del sur y
   el borde oeste se ven poco edificados). Muestra la Ciudadela, el Fuerte, la Matriz y el Cubo del Sur.
3. **S46, plano topográfico de la Ciudadela** (copia de 1866 de un original posterior a 1836;
   [copia](imagenes/planos/bn_ciudadela_plano_topografico_copia_1866.jpg)). Planta de la Ciudadela ya como Mercado, con
   los cuarteles alrededor del patio, la Antiplaza, la Casa del Cabildo, la Casa de Policía y las calles San Carlos,
   San Gabriel y San Fernando, con **escala en varas**. Sirve para medir el cuadrado interior y la distancia de la
   Ciudadela a la Plaza Matriz. Lo que aparece en tinta oscura son las manzanas edificadas de la ciudad vieja.
4. **S41, «el orden de su defensa»** (s. f., c. 1806-1807;
   [copia](imagenes/planos/bn_c1806_orden_de_defensa.jpg)). La leyenda da, para cada obra, **calibres y número de
   cañones**:

   | N.º | Obra | Cañones (calibre) |
   |---|---|---|
   | 1 | Ciudadela | 2 (36), 4 (12) |
   | — | ídem | 6 (8) y 2 morteros de 8 pulgadas |
   | 2 | Batería de San Luis | 3 (36) |
   | 3 | Cubo del Norte | 2 (8) |
   | 4 | Batería Nueva | 5 (12) |
   | 5 | Batería del Muelle | 6 (12) |
   | 6 | Batería de San Francisco | 8 (24), 2 (18), 2 morteros de 12 pulgadas, 2 (9) |
   | 7 | Fuerte de San José | 14 (24) |
   | 8 | Batería de San Carlos | 10 (24) y 2 morteros; 6 (3) en los flancos |
   | 10 | Batería de San Joaquín | 2 (24), 6 (16) |
   | 11 | Batería de Santo Tomás | 5 (16), 4 (3) |
   | 12 | Baterías en las caras | 3 (6), 3 (3) |
   | 13 | Batería de San Juan | 6 (16), 2 (4) |
   | 14 | Cubo del Sur | 2 (8) |
   | 15 | Batería del Rastrillo | 5 (16) |
   | 16 | Isla del Puerto | 6 (24), 2 (18), 2 (12) |
   | 17 | Batería de Santa Bárbara, al pie de la plaza | 8 (24) |

   Y los buques del puerto (navío San José, fragata Santa Bárbara de 24, corbeta Venus, correos, etc.). Sirve para
   poner cañones en cada batería del modelo con un número documentado. Lectura hecha a ojo sobre la imagen: revisar
   los números dudosos en la copia local.
5. **S44, Castaño 1829** ([copia](imagenes/planos/bn_1829_castano_plano_topografico.jpg)). Calles con sus nombres
   coloniales y referencias A-O (Matriz, San Francisco, Caridad, Hospital, Aduana, Muelle, Cabildo, Cuartel, Mercado,
   Plaza, Fuerte, Fuerte de San José). Confirma lo que ya daba S37. Omite las fortificaciones del lado de la campaña.
6. **S45, Zucchi 1837** ([copia](imagenes/planos/bn_1837_zucchi_plaza_mercado_viejo.jpg)). Planta del Mercado (la
   Ciudadela) y del Cabildo con **escala en metros**: la mejor escala métrica para comprobar el tamaño de la Ciudadela.
7. **S48, Plazoleta de la Ciudadela, c. 1860** y **S47, reformas del Mercado, c. 1860**. Contorno de la Ciudadela y los
   lotes vecinos antes de la demolición; S48 parece rotular «Foso» en dos lotes, lo que ayudaría a ubicar el foso.
8. **S42, Luffman 1807**. Esquema inglés del asalto: ubica la brecha de 1807 al sur del Portón de San Juan. Sin escala
   útil.
9. **S49, Pico 1846**. Costa y relieve de toda la bahía con escala en varas; útil para la costa, no para la ciudad.
10. **S51, «Planos Catastrales»**. Planos de lotes y casas de 1865-1873, cada uno de 20 a 46 MB. De la Ciudad Vieja:
    manzanas 4 (33810, calle de la Ciudadela), 16 (33825, 33852, 33857), 23 (33880), 29 (33887), 36 (33879, Plaza
    Constitución), 61 (33824, 33828), 72 (33823), 86 (33835), 105 (33883) y 108 (33871). No se bajaron: conviene bajar
    sólo la manzana que haga falta.

## El catastro de Capurro

La BN no lo tiene, pero está completo en **Anáforas** (Facultad de Información y Comunicación, Udelar), digitalizado
del acervo del Museo Histórico Cabildo: [colección «Plano Catastro Capurro»](https://anaforas.fic.edu.uy/jspui/handle/123456789/90043),
8 libros (1.ª a 6.ª Sección, 1867-1871). El libro 4 es el PDF que ya subió Gus (S40). Los libros que faltan para la Ciudad Vieja:

- [1.ª Sección](https://anaforas.fic.edu.uy/jspui/handle/123456789/90372) (abr. 1867, PDF de 42 MB). Le faltan las manzanas 19 y 20, que quedaron encuadernadas en el libro 5.
- [2.ª Sección](https://anaforas.fic.edu.uy/jspui/handle/123456789/90373) (jun. 1867, 78 MB).
- [3.ª Sección](https://anaforas.fic.edu.uy/jspui/handle/123456789/90374) (ago. 1867, 51 MB).

El sitio rechaza las descargas automáticas: hay que bajarlos desde un navegador. Mientras tanto, S50 da la numeración
de todas las manzanas y S43 lo edificado en 1829.

## Correcciones

- **S37** (el plano de 1840 que subió Gus) es el ítem
  [6477 de la BN](https://bibliotecadigital.bibna.gub.uy/jspui/handle/123456789/6477): fotocopia de un manuscrito a
  tinta de la colección de J. M. Fernández Saldaña, publicado en el suplemento de El Día el 24/9/1939 («El Fuerte San
  José»). No es de la Library of Congress.

## Acceso

El servidor de la BN manda su certificado sin la cadena intermedia (Abitab SSL Domain Validated). Para descargar con
`curl` hay que confiar en el certificado del sitio (`--cacert` con ese certificado). Gus lo autorizó el 25/11/2026.
