// @vitest-environment node
import { expect, it } from 'vitest';
import { nextQuality, STILL } from './quality';

it('keeps full quality at 60 and 30 frames per second', () => {
  expect(nextQuality(1, 16.7)).toBe(1);
  expect(nextQuality(1, 33.4)).toBe(1);
});

it('lowers quality step by step and then stops the animation', () => {
  const seen = [1];
  while (seen.at(-1) !== STILL && seen.length < 9) seen.push(nextQuality(seen.at(-1) ?? 0, 60));
  expect(seen).toEqual([1, 0.75, 0.6, STILL]);
  expect(nextQuality(0.6, 45)).toBe(0.6);
});
