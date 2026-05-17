import type { RegionKey } from './provinceMatch';
import {
  type PrizeTierKey,
  prizeFieldToDisplayTokens,
  rightSuffixStringMatch,
} from './traditionalSixDigitSuffixScan';

const PRIZE_TIER_KEYS: PrizeTierKey[] = [
  'giaiDb',
  'giai1',
  'giai2',
  'giai3',
  'giai4',
  'giai5',
  'giai6',
  'giai7',
  'giai8',
];
import type { TraditionalHistoryScanRow } from './traditionalUserHistoryMatch';

/** 가상·실데이터 공통 — 회차별 당첨 판 */
export type TraditionalDrawRecord = {
  id: string;
  date: string;
  region: string;
  province: string;
  regionKey: RegionKey;
  winningResults: Record<string, string[]>;
};

export type QuickSearchListItem = {
  drawId: string;
  date: string;
  region: string;
  province: string;
  rankLabelKo: string;
  rankLabelVi: string;
};

export type QuickSearchDetailNumber = {
  text: string;
  highlighted: boolean;
};

export type QuickSearchDetailTier = {
  tierKey: PrizeTierKey;
  tierLabelKo: string;
  tierLabelVi: string;
  numbers: QuickSearchDetailNumber[];
};

export type QuickSearchResult = {
  listItems: QuickSearchListItem[];
  drawById: Record<string, TraditionalDrawRecord>;
};

/** 복권결과·바텀시트 등수 열 — G8 … G1, GĐB */
export const PRIZE_SHORT_LABEL: Record<PrizeTierKey, string> = {
  giaiDb: 'GĐB',
  giai1: 'G1',
  giai2: 'G2',
  giai3: 'G3',
  giai4: 'G4',
  giai5: 'G5',
  giai6: 'G6',
  giai7: 'G7',
  giai8: 'G8',
};

const RANK_LABEL_KO: Record<PrizeTierKey, string> = {
  giaiDb: '특등',
  giai1: '1등',
  giai2: '2등',
  giai3: '3등',
  giai4: '4등',
  giai5: '5등',
  giai6: '6등',
  giai7: '7등',
  giai8: '8등',
};

const RANK_LABEL_VI: Record<PrizeTierKey, string> = {
  giaiDb: 'Giải Đặc Biệt',
  giai1: 'Giải Nhất',
  giai2: 'Giải Nhì',
  giai3: 'Giải Ba',
  giai4: 'Giải Tư',
  giai5: 'Giải Nhăm',
  giai6: 'Giải Sáu',
  giai7: 'Giải Bảy',
  giai8: 'Giải Tám',
};

const REGION_LABEL: Record<RegionKey, string> = {
  north: 'Miền Bắc',
  central: 'Miền Trung',
  south: 'Miền Nam',
};

/** DB·크롤러·Mock 등 베트남어 라벨 변형(5등 Năm/Nhăm 등) */
const TIER_VI_ALIASES: Partial<Record<PrizeTierKey, readonly string[]>> = {
  giai5: ['Giải Năm', 'Giải Nhăm'],
  giaiDb: ['Giai Dac Biet', 'Giải ĐB'],
};

/** 회차 레코드에서 등수별 당첨번호 목록(표준·별칭·tierKey 키 모두 조회) */
export function getTierNumbersFromDraw(
  draw: TraditionalDrawRecord,
  tierKey: PrizeTierKey,
): string[] {
  const wr = draw.winningResults;
  const lookupKeys = [tierKey, RANK_LABEL_VI[tierKey], ...(TIER_VI_ALIASES[tierKey] ?? [])];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of lookupKeys) {
    const arr = wr[k];
    if (!arr?.length) continue;
    for (let i = 0; i < arr.length; i++) {
      const t = arr[i]!;
      if (!seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    }
  }
  return out;
}

/** 요청 명세 Mock — 개발·DB 비어 있을 때 폴백 */
export const TRADITIONAL_QUICK_SEARCH_MOCK: TraditionalDrawRecord[] = [
  {
    id: 'mock-2026-05-10-hcm',
    date: '2026-05-10',
    region: 'South',
    province: 'Ho Chi Minh',
    regionKey: 'south',
    winningResults: {
      'Giải Ba': ['23456', '3456'],
      'Giải Tám': ['56'],
    },
  },
  {
    id: 'mock-2026-04-12-hn',
    date: '2026-04-12',
    region: 'North',
    province: 'Ha Noi',
    regionKey: 'north',
    winningResults: {
      'Giải Đặc Biệt': ['123456'],
      'Giải Nhất': ['98765'],
    },
  },
];

function normalizeRegionKey(raw: string): RegionKey {
  const s = raw.trim().toLowerCase();
  if (s === 'north' || s === 'bac' || s.includes('bắc') || s.includes('bac')) return 'north';
  if (s === 'central' || s === 'trung' || s.includes('trung')) return 'central';
  return 'south';
}

function readPrizeField(prizes: Record<string, unknown>, key: PrizeTierKey): unknown {
  if (key === 'giaiDb') return prizes.giaiDb ?? prizes['giaidb'];
  return prizes[key];
}

function matchBestTierStructured(
  userSix: string,
  draw: TraditionalDrawRecord,
): { tier: PrizeTierKey; L: number; order: number } | null {
  let best: { tier: PrizeTierKey; L: number; order: number } | null = null;
  for (let order = 0; order < PRIZE_TIER_KEYS.length; order++) {
    const tier = PRIZE_TIER_KEYS[order]!;
    const nums = getTierNumbersFromDraw(draw, tier);
    for (let i = 0; i < nums.length; i++) {
      const raw = nums[i]!;
      if (rightSuffixStringMatch(userSix, raw)) {
        const N = String(raw).replace(/\D/g, '').length;
        if (!best || order < best.order) best = { tier, L: N, order };
        break;
      }
    }
  }
  return best;
}

/**
 * 전체 회차 배열에서 사용자 6자리와 당첨 번호 실제 자릿수(N) 끝자리 일치로 매칭된 날짜 목록 추출.
 */
export function searchSixDigitInDrawHistory(
  userDigits: string,
  draws: readonly TraditionalDrawRecord[],
  filterRegion?: RegionKey,
): QuickSearchResult {
  const userSix = userDigits.replace(/\D/g, '').slice(-6);
  if (userSix.length !== 6) {
    return { listItems: [], drawById: {} };
  }

  const listItems: QuickSearchListItem[] = [];
  const drawById: Record<string, TraditionalDrawRecord> = {};

  for (const draw of draws) {
    if (filterRegion && draw.regionKey !== filterRegion) continue;
    const best = matchBestTierStructured(userSix, draw);
    if (!best) continue;

    drawById[draw.id] = draw;
    listItems.push({
      drawId: draw.id,
      date: draw.date,
      region: draw.region,
      province: draw.province,
      rankLabelKo: RANK_LABEL_KO[best.tier],
      rankLabelVi: RANK_LABEL_VI[best.tier],
    });
  }

  listItems.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return { listItems, drawById };
}

/** 상세 테이블 — 8등→특등 전체 등수 표시(복권결과 화면과 동일), 일치 번호 하이라이트 */
export function buildQuickSearchDetailTiers(
  draw: TraditionalDrawRecord,
  userDigits: string,
): QuickSearchDetailTier[] {
  const userSix = userDigits.replace(/\D/g, '').slice(-6);
  const out: QuickSearchDetailTier[] = [];

  for (let i = PRIZE_TIER_KEYS.length - 1; i >= 0; i--) {
    const tierKey = PRIZE_TIER_KEYS[i]!;
    const nums = getTierNumbersFromDraw(draw, tierKey);
    const vi = RANK_LABEL_VI[tierKey];
    out.push({
      tierKey,
      tierLabelKo: RANK_LABEL_KO[tierKey],
      tierLabelVi: vi,
      numbers: nums.length
        ? nums.map((raw) => ({
            text: raw,
            highlighted: userSix.length === 6 && rightSuffixStringMatch(userSix, raw),
          }))
        : [{ text: '-', highlighted: false }],
    });
  }
  return out;
}

export function rowsToDrawRecords(rows: readonly TraditionalHistoryScanRow[]): TraditionalDrawRecord[] {
  const out: TraditionalDrawRecord[] = [];
  for (const row of rows) {
    const prizes =
      row.prizes && typeof row.prizes === 'object' ? (row.prizes as Record<string, unknown>) : {};
    const regionKey = normalizeRegionKey(String(row.region_key ?? 'south'));
    const winningResults: Record<string, string[]> = {};
    for (const tierKey of PRIZE_TIER_KEYS) {
      const tokens = prizeFieldToDisplayTokens(readPrizeField(prizes, tierKey));
      if (tokens.length) winningResults[RANK_LABEL_VI[tierKey]] = tokens;
    }
    const province = String(row.province || '').trim() || '-';
    out.push({
      id: `${row.draw_date}|${province}|${row.region_key}`,
      date: row.draw_date,
      region: REGION_LABEL[regionKey],
      province,
      regionKey,
      winningResults,
    });
  }
  return out;
}
