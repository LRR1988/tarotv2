# Revisión de Oráculo de Luz Rey — 16 de septiembre de 2026

## Decisión técnica

**Edición del 17/09/2026** 198 cartas, 19 artículos revisados, recorrido, favoritas, copias restaurables, imágenes para compartir y cuaderno gratuito. La versión local genera 239 documentos HTML, 237 URL de sitemap y 122 redirecciones. Ver [MEJORAS_EXPERIENCIA.md](MEJORAS_EXPERIENCIA.md), [revisión inicial de las cartas](REVISION_CONTENIDO.md) y [las dos incorporaciones](content/NEW_CARDS.md). Los recuentos y pendientes del resto de este documento describen rondas anteriores.

Se conserva React con TypeScript. Los problemas detectados no justificaban cambiar todo el lenguaje: faltaban páginas con contenido HTML propio, había errores en el estado diario y la clave de IA se exponía al navegador. El build ahora genera páginas estáticas completas; un endpoint pequeño en PHP mantiene la clave privada en un alojamiento compatible con Apache/PHP.

## Cambios

- Portada renovada, consulta diaria explícita, biblioteca con búsqueda/filtros y páginas detalladas de cartas.
- 237 documentos HTML, de los que 235 se incluyen en el sitemap. Cada página tiene título, descripción, canonical y datos estructurados. El historial local y la página 404 no se indexan.
- 118 redirecciones de direcciones antiguas; los identificadores de carta evitan colisiones entre nombres repetidos. Compatibilidad con caracteres como «ñ».
- Imágenes propias disponibles localmente, datos publicados incluidos con la web y fallback para imágenes de generación externa.
- Recuperación ante almacenamiento dañado o bloqueado, conservación de cartas repetidas en días distintos, desbloqueo a medianoche y corrección de unidades en el cálculo lunar aproximado.
- El horóscopo lee los textos publicados sin depender de una clave de IA en el navegador. Las consultas ya no intentan generar los doce signos desde el visitante.
- Interpretaciones opcionales mediante API con validación, timeout, límites globales y por dirección. Si falla la IA, se conserva el significado original de la carta.
- Correo unificado: **hola@oraculoluzrey.com**. Páginas de contacto, privacidad, almacenamiento y criterio editorial.
- Verificación AdSense mediante etiqueta meta y `ads.txt` de la cuenta facilitada. Los anuncios no están activados.
- El generador de blog prepara borradores manuales para revisión. Sus cambios no afectan a GitHub hasta que se suban al repositorio.

## Validación y límites

`npm run lint`, `npm test`, `npm run build` y `npm run verify:build` pasan. Las diez pruebas cubren almacenamiento, cambio de día, notas y conservación del historial, fase lunar y validación/límites de la API PHP. El verificador recorre las 235 páginas del sitemap, sus imágenes locales, metadatos, etiquetas de verificación y ausencia de la clave privada en los archivos públicos.

Se completó la comprobación visual e interactiva con Playwright en una instancia aislada de Chrome. Esta segunda ronda amplía la cobertura a **43 escenarios verificados y 3 omitidos por dispositivo**; dos escenarios agotaron el tiempo en el primer barrido y pasaron al repetirlos sin cambios. Se recorrieron 22 rutas y los 19 artículos en escritorio y móvil simulado, con comprobaciones adicionales de la portada entre 320 y 1440 píxeles. También se decodificaron las 197 imágenes locales válidas. Capturas e informes en `.private/browser/`; detalles en `PRUEBAS_NAVEGADOR.md`.

La llamada satisfactoria a un proveedor real de IA y el comportamiento de Apache deben probarse con la configuración del hosting. Los servicios externos se simularon en las pruebas funcionales. El build avisa de un bloque de datos de cartas de unos 678 kB antes de compresión (198 kB comprimidos), cargado bajo demanda.

La revisión del navegador corrigió además el desplazamiento del contenido bajo el menú en tableta, texto y espacio superior en móvil, pestañas del tarot recortadas, solapamientos de cartas de la Cruz Celta, recuperación de cartas guardadas que ya no están en el catálogo, cierre de avisos con Escape y reapertura involuntaria de una ampliación cancelada. Las imágenes del tarot móvil usan ahora las copias locales.

## Segunda ronda de mejoras

- Diario accesible desde el menú y la carta diaria. Guarda hasta 365 entradas, acepta notas de 1.000 caracteres, conserva las notas al actualizar una carta del mismo día, sincroniza entre pestañas y descarga una copia TXT. Si falla el almacenamiento persistente, avisa de que las notas solo duran esa sesión.
- Lectura de las tres tiradas con posiciones, significados, preguntas y enlaces a las cartas. La pregunta se mantiene tal como se envió; se elimina el botón que vaciaba visualmente una tirada que seguía bloqueada para ese día y se ofrece volver a la tirada guardada.
- Artículos con búsqueda, temas, filtros conservados al volver y enlaces a cartas y lecturas relacionadas. Las cabeceras crecen para mostrar los títulos largos completos.
- Dependencias: de 18 avisos a 0 en `npm audit` contra el registro oficial. Actualizaciones compatibles y React Router 7.18.4 con adaptación de `StaticRouter`. Se conservan React, TypeScript y Vite.

Referencias técnicas de la actualización: [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/) y [aviso de React Router corregido desde 7.18.0](https://github.com/remix-run/react-router/security/advisories/GHSA-wrjc-x8rr-h8h6).
