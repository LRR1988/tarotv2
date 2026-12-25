# Cinco publicaciones semanales — noviembre y diciembre de 2026

Los cinco textos están publicados. El calendario usa la zona Europe/Madrid y los lunes a las 09:00. Los ejemplos son ficticios. El proceso de publicación utiliza textos ya revisados.

| Fecha | Artículo | Fuente para leer o editar |
| --- | --- | --- |
| 23/11/2026 | Qué hacer cuando una carta no encaja contigo | [Texto](content/posts/carta-no-encaja.md) |
| 30/11/2026 | Una misma carta en dos situaciones: cómo cambia la interpretación | [Texto](content/posts/misma-carta-dos-situaciones.md) |
| 07/12/2026 | Una tirada para organizar una semana con demasiados compromisos | [Texto](content/posts/semana-demasiados-compromisos.md) |
| 14/12/2026 | Revisar una lectura después de siete días sin forzar coincidencias | [Texto](content/posts/revisar-lectura-siete-dias.md) |
| 21/12/2026 | Cerrar el año sin convertirlo en una lista de exigencias | [Texto](content/posts/cerrar-ano-sin-exigencias.md) |

Las ilustraciones proceden de las cartas del propio sitio: Gratitud, Río, Diez de Bastos, Siete de Oros y La Hoja. Se mantiene la presentación del blog. Los artículos enlazan recursos existentes; no enlazan entregas todavía inéditas.

## Fuentes y compilación

`content/scheduledPosts.json` fija títulos, fechas con zona horaria, URL, carta asociada y archivo Markdown. `scripts/scheduled-content.mjs` valida los registros y solo incorpora a la edición pública los artículos cuya fecha ha llegado. El build habitual usa la fecha actual; `EDITORIAL_AS_OF` permite preparar una edición futura **privada** para pruebas y programación.

`python scripts/build-scheduled-releases.py` comprueba primero que la edición actual coincide con el despliegue verificado. Compila y verifica las ediciones sucesivas, comprueba que ninguna contiene las URL de entregas posteriores en HTML, JavaScript, JSON o sitemap y crea paquetes con los archivos modificados. Al terminar, incluso si falla, restaura el build con los artículos vigentes. La vista previa final permanece dentro de `.private/editorial-packages/`, nunca en `public/`.

Para añadir una entrega posterior conservando la cola, usar `python scripts/build-scheduled-releases.py --append`. Verifica la edición vigente y recompila la última entrega existente para comprobar su identidad; conserva byte a byte los paquetes anteriores. `PRERENDER_AS_OF` reproduce el reloj del HTML original (incluida la página lunar) durante esta comprobación. Las nuevas ediciones guardan su reloj en `render_at`, correspondiente a su fecha de publicación. El navegador sigue usando su fecha real.

La programación actualiza el HTML del artículo, la lista del blog, los enlaces relacionados, los metadatos, la lista de rutas de Analytics y el sitemap. No depende de la hora del navegador del visitante ni de un equipo local.

## Programador de Hostinger

La instalación se guarda fuera de la web, en:

`/home/<usuario>/domains/oraculoluzrey.com/.private/editorial-schedule`

Comando del cron personalizado:

```text
/usr/bin/python3 /home/<usuario>/domains/oraculoluzrey.com/.private/editorial-schedule/publish.py
```

Intervalo de comprobación: `*/5 * * * *`. El proceso consulta las fechas exactas y solo publica cuando corresponde; no publica cada cinco minutos. Después de la quinta entrega devuelve `complete` sin crear contenido adicional. El cron puede retirarse posteriormente desde hPanel.

Hostinger configura sus cron en UTC. Las fechas del plan incluyen el desplazamiento de Madrid y se comparan con el reloj UTC del servidor. Referencia: [configurar cron en Hostinger](https://support.hostinger.com/en/articles/1583465-how-to-set-up-a-cron-job-at-hostinger).

El programa verifica las sumas de los paquetes y de la versión pública esperada antes de modificarla. Prepara una copia completa, conserva los archivos gestionados por el host y los recursos antiguos para pestañas abiertas, cambia el directorio público y comprueba por HTTPS la portada, el blog, el artículo y el sitemap. Si falla esa comprobación, restaura la versión anterior. Se conserva una copia por publicación bajo `runs/` en la carpeta privada. Un bloqueo evita ejecuciones simultáneas; el registro de operación permite recuperar una interrupción entre los cambios de directorio. Tras tres intentos fallidos de una entrega se detiene para revisión.

## Comprobar, pausar y mantener

```text
python scripts/install-editorial-schedule.py status
python scripts/install-editorial-schedule.py pause
```

`status.json` muestra la última comprobación real del servidor y el siguiente vencimiento. `state.json` registra los artículos ya publicados y la hora efectiva de publicación. `check.json` registra la validación de paquetes sin publicación. No confundir una ejecución manual por SSH con la prueba de que el cron se ejecuta: esta última exige observar un `checked_at` posterior al alta en hPanel sin lanzar manualmente el publicador.

**Antes de modificar la web durante estas cinco semanas:** pausar la cola, preparar y publicar la nueva versión y volver a construir las entregas restantes contra esa versión. Los paquetes ya preparados no se actualizan al editar un Markdown local. El comando de despliegue general bloquea la sustitución mientras quede una cola activa; el programador también se detiene si alguien modifica su versión de partida. Esto evita perder correcciones nuevas. No reactivar un plan antiguo contra una web distinta.

La ampliación exclusiva con artículos posteriores usa `python scripts/install-editorial-schedule.py install --append` tras construir y probar los nuevos paquetes. Descarga una copia de la cola, conserva el cron, usa el bloqueo del publicador y cambia el plan de forma atómica. Rechaza cambios en las entregas anteriores, fechas vencidas, paquetes corruptos o una publicación pendiente de recuperación. No ejecuta una publicación durante la ampliación.

No se ha conectado este calendario a las antiguas tareas remotas de GitHub ni a generación automática con OpenRouter. No requiere claves adicionales, cuotas de IA ni servicios de pago nuevos.
