const EFFECTS = [
  '.document',
  '.dock-stage',
  '.windows .facts',
  '.plan',
  '.rtls-foot',
  '.menubox-shot',
  '.skin-cards',
  '.postcard',
].join();
const SMALL_IMAGE = '/projects/skinfolio-1.webp';
const PAINTING_MS = 800;

let hasRehearsed = false;

function copyOf(effect: Element) {
  const inactive = document.implementation.createHTMLDocument();
  const copy = inactive.importNode(effect, true);
  for (const element of [copy, ...copy.querySelectorAll('*')]) {
    element.removeAttribute('id');
    if (!element.matches('img')) continue;
    element.removeAttribute('srcset');
    element.setAttribute('src', SMALL_IMAGE);
  }
  const section = effect.closest('article, section')?.cloneNode(false) as Element | undefined;
  section?.removeAttribute('id');
  section?.append(copy);
  return section ?? copy;
}

// The GPU compiles each effect the first time it is painted, which stalls scrolling.
export function rehearseEffects(page: Element) {
  if (hasRehearsed) return;
  hasRehearsed = true;
  page.querySelector('.menubox-shot')?.setAttribute('loading', 'eager');
  const rehearsal = document.createElement('div');
  rehearsal.className = 'rehearsal';
  rehearsal.inert = true;
  rehearsal.ariaHidden = 'true';
  rehearsal.append(...[...page.querySelectorAll(EFFECTS)].map(copyOf));
  document.body.append(rehearsal);
  setTimeout(() => rehearsal.remove(), PAINTING_MS);
}
