import emailjs from '@emailjs/browser';
import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useHydrated } from './browser';

type Field = 'name' | 'email' | 'message';
type FormControl = HTMLInputElement | HTMLTextAreaElement;
type SubmissionStatus = 'idle' | 'sending' | 'success' | 'error';

const FIELDS: Field[] = ['name', 'email', 'message'];
const MESSAGE_MIN_LENGTH = 10;
const MESSAGE_MAX_LENGTH = 2000;

export function ContactForm() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<SubmissionStatus>('idle');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const isHydrated = useHydrated();
  const serviceId: unknown = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId: unknown = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey: unknown = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  const isConfigured =
    typeof serviceId === 'string' &&
    serviceId.length > 0 &&
    typeof templateId === 'string' &&
    templateId.length > 0 &&
    typeof publicKey === 'string' &&
    publicKey.length > 0;

  const describedBy = (field: Field, hint = '') =>
    [hint, errors[field] && `contact-${field}-error`].filter(Boolean).join(' ') || undefined;

  function errorFor({ validity }: FormControl) {
    if (validity.valueMissing) return t('contactForm.missing');
    if (validity.typeMismatch) return t('contactForm.invalidEmail');
    return t('contactForm.tooShort', { min: MESSAGE_MIN_LENGTH });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isConfigured || status === 'sending') return;

    const form = event.currentTarget;
    const invalid = FIELDS.flatMap((field) => {
      const control = form.elements.namedItem(field) as FormControl;
      return control.validity.valid ? [] : [{ field, control }];
    });
    setErrors(Object.fromEntries(invalid.map(({ field, control }) => [field, errorFor(control)])));
    if (invalid[0]) {
      invalid[0].control.focus();
      return;
    }
    setStatus('sending');

    try {
      await emailjs.sendForm(serviceId, templateId, form, { publicKey });
      form.reset();
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }

  return (
    <form
      className="contact-form"
      onSubmit={(event) => void handleSubmit(event)}
      onChange={({ target }) => {
        if (status !== 'sending') setStatus('idle');
        setErrors({ ...errors, [(target as unknown as FormControl).name]: undefined });
      }}
      noValidate
      aria-busy={status === 'sending'}
      aria-describedby="contact-requirements"
    >
      <p id="contact-requirements" className="hint">
        {t('contactForm.requiredFields')}
      </p>
      <fieldset disabled={!isHydrated || !isConfigured}>
        <div className="field">
          <label htmlFor="contact-name">{t('contactForm.name')}</label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={100}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy('name')}
            required
          />
          {errors.name && (
            <p id="contact-name-error" className="field-error">
              {errors.name}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="contact-email">{t('contactForm.email')}</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy('email')}
            required
          />
          {errors.email && (
            <p id="contact-email-error" className="field-error">
              {errors.email}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="contact-message">{t('contactForm.message')}</label>
          <textarea
            id="contact-message"
            name="message"
            rows={3}
            minLength={MESSAGE_MIN_LENGTH}
            maxLength={MESSAGE_MAX_LENGTH}
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={describedBy('message', 'contact-message-hint')}
            required
          />
          <p id="contact-message-hint" className="hint">
            {t('contactForm.messageHint', { min: MESSAGE_MIN_LENGTH, max: MESSAGE_MAX_LENGTH })}
          </p>
          {errors.message && (
            <p id="contact-message-error" className="field-error">
              {errors.message}
            </p>
          )}
        </div>
        <details className="privacy">
          <summary>{t('contactForm.privacyDetails')}</summary>
          <p>{t('contactForm.privacySummary')}</p>
          <p>
            {t('contactForm.privacyRights')}{' '}
            <a href="mailto:carlos@chanuar.com">carlos@chanuar.com</a>.
          </p>
          <p>{t('contactForm.privacyStorage')}</p>
          <p>
            {t('contactForm.privacyProvider')}{' '}
            <a href="https://www.emailjs.com/legal/privacy-policy/">
              {t('contactForm.privacyProviderLink')}
            </a>
            .
          </p>
          <p>
            {t('contactForm.privacyComplaint')}{' '}
            <a href="https://www.aepd.es">{t('contactForm.privacyAuthority')}</a>.
          </p>
        </details>
        <div className="form-actions">
          <div className="form-feedback" aria-live="polite">
            {(!isHydrated || !isConfigured) && <p>{t('contactForm.unavailable')}</p>}
            {status === 'success' && <p role="status">{t('contactForm.success')}</p>}
            {status === 'error' && <p role="alert">{t('contactForm.error')}</p>}
          </div>
          <button className="button primary" type="submit" aria-disabled={status === 'sending'}>
            {status === 'sending' ? t('contactForm.sending') : t('contactForm.submit')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
