# Publicación y medición

Los informes privados de la cuenta se mantienen fuera del repositorio.

## Vincular Analytics

1. Abrir [Google Analytics](https://analytics.google.com/). Localizar una propiedad de `oraculoluzrey.com` o crear una propiedad con zona horaria **España / Madrid** y moneda **EUR**. Crear un flujo web para `https://oraculoluzrey.com`.
2. En Administrar → Flujos de datos → flujo web, **desactivar Medición mejorada por completo**, incluidos cambios del historial, búsquedas, formularios, clics y descargas automáticos. Esta web registra manualmente las acciones necesarias. `send_page_view: false` por sí solo no desactiva la detección de cambios de historial. [Documentación de Google](https://developers.google.com/analytics/devguides/collection/ga4/views).
3. No activar Google Signals, datos proporcionados por usuarios, User-ID ni personalización publicitaria. Revisar los ajustes de conservación y compartir datos de la cuenta. No instalar otra etiqueta desde Hostinger, un gestor de etiquetas o un plugin: duplicaría la integración.
4. Copiar el ID `G-…` a `measurementId` y, **solo tras comprobar el paso 2**, poner `enhancedMeasurementDisabled` a `true`. Reconstruir y publicar, o subir únicamente ese JSON con los mismos valores. El identificador de AdSense `ca-pub-…` no sirve para Analytics.
5. En una ventana de prueba sin datos personales, aceptar medición, recorrer dos páginas y descargar el cuaderno. Verificar en **Tiempo real** que llegan a la propiedad correcta. Revisar una visita por cambio de ruta. Las pruebas locales usan una etiqueta interceptada y no demuestran recepción en Google.
6. Repetir en una ventana nueva rechazando: no debe haber solicitudes a `googletagmanager.com`, `google-analytics.com` ni cookies `_ga`. Retirar después un permiso aceptado: se borran las cookies de Analytics y se recarga la página para descargar el código de terceros de memoria. Las notas guardadas permanecen.

La etiqueta se carga únicamente tras aceptar: [modo de consentimiento básico de Google](https://developers.google.com/tag-platform/security/concepts/consent-mode). No se envían pings sin cookies antes de la aceptación. La elección caduca a los 180 días. Si el navegador bloquea localStorage, dura solo la sesión. No hay identificación de usuarios registrados, recuperación de acciones anteriores al consentimiento ni texto privado en los parámetros de eventos. Las páginas se toman de una lista de rutas conocidas, sin query ni hash; los títulos proceden del catálogo. Los referentes externos se reducen a su origen, sin ruta ni búsqueda. Esto sacrifica la atribución mediante parámetros UTM para evitar recoger texto arbitrario de las direcciones.

## Qué se cuenta

| Evento | Significado | Parámetros propios |
| --- | --- | --- |
| `page_view` | Vista de una sección o página conocida; las desconocidas se agrupan en `/404` | URL y título públicos, referente limpio |
| `daily_draw` | Nueva carta diaria extraída; no la restauración de una ya guardada | Ninguno |
| `journey_start` | Se marca el primer paso de un recorrido sin pasos completados | Ninguno |
| `journey_step_complete` | Se marca un paso como completado | `step`, entero de 1 a 7 |
| `journey_complete` | Se pasa de seis a siete pasos completados | Ninguno |
| `notebook_download` | Clic para descargar el cuaderno; no prueba de descarga terminada | Ninguno |
| `notebook_preview` | Clic sobre la portada para abrir el PDF | Ninguno |
| `card_share_open` | Apertura del panel para compartir | Ninguno |
| `card_download` | Se inicia la descarga de una imagen | `format`: `portrait` o `story` |
| `card_share` | La llamada de compartir del navegador se resuelve; no confirma recepción | `format` |
| `card_link_copy` | Se copia correctamente el enlace | Ninguno |
| `donation_click` | Clic hacia PayPal; **no es una donación recibida** | Ninguno |

Los pasos pueden desmarcarse y repetirse. Para analizar personas o sesiones, usar usuarios/sesiones que activaron el evento, no sumar todas las repeticiones. El inicio del recorrido significa completar el primer paso, no simplemente abrir su página. No hay registro del texto de notas, preguntas al oráculo ni mensajes del chat.

Crear dimensiones personalizadas de evento para `step` y `format` si se van a usar en informes. Marcar como eventos clave `notebook_download` y `journey_complete`; mantener `donation_click` como señal de interés. Las donaciones efectivas se comprueban en PayPal.

## Search Console

Abrir [Search Console](https://search.google.com/search-console). Comprobar si existe una propiedad del dominio. Si no, añadir **Dominio** `oraculoluzrey.com` y verificar con el registro TXT que Google proporcione en el DNS del dominio. Como alternativa, usar **Prefijo de URL** `https://oraculoluzrey.com/` y su archivo HTML de verificación. No inventar ni reutilizar tokens de otra cuenta.

Tras publicar, enviar `https://oraculoluzrey.com/sitemap.xml`. Inspeccionar portada, una carta, un artículo, `/journey` y `/notebook`; verificar que Google ve contenido y la URL canónica correcta. El sitemap ayuda a descubrir páginas; no garantiza indexación ni posición.

## Seguimiento inicial

Registrar la fecha de publicación y esperar datos reales antes de fijar objetivos numéricos. Cada semana durante el primer mes revisar:

- **Descubrimiento:** clics, impresiones, consultas y páginas de entrada en Search Console.
- **Uso:** usuarios y páginas vistas por los visitantes que aceptaron Analytics; carta diaria y recorrido.
- **Interés en el cuaderno:** sesiones con `notebook_download` / sesiones que visitaron `/notebook`.
- **Continuidad:** usuarios que vuelven y usuarios que completan el recorrido. Los recorridos pueden durar varias sesiones.
- **Apoyo:** clics hacia PayPal, separados de los importes efectivamente recibidos.

No comparar los totales de Search Console y Analytics como si midieran lo mismo: Analytics pierde visitas por rechazo, bloqueadores o errores de red. Separar también el tráfico propio de pruebas. Revisar resultados a los 7 y 30 días; no añadir páginas repetitivas por aumentar el número de URLs.

## Publicidad (pendiente)

Este consentimiento cubre la medición de Analytics. No es una CMP certificada para publicidad personalizada de AdSense. La etiqueta de verificación y `ads.txt` no cargan anuncios. Antes de activarlos hay que completar los ajustes publicitarios y la información del sitio aplicable.
