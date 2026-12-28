import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useMatches } from 'react-router';
import { useHydrated } from './browser';

export type Page = 'home' | 'notFound';

export function RouteEnvironment() {
  const { i18n, t } = useTranslation();
  const matches = useMatches();
  const location = useLocation();
  const name = (matches.at(-1)?.handle as Page | undefined) ?? 'notFound';
  const isHydrated = useHydrated();
  const isEnglish =
    name === 'home'
      ? location.pathname === '/en'
      : isHydrated && location.pathname.startsWith('/en/');
  const language = isEnglish ? 'en' : 'es';
  const meta = {
    home: {
      title: `Carlos Chanuar | ${t('home.role', { lng: language })}`,
      description: t('metadata.homeDescription', { lng: language }),
      image: '/portfolio-og.jpg',
    },
    notFound: {
      title: t('metadata.notFoundTitle', { lng: language }),
      description: t('metadata.notFoundDescription', { lng: language }),
      image: '/favicon.svg',
    },
  }[name];
  const image = new URL(meta.image, 'https://chanuar.com').href;
  const canonicalPath = name === 'home' ? (language === 'en' ? '/en' : '/') : undefined;
  const pageUrl = new URL(canonicalPath ?? location.pathname, 'https://chanuar.com').href;
  const previousPath = useRef(location.pathname);

  useEffect(() => {
    if (i18n.resolvedLanguage !== language) void i18n.changeLanguage(language);

    const routeChanged = previousPath.current !== location.pathname;
    const languageChange =
      (previousPath.current === '/' && location.pathname === '/en') ||
      (previousPath.current === '/en' && location.pathname === '/');
    previousPath.current = location.pathname;

    if (routeChanged && !languageChange) {
      document.getElementById('main-content')?.focus();
    }
  }, [i18n, language, location.pathname]);

  return (
    <>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
      <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f4f6f9" />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#101219" />
      <meta property="og:title" content={meta.title} />
      <meta property="og:description" content={meta.description} />
      <meta property="og:type" content="website" />
      <meta property="og:locale" content={language === 'en' ? 'en_US' : 'es_ES'} />
      <meta property="og:site_name" content="chanuar.com" />
      {canonicalPath && <meta property="og:url" content={pageUrl} />}
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content={name === 'notFound' ? '64' : '1200'} />
      <meta property="og:image:height" content={name === 'notFound' ? '64' : '630'} />
      {name === 'home' && <meta property="og:image:alt" content="Carlos Chanuar, chanuar.com" />}
      <meta name="twitter:card" content={name === 'notFound' ? 'summary' : 'summary_large_image'} />
      <meta name="twitter:title" content={meta.title} />
      <meta name="twitter:description" content={meta.description} />
      <meta name="twitter:image" content={image} />
      {name === 'notFound' && <meta name="robots" content="noindex, nofollow" />}
      {canonicalPath && <link rel="canonical" href={pageUrl} />}
      {name === 'home' && (
        <>
          <link rel="alternate" hrefLang="es" href="https://chanuar.com/" />
          <link rel="alternate" hrefLang="en" href="https://chanuar.com/en" />
          <link rel="alternate" hrefLang="x-default" href="https://chanuar.com/" />
          <script type="application/ld+json">
            {JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'ProfilePage',
              inLanguage: language,
              url: pageUrl,
              isPartOf: {
                '@type': 'WebSite',
                '@id': 'https://chanuar.com/#website',
                name: 'Carlos Chanuar',
                url: 'https://chanuar.com/',
              },
              mainEntity: {
                '@type': 'Person',
                '@id': 'https://chanuar.com/#person',
                name: 'Carlos Alberto Chanuar Martínez',
                alternateName: ['Carlos Chanuar', '@chanuar'],
                url: 'https://chanuar.com/',
                jobTitle: t('home.role', { lng: language }),
                email: 'carlos@chanuar.com',
                worksFor: { '@type': 'Organization', name: 'Bitbox' },
                alumniOf: { '@type': 'EducationalOrganization', name: 'CIFP Villa de Agüimes' },
                knowsAbout: [
                  'Java',
                  'Spring Boot',
                  'React',
                  'Next.js',
                  'TypeScript',
                  'Python',
                  'Rust',
                  'PostgreSQL',
                  'AI agents',
                ],
                sameAs: [
                  'https://github.com/chanuar',
                  'https://www.linkedin.com/in/carlos-chanuar/',
                ],
              },
            })}
          </script>
        </>
      )}
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <Outlet />
    </>
  );
}
