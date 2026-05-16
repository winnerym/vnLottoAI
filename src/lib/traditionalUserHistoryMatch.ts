/**
 * 전통복권(XSKT) — (1) 끝 두 자리 여러 개 모드 (2) 특등 GĐB 6자리 완전 일치 모드
 */

/**
 * 번호대조(6자리) 입력: 공백·대시·쉼표 등 비숫자 제거 후 최대 6자리 문자열만 유지.
 * 앞자리 0 보존(Number/parseInt 미사용).
 */
export function sanitizeTraditionalHistorySixInput(raw: string): string {
  return String(raw ?? '').replace(/\D/g, '').slice(0, 6);
}

export type TraditionalHistoryScanRow = {
  draw_date: string;
  region_key: string;
  province: string;
  prizes: Record<string, unknown>;
  metadata?: unknown;
};

export type TraditionalHistoryHit = {
  drawDate: string;
  kyLabel: string;
  province: string;
  matchCount: number;
  prizeBreakdownKo: string;
};

const PRIZE_KEYS_TRAD = [
  'giai8',
  'giai7',
  'giai6',
  'giai5',
  'giai4',
  'giai3',
  'giai2',
  'giai1',
  'giaiDb',
] as const;

const PRIZE_TAG: Record<(typeof PRIZE_KEYS_TRAD)[number], string> = {
  giai8: 'G8',
  giai7: 'G7',
  giai6: 'G6',
  giai5: 'G5',
  giai4: 'G4',
  giai3: 'G3',
  giai2: 'G2',
  giai1: 'G1',
  giaiDb: 'GĐB',
};

function formatKy(metadata: unknown): string {
  if (!metadata || typeof metadata !== 'object') return '-';
  const rec = metadata as Record<string, unknown>;
  const ky = rec.ky;
  if (typeof ky === 'number' && Number.isFinite(ky)) return String(ky);
  if (typeof ky === 'string' && ky.trim()) return ky.trim();
  return '-';
}

function tailsFromPrizeValue(val: unknown): Set<string> {
  const set = new Set<string>();
  const text = Array.isArray(val)
    ? val.map((x) => String(x ?? '')).join(' ')
    : String(val ?? '');
  const nums = text.match(/\d+/g);
  if (!nums) return set;
  for (const n of nums) {
    if (n.length >= 2) set.add(n.slice(-2));
    else set.add(`0${n}`.slice(-2));
  }
  return set;
}

export function collectAllPrizeTails2(prizes: Record<string, unknown>): Set<string> {
  const all = new Set<string>();
  for (const k of PRIZE_KEYS_TRAD) {
    const s = tailsFromPrizeValue(prizes[k]);
    for (const t of s) all.add(t);
  }
  return all;
}

export function countUserTailMatchesInDraw(userTails: readonly string[], drawTails: Set<string>): number {
  let c = 0;
  for (let i = 0; i < userTails.length; i++) {
    if (drawTails.has(userTails[i]!)) c++;
  }
  return c;
}

function normalizeTwoDigitTokenFromDigits(d: string): string {
  const tail = d.length >= 2 ? d.slice(-2) : `0${d}`.slice(-2);
  const v = parseInt(tail, 10);
  if (!Number.isFinite(v) || v < 0 || v > 99) return '';
  return v < 10 ? `0${v}` : String(v);
}

function buildPrizeBreakdownKo(userTails: readonly string[], prizes: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const k of PRIZE_KEYS_TRAD) {
    const tier = tailsFromPrizeValue(prizes[k]);
    let hit = 0;
    for (let i = 0; i < userTails.length; i++) {
      if (tier.has(userTails[i]!)) hit++;
    }
    if (hit > 0) parts.push(`${PRIZE_TAG[k]} ${hit}개`);
  }
  return parts.join(' · ');
}

/** GĐB 원본에서 나온 숫자 덩어리(6자리 비교용) */
function gdbDigitChunks(val: unknown): string[] {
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
  const joined = text.replace(/\D/g, '');
  if (joined && !out.includes(joined)) out.push(joined);
  return out;
}

/** 특등(giaiDb)에 입력 6자리와 동일한 당첨 번호가 있는지 */
export function rowMatchesGdbSixDigits(prizes: Record<string, unknown>, sixDigits: string): boolean {
  const val = prizes.giaiDb ?? (prizes as Record<string, unknown>)['giaidb'];
  const chunks = gdbDigitChunks(val);
  for (const d of chunks) {
    if (d === sixDigits) return true;
    if (d.length >= 6 && d.slice(-6) === sixDigits) return true;
  }
  return false;
}

export type ParsedTraditionalHistoryInput =
  | { ok: true; variant: 'tails'; userTails: string[]; minMatches: number }
  | { ok: true; variant: 'gdbSix'; digits6: string }
  | { ok: false; message: string };

/**
 * - **숫자 6자리 한 덩어리** (공백·쉼표로 나뉘지 않은 하나의 6자리): GĐB(특등) **6자리 완전 일치** 검색
 * - **구분자로 6개**: 각 토큰 끝 두 자리(00~99), 서로 달라야 함 → 당첨표 끝자리 집합과 **3개 이상** 일치
 */
export function parseTraditionalHistoryInput(raw: string): ParsedTraditionalHistoryInput {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, message: '번호를 입력해 주세요.' };

  const parts = trimmed.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean);

  if (parts.length === 6) {
    const tokens: string[] = [];
    for (const p of parts) {
      const d = p.replace(/\D/g, '');
      if (!d) return { ok: false, message: '각 항목에는 숫자만 넣을 수 있어요.' };
      const tok = normalizeTwoDigitTokenFromDigits(d);
      if (!tok) return { ok: false, message: '각 번호는 00~99(끝 두 자리)로 해석됩니다.' };
      tokens.push(tok);
    }
    if (new Set(tokens).size !== tokens.length) {
      return { ok: false, message: '6개 번호는 서로 달라야 합니다.' };
    }
    return { ok: true, variant: 'tails', userTails: tokens, minMatches: 3 };
  }

  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length === 6 && parts.length <= 1) {
    return { ok: true, variant: 'gdbSix', digits6: digitsOnly };
  }

  if (digitsOnly.length === 6 && parts.length > 1) {
    const joinedParts = parts.map((p) => p.replace(/\D/g, '')).join('');
    if (joinedParts === digitsOnly) {
      return { ok: true, variant: 'gdbSix', digits6: digitsOnly };
    }
  }

  if (digitsOnly.length > 0 && digitsOnly.length < 6) {
    return {
      ok: false,
      message: '특등 6자리를 한 줄로 입력하거나, 끝 두 자리 6개를 공백·쉼표로 구분해 주세요.',
    };
  }

  return {
    ok: false,
    message: '특등 6자리를 한 줄로 입력하거나, 끝 두 자리 6개를 공백·쉼표로 구분해 주세요.',
  };
}

export function scanTraditionalUserHistory(
  rows: readonly TraditionalHistoryScanRow[],
  parsed: ParsedTraditionalHistoryInput,
): TraditionalHistoryHit[] {
  if (!parsed.ok) return [];

  const n = rows.length;
  const hits: TraditionalHistoryHit[] = [];

  if (parsed.variant === 'gdbSix') {
    const six = parsed.digits6;
    for (let i = 0; i < n; i++) {
      const row = rows[i];
      const prizes =
        row.prizes && typeof row.prizes === 'object' ? (row.prizes as Record<string, unknown>) : {};
      if (!rowMatchesGdbSixDigits(prizes, six)) continue;
      hits.push({
        drawDate: row.draw_date,
        kyLabel: formatKy(row.metadata),
        province: String(row.province || '').trim() || '-',
        matchCount: 1,
        prizeBreakdownKo: `GĐB 6자리 일치 (${six})`,
      });
    }
    hits.sort((a, b) => (a.drawDate < b.drawDate ? 1 : a.drawDate > b.drawDate ? -1 : 0));
    return hits;
  }

  const { userTails, minMatches } = parsed;
  for (let i = 0; i < n; i++) {
    const row = rows[i];
    const prizes =
      row.prizes && typeof row.prizes === 'object' ? (row.prizes as Record<string, unknown>) : {};
    const drawTails = collectAllPrizeTails2(prizes);
    const matchCount = countUserTailMatchesInDraw(userTails, drawTails);
    if (matchCount < minMatches) continue;
    const prizeBreakdownKo = buildPrizeBreakdownKo(userTails, prizes);
    hits.push({
      drawDate: row.draw_date,
      kyLabel: formatKy(row.metadata),
      province: String(row.province || '').trim() || '-',
      matchCount,
      prizeBreakdownKo: prizeBreakdownKo || `당첨표 끝자리 2자리 ${matchCount}개 일치`,
    });
  }
  hits.sort((a, b) => (a.drawDate < b.drawDate ? 1 : a.drawDate > b.drawDate ? -1 : 0));
  return hits;
}
