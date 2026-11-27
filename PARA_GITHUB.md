# Pasar el proyecto a GitHub

Este zip tiene todo lo necesario para ver y seguir el proyecto: el visor, los datos, las herramientas
y la investigación. No necesita compilarse: alcanza con servir la carpeta con cualquier servidor
estático, por ejemplo `python3 -m http.server`, y abrir `index.html`.

## Pasos

1. Crear un repositorio vacío en GitHub, sin README ni licencia.
2. Descomprimir el zip y, dentro de la carpeta, correr:
   ```
   git init
   git add .
   git commit -m "Montevideo amurallado c. 1810: primera versión"
   git branch -M main
   git remote add origin https://github.com/USUARIO/REPO.git
   git push -u origin main
   ```
3. Si se quiere ver en línea: Settings → Pages → rama `main`, carpeta `/` (raíz).

## Qué quedó afuera, y por qué

Va aparte, en `ciudadela-3d-material-privado.zip`, para no publicar nada cuyos derechos no están claros:

- `docs/referencias/textos/texto_puerta_ciudadela_laizquierdadiario.txt`: copia de un artículo de
  La Izquierda Diario (S1). Sus derechos son del sitio: en un repositorio público va sólo el enlace.
- `docs/referencias/imagenes/`: planos, grabados y fotos de referencia de varios orígenes (Biblioteca
  Nacional, PARES, Centro de Fotografía, fotos aportadas). Falta confirmar la licencia de cada una antes de
  publicarlas. Los enlaces de las fichas que apuntan a estos archivos no van a abrir hasta que se agreguen.

Si el repositorio va a ser privado, se puede copiar el contenido del zip privado encima sin problema.

## Antes de hacerlo público

- Elegir una licencia para el código del visor (ver `LICENCIAS.md`; hoy dice «a decidir»).
- Los datos de OpenStreetMap (ODbL) piden atribución: ya está en `LICENCIAS.md` y en la ficha S56.
