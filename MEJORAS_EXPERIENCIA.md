# Nuevos motivos para volver al oráculo

17 de septiembre de 2026. Implementación local; sin publicación en el alojamiento ni cambios en Supabase. Se conserva React + TypeScript y el diseño de las cartas.

## Qué puede hacer ahora el visitante

- **Compartir una carta:** preparar una imagen de publicación (1080 × 1350) o historia (1080 × 1920), descargarla, compartirla mediante el navegador o copiar su enlace. Incluye la ilustración original y la pregunta de la perspectiva elegida. Las notas privadas no forman parte de la imagen ni del mensaje.
- **Seguir un recorrido:** `/journey` ofrece «Siete pasos para empezar algo». Semilla, Camino, Quimera, Micelio, Jardín, Hidra y Horizonte acompañan una primera idea con preguntas y pruebas diferentes. Cada paso admite notas y se puede marcar o desmarcar. El recorrido tiene su propio progreso y no consume la carta diaria.
- **Construir un espacio personal:** `/history` reúne entradas, revisión de los últimos siete días, álbum de cartas recibidas y favoritas. El álbum deriva del historial conservado; no es un sistema de premios ni obliga a reunir cartas.
- **Conservar y trasladar sus notas:** exportar una copia JSON con diario, favoritas y recorrido; abrirla en otro navegador, revisar lo que se añadirá y restaurarla. Los conflictos conservan la nota actual. La misma copia puede importarse otra vez sin duplicar entradas. El TXT anterior sigue disponible para lectura.
- **Leer artículos más concretos:** los 19 artículos anteriores se han reescrito con ejemplos ilustrativos, preguntas y ejercicios propios. Se mantienen sus URL y fechas de publicación; la fecha de revisión aparece en la página y los datos estructurados. Cada uno utiliza la ilustración local de su carta y enlaza lecturas relacionadas.
- **Probar un cuaderno en papel:** `/notebook` ofrece una muestra gratuita de ocho páginas A4. Comparte textos con el recorrido e incluye espacio para escribir. Descarga sin registro y un enlace de correo para enviar comentarios voluntariamente.

La portada, la carta diaria, el menú y los artículos enlazan el recorrido. El catálogo sigue teniendo 198 cartas, 594 preguntas distintas y 198 prácticas; no se añadieron cartas de relleno en esta ronda.

## Datos y límites

`oracle_shadow_journal` mantiene las últimas 365 entradas. `oracle_personal_v1` conserva favoritas y progreso. Ambos usan el almacenamiento del navegador, con respaldo temporal en memoria cuando está bloqueado. Se muestran avisos cuando los cambios solo durarán esa sesión. No hay cuenta ni sincronización automática entre dispositivos: para trasladar datos se utiliza el JSON.

La restauración valida tipo, versión, fechas, identificadores y longitudes, con un máximo de 2 MB. Los nombres e imágenes de cartas actuales se recuperan del catálogo, no de URLs proporcionadas por el archivo. Las cartas retiradas conservan sus notas con una imagen local de respaldo. Si la copia supera el espacio restante de las 365 entradas, se informa y se conservan todas las entradas actuales.

El navegador puede ofrecer distintos destinos de compartición. Se comprueban el archivo y la compatibilidad antes de invocarlo; la descarga sigue disponible. Playwright utiliza una implementación simulada del menú nativo y no envía nada a otras aplicaciones. Referencias de la API: [Navigator.share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share) y [Navigator.canShare](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/canShare).

El recorrido, el contenido editorial y el PDF están en español. La navegación mantiene los controles en español e inglés; el recorrido avisa de la disponibilidad de sus textos cuando se elige inglés.

## Fuentes y mantenimiento

- `content/articles.json`: los 19 artículos revisados. La combinación editorial impide publicar artículos nuevos de la instantánea remota sin una edición correspondiente.
- `src/data/journey.ts`: fuente de los siete pasos; no cambiar los identificadores sin migrar el progreso guardado.
- `scripts/build-notebook.py`: genera el cuaderno con ReportLab, Pillow, pypdf y Georgia de Windows, desde los mismos textos e imágenes. Produce `output/pdf/` y copia el definitivo a `public/downloads/`.
- `src/lib/journalBackup.ts` y `src/lib/personalLibrary.ts`: formatos, validación y combinación de datos locales.
- `src/lib/cardSharing.ts`: composición de imágenes; se carga al utilizar la función.
- `src/engagement.css`: presentación de las nuevas funciones sin reemplazar la identidad gráfica del sitio.

El PDF definitivo tiene ocho páginas y pesa 5.480.000 bytes aproximadamente (5,5 MB decimales). Se renderizaron y revisaron las ocho páginas con Poppler: títulos, márgenes, escritura, pies y numeración. Las ilustraciones se reducen solo al incorporarlas al PDF; los originales de las cartas se conservan.

## Validación

Lint, 21 pruebas de lógica/API y build aprobados. El paquete genera 239 HTML, 237 URL de sitemap y 122 redirecciones antiguas. `verify:build` comprueba los metadatos, imágenes locales, PDF actualizado, fechas de revisión de los artículos y ausencia de claves privadas.

Las nuevas pruebas de navegador cubren PNG en ambos formatos, contenido de la compartición nativa simulada, cierre con teclado, favoritas, semana y álbum, los siete pasos, persistencia, exportación/restauración, conflictos, rechazo de archivos dañados, PDF y tamaños estrechos.

**75 escenarios de navegador comprobados en total**, incluidos los 12 nuevos (seis en escritorio y seis en móvil simulado). El barrido completo registró 69 aprobados, seis agotamientos de espera y tres omisiones deliberadas por dispositivo. Los seis pendientes pasaron al repetirlos con un solo trabajador. Las trazas mostraron esperas durante la carga de módulos locales; no se ha determinado una causa única. En los casos de sincronización se reforzó la prueba para esperar al campo del diario y activar la pestaña desde la que se escribe. No se ampliaron los límites de tiempo para obtener un aprobado.
