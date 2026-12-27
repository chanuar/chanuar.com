import { useTranslation } from 'react-i18next';
import { useCurrentMinute } from '../browser';
import { ContactForm } from '../ContactForm';
import { canaryHour, CANARY_TIME_ZONE, formatHour } from '../scene/sky';

const postmarkDate = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  timeZone: CANARY_TIME_ZONE,
});

export function Contact() {
  const { t, i18n } = useTranslation();
  const now = useCurrentMinute();
  const time = now ? formatHour(canaryHour(now), i18n.language) : '';

  return (
    <section id="contacto" className="contact" aria-labelledby="contact-title" tabIndex={-1}>
      <div className="postcard">
        <div className="postcard-message">
          <h2 id="contact-title">{t('home.contact.title')}</h2>
          <p>{t('home.contact.introduction')}</p>
          <ContactForm />
        </div>
        <div className="postcard-address">
          <div className="stamp" aria-hidden="true">
            <svg viewBox="0 0 120 150">
              <circle className="stamp-sun" cx="86" cy="42" r="13" />
              <path
                className="stamp-back"
                d="M0 112 C22 100 40 74 56 54 L64 56 L70 52 C82 72 98 96 120 108 V150 H0Z"
              />
              <path
                className="stamp-front"
                d="M0 128 C30 112 58 132 82 122 S110 118 120 124 V150 H0Z"
              />
            </svg>
            <span>{t('home.contact.stamp')}</span>
            <span>0,85 €</span>
          </div>
          <svg className="postmark" viewBox="0 0 200 120" aria-hidden="true">
            <path
              id="postmark-ring"
              className="ring-path"
              d="M19 60a41 41 0 1 1 82 0a41 41 0 1 1-82 0"
            />
            <circle cx="60" cy="60" r="54" />
            <circle cx="60" cy="60" r="33" />
            <text className="ring-text">
              <textPath href="#postmark-ring" startOffset="4%" textLength="228">
                ISLAS CANARIAS · CHANUAR.COM ·
              </textPath>
            </text>
            <text x="60" y="57">
              {now && postmarkDate.format(now)}
            </text>
            <text x="60" y="74">
              {time}
            </text>
            <path d="M118 36c14-8 26 8 40 0s26 8 40 0M118 52c14-8 26 8 40 0s26 8 40 0M118 68c14-8 26 8 40 0s26 8 40 0M118 84c14-8 26 8 40 0s26 8 40 0" />
          </svg>
          <address>
            <a className="mail" href="mailto:carlos@chanuar.com">
              carlos@chanuar.com
            </a>
            <a href="https://www.linkedin.com/in/carlos-chanuar/" rel="me">
              LinkedIn
            </a>
            <a href="https://github.com/chanuar" rel="me">
              GitHub
            </a>
          </address>
          <p className="canary-time">
            {now && (
              <>
                {t('home.contact.canaryTime')} <time>{time}</time>
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
