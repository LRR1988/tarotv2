# Oráculo de Luz Rey

Web de cartas simbólicas, tarot, horóscopo, diario local y artículos. React + TypeScript + Vite; el build genera HTML completo para cada página pública. Supabase sirve el chat. Los doce signos tienen lecturas simbólicas sin fecha. Las cartas y artículos publicados viajan con la web para no depender de una consulta remota en cada visita.

## Desarrollo

Node 22 o superior. Copiar `.env.example` a `.env` y completar únicamente las variables necesarias. Las variables `VITE_*` son públicas. Nunca poner claves privadas bajo ese prefijo.

```sh
npm ci
npm run dev
npm run lint
npm test
npm run verify:content
npm run build
npm run verify:build
npm run test:browser
```

`npm run preview` permite revisar el HTML generado. No ejecuta PHP. La interpretación adicional necesita PHP 8.1+ con cURL: ejecutar `npm run dev:api` en otra terminal. Vite reenvía `/api` al puerto 8788. Configurar `.private/oracle-config.php` según el ejemplo de `server/` y añadir `http://127.0.0.1:5173` a sus orígenes solo en desarrollo. `PHP_BINARY` permite elegir el ejecutable. Sin IA disponible, las cartas y sus significados siguen funcionando.

## Contenido y rutas

Las pruebas de navegador usan Playwright con una instancia aislada de Chrome instalado, en escritorio y móvil simulado. Primero construir con `npm run build`; `npm run test:browser` inicia la previsualización en el puerto 4173. `PW_BASE_URL` permite elegir otro servidor local. Los servicios externos se simulan para las pruebas funcionales: no se publican mensajes ni se envían preguntas reales a la IA. Las capturas y trazas quedan en `.private/browser/`.

- `content/cards/*.json`: textos revisados de las 198 cartas. Ver [criterios y flujo editorial](content/README.md).
- `content/articles.json`: edición de los 19 artículos iniciales, con ejemplos y prácticas propios; conserva las URL y fechas de publicación anteriores e incorpora la fecha de revisión.
- `content/scheduledPosts.json` y `content/posts/` contienen las cinco publicaciones semanales hasta el 21 de diciembre de 2026. Consulta el [calendario](PROGRAMACION_BLOG.md).
- `content/localCards.json`: metadatos de El Micelio y La Hidra, conservados aunque se actualice la instantánea remota.
- `src/data/contentSnapshot.json`: instantánea original de datos y metadatos. `prepare-content.mjs` combina esa base con los textos editoriales y deriva cartas/artículos, índice SEO y catálogo público de la API.
- `src/prerender.tsx` y `scripts/prerender.mjs`: renderizan las páginas, sitemap, metadatos y redirecciones antiguas.
- `/archive/:id` y `/spread/archive/:id`: páginas permanentes de cada carta. Los nombres repetidos no colisionan.
- `public/.htaccess`: rutas estáticas y 404 reales en Apache. El build incorpora las redirecciones; subir la versión de `dist/`.
- `public/api/interpret.php`: valida solicitudes, limita el consumo diario y llama a OpenRouter desde el servidor.
- `/history`: últimas 365 entradas, notas locales, búsqueda, vista de los últimos siete días, álbum y favoritas. El TXT sirve para leer; la copia JSON permite trasladar entradas, favoritas y recorrido a otro navegador. La restauración combina los datos y conserva las notas actuales en caso de conflicto. Las notas no se envían al servidor ni a la IA.
- `/journey`: «Siete pasos para empezar algo», con preguntas, prácticas, notas y progreso local. Se puede seguir a cualquier ritmo, independientemente de la carta diaria.
- `/notebook`: muestra gratuita en PDF de ocho páginas A4, sin registro. El archivo publicado está en `public/downloads/`; `python scripts/build-notebook.py` lo regenera desde los mismos textos del recorrido. Requiere ReportLab, Pillow, pypdf y las fuentes Georgia de Windows. Revisar las ocho páginas renderizadas después de modificarlo.
- Compartir carta: PNG de 1080 × 1350 o 1080 × 1920, ilustración, pregunta de la perspectiva elegida y dirección de la web. Descarga de respaldo cuando el navegador no admite compartir archivos. Nunca incluye notas privadas.
- Las tiradas incluyen significados por posición y preguntas de reflexión sin depender de la IA. La tirada diaria se puede volver a abrir después de consultar una carta.
- `/blog`: búsqueda de artículos sin distinguir acentos y filtros por tema en la URL. Cada artículo enlaza su carta y otras lecturas del mismo tema.
- Los datos del diario y las tiradas se guardan en el navegador, con recuperación ante datos dañados y cambio de día local.

Para importar cambios desde Supabase: `npm run content:refresh`, revisar el diff y después construir. El comando crea una nueva copia remota antes de actualizar la instantánea local. Conserva los textos de `content/cards/` y `content/articles.json`; cualquier carta visible o artículo nuevo debe recibir una edición antes de que el build permita publicarlo. No ejecutar durante otra edición de los snapshots. La publicación automática del blog se sustituyó por generación manual de borradores; los cambios del workflow solo tendrán efecto después de subirlos al repositorio.

## Publicación y mantenimiento

Consulta la [edición del 21 de diciembre](PUBLICACION.md) para reproducir la web, la [guía de publicación](DEPLOYMENT_GUIDE.md) para preparar Hostinger y la [guía de medición](MEDICION.md) para Analytics y Search Console.

Las copias de seguridad, los informes de cuentas y las credenciales se conservan fuera del repositorio. `npm run backup:remote` exporta las filas legibles con la clave configurada y sus imágenes permitidas. Para una copia administrativa hacen falta también las políticas y los recursos de almacenamiento de Supabase.
