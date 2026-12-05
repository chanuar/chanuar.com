import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function NotFound() {
  const { t } = useTranslation();

  return (
    <main id="main-content" className="wrap not-found" tabIndex={-1}>
      <p className="mono">404</p>
      <h1>{t('notFound.title')}</h1>
      <p>{t('notFound.description')}</p>
      <Link className="button primary" to="/">
        {t('notFound.action')}
      </Link>
    </main>
  );
}
