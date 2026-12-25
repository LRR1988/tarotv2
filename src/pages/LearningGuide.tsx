import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import guides from '../../content/guides.json';
import type { Language } from '../data/translations';
import { NotFoundPage } from './PublicPage';

function QuestionWorkshop() {
  const [situation, setSituation] = useState('');
  const [focus, setFocus] = useState('observar antes de decidir');
  const [period, setPeriod] = useState('esta semana');
  return <section className="question-workshop" aria-labelledby="question-workshop-title">
    <p className="eyebrow">PRUÉBALO CON TU SITUACIÓN</p>
    <h2 id="question-workshop-title" className="serif">Prepara una pregunta</h2>
    <p>Una estructura para empezar. No interpreta lo que escribes ni conoce tu situación. El texto permanece en esta página, no se guarda ni se envía.</p>
    <label>La situación, sin datos personales<input maxLength={200} value={situation} onChange={event => setSituation(event.target.value)} placeholder="Por ejemplo: retomar el dibujo" /></label>
    <label>Qué quieres trabajar<select value={focus} onChange={event => setFocus(event.target.value)}><option>observar antes de decidir</option><option>probar a pequeña escala</option><option>aclarar en una conversación</option><option>preparar con los recursos que tengo</option></select></label>
    <label>Un plazo razonable<select value={period} onChange={event => setPeriod(event.target.value)}><option>esta semana</option><option>en mi próximo intento</option><option>antes de asumir otro compromiso</option></select></label>
    <div className="reflection-box"><h3>Tu punto de partida</h3><p>{situation.trim() ? `Sobre «${situation.trim()}»: ¿qué puedo ${focus} ${period}?` : 'Describe una situación para ver la propuesta.'}</p></div>
    <p>Revisa si la pregunta depende de una acción tuya y si se entiende sin la plantilla. Puedes reformularla con tus palabras antes de consultar.</p>
    <Link className="secondary-action" to="/spread/consult">Ir a las tiradas</Link>
  </section>;
}

export function LearningGuidePage({ language }: { language: Language }) {
  const { slug } = useParams();
  const guide = guides.find(item => item.slug === slug);
  if (!guide) return <NotFoundPage language={language} />;
  return <main className="editorial-page learning-guide">
    <Link className="text-link" to="/guide">← Todas las guías</Link>
    <p className="eyebrow">APRENDER CON LUZ REY · GUÍA PRÁCTICA</p>
    <h1 className="serif">{guide.title}</h1><p className="detail-lead">{guide.description}</p>
    <p className="quiet-note">Edición del <time dateTime="2026-11-16">16 de noviembre de 2026</time> · Ejemplos ilustrativos</p>
    {language === 'en' && <p className="reading-note">This guide is currently available in Spanish.</p>}
    <div className="markdown-content"><ReactMarkdown components={{ a: ({ href, children }) => href?.startsWith('/') ? <Link to={href}>{children}</Link> : <a href={href}>{children}</a> }}>{guide.content}</ReactMarkdown></div>
    {slug === 'preguntas-utiles' && <QuestionWorkshop />}
    <aside className="related-reading"><h2 className="serif">Continúa por donde lo necesites</h2><ul>{guides.filter(item => item.slug !== slug).map(item => <li key={item.slug}><Link to={`/guide/${item.slug}`}>{item.title}</Link></li>)}</ul><Link to="/editorial">Cómo preparamos estas lecturas</Link></aside>
  </main>;
}
