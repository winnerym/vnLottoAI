export type VietlottGameKey = 'mega645' | 'power655' | 'max3d' | 'max3dpro' | 'keno';

export type VietlottPadKind = 'lotto' | 'digits';

export type VietlottSearchMode = 'draw' | 'date';

export type VietlottGameConfig = {
  key: VietlottGameKey;
  label: string;
  pad: VietlottPadKind;
  /** lotto 그리드 */
  min?: number;
  max?: number;
  exactCount?: number;
  minPick?: number;
  maxPick?: number;
  /** max3d 키패드 */
  digitSlots?: number;
};

export const VIETLOTT_GAME_CONFIGS: readonly VietlottGameConfig[] = [
  { key: 'mega645', label: 'Mega 6/45', pad: 'lotto', min: 1, max: 45, exactCount: 6 },
  { key: 'power655', label: 'Power 6/55', pad: 'lotto', min: 1, max: 55, exactCount: 6 },
  { key: 'max3d', label: 'Max 3D', pad: 'digits', digitSlots: 3 },
  { key: 'max3dpro', label: 'Max 3D Pro', pad: 'digits', digitSlots: 3 },
  { key: 'keno', label: 'Keno', pad: 'lotto', min: 1, max: 80, minPick: 1, maxPick: 10 },
] as const;

export function getVietlottGameConfig(key: VietlottGameKey): VietlottGameConfig {
  return VIETLOTT_GAME_CONFIGS.find((g) => g.key === key) ?? VIETLOTT_GAME_CONFIGS[0]!;
}

export type VietlottSearchPayload = {
  game: VietlottGameKey;
  searchMode: VietlottSearchMode;
  drawKy: string;
  drawDateIso: string;
  /** lotto·keno 선택 번호 (오름차순) */
  selectedNumbers: number[];
  /** max3d 계열 3자리 */
  digits: string;
};

export type VietlottSearchDraft = {
  game: VietlottGameKey;
  searchMode: VietlottSearchMode;
  drawKy: string;
  drawDateIso: string;
  selected: Set<number>;
  digits: string;
};

export function createEmptyVietlottDraft(game: VietlottGameKey = 'mega645'): VietlottSearchDraft {
  return {
    game,
    searchMode: 'draw',
    drawKy: '',
    drawDateIso: '',
    selected: new Set(),
    digits: '',
  };
}

export function isNumbersValidForGame(game: VietlottGameKey, selected: Set<number>, digits: string): boolean {
  const cfg = getVietlottGameConfig(game);
  if (cfg.pad === 'digits') {
    return digits.replace(/\D/g, '').length === (cfg.digitSlots ?? 3);
  }
  const n = selected.size;
  if (cfg.exactCount != null) return n === cfg.exactCount;
  return n >= (cfg.minPick ?? 1) && n <= (cfg.maxPick ?? 10);
}

export function isCriteriaValid(draft: VietlottSearchDraft): boolean {
  if (draft.searchMode === 'draw') return draft.drawKy.trim().length > 0;
  return draft.drawDateIso.trim().length > 0;
}

export function isVietlottSearchReady(draft: VietlottSearchDraft): boolean {
  return isCriteriaValid(draft) && isNumbersValidForGame(draft.game, draft.selected, draft.digits);
}

export function buildVietlottSearchPayload(draft: VietlottSearchDraft): VietlottSearchPayload {
  return {
    game: draft.game,
    searchMode: draft.searchMode,
    drawKy: draft.drawKy.trim(),
    drawDateIso: draft.drawDateIso,
    selectedNumbers: [...draft.selected].sort((a, b) => a - b),
    digits: draft.digits.replace(/\D/g, ''),
  };
}

export function padSelectionHint(game: VietlottGameKey, selected: Set<number>, digits: string): string {
  const cfg = getVietlottGameConfig(game);
  if (cfg.pad === 'digits') {
    const len = digits.replace(/\D/g, '').length;
    return `${len}/${cfg.digitSlots ?? 3}자리 입력`;
  }
  if (cfg.exactCount != null) {
    return `${selected.size}/${cfg.exactCount}개 선택 (순서 무관)`;
  }
  return `${selected.size}개 선택 (${cfg.minPick}~${cfg.maxPick}개)`;
}
