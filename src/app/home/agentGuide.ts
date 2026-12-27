import guide from '../../../AGENTS.md?raw';

export type HarnessStep = 'request' | 'planning' | 'implementation' | 'gates' | 'review';

export const STEP_EXCERPTS: Record<HarnessStep, string[]> = {
  request: ['The portfolio of'],
  planning: ['The URL decides', 'Page metadata exists twice', 'A new route also needs'],
  implementation: ['Every text exists in', 'Copy is neutral', 'Every route has one'],
  gates: ['Before handoff', 'Husky runs'],
  review: [],
};

export const guideLines = guide
  .split(/\r?\n/)
  .filter((line) => line.trim() && !line.startsWith('```'))
  .map((source) => ({
    source,
    isHeading: source.startsWith('#'),
    parts: source
      .replace(/^(#+|-|\d+\.) /, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .split('`'),
  }));

export const isExcerpt = (source: string, step: HarnessStep) =>
  STEP_EXCERPTS[step].some((excerpt) => source.includes(excerpt));
