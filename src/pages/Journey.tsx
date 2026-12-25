import { Link, useSearchParams } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Download } from 'lucide-react';
import type { OracleDeck } from '../data/oracles';
import type { Language } from '../data/translations';
import { journey } from '../data/journey';
import { JOURNEY_NOTE_LIMIT, updateJourneyStep, usePersonalLibrary } from '../lib/personalLibrary';
import { cardPath } from '../lib/cardPaths';
import { optimizeImageUrl } from '../lib/imageUtils';
import { CardShare } from '../components/CardShare';
import { FavoriteButton } from '../components/FavoriteButton';
import { measure } from '../lib/measurement';

export function JourneyPage({ decks, language }: { decks: OracleDeck[]; language: Language }) {
  const [params, setParams] = useSearchParams();
  const personal = usePersonalLibrary();
  const [status, setStatus] = useState('');
  const nextIncomplete = journey.steps.findIndex(step => !personal.steps[step.id]?.completedAt);
  const requested = Number(params.get('paso'));
  const index = Number.isInteger(requested) && requested >= 1 && requested <= 7 ? requested - 1 : Math.max(0, nextIncomplete);
  const step = journey.steps[index];
  const heading = useRef<HTMLHeadingElement>(null);
  const previousIndex = useRef(index);
  useEffect(() => {
    if (previousIndex.current !== index) {
      heading.current?.scrollIntoView({ block: 'start' });
      heading.current?.focus({ preventScroll: true });
      previousIndex.current = index;
    }
  }, [index]);
  const card = decks.flatMap(deck => deck.cards).find(card => card.id === step.cardId);
  const progress = personal.steps[step.id] ?? { note: '', completedAt: null };
  const completed = journey.steps.filter(item => personal.steps[item.id]?.completedAt).length;
  const es = language === 'es';
  if (!card) return null;
  const save = (change: Parameters<typeof updateJourneyStep>[1]) => setStatus(updateJourneyStep(step.id, change) ? (es ? 'Guardado en este navegador.' : 'Saved in this browser.') : (es ? 'Solo en esta sesión. Descarga una copia desde Mi diario.' : 'This session only. Download a backup from My journal.'));
  function toggleCompleted() {
    setParams({ paso: String(index + 1) }, { replace: true });
    save({ completedAt: progress.completedAt ? null : new Date().toISOString() });
    if (!progress.completedAt) {
      if (completed === 0) measure('journey_start');
      measure('journey_step_complete', { step: index + 1 });
      if (completed === 6) measure('journey_complete');
    }
  }
  return <main className="journey-page">
    <header className="journey-intro"><p className="eyebrow">{es ? 'UN COMIENZO, A TU RITMO' : 'A BEGINNING AT YOUR OWN PACE'}</p><h1 className="serif">{journey.title}</h1><p>{journey.description}</p><p className="reading-note">{es ? 'Puedes hacer un paso al día o volver cuando quieras. Este recorrido es independiente de tu carta diaria.' : 'Do one step a day or return whenever you want. This journey is separate from your daily card.'}</p>{!es && <p className="reading-note">The reflections in this first journey are available in Spanish.</p>}</header>
    <div className="journey-layout"><nav className="journey-steps" aria-label={es ? 'Pasos del recorrido' : 'Journey steps'}><p className="eyebrow">{completed} / 7 {es ? 'PASOS COMPLETADOS' : 'STEPS COMPLETED'}</p><progress value={completed} max={7} aria-label={es ? 'Progreso del recorrido' : 'Journey progress'} />
      <ol>{journey.steps.map((item, i) => <li key={item.id}><button aria-current={i === index ? 'step' : undefined} onClick={() => { setParams({ paso: String(i + 1) }); setStatus(''); }}><span className="step-number">{personal.steps[item.id]?.completedAt ? <Check size={17} aria-label={es ? 'Completado' : 'Completed'} /> : `0${i + 1}`}</span><span>{item.title}</span></button></li>)}</ol>
      <Link className="text-link" to="/notebook"><Download size={16} />{es ? 'También en papel' : 'Also on paper'}</Link></nav>
      <article className="journey-step" key={step.id}><div className="journey-step-heading"><div><p className="eyebrow">{es ? 'PASO' : 'STEP'} 0{index + 1} · {card.name}</p><h2 className="serif" ref={heading} tabIndex={-1}>{step.title}</h2><p>{step.intro}</p></div><Link to={cardPath(card)}><img src={optimizeImageUrl(card.image, 440)} alt={card.name} width="220" height="330" /></Link></div>
        <div className="reflection-box"><h3 className="serif">{es ? 'La pregunta de este paso' : 'This step’s question'}</h3><p>{step.question}</p></div>
        <section className="journey-action"><h3 className="serif">{es ? 'Una prueba pequeña' : 'A small experiment'}</h3><p>{step.action}</p></section>
        <label className="journal-note"><span>{es ? 'Mi cuaderno de este paso' : 'My notes for this step'}</span><textarea value={progress.note} maxLength={JOURNEY_NOTE_LIMIT} rows={5} placeholder={es ? 'Una idea, un intento, algo que quieres recordar…' : 'An idea, an attempt, something to remember…'} onChange={event => save({ note: event.target.value })} /></label><p className="storage-hint" role="status">{status}</p>
        <p className="journey-takeaway">{step.takeaway}</p>
        <div className="action-row"><button className={progress.completedAt ? 'secondary-action' : 'primary-action'} aria-pressed={!!progress.completedAt} onClick={toggleCompleted}><Check size={17} />{progress.completedAt ? (es ? 'Paso completado' : 'Step completed') : (es ? 'Marcar como completado' : 'Mark completed')}</button>{index < 6 && <button className="text-link" onClick={() => { setParams({ paso: String(index + 2) }); setStatus(''); }}>{es ? 'Siguiente paso' : 'Next step'}<ArrowRight size={16} /></button>}</div>
        {completed === 7 && <div className="journey-finished"><h3 className="serif">{es ? 'Tu recorrido está completo' : 'Your journey is complete'}</h3><p>{es ? 'Puedes volver a cualquiera de tus notas y decidir qué quieres conservar. Tu siguiente comienzo puede ser distinto.' : 'Return to any note and decide what to keep. Your next beginning may look different.'}</p><Link to="/history">{es ? 'Guardar una copia de mi cuaderno' : 'Back up my notebook'}</Link></div>}
        <div className="card-actions"><FavoriteButton cardId={card.id} language={language} /><CardShare card={card} language={language} /></div>
      </article></div>
  </main>;
}
