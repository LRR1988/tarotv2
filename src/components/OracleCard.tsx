import { Mail, MessageCircle, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { OracleCard as IOracleCard } from '../data/oracles';
import { translations, type Language } from '../data/translations';
import { cardPath } from '../lib/cardPaths';
import { optimizeImageUrl } from '../lib/imageUtils';
import { ChatRoom } from './ChatRoom';
import { CardShare } from './CardShare';
import { FavoriteButton } from './FavoriteButton';

const DECK_NAMES: Record<string, string> = {
  nature: 'Naturaleza', monsters: 'Bestiario Mítico', trades: 'Oficios Perdidos',
  emotions: 'Espejo de Emociones', tarot_master: 'Tarot',
};

interface OracleCardProps {
  card: IOracleCard;
  lens: 'past' | 'present' | 'future' | null;
  language: Language;
  onClose?: () => void;
  simplified?: boolean;
  isInverted?: boolean;
}

export function OracleCard({ card, lens, language, simplified, isInverted }: OracleCardProps) {
  const es = language === 'es';
  const t = translations[language].card;
  const perspective = lens ?? 'present';
  const labels = es
    ? { past: 'Mirar al pasado', present: 'Mirar el presente', future: 'Preparar lo que viene' }
    : { past: 'Looking back', present: 'Looking at the present', future: 'Preparing what comes next' };
  const meaning = card[`interpretation_${perspective}`];
  const question = card[`question_${perspective}`];

  return <div className="card-reveal-view reviewed-reading">
    <header className="reading-header">
      <p className="eyebrow">{DECK_NAMES[card.deck_id ?? ''] ?? 'ORÁCULO DE LUZ REY'}</p>
      <h2 className="serif">{card.name}</h2>
      {card.focus && <p className="reading-focus">{card.focus}</p>}
      <span className="reading-perspective">{labels[perspective]}</span>
    </header>
    <div className="reading-layout">
      <figure className="reading-art">
        <img src={optimizeImageUrl(card.image, 760)} alt={card.name} width="400" height="600"
          decoding="async" style={isInverted ? { transform: 'rotate(180deg)' } : undefined} />
        {isInverted && <figcaption>{es ? 'Carta invertida · otra perspectiva' : 'Reversed card · another perspective'}</figcaption>}
      </figure>
      <div className="reading-content">
        <section className="reading-meaning">
          <h3 className="eyebrow">{es ? 'Una perspectiva' : 'A perspective'}</h3>
          <p>{meaning}</p>
          {isInverted && <p className="reading-note">{es ? 'La posición invertida invita a revisar qué parte de esta propuesta no encaja contigo o necesita un límite. No cambia la carta por una predicción negativa.' : 'The reversed position invites you to consider which part of this reflection does not fit or needs a boundary. It does not turn the card into a negative prediction.'}</p>}
        </section>
        <section className="reflection-box">
          <h3 className="serif">{es ? 'Una pregunta para ti' : 'A question for you'}</h3>
          <p>{question}</p>
        </section>
        <section className="reading-practice">
          <h3 className="serif">{es ? 'Llévalo a tu día' : 'Bring it into your day'}</h3>
          <p>{card.challenge_present}</p>
          <span className="reading-note">{es ? 'Puedes adaptar esta práctica a tu situación o dejarla pasar.' : 'You can adapt this practice to your situation or skip it.'}</span>
        </section>
        {card.daily_description && <details className="reading-nuance">
          <summary>{es ? 'Matices de esta carta' : 'A closer look at this card'}</summary>
          <p>{card.daily_description}</p>
        </details>}
        <Link className="text-link" to={cardPath(card)}>{es ? 'Explorar todas sus perspectivas' : 'Explore all its perspectives'} <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </div>
    <div className="card-actions"><FavoriteButton cardId={card.id} language={language} /><CardShare card={card} language={language} lens={perspective} /></div>
    {!simplified && <footer className="reading-conversation">
      <a className="text-link" href={`mailto:hola@oraculoluzrey.com?subject=${encodeURIComponent(`${t.email_subject}: ${card.name}`)}`}><Mail size={17} aria-hidden="true" />{t.contact}</a>
      {card.deck_id && <a className="text-link" href="#chat-section"><MessageCircle size={17} aria-hidden="true" />{t.circle}</a>}
    </footer>}
    {!simplified && card.deck_id && <div id="chat-section"><ChatRoom deckId={card.deck_id} deckName={DECK_NAMES[card.deck_id] ?? 'Este mazo'} language={language} /></div>}
  </div>;
}
