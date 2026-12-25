# Pruebas locales con Playwright

## Recorrido, compartir, diario y artículos: 17 de septiembre de 2026

**75 escenarios comprobados.** El barrido de 78 combinaciones registró 69 aprobados, seis agotamientos de espera y tres omisiones por dispositivo. Los seis pendientes pasaron después con un trabajador: emociones/reyes, diario de escritorio y móvil, los 19 artículos, las rutas públicas de escritorio y sincronización de la carta diaria. En las pruebas de varias pestañas se añadió la espera explícita del campo del diario y la activación de la pestaña usada. No se ampliaron los tiempos máximos.

Las nuevas funciones aportan 12 combinaciones (seis casos en escritorio y móvil): exportación PNG en dos proporciones, compartición nativa simulada y privacidad de notas, favoritas/álbum/semana, recorrido completo, copia JSON restaurable y descarga del cuaderno con comprobación de pantallas de 320 píxeles. También se revisaron visualmente las capturas y las ocho páginas del PDF renderizadas con Poppler.

Lint, 21 pruebas de lógica/API, build y verificación de 237 páginas indexables aprobados. La compilación genera 239 HTML y 122 redirecciones. No se publicaron cambios ni se utilizaron cuentas personales; Supabase y las respuestas de IA se simularon en las pruebas de interfaz.

## Ronda editorial del 17 de septiembre de 2026

**59 escenarios verificados**, incluyendo 16 combinaciones nuevas sobre contenido y compatibilidad. El barrido completo tuvo 57 aprobados, dos tiempos de espera y tres omisiones por dispositivo. Los dos casos de escritorio pendientes (duplicados y notas del diario) pasaron después con un solo trabajador, sin cambios de código, en 14,3 y 12,9 segundos. Se conservaron las trazas y ambos informes; no se atribuye una causa definitiva a las demoras locales observadas.

- Cartas duplicadas fuera del catálogo y enlaces antiguos redirigidos.
- Carta diaria antigua restaurada con las tres perspectivas, pregunta y práctica visibles.
- Notas y fechas de entradas antiguas conservadas; la imagen corregida del Bibliotecario se aplica también al diario.
- Tiradas guardadas con los mismos identificadores, pregunta y fecha, mostrando los textos actuales.
- Enlaces entre emociones próximas y significado distinto de los cuatro reyes.
- Nuevas ilustraciones de Nueve de Espadas y Bibliotecario, sin imágenes repetidas en las 196 cartas activas.
- 199 archivos de imagen decodificados por Chrome. Capturas revisadas en escritorio y móvil simulado.
- Lint, build, auditor editorial, 11 pruebas de lógica/API y verificación de 233 páginas indexables aprobados.

Evidencias: [barrido completo](.private/browser/results-editorial-first.json), [repetición](.private/browser/results-editorial-repeated.json), [resumen conjunto](.private/browser/editorial-summary.json), [carta diaria móvil](.private/browser/screenshots/mobile-editorial-daily.png) y [Nueve de Espadas móvil](.private/browser/screenshots/mobile-tarot_9_espadas-corrected.png). Ver [revisión editorial](REVISION_CONTENIDO.md) para alcance y límites.

## Resultado

**43 escenarios comprobados satisfactoriamente.** El barrido de esta segunda ronda ejecutó 46 combinaciones: 41 pasaron, dos agotaron el tiempo de espera y tres se omitieron deliberadamente. Las dos que agotaron el tiempo (búsqueda de artículos y recorrido de rutas en escritorio) pasaron al repetirlas sin modificar el código: 19,7 y 49 segundos. No se reproduce el fallo; no se ha determinado su causa. Las tres omisiones corresponden al menú móvil en escritorio, al barrido de tamaños en el contexto móvil y a la decodificación duplicada de imágenes en móvil.

Lint, compilación, diez pruebas de lógica/API y verificación de las 235 páginas indexables generadas pasan. La revisión anterior también comprobó el arranque y cierre automático de la previsualización en un puerto independiente.

- 22 rutas públicas revisadas en escritorio (1440 × 1000) y móvil simulado (390 × 844).
- Portada comprobada también a 1024, 820, 768, 360 y 320 píxeles de ancho.
- Búsqueda y filtros de la biblioteca, navegación a cartas y recarga de una ruta con «ñ».
- Carta diaria: consulta explícita, recarga, historial, sincronización entre pestañas, almacenamiento bloqueado o dañado y registros de cartas retiradas.
- Cambio de día simulado: nueva carta disponible a medianoche sin recargar.
- Fórmula Maestra, Cruz Celta y Tirada de Roles: cantidad correcta de cartas únicas, persistencia de la pregunta y recuperación tras un fallo de IA.
- Respuesta satisfactoria de IA simulada: presentación y restauración con las mismas cartas.
- Horóscopo con texto publicado simulado, sin texto disponible y ampliación guardada cuando falla la IA.
- Menú móvil, Escape, devolución del foco tras cerrar un aviso y cancelación de una ampliación mientras se prepara.
- Páginas desconocidas con estado visual 404 y `noindex`.
- 197 imágenes locales decodificadas por el navegador; ningún error JavaScript en los escenarios comprobados.
- Diario: notas con guardado automático, recarga, sincronización entre pestañas, búsqueda, descarga TXT con acentos, enlace a la carta y aviso cuando el navegador solo permite guardar durante la sesión.
- Artículos: búsqueda sin distinguir acentos, filtros que conservan su estado al volver, estado vacío y navegación a las cartas de los 19 artículos. Títulos completos dentro de la cabecera en escritorio y móvil.
- Cruz Celta sin pregunta: diez explicaciones con sus posiciones y preguntas, ninguna llamada a IA, consulta de significados y vuelta a la misma tirada.

Los servicios de Supabase y de interpretación se simulan durante estos escenarios. No se insertaron mensajes ni se enviaron preguntas reales a proveedores. Las pruebas previas de PHP verifican por separado validación, límites y respuestas de error.

## Fallos corregidos durante la revisión

- El menú en tableta desplazaba todo el contenido fuera de la primera pantalla.
- Reglas antiguas reducían demasiado los títulos y anulaban el espaciado de móvil.
- Las pestañas del tarot y algunas cartas se recortaban o solapaban en pantallas pequeñas.
- La dirección del Roble devolvía HTML con estado 200. El archivo ya no se trata como una imagen; se usa un respaldo local y la portada muestra El Bosque. El sistema de copia comprueba ahora el formato real de las imágenes.
- Una carta retirada del catálogo bloqueaba la nueva consulta si seguía guardada en el navegador.
- Un artículo inexistente tenía una página de error inconsistente.
- Los avisos no gestionaban correctamente Escape y el foco; cerrar la ampliación durante la animación podía hacer que volviera a abrirse sola.
