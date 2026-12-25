import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
import 'dotenv/config';

// Reproduce a reviewed edition without changing the browser's live clock.
if (process.env.PRERENDER_AS_OF) {
  const NativeDate = Date;
  const timestamp = NativeDate.parse(process.env.PRERENDER_AS_OF);
  if (!Number.isFinite(timestamp)) throw new Error('Invalid PRERENDER_AS_OF timestamp');
  globalThis.Date = class extends NativeDate {
    constructor(...args) { super(...(args.length ? args : [timestamp])); }
    static now() { return timestamp; }
  };
}

await mkdir('.private/build', { recursive: true });
await build({ entryPoints: ['src/prerender.tsx'], outfile: '.private/build/prerender.mjs', bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, define: {
  'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(process.env.VITE_SUPABASE_URL ?? ''),
  'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(process.env.VITE_SUPABASE_ANON_KEY ?? ''),
} });
const { render, metadata } = await import(pathToFileURL(resolve('.private/build/prerender.mjs')).href);
const base = await readFile('dist/index.html', 'utf8');
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const site = 'https://oraculoluzrey.com';
const indexable = [];
let count = 0;
for (const path of [...Object.keys(metadata).filter(path => !metadata[path].canonicalPath && path !== '/spread'), '/404']) {
  const info = metadata[path] ?? { title: 'Página no encontrada', description: 'Esta página no existe.', noindex: true };
  const title = info.title + (path === '/' ? '' : ' | Oráculo de Luz Rey');
  const url = new URL(path, site).href;
  const image = info.image?.startsWith(`${site}/assets/`) && !info.image.endsWith('/roble.webp') ? info.image : `${site}/assets/cards/natture/bosque.webp`;
  const brandSchema = path === '/' ? { '@context': 'https://schema.org', '@graph': [{ '@type': 'Organization', '@id': `${site}/#organization`, name: 'Oráculo de Luz Rey', url: `${site}/`, logo: `${site}/favicon.svg`, sameAs: ['https://www.instagram.com/oraculoluzrey/'] }, { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'Oráculo de Luz Rey', inLanguage: 'es', publisher: { '@id': `${site}/#organization` } }] } : null;
  const schema = { '@context': 'https://schema.org', '@type': info.published ? 'Article' : 'WebPage', name: info.title, description: info.description, url, ...(info.published ? { headline: info.title, datePublished: info.published, ...(info.modified ? { dateModified: info.modified } : {}), image } : {}) };
  let html = base.replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/<meta name="description"[\s\S]*?\/>/, `<meta name="description" content="${escape(info.description)}" />`)
    .replace(/<meta name="robots"[^>]*>/, `<meta name="robots" content="${info.noindex ? 'noindex,follow' : 'index,follow'}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${escape(url)}" />`)
    .replace('</head>', `<meta property="og:title" content="${escape(title)}" /><meta property="og:description" content="${escape(info.description)}" /><meta property="og:url" content="${escape(url)}" /><meta property="og:image" content="${escape(image)}" /><meta property="og:type" content="${info.published ? 'article' : 'website'}" /><meta name="twitter:card" content="summary_large_image" /><script type="application/ld+json" id="page-schema">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>${brandSchema ? `<script type="application/ld+json" id="brand-schema">${JSON.stringify(brandSchema).replace(/</g, '\\u003c')}</script>` : ''}</head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${await render(path)}</div>`);
  const file = path === '/404' ? 'dist/404.html' : path === '/' ? 'dist/index.html' : `dist${path}/index.html`;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  if (!info.noindex && path !== '/404') indexable.push({ url, lastmod: (info.modified || info.published || '').slice(0, 10) });
  count++;
}
const aliases = Object.entries(metadata).filter(([, value]) => value.canonicalPath).map(([path, value]) => `RewriteRule ^${path.slice(1)}/?$ ${value.canonicalPath} [R=301,L]`);
const htaccess = await readFile('public/.htaccess', 'utf8');
await writeFile('dist/.htaccess', htaccess.replace('# CARD_REDIRECTS', aliases.join('\n')));
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexable.map(({ url, lastmod }) => `<url><loc>${escape(url)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join('\n')}</urlset>`);
await writeFile('.private/build/routes.json', JSON.stringify({ rendered: count, indexable, aliases: aliases.length }, null, 2));
console.log(`Rendered ${count} HTML pages, ${indexable.length} sitemap URLs, ${aliases.length} legacy card redirects.`);
