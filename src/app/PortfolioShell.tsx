import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './portfolio.css';
import { setMotionPaused, useMotionPaused } from './browser';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SECTIONS = [
  ['experiencia', 'work'],
  ['ia', 'ai'],
  ['proyectos', 'projects'],
  ['sobre-mi', 'about'],
  ['contacto', 'contact'],
] as const;

const HEADER_LIFT_OFF = 24;
const SCROLL_JITTER = 6;

function scrollToAnchor(hash: string, animate: boolean) {
  const target = hash ? document.getElementById(hash.slice(1)) : null;
  if (hash && !target) return;
  const behavior: ScrollBehavior =
    animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant';
  if (target) target.scrollIntoView({ behavior, block: 'start' });
  else window.scrollTo({ top: 0, behavior });
}

export function PortfolioShell() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const animateNextScroll = useRef(true);
  const previousHash = useRef(location.hash);
  const menuButton = useRef<HTMLButtonElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const isMotionPaused = useMotionPaused();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isReadingDown, setIsReadingDown] = useState(false);
  const homePath = location.pathname === '/en' ? '/en' : '/';

  function handleAnchorClick(event: MouseEvent<HTMLElement>) {
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    if (anchor?.matches('.brand') && anchor.pathname === location.pathname && !location.hash) {
      window.scrollTo({ top: 0 });
    }
    if (
      !(anchor instanceof HTMLAnchorElement) ||
      anchor.closest('.lang-switch') ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      anchor.origin !== window.location.origin ||
      anchor.pathname !== location.pathname ||
      !anchor.hash ||
      !document.getElementById(anchor.hash.slice(1))
    )
      return;
    event.preventDefault();
    setMenuOpen(false);
    document.getElementById(anchor.hash.slice(1))?.focus({ preventScroll: true });
    const animate = event.detail !== 0;
    if (anchor.hash === location.hash) scrollToAnchor(anchor.hash, animate);
    else {
      animateNextScroll.current = animate;
      void navigate(anchor.hash, { preventScrollReset: true });
    }
  }

  useEffect(() => {
    if (previousHash.current === location.hash) return;
    previousHash.current = location.hash;
    scrollToAnchor(location.hash, animateNextScroll.current);
    animateNextScroll.current = true;
  }, [location.hash]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  useEffect(() => {
    let last = window.scrollY;
    function trackScroll() {
      const { scrollY } = window;
      setIsScrolled(scrollY > HEADER_LIFT_OFF);
      if (Math.abs(scrollY - last) < SCROLL_JITTER) return;
      setIsReadingDown(scrollY > last && scrollY > HEADER_LIFT_OFF);
      last = scrollY;
    }
    window.addEventListener('scroll', trackScroll, { passive: true });
    return () => window.removeEventListener('scroll', trackScroll);
  }, []);

  const headerState = [
    'site',
    (isScrolled || menuOpen) && 'is-solid',
    isReadingDown && !menuOpen && 'is-away',
  ].filter(Boolean);

  useGSAP(() => {
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to(progress.current, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
      });
    });
  });

  return (
    <>
      <a className="skip" href="#main-content" onClick={handleAnchorClick}>
        {t('shell.skip')}
      </a>
      <header
        className={headerState.join(' ')}
        onClick={handleAnchorClick}
        onBlur={({ currentTarget, relatedTarget }) => {
          if (relatedTarget && !currentTarget.contains(relatedTarget)) setMenuOpen(false);
        }}
      >
        <div className="wrap">
          <NavLink className="brand" to={homePath} end>
            Carlos Chanuar
          </NavLink>
          <button
            ref={menuButton}
            className="menu-button"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {t('shell.menu')}
          </button>
          <nav
            id="site-nav"
            className={menuOpen ? 'site-nav is-open' : 'site-nav'}
            aria-label={t('shell.navigation')}
          >
            <ul>
              {SECTIONS.map(([id, label]) => (
                <li key={id}>
                  <a href={`${homePath}#${id}`}>{t(`shell.${label}`)}</a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="motion-button"
              onClick={() => setMotionPaused(!isMotionPaused)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={isMotionPaused ? 'M8 5l11 7-11 7z' : 'M8 5v14M16 5v14'} />
              </svg>
              <span>{t(isMotionPaused ? 'shell.play' : 'shell.pause')}</span>
            </button>
          </nav>
          <nav className="lang-switch" aria-label={t('language')}>
            <NavLink
              to={{ pathname: '/', search: location.search, hash: location.hash }}
              preventScrollReset
              end
              hrefLang="es"
              lang="es"
            >
              ES
            </NavLink>
            <NavLink
              to={{ pathname: '/en', search: location.search, hash: location.hash }}
              preventScrollReset
              end
              hrefLang="en"
              lang="en"
            >
              EN
            </NavLink>
          </nav>
        </div>
      </header>
      <div ref={progress} className="progress" aria-hidden="true" />
      <div className="portfolio-shell" onClick={handleAnchorClick}>
        <Outlet />
        <footer className="site">
          <div className="wrap">
            <span suppressHydrationWarning>
              © {new Date().getFullYear()} Carlos Alberto Chanuar Martínez
            </span>
            <span>{t('shell.place')}</span>
          </div>
        </footer>
      </div>
    </>
  );
}
