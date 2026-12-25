# Publicación en Hostinger / Apache

Esta versión produce un sitio estático con un endpoint PHP opcional. No necesita un servidor Node en producción.

La medición se documenta en [MEDICION.md](MEDICION.md). La etiqueta solo se carga tras aceptar. Conservar el archivo de verificación de Google en la raíz pública.

## Preparar

1. Revisar las capturas de escritorio y móvil y comprobar que el correo de contacto recibe mensajes.
2. Mantener las credenciales fuera del sitio público y de Git. Consultar [OPENROUTER.md](OPENROUTER.md) para la configuración del servidor.
3. Ejecutar `npm run lint`, `npm test`, `npm run build` y `npm run verify:build`. El test PHP se omite si no hay PHP+cURL; debe ejecutarse al menos en un entorno con ellos.
4. Guardar una copia del alojamiento actual fuera del directorio público antes del despliegue. La copia local conserva la versión del proyecto, pero no demuestra que incluya todos los archivos/configuración actuales del hosting.

## Archivos a subir

Subir el contenido completo de `dist/` a la raíz pública del dominio, incluyendo `.htaccess`, los directorios de cada página, `assets/`, `api/`, `downloads/`, `404.html`, `robots.txt`, `ads.txt` y `sitemap.xml`. No subir el proyecto raíz, `.env`, `.backups`, `.git` o `.private`. Reemplazar el antiguo catch-all de React Router por el archivo generado: una URL inventada debe devolver HTTP 404.

Los scripts SSH leen `HOSTINGER_HOST`, `HOSTINGER_USER` y `HOSTINGER_PORT` del entorno del proceso. Definir los tres según el alojamiento. Guardar la clave privada y el archivo de hosts conocidos en `.private/publication/`. Con `scripts/hostinger.py`, `preflight` comprueba la ruta, `backup` descarga una copia y `deploy` publica un paquete validado.

Los scripts de operaciones requieren Python 3.11 o posterior, Paramiko y Certifi. La validación HTTPS usa el almacén de Mozilla de Certifi y permanece activada. El empaquetador usa únicamente la biblioteca estándar de Python.

Después de los controles de calidad, `python scripts/package-release.py` empaqueta `dist/` y genera sumas por archivo. `python scripts/hostinger.py deploy` exige una copia reciente, compara la portada actual con la copia, sube a una carpeta privada, verifica todas las sumas y cambia la raíz pública. Conserva el directorio anterior fuera de la web. Si la comprobación HTTP inmediata falla, restaura ese directorio. El informe queda en `.private/publication/deployment.json`.

Estructura de referencia:

```text
dominio/
  .private/
    oracle-config.php
  public_html/
    .htaccess
    index.html
    archive/.../index.html
    spread/.../index.html
    api/interpret.php
    api/cards.json
    assets/...
```

La ruta privada debe quedar justo al lado de la raíz pública. El proceso PHP necesita permisos de lectura del fichero de configuración y escritura en esa carpeta para el contador diario. No hacerla accesible mediante enlaces o alias del servidor.

## Interpretación con IA

Activar PHP 8.1+ y cURL. Copiar `server/oracle-config.example.php` a la carpeta privada, añadir una clave nueva y mantener solo los dominios reales en `origins`. La configuración probada prioriza `nex-agi/nex-n2.5-mini:free`, con `nex-agi/nex-n2.5-pro:free` y `openrouter/free` como alternativas. Mantiene un máximo de 30 solicitudes globales y 3 por dirección y día UTC. Los intentos fallidos también consumen ese límite. La API solo acepta el selector gratuito o variantes con sufijo `:free`, también en las alternativas; exige precio cero para entrada y salida y envía `data_collection: deny`. Dispone de 1.800 tokens para razonamiento y respuesta juntos, con esfuerzo bajo, porque se comprobó que 600 podía producir una respuesta vacía. La disponibilidad del proveedor gratuito no está garantizada; la interfaz conserva la lectura original cuando la ampliación falla.

Nunca introducir la clave en una variable que comience por `VITE_`. Comprobar una consulta real después de configurar el servidor. Las pruebas locales de la API comprueban validación, límites y fallos sin enviar preguntas a un proveedor.

## Comprobación del despliegue

- Abrir portada, carta diaria, una carta de biblioteca, tarot, blog, contacto y privacidad en móvil y escritorio.
- Entrar directamente en una ruta interna y recargar. Probar también una carta con «ñ» en el identificador.
- Comprobar las redirecciones 301 de rutas antiguas y un 404 real para una ruta inventada.
- Abrir `/sitemap.xml`, `/robots.txt` y `/ads.txt`; revisar que los archivos privados no sean accesibles.
- Comprobar lectura/restauración del día y que el horóscopo no muestre textos antiguos como si fueran de hoy.
- Abrir `/journey` y `/notebook`, descargar el PDF de ocho páginas, guardar una favorita y exportar/restaurar una copia de prueba del diario. Antes de probar en un navegador personal, descargar su copia; las pruebas automáticas utilizan perfiles aislados.
- Probar la descarga de los dos formatos de imagen y el menú nativo de compartir en un teléfono real con HTTPS. La simulación de Playwright verifica los archivos y el contenido enviado a la API del navegador, no la recepción por WhatsApp o Instagram.
- Verificar la programación y secretos de los workflows en GitHub, y las políticas RLS del chat/horóscopo en Supabase. No se modificaron las políticas remotas en esta revisión.

## AdSense y búsqueda

Se incluye la etiqueta de verificación `google-adsense-account` de la cuenta `ca-pub-3842841602502033`. Tras publicar, seleccionar **Etiqueta meta** en la pantalla de verificación de AdSense y comprobarla. La etiqueta no carga anuncios. Se prepara también `ads.txt` con el mismo editor, siguiendo las [instrucciones oficiales de conexión](https://support.google.com/adsense/answer/7584263?hl=es) y la [guía de ads.txt](https://support.google.com/adsense/answer/12171612?hl=es). No solicitar la revisión basándose solo en el número de páginas: revisar primero contenido, funcionamiento y datos del titular.

El script de anuncios permanece desactivado. Antes de activarlo, configurar la gestión de consentimiento exigida para los visitantes a los que se muestren anuncios y actualizar la información de privacidad. La aceptación y los ingresos dependen de Google y del tráfico, no del build.

Enviar `https://oraculoluzrey.com/sitemap.xml` en Search Console después de publicar y revisar la indexación de una muestra de cartas y artículos.

## Restaurar

Restaurar la copia del alojamiento correspondiente al despliegue anterior. Extraer las copias de código en una carpeta nueva y verificar su manifiesto antes de recuperar archivos.
