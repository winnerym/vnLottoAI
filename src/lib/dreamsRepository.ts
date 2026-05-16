import type { DreamLotteryKind, LuckyNumberResponse } from './dreamFortune';
import { inferLotteryKind } from './dreamFortune';
import type { SupabaseClient } from '@supabase/supabase-js';

export type DreamJournalRow = {
  id: string;
  user_id: string;
  dream_content: string;
  interpretation: string | null;
  image_url: string | null;
  created_at: string;
  metadata: Record<string, unknown> | null;
  recommend_mode?: string | null;
  lucky_game_type?: string | null;
  draw_numbers?: number[] | null;
  traditional_six?: string | null;
  dream_summary?: string | null;
  reason_ko?: string | null;
  reason_vi?: string | null;
};

export function getDreamJournalTexts(row: DreamJournalRow): {
  summary: string;
  reasonKo: string;
  reasonVi: string;
} {
  let summary = typeof row.dream_summary === 'string' ? row.dream_summary.trim() : '';
  let reasonKo = typeof row.reason_ko === 'string' ? row.reason_ko.trim() : '';
  let reasonVi = typeof row.reason_vi === 'string' ? row.reason_vi.trim() : '';

  if (row.interpretation && (!summary || !reasonKo || !reasonVi)) {
    try {
      const j = JSON.parse(row.interpretation) as {
        dreamSummary?: string;
        reasonKo?: string;
        reasonVi?: string;
      };
      if (!summary && typeof j.dreamSummary === 'string') summary = j.dreamSummary.trim();
      if (!reasonKo && typeof j.reasonKo === 'string') reasonKo = j.reasonKo.trim();
      if (!reasonVi && typeof j.reasonVi === 'string') reasonVi = j.reasonVi.trim();
    } catch {
      /* ignore */
    }
  }

  if (!summary) {
    const c = (row.dream_content ?? '').trim();
    summary = c || '—';
  }

  return { summary, reasonKo, reasonVi };
}

export type JournalRecommendSnapshot = {
  lotteryKind: DreamLotteryKind;
  modeLabelKo: string;
  modeLabelVi: string;
  gameLabel: string;
  drawNumbers: number[] | null;
  traditionalSix: string | null;
  max3dSets: string[] | null;
};

const KIND_LABELS: Record<DreamLotteryKind, { ko: string; vi: string }> = {
  traditional: { ko: '전통복권', vi: 'Xo so kien thiet' },
  mega645: { ko: 'Mega 6/45', vi: 'Mega 6/45' },
  power655: { ko: 'Power 6/55', vi: 'Power 6/55' },
  max3dpro: { ko: 'Max 3D/Pro', vi: 'Max 3D/Pro' },
  keno: { ko: 'Keno', vi: 'Keno' },
};

function normalizeLotteryKind(v: unknown): DreamLotteryKind {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s === 'traditional' || s === 'mega645' || s === 'power655' || s === 'max3dpro' || s === 'keno') return s;
  return 'mega645';
}

export function getJournalRecommendSnapshot(row: DreamJournalRow): JournalRecommendSnapshot {
  const meta = row.metadata;
  const fromMetaKind = meta?.dreamLotteryKind ?? meta?.lotteryKind;
  let lotteryKind = normalizeLotteryKind(fromMetaKind);

  const rmRaw = (row.recommend_mode ?? (meta?.recommendMode as string | undefined) ?? '').trim();
  const gtRaw = row.lucky_game_type ?? (meta?.luckyGameType as string | undefined);

  let drawNumbers =
    Array.isArray(row.draw_numbers) && row.draw_numbers.length >= 1
      ? [...row.draw_numbers].map((n) => Number(n)).filter((n) => Number.isInteger(n))
      : null;
  let traditionalSix =
    typeof row.traditional_six === 'string' && /^\d{6}$/.test(row.traditional_six)
      ? row.traditional_six
      : null;
  let max3dSets: string[] | null = null;

  if ((!drawNumbers || drawNumbers.length < 6) && !traditionalSix && row.interpretation) {
    try {
      const j = JSON.parse(row.interpretation) as {
        lotteryKind?: string;
        dreamLotteryKind?: string;
        mode?: string;
        numbers?: number[];
        traditionalNumber?: string;
        max3dSets?: string[];
        gameType?: string;
      };
      if (!fromMetaKind && (j.lotteryKind || j.dreamLotteryKind)) {
        lotteryKind = normalizeLotteryKind(j.lotteryKind ?? j.dreamLotteryKind);
      } else if (!fromMetaKind) {
        if (j.mode === 'traditional') lotteryKind = 'traditional';
        else if (Array.isArray(j.numbers) && j.numbers.length === 10) lotteryKind = 'keno';
        else if (Array.isArray(j.max3dSets) && j.max3dSets.length === 3) lotteryKind = 'max3dpro';
        else if (gtRaw === 'power655' || gtRaw === 'power') lotteryKind = 'power655';
        else lotteryKind = 'mega645';
      }
      if (Array.isArray(j.numbers) && j.numbers.length >= 1) {
        const sorted = [...new Set(j.numbers.map(Number).filter((n) => Number.isInteger(n)))].sort(
          (a, b) => a - b,
        );
        if (sorted.length === 6 || sorted.length === 10) drawNumbers = sorted;
      }
      if (typeof j.traditionalNumber === 'string' && /^\d{6}$/.test(j.traditionalNumber)) {
        traditionalSix = j.traditionalNumber;
      }
      if (Array.isArray(j.max3dSets) && j.max3dSets.length === 3) {
        max3dSets = j.max3dSets.map((x) => String(x).trim()).filter((x) => /^\d{3}$/.test(x));
        if (max3dSets.length !== 3) max3dSets = null;
      }
    } catch {
      /* ignore */
    }
  }

  if (!fromMetaKind && rmRaw === 'traditional') lotteryKind = 'traditional';
  if (!fromMetaKind && typeof gtRaw === 'string') {
    if (gtRaw === 'keno') lotteryKind = 'keno';
    else if (gtRaw === 'max3dpro' || gtRaw === 'max3d') lotteryKind = 'max3dpro';
    else if (gtRaw === 'power655') lotteryKind = 'power655';
    else if (gtRaw === 'mega645') lotteryKind = 'mega645';
  }

  const labels = KIND_LABELS[lotteryKind];
  const gameLabel =
    (typeof meta?.gameLabel === 'string' && meta.gameLabel.trim()) || labels.ko;

  const drawOut =
    lotteryKind === 'keno' && drawNumbers && drawNumbers.length === 10
      ? drawNumbers
      : (lotteryKind === 'mega645' || lotteryKind === 'power655') &&
          drawNumbers &&
          drawNumbers.length === 6
        ? drawNumbers
        : null;

  return {
    lotteryKind,
    modeLabelKo: labels.ko,
    modeLabelVi: labels.vi,
    gameLabel,
    drawNumbers: drawOut,
    traditionalSix,
    max3dSets,
  };
}

export function getDreamCardSummary(row: DreamJournalRow, maxLen = 140): string {
  const s = getDreamJournalTexts(row).summary.trim();
  if (!s || s === '—') return '—';
  return s.length > maxLen ? `${s.slice(0, maxLen)}…` : s;
}

export async function fetchDreamJournalForUser(
  client: SupabaseClient,
  userId: string,
): Promise<{ data: DreamJournalRow[]; error: string | null }> {
  const { data, error } = await client
    .from('dreams')
    .select(
      'id, user_id, dream_content, interpretation, image_url, created_at, metadata, recommend_mode, lucky_game_type, draw_numbers, traditional_six, dream_summary, reason_ko, reason_vi',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(120);

  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data ?? []) as DreamJournalRow[], error: null };
}

export async function fetchDreamJournalCount(
  client: SupabaseClient,
  userId: string,
): Promise<{ count: number; error: string | null }> {
  const uid = typeof userId === 'string' ? userId.trim() : '';
  if (!uid) return { count: 0, error: null };
  const { count, error } = await client
    .from('dreams')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', uid);
  if (error) return { count: 0, error: error.message };
  return { count: count ?? 0, error: null };
}

export type SaveDreamResult = { ok: true } | { ok: false; message: string };

export function buildDreamInterpretationText(result: LuckyNumberResponse): string {
  return JSON.stringify(
    {
      dreamSummary: result.dreamSummary,
      reasonKo: result.reasonKo,
      reasonVi: result.reasonVi,
      numbers: result.numbers,
      traditionalNumber: result.traditionalNumber,
      max3dSets: result.max3dSets,
      mode: result.mode,
      lotteryKind: result.lotteryKind ?? inferLotteryKind(result),
      gameType: result.gameType,
      rangeMax: result.rangeMax,
      fortuneSource: result.fortuneSource,
      imagePromptEn: result.imagePromptEn ?? null,
      imageUrl: result.imageUrl ?? null,
      dreamImageImagenModel: result.dreamImageImagenModel ?? null,
      dreamImageError: result.dreamImageError ?? null,
    },
    null,
    0,
  );
}

function kindToDbColumns(kind: DreamLotteryKind): { recommend_mode: string; lucky_game_type: string } {
  if (kind === 'traditional') return { recommend_mode: 'traditional', lucky_game_type: 'mega645' };
  if (kind === 'mega645') return { recommend_mode: 'draw', lucky_game_type: 'mega645' };
  if (kind === 'power655') return { recommend_mode: 'draw', lucky_game_type: 'power655' };
  if (kind === 'keno') return { recommend_mode: 'draw', lucky_game_type: 'keno' };
  if (kind === 'max3dpro') return { recommend_mode: 'draw', lucky_game_type: 'max3dpro' };
  return { recommend_mode: 'draw', lucky_game_type: 'mega645' };
}

export async function insertDreamRecord(
  client: SupabaseClient,
  params: {
    userId: string;
    dreamContent: string;
    result: LuckyNumberResponse;
    lotteryKind: DreamLotteryKind;
  },
): Promise<SaveDreamResult> {
  const { userId, dreamContent, result, lotteryKind } = params;
  const interpretation = buildDreamInterpretationText(result);
  const { recommend_mode, lucky_game_type } = kindToDbColumns(lotteryKind);
  const metadata = {
    dreamLotteryKind: lotteryKind,
    recommendMode: recommend_mode,
    luckyGameType: lucky_game_type,
    fortuneSource: result.fortuneSource ?? null,
    imagePromptEn: result.imagePromptEn ?? null,
    dreamImageImagenModel: result.dreamImageImagenModel ?? null,
    dreamImageError: result.dreamImageError ?? null,
    max3dSets: result.max3dSets ?? null,
  };

  const kind = result.lotteryKind ?? inferLotteryKind(result);

  let drawNumbers: number[] | null = null;
  if (kind === 'mega645' || kind === 'power655') {
    const max = kind === 'power655' ? 55 : 45;
    const drawNums = [
      ...new Set(
        (result.numbers ?? [])
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= max),
      ),
    ].sort((a, b) => a - b);
    drawNumbers = drawNums.length === 6 ? drawNums : null;
  } else if (kind === 'keno') {
    const drawNums = [...new Set((result.numbers ?? []).map((n) => Number(n)))]
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 80)
      .sort((a, b) => a - b);
    drawNumbers = drawNums.length === 10 ? drawNums : null;
  }

  const traditionalSix =
    kind === 'traditional' &&
    typeof result.traditionalNumber === 'string' &&
    /^\d{6}$/.test(result.traditionalNumber)
      ? result.traditionalNumber
      : null;

  const publicImageUrl =
    typeof result.imageUrl === 'string' && result.imageUrl.trim() ? result.imageUrl.trim() : null;

  const { error } = await client.from('dreams').insert({
    user_id: userId,
    dream_content: dreamContent,
    interpretation,
    image_url: publicImageUrl,
    metadata,
    recommend_mode,
    lucky_game_type,
    draw_numbers: drawNumbers,
    traditional_six: traditionalSix,
    dream_summary:
      typeof result.dreamSummary === 'string' && result.dreamSummary.trim() ? result.dreamSummary.trim() : null,
    reason_ko: typeof result.reasonKo === 'string' && result.reasonKo.trim() ? result.reasonKo.trim() : null,
    reason_vi: typeof result.reasonVi === 'string' && result.reasonVi.trim() ? result.reasonVi.trim() : null,
  });

  if (error) {
    return { ok: false, message: error.message || 'Supabase 저장에 실패했습니다.' };
  }
  return { ok: true };
}
