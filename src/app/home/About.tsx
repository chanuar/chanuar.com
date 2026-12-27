import { useTranslation } from 'react-i18next';
import { Facts } from './Facts';

export function About() {
  const { t } = useTranslation();

  return (
    <section id="sobre-mi" className="about" aria-labelledby="about-title" tabIndex={-1}>
      <div className="wrap">
        <h2 id="about-title">{t('home.about.title')}</h2>
        <p className="about-lead">{t('home.about.introduction')}</p>
        <div>
          <h3 id="background-title">{t('home.about.background')}</h3>
          <ul className="timeline" aria-labelledby="background-title">
            <li>
              <span>2025 – {t('home.about.present')}</span>
              <strong>Software Developer · Bitbox / IKEA</strong>
            </li>
            <li>
              <span>{t('home.about.ongoing')}</span>
              <strong>{t('home.about.degree')}</strong>
            </li>
            <li>
              <span>2023 – 2025</span>
              <strong>{t('home.about.diploma')}</strong>
            </li>
          </ul>
        </div>
        <div>
          <h3>{t('home.about.stack')}</h3>
          <Facts
            items={[
              ['Backend', 'Java · Spring · Node.js · Python · Rust'],
              ['Frontend', 'React · Next.js · TypeScript · Astro'],
              [t('home.about.ai'), 'LLMs · MCP · Embeddings'],
              [t('home.about.data'), 'PostgreSQL · Supabase · Flyway'],
              ['Testing', 'JUnit 5 · Testcontainers · Playwright'],
            ]}
          />
        </div>
      </div>
    </section>
  );
}
