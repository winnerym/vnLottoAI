/**
 * 전통복권 6자리(문자열) — miền별 등수별 **끝에서부터** 2~6자리 일치 규칙으로 역대 행 스캔
 */

import type { RegionKey } from './provinceMatch';
import type { TraditionalHistoryScanRow } from './traditionalUserHistoryMatch';

export const SIX_DIGIT_HISTORY_EMPTY_VI =
  'Số này chưa có lịch sử trúng thưởng ở khu vực đã chọn. Chúc bạn may mắn lần sau!';

const PRIZE_TIER_KEYS = [
  'giaiDb',
  'giai1',
  'giai2',
  'giai3',
  'giai4',
  'giai5',
  'giai6',
  'giai7',
  'giai8',
] as const;

export type PrizeTierKey = (typeof PRIZE_TIER_KEYS)[number];

export type SixDigitSuffixMatchHit = {
  drawDate: string;
  kyLabel: string;
  province: string;
  rankKey: PrizeTierKey;
  /** 0 = 최고 등(특등), 숫자 클수록 낮은 등수 */
  rankOrder: number;
  rankLabelKo: string;
  rankLabelVi: string;
  matchedSuffixLen: number;
  /** DB에 금액이 없을 때 안내용 (베트남어) */
  prizeAmountVi: string;
};

const RANK_LABEL_KO: Record<PrizeTierKey, string> = {
  giaiDb: '특등(GĐB)',
  giai1: '1등(Giải nhất)',
  giai2: '2등',
  giai3: '3등',
  giai4: '4등',
  giai5: '5등',
  giai6: '6등',
  giai7: '7등',
  giai8: '8등',
};

const RANK_LABEL_VI: Record<PrizeTierKey, string> = {
  giaiDb: 'Giải Đặc biệt',
  giai1: 'Giải nhất',
  giai2: 'Giải nhì',
  giai3: 'Giải ba',
  giai4: 'Giải tư',
  giai5: 'Giải năm',
  giai6: 'Giải sáu',
  giai7: 'Giải bảy',
  giai8: 'Giải tám',
};

const PRIZE_AMOUNT_VI: Record<PrizeTierKey, string> = {
  giaiDb: 'Mức thưởng Giải Đặc biệt (theo bảng công bố từng kỳ quay)',
  giai1: 'Mức thưởng Giải nhất (theo bảng công bố từng kỳ quay)',
  giai2: 'Mức thưởng Giải nhì',
  giai3: 'Mức thưởng Giải ba',
  giai4: 'Mức thưởng Giải tư',
  giai5: 'Mức thưởng Giải năm',
  giai6: 'Mức thưởng Giải sáu',
  giai7: 'Mức thưởng Giải bảy',
  giai8: 'Mức thưởng Giải tám',
};

/** Nam·Trung: ĐB 6자리. Bắc: ĐB 5자리(같은 키, 다른 자릿수). 나머지 등은 남중 표준에 맞춤. */
function tierSuffixLengths(region: RegionKey): Record<PrizeTierKey, number> {
  const southLike: Record<PrizeTierKey, number> = {
    giaiDb: 6,
    giai1: 5,
    giai2: 5,
    giai3: 5,
    giai4: 5,
    giai5: 4,
    giai6: 4,
    giai7: 3,
    giai8: 2,
  };
  if (region === 'north') {
    return { ...southLike, giaiDb: 5 };
  }
  return southLike;
}

function formatKy(metadata: unknown): string {
  if (!metadata || typeof metadata !== 'object') return '-';
  const rec = metadata as Record<string, unknown>;
  const ky = rec.ky;
  if (typeof ky === 'number' && Number.isFinite(ky)) return String(ky);
  if (typeof ky === 'string' && ky.trim()) return ky.trim();
  return '-';
}

function readPrizeField(prizes: Record<string, unknown>, key: PrizeTierKey): unknown {
  if (key === 'giaiDb') return prizes.giaiDb ?? prizes['giaidb'];
  return prizes[key];
}

/** 당첨 필드 → 화면 표시용 토큰(DB 배열·공백 구분 문자열과 동일) */
export function prizeFieldToDisplayTokens(val: unknown): string[] {
  if (val == null) return [];
  if (Array.isArray(val)) {
    return val.map((x) => String(x ?? '').trim()).filter(Boolean);
  }
  const s = String(val).trim();
  if (!s) return [];
  const parts = s.split(/\s+/).map((v) => v.trim()).filter(Boolean);
  return parts.length ? parts : [s];
}

/** 당첨 필드에서 숫자 덩어리만 추출 (문자열 비교용) */
export function prizeFieldToDigitTokens(val: unknown): string[] {
  const text = Array.isArray(val)
    ? val.map((x) => String(x ?? '')).join(' ')
    : String(val ?? '');
  const nums = text.match(/\d+/g);
  if (!nums) return [];
  const out: string[] = [];
  for (const n of nums) {
    const d = n.replace(/\D/g, '');
    if (d) out.push(d);
  }
  return out;
}

/**
 * 베트남 전통 복권 엄격 매칭 — 당첨 번호의 **실제 자릿수 N**만 사용.
 * `userSix.slice(-N) === winNumber` (padStart·고정 tier L 사용 안 함)
 */
export function strictSuffixDigitMatch(userSix: string, winningDigits: string): boolean {
  const user = userSix.replace(/\D/g, '');
  if (user.length !== 6) return false;
  const win = winningDigits.replace(/\D/g, '');
  const N = win.length;
  if (N < 1 || N > 6) return false;
  return user.slice(-N) === win;
}

/** @deprecated 세 번째 인자(tier L)는 무시됩니다. {@link strictSuffixDigitMatch} 사용 권장 */
export function rightSuffixStringMatch(
  userSix: string,
  winningDigits: string,
  _tierLen?: number,
): boolean {
  return strictSuffixDigitMatch(userSix, winningDigits);
}

/** 한 회차(row)에서 가장 높은 등수만 골라 히트 1건 생성. 없으면 null */
export function bestMatchForRowSixDigit(
  row: TraditionalHistoryScanRow,
  userSix: string,
  region: RegionKey,
): SixDigitSuffixMatchHit | null {
  const prizes =
    row.prizes && typeof row.prizes === 'object' ? (row.prizes as Record<string, unknown>) : {};
  let best: { tier: PrizeTierKey; L: number; order: number } | null = null;

  for (let order = 0; order < PRIZE_TIER_KEYS.length; order++) {
    const tier = PRIZE_TIER_KEYS[order]!;
    const val = readPrizeField(prizes, tier);
    const tokens = prizeFieldToDigitTokens(val);
    for (let ti = 0; ti < tokens.length; ti++) {
      const token = tokens[ti]!;
      if (strictSuffixDigitMatch(userSix, token)) {
        const N = token.replace(/\D/g, '').length;
        if (!best || order < best.order) {
          best = { tier, L: N, order };
        }
        break;
      }
    }
  }

  if (!best) return null;

  return {
    drawDate: row.draw_date,
    kyLabel: formatKy(row.metadata),
    province: String(row.province || '').trim() || '-',
    rankKey: best.tier,
    rankOrder: best.order,
    rankLabelKo: RANK_LABEL_KO[best.tier],
    rankLabelVi: RANK_LABEL_VI[best.tier],
    matchedSuffixLen: best.L,
    prizeAmountVi: PRIZE_AMOUNT_VI[best.tier],
  };
}

export function scanSixDigitSuffixHistory(
  rows: readonly TraditionalHistoryScanRow[],
  userSix: string,
  region: RegionKey,
): { hits: SixDigitSuffixMatchHit[]; bestRankHeadlineKo: string | null } {
  if (userSix.length !== 6) {
    return { hits: [], bestRankHeadlineKo: null };
  }

  const hits: SixDigitSuffixMatchHit[] = [];
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    const hit = bestMatchForRowSixDigit(rows[i]!, userSix, region);
    if (hit) hits.push(hit);
  }

  hits.sort((a, b) => (a.drawDate < b.drawDate ? 1 : a.drawDate > b.drawDate ? -1 : 0));

  let bestRankHeadlineKo: string | null = null;
  if (hits.length) {
    let top = hits[0]!;
    for (let j = 1; j < hits.length; j++) {
      const h = hits[j]!;
      if (h.rankOrder < top.rankOrder) top = h;
    }
    bestRankHeadlineKo = `역대 최고 성적: ${top.rankLabelKo}!`;
  }

  return { hits, bestRankHeadlineKo };
}
