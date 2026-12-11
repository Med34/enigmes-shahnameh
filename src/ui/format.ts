// Display helpers (French UI).

/** 75_000 → "01:15"; an hour or more → "1:02:03". */
export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const two = (x: number) => String(x).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return (h ? `${h}:` : '') + `${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
