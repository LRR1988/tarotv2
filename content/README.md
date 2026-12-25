# Edición de las cartas

La fuente de los textos públicos es `content/cards/*.json`. La instantánea de Supabase conserva el material anterior y los metadatos; importar de nuevo esa instantánea no sustituye los textos revisados.

## Catálogo

198 cartas: Naturaleza 30, Bestiario 30, Emociones 30, Oficios 30 y Tarot 78. Los identificadores `nature-1` y `monsters-1` se conservan como alias de `nature-rio` y `monsters-fenix`. Los tres registros que ya estaban ocultos siguen fuera del catálogo. No eliminar alias mientras puedan existir enlaces o diarios anteriores.

La Luna y El Sol de Naturaleza se conservan junto a los arcanos del tarot: pertenecen a mazos distintos y proponen enfoques diferentes. Un parecido temático no obliga a fusionar cartas. Sí exige explicar qué aporta cada una.

`content/cardImages.json` fija las dos ilustraciones corregidas: Nueve de Espadas y Bibliotecario de Vidas. El auditor comprueba que las 198 cartas tengan imágenes locales válidas y que ninguna comparta exactamente el mismo archivo de imagen. Ver [ilustraciones corregidas y prompts](ILLUSTRATIONS.md).

El Micelio y La Hidra son incorporaciones locales: sus metadatos están en `content/localCards.json`, sus textos en los archivos de sus mazos y sus WebP en `public/assets/cards/`. Ver [las dos cartas nuevas y sus prompts](NEW_CARDS.md).

## Un registro por carta

Cada registro contiene `id` y estos nueve campos de texto plano:

| Campo | Función |
| --- | --- |
| `focus` | Una frase que identifica la diferencia útil de esta carta. |
| `present` | Explica el símbolo aplicado a una situación reconocible. |
| `past` | Invita a revisar una experiencia; no afirma que haya ocurrido. |
| `future` | Propone preparación o posibilidades; no promete resultados. |
| `questionPast` | Una pregunta concreta para recordar y revisar. |
| `questionPresent` | Una pregunta concreta sobre una situación actual. |
| `questionFuture` | Una pregunta concreta sobre una decisión o preparación. |
| `practice` | Una acción breve, realizable y adaptable en el presente. |
| `nuance` | Un límite de la lectura o una diferencia respecto a cartas cercanas. |

No añadir párrafos para alcanzar una extensión arbitraria. Las tres interpretaciones deben ser distintas y suficientes para entenderse fuera de contexto. La práctica se propone hoy también cuando se ha elegido mirar al pasado o preparar el futuro. No se necesitan tres rituales casi iguales.

## Criterios

- Mantener una voz cálida y simbólica con vocabulario comprensible. Evitar «fenomenología», «control absoluto», «sabiduría infinita» y fórmulas intercambiables entre cartas.
- Revisar primero las cartas próximas. Calma trabaja el ritmo; Serenidad, la respuesta ante una dificultad; Paz Interior, la coherencia con las propias prioridades.
- Los cuatro reyes se distinguen por dirección y delegación, respuesta emocional, criterios de decisión y administración de recursos. Las figuras no prescriben género, edad ni personalidad fija.
- No atribuir a la carta conocimientos sobre otras personas, acontecimientos futuros, diagnósticos ni resultados económicos. El futuro es una invitación a preparar, no una afirmación adivinatoria.
- No culpar a quien atraviesa una dificultad ni exigir gratitud, perdón, productividad o aprendizaje a partir del daño. Reconocer límites materiales y apoyos externos cuando sean pertinentes.
- Prácticas opcionales, sin compras necesarias, fuego, ingestiones ni exposición de información privada. Formular acciones que se puedan adaptar a las circunstancias.
- El Bestiario ofrece interpretaciones literarias propias. No presentar una lectura contemporánea como explicación universal de la tradición de la que procede una criatura.
- No copiar interpretaciones modernas de otras webs. La referencia histórica consultada para la estructura del tarot es A. E. Waite, *The Pictorial Key to the Tarot* (1910), [parte II](https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_2) y [parte III](https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3). Los textos de este proyecto son reinterpretaciones propias, asistidas por IA, no traducciones del libro. Se conserva la numeración preexistente del proyecto: Justicia VIII y Fuerza XI; no se afirma seguir estrictamente una única escuela.

## Flujo de trabajo

1. Editar el registro correspondiente en `content/cards/`. Para una carta nueva creada aquí, añadir sus metadatos e identificador estable en `content/localCards.json`; conservar la instantánea remota original. Incluir su ilustración en `public/assets/cards/`.
2. Comparar su foco, preguntas y práctica con las cartas cercanas. Leer las tres perspectivas seguidas y después de forma independiente.
3. Ejecutar `npm run verify:content`. El informe privado incluye cobertura, duplicados literales y pares cuyo vocabulario merece revisión. La similitud léxica no certifica calidad ni detecta por sí sola todos los parecidos semánticos.
4. Ejecutar lint, pruebas, build y `verify:build`; revisar la carta en lectura y biblioteca con escritorio y móvil.
5. Publicar el paquete completo según la guía de despliegue. Las modificaciones de la base remota no cambian por sí solas esta edición local.

`npm run content:refresh` hace una copia y actualiza la instantánea original, no estos archivos editoriales ni `content/localCards.json`. El build combina ambas fuentes de metadatos. Si la base remota incorpora posteriormente una carta local con el mismo ID, el build se detiene para reconciliar expresamente los registros; nunca se publican dos versiones silenciosamente. También falla si aparecen cartas visibles sin revisar. Si se amplía deliberadamente un mazo, actualizar los recuentos esperados del auditor tras revisar la incorporación.

`scripts/prepare-content.mjs` combina metadatos con textos revisados y genera `deckSnapshot.json`, `blogSnapshot.json`, `pageIndex.json` y `public/api/cards.json`. No editar esos archivos derivados a mano. El catálogo de la API usa la misma interpretación presente que la biblioteca.

El antiguo comando `node scripts/populate_descriptions.js <id-de-carta>` ahora crea una plantilla vacía en `.private/editorial-drafts/`. No llama a proveedores, no escribe en Supabase ni publica contenido. Sustituye el bucle que generaba y guardaba automáticamente descripciones genéricas.

## Artículos revisados

`content/articles.json` contiene la nueva edición de los 19 artículos anteriores. Cada artículo conserva su `id`, asociación a una carta y las URL y fechas de publicación de la instantánea original. `reviewed_at` indica cuándo se revisó, también en los metadatos estructurados. La imagen es la ilustración local de su carta.

Los textos plantean una situación reconocible, explican el símbolo y proponen una pregunta o ejercicio específico. Los ejemplos son ilustrativos. No hay respuestas infalibles, predicciones personales, diagnósticos ni supuestas explicaciones históricas sin fuentes. Mantener títulos concretos y subtítulos descriptivos; no alargar artículos para alcanzar un número arbitrario de palabras.

Para editar, modificar título, entradilla, contenido Markdown, etiquetas y fecha de revisión en este archivo. Conservar los enlaces anteriores. Un artículo nuevo en la instantánea necesita su registro editorial: el build comprueba la cobertura antes de publicarlo. Si se amplía la colección, actualizar conscientemente el recuento esperado del auditor. El snapshot remoto sigue conservando el original.

## Publicaciones semanales posteriores

Los cinco artículos nuevos se mantienen en `content/posts/*.md`, con metadatos y fechas en `content/scheduledPosts.json`. Son independientes de los 19 artículos importados y sobreviven a una actualización de la instantánea remota. `scheduled-content.mjs` solo añade al catálogo público los que ya han vencido; los demás quedan fuera de los datos cliente, HTML y sitemap. No editar los snapshots derivados ni subir una vista previa futura al alojamiento. La fecha de revisión conserva el día real de preparación y la fecha de publicación corresponde al calendario.

Calendario, ejecución, copias y procedimiento para cambios durante la programación: [PROGRAMACION_BLOG.md](../PROGRAMACION_BLOG.md).

## Guías y revisión del 16/11/2026

`content/guides.json` contiene cuatro guías prácticas: preguntas, lectura comentada, comparación de cartas y diario. `/guide` es su punto de entrada. `LearningGuide.tsx` presenta los textos y el taller de preguntas, que funciona exclusivamente en memoria del navegador, sin persistencia ni envío. `prepare-content.mjs` incorpora sus rutas al índice utilizado por SEO, el sitemap y la lista de páginas permitidas en Analytics.

`content/articleCaseStudies.json` amplía cinco artículos existentes con ejemplos ilustrativos. Se integra al preparar los contenidos, preservando las URL y fechas originales. La fecha de revisión de esos cinco artículos es 16/11/2026; los demás conservan la anterior. Para futuras revisiones, ajustar la fecha correspondiente en `editorial-content.mjs` de forma que no se atribuyan revisiones nuevas a textos intactos. No aumentar fechas por una mera recompilación.

`src/data/signReflections.ts` contiene doce lecturas simbólicas sin fecha de pronóstico. La interfaz ya no consulta el feed diario de Supabase, cuya última fecha disponible comprobada fue 12/08/2026. Se conserva la ampliación opcional con tarot y sus datos guardados. El cambio no activa ni modifica los trabajos remotos de GitHub.

`verify:build` comprueba también que los enlaces internos apunten a páginas, archivos o redirecciones existentes. `scripts/check-editorial-ui.mjs` comprueba las nuevas guías, el taller, los doce signos, la recuperación de una ampliación y los saltos de foco/scroll en escritorio y móvil. Solo admite una vista previa local y bloquea recogida de Analytics y escrituras externas durante sus pruebas.

## Fuente del recorrido y cuaderno

`src/data/journey.ts` es la fuente compartida de «Siete pasos para empezar algo». Los identificadores de pasos y cartas sostienen el progreso del usuario: no cambiarlos por motivos de estilo. Tras editar sus textos, regenerar el PDF con `python scripts/build-notebook.py`, revisar sus ocho páginas renderizadas y reconstruir la web. El PDF definitivo que se sirve al visitante está en `public/downloads/`.
