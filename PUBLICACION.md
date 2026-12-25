# Edición del 21 de diciembre de 2026

El sitio publicado en [oraculoluzrey.com](https://oraculoluzrey.com/) contiene 198 cartas, 24 artículos y 246 URL en el sitemap. Las [cinco entregas semanales](PROGRAMACION_BLOG.md) se incorporan a partir de sus fechas de publicación.

## Reproducir la edición en PowerShell

Instalar las dependencias con `npm ci` y configurar las dos variables públicas de Supabase en un `.env` local a partir de `.env.example`. La clave del servidor de IA no interviene en la compilación. Para fijar la selección de artículos y la fecha de las páginas prerenderizadas, ejecutar en una sesión nueva de PowerShell.

```powershell
$env:EDITORIAL_AS_OF = '2026-12-21T09:00:00+01:00'
$env:PRERENDER_AS_OF = $env:EDITORIAL_AS_OF
npm run lint
npm test
npm run build
npm run verify:build
```

El resultado de referencia tiene 495 archivos en `dist/`. Los paquetes del servidor y los manifiestos privados se conservan aparte. Al preparar otra edición, utilizar una sesión sin esas variables.

## Mantenimiento

Consultar la [guía de publicación](DEPLOYMENT_GUIDE.md) y la [lista de comprobación](PRE_DEPLOYMENT_CHECKLIST.md). Revisar si hay entregas pendientes antes de sustituir la web. Si hay una programación activa, detenerla y reconstruir las entregas pendientes con la nueva base.

La publicación de código en GitHub es independiente del despliegue en Hostinger.
