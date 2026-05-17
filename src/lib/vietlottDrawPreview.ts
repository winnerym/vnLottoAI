import { supabase } from './supabase';
import { normalizeUserOrApiDateToIso } from './lotteryDateFormat';
import type { VietlottGameKey, VietlottSearchMode } from './vietlottSearchConfig';

export type VietlottPreviewBall = {
  key: string;
  display: string;
  numeric: number | null;
};

export type VietlottDrawPreview = {
  id: number;
  game: VietlottGameKey;
  ky: string;
  drawDateIso: string;
  /** mega / power / keno */
  mainBalls: VietlottPreviewBall[];
  bonusBall: VietlottPreviewBall | null;
  /** max3d — 특등 6자리 셀 */
  max3dCells: string[];
  kenoBig: string;
  kenoSmall: string;
};

type RawRow = {
  id: number;
  draw_date: string;
  result_type: string;
  draw_numbers: string[];
  draw_number_sets?: unknown;
  metadata?: unknown;
};

function kyFromMetadata(metadata: unknown): string {
  if (!metadata || typeof metadata !== 'object') return '';
  const ky = (metadata as Record<string, unknown>).ky;
  if (typeof ky === 'number' && Number.isFinite(ky)) return String(ky);
  if (typeof ky === 'string') return ky.trim();
  return '';
}

function getPrimaryDrawNumbers(row: RawRow): string[] {
  const sets = row.draw_number_sets;
  if (Array.isArray(sets) && sets.length > 0) {
    const first = sets[0];
    if (Array.isArray(first) && first.every((x) => typeof x === 'string')) return first as string[];
  }
  return row.draw_numbers ?? [];
}

function padBallDisplay(raw: string): string {
  const d = raw.replace(/\D/g, '');
  if (!d) return '--';
  return d.padStart(2, '0').slice(-2);
}

function toBall(raw: string, key: string): VietlottPreviewBall {
  const d = raw.replace(/\D/g, '');
  const n = d ? parseInt(d, 10) : NaN;
  return {
    key,
    display: padBallDisplay(raw),
    numeric: Number.isFinite(n) ? n : null,
  };
}

function parseMegaPower(row: RawRow): { main: VietlottPreviewBall[]; bonus: VietlottPreviewBall | null } {
  const seq = getPrimaryDrawNumbers(row).map((x) => String(x).trim()).filter(Boolean);
  if (row.result_type !== 'power655') {
    const main = seq.slice(0, 6).map((n, i) => toBall(n, `m-${i}`));
    while (main.length < 6) main.push(toBall('--', `m-${main.length}`));
    return { main, bonus: null };
  }
  const rec = row.metadata && typeof row.metadata === 'object' ? (row.metadata as Record<string, unknown>) : null;
  const metaMain =
    rec && Array.isArray(rec.main_numbers)
      ? rec.main_numbers.map((x) => String(x ?? '').trim()).filter(Boolean)
      : [];
  const metaBonus = rec && typeof rec.bonus_number === 'string' ? rec.bonus_number.trim() : '';
  const baseMain = metaMain.length >= 6 ? metaMain.slice(0, 6) : seq.slice(0, 6);
  const seqBonus = seq.length > baseMain.length ? seq[baseMain.length] : '';
  const bonusRaw = seqBonus || metaBonus;
  const main = baseMain.map((n, i) => toBall(n, `m-${i}`));
  while (main.length < 6) main.push(toBall('--', `m-${main.length}`));
  const bonus = bonusRaw ? toBall(bonusRaw, 'bonus') : null;
  return { main, bonus };
}

function parseMax3DCells(row: RawRow): string[] {
  const normalizeTriple = (raw: string): string => {
    const d = String(raw ?? '').replace(/\D/g, '');
    if (!d) return '000';
    return d.padStart(3, '0').slice(-3);
  };
  const rec = row.metadata && typeof row.metadata === 'object' ? (row.metadata as Record<string, unknown>) : null;
  const rank = rec && typeof rec.rank_numbers === 'object' ? (rec.rank_numbers as Record<string, unknown>) : null;
  const special =
    rank && Array.isArray(rank.special)
      ? rank.special.map((x) => String(x ?? '').replace(/\D/g, '').trim()).filter(Boolean)
      : [];
  if (special.length >= 2) {
    const a = normalizeTriple(special[0]!);
    const b = normalizeTriple(special[1]!);
    return [...a.split(''), ...b.split('')];
  }
  if (special.length === 1) {
    return special[0]!.replace(/\D/g, '').padStart(6, '0').slice(-6).split('');
  }
  const seq = getPrimaryDrawNumbers(row)
    .map((x) => String(x ?? '').replace(/\D/g, '').trim())
    .filter(Boolean);
  if (seq.length >= 2) {
    return [...normalizeTriple(seq[0]!).split(''), ...normalizeTriple(seq[1]!).split('')];
  }
  if (seq.length === 1) {
    return seq[0]!.replace(/\D/g, '').padStart(6, '0').slice(-6).split('');
  }
  return ['-', '-', '-', '-', '-', '-'];
}

function parseKeno(row: RawRow): VietlottPreviewBall[] {
  const rec = row.metadata && typeof row.metadata === 'object' ? (row.metadata as Record<string, unknown>) : null;
  const bs = rec && typeof rec.big_small === 'object' ? (rec.big_small as Record<string, unknown>) : null;
  const nums = getPrimaryDrawNumbers(row)
    .map((x) => String(x ?? '').replace(/[^\d]/g, '').trim())
    .filter(Boolean)
    .slice(0, 20);
  return nums.map((n, i) => toBall(n, `k-${i}`));
}

function rowToPreview(row: RawRow, game: VietlottGameKey): VietlottDrawPreview {
  const ky = kyFromMetadata(row.metadata);
  const drawDateIso = normalizeUserOrApiDateToIso(row.draw_date) || row.draw_date;
  if (game === 'max3d' || game === 'max3dpro') {
    return {
      id: row.id,
      game,
      ky,
      drawDateIso,
      mainBalls: [],
      bonusBall: null,
      max3dCells: parseMax3DCells(row),
      kenoBig: '',
      kenoSmall: '',
    };
  }
  if (game === 'keno') {
    const rec = row.metadata && typeof row.metadata === 'object' ? (row.metadata as Record<string, unknown>) : null;
    const bs = rec && typeof rec.big_small === 'object' ? (rec.big_small as Record<string, unknown>) : null;
    return {
      id: row.id,
      game,
      ky,
      drawDateIso,
      mainBalls: parseKeno(row),
      bonusBall: null,
      max3dCells: [],
      kenoBig: bs && typeof bs.big !== 'undefined' ? String(bs.big).trim() : '',
      kenoSmall: bs && typeof bs.small !== 'undefined' ? String(bs.small).trim() : '',
    };
  }
  const { main, bonus } = parseMegaPower(row);
  return {
    id: row.id,
    game,
    ky,
    drawDateIso,
    mainBalls: main,
    bonusBall: bonus,
    max3dCells: [],
    kenoBig: '',
    kenoSmall: '',
  };
}

export type VietlottPreviewFetchResult =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; preview: VietlottDrawPreview }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

export async function fetchVietlottDrawPreview(
  game: VietlottGameKey,
  searchMode: VietlottSearchMode,
  drawKy: string,
  drawDateIso: string,
): Promise<VietlottPreviewFetchResult> {
  let q = supabase
    .from('lottery_results')
    .select('id, draw_date, result_type, draw_numbers, draw_number_sets, metadata')
    .eq('result_type', game)
    .eq('region_key', '')
    .eq('province', '');

  if (searchMode === 'date' && drawDateIso) {
    const iso = normalizeUserOrApiDateToIso(drawDateIso);
    if (iso) q = q.eq('draw_date', iso);
  }

  const { data, error } = await q.order('draw_date', { ascending: false }).limit(searchMode === 'draw' ? 100 : 8);

  if (error) return { status: 'error', message: error.message };

  let rows = (data ?? []) as RawRow[];

  if (searchMode === 'draw') {
    const want = drawKy.trim();
    if (!want) return { status: 'idle' };
    rows = rows.filter((r) => kyFromMetadata(r.metadata) === want);
  } else {
    const iso = normalizeUserOrApiDateToIso(drawDateIso);
    if (!iso) return { status: 'idle' };
  }

  const row = rows[0];
  if (!row) return { status: 'not_found' };

  return { status: 'found', preview: rowToPreview(row, game) };
}

export type PreviewHighlightState = {
  mainKeys: Set<string>;
  bonusHit: boolean;
  max3dCellIndices: Set<number>;
};

export function computePreviewHighlights(
  preview: VietlottDrawPreview,
  selected: Set<number>,
  digits: string,
): PreviewHighlightState {
  const mainKeys = new Set<string>();
  let bonusHit = false;

  if (preview.game === 'max3d' || preview.game === 'max3dpro') {
    const d = digits.replace(/\D/g, '');
    const indices = new Set<number>();
    const six = preview.max3dCells.join('');
    if (d.length === 3) {
      for (let start = 0; start <= 3; start++) {
        if (six.slice(start, start + 3) === d) {
          for (let i = start; i < start + 3; i++) indices.add(i);
        }
      }
    } else if (d.length > 0) {
      preview.max3dCells.forEach((ch, i) => {
        if (d.includes(ch)) indices.add(i);
      });
    }
    return { mainKeys, bonusHit, max3dCellIndices: indices };
  }

  for (const ball of preview.mainBalls) {
    if (ball.numeric != null && selected.has(ball.numeric)) {
      mainKeys.add(ball.key);
    }
  }
  if (preview.bonusBall?.numeric != null && selected.has(preview.bonusBall.numeric)) {
    bonusHit = true;
  }

  return { mainKeys, bonusHit, max3dCellIndices: new Set() };
}
