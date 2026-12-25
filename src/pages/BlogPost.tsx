import { useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ArrowLeft, Share2 } from 'lucide-react';
import { getBlogPostBySlug, getPublishedPosts } from '../lib/blogService';
import { cardPath } from '../lib/cardPaths';
import { optimizeImageUrl } from '../lib/imageUtils';
import type { Language } from '../data/translations';
import { NotFoundPage } from './PublicPage';

export function BlogPostPage({ language }: { language: Language }) {
  const { slug } = useParams();
  const location = useLocation();
  const blogSearch = typeof location.state?.blogSearch === 'string' ? location.state.blogSearch : '';
  const post = getBlogPostBySlug(slug ?? '');
  const [shareStatus, setShareStatus] = useState('');
  const es = language === 'es';
  const share = async () => {
    const url = new URL(`/blog/${post?.slug}`, 'https://oraculoluzrey.com').href;
    try {
      if (navigator.share) await navigator.share({ title: post?.title, url });
      else { await navigator.clipboard.writeText(url); setShareStatus(es ? 'Enlace copiado' : 'Link copied'); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setShareStatus(es ? 'Puedes copiar el enlace de la barra del navegador.' : 'Copy the link from your address bar.');
    }
  };
  if (!post) return <NotFoundPage language={language} />;
  const minutes = Math.max(1, Math.ceil(post.content.split(/\s+/).length / 180));
  return <article className="reviewed-article">
    <Link className="text-link" to={blogSearch ? `/blog?${blogSearch}` : '/blog'}><ArrowLeft size={17} />{es ? 'Volver a los artículos' : 'Back to articles'}</Link>
    <header className="article-header"><div><p className="eyebrow">{es ? 'BITÁCORA DEL ORÁCULO' : 'ORACLE JOURNAL'} · {minutes} MIN</p><h1 className="serif">{post.title}</h1><p className="article-excerpt">{post.excerpt}</p><div className="article-dates"><span>{es ? 'Publicado: ' : 'Published: '}<time dateTime={post.published_at}>{new Date(post.published_at).toLocaleDateString(es ? 'es-ES' : 'en-GB', { dateStyle: 'long' })}</time></span>{post.reviewed_at && <span>{es ? 'Revisado: ' : 'Reviewed: '}<time dateTime={post.reviewed_at}>{new Date(`${post.reviewed_at}T12:00:00Z`).toLocaleDateString(es ? 'es-ES' : 'en-GB', { dateStyle: 'long' })}</time></span>}</div></div><img src={optimizeImageUrl(post.image_url, 700)} alt={es ? 'La carta que acompaña este artículo' : 'The card accompanying this article'} width="260" height="390" /></header>
    <div className="article-body"><div className="markdown-content"><ReactMarkdown components={{ a: ({ href, children }) => href?.startsWith('/') ? <Link to={href}>{children}</Link> : <a href={href}>{children}</a> }}>{post.content}</ReactMarkdown></div>
      <div className="article-byline"><p>{es ? 'Una lectura simbólica propia de Oráculo de Luz Rey, elaborada con asistencia de IA y revisión editorial. Los ejemplos son situaciones ilustrativas.' : 'An original symbolic reading by Oráculo de Luz Rey, prepared with AI assistance and editorial review. Examples are illustrative situations.'}</p><Link to="/editorial">{es ? 'Nuestro criterio editorial' : 'Our editorial approach'}</Link></div>
      <section className="related-reading"><h2 className="serif">{es ? 'Sigue explorando' : 'Keep exploring'}</h2>{post.card_id && <Link className="secondary-action" to={cardPath({ id: post.card_id, deck_id: post.deck_id, name: '' })}>{es ? 'Ver la carta de este artículo' : 'Explore this article’s card'}</Link>}<ul>{getPublishedPosts().filter(item => item.id !== post.id && item.deck_id === post.deck_id).slice(0, 3).map(item => <li key={item.id}><Link to={`/blog/${item.slug}`}>{item.title}</Link></li>)}</ul></section>
      <div className="action-row article-share"><button onClick={share} className="secondary-action"><Share2 size={17} />{es ? 'Compartir artículo' : 'Share article'}</button><span role="status" className="storage-hint">{shareStatus}</span><Link className="text-link" to="/journey">{es ? 'Probar el recorrido de siete pasos' : 'Try the seven-step journey'}</Link></div>
    </div>
  </article>;
}
