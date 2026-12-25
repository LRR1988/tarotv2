import { useMemo, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import type { OracleDeck } from '../data/oracles';
import type { Language } from '../data/translations';
import { canonicalCardId, cardPath, slugify } from '../lib/cardPaths';
import { optimizeImageUrl } from '../lib/imageUtils';
import { CardDetail } from './CardDetail';
import { NotFoundPage } from './PublicPage';

export function ArchivePage({ language, decks, tarot = false }: { language: Language; decks: OracleDeck[]; tarot?: boolean }) {
  const { cardId } = useParams();
  const [query, setQuery] = useState('');
  const [deckId, setDeckId] = useState('all');
  const selectedDecks = useMemo(() => decks.filter(deck => tarot ? deck.id === 'tarot_master' : ['nature', 'monsters', 'trades', 'emotions'].includes(deck.id)), [decks, tarot]);
  const cards = selectedDecks.flatMap(deck => deck.cards);
  if (cardId) {
    const selected = cards.find(card => card.id === canonicalCardId(cardId)) ?? cards.find(card => slugify(card.name) === cardId);
    if (!selected) return <NotFoundPage language={language} />;
    if (selected.id !== cardId) return <Navigate to={cardPath(selected)} replace />;
    return <CardDetail card={selected} decks={decks} language={language} />;
  }
  const filtered = cards.filter(card => (deckId === 'all' || card.deck_id === deckId) && slugify(card.name).includes(slugify(query)));
  const es = language === 'es';
  return <main className="library-page">
    <header className="page-intro"><p className="eyebrow">{es ? 'SÍMBOLOS PARA EXPLORAR' : 'SYMBOLS TO EXPLORE'}</p><h1 className="serif">{tarot ? (es ? 'Los 78 arcanos' : 'The 78 arcana') : (es ? 'La biblioteca del oráculo' : 'The oracle library')}</h1><p>{es ? 'Cada carta abre una pregunta. Consulta sus significados, descubre sus matices y encuentra tu propia lectura.' : 'Every card opens a question. Discover its meanings and find your own reading.'}</p></header>
    <div className="library-tools"><label className="search-field"><Search size={18} /><span className="sr-only">{es ? 'Buscar una carta' : 'Find a card'}</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={es ? 'Busca una carta…' : 'Find a card…'} /></label>
      {!tarot && <label><span className="sr-only">{es ? 'Filtrar por mazo' : 'Filter by deck'}</span><select value={deckId} onChange={event => setDeckId(event.target.value)}><option value="all">{es ? 'Todos los mazos' : 'All decks'}</option>{selectedDecks.map(deck => <option key={deck.id} value={deck.id}>{deck.name}</option>)}</select></label>}
      <span role="status">{filtered.length} {es ? 'cartas' : 'cards'}</span>
    </div>
    <div className="library-grid">{filtered.map(card => <Link className="library-card" key={card.id} to={cardPath(card)}><div><img src={optimizeImageUrl(card.image, 400)} alt={card.name} width="240" height="340" loading="lazy" decoding="async" /></div><p>{selectedDecks.find(deck => deck.id === card.deck_id)?.name}</p><h2 className="serif">{card.name}<ArrowUpRight size={18} /></h2><span className="library-focus">{card.focus}</span></Link>)}</div>
    {!filtered.length && <p className="reading-note">{es ? 'No hay cartas con ese nombre. Prueba otra búsqueda.' : 'No cards match that name. Try another search.'}</p>}
  </main>;
}
