import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth, useNotifications, useLanguage, type Language } from '@/context';
import { HiOutlineMenuAlt3, HiX } from 'react-icons/hi';
import { FiBell, FiUser } from 'react-icons/fi';

const HOME_SECTION_IDS = ['home', 'how-it-works', 'support', 'faq'] as const;
type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export default function Navbar() {
  const { isAuthenticated, user } = useAuth();
  const { unreadCount } = useNotifications();
  const { t, currentLanguage, setLanguage } = useLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<HomeSectionId>('home');
  const [scrollProgress, setScrollProgress] = useState(0);
  const location = useLocation();
  const isHome = location.pathname === '/';
  
  const languages: Array<{ code: Language; label: string }> = [
    { code: 'fr', label: 'FR' },
    { code: 'en', label: 'EN' },
    { code: 'ln', label: 'LING' },
    { code: 'sw', label: 'SW' }
  ];

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const next = window.scrollY > 20;
        setScrolled((prev) => (prev === next ? prev : next));
        const el = document.documentElement;
        const progress = el.scrollTop / (el.scrollHeight - el.clientHeight);
        setScrollProgress(Math.min(1, Math.max(0, progress)));
        ticking = false;
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) {
      setActiveSection('home');
      return;
    }

    const initialFromHash = window.location.hash.replace('#', '');
    if ((HOME_SECTION_IDS as readonly string[]).includes(initialFromHash)) {
      setActiveSection(initialFromHash as HomeSectionId);
    }

    const observedSections = HOME_SECTION_IDS
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => !!section);

    if (!observedSections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let best: { id: HomeSectionId; ratio: number } | null = null;

        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id as HomeSectionId;
          if (!best || entry.intersectionRatio > best.ratio) {
            best = { id, ratio: entry.intersectionRatio };
          }
        }

        if (best) {
          setActiveSection((prev) => (prev === best.id ? prev : best.id));
        }
      },
      {
        root: null,
        rootMargin: '-35% 0px -50% 0px',
        threshold: [0.1, 0.25, 0.5, 0.75],
      },
    );

    observedSections.forEach((section) => observer.observe(section));

    const onTopCheck = () => {
      if (window.scrollY < 80) {
        setActiveSection((prev) => (prev === 'home' ? prev : 'home'));
      }
    };

    window.addEventListener('scroll', onTopCheck, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onTopCheck);
    };
  }, [isHome]);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const isRouteActive = (prefix: string) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`);

  const onSectionClick = (event: React.MouseEvent<HTMLAnchorElement>, sectionId: HomeSectionId) => {
    event.preventDefault();
    const section = document.getElementById(sectionId);
    if (!section) {
      closeDrawer();
      return;
    }

    setActiveSection(sectionId);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${sectionId}`);
    closeDrawer();
  };

  const onDownloadClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    closeDrawer();
    if (!isHome) return;

    const section = document.getElementById('download-app');
    if (!section) return;

    event.preventDefault();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', '#download-app');
  };

  const onOffersClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    closeDrawer();
    if (!isHome) return;

    const section = document.getElementById('offers');
    if (!section) return;

    event.preventDefault();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', '#offers');
  };

  return (
    <>
      <nav className={`navbar navbar-sticky ${scrolled ? 'navbar-scrolled' : ''}`}>
        <div className="navbar-scroll-progress" style={{ transform: `scaleX(${scrollProgress})` }} aria-hidden="true" />
        
        {/* Left section: Brand */}
        <Link to="/" className="navbar-brand" onClick={closeDrawer}>
          <img src="/Mikanda_menu.png" alt="Mikanda" className="navbar-brand-logo" />
          <span>MIKANDA</span>
        </Link>

        {/* Center section: Primary navigation */}
        <div className="navbar-main-links">
          {isHome ? (
            <a
              href="#home"
              className={`navbar-link ${activeSection === 'home' ? 'is-active' : ''}`}
              onClick={(event) => onSectionClick(event, 'home')}
            >
              {t('nav.home')}
            </a>
          ) : (
            <Link to="/" className="navbar-link" onClick={closeDrawer}>{t('nav.home')}</Link>
          )}

          <Link to="/demarches" className={`navbar-link ${isRouteActive('/demarches') ? 'is-active' : ''}`} onClick={closeDrawer}>{t('nav.demarches')}</Link>
          <Link to="/#offers" className={`navbar-link ${location.hash === '#offers' ? 'is-active' : ''}`} onClick={onOffersClick}>{t('nav.offers') || 'Offres'}</Link>
          <Link to="/guide" className={`navbar-link ${isRouteActive('/guide') ? 'is-active' : ''}`} onClick={closeDrawer}>{t('nav.guide') || 'Manuel & Guide'}</Link>
        </div>

        {/* Right section: Download + Language selector + Drawer toggle + Auth */}
        <div className="navbar-right-section">
          {/* Download button */}
          <Link to="/#download-app" className="btn btn-accent btn-nav-download" onClick={onDownloadClick}>
            {t('nav.download')}
          </Link>

          {/* Language selector with slashes */}
          <div className="navbar-language-selector">
            {languages.map((lang, index) => (
              <button
                key={lang.code}
                onClick={() => setLanguage(lang.code)}
                className={`language-btn ${currentLanguage.code === lang.code ? 'active' : ''}`}
                aria-label={`Switch to ${lang.label}`}
              >
                {lang.label}
                {index < languages.length - 1 && <span className="language-separator">/</span>}
              </button>
            ))}
          </div>

          {/* Drawer toggle button */}
          <button 
            className="navbar-drawer-toggle" 
            onClick={() => setDrawerOpen(!drawerOpen)} 
            aria-label="Open menu"
            aria-expanded={drawerOpen}
          >
            {drawerOpen ? <HiX size={24} /> : <HiOutlineMenuAlt3 size={24} />}
          </button>

          {/* Auth buttons - only login/signup for unauthenticated users */}
          <div className="navbar-auth">
            {!isAuthenticated && (
              <>
                <Link to="/login" className="btn btn-sm btn-nav-login" onClick={closeDrawer}>{t('nav.login')}</Link>
                <Link to="/register" className="btn btn-sm btn-nav-signup" onClick={closeDrawer}>{t('nav.register')}</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Drawer overlay */}
      {drawerOpen && <div className="navbar-drawer-overlay" onClick={closeDrawer} aria-hidden="true" />}

      {/* Drawer */}
      <div className={`navbar-drawer ${drawerOpen ? 'open' : ''}`}>
        <div className="navbar-drawer-header">
          <h3>{t('common.more') || 'Plus d\'options'}</h3>
          <button 
            className="navbar-drawer-close" 
            onClick={closeDrawer}
            aria-label="Close menu"
          >
            <HiX size={24} />
          </button>
        </div>

        <div className="navbar-drawer-content">
          {/* Primary drawer items */}
          <Link to="/directory" className={`navbar-drawer-link ${isRouteActive('/directory') ? 'is-active' : ''}`} onClick={closeDrawer}>
            {t('nav.directory')}
          </Link>

          {!isHome && (
            <Link to="/documents" className={`navbar-drawer-link ${isRouteActive('/documents') ? 'is-active' : ''}`} onClick={closeDrawer}>
              {t('nav.documents')}
            </Link>
          )}

          {isHome && (
            <>
              <a
                href="#how-it-works"
                className={`navbar-drawer-link ${activeSection === 'how-it-works' ? 'is-active' : ''}`}
                onClick={(event) => onSectionClick(event, 'how-it-works')}
              >
                {t('home.feature1Title')}
              </a>
              <a
                href="#support"
                className={`navbar-drawer-link ${activeSection === 'support' ? 'is-active' : ''}`}
                onClick={(event) => onSectionClick(event, 'support')}
              >
                {t('nav.support')}
              </a>
              <a
                href="#faq"
                className={`navbar-drawer-link ${activeSection === 'faq' ? 'is-active' : ''}`}
                onClick={(event) => onSectionClick(event, 'faq')}
              >
                FAQ
              </a>
            </>
          )}

          {isAuthenticated && (
            <>
              <div className="navbar-drawer-divider" />
              <Link to="/profile" className={`navbar-drawer-link navbar-drawer-user ${isRouteActive('/profile') ? 'is-active' : ''}`} onClick={closeDrawer}>
                <FiUser size={16} />
                <span>{user?.first_name || user?.email || t('nav.profile')}</span>
              </Link>
              <Link to="/notifications" className={`navbar-drawer-link ${isRouteActive('/notifications') ? 'is-active' : ''}`} onClick={closeDrawer}>
                <FiBell size={16} />
                {t('nav.notifications')}
                {unreadCount > 0 && <span className="drawer-badge">{unreadCount}</span>}
              </Link>
              <Link to="/demarches-recentes" className={`navbar-drawer-link ${isRouteActive('/demarches-recentes') ? 'is-active' : ''}`} onClick={closeDrawer}>
                {t('landing.recentDemarches')}
              </Link>
              <Link to="/predossiers" className={`navbar-drawer-link ${isRouteActive('/predossiers') ? 'is-active' : ''}`} onClick={closeDrawer}>
                {t('nav.predossiers')}
              </Link>
            </>
          )}

          <div className="navbar-drawer-divider" />
          <Link to="/developers" className={`navbar-drawer-link ${isRouteActive('/developers') ? 'is-active' : ''}`} onClick={closeDrawer}>
            {t('nav.developers')}
          </Link>
        </div>

        {/* Drawer auth buttons for mobile */}
        {!isAuthenticated && (
          <div className="navbar-drawer-auth">
            <Link to="/login" className="btn btn-drawer-login" onClick={closeDrawer}>
              {t('nav.login')}
            </Link>
            <Link to="/register" className="btn btn-drawer-signup" onClick={closeDrawer}>
              {t('nav.register')}
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
