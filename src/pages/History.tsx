import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Search, ArrowRight } from 'lucide-react';
import { HISTORY_KEY, HISTORY_LIMIT, NOTE_LIMIT, historyAsText, parseHistory, updateHistoryNote, type HistoryEntry } from '../lib/historyService';
import { localDateKey, readStorage, subscribeStorage } from '../lib/storage';
import { cardPath, slugify } from '../lib/cardPaths';
import { optimizeImageUrl } from '../lib/imageUtils';
import type { Language } from '../data/translations';
import type { OracleDeck } from '../data/oracles';
import { canonicalCardId } from '../lib/cardPaths';
import { usePersonalLibrary } from '../lib/personalLibrary';
import { FavoriteButton } from '../components/FavoriteButton';
import { JournalBackup } from '../components/JournalBackup';

const snapshot = () => readStorage(HISTORY_KEY);
const serverSnapshot = () => null;

function JournalEntry({ entry, language }: { entry: HistoryEntry; language: Language }) {
  const es = language === 'es';
  const [status, setStatus] = useState('');
  const lenses: Record<string, string> = es ? { past: 'Pasado', present: 'Presente', future: 'Futuro' } : { past: 'Past', present: 'Present', future: 'Future' };
  const path = cardPath({ id: entry.cardId, name: entry.cardName, deck_id: entry.deckId });
  return <article className="journal-entry">
    <Link to={path} className="journal-art" tabIndex={-1} aria-hidden="true"><img src={optimizeImageUrl(entry.image, 280, entry.cardId)} alt="" width="100" height="150" loading="lazy" decoding="async" /></Link>
    <div className="journal-copy">
      <p className="eyebrow"><time dateTime={entry.date}>{new Date(entry.date).toLocaleDateString(es ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time> · {lenses[entry.lens] ?? entry.lens}</p>
      <h2 className="serif"><Link to={path}>{entry.cardName}<ArrowUpRight size={18} aria-hidden="true" /></Link></h2>
      <label className="journal-note"><span>{es ? 'Lo que me llevo de esta carta' : 'What I take from this card'}</span>
        <textarea value={entry.note ?? ''} maxLength={NOTE_LIMIT} rows={3} placeholder={es ? 'Una idea, una pregunta, un pequeño paso…' : 'An idea, a question, a small step…'} onChange={event => {
          const result = updateHistoryNote(entry.cardId, entry.date, event.target.value);
          setStatus(result === 'saved' ? (es ? 'Guardado en este navegador.' : 'Saved in this browser.') : result === 'session' ? (es ? 'Solo en esta sesión. Descarga el diario para conservarlo.' : 'Only saved for this session. Download your journal to keep it.') : (es ? 'Esta entrada ya no está disponible.' : 'This entry is no longer available.'));
        }} />
      </label>
      <div className="note-status"><span role="status">{status}</span><span>{entry.note?.length ?? 0}/{NOTE_LIMIT}</span></div>
    </div>
  </article>;
}

export function HistoryPage({ language, decks }: { language: Language; decks: OracleDeck[] }) {
  const es = language === 'es';
  const serialized = useSyncExternalStore(subscribeStorage, snapshot, serverSnapshot);
  const history = useMemo(() => parseHistory(serialized), [serialized]);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'journal' | 'week' | 'album' | 'favorites'>('journal');
  const personal = usePersonalLibrary();
  const today = useSyncExternalStore(subscribeStorage, localDateKey, () => '');
  const weekStart = today ? new Date(`${today}T12:00:00`) : null;
  weekStart?.setDate(weekStart.getDate() - 6);
  const week = history.filter(entry => weekStart && localDateKey(new Date(entry.date)) >= localDateKey(weekStart) && localDateKey(new Date(entry.date)) <= today);
  const filtered = (view === 'week' ? week : history).filter(entry => slugify(entry.cardName).includes(slugify(query)));
  const cards = decks.flatMap(deck => deck.cards);
  const discovered = new Set(history.map(entry => canonicalCardId(entry.cardId)));
  const album = cards.filter(card => (view === 'favorites' ? personal.favorites.includes(card.id) : discovered.has(card.id)) && slugify(card.name).includes(slugify(query)));

  function downloadJournal() {
    const url = URL.createObjectURL(new Blob(['\uFEFF', historyAsText(history, language)], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `diario-oraculo-${localDateKey()}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main className="journal-page">
    <header className="page-intro"><p className="eyebrow">{es ? 'UN ESPACIO PARA VOLVER' : 'A PLACE TO RETURN TO'}</p><h1 className="serif">{es ? 'Mi diario de cartas' : 'My card journal'}</h1><p>{es ? 'A veces una carta cobra sentido días después. Guarda tus reflexiones y vuelve a leerlas con otra mirada.' : 'Sometimes a card makes sense days later. Keep your reflections and revisit them with fresh eyes.'}</p></header>
    <div className="journal-tabs" aria-label={es ? 'Vistas del diario' : 'Journal views'}>{(['journal', 'week', 'album', 'favorites'] as const).map(tab => <button key={tab} aria-pressed={view === tab} onClick={() => { setView(tab); setQuery(''); }}>{({ journal: es ? 'Mis entradas' : 'My entries', week: es ? 'Mi semana' : 'My week', album: es ? 'Mi álbum' : 'My album', favorites: es ? 'Favoritas' : 'Favorites' })[tab]}</button>)}</div>
    {view === 'week' && <section className="weekly-reflection"><p className="eyebrow">{es ? 'LOS ÚLTIMOS SIETE DÍAS' : 'THE LAST SEVEN DAYS'}</p><h2 className="serif">{es ? '¿Qué pregunta te sigue acompañando?' : 'Which question is still with you?'}</h2><p>{es ? `Tienes ${week.length} ${week.length === 1 ? 'entrada' : 'entradas'} en este periodo. Relee una nota: ¿qué mantendrías y qué ves ahora de otra manera? Puedes ampliarla debajo de su carta.` : `You have ${week.length} ${week.length === 1 ? 'entry' : 'entries'} in this period. Revisit a note: what would you keep, and what looks different now? Add to it below its card.`}</p></section>}
    <div className="journal-privacy"><p>{es ? `Tus notas se guardan automáticamente en este navegador y no se envían a la IA. Conservamos las últimas ${HISTORY_LIMIT} cartas; si borras los datos del navegador, se perderán. Descarga una copia para leerla fuera de la web.` : `Your notes are saved automatically in this browser and are not sent to AI. We keep the latest ${HISTORY_LIMIT} cards; clearing browser data will erase them. Download a copy to read outside the site.`}</p><button className="secondary-action" onClick={downloadJournal} disabled={!history.length}><Download size={17} aria-hidden="true" />{es ? 'Descargar diario' : 'Download journal'}</button></div>
    <JournalBackup cards={cards} language={language} />
    <Link className="journal-journey-link" to="/journey"><span>{es ? 'Tu cuaderno del recorrido' : 'Your journey notebook'}<small>{es ? 'Retoma los siete pasos y las notas que has escrito.' : 'Return to the seven steps and the notes you wrote.'}</small></span><ArrowRight size={21} /></Link>
    {(view === 'album' || view === 'favorites') ? <section className="journal-album"><h2 className="serif">{view === 'favorites' ? (es ? 'Las que quieres tener cerca' : 'The cards you keep close') : (es ? 'Las cartas de tu diario' : 'The cards in your journal')}</h2><p>{es ? 'Tu selección personal. La biblioteca completa sigue abierta para explorar.' : 'Your personal selection. Explore the full library anytime.'}</p>
      {album.length ? <div className="album-grid">{album.map(card => <article key={card.id}><Link to={cardPath(card)}><img src={optimizeImageUrl(card.image, 400, card.id)} alt={card.name} width="200" height="300" loading="lazy" /><h3 className="serif">{card.name}</h3></Link><FavoriteButton cardId={card.id} language={language} /></article>)}</div> : <div className="journal-empty"><p>{view === 'favorites' ? (es ? 'Guarda una carta como favorita desde su página o tu lectura.' : 'Save a favorite from a card page or your reading.') : (es ? 'Tu álbum se irá formando con las cartas de tu diario.' : 'Your album grows with the cards in your journal.')}</p><Link className="secondary-action" to="/archive">{es ? 'Explorar la biblioteca' : 'Explore the library'}</Link></div>}
    </section> : history.length > 0 ? <>
      <div className="library-tools"><label className="search-field"><Search size={18} aria-hidden="true" /><span className="sr-only">{es ? 'Buscar en mi diario' : 'Search my journal'}</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={es ? 'Busca una carta que hayas recibido…' : 'Find a card you received…'} /></label><span role="status">{filtered.length} / {history.length} {es ? 'entradas' : 'entries'}</span></div>
      <div className="journal-list">{filtered.map(entry => <JournalEntry key={`${entry.cardId}:${entry.date}`} entry={entry} language={language} />)}</div>
      {!filtered.length && <p className="reading-note">{view === 'week' && !query ? (es ? 'Todavía no hay entradas esta semana.' : 'No entries this week yet.') : (es ? 'No hay cartas con ese nombre en tu diario.' : 'No cards with that name in your journal.')}</p>}
    </> : <div className="journal-empty"><h2 className="serif">{es ? 'Tu primera página está por escribir' : 'Your first page awaits'}</h2><p>{es ? 'Al descubrir tu carta del día, aparecerá aquí para que puedas añadir tus notas.' : 'Discover your daily card and it will appear here, ready for your notes.'}</p><Link className="primary-action" to="/daily-card">{es ? 'Descubrir mi carta de hoy' : 'Discover my card today'}<ArrowUpRight size={18} /></Link></div>}
  </main>;
}
