import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useHydrated, useMotionAllowed } from './browser';
import { barcode } from './lost/barcode';
import { usePrintedTicket } from './lost/usePrintedTicket';

const PLACEHOLDER = '/404';

const SUGGESTIONS = [
  ['experiencia', 'work'],
  ['ia', 'ai'],
  ['proyectos', 'projects'],
  ['contacto', 'contact'],
] as const;

function readable(path: string) {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

export function NotFound() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const isHydrated = useHydrated();
  const ticket = useRef<HTMLDivElement>(null);
  const address = isHydrated ? readable(pathname) : PLACEHOLDER;
  const code = useMemo(() => barcode(address), [address]);
  const homePath = i18n.language === 'en' ? '/en' : '/';
  const printedAt = isHydrated
    ? new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'es-ES', {
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date())
    : '';

  usePrintedTicket(ticket, useMotionAllowed());

  return (
    <main id="main-content" className="lost" tabIndex={-1}>
      <div className="wrap">
        <div className="lost-copy">
          <h1>{t('notFound.title')}</h1>
          <p className="lede">{t('notFound.description')}</p>
          <Link className="button primary" to={homePath}>
            {t('notFound.action')}
          </Link>
        </div>
        <div className="printer">
          <div className="printer-slot" aria-hidden="true" />
          <div className="printer-paper">
            <div ref={ticket} className="ticket" data-enter>
              <div className="ticket-sheet">
                <p className="ticket-shop">CHANUAR.COM</p>
                <p className="ticket-line">
                  <span>{t('notFound.ticket')}</span>
                  <span>{printedAt}</span>
                </p>
                <p className="ticket-code" aria-hidden="true">
                  404
                </p>
                <p className="ticket-address">1 × {address}</p>
                <p className="ticket-status">{t('notFound.missing')}</p>
                <p className="ticket-line ticket-total">
                  <span>TOTAL</span>
                  <span>{t('notFound.total')}</span>
                </p>
                <nav aria-labelledby="ticket-suggestions">
                  <p id="ticket-suggestions">{t('notFound.suggestions')}</p>
                  <ul>
                    {SUGGESTIONS.map(([id, label]) => (
                      <li key={id}>
                        <Link to={`${homePath}#${id}`}>
                          <span>{t(`shell.${label}`)}</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
                <svg
                  className="ticket-barcode"
                  viewBox={code.viewBox}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d={code.path} />
                </svg>
                <p className="ticket-thanks">{t('notFound.thanks')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
