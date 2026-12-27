import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from './router';

function renderPage(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('portfolio surfaces', () => {
  it('keeps section links in sync with the router and native scrolling', async () => {
    const user = userEvent.setup();
    const matchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
      Object.assign(matchMedia(query), {
        matches: query === '(prefers-reduced-motion: no-preference)',
      }),
    );
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    const scrollTo = vi.spyOn(window, 'scrollTo');
    const router = renderPage('/');
    const navigation = screen.getByRole('navigation', { name: 'Navegación principal' });
    const contact = within(navigation).getByRole('link', { name: 'Contacto' });

    contact.focus();
    await user.keyboard('[Enter]');
    expect(router.state.location.hash).toBe('#contacto');
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'instant', block: 'start' });
    expect(screen.getByRole('region', { name: 'Una postal desde Canarias' })).toHaveFocus();

    await act(() => router.navigate(-1));
    expect(router.state.location.hash).toBe('');
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });

    await user.click(contact);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'smooth', block: 'start' });
    await user.click(contact);
    expect(scrollIntoView).toHaveBeenCalledTimes(3);

    await user.click(screen.getByRole('link', { name: 'Saltar al contenido' }));
    expect(screen.getByRole('main')).toHaveFocus();
    expect(router.state.location.hash).toBe('#main-content');

    await user.click(screen.getByRole('link', { name: 'Ver mi trabajo' }));
    expect(router.state.location.hash).toBe('#experiencia');
    expect(screen.getByRole('region', { name: 'Trabajo en Bitbox / IKEA' })).toHaveFocus();
  });

  it('presents the work, the AI harness, all five projects and the contact postcard', () => {
    renderPage('/');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Desarrollo software de principio a fin',
      }),
    ).toBeVisible();

    const work = screen.getByRole('region', { name: 'Trabajo en Bitbox / IKEA' });
    expect(within(work).getAllByRole('heading', { level: 3 })).toHaveLength(4);
    expect(work).toHaveTextContent('Software Developer');
    expect(
      within(work).getByRole('img', { name: 'Esquema animado que acompaña a los cuatro casos' }),
    ).toBeInTheDocument();

    const ai = screen.getByRole('region', { name: 'Agentes que trabajan como el equipo' });
    const [steps] = within(ai).getAllByRole('list');
    if (!steps) throw new Error('Missing harness steps');
    expect(within(steps).getAllByRole('listitem')).toHaveLength(5);
    expect(steps).toHaveTextContent('MCP');
    expect(steps).toHaveTextContent('JUnit · CI');
    expect(within(ai).getAllByText('AGENTS.md', { selector: 'code' })).toHaveLength(2);
    expect(within(ai).getByRole('link', { name: 'Ver el AGENTS.md de esta web' })).toHaveAttribute(
      'href',
      'https://github.com/chanuar/chanuar.com/blob/main/AGENTS.md',
    );

    const projects = screen.getByRole('region', { name: 'Proyectos personales' });
    expect(
      within(projects)
        .getAllByRole('article')
        .map((project) => project.id),
    ).toEqual(['refined-windows', 'rtls', 'menubox', 'sanriogang', 'skinfolio']);
    for (const [name, href] of [
      ['Refined Windows en GitHub', 'https://github.com/chanuar/refined-windows'],
      ['RTLS en GitHub', 'https://github.com/chanuar/rtls-frontend'],
      ['rtls-backend', 'https://github.com/chanuar/rtls-backend'],
      ['Abrir MenuBox', 'https://menubox.chanuar.com'],
      ['chanuar/MenuBox', 'https://github.com/chanuar/MenuBox'],
      ['Abrir SanrioGang Archive', 'https://sanriogangarchive.com'],
      ['Abrir Skinfolio', 'https://skinfolio.chanuar.com'],
      ['chanuar/skinfolio', 'https://github.com/chanuar/skinfolio'],
    ] as const) {
      expect(within(projects).getByRole('link', { name })).toHaveAttribute('href', href);
    }
    expect(within(projects).getByRole('link', { name: 'github.com/chanuar' })).toHaveAttribute(
      'href',
      'https://github.com/chanuar',
    );

    const about = screen.getByRole('region', { name: 'Sobre mí' });
    expect(within(about).getByRole('list', { name: 'Trayectoria' }).children).toHaveLength(3);
    expect(about).toHaveTextContent('Ingeniería Informática · UOC');
    expect(about).toHaveTextContent('CIFP Villa de Agüimes');

    const contact = screen.getByRole('region', { name: 'Una postal desde Canarias' });
    expect(within(contact).getByLabelText('Mensaje')).toBeInTheDocument();
    const address = contact.querySelector('address');
    if (!address) throw new Error('Missing contact address');
    expect(within(address).getByRole('link', { name: 'carlos@chanuar.com' })).toHaveAttribute(
      'href',
      'mailto:carlos@chanuar.com',
    );
    expect(within(address).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/carlos-chanuar/',
    );
    expect(within(address).getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/chanuar',
    );
  });

  it('links the desk objects to focusable projects', async () => {
    const user = userEvent.setup();
    const router = renderPage('/');
    const desk = screen.getByRole('list', { name: 'Proyectos sobre la mesa' });
    expect(within(desk).getAllByRole('link')).toHaveLength(5);

    await user.click(
      within(desk).getByRole('link', { name: 'MenuBox, pedidos de comida del equipo' }),
    );
    expect(router.state.location.hash).toBe('#menubox');
    expect(document.getElementById('menubox')).toHaveFocus();
  });

  it('follows the hour with the theme and without a 3D scene', async () => {
    renderPage('/');
    const hour = screen.getByRole('slider', { name: /Luz de la mesa/ });

    fireEvent.change(hour, { target: { value: '23' } });
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(hour).toHaveAttribute('aria-valuetext', '23:00');
    fireEvent.change(hour, { target: { value: '13' } });
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');

    await waitFor(() => expect(hour.closest('section')).toHaveClass('is-flat'));
    cleanup();
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('marks the part of AGENTS.md that each harness step reads', async () => {
    const user = userEvent.setup();
    renderPage('/');
    const guide = document.getElementById('agent-guide');
    const marked = () => guide?.querySelectorAll('.is-read').length;
    expect(marked()).toBeGreaterThan(0);

    const review = screen.getByRole('button', { name: /Revisión humana/ });
    await user.click(review);
    expect(review).toHaveAttribute('aria-current', 'step');
    expect(marked()).toBe(0);
    expect(guide).toHaveClass('is-human');
  });

  it('opens the taskbar panels and closes them with Escape', async () => {
    const user = userEvent.setup();
    renderPage('/');
    const volume = screen.getByRole('button', { name: 'Volumen 60' });

    await user.click(volume);
    expect(volume).toHaveAttribute('aria-expanded', 'true');
    fireEvent.change(screen.getByRole('slider', { name: 'Volumen' }), { target: { value: '25' } });
    expect(volume).toHaveTextContent('25');

    await user.click(screen.getByRole('button', { name: /Calendario/ }));
    expect(volume).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('[Escape]');
    const calendar = screen.getByRole('button', { name: /Calendario/ });
    expect(calendar).toHaveAttribute('aria-expanded', 'false');
    expect(calendar).toHaveFocus();
  });

  it('moves the RTLS tag with the arrow keys', async () => {
    const user = userEvent.setup();
    renderPage('/');
    const tag = screen.getByRole('slider', { name: 'Etiqueta T0' });
    expect(tag).toHaveAttribute('aria-valuetext', '4,60 m, 3,40 m');

    tag.focus();
    await user.keyboard('[ArrowRight][ArrowUp]');
    expect(tag).toHaveAttribute('aria-valuetext', '4,90 m, 3,10 m');
    expect(document.querySelector('[data-error]')).toHaveTextContent(/^\d+ cm$/);
  });

  it.each([
    ['/', 'Navegación principal', ['Trabajo', 'IA', 'Proyectos', 'Sobre mí', 'Contacto']],
    ['/en', 'Main navigation', ['Work', 'AI', 'Projects', 'About', 'Contact']],
  ])('links every section from the navigation at %s', (path, label, names) => {
    renderPage(path);
    const navigation = screen.getByRole('navigation', { name: label });
    const links = within(navigation).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(names);
    for (const link of links) {
      const hash = link.getAttribute('href')?.split('#')[1] ?? '';
      expect(link.getAttribute('href')).toBe(`${path}#${hash}`);
      expect(document.getElementById(hash)).toHaveAttribute('tabindex', '-1');
    }
  });

  it('opens and closes the menu with the keyboard', async () => {
    const user = userEvent.setup();
    const router = renderPage('/');
    const menu = screen.getByRole('button', { name: 'Menú' });
    const navigation = document.getElementById('site-nav');
    expect(menu).toHaveAttribute('aria-controls', 'site-nav');
    expect(menu).toHaveAttribute('aria-expanded', 'false');

    await user.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    expect(navigation).toHaveClass('is-open');
    await user.keyboard('[Escape]');
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveFocus();

    await user.click(menu);
    await user.click(within(navigation as HTMLElement).getByRole('link', { name: 'Proyectos' }));
    expect(router.state.location.hash).toBe('#proyectos');
    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  it('uses the portfolio shell for unknown routes', () => {
    renderPage('/missing');

    expect(screen.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Volver al portfolio' })).toHaveAttribute('href', '/');
    expect(document.querySelector('.portfolio-shell')).toBeInTheDocument();
  });

  it('navigates to the English portfolio URL', async () => {
    const user = userEvent.setup();
    renderPage('/');

    await user.click(screen.getByRole('link', { name: 'EN' }));

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'I build software from end to end',
      }),
    ).toBeVisible();
    expect(screen.getByRole('region', { name: 'Work at Bitbox / IKEA' })).toBeVisible();
    expect(screen.getByRole('region', { name: 'A postcard from the Canaries' })).toBeVisible();
    expect(screen.getByLabelText('Message')).toHaveAccessibleDescription(
      'Between 10 and 2000 characters.',
    );
    expect(
      screen.getByText(/Your name, email address and message reach my inbox through EmailJS/),
    ).not.toBeVisible();
    await user.click(screen.getByText('How I handle your data'));
    expect(
      screen.getByText(/Your name, email address and message reach my inbox through EmailJS/),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '/en#proyectos');
    expect(screen.getByRole('link', { name: 'ES' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('href', '/en');
    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('aria-current', 'page');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.querySelector('meta[property="og:locale"]')).toHaveAttribute(
      'content',
      'en_US',
    );
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://chanuar.com/en',
    );
  });

  it.each(['', '#proyectos', '#contacto'])(
    'keeps scroll, focus and open details when switching languages at %s',
    async (hash) => {
      const user = userEvent.setup();
      const router = renderPage(`/?ref=portfolio${hash}`);
      await user.click(screen.getByText('Cómo trato tus datos'));
      const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
      const scrollTo = vi.spyOn(window, 'scrollTo');
      const focusMain = vi.spyOn(screen.getByRole('main'), 'focus');

      for (const label of ['EN', 'ES', 'ES', 'EN']) {
        await user.click(screen.getByRole('link', { name: label }));
        expect(router.state.location.pathname).toBe(label === 'EN' ? '/en' : '/');
        expect(router.state.location.hash).toBe(hash);
        expect(router.state.location.search).toBe('?ref=portfolio');
        expect(screen.getByRole('link', { name: label })).toHaveFocus();
        expect(
          screen
            .getByText(label === 'EN' ? 'How I handle your data' : 'Cómo trato tus datos')
            .closest('details'),
        ).toHaveAttribute('open');
      }
      await act(() => router.navigate(-1));
      await act(() => router.navigate(1));
      expect(scrollIntoView).not.toHaveBeenCalled();
      expect(scrollTo).not.toHaveBeenCalled();
      expect(focusMain).not.toHaveBeenCalled();
    },
  );
});
