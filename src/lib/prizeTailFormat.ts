export type PrizeDisplayMode = 'full' | 'lo2' | 'lo3';

function toDisplayString(v: unknown): string {
  if (Array.isArray(v)) return v.map((x) => String(x)).join(' ');
  if (v == null) return '';
  return String(v);
}

function tailDigits(text: string, n: number): string {
  const nums = text.match(/\d+/g);
  if (!nums) return text;
  return nums
    .map((token) => token.slice(-n).padStart(Math.min(n, token.length), '0'))
    .join(' ');
}

export function formatPrizeValueWithMode(value: unknown, mode: PrizeDisplayMode): string {
  const text = toDisplayString(value).trim();
  if (!text) return '-';
  if (mode === 'full') return text;
  if (mode === 'lo2') return tailDigits(text, 2);
  return tailDigits(text, 3);
}

export function formatBallWithMode(value: unknown, mode: PrizeDisplayMode): string {
  const text = String(value ?? '').trim();
  if (!text) return '--';
  if (mode === 'full') return text;
  if (mode === 'lo2') return text.slice(-2);
  return text.slice(-3);
}

