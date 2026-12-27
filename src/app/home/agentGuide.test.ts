// @vitest-environment node
import { expect, it } from 'vitest';
import { guideLines, STEP_EXCERPTS } from './agentGuide';

it.each(Object.values(STEP_EXCERPTS).flat())('finds "%s" once in AGENTS.md', (excerpt) => {
  expect(guideLines.filter(({ source }) => source.includes(excerpt))).toHaveLength(1);
});
