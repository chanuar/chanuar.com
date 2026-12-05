import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import './portfolio.css';

export function RouteError() {
  const { t } = useTranslation();

  return (
    <div className="portfolio-shell">
      <title>{t('routeError.metaTitle')}</title>
      <meta name="robots" content="noindex, nofollow" />
      <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f4f6f9" />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#101219" />
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <a className="skip" href="#main-content">
        {t('shell.skip')}
      </a>
      <main id="main-content" className="wrap not-found" tabIndex={-1}>
        <p className="mono">500</p>
        <h1>{t('routeError.title')}</h1>
        <p>{t('routeError.description')}</p>
        <Link className="button primary" to="/">
          {t('routeError.action')}
        </Link>
      </main>
    </div>
  );
}
