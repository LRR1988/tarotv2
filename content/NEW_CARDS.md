# El Micelio y La Hidra — 17 de septiembre de 2026

Dos cartas nuevas, con textos e ilustraciones propios, integradas en los mazos existentes. Naturaleza y Bestiario pasan de 29 a 30 cartas; el catálogo completo tiene 198.

| Carta | Enfoque | Archivo público |
| --- | --- | --- |
| El Micelio | Reconocer los apoyos invisibles y acordar una colaboración con límites. | [micelio.webp](../public/assets/cards/natture/micelio.webp) |
| La Hidra | Revisar la condición que hace reaparecer un problema. | [hidra.webp](../public/assets/cards/monsters/hidra.webp) |

Cada carta tiene tres interpretaciones temporales, tres preguntas distintas, una práctica, un foco y un matiz. El Micelio se centra en contribuciones poco visibles, frente a la orientación del Bosque o el cuidado regular del Jardín. La Hidra examina condiciones recurrentes, frente a la discusión circular del Minotauro o la acumulación del Behemoth. Son lecturas simbólicas propias.

## Integración

- Metadatos: `content/localCards.json`. Textos: `content/cards/nature.json` y `content/cards/monsters.json`.
- Enlaces: `/archive/nature-micelio` y `/archive/monsters-hidra`.
- El build incorpora ambas a biblioteca, tiradas, catálogo de la API, páginas estáticas y sitemap. El diario usa sus identificadores estables.
- Una importación remota mantiene los metadatos locales; una colisión de identificadores detiene el build y exige reconciliar los registros.
- Copia previa: `.backups/new-cards-20260917-121818/` (contenido, scripts, pruebas y README).
- Esta incorporación es local; no modifica Supabase ni despliega el sitio.

## Ilustraciones

Creadas con **imagegen integrado**, sin CLI ni una llamada API propia. Referencias de estilo: El Bosque para Naturaleza y El Grifo para Bestiario. Conservan marco, ornamentación, tipografía, pergamino y paleta de cada familia. Se revisaron las composiciones, los títulos y las siete cabezas de La Hidra.

PNG originales: `.private/new-card-art/micelio.png` y `.private/new-card-art/hidra.png`. Los WebP públicos conservan los 1024 × 1536 píxeles; conversión de formato mediante Chrome, calidad 0,88, sin alterar composición. No se sustituyen ilustraciones anteriores.

## Validación final

- `npm run lint`: correcto.
- `npm test`: 14 pruebas correctas, incluidas la conservación de cartas locales al combinar una importación simulada y la detección de colisiones de identificadores.
- `npm run build`: correcto; 237 páginas HTML, 235 direcciones en el sitemap y 122 redirecciones de cartas antiguas.
- `npm run verify:build`: verificadas las 235 páginas indexables, recursos y metadatos.
- Auditoría editorial: 198 cartas, 594 preguntas sin duplicados literales y 198 ilustraciones distintas. Las 58 cartas anteriores de estos dos mazos mantienen sus registros editoriales.
- Playwright: 8 comprobaciones correctas entre escritorio (1440 × 1000) y móvil (390 × 844). Incluyen encontrar y sacar ambas cartas, conservar la lectura al recargar, escribir y conservar una nota, volver desde el diario, filtros y alias antiguos. Tras precisar el texto de futuro de La Hidra para que se entienda por sí solo, se recompiló, se verificó de nuevo el resultado y se repitió su recorrido completo en ambos dispositivos: otras 2 comprobaciones correctas.
- Revisadas visualmente las ilustraciones y su integración en las páginas y lecturas. Evidencia en `.private/browser/screenshots/`, con nombres que incluyen `nature-micelio` o `monsters-hidra`. Informes: `.private/browser/results-new-cards-integration.json` y `.private/browser/results-new-cards-final.json`.

## Prompts utilizados

### Prompt de El Micelio

> Use case: illustration-story. Asset: one complete portrait oracle card, 1024 x 1536, for an existing Spanish Nature deck. Input image: El Bosque is a STYLE AND FRAME reference, not a scene to copy. Create a new card called EL MICELIO. Preserve the reference's exact visual family: aged golden parchment, finely crosshatched black botanical engraving, restrained amber/ochre/olive, rounded worn corners, botanical scrollwork and leaf ornament border, full uncropped card. Scene: an intimate forest-floor cutaway. Several beautifully detailed small woodland mushrooms grow among moss, fallen leaves and a decaying branch. Below the surface, a broad intricate network of very fine pale branching fungal filaments winds through dark textured soil. The underground network is the dominant motif and occupies about half the illustration; distinguish the fine filaments from thicker plant roots. A little soft woodland light above, rich dark soil below. An evocative antique naturalist's illustration, not a modern scientific diagram; no labels, no arrows, no humans, no central giant tree, no deer. Lower parchment scroll ribbon in the same position, proportions and bold classical black serif capital lettering as the reference, exact text: "EL MICELIO". Small symmetrical botanical ornament beneath the ribbon. No other words, watermark or numerals. Keep the entire title and border visible. Original composition, same collectible deck.

### Prompt de La Hidra

> Use case: illustration-story. Asset: one complete portrait oracle card, 1024 x 1536, for an existing Spanish Bestiary deck. Input image: El Grifo is a STYLE AND FRAME reference only. Create a new card called LA HIDRA. Preserve the same collectible deck's aged golden parchment, dark bronze and black finely crosshatched engraving, rounded worn corners, ornate gold border, top crescent moons inside circles with small adjacent stars, arched inner frame, elaborate bottom filigree and parchment name ribbon. Original scene: a majestic, wingless, many-headed serpentine Hydra stands in an ancient reed-filled marsh with weathered stones, still water, distant ruins and low mist. One coherent scaled reptilian body with a curled tail and exactly SEVEN long, individually traceable necks, each ending in ONE distinct elegant serpent head. Arrange all seven heads in a clear balanced fan above the body, heads fully separated, no tangles or fused faces. Dense engraved scale detail, formidable quiet presence, subtle amber illumination in mist, muted umber and antique gold palette. No wings, fire, lightning, battle, human figures, wounds or severed heads. This is a creature portrait, not a combat scene. Keep the full creature within the inner illustration and the full frame uncropped. Lower parchment banner matches reference positioning and size, with exact Spanish title "LA HIDRA" in bold black classical serif capitals. No other text, numbers or watermark. Match the established border and typography closely, but do not copy the griffin's composition.
