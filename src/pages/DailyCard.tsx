import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { OracleCard } from '../components/OracleCard';
import type { OracleDeck } from '../data/oracles';
import type { Language } from '../data/translations';
import { useDailyDraw } from '../hooks/useDailyDraw';

export function DailyCardPage({ language, decks }: { language: Language; decks: OracleDeck[] }) {
  const oracleDecks = useMemo(() => decks.filter(deck => ['nature', 'monsters', 'trades', 'emotions'].includes(deck.id) && deck.cards.length), [decks]);
  const { currentCard, currentLens, drawCard } = useDailyDraw(oracleDecks);
  const [error, setError] = useState(false);
  const draw = () => {
    const deck = oracleDecks[Math.floor(Math.random() * oracleDecks.length)];
    setError(!deck || !drawCard(deck.id));
  };
  return <main className="reading-page">
    <header className="page-intro">
      <p className="eyebrow">{language === 'es' ? 'UN MOMENTO PARA TI' : 'A MOMENT FOR YOURSELF'}</p>
      <h1 className="serif">{language === 'es' ? 'Tu carta de hoy' : 'Your card today'}</h1>
      <p>{language === 'es' ? 'Respira, piensa en lo que estás viviendo y deja que un símbolo te ofrezca otra perspectiva.' : 'Breathe, reflect on your day, and let a symbol offer another perspective.'}</p>
    </header>
    {currentCard ? <>
      <p className="reading-note">{language === 'es' ? 'Esta es tu carta de hoy. Se conserva en este navegador hasta medianoche.' : 'This is your card for today. It stays in this browser until midnight.'}</p>
      <OracleCard card={currentCard} lens={currentLens ?? 'present'} language={language} simplified />
      <div className="journal-invitation"><p>{language === 'es' ? '¿Qué te ha sugerido esta carta?' : 'What did this card bring to mind?'}</p><Link className="secondary-action" to="/history">{language === 'es' ? 'Escribir en mi diario' : 'Write in my journal'}<ArrowRight size={18} /></Link><Link className="text-link" to="/journey">{language === 'es' ? 'Seguir con un recorrido guiado' : 'Continue with a guided journey'}<ArrowRight size={16} /></Link></div>
    </> : <section className="daily-invitation">
      <div className="card-emblem" aria-hidden="true"><Sparkles size={64} strokeWidth={1} /></div>
      <h2 className="serif">{language === 'es' ? 'Haz una pausa. Abre una posibilidad.' : 'Take a pause. Open a possibility.'}</h2>
      <p>{language === 'es' ? 'Recibirás una carta de nuestros cuatro oráculos y una propuesta de reflexión. La consulta es gratuita y no requiere registro.' : 'Receive a card from our four oracles and a reflection prompt. It is free and no account is needed.'}</p>
      <button className="primary-action" onClick={draw} disabled={!oracleDecks.length}>{language === 'es' ? 'Descubrir mi carta' : 'Discover my card'} <ArrowRight size={18} /></button>
      {error && <p role="alert">{language === 'es' ? 'No se pudo sacar una carta. Prueba a recargar la página.' : 'Unable to draw a card. Please reload the page.'}</p>}
    </section>}
    <p className="reading-note">{language === 'es' ? 'Puedes seguir explorando los significados, aunque ya hayas hecho tu consulta.' : 'You can keep exploring the meanings after your daily draw.'} <Link to="/archive">{language === 'es' ? 'Explorar las cartas' : 'Explore the cards'}</Link></p>
  </main>;
}
