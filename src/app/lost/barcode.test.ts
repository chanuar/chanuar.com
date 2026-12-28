// @vitest-environment node
import { expect, it } from 'vitest';
import { barcode } from './barcode';

it('prints the same code for the same address only', () => {
  expect(barcode('/missing')).toEqual(barcode('/missing'));
  expect(barcode('/missing').path).not.toBe(barcode('/other').path);
});
