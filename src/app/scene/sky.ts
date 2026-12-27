const LATITUDE = (28.1 * Math.PI) / 180;
const LONGITUDE = -15.4;
const DAY_IN_MS = 86_400_000;
const HOUR_IN_MS = 3_600_000;
const SUNSET = -0.8;
const DIMMEST_DAY = 0.72;
const BRIGHTEST_NIGHT = 0.12;

export const CANARY_TIME_ZONE = 'Atlantic/Canary';

export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function smooth(value: number, from: number, to: number) {
  const amount = clamp((value - from) / (to - from), 0, 1);
  return amount * amount * (3 - 2 * amount);
}

const canaryFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: CANARY_TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hour12: false,
});

const hourFormat = (locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const englishHour = hourFormat('en-GB');
const spanishHour = hourFormat('es-ES');

function canaryParts(date: Date) {
  const parts = canaryFormat.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour') % 24,
    minute: read('minute'),
  };
}

export function canaryHour(date = new Date()) {
  const { hour, minute } = canaryParts(date);
  return hour + minute / 60;
}

export function sunAt(hour: number, date = new Date()) {
  const { year, month, day, hour: localHour, minute } = canaryParts(date);
  const dayOfYear = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / DAY_IN_MS);
  const offset = Math.round(
    (Date.UTC(year, month - 1, day, localHour, minute) - date.getTime()) / HOUR_IN_MS,
  );
  const declination = ((-23.44 * Math.PI) / 180) * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365);
  const hourAngle = ((hour - offset + LONGITUDE / 15 - 12) * Math.PI) / 12;
  const altitude =
    (Math.asin(
      Math.sin(LATITUDE) * Math.sin(declination) +
        Math.cos(LATITUDE) * Math.cos(declination) * Math.cos(hourAngle),
    ) *
      180) /
    Math.PI;
  const isDay = altitude > SUNSET;
  return {
    altitude,
    swing: clamp(hourAngle / (Math.PI / 2), -1, 1),
    daylight: isDay
      ? lerp(DIMMEST_DAY, 1, smooth(altitude, SUNSET, 9))
      : lerp(0, BRIGHTEST_NIGHT, smooth(altitude, -9, SUNSET)),
    warmth: 1 - smooth(altitude, 3, 32),
    isDay,
  };
}

export function startHour(prefersDark: boolean, date = new Date()) {
  const current = canaryHour(date);
  if (sunAt(current, date).isDay !== prefersDark) return current;
  return prefersDark ? 22 : 11;
}

export function formatHour(hour: number, language: string) {
  const minutes = Math.round(hour * 60) % 1440;
  return (language === 'en' ? englishHour : spanishHour).format(
    new Date(Date.UTC(2000, 0, 1, Math.floor(minutes / 60), minutes % 60)),
  );
}
