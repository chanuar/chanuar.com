const HEIGHT = 52;
const PAIRS = 46;

export function barcode(text: string) {
  let seed = [...text].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) % 2147483647, 7);
  const nextWidth = () => {
    seed = (seed * 16807 + 11) % 2147483647;
    return 1 + (seed % 3);
  };
  let x = 0;
  const bars = Array.from({ length: PAIRS }, () => {
    const width = nextWidth();
    const bar = `M${x} 0h${width}v${HEIGHT}h-${width}z`;
    x += width + nextWidth();
    return bar;
  });
  return { path: bars.join(''), viewBox: `0 0 ${x} ${HEIGHT}` };
}
