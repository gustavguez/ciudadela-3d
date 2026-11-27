# Fuentes, decisiones y certeza — v0.5

Momento representado: **c. 1810**, una plaza **en obra**, no terminada:
- La Ciudadela estaba terminada desde 1780.
- Las Bóvedas son de 1794-1806.
- El Cubo del Sur se estaba terminando (1808-1812).
- La Iglesia Matriz se consagró en 1804, pero sus torres y su cúpula se empezaron en 1809.
- El Cabildo, iniciado en 1804, seguía sin coronamiento.

El catálogo completo de fotos, planos y artículos, con licencias, está en [`referencias/README.md`](referencias/README.md). El informe de investigación está en [`../investigacion/reports/`](../investigacion/reports/).

## Qué cambió en la v0.6

Material aportado por Gus: el plano de Diego Cardozo de 1744 (S29), un plano de 1840 (S37), dos fotos del Centro de
Fotografía (S38, S39), las láminas de Vidal (S28) y los libros 1 a 4 del catastro de Capurro (S40).

| Qué | Antes | Ahora | Por qué |
|---|---|---|---|
| Nombres de los baluartes | Según S13, sin fuente primaria (aproximado) | Confirmados | Cardozo 1744 los rotula: A San Felipe, B Santa Isabel (campaña), C San Fernando, D Santa Bárbara (puerta). |
| Caras y flancos de los baluartes | Supuestos (retiro 22 m, hombro 30/8) | Medidos en Cardozo: retiro 26 m, hombro 33/12 | Con su escala de 30 toesas. Aproximados (±10 %). La cortina oeste no se movió; el centro se corrió 4 m al oeste. |
| Lado exterior | 136 m (70 toesas, Borja) | Igual | En Cardozo da unas 72 toesas (≈140 m): coinciden dentro del error de medir sobre una foto. |
| Interior | Conjetural: comandancia y almacenes del lado de la puerta | Según la leyenda de Cardozo | Iglesia con casas del capellán y del gobernador del lado de la campaña; oficiales y cocinas a los lados de la puerta; almacenes de víveres y pertrechos en los baluartes de la puerta; aljibes (P) del lado de la puerta. Las medidas siguen supuestas. |
| Nombres de las calles | Dato (S13, S14) | Dato, con una fuente más | El plano de 1840 (S37) los da todos y en el mismo orden. |
| Fichas | Sin fotos | Ciudadela, iglesia de la Ciudadela y Matriz con foto | Sólo imágenes CC0 o de dominio público. Las de PARES no se muestran. |

**Quedó en duda.**

- El perfil de Cardozo acota **24 pies** (≈6,7 m) de muro. No está claro si se mide desde el fondo del foso o desde el
  terreno, así que la altura del modelo (5,2 + 1,5 m sobre el terreno y 4 m de foso) no se cambió.
- Cardozo dibuja en 1744 lo que **faltaba hacer en amarillo**: todo el interior. Lo que se terminó en 1780 puede
  diferir del proyecto. La maqueta del CdF (S39) coincide en lo grueso (cuarteles alrededor del patio, iglesia enfrente
  de la puerta), pero es una reconstrucción posterior.
- Vidal (c. 1816-1818) dibuja una cúpula con torres que tomamos por la Matriz. Es posterior a 1810 y no cambia el modelo.
- El catastro de Capurro (S40) trae, manzana por manzana, los lotes y lo edificado del sureste de la Ciudad Vieja en
  1867. Ya se pasaron nueve manzanas (ver abajo); faltan la 51 y las que corta la calle de la Brecha.
- Los planos de la Biblioteca Nacional ya se revisaron (S41 a S53): qué aporta cada uno está en [`referencias/BIBLIOTECA_NACIONAL.md`](referencias/BIBLIOTECA_NACIONAL.md). Todavía no se pasaron al modelo.

**Segunda parte de la v0.6.**

| Qué | Antes | Ahora | Por qué |
|---|---|---|---|
| Casas de 9 manzanas del sureste (Capurro 54, 46, 25, 53, 47, 36, 26, 52 y 48) | Generadas (ambientación) | Lo edificado del catastro de 1867, lote por lote, con patios (aproximado) | Es el dato lote por lote más cercano a 1810. Las piezas fuera de las murallas de 1810 o sobre la Matriz y el Cabildo se descartan. Altura y fachadas: supuestas. |
| Foso del frente norte | No estaba | Foso seco de 2,5 m bajo el terreno, con escarpa y contraescarpa de piedra y un puente frente al Portón de San Pedro | S9 y S17: foso tallado en la roca (1794-1806) y unos 10 m de escarpa desde el fondo. Ancho de 17 m (20 varas, como el de la Ciudadela): supuesto. Forma del puente: supuesta. |
| Foso del frente sur | No estaba | Sigue sin dibujarse | En 1810 no estaba terminado: la contraescarpa del Portón de San Juan es de 1817 (S9). |
| Costa sur | Cuñas oscuras | Barranca continua | Eran triángulos largos del terreno que el relieve no partía, y el camino del Portón de San Juan, que se metía en el río. |
| Juego «¿Dónde queda?» | Estaba | Reemplazado por el **paseo** | Pedido de Gus: un vuelo por los lugares importantes, como un bus turístico. |

## Qué cambió en la v0.5

Casi todo lo de esta versión se tomó del visor de Buenos Aires de 1867 de @mormonnegro (**S33**,
<https://github.com/mormonnegro/baires-interactivo>, MIT): el método, varias ideas y el código del dibujo a tinta.

| Cambio | Antes | Ahora | Fuente |
|---|---|---|---|
| Georreferencia | Giro de la cuadrícula estimado (~11°), un plano esquemático de base | **Calce** contra 19 calles de la cartografía de la Intendencia: giro 21,85°, corrimiento 3 y 33 m, posición medida de cada calle (`tools/calce.mjs`) | S34, método de S33 |
| Calles | 12 transversales | 11: **Solís y Alzáibar son la misma línea** (Santiago al norte, San Agustín al sur). Dónde cambiaba el nombre en 1810 no está verificado | S34, S13 |
| Relieve | Llano | Curvas de nivel de 2 m interpoladas, casas de hoy limadas, agua de 1810 a cero. **Aproximado** | S35, método de S33 |
| Dibujo | Texturas realistas | **Tinta** sobre papel, con el plano en el suelo y en las azoteas; color aparte | código de S33 |
| Plano | — | Plano de 1810 **dibujado** con los datos del modelo. No es un documento de época y lo dice | — |
| Patios | Vacíos | Frutales, parras y aljibes (**supuesto**: se sabe que había, no dónde) | S31, S36, idea de S33 |
| Frentes | Libres | Múltiplos de 5 varas (0,859 m la vara) | idea de S33 |
| Lo de hoy | — | Las calles actuales en rojo sobre el plano | S34, idea de S33 |
| Línea de tiempo | — | 1724-1830. Sólo **saca** lo que no existía: los años salen de las `fechas` de cada lugar | idea de S33 |
| Buscador y «dónde estás» | — | Lugares, calles de 1810 y de hoy, esquinas | idea de S33 |
| Juego | — | «¿Dónde queda?», con lugares y esquinas sobre el plano sin nombres | idea de S33 |
| Agregar lugares | A mano | `tools/ubicar.mjs` y `docs/AGREGAR_LUGAR.md`: foto + ubicación → lugar | método de S33 |

## Qué cambió en la v0.2

| Cambio | Antes (v0.1) | Ahora (v0.2) | Fuente |
|---|---|---|---|
| Cuadrícula | Calibrada sobre el plano ilustrativo S2 | Corrida unos 35 m al oeste, con B. Mitre en x ≈ -106. Se controló con dos puntos: el Cabildo, a 175 m de la Puerta, y el Mercado del Puerto, a 996 m. | S11, S13, S21 |
| Nombres de calles | 3 equivalencias seguras y el resto con "?" | Las 19 equivalencias quedan documentadas. Se agregaron San Telmo (B. Mitre) y San Agustín (Alzáibar), y San Diego (Washington) como el tramo oeste de San Gabriel. | S13, S14 |
| Murallas | Línea recta en x = -38 | Trazado sobre calles actuales: Cubo del Norte en B. Mitre, San Pascual, Portón de San Pedro en 25 de Mayo, San Luis en Rincón y Juncal, San Sebastián en Buenos Aires y B. Mitre, Parque de Artillería en Reconquista y J. C. Gómez, Portón de San Juan y Cubo del Sur en Treinta y Tres. Altura 7,5 m. | S13, S20, S30 |
| Ciudadela | 140 m de lado, foso de 20 m | 136 m de lado (70 toesas) y foso de 17 m (20 varas) | S15, S16 |
| Bóvedas | Caja de 10 × 5,5 m | 14 m de fondo, 8 m de alto y 34 arcos, desde el Cubo del Norte hacia el oeste | S9, S26 |
| Iglesia Matriz | 62 × 26 m, con torres y cúpula terminadas | 63 × 21 m (75 × 25 varas), torres a medio levantar con andamios y sin cúpula | S22, S23 |
| Cabildo | Completo, con frontón y torre | En obra: sin frontón ni torre, con andamios | S21 |
| Casa de Gobierno | Fuerte abaluartado con una casa | Edificio bajo de piedra con patio y techo de teja, girado respecto de la cuadrícula, con el anexo de dos plantas de 1808 | S24 |
| Casa de Comedias | Edificio genérico | Galpón con techo de tablillas, en la manzana del Palacio Taranco | S25 |
| Hospital de Caridad | Posición tomada de S2 | Manzana del Hospital Maciel (25 de Mayo, Maciel, Washington y Guaraní) | S13 |
| Fuerte de San José | Posición tomada de S2 | Manzana de L. Cuestas, Cerrito, Guaraní y Piedras; se ensanchó la punta noroeste de la costa | S13 |
| Casas | Paleta de cal y ocres | Casi todo encalado blanco (los colores fuertes son del s. XIX), y "El Bajo" del sur con la mitad de densidad | S27 |

## Qué es documentado, aproximado y conjetural

| Elemento | Certeza | Decisión tomada |
|---|---|---|
| Puerta de la Ciudadela | Documentado (forma) | Medidas estimadas usando personas como escala en S4 y S5 (±15%). El escudo de la tarja es **conjetural**; la piedra de armas llegó en 1750 y se destruyó en 1815, así que estaba en 1810. |
| Ciudadela: planta de 4 baluartes, foso seco, puente levadizo, capilla frente a la puerta | Aproximado | Lado de 136 m (S15) y foso de 17 m (S16). Muro de 5,2 m más 1,5 m de parapeto sobre el terreno y foso de 4 m, para dar unos 10 m desde el fondo (11-12 varas, S16/S17). |
| Revellín de la Ciudadela | **Conjetural** | Lo dibujan S2 y S6, pero ninguna fuente escrita lo menciona. |
| Nombres de los baluartes de la Ciudadela | Conjetural | San Felipe, Santa Isabel, San Fernando y Santa Bárbara (S12, S16), sin esquina asignada. |
| Interior de la Ciudadela | Conjetural | S12 enumera los usos; la disposición es inventada. Edificios de dos plantas con escaleras en los ángulos del fondo. |
| Cañones | Conjetural | 50 bocas de fuego: 22 hacia la campaña y 28 hacia la ciudad (S12, S16). Su distribución es inventada. |
| Trazado de murallas y obras del frente de tierra | Aproximado | Posición de cada obra según calles actuales (S13). La forma en planta de los baluartes no se publicó. |
| Foso y contraescarpa del frente de tierra | **No modelado** | Foso seco tallado en la roca en el norte (1794-1806); el sur estaba incompleto hasta 1817 (S9). Pendiente. |
| Portón de San Juan | Conjetural | Ubicación discutida: Reconquista e Ituzaingó, o Brecha y Camacuá (S13). |
| Bóvedas | Aproximado | Medidas de S9 y S26; la longitud ("dos cuadras") es aproximada. |
| Iglesia Matriz, Cabildo | Aproximado | Ubicación y medidas generales documentadas; las fachadas de 1810 son conjeturales. |
| Casa de Gobierno, Casa de Comedias, Hospital de Caridad | Aproximado | Ubicación documentada; forma conjetural. |
| Convento de San Francisco, Capilla de los Jesuitas, Cuartel de Ingenieros | Conjetural | Posición tomada de S2 y corrida con la cuadrícula. |
| Casas | Conjetural | Generadas por manzana con semilla fija; **no** son lotes reales. |
| Calles (nombres coloniales y actuales) | Documentado | S13, S14. Los nombres se pusieron en 1778 y se cambiaron en 1843. |
| Costa | Aproximado | Tomada de S2 y corrida hacia el oeste; sigue siendo esquemática. |
| Relieve | No modelado | Falta la loma central y la caída hacia el sur ("El Bajo"). |
| Orientación (norte) | Conjetural | Giro de unos 11°, sin fuente. La trama sigue la "curva solar", así que no apunta al norte. |

## Contradicciones entre fuentes (pendientes)

1. Altura de los muros de la Ciudadela: 11 varas (S16), 12 varas (S17), 10 m (S10), 9 m (S12).
2. Profundidad del foso: 13 m o 15 varas (S10, S16). Es incompatible con la foto de 1868; probablemente sea la altura total desde el parapeto hasta el fondo.
3. Material de la Puerta: "granito gris" (S12) o "ladrillo por ladrillo" (S11).
4. "San Felipe": baluarte de la Ciudadela (S12) o batería que dio origen al Fuerte de San José (S1, S9).
5. Ubicación del Portón de San Juan (S13).
6. El informe tiene unas 25 contradicciones más, con la lectura recomendada para cada una.

## Próximos pasos

- Conseguir tres documentos: el plano AGI MP-BUENOS_AIRES,56 (S29), el plano de José del Pozo de 1812 (AGMM ury-2/3) y Mata et al. 2013 (MEC). Son los que tienen las medidas finas.
- Georreferenciar sobre el catastro Capurro (1867) y OpenStreetMap.
- Modelar el foso y la contraescarpa del frente de tierra, y el relieve.
- Descargar a mano las imágenes "pendiente de descargar" del catálogo.
