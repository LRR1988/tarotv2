import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Sparkles, BookOpen, Feather } from 'lucide-react';
import type { Language } from '../data/translations';

export function HomePage({ language }: { language: Language }) {
  const es = language === 'es';
  return <main className="home-editorial">
    <section className="home-hero">
      <div className="hero-copy">
        <p className="eyebrow">{es ? 'ORÁCULO DE LUZ REY · UN ESPACIO PARA TI' : 'ORACLE OF LUZ REY · A SPACE FOR YOU'}</p>
        <h1 className="serif">{es ? <>Una carta.<br />Otra <em>perspectiva.</em></> : <>One card.<br />Another <em>perspective.</em></>}</h1>
        <p className="hero-description">{es ? 'A veces, una buena pregunta abre más caminos que una respuesta. Haz una pausa, descubre un símbolo y mira tu día con otros ojos.' : 'Sometimes a good question opens more doors than an answer. Pause, discover a symbol and see your day through different eyes.'}</p>
        <Link className="primary-action" to="/daily-card">{es ? 'Descubrir mi carta de hoy' : 'Discover my card today'} <ArrowRight size={18} /></Link>
        <p className="quiet-note">{es ? 'Una consulta al día · Gratis · Sin registro' : 'One reading a day · Free · No account needed'}</p>
        <Link className="text-link" to="/guide">{es ? 'Primera visita: cómo funciona' : 'First visit: how it works'} <ArrowUpRight size={15} /></Link>
      </div>
      <div className="hero-art">
        <span className="orbit orbit-one" aria-hidden="true" /><span className="orbit orbit-two" aria-hidden="true" />
        <img className="hero-card hero-card-back" src="/assets/cards/monsters/fenix.webp" alt="" width="320" height="480" />
        <img className="hero-card hero-card-front" src="/assets/cards/natture/bosque.webp" alt={es ? 'El Bosque, una carta del Oráculo de la Naturaleza' : 'The Forest, a card from the Nature Oracle'} width="320" height="480" fetchPriority="high" />
        <p className="hero-caption">{es ? 'La naturaleza también tiene algo que contarte.' : 'Nature has something to tell you, too.'}</p>
      </div>
    </section>
    <section className="home-paths" aria-label={es ? 'Explora a tu ritmo' : 'Explore at your own pace'}>
      {[{ icon: Sparkles, n: '01', to: '/oracle', title: es ? 'Elige tu oráculo' : 'Choose your oracle', text: es ? 'Naturaleza, emociones, criaturas míticas y oficios. Cuatro formas de acercarte a lo que estás viviendo.' : 'Nature, emotions, mythical creatures and trades. Four ways to reflect on your experience.' }, { icon: BookOpen, n: '02', to: '/archive', title: es ? 'Aprende sus símbolos' : 'Learn the symbols', text: es ? 'Explora las cartas sin límite. Significados, preguntas y prácticas breves para llevar la reflexión a tu día.' : 'Explore every card freely. Meanings, questions and brief practices to bring reflection into your day.' }, { icon: Feather, n: '03', to: '/history', title: es ? 'Vuelve a tu diario' : 'Return to your journal', text: es ? 'Reencuentra las cartas que te han acompañado. Tu historial se guarda en este navegador.' : 'Revisit the cards that accompanied you. Your history stays in this browser.' }].map(item => <Link to={item.to} className="home-path" key={item.n}><div><span>{item.n}</span><item.icon size={22} strokeWidth={1.5} /></div><h2 className="serif">{item.title}</h2><p>{item.text}</p><ArrowUpRight size={20} /></Link>)}
    </section>
    <section className="home-journey"><div><p className="eyebrow">{es ? 'UN RECORRIDO PARA TI' : 'A JOURNEY FOR YOU'}</p><h2 className="serif">{es ? <>Siete pasos.<br /><em>Un comienzo.</em></> : <>Seven steps.<br /><em>A beginning.</em></>}</h2><p>{es ? 'Hay ideas que necesitan un poco de espacio. Acompaña la tuya con siete cartas, una pregunta en cada paso y un cuaderno que puedes retomar a tu ritmo.' : 'Some ideas need a little space. Explore yours with seven cards, one question at each step, and a notebook you can return to at your own pace.'}</p><Link className="primary-action" to="/journey">{es ? 'Explorar el recorrido' : 'Explore the journey'}<ArrowRight size={18} /></Link><Link className="text-link" to="/notebook">{es ? 'Descargar el cuaderno gratuito' : 'Download the free notebook'}<ArrowUpRight size={16} /></Link></div><div className="journey-card-fan" aria-hidden="true"><img src="/assets/cards/natture/semilla.webp" width="220" height="330" loading="lazy" alt="" /><img src="/assets/cards/natture/micelio.webp" width="220" height="330" loading="lazy" alt="" /><img src="/assets/cards/natture/horizonte.webp" width="220" height="330" loading="lazy" alt="" /></div></section>
    <section className="home-editorial-note"><p className="eyebrow">{es ? 'DEL SÍMBOLO A UNA PREGUNTA CONCRETA' : 'FROM A SYMBOL TO A PRACTICAL QUESTION'}</p><h2 className="serif">{es ? 'Aprende con una lectura completa.' : 'Learn through a complete reading.'}</h2><p>{es ? '¿Quieres retomar una afición y no sabes por dónde empezar? En nuestro ejemplo, La Semilla, Dos de Espadas y Ocho de Oros ayudan a separar los hechos, revisar una dificultad y preparar una primera prueba. Sigue el proceso y decide qué te sirve.' : 'Explore a worked example: starting a hobby, separating facts from assumptions and preparing one small experiment. The practical guides are in Spanish.'}</p><div><Link to="/guide/lectura-comentada">{es ? 'Ver el ejemplo comentado' : 'Read the worked example'} <ArrowUpRight size={16} /></Link><Link to="/guide/preguntas-utiles">{es ? 'Preparar mi pregunta' : 'Prepare my question'} <ArrowUpRight size={16} /></Link><Link to="/guide/comparar-cartas">{es ? 'Distinguir cartas parecidas' : 'Compare similar cards'} <ArrowUpRight size={16} /></Link></div></section>
  </main>;
}
