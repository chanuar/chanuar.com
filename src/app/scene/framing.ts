import { clamp } from './sky';

const REFERENCE_HALF_HEIGHT = Math.tan((14 * Math.PI) / 180);
const PORTRAIT_HALF_WIDTH = 2.95;
const PORTRAIT_ASPECT = 0.95;
const SLEEVE_TOP = 0.093;

export const PORTRAIT_DISTANCE = 23.7;

export const isPortrait = (width: number, height: number) => width / height < PORTRAIT_ASPECT;

export function fieldOfView(width: number, height: number) {
  const aspect = width / height;
  const halfHeight = isPortrait(width, height)
    ? PORTRAIT_HALF_WIDTH / (PORTRAIT_DISTANCE * aspect)
    : REFERENCE_HALF_HEIGHT * clamp(1.6 / aspect, 0.86, 1.32);
  return (Math.atan(halfHeight) * 360) / Math.PI;
}

export function dropBelow(contentBottom: number, width: number, height: number) {
  if (!isPortrait(width, height)) return 0;
  return Math.max(0, contentBottom - (height / 2 - SLEEVE_TOP * width));
}
