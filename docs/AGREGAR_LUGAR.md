# Cómo agregar un lugar con una foto y su ubicación

El camino corto: se manda **una foto** y **dónde estaba**, y el lugar entra al modelo con su ficha, su foto y su
certeza. Adaptado del skill `agregar-lugar` del visor de Buenos Aires (S33).

## Lo que hace falta

1. **La foto** (o grabado, o plano), con:
   - **autor** y **fecha** (aunque sea aproximada: «c. 1865»);
   - **licencia**: dominio público, CC BY, CC BY-SA, o una foto propia. **Una foto sin licencia clara no entra**,
     por linda que sea: se usa sólo para modelar, sin mostrarla;
   - **de dónde sale** (un enlace, un libro con su página, un archivo con su signatura).
2. **Dónde estaba**, una de estas (mejor dos):
   - una **esquina** con nombres de hoy o coloniales: «Rincón y Zabala», «San Gabriel y San Francisco»;
   - una **latitud y longitud** (de Google Maps: clic derecho sobre el lugar → copiar las coordenadas);
   - de qué lado de la calle y a cuántos metros de la esquina, si se sabe.
3. Si se sabe: **qué era**, **de cuándo a cuándo existió**, y cualquier medida (frente, altura, pisos).

## Los pasos

1. **Ubicar.** Nunca de memoria: con dos fuentes que no dependan una de la otra.

       node tools/ubicar.mjs "Rincón" "Zabala" --punto -34.9075 -56.2075

   Da los metros del modelo (`x`, `z`) por la cuadrícula de 1810 y por el cruce de las calles de hoy (S34), cuánto
   difieren, la manzana, qué lugares ya hay a menos de 60 m y una **plantilla** para `LUGARES`. Si avisa que algo
   difiere de más, se revisa antes de seguir.
2. **La foto.** Va a `fotos/<clave>.jpg` (lado mayor de 1600 px como mucho) con un `fotos/<clave>.json` al lado:

       { "archivo": "fotos/<clave>.jpg", "titulo": "…", "autor": "…", "fecha": "…",
         "licencia": "…", "url": "…", "nota": "qué se tomó de la foto para el modelo" }

3. **El lugar.** La plantilla de `ubicar` se pega **al final** de `LUGARES` en `js/data.js` y se completa:
   - `tipo`: uno que ya exista (`edificio`, `iglesia`, `galpon`, `fuerte`, `cubo`, `porton`, `plaza`…);
   - `tam`, `altura`, `rot`: de la foto o de una fuente; si no, **supuesto**, y se dice en el comentario y en
     `notasMedidas` («las alturas son supuestas»);
   - `fechas` (texto con fuente) y `anios: [desde, hasta]` para la línea de tiempo, sólo si los años salen de una
     fuente; si no, se deja `[null, null]`;
   - `certeza`: `documentado` si posición y forma salen de fuentes; `aproximado` si la posición sí y la forma no;
     `conjetural` si es una reconstrucción plausible;
   - `fuentes`: los `S..` que correspondan; si es una fuente nueva, se agrega a `FUENTES` con el número siguiente;
   - `fotos`: la entrada con autor, fecha, licencia y enlace (la ficha la muestra).
4. **Revisar.** Abrir el visor, buscar el lugar por su nombre, mirarlo desde arriba y a pie, abrir su ficha y la
   capa **Qué es dato y qué supuesto**. Que no pise una casa generada ni una calle.
5. **Anotar** en `docs/FUENTES_Y_CERTEZA.md` lo que se decidió y lo que quedó en duda.

## Lo que no se negocia (de S33)

- **No se inventa nada**: ni un año, ni un autor, ni una medida. Lo que no se pudo verificar es un supuesto y se
  dice dos veces: en el comentario de `data.js` y en el texto que lee el público.
- Si dos fuentes no coinciden, la ficha lo dice en vez de elegir.
- Los textos de la ficha: oraciones cortas, en pasado, con el dato concreto y sin adjetivos de folleto.
