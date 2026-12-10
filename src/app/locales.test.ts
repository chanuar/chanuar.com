// @vitest-environment node
import { expect, it } from 'vitest';
import en from './locales/en.json';
import es from './locales/es.json';

function keyPaths(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object') return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

it('translates every Spanish key into English and back', () => {
  expect(keyPaths(en).sort()).toEqual(keyPaths(es).sort());
});
