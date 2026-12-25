import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { OracleCard } from '../data/oracles';
import type { Language } from '../data/translations';
import type { SpreadId } from '../hooks/useMasterSpread';
import { cardPath } from '../lib/cardPaths';

type Position = { es: string; en: string; questionEs: string; questionEn: string; lens?: 'past' | 'future' };
const positions: Record<SpreadId, Position[]> = {
  formula: [
    { es: 'Tu punto de partida', en: 'Your starting point', questionEs: '¿Qué aspecto de esta carta reconoces en tu situación actual?', questionEn: 'What part of this card do you recognize in your current situation?' },
  ],
  celta: [
    { es: 'Momento actual', en: 'Current moment', questionEs: '¿Qué está ocupando más espacio en tu vida ahora?', questionEn: 'What is taking up the most space in your life right now?' },
    { es: 'Lo que cruza: el desafío', en: 'What crosses: the challenge', questionEs: '¿Qué dificultad podrías mirar desde otro ángulo?', questionEn: 'What difficulty could you look at from a different angle?' },
    { es: 'La raíz', en: 'The root', questionEs: '¿Qué experiencia anterior ayuda a entender este momento?', questionEn: 'What earlier experience helps you understand this moment?', lens: 'past' },
    { es: 'La corona: tu meta', en: 'The crown: your goal', questionEs: '¿Qué buscas y qué parte de ese deseo depende de ti?', questionEn: 'What do you want, and which part of that is within your control?' },
    { es: 'Pasado cercano', en: 'Recent past', questionEs: '¿Qué aprendizaje reciente quieres conservar?', questionEn: 'What recent lesson would you like to keep?', lens: 'past' },
    { es: 'Futuro cercano', en: 'Near future', questionEs: '¿Qué pequeño paso puedes preparar, sin dar el resultado por hecho?', questionEn: 'What small step can you prepare without assuming an outcome?', lens: 'future' },
    { es: 'Tu posición', en: 'Your position', questionEs: '¿Con qué recursos y límites estás afrontando la situación?', questionEn: 'What resources and limits do you bring to this situation?' },
    { es: 'El entorno', en: 'Your surroundings', questionEs: '¿Qué apoyo puedes pedir y qué influencia necesitas poner en perspectiva?', questionEn: 'What support could you ask for, and what influence needs perspective?' },
    { es: 'Miedos y esperanzas', en: 'Fears and hopes', questionEs: '¿Qué es un hecho y qué estás imaginando o deseando?', questionEn: 'What is a fact, and what are you imagining or hoping for?' },
    { es: 'Una dirección posible', en: 'A possible direction', questionEs: '¿Qué acción concreta encaja con la dirección que quieres tomar?', questionEn: 'What concrete action fits the direction you want to take?', lens: 'future' },
  ],
  roles: [
    { es: 'El papel que asumes', en: 'The role you take', questionEs: '¿Cómo te estás mostrando en esta situación?', questionEn: 'How are you showing up in this situation?' },
    { es: 'Lo que aportas', en: 'What you bring', questionEs: '¿Qué cualidad puedes aportar sin exigirte de más?', questionEn: 'What quality can you contribute without asking too much of yourself?' },
    { es: 'Lo que recibes', en: 'What you receive', questionEs: '¿Qué necesitas escuchar, aceptar o poner en perspectiva?', questionEn: 'What do you need to hear, accept or put in perspective?' },
    { es: 'Una forma de avanzar', en: 'A way forward', questionEs: '¿Qué cambio pequeño en tu manera de actuar puedes probar?', questionEn: 'What small change in how you act could you try?' },
  ],
};

export function SpreadReading({ cards, spread, language }: { cards: OracleCard[]; spread: SpreadId; language: Language }) {
  const es = language === 'es';
  return <section className="spread-reading" aria-labelledby="spread-reading-title">
    <header><p className="eyebrow">{es ? 'CARTA A CARTA' : 'CARD BY CARD'}</p><h2 id="spread-reading-title" className="serif">{es ? 'Lee tu tirada con calma' : 'Take time with your reading'}</h2><p>{es ? 'Estas preguntas te ayudan a relacionar los símbolos con tu experiencia. Son propuestas de reflexión, no predicciones ni certezas sobre otras personas.' : 'These prompts connect the symbols with your experience. They are reflections, not predictions or certainties about other people.'}</p></header>
    <ol>{cards.map((card, index) => {
      const position = positions[spread][index];
      if (!position) return null;
      const meaning = position.lens === 'past' ? card.interpretation_past : position.lens === 'future' ? card.interpretation_future : card.interpretation_present;
      const question = position.lens === 'past' ? card.question_past : position.lens === 'future' ? card.question_future : card.question_present;
      return <li key={card.id}><span className="reading-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div><p className="eyebrow">{es ? position.es : position.en}</p><h3 className="serif">{card.name}</h3><p>{meaning || card.interpretation_present}</p><p className="reflection-question">{question}</p><details className="spread-position-help"><summary>{es ? 'Relacionarla con esta posición' : 'Connect it with this position'}</summary><p>{es ? position.questionEs : position.questionEn}</p></details><Link className="text-link" to={cardPath(card)}>{es ? `Explorar ${card.name}` : `Explore ${card.name}`}<ArrowUpRight size={16} aria-hidden="true" /></Link></div></li>;
    })}</ol>
  </section>;
}
