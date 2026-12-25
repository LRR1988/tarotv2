# Comprobación antes de publicar

Esta lista corresponde a la versión actual. El procedimiento completo está en [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) y la configuración de Analytics y Search Console en [MEDICION.md](MEDICION.md).

- [ ] `npm run lint`, `npm test`, `npm run build` y `npm run verify:build` pasan.
- [ ] Las pruebas de navegador aplicables pasan y se revisan las capturas de escritorio y móvil.
- [ ] Existe una copia reciente del alojamiento, descargada y verificada por SHA-256. Se conserva fuera de la raíz pública.
- [ ] El archivo de verificación de Google existente se conserva.
- [ ] Solo se publica `dist/`, incluido `.htaccess`. No se suben el proyecto, `.env`, Git, copias ni claves SSH.
- [ ] No se ejecutan scripts de creación o carga de tablas: esta publicación no requiere sustituir la base de datos de Supabase.
- [ ] Comprobar la configuración privada de [OpenRouter](OPENROUTER.md) y que las lecturas sigan funcionando sin IA.
- [ ] Analytics permanece apagado si falta su ID o si no se han desactivado los eventos automáticos de la propiedad. Con el ID correcto, comprobar recepción en Tiempo real y rechazo sin solicitudes a Google.
- [ ] Revisar portada, una carta con ñ, blog, recorrido, diario y cuaderno. Descargar el PDF y comprobar 404, redirecciones antiguas, sitemap y API PHP.
- [ ] Enviar el sitemap en Search Console una vez publicado y comprobar una muestra de URLs.
- [ ] Registrar fecha, versión, copia y comprobaciones en el informe de publicación.
