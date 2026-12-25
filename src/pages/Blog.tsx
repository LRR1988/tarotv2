import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { getPublishedPosts } from '../lib/blogService';
import type { Language } from '../data/translations';
import { optimizeImageUrl } from '../lib/imageUtils';
import { slugify } from '../lib/cardPaths';

const topics = [
  { id: 'tarot_master', es: 'Tarot', en: 'Tarot' },
  { id: 'nature', es: 'Naturaleza', en: 'Nature' },
  { id: 'emotions', es: 'Emociones', en: 'Emotions' },
  { id: 'monsters', es: 'Bestiario mítico', en: 'Mythical creatures' },
  { id: 'trades', es: 'Oficios perdidos', en: 'Lost crafts' },
];

export function BlogPage({ language }: { language: Language }) {
  const es = language === 'es';
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const topic = params.get('tema') ?? 'all';
  const posts = getPublishedPosts();
  const filtered = posts.filter(post => (topic === 'all' || post.deck_id === topic) && slugify([post.title, post.excerpt, ...post.tags].join(' ')).includes(slugify(query)));
  const changeFilter = (key: string, value: string) => setParams(current => {
    const next = new URLSearchParams(current);
    if (!value || value === 'all') next.delete(key); else next.set(key, value);
    return next;
  }, { replace: true });

  return <main className="blog-page">
    <header className="page-intro"><p className="eyebrow">{es ? 'LECTURAS PARA PROFUNDIZAR' : 'READ A LITTLE FURTHER'}</p><h1 className="serif">{es ? 'Bitácora del Oráculo' : 'Oracle Journal'}</h1><p>{es ? 'Explora los símbolos, sus historias y las preguntas que nos ayudan a conocernos. Elige un tema o busca lo que hoy te interesa.' : 'Explore symbols, their stories and questions for self-reflection. Choose a topic or search for what interests you today.'}</p></header>
    <p className="reading-note">{es ? 'Si estás empezando, las guías incluyen una tirada comentada, comparaciones de cartas y un taller de preguntas.' : 'Start with the practical guides: a worked reading, card comparisons and a question workshop.'} <Link to="/guide">{es ? 'Ver las guías prácticas' : 'Explore practical guides'}</Link></p>
    <div className="library-tools">
      <label className="search-field"><Search size={18} aria-hidden="true" /><span className="sr-only">{es ? 'Buscar artículos' : 'Search articles'}</span><input type="search" value={query} placeholder={es ? 'Tarot, equilibrio, naturaleza…' : 'Tarot, balance, nature…'} onChange={event => changeFilter('q', event.target.value)} /></label>
      <label><span className="sr-only">{es ? 'Filtrar por tema' : 'Filter by topic'}</span><select value={topic} onChange={event => changeFilter('tema', event.target.value)}><option value="all">{es ? 'Todos los temas' : 'All topics'}</option>{topics.map(item => <option key={item.id} value={item.id}>{es ? item.es : item.en}</option>)}</select></label>
      <span role="status">{filtered.length} {es ? 'artículos' : 'articles'}</span>
      {(query || topic !== 'all') && <button className="text-button" onClick={() => setParams({}, { replace: true })}>{es ? 'Limpiar filtros' : 'Clear filters'}</button>}
    </div>
    <div className="blog-grid">{filtered.map(post => {
      const category = topics.find(item => item.id === post.deck_id);
      return <article className="blog-card" key={post.id}><Link to={`/blog/${post.slug}`} state={{ blogSearch: params.toString() }}>
        <div className="blog-art"><img src={optimizeImageUrl(post.image_url, 900)} alt="" loading="lazy" decoding="async" width="600" height="360" /></div>
        <div className="blog-card-copy"><p className="eyebrow">{category ? (es ? category.es : category.en) : (es ? 'Reflexiones' : 'Reflections')}</p><h2 className="serif">{post.title}</h2><p>{post.excerpt}</p><div className="blog-card-footer"><time dateTime={post.published_at}>{new Date(post.published_at).toLocaleDateString(es ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</time><span>{es ? 'Leer artículo' : 'Read article'}<ArrowUpRight size={16} aria-hidden="true" /></span></div></div>
      </Link></article>;
    })}</div>
    {!filtered.length && <div className="journal-empty"><h2 className="serif">{es ? 'No encontramos esa lectura' : 'No matching articles'}</h2><p>{es ? 'Prueba otra palabra o vuelve a ver todos los temas.' : 'Try another word or browse all topics again.'}</p><button className="secondary-action" onClick={() => setParams({}, { replace: true })}>{es ? 'Ver todos los artículos' : 'Show all articles'}</button></div>}
  </main>;
}
