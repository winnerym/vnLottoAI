import {
  formatLocalIsoYmd,
  normalizeUserOrApiDateToIso,
  parseIsoToLocalDate,
  vnTodayIso,
} from './lotteryDateFormat';

/** 베트남 전통 복권 당첨금 수령 유효기간(추첨일 기준) */
export const TRADITIONAL_PRIZE_CLAIM_VALIDITY_DAYS = 30;

/** 마감 임박 기준(일) — 이하이면 경고(빨간) 배지 */
export const PRIZE_CLAIM_URGENT_WITHIN_DAYS = 7;

export type PrizeClaimDeadlineStatus =
  | { kind: 'active'; daysRemaining: number; deadlineIso: string }
  | { kind: 'expired'; deadlineIso: string };

function calendarDaysBetween(from: Date, to: Date): number {
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

function addCalendarDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * 추첨일로부터 30일 이내 수령 가능 — 마감일 = 추첨일 + 30일(해당일 포함).
 * 오늘(베트남 기준)과 비교해 D-Day·만료 여부를 반환합니다.
 */
export function computeTraditionalPrizeClaimDeadline(
  drawDateInput: string | null | undefined,
  todayIsoInput?: string,
): PrizeClaimDeadlineStatus | null {
  const drawIso = normalizeUserOrApiDateToIso(drawDateInput);
  if (!drawIso) return null;

  const drawDate = parseIsoToLocalDate(drawIso);
  const todayIso = normalizeUserOrApiDateToIso(todayIsoInput) || vnTodayIso();
  const today = parseIsoToLocalDate(todayIso);
  const deadlineDate = addCalendarDays(drawDate, TRADITIONAL_PRIZE_CLAIM_VALIDITY_DAYS);
  const deadlineIso = formatLocalIsoYmd(deadlineDate);
  const daysRemaining = calendarDaysBetween(today, deadlineDate);

  if (daysRemaining < 0) {
    return { kind: 'expired', deadlineIso };
  }
  return { kind: 'active', daysRemaining, deadlineIso };
}

export function isPrizeClaimDeadlineUrgent(daysRemaining: number): boolean {
  return daysRemaining <= PRIZE_CLAIM_URGENT_WITHIN_DAYS;
}
