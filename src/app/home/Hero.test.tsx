import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setMotionPaused } from '../browser';
import i18n from '../i18n';
import { createDesk, type Desk } from '../scene/desk';
import { Hero } from './Hero';

vi.mock('../scene/desk', () => ({ createDesk: vi.fn() }));

const createDeskMock = vi.mocked(createDesk);
const newDesk = () => ({
  light: vi.fn(),
  animate: vi.fn(),
  focus: vi.fn(),
  relabel: vi.fn(),
  dispose: vi.fn(),
});

function holdDesk() {
  let finish: (desk: Desk) => void = () => {};
  createDeskMock.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  return (desk: Desk) =>
    act(() => {
      finish(desk);
      return Promise.resolve();
    });
}

beforeEach(async () => {
  await i18n.changeLanguage('es');
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    getExtension: () => null,
  } as unknown as WebGL2RenderingContext);
});

afterEach(() => {
  vi.restoreAllMocks();
  createDeskMock.mockReset();
});

const renderHero = () => render(<Hero headline={createRef()} />);
const deskRequested = () => waitFor(() => expect(createDeskMock).toHaveBeenCalled());

it('applies the language and hour chosen while the desk was loading', async () => {
  const finish = holdDesk();
  renderHero();
  await deskRequested();
  fireEvent.change(screen.getByRole('slider'), { target: { value: '22' } });
  await act(() => i18n.changeLanguage('en'));

  const desk = newDesk();
  await finish(desk);
  expect(desk.light).toHaveBeenLastCalledWith(22);
  expect(desk.relabel).toHaveBeenLastCalledWith(expect.objectContaining({ order: 'ORDER' }));
});

it('discards a desk that finishes loading after leaving', async () => {
  const finish = holdDesk();
  const { unmount } = renderHero();
  await deskRequested();
  unmount();

  const desk = newDesk();
  await finish(desk);
  expect(desk.dispose).toHaveBeenCalledOnce();
  expect(desk.light).not.toHaveBeenCalled();
});

it('returns to the still image when the graphics context is lost', async () => {
  const desk = newDesk();
  createDeskMock.mockResolvedValueOnce(desk);
  renderHero();
  const hero = screen.getByRole('heading', { level: 1 }).closest('section');
  await waitFor(() => expect(hero).toHaveClass('is-live'));

  const [options] = createDeskMock.mock.calls[0] ?? [];
  act(() => options?.onFrame(() => ({ x: 0.5, y: 0.5 })));
  const [link] = screen.getAllByRole('link', { name: /SanrioGang/ });
  expect(link?.style.transform).not.toBe('');
  act(() => options?.onLost());
  expect(hero).toHaveClass('is-flat');
  expect(desk.dispose).toHaveBeenCalledOnce();
  expect(link?.style.transform).toBe('');
});

it('pauses the desk from the page without building it again', async () => {
  const matchMedia = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    Object.assign(matchMedia(query), { matches: false }),
  );
  const desk = newDesk();
  createDeskMock.mockResolvedValueOnce(desk);
  renderHero();
  await waitFor(() => expect(desk.animate).toHaveBeenLastCalledWith(true));

  act(() => setMotionPaused(true));
  expect(desk.animate).toHaveBeenLastCalledWith(false);
  act(() => setMotionPaused(false));
  expect(desk.animate).toHaveBeenLastCalledWith(true);
  expect(createDeskMock).toHaveBeenCalledOnce();
});
