const LONGEST_STEP = 0.05;
const SHORTEST_FRAME_MS = 9.5;

export function whileVisible(
  element: Element,
  onFrame: (now: number, secondsElapsed: number) => void,
  smallestShare = 0,
) {
  let request = 0;
  let previous = 0;

  function frame(now: number) {
    request = requestAnimationFrame(frame);
    if (now - previous < SHORTEST_FRAME_MS) return;
    onFrame(now, Math.min(LONGEST_STEP, Math.max(0, now - previous) / 1000));
    previous = now;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      cancelAnimationFrame(request);
      const latest = entries.at(-1);
      if (!latest?.isIntersecting || latest.intersectionRatio < smallestShare) return;
      previous = performance.now();
      request = requestAnimationFrame(frame);
    },
    { threshold: smallestShare },
  );
  observer.observe(element);

  return () => {
    observer.disconnect();
    cancelAnimationFrame(request);
  };
}
