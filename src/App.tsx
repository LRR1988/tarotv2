import { useState, useEffect, lazy, Suspense, useMemo, type Dispatch, type SetStateAction, type ReactNode } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'

import type { OracleDeck } from './data/oracles'
import { translations, type Language } from './data/translations'
import { ParticleBackground } from './components/ParticleBackground';
import { Navbar } from './components/Navbar'
import { ScrollToTop } from './components/ScrollToTop'

import { Seo } from './components/Seo'
import { Measurement } from './components/Measurement'
import { measure } from './lib/measurement'
import { DailyBoundary } from './components/DailyBoundary'
import { PublicPage, NotFoundPage } from './pages/PublicPage'
import { CardDetailPage } from './pages/CardDetail'
import './App.css'
import './engagement.css'

const HomePage = lazy(() => import('./pages/Home').then((m) => ({ default: m.HomePage })));
const OraclePage = lazy(() => import('./pages/Oracle').then((m) => ({ default: m.OraclePage })));
const HoroscopePage = lazy(() => import('./pages/Horoscope').then((m) => ({ default: m.HoroscopePage })));
const DailyCardPage = lazy(() => import('./pages/DailyCard').then((m) => ({ default: m.DailyCardPage })));
const AboutPage = lazy(() => import('./pages/About').then((m) => ({ default: m.AboutPage })));
const MoonPhasePage = lazy(() => import('./pages/MoonPhase').then((m) => ({ default: m.MoonPhasePage })));
const HistoryPage = lazy(() => import('./pages/History').then((m) => ({ default: m.HistoryPage })));
const ArchivePage = lazy(() => import('./pages/Archive').then((m) => ({ default: m.ArchivePage })));
const MeditationPage = lazy(() => import('./pages/MeditationRoom').then((m) => ({ default: m.MeditationPage })));
const SpreadPage = lazy(() => import('./pages/Spread').then((m) => ({ default: m.SpreadPage })));
const GuidePage = lazy(() => import('./pages/Guide').then((m) => ({ default: m.GuidePage })));
const LearningGuidePage = lazy(() => import('./pages/LearningGuide').then((m) => ({ default: m.LearningGuidePage })));
const HoroscopeGuidePage = lazy(() => import('./pages/HoroscopeGuide').then((m) => ({ default: m.HoroscopeGuidePage })));
const BlogPage = lazy(() => import('./pages/Blog').then((m) => ({ default: m.BlogPage })));
const BlogPostPage = lazy(() => import('./pages/BlogPost').then((m) => ({ default: m.BlogPostPage })));
const JourneyPage = lazy(() => import('./pages/Journey').then((m) => ({ default: m.JourneyPage })));
const NotebookPage = lazy(() => import('./pages/Notebook').then((m) => ({ default: m.NotebookPage })));

function App() {
  const [language, setLanguage] = useState<Language>('es');

  return (
    <Router>
      <AppShell language={language} setLanguage={setLanguage} />
    </Router>
  )
}

export function AppShell({ language, setLanguage, initialDecks = [] }: { language: Language; setLanguage: Dispatch<SetStateAction<Language>>; initialDecks?: OracleDeck[] }) {
  const [decks, setDecks] = useState<OracleDeck[]>(initialDecks);
  const [deckError, setDeckError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const location = useLocation();

  const requiresDecks = useMemo(() => {
    const pathname = location.pathname;
    return (
      pathname.startsWith('/oracle') ||
      pathname.startsWith('/horoscope') ||
      pathname.startsWith('/daily-card') ||
      pathname.startsWith('/archive') ||
      pathname.startsWith('/spread') || pathname.startsWith('/history') || pathname.startsWith('/journey')
    );
  }, [location.pathname]);

  useEffect(() => {
    if (!requiresDecks || decks.length > 0) return;
    let cancelled = false;
    import('./data/oracles').then(mod => mod.fetchOracleDecks()).then(data => {
      if (cancelled) return;
      if (data.length) { setDecks(data); setDeckError(false); }
      else setDeckError(true);
    }).catch(() => { if (!cancelled) setDeckError(true); });
    return () => { cancelled = true; };
  }, [requiresDecks, decks.length, attempt]);

  const decksReady = decks.length > 0;

  return (
    <>
      <div className="app-layout">
        <div className="mystical-background"></div>
        <ParticleBackground />

        <Navbar key={location.pathname}
          language={language}
          setLanguage={setLanguage}
        />

        <div className="app-container">
          <ScrollToTop />
          <Seo language={language} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <AppRoutes language={language} decks={decks} decksReady={decksReady} deckError={deckError} retry={() => { setDeckError(false); setAttempt(value => value + 1); }} />
          </div>

          <footer style={{
            textAlign: 'center',
            padding: '4rem 0 2rem',
            color: 'var(--text-secondary)',
            fontSize: '0.9rem',
            borderTop: '1px solid rgba(197, 160, 89, 0.1)',
            marginTop: '4rem',
            position: 'relative',
            zIndex: 10
          }}>
            <div style={{ maxWidth: '600px', margin: '0 auto 2rem' }}>
              <p style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>
                {language === 'es'
                  ? 'Este Oráculo interactivo es totalmente gratuito.'
                  : 'This interactive Oracle is completely free.'}
              </p>
              <p style={{ marginBottom: '1.5rem', lineHeight: '1.6' }}>
                {language === 'es'
                  ? 'Si deseas contribuir para que este espacio permanezca vivo y pueda ayudar a otras personas, puedes realizar una donación voluntaria.'
                  : 'If you wish to contribute so that this space remains alive and can help other people, you can make a voluntary donation.'}
              </p>

              <a
                href="https://www.paypal.com/paypalme/luzreyoraculo"
                onClick={() => measure('donation_click')}
                target="_blank"
                rel="noopener noreferrer"
                className="glass"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.8rem',
                  padding: '0.8rem 1.5rem',
                  borderRadius: '30px',
                  color: 'var(--gold)',
                  textDecoration: 'none',
                  border: '1px solid rgba(197, 160, 89, 0.3)',
                  fontSize: '0.85rem',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(197, 160, 89, 0.1)';
                  e.currentTarget.style.boxShadow = '0 0 20px rgba(197, 160, 89, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <Heart size={16} fill="currentColor" style={{ opacity: 0.8 }} />
                <span className="cinzel" style={{ letterSpacing: '0.1em' }}>
                  {language === 'es' ? 'Contribuir con PayPal' : 'Contribute with PayPal'}
                </span>
              </a>
            </div>

            <nav className="footer-links" aria-label="Información del sitio"><Link to="/contact">Contacto</Link><Link to="/privacy">Privacidad</Link><Link to="/cookies">Cookies</Link><Link to="/editorial">Criterio editorial</Link></nav>
            <Measurement language={language} />
            <p style={{ fontSize: '0.75rem', opacity: 0.5 }}>
              &copy; 2026 Oráculo de Luz Rey • Reflexión y Autoconocimiento
            </p>
          </footer>

        </div>
      </div>
    </>
  )
}

function RouteLoader({ text }: { text: string }) {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '40vh' }}>
      <motion.div
        animate={{ opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="gold-text serif"
        style={{ fontSize: '1.2rem' }}
      >
        {text}
      </motion.div>
    </div>
  );
}

function AppRoutes({ language, decks, decksReady, deckError, retry }: { language: Language, decks: OracleDeck[], decksReady: boolean, deckError: boolean, retry: () => void }) {
  const deckLoader: ReactNode = deckError ? <div role="alert" className="reading-note"><p>No se pudieron cargar las cartas.</p><button onClick={retry}>Reintentar</button></div> : <RouteLoader text={translations[language].app.loading} />;
  const showDeckLoader = !decksReady;

  return (
    <Suspense fallback={<RouteLoader text={translations[language].app.loading} />}>
      <Routes>
        <Route path="/" element={<HomePage language={language} />} />
        <Route path="/oracle" element={showDeckLoader ? deckLoader : <OraclePage language={language} decks={decks} />} />
        <Route path="/horoscope" element={showDeckLoader ? deckLoader : <DailyBoundary><HoroscopePage language={language} decks={decks} /></DailyBoundary>} />
        <Route path="/horoscope/guide" element={<HoroscopeGuidePage language={language} />} />
        <Route path="/daily-card" element={showDeckLoader ? deckLoader : <DailyCardPage language={language} decks={decks} />} />
        <Route path="/about" element={<AboutPage language={language} />} />
        <Route path="/moon" element={<MoonPhasePage language={language} />} />
        <Route path="/history" element={showDeckLoader ? deckLoader : <HistoryPage language={language} decks={decks} />} />
        <Route path="/journey" element={showDeckLoader ? deckLoader : <JourneyPage language={language} decks={decks} />} />
        <Route path="/notebook" element={<NotebookPage language={language} />} />
        <Route path="/archive/:cardId?" element={showDeckLoader ? deckLoader : <ArchivePage language={language} decks={decks} />} />
        <Route path="/spread/archive" element={showDeckLoader ? deckLoader : <ArchivePage language={language} decks={decks} tarot />} />
        <Route path="/spread/archive/:cardId" element={showDeckLoader ? deckLoader : <CardDetailPage language={language} decks={decks} />} />
        <Route path="/spread/knowledge" element={showDeckLoader ? deckLoader : <DailyBoundary><SpreadPage language={language} decks={decks} /></DailyBoundary>} />
        <Route path="/spread/consult" element={showDeckLoader ? deckLoader : <DailyBoundary><SpreadPage language={language} decks={decks} /></DailyBoundary>} />
        <Route path="/spread" element={showDeckLoader ? deckLoader : <SpreadPage language={language} decks={decks} />} />
        <Route path="/meditation" element={<MeditationPage language={language} />} />
        <Route path="/guide" element={<GuidePage language={language} />} />
        <Route path="/guide/:slug" element={<LearningGuidePage language={language} />} />
        <Route path="/blog" element={<BlogPage language={language} />} />
        <Route path="/blog/:slug" element={<BlogPostPage language={language} />} />
        <Route path="/contact" element={<PublicPage page="contact" language={language} />} />
        <Route path="/privacy" element={<PublicPage page="privacy" language={language} />} />
        <Route path="/cookies" element={<PublicPage page="cookies" language={language} />} />
        <Route path="/editorial" element={<PublicPage page="editorial" language={language} />} />
        <Route path="*" element={<NotFoundPage language={language} />} />
      </Routes>
    </Suspense>
  );
}

export default App
