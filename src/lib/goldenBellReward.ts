import AsyncStorage from '@react-native-async-storage/async-storage';
import { getOrCreateDeviceId } from './deviceId';

/** 행운 게이지·보상 기준 (10칸 채움 후 다음 요청이 이미지 보상) */
export const GOLDEN_BELL_MAX = 10;

/** 이미지 보상 후 시작 카운트 */
export const GOLDEN_BELL_AFTER_REWARD = 1;

/** 광고·로딩 대기 최소 시간(ms) — 추후 전면 동영상 광고 삽입 */
export const DREAM_FORTUNE_MIN_LOADING_MS = 2800;

const STORAGE_PREFIX = 'vnlotto:golden_bell:';

async function storageKey(userId: string | null | undefined): Promise<string> {
  if (userId?.trim()) return `${STORAGE_PREFIX}user:${userId.trim()}`;
  const deviceId = await getOrCreateDeviceId();
  return `${STORAGE_PREFIX}device:${deviceId}`;
}

export function clampGoldenBellCount(n: number): number {
  return Math.min(GOLDEN_BELL_MAX, Math.max(0, Math.floor(n)));
}

/** 요청 직전 카운트가 10이면 11번째(마일스톤) 보상 요청 */
export function isMilestoneRewardRequest(countBefore: number): boolean {
  return clampGoldenBellCount(countBefore) >= GOLDEN_BELL_MAX;
}

/** 성공 후 새 골든벨 카운트 */
export function goldenBellCountAfterSuccess(countBefore: number, milestone: boolean): number {
  if (milestone) return GOLDEN_BELL_AFTER_REWARD;
  return clampGoldenBellCount(countBefore + 1);
}

export async function loadGoldenBellCount(userId: string | null | undefined): Promise<number> {
  try {
    const key = await storageKey(userId);
    const raw = await AsyncStorage.getItem(key);
    if (raw == null || raw === '') return 0;
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) ? clampGoldenBellCount(n) : 0;
  } catch {
    return 0;
  }
}

export async function saveGoldenBellCount(
  userId: string | null | undefined,
  count: number,
): Promise<void> {
  try {
    const key = await storageKey(userId);
    await AsyncStorage.setItem(key, String(clampGoldenBellCount(count)));
  } catch {
    /* noop */
  }
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
