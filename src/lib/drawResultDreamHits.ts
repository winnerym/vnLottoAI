/**
 * 꿈해몽 행운 번호와 추첨 번호 표시 문자열(display) 매칭 — 히스토리 그리드 하이라이트용.
 */
type LuckyLike = {
  numbers?: unknown;
  lucky_numbers?: unknown;
  balls?: unknown;
} | null | undefined;

function collectNumberStrings(value: unknown, out: Set<string>) {
  if (value == null) return;
  if (Array.isArray(value)) {
    for (const v of value) collectNumberStrings(v, out);
    return;
  }
  const raw = String(value).trim();
  if (!raw) return;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return;
  out.add(digits);
  if (digits.length >= 2) out.add(digits.slice(-2));
  if (digits.length >= 2) out.add(digits.padStart(2, '0').slice(-2));
}

export function buildDreamHitNumberSet(
  luckyResult: LuckyLike,
  _resultType: string,
): Set<string> {
  const out = new Set<string>();
  if (!luckyResult || typeof luckyResult !== 'object') return out;
  const rec = luckyResult as Record<string, unknown>;
  collectNumberStrings(rec.numbers, out);
  collectNumberStrings(rec.lucky_numbers, out);
  collectNumberStrings(rec.balls, out);
  return out;
}

export function isDreamHitDisplay(display: string, dreamHitSet: Set<string>): boolean {
  if (!dreamHitSet.size) return false;
  const digits = display.replace(/\D/g, '');
  if (!digits) return false;
  if (dreamHitSet.has(digits)) return true;
  const tail2 = digits.length >= 2 ? digits.slice(-2) : digits.padStart(2, '0');
  if (dreamHitSet.has(tail2)) return true;
  const pad2 = digits.padStart(2, '0').slice(-2);
  return dreamHitSet.has(pad2);
}
