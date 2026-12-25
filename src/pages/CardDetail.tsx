import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { OracleCard, OracleDeck } from '../data/oracles';
import type { Language } from '../data/translations';
import { canonicalCardId, cardPath, slugify } from '../lib/cardPaths';
import { optimizeImageUrl } from '../lib/imageUtils';
import { NotFoundPage } from './PublicPage';
import { CardShare } from '../components/CardShare';
import { FavoriteButton } from '../components/FavoriteButton';
import { getPublishedPosts } from '../lib/blogService';

const relatedGroups = [
  ['emotions-calm', 'emotions-serenity', 'emotions-inner-peace'],
  ['emotions-guilt', 'emotions-remorse', 'emotions-shame'],
  ['emotions-sadness', 'emotions-grief', 'emotions-melancholy', 'emotions-nostalgia'],
  ['nature-luna', 'tarot_18_luna', 'nature-niebla'],
  ['nature-sol', 'tarot_19_sol', 'emotions-joy'],
  ['nature-micelio', 'nature-arbol', 'nature-nido', 'nature-jardin'],
  ['monsters-hidra', 'monsters-minotauro', 'monsters-behemoth', 'monsters-quimera'],
  ['tarot_rey_bastos', 'tarot_rey_copas', 'tarot_rey_espadas', 'tarot_rey_oros'],
  ['tarot_as_bastos', 'tarot_paje_bastos', 'tarot_caballero_bastos'],
  ['tarot_8_oros', 'tarot_caballero_oros', 'trades-will-forger'],
];

export function CardDetailPage({ decks, language }: { decks: OracleDeck[]; language: Language }) {
  const { cardId } = useParams();
  const cards = decks.flatMap(deck => deck.cards);
  const card = cards.find(item => item.id === canonicalCardId(cardId ?? '') || slugify(item.name) === cardId);
  if (!card) return <NotFoundPage language={language} />;
  return <CardDetail card={card} decks={decks} language={language} />;
}

export function CardDetail({ card, decks, language }: { card: OracleCard; decks: OracleDeck[]; language: Language }) {
  const deck = decks.find(item => item.id === card.deck_id);
  const relatedIds = relatedGroups.find(group => group.includes(card.id)) ?? [];
  const catalog = decks.flatMap(item => item.cards);
  const candidates = [...relatedIds.flatMap(id => catalog.filter(item => item.id === id)), ...(deck?.cards ?? [])];
  const related = [...new Map(candidates.filter(item => item.id !== card.id).map(item => [item.id, item])).values()].slice(0, 3);
  const es = language === 'es';
  const articles = getPublishedPosts().filter(post => post.card_id === card.id);
  const archive = card.deck_id === 'tarot_master' ? '/spread/archive' : '/archive';
  return <article className="card-detail">
    <Link className="text-link" to={archive}><ArrowLeft size={16} /> {es ? 'Volver a la biblioteca' : 'Back to the library'}</Link>
    <div className="card-detail-grid">
      <img className="detail-art" src={optimizeImageUrl(card.image)} alt={card.name} width="400" height="600" />
      <div><p className="eyebrow">{deck?.name}</p><h1 className="serif">{card.name}</h1>
        {card.focus && <p className="reading-focus">{card.focus}</p>}
        <p className="detail-lead">{card.interpretation_present}</p>
        <div className="reflection-box"><h2 className="serif">{es ? 'Una pregunta para ti' : 'A question for you'}</h2><p>{card.question_present}</p></div>
        <h2 className="serif">{es ? 'Llévalo a tu día' : 'Bring it into your day'}</h2><p>{card.challenge_present}</p>
        <div className="card-actions"><FavoriteButton cardId={card.id} language={language} /><CardShare card={card} language={language} /></div>
      </div>
    </div>
    <div className="editorial-copy">
      {card.daily_description && <section><h2>{es ? 'Matices de esta carta' : 'A closer look at this card'}</h2><p>{card.daily_description}</p></section>}
      <section><h2>{es ? 'Mirar al pasado' : 'Looking back'}</h2><p>{card.interpretation_past}</p><p className="reflection-question">{card.question_past}</p></section>
      <section><h2>{es ? 'Mirar hacia delante' : 'Looking ahead'}</h2><p>{card.interpretation_future}</p><p className="reflection-question">{card.question_future}</p></section>
      <p className="reading-note">{es ? 'Una lectura simbólica es una invitación a reflexionar; no determina lo que va a suceder.' : 'A symbolic reading invites reflection; it does not determine what will happen.'}</p>
      <section><h2>{es ? 'Aprender con esta carta' : 'Learn with this card'}</h2>
        {articles.length > 0 && <ul>{articles.map(post => <li key={post.id}><Link to={`/blog/${post.slug}`}>{post.title}</Link></li>)}</ul>}
        <p>{relatedIds.length > 0 ? <Link to="/guide/comparar-cartas">{es ? 'Cómo distinguir cartas con temas cercanos' : 'How to distinguish similar cards'}</Link> : <Link to="/guide/lectura-comentada">{es ? 'Del símbolo a una acción: una lectura comentada' : 'From symbol to action: a worked reading'}</Link>}</p>
        <Link to="/guide/preguntas-utiles">{es ? 'Preparar una pregunta concreta' : 'Prepare a practical question'}</Link>
      </section>
      <Link className="primary-action" to="/daily-card">{es ? 'Descubrir mi carta de hoy' : 'Discover my card today'} <ArrowRight size={17} /></Link>
    </div>
    <section className="related-cards"><h2 className="serif">{es ? 'Otras cartas, otros matices' : 'Other cards, other perspectives'}</h2><div>{related.map(item => <Link to={cardPath(item)} key={item.id}>{item.name} <ArrowRight size={16} /></Link>)}</div></section>
  </article>;
}
