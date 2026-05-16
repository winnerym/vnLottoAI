import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';

export type DreamLotteryKind = 'traditional' | 'mega645' | 'power655' | 'keno' | 'max3dpro';

export type DreamLotteryOptionRow = {
  kind: DreamLotteryKind;
  labelKo: string;
  labelVi: string;
  hint: string;
};

export type LuckyNumberResponse = {
  lotteryKind?: DreamLotteryKind;
  numbers?: number[];
  traditionalNumber?: string;
  max3dSets?: string[];
  dreamSummary?: string;
  reasonKo?: string;
  reasonVi?: string;
  mode?: string;
  gameType?: string;
  rangeMax?: number;
  fortuneSource?: string;
  imagePromptEn?: string | null;
  imageUrl?: string | null;
  dreamImageImagenModel?: string | null;
  dreamImageError?: string | null;
};

export const DREAM_LOTTERY_OPTIONS: DreamLotteryOptionRow[] = [
  {
    kind: 'traditional',
    labelKo: '전통 복권',
    labelVi: 'Xo so kien thiet',
    hint: '6자리 숫자열',
  },
  {
    kind: 'mega645',
    labelKo: 'Mega 6/45',
    labelVi: 'Mega 6/45',
    hint: '1–45 중 6수',
  },
  {
    kind: 'power655',
    labelKo: 'Power 6/55',
    labelVi: 'Power 6/55',
    hint: '1–55 중 6수',
  },
  {
    kind: 'keno',
    labelKo: 'Keno',
    labelVi: 'Keno',
    hint: '1–80 중 10수',
  },
  {
    kind: 'max3dpro',
    labelKo: 'Max 3D / Pro',
    labelVi: 'Max 3D Pro',
    hint: '세 덩어리 000–999',
  },
];

const SUBSCRIPTION_LABEL_TO_KIND: Partial<Record<string, DreamLotteryKind>> = {
  'Mega 6/45': 'mega645',
  'Power 6/55': 'power655',
  Keno: 'keno',
  'Max 3D': 'max3dpro',
  'Max 3D Pro': 'max3dpro',
};

export function dreamKindsForFortuneScreen(selectedLotteries: string[]): DreamLotteryKind[] {
  const kinds: DreamLotteryKind[] = ['traditional'];
  for (const lab of selectedLotteries) {
    const k = SUBSCRIPTION_LABEL_TO_KIND[lab];
    if (k && !kinds.includes(k)) kinds.push(k);
  }
  return kinds;
}

export function dreamLotteryOptionsForFortuneScreen(selectedLotteries: string[]): DreamLotteryOptionRow[] {
  const allowed = new Set(dreamKindsForFortuneScreen(selectedLotteries));
  return DREAM_LOTTERY_OPTIONS.filter((o) => allowed.has(o.kind));
}

export function inferLotteryKind(result: LuckyNumberResponse): DreamLotteryKind {
  const k = result.lotteryKind;
  if (k === 'traditional' || k === 'mega645' || k === 'power655' || k === 'keno' || k === 'max3dpro') return k;
  if (typeof result.traditionalNumber === 'string' && /^\d{6}$/.test(result.traditionalNumber)) return 'traditional';
  if (Array.isArray(result.max3dSets) && result.max3dSets.length >= 3) return 'max3dpro';
  if (Array.isArray(result.numbers) && result.numbers.length >= 10) return 'keno';
  if (result.rangeMax === 55) return 'power655';
  return 'mega645';
}

export function dreamRevealTotal(result: LuckyNumberResponse): number {
  const kind = result.lotteryKind ?? inferLotteryKind(result);
  if (kind === 'traditional') return 6;
  if (kind === 'max3dpro') return 3;
  if (kind === 'keno') return 10;
  return 6;
}

/** 꿈 일지·상세 등 — 인덱스별 구분 색 */
export const LUCKY_BALL_COLORS = [
  { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' },
  { bg: '#dbeafe', border: '#3b82f6', text: '#1e3a8a' },
  { bg: '#dcfce7', border: '#22c55e', text: '#14532d' },
  { bg: '#fce7f3', border: '#ec4899', text: '#831843' },
  { bg: '#e0e7ff', border: '#6366f1', text: '#312e81' },
  { bg: '#ffedd5', border: '#ea580c', text: '#7c2d12' },
  { bg: '#f3e8ff', border: '#a855f7', text: '#581c87' },
  { bg: '#ccfbf1', border: '#14b8a6', text: '#134e4a' },
];

/** 추첨식(Vietlott) 결과 화면 — Mega/Power/Keno 미니볼 등 빨간 볼 */
export function getLuckyBallStyle(
  _index: number,
  _display?: string,
): { bg: string; border: string; text: string } {
  return {
    bg: SEMI.luckRed,
    border: '#991b1b',
    text: SEMI.onHeader,
  };
}

function textSeed(text: string): number {
  let acc = 0;
  for (let i = 0; i < text.length; i += 1) acc = (Math.imul(31, acc) + text.charCodeAt(i)) | 0;
  return acc >>> 0;
}

function nextRandSeed(seed: number): number {
  return (Math.imul(1103515245, seed) + 12345) % 2147483647;
}

function pickDistinctInts(initial: number, count: number, min: number, max: number): number[] {
  let s = initial || 1;
  const out: number[] = [];
  const used = new Set<number>();
  while (out.length < count) {
    s = nextRandSeed(s);
    const candidate = min + (Math.abs(s) % (max - min + 1));
    if (!used.has(candidate)) {
      used.add(candidate);
      out.push(candidate);
    }
  }
  return out.sort((a, b) => a - b);
}

function pickTraditionalSix(dreamText: string): string {
  const digits = dreamText.replace(/\D/g, '');
  const tail = (digits.slice(-2) || '00').padStart(2, '0').slice(0, 2);
  let s = textSeed(dreamText) || 1;
  const body: string[] = [];
  for (let i = 0; i < 4; i += 1) {
    s = nextRandSeed(s);
    body.push(String(Math.abs(s) % 10));
  }
  return `${body.join('')}${tail}`.replace(/\D/g, '').padStart(6, '0').slice(0, 6);
}

function pickMax3dSets(dreamText: string): string[] {
  let s = textSeed(dreamText) || 1;
  const sets: string[] = [];
  for (let i = 0; i < 3; i += 1) {
    s = nextRandSeed(s);
    sets.push(String(Math.abs(s) % 1000).padStart(3, '0'));
  }
  return sets;
}

function localFallback(dreamText: string, dreamLotteryKind: DreamLotteryKind): LuckyNumberResponse {
  const seed = textSeed(dreamText.trim()) || 1;
  const summary =
    '로컬 폴백: 꿈 텍스트에서 시드를 뽑아 번호를 구성했습니다. AI 서버(aiProxy)를 켜면 더 풍부한 해몽을 받을 수 있어요.';
  const base = {
    dreamSummary: summary,
    reasonKo: '네트워크 또는 AI 프록시 없이 앱 내 규칙으로 번호를 채웠습니다.',
    reasonVi: 'Ung dung tao so co dinh khi khong goi duoc may chu AI.',
    fortuneSource: 'local_client_fallback',
  };

  switch (dreamLotteryKind) {
    case 'traditional':
      return {
        ...base,
        lotteryKind: 'traditional',
        mode: 'traditional',
        gameType: 'Traditional',
        rangeMax: 9,
        traditionalNumber: pickTraditionalSix(dreamText),
        numbers: [],
      };
    case 'power655': {
      const numbers = pickDistinctInts(seed, 6, 1, 55);
      return {
        ...base,
        lotteryKind: 'power655',
        mode: 'draw',
        gameType: 'Power 6/55',
        rangeMax: 55,
        numbers,
      };
    }
    case 'keno': {
      const numbers = pickDistinctInts(seed, 10, 1, 80);
      return {
        ...base,
        lotteryKind: 'keno',
        mode: 'keno',
        gameType: 'Keno',
        rangeMax: 80,
        numbers,
      };
    }
    case 'max3dpro':
      return {
        ...base,
        lotteryKind: 'max3dpro',
        mode: 'max3dpro',
        gameType: 'Max 3D/Pro',
        rangeMax: 999,
        numbers: [],
        max3dSets: pickMax3dSets(dreamText),
      };
    case 'mega645':
    default: {
      const numbers = pickDistinctInts(seed, 6, 1, 45);
      return {
        ...base,
        lotteryKind: 'mega645',
        mode: 'draw',
        gameType: 'Mega 6/45',
        rangeMax: 45,
        numbers,
      };
    }
  }
}

function resolveFortuneUrl(): string | null {
  const fromProcess =
    typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_AI_PROXY_URL
      ? String(process.env.EXPO_PUBLIC_AI_PROXY_URL).trim()
      : '';
  const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;
  const fromExtra = typeof extra.EXPO_PUBLIC_AI_PROXY_URL === 'string' ? extra.EXPO_PUBLIC_AI_PROXY_URL.trim() : '';
  let url = fromProcess || fromExtra;
  if (!url) return null;
  if (Platform.OS === 'android' && url.includes('localhost')) {
    url = url.replace('localhost', '10.0.2.2');
  }
  return url;
}

function normalizeRemoteFortune(raw: Record<string, unknown>, fallbackKind: DreamLotteryKind): LuckyNumberResponse {
  const nums = Array.isArray(raw.numbers) ? raw.numbers.map((n) => Number(n)).filter((n) => Number.isFinite(n)) : [];
  const sets = Array.isArray(raw.max3dSets)
    ? raw.max3dSets.map((s) => String(s ?? '').replace(/\D/g, '').padStart(3, '0').slice(0, 3))
    : undefined;
  const lk = typeof raw.lotteryKind === 'string' ? raw.lotteryKind.trim() : '';
  const lotteryKind =
    lk === 'traditional' || lk === 'mega645' || lk === 'power655' || lk === 'keno' || lk === 'max3dpro'
      ? lk
      : fallbackKind;

  return {
    lotteryKind,
    numbers: nums.length ? nums : undefined,
    traditionalNumber: typeof raw.traditionalNumber === 'string' ? raw.traditionalNumber : undefined,
    max3dSets: sets && sets.length >= 3 ? sets.slice(0, 3) : undefined,
    dreamSummary: typeof raw.dreamSummary === 'string' ? raw.dreamSummary : undefined,
    reasonKo: typeof raw.reasonKo === 'string' ? raw.reasonKo : undefined,
    reasonVi: typeof raw.reasonVi === 'string' ? raw.reasonVi : undefined,
    mode: typeof raw.mode === 'string' ? raw.mode : undefined,
    gameType: typeof raw.gameType === 'string' ? raw.gameType : undefined,
    rangeMax: typeof raw.rangeMax === 'number' ? raw.rangeMax : undefined,
    fortuneSource: typeof raw.fortuneSource === 'string' ? raw.fortuneSource : 'gemini',
    imagePromptEn: typeof raw.imagePromptEn === 'string' ? raw.imagePromptEn : null,
    imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : null,
    dreamImageImagenModel:
      typeof raw.dreamImageImagenModel === 'string' ? raw.dreamImageImagenModel : null,
    dreamImageError: typeof raw.dreamImageError === 'string' ? raw.dreamImageError : null,
  };
}

export type GenerateLuckyOptions = {
  userId?: string | null;
  dreamImageEnabled: boolean;
  profileGender?: string;
  profileBirthDate?: string;
};

export async function generateLuckyNumbersFromDream(
  dreamText: string,
  dreamLotteryKind: DreamLotteryKind,
  opts: GenerateLuckyOptions,
): Promise<LuckyNumberResponse> {
  const url = resolveFortuneUrl();
  if (url) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          dreamText: dreamText.trim(),
          dreamLotteryKind,
          userId: opts.userId ?? '',
          dreamImageEnabled: opts.dreamImageEnabled,
          profileGender: opts.profileGender ?? '',
          profileBirthDate: opts.profileBirthDate ?? '',
        }),
      });
      const data = (await res.json()) as Record<string, unknown>;
      if (res.ok && data && typeof data === 'object' && !data.error) {
        return normalizeRemoteFortune(data, dreamLotteryKind);
      }
    } catch {
      /* use fallback */
    }
  }
  return localFallback(dreamText, dreamLotteryKind);
}
