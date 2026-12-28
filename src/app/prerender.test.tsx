import { StrictMode } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { renderDocument } from './prerender';
import { routes } from './router';
import i18n from './i18n';

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it.each([
  ['/', '/', 'es', 'Desarrollo software de principio a fin'],
  ['/en', '/en', 'en', 'I build software from end to end'],
  ['/404.html', '/unknown/deep/path', 'es', 'Esta página no existe'],
  ['/404.html', '/en/missing', 'es', 'Esta página no existe'],
] as const)(
  'hydrates %s at %s without replacing its content',
  async (page, path, language, heading) => {
    vi.stubEnv('VITE_EMAILJS_SERVICE_ID', 'service_test');
    vi.stubEnv('VITE_EMAILJS_TEMPLATE_ID', 'template_test');
    vi.stubEnv('VITE_EMAILJS_PUBLIC_KEY', 'public_test');
    const html = new DOMParser().parseFromString(await renderDocument(page), 'text/html');
    document.documentElement.lang = html.documentElement.lang;
    document.head.innerHTML = html.head.innerHTML;
    document.body.innerHTML = html.body.innerHTML;
    await i18n.changeLanguage(language);
    const isHome = page !== '/404.html';

    const main = screen.getByRole('main');
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    expect(document.querySelectorAll('main#main-content')).toHaveLength(1);
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      isHome ? undefined : 'noindex, nofollow',
    );
    if (isHome) {
      expect(document.querySelector('fieldset')).toBeDisabled();
      expect(document.querySelector('button[type="submit"]')).toBeDisabled();
      expect(document.querySelector('address a[href="mailto:carlos@chanuar.com"]')).toBeVisible();
      for (const href of [
        'https://github.com/chanuar/refined-windows',
        'https://github.com/chanuar/rtls-frontend',
        'https://menubox.chanuar.com',
        'https://sanriogangarchive.com',
        'https://skinfolio.chanuar.com',
      ]) {
        expect(document.querySelectorAll(`.project a[href="${href}"]`)).toHaveLength(1);
      }
      const work = screen.getByRole('region', {
        name: language === 'en' ? 'Work at Bitbox / IKEA' : 'Trabajo en Bitbox / IKEA',
      });
      expect(work).toHaveTextContent('Software Developer');
      const about = screen.getByRole('region', {
        name: language === 'en' ? 'About' : 'Sobre mí',
      });
      expect(about).toHaveTextContent('UOC');
      expect(about).toHaveTextContent('CIFP Villa de Agüimes');
      expect(document.querySelectorAll('.project img:not([alt=""])')).toHaveLength(3);
    }

    const container = document.getElementById('root');
    if (!container) throw new Error('Missing prerendered root');
    const onRecoverableError = vi.fn();
    const consoleError = vi.spyOn(console, 'error');
    const router = createMemoryRouter(routes, { initialEntries: [path] });
    act(() => {
      root = hydrateRoot(
        container,
        <StrictMode>
          <RouterProvider router={router} />
        </StrictMode>,
        {
          onRecoverableError,
        },
      );
    });

    expect(screen.getByRole('main')).toBe(main);
    if (path === '/en/missing') {
      expect(await screen.findByRole('link', { name: 'Back to portfolio' })).toHaveAttribute(
        'href',
        '/en',
      );
    }
    if (!isHome) expect(main).toHaveTextContent('1 × ' + path);
    if (isHome) expect(document.querySelector('button[type="submit"]')).toBeEnabled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();

    const user = userEvent.setup();
    for (const [label, canonical] of [
      ['EN', 'https://chanuar.com/en'],
      ['ES', 'https://chanuar.com/'],
    ]) {
      await user.click(screen.getByRole('link', { name: label }));
      await waitFor(() =>
        expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', canonical),
      );
      expect(document.querySelectorAll('title')).toHaveLength(1);
      expect(document.querySelectorAll('meta[name="description"]')).toHaveLength(1);
      expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
      expect(document.querySelectorAll('link[rel="alternate"][hreflang]')).toHaveLength(3);
      expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
      expect(document.querySelector('meta[name="robots"]')).not.toBeInTheDocument();
    }
  },
);
