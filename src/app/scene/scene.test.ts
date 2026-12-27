// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { ANCHORS, trilaterate } from './rtls';
import { canaryHour, formatHour, startHour, sunAt } from './sky';

const WINTER_NOON = new Date('2026-12-21T13:00:00Z');
const SUMMER_NOON = new Date('2026-06-21T12:00:00Z');

describe('Canary Islands light', () => {
  it('follows local time through daylight saving', () => {
    expect(canaryHour(WINTER_NOON)).toBe(13);
    expect(canaryHour(SUMMER_NOON)).toBe(13);
    expect(canaryHour(new Date('2026-12-21T00:30:00Z'))).toBe(0.5);
  });

  it('places the sun by season', () => {
    expect(sunAt(13, WINTER_NOON).altitude).toBeCloseTo(38.5, 0);
    expect(sunAt(14, SUMMER_NOON).altitude).toBeCloseTo(85.3, 0);
    expect(sunAt(18, WINTER_NOON).isDay).toBe(true);
    expect(sunAt(19, WINTER_NOON).isDay).toBe(false);
    expect(sunAt(20.5, SUMMER_NOON).isDay).toBe(true);
  });

  it('starts in the theme the visitor prefers', () => {
    expect(startHour(false, WINTER_NOON)).toBe(13);
    expect(startHour(true, WINTER_NOON)).toBe(22);
    const midnight = new Date('2026-12-21T00:00:00Z');
    expect(startHour(true, midnight)).toBe(0);
    expect(startHour(false, midnight)).toBe(11);
  });

  it('formats a full day of hours', () => {
    expect(formatHour(0, 'es')).toBe('00:00');
    expect(formatHour(23.75, 'en')).toBe('23:45');
    expect(formatHour(23.999, 'es')).toBe('00:00');
  });
});

it('finds a tag from its distances to the anchors', () => {
  const tag = { x: 9.2, y: 2.1 };
  const distances = ANCHORS.map(({ x, y }) => Math.hypot(tag.x - x, tag.y - y));
  const found = trilaterate(distances, { x: 4.6, y: 3.4 });
  expect(found.x).toBeCloseTo(tag.x, 4);
  expect(found.y).toBeCloseTo(tag.y, 4);
});
