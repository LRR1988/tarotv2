# Publicación rápida

Consultar [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md), que describe la versión actual.

```sh
npm run lint
npm test
npm run build
npm run verify:build
```

Subir solamente el contenido de `dist/` al hosting después de guardar una copia del despliegue existente. Incluir las carpetas de páginas y el `.htaccess` generado. La clave de IA va en una carpeta privada fuera de la raíz pública, según el ejemplo de `server/`.
