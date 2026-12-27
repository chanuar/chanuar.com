const LONGEST_STEP = 0.05;

export function whileVisible(
  element: Element,
  onFrame: (now: number, secondsElapsed: number) => void,
) {
  let request = 0;
  let previous = 0;

  function frame(now: number) {
    request = requestAnimationFrame(frame);
    onFrame(now, Math.min(LONGEST_STEP, Math.max(0, now - previous) / 1000));
    previous = now;
  }

  const observer = new IntersectionObserver((entries) => {
    cancelAnimationFrame(request);
    if (!entries.at(-1)?.isIntersecting) return;
    previous = performance.now();
    request = requestAnimationFrame(frame);
  });
  observer.observe(element);

  return () => {
    observer.disconnect();
    cancelAnimationFrame(request);
  };
}
