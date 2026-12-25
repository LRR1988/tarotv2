import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import pageIndex from '../data/pageIndex.json';
import { sitePages } from '../data/sitePages';
import type { Language } from '../data/translations';

export interface PageMetadata { title: string; description: string; image?: string; published?: string; modified?: string; noindex?: boolean; canonicalPath?: string }
export function Seo({ language }: { language: Language }) {
  const { pathname } = useLocation();
  useEffect(() => {
    let path = pathname.replace(/\/$/, '') || '/';
    try { path = decodeURI(path); } catch { /* malformed URLs stay unknown */ }
    const metadata: PageMetadata = (pageIndex as Record<string, PageMetadata>)[path] ?? sitePages[path] ?? { title: 'Página no encontrada', description: 'Esta página no existe.', noindex: true };
    const title = `${metadata.title}${path === '/' ? '' : ' | Oráculo de Luz Rey'}`;
    document.title = title;
    document.documentElement.lang = language;
    const canonical = new URL(metadata.canonicalPath ?? (path === '/spread' ? '/spread/knowledge' : path), 'https://oraculoluzrey.com').href;
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.append(link); }
    link.href = canonical;
    for (const [name, content] of Object.entries({ description: metadata.description, robots: metadata.noindex ? 'noindex,follow' : 'index,follow', 'og:title': title, 'og:description': metadata.description, 'og:url': canonical, 'og:type': metadata.published ? 'article' : 'website', 'og:image': metadata.image?.startsWith('https://oraculoluzrey.com/') && !metadata.image.endsWith('/roble.webp') ? metadata.image : 'https://oraculoluzrey.com/assets/cards/natture/bosque.webp' })) {
      const attribute = name.startsWith('og:') ? 'property' : 'name';
      let tag = document.querySelector<HTMLMetaElement>(`meta[${attribute}="${name}"]`);
      if (!tag) { tag = document.createElement('meta'); tag.setAttribute(attribute, name); document.head.append(tag); }
      tag.content = content;
    }
    // The server-rendered schema belongs to the entry page. Update it on client navigation.
    let schema = document.querySelector<HTMLScriptElement>('#page-schema');
    if (!schema) { schema = document.createElement('script'); schema.type = 'application/ld+json'; schema.id = 'page-schema'; document.head.append(schema); }
    schema.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': metadata.published ? 'Article' : 'WebPage', name: metadata.title, description: metadata.description, url: canonical, ...(metadata.published ? { headline: metadata.title, datePublished: metadata.published, ...(metadata.modified ? { dateModified: metadata.modified } : {}) } : {}) });
  }, [pathname, language]);
  return null;
}
