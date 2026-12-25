import { Link, useLocation } from 'react-router-dom'
import { Sparkles, HelpCircle, User, Moon, Layout, Menu, X, Image, CloudMoon, Compass, BookOpen, Layers, Feather } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SoundController } from './SoundController'
import { translations, type Language } from '../data/translations'

interface NavbarProps {
    language: Language;
    setLanguage: (lang: Language | ((l: Language) => Language)) => void;
}

export function Navbar({ language, setLanguage }: NavbarProps) {
    const t = translations[language];
    const location = useLocation();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);

    const isActive = (path: string) => location.pathname === path;
    const isSpreadChildActive = location.pathname.startsWith('/spread/');

    const navItemStyle = (active: boolean) => ({
        color: active ? 'var(--gold-light)' : 'var(--text-secondary)',
        backgroundColor: active ? 'rgba(197, 160, 89, 0.15)' : 'transparent',
        boxShadow: active ? '0 0 15px rgba(197, 160, 89, 0.1)' : 'none',
        fontWeight: active ? 'bold' : 'normal',
    });

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth <= 768);
        onResize();
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        if (!mobileMenuOpen || !isMobile) return;
        const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileMenuOpen(false); };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', closeOnEscape);
        return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', closeOnEscape); };
    }, [mobileMenuOpen, isMobile]);

    return (
        <>
            {/* Mobile-only Hamburger Button */}
            {isMobile && (
                <button
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
                    aria-expanded={mobileMenuOpen}
                    aria-controls="main-navigation"
                    style={{
                        position: 'fixed',
                        top: '1rem',
                        left: '1rem',
                        zIndex: 250,
                        background: 'rgba(5, 5, 8, 0.95)',
                        border: '1px solid var(--gold)',
                        borderRadius: '12px',
                        padding: '0.8rem',
                        color: 'var(--gold)',
                        cursor: 'pointer',
                        backdropFilter: 'blur(10px)',
                        minWidth: '44px',
                        minHeight: '44px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            )}

            {/* Sidebar/Overlay Menu */}
            <aside data-open={mobileMenuOpen} id="main-navigation" inert={isMobile && !mobileMenuOpen} style={{
                width: isMobile ? '100%' : (collapsed ? '80px' : '280px'),
                height: isMobile ? '100vh' : '100vh',
                position: isMobile ? 'fixed' : 'sticky',
                top: 0,
                left: isMobile ? (mobileMenuOpen ? 0 : '-100%') : 0,
                borderRight: isMobile ? 'none' : '1px solid rgba(197, 160, 89, 0.2)',
                background: 'rgba(5, 5, 8, 0.98)',
                backdropFilter: 'blur(20px)',
                display: 'flex',
                flexDirection: 'column',
                padding: isMobile ? '5rem 1.5rem 2rem 1.5rem' : '2rem 1rem',
                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                zIndex: isMobile ? 200 : 100,
                flexShrink: 0,
                overflowY: 'auto',
                maxWidth: isMobile ? '320px' : 'none',
                boxShadow: isMobile ? '2px 0 20px rgba(0, 0, 0, 0.5)' : 'none'
            }}>
                {/* Logo area */}
                <div style={{ marginBottom: isMobile ? '2rem' : '3rem', padding: '0 0.5rem' }}>
                    <Link to="/" onClick={() => setMobileMenuOpen(false)} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '1rem', overflow: 'hidden' }}>
                        <Sparkles className="gold-text shimmer" size={32} style={{ flexShrink: 0 }} />
                        {(!collapsed || isMobile) && (
                            <span className="cinzel gold-text" style={{ fontSize: 'clamp(1rem, 3vw, 1.2rem)', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                                {t.app.title.replace('ORÁCULO DE ', '').replace('ORACLE OF ', '')}
                            </span>
                        )}
                    </Link>
                </div>

                {/* Navigation links */}
                <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', flex: 1 }}>
                    <Link to="/daily-card" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{ padding: '1rem', color: 'var(--gold-light)', textDecoration: 'none', display: 'flex', gap: '1rem', alignItems: 'center' }}><Sparkles size={20} />{(!collapsed || isMobile) && <span>{language === 'es' ? 'Mi carta de hoy' : 'My card today'}</span>}</Link>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <Link to="/oracle" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{
                            ...navItemStyle(isActive('/oracle') || isActive('/moon') || location.pathname.startsWith('/archive') || isActive('/guide')),
                            display: 'flex', alignItems: 'center', gap: '1rem', padding: 'clamp(0.8rem, 2vw, 1rem)', borderRadius: '12px', textDecoration: 'none', transition: 'all 0.3s', minHeight: '44px'
                        }}>
                            <Layout size={20} />
                            {(!collapsed || isMobile) && <span>{t.app.nav.decks}</span>}
                        </Link>

                        {(!collapsed || isMobile) && (isActive('/oracle') || isActive('/moon') || location.pathname.startsWith('/archive') || isActive('/guide')) && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginLeft: '1rem', borderLeft: '1px solid rgba(197, 160, 89, 0.1)', paddingLeft: '1rem' }}>
                                <Link to="/moon" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{
                                    ...navItemStyle(isActive('/moon')),
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.8rem',
                                    padding: '0.6rem 1rem',
                                    borderRadius: '10px',
                                    textDecoration: 'none',
                                    fontSize: 'clamp(0.8rem, 2vw, 0.85rem)',
                                    minHeight: '44px'
                                }}>
                                    <CloudMoon size={16} />
                                    <span>{t.app.nav.moon}</span>
                                </Link>

                                <Link to="/archive" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{
                                    ...navItemStyle(location.pathname.startsWith('/archive')),
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.8rem',
                                    padding: '0.6rem 1rem',
                                    borderRadius: '10px',
                                    textDecoration: 'none',
                                    fontSize: 'clamp(0.8rem, 2vw, 0.85rem)',
                                    minHeight: '44px'
                                }}>
                                    <Image size={16} />
                                    <span>{t.app.nav.archive}</span>
                                </Link>

                                <Link to="/guide" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{
                                    ...navItemStyle(isActive('/guide')),
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.8rem',
                                    padding: '0.6rem 1rem',
                                    borderRadius: '10px',
                                    textDecoration: 'none',
                                    fontSize: 'clamp(0.8rem, 2vw, 0.85rem)',
                                    minHeight: '44px'
                                }}>
                                    <HelpCircle size={16} />
                                    <span>{t.app.nav.guide}</span>
                                </Link>
                            </div>
                        )}
                    </div>

                    <Link to="/horoscope" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{ ...navItemStyle(isActive('/horoscope') || location.pathname.startsWith('/horoscope/')), display: 'flex', alignItems: 'center', gap: '1rem', padding: 'clamp(0.8rem, 2vw, 1rem)', borderRadius: '12px', textDecoration: 'none', transition: 'all 0.3s', minHeight: '44px' }}>
                        <Moon size={20} />
                        {(!collapsed || isMobile) && <span>{t.app.nav.card}</span>}
                    </Link>

                    {(!collapsed || isMobile) && (isActive('/horoscope') || location.pathname.startsWith('/horoscope/')) && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginLeft: '1rem', borderLeft: '1px solid rgba(197, 160, 89, 0.1)', paddingLeft: '1rem' }}>
                            <Link to="/horoscope/guide" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{
                                ...navItemStyle(isActive('/horoscope/guide')),
                                display: 'flex', alignItems: 'center', gap: '0.8rem', padding: '0.6rem 1rem', borderRadius: '10px', textDecoration: 'none', fontSize: 'clamp(0.75rem, 2vw, 0.8rem)', minHeight: '44px'
                            }}>
                                <HelpCircle size={14} />
                                <span>{language === 'es' ? 'Guía del Horóscopo' : 'Horoscope Guide'}</span>
                            </Link>
                        </div>
                    )}

                    <Link to="/spread/knowledge" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{ ...navItemStyle(isActive('/spread') || isSpreadChildActive), display: 'flex', alignItems: 'center', gap: '1rem', padding: 'clamp(0.8rem, 2vw, 1rem)', borderRadius: '12px', textDecoration: 'none', transition: 'all 0.3s', minHeight: '44px' }}>
                        <Compass size={20} />
                        {(!collapsed || isMobile) && <span>{t.app.nav.spreads}</span>}
                    </Link>

                    {(!collapsed || isMobile) && (isSpreadChildActive || isActive('/spread') || isActive('/spread/knowledge')) && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginLeft: '1rem', borderLeft: '1px solid rgba(197, 160, 89, 0.1)', paddingLeft: '1rem' }}>
                            <Link to="/spread/knowledge" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{
                                ...navItemStyle(isActive('/spread/knowledge') || isActive('/spread')),
                                display: 'flex', alignItems: 'center', gap: '0.8rem', padding: '0.6rem 1rem', borderRadius: '10px', textDecoration: 'none', fontSize: 'clamp(0.75rem, 2vw, 0.8rem)', minHeight: '44px'
                            }}>
                                <BookOpen size={14} />
                                <span>{t.spreads.tabs.knowledge}</span>
                            </Link>
                            <Link to="/spread/consult" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{
                                ...navItemStyle(isActive('/spread/consult')),
                                display: 'flex', alignItems: 'center', gap: '0.8rem', padding: '0.6rem 1rem', borderRadius: '10px', textDecoration: 'none', fontSize: 'clamp(0.75rem, 2vw, 0.8rem)', minHeight: '44px'
                            }}>
                                <Compass size={14} />
                                <span>{t.spreads.tabs.consult}</span>
                            </Link>
                            <Link to="/spread/archive" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{
                                ...navItemStyle(isActive('/spread/archive')),
                                display: 'flex', alignItems: 'center', gap: '0.8rem', padding: '0.6rem 1rem', borderRadius: '10px', textDecoration: 'none', fontSize: 'clamp(0.75rem, 2vw, 0.8rem)', minHeight: '44px'
                            }}>
                                <Layers size={14} />
                                <span>{t.spreads.tabs.archive}</span>
                            </Link>
                        </div>
                    )}

                    <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{ ...navItemStyle(isActive('/about')), display: 'flex', alignItems: 'center', gap: '1rem', padding: 'clamp(0.8rem, 2vw, 1rem)', borderRadius: '12px', textDecoration: 'none', transition: 'all 0.3s', minHeight: '44px' }}>
                        <User size={20} />
                        {(!collapsed || isMobile) && <span>{t.app.nav.about}</span>}
                    </Link>

                    <Link to="/blog" onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{ ...navItemStyle(isActive('/blog') || location.pathname.startsWith('/blog/')), display: 'flex', alignItems: 'center', gap: '1rem', padding: 'clamp(0.8rem, 2vw, 1rem)', borderRadius: '12px', textDecoration: 'none', transition: 'all 0.3s', minHeight: '44px' }}>
                        <Feather size={20} />
                        {(!collapsed || isMobile) && <span>{t.app.nav.blog}</span>}
                    </Link>

                    <Link to="/history" aria-label={language === 'es' ? 'Mi diario' : 'My journal'} aria-current={isActive('/history') ? 'page' : undefined} onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{ ...navItemStyle(isActive('/history')), display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px', textDecoration: 'none', minHeight: '44px' }}>
                        <BookOpen size={20} aria-hidden="true" />
                        {(!collapsed || isMobile) && <span>{language === 'es' ? 'Mi diario' : 'My journal'}</span>}
                    </Link>

                    <Link to="/journey" aria-label={language === 'es' ? 'Mi recorrido' : 'My journey'} aria-current={isActive('/journey') ? 'page' : undefined} onClick={() => setMobileMenuOpen(false)} className="cinzel hover-gold" style={{ ...navItemStyle(isActive('/journey') || isActive('/notebook')), display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px', textDecoration: 'none', minHeight: '44px' }}><Compass size={20} aria-hidden="true" />{(!collapsed || isMobile) && <span>{language === 'es' ? 'Mi recorrido' : 'My journey'}</span>}</Link>
                    <div style={{ height: '1px', background: 'rgba(197, 160, 89, 0.15)', margin: '1rem 0' }} />

                </nav>

                {/* Bottom controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: 'auto', paddingBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', justifyContent: (collapsed && !isMobile) ? 'center' : 'flex-start', padding: '0 0.5rem', flexWrap: 'wrap' }}>
                        <SoundController />
                        {(!collapsed || isMobile) && (
                            <button
                                onClick={() => setLanguage((l: Language) => l === 'es' ? 'en' : 'es')}
                                className="cinzel hover-gold"
                                style={{
                                    background: 'transparent',
                                    border: '1px solid var(--gold)',
                                    borderRadius: '20px',
                                    padding: 'clamp(0.2rem, 1vw, 0.2rem) clamp(0.6rem, 2vw, 0.8rem)',
                                    color: 'var(--gold)',
                                    cursor: 'pointer',
                                    fontSize: 'clamp(0.75rem, 2vw, 0.8rem)',
                                    minHeight: '36px'
                                }}
                            >
                                {language.toUpperCase()}
                            </button>
                        )}
                    </div>

                    {!isMobile && (
                        <button
                            onClick={() => setCollapsed(!collapsed)}
                            aria-label={collapsed ? 'Expandir navegación' : 'Contraer navegación'}
                            style={{
                                background: 'rgba(197, 160, 89, 0.1)',
                                border: 'none',
                                color: 'var(--gold)',
                                padding: '0.8rem',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'center',
                                minHeight: '44px'
                            }}
                        >
                            {collapsed ? <Menu size={20} /> : <X size={20} />}
                        </button>
                    )}
                </div>
            </aside>

            {/* Mobile overlay backdrop */}
            {isMobile && mobileMenuOpen && (
                <div
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(0, 0, 0, 0.6)',
                        zIndex: 150,
                        backdropFilter: 'blur(4px)'
                    }}
                />
            )}
        </>
    )
}
