import { supabase } from './supabase';
import { normalizeUserOrApiDateToIso } from './lotteryDateFormat';
import type { VietlottSearchPayload } from './vietlottSearchConfig';

export type VietlottDrawHit = {
  id: number;
  draw_date: string;
  result_type: string;
  draw_numbers: string[];
  metadata?: unknown;
  matchedCount: number;
  matchSummary: string;
};

function kyFromMetadata(metadata: unknown): string {
  if (!metadata || typeof metadata !== 'object') return '';
  const ky = (metadata as Record<string, unknown>).ky;
  if (typeof ky === 'number' && Number.isFinite(ky)) return String(ky);
  if (typeof ky === 'string') return ky.trim();
  return '';
}

function normalizeNums(nums: string[]): string[] {
  return nums.map((x) => String(x).replace(/\D/g, '')).filter(Boolean);
}

function countLottoMatches(drawNums: string[], picked: number[]): number {
  const set = new Set(picked.map(String));
  let c = 0;
  for (const raw of drawNums) {
    const d = raw.replace(/\D/g, '');
    if (!d) continue;
    const n = parseInt(d, 10);
    if (set.has(String(n))) c++;
  }
  return c;
}

function countMax3DMatches(drawNums: string[], digits: string): number {
  const d = digits.replace(/\D/g, '');
  if (d.length !== 3) return 0;
  let best = 0;
  for (const raw of drawNums) {
    const t = raw.replace(/\D/g, '');
    if (t === d) return 3;
    if (t.length >= 3 && t.slice(-3) === d) best = Math.max(best, 3);
    else if (t.endsWith(d.slice(-2))) best = Math.max(best, 2);
    else if (t.endsWith(d.slice(-1))) best = Math.max(best, 1);
  }
  return best;
}

/** 회차·날짜·선택 번호로 단일 추첨 결과 조회 및 일치 요약 */
export async function fetchVietlottSearchHit(
  payload: VietlottSearchPayload,
): Promise<{ row: VietlottDrawHit | null; error: string }> {
  let q = supabase
    .from('lottery_results')
    .select('id, draw_date, result_type, draw_numbers, draw_number_sets, metadata')
    .eq('result_type', payload.game)
    .eq('region_key', '')
    .eq('province', '');

  if (payload.searchMode === 'date' && payload.drawDateIso) {
    const iso = normalizeUserOrApiDateToIso(payload.drawDateIso);
    if (iso) q = q.eq('draw_date', iso);
  }

  const { data, error } = await q.order('draw_date', { ascending: false }).limit(payload.searchMode === 'draw' ? 80 : 5);

  if (error) return { row: null, error: error.message };

  let rows = (data ?? []) as Array<{
    id: number;
    draw_date: string;
    result_type: string;
    draw_numbers: string[];
    draw_number_sets?: unknown;
    metadata?: unknown;
  }>;

  if (payload.searchMode === 'draw' && payload.drawKy) {
    const want = payload.drawKy.trim();
    rows = rows.filter((r) => kyFromMetadata(r.metadata) === want);
  }

  const row = rows[0];
  if (!row) {
    return { row: null, error: '' };
  }

  const drawNums = normalizeNums(row.draw_numbers ?? []);
  let matchedCount = 0;
  let matchSummary = '';

  if (payload.game === 'max3d' || payload.game === 'max3dpro') {
    matchedCount = countMax3DMatches(drawNums, payload.digits);
    matchSummary =
      matchedCount >= 3
        ? `3자리 일치 (${payload.digits})`
        : matchedCount > 0
          ? `부분 일치 ${matchedCount}자리`
          : '일치 없음';
  } else if (payload.game === 'keno') {
    matchedCount = countLottoMatches(drawNums, payload.selectedNumbers);
    matchSummary = `${matchedCount}/${payload.selectedNumbers.length}개 번호 일치`;
  } else {
    matchedCount = countLottoMatches(drawNums, payload.selectedNumbers);
    const need = 6;
    matchSummary =
      matchedCount >= need
        ? '6개 번호 일치'
        : `${matchedCount}/${need}개 메인 번호 일치`;
  }

  return {
    row: {
      id: row.id,
      draw_date: normalizeUserOrApiDateToIso(row.draw_date) || row.draw_date,
      result_type: row.result_type,
      draw_numbers: row.draw_numbers ?? [],
      metadata: row.metadata,
      matchedCount,
      matchSummary,
    },
    error: '',
  };
}
