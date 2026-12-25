# Revisión editorial — 17 de septiembre de 2026

Los 19 artículos que figuraban como pendientes se han reescrito en una ronda posterior, junto al recorrido, las favoritas, las copias del diario y el cuaderno gratuito. Ver [MEJORAS_EXPERIENCIA.md](MEJORAS_EXPERIENCIA.md) para el estado actual. El cuerpo de este informe conserva los resultados de la revisión inicial.

Actualización posterior: se han añadido **El Micelio** y **La Hidra**. El catálogo local actual suma **198 cartas, 594 preguntas y 198 prácticas**, con 30 cartas en Naturaleza y 30 en Bestiario. Consulta [las incorporaciones y su validación](content/NEW_CARDS.md).

El informe de la depuración inicial que sigue corresponde a **196 cartas revisadas**, con **588 preguntas distintas** y **196 prácticas**. Se reescribió el contenido de los cinco mazos, no solo una muestra. Los cambios están en la copia local; no se ha publicado la web ni modificado la base de datos de producción.

## Duplicados de cartas e imágenes

| Problema | Corrección |
| --- | --- |
| El Rio y El Río dentro de Naturaleza | Se conserva `nature-rio`; `nature-1` redirige a esa carta. |
| El Fenix y El Fénix dentro del Bestiario | Se conserva `monsters-fenix`; `monsters-1` redirige a esa carta. |
| Nueve de Espadas mostraba la misma imagen que Ocho de Espadas, incluso con su título | Nueva ilustración propia, con nueve espadas y el título correcto. |
| Bibliotecario de Vidas mostraba la ilustración y el título del Cartógrafo del Destino | Nueva ilustración de biblioteca y lectura, con su propio título. |

Las dos ilustraciones se crearon con la herramienta integrada imagegen. Se conservaron los originales y se añadieron [Nueve de Espadas](public/assets/cards/espadas/nueveespadas-v2.webp) y [Bibliotecario de Vidas](public/assets/cards/trades/bibliotecariovidas.webp). Los prompts, referencias y comprobaciones están en [content/ILLUSTRATIONS.md](content/ILLUSTRATIONS.md).

El auditor verifica que las 196 imágenes utilizadas sean WebP locales válidos y tengan hashes diferentes. Esto descarta archivos exactamente duplicados, no certifica que toda posible semejanza visual haya desaparecido. El paquete conserva 199 imágenes locales, incluidas ilustraciones antiguas que ya no se seleccionan para estas cartas.

Los enlaces antiguos, la carta diaria guardada y las notas del diario conservan compatibilidad. La unificación no borra fechas ni notas. Las tiradas guardadas muestran los textos revisados para las mismas cartas; no cambian su selección, pregunta o fecha. El Bibliotecario también muestra su nueva imagen en entradas antiguas del diario sin reescribirlas.

## Diferencias editoriales

| Cartas cercanas | Diferencia trabajada |
| --- | --- |
| Calma / Serenidad / Paz Interior | Bajar el ritmo / responder al desacuerdo / decidir de acuerdo con las propias prioridades. |
| Culpa / Remordimiento / Vergüenza | Delimitar responsabilidad / reparar una acción / separar exposición o juicio del propio valor. |
| Reyes de Bastos / Copas / Espadas / Oros | Dar dirección y delegar / elegir la respuesta emocional / aplicar criterios / administrar recursos con continuidad. |
| As / Paje / Caballero de Bastos | Probar una idea / aprender mediante exploración / actuar sin dejar compromisos pendientes. |
| Luna y Sol en Naturaleza y Tarot | Se mantienen por pertenecer a mazos distintos, con enfoques propios y enlaces entre interpretaciones. |

Cada carta incluye un foco breve, interpretaciones de pasado/presente/futuro, tres preguntas, una práctica y un matiz. Se han retirado rituales e invitaciones redundantes. Los textos del pasado invitan a recordar; los del futuro preparan posibilidades sin afirmar que algo vaya a suceder. Las prácticas son opcionales y adaptables.

En el tarot, la mediana de las interpretaciones del pasado pasa de 4 a 26 palabras y la del futuro de 4 a 27. El presente pasa de 84 a 40: se ha equilibrado la información y retirado extensión que no aportaba diferencias. Las longitudes describen el cambio, no son una medida automática de calidad.

El informe automático no encuentra preguntas repetidas literalmente, tampoco entre perspectivas diferentes. Se revisaron los seis pares señalados por semejanza de vocabulario: comparten temas, pero difieren en la situación y la pregunta propuesta. La validación automática complementa la revisión del texto; no sustituye el criterio editorial.

## Lectura y mantenimiento

- La carta diaria muestra la pregunta y la práctica, antes ocultas por la vista simplificada. Los matices quedan en un desplegable y hay enlace a todas las perspectivas.
- La biblioteca muestra el foco de cada carta. Las fichas de varios grupos próximos enlazan sus diferencias para facilitar la comparación.
- Las tiradas muestran la pregunta específica de cada carta; la orientación general de la posición se puede desplegar aparte.
- La guía del tarot deja de repetir «control absoluto» y otras fórmulas que contradecían las nuevas lecturas.
- Los textos se editan en `content/cards/`; `content/cardImages.json` conserva las correcciones visuales. Importar de nuevo Supabase no los sobrescribe.
- El build comprueba cobertura completa, duplicados, campos, las 78 cartas del tarot e imágenes. Una carta nueva sin revisar impide completar la compilación.
- El antiguo generador de descripciones se ha sustituido por plantillas locales para revisión. No publica automáticamente ni llama a proveedores.

El bloque de datos de cartas baja de aproximadamente 678 kB a **291 kB**, de unos 198 kB a **76 kB comprimidos**. La versión genera **235 documentos HTML**, **233 URL de sitemap** y **120 redirecciones antiguas**. El catálogo usado por la API recibe las mismas interpretaciones revisadas.

## Validación

La comprobación editorial, lint, compilación, las **11 pruebas de lógica/API** y la verificación de las **233 páginas indexables** pasan.

En navegador se comprobaron **59 escenarios** en escritorio y móvil simulado. El barrido de 62 combinaciones terminó con 57 aprobadas, dos tiempos de espera y tres omisiones deliberadas por dispositivo. Los dos casos de escritorio —redirecciones de duplicados y notas del diario— pasaron al repetirlos con un solo trabajador, sin cambiar el código: 14,3 y 12,9 segundos. La traza inicial mostró demoras en la carga de archivos locales; no se ha determinado la causa de esas demoras.

Se comprobaron la restauración de los dos identificadores antiguos, conservación de fechas/notas, las tres preguntas temporales, la práctica visible en lectura diaria, las tiradas guardadas con texto actualizado, los enlaces entre cartas próximas y las nuevas ilustraciones, también en el diario anterior. Se decodificaron las 199 imágenes del paquete. No se detectaron errores de JavaScript en los escenarios completados. Se revisaron visualmente capturas de escritorio y móvil.
