const LOWEST_QUALITY = 0.6;
const SLOW_FRAME_MS = 40;
const VERY_SLOW_FRAME_MS = 55;

export const STILL = 0;

export function nextQuality(quality: number, averageFrameMs: number) {
  if (averageFrameMs < SLOW_FRAME_MS) return quality;
  if (quality > LOWEST_QUALITY) return Math.max(LOWEST_QUALITY, quality * 0.75);
  return averageFrameMs > VERY_SLOW_FRAME_MS ? STILL : quality;
}
