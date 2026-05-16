import { GLASS_PANEL } from './glassPanel';

/**
 * 버튼·칩·입력 — 외곽 박스(0.1)보다 더 투명.
 * 계층: input(0.03) < soft(0.08) < primary CTA(0.14) < 선택 pill(0.24) < 외곽 panel(0.1)
 */
export const GLASS_BUTTON = {
  border: 'rgba(255, 255, 255, 0.28)',
  borderActive: 'rgba(255, 255, 255, 0.48)',
  /** 입력·드롭다운 — 가장 투명 */
  inputBg: 'rgba(255, 255, 255, 0.03)',
  /** 보조·soft 버튼 — 입력보다 살짝 진함 */
  softBg: 'rgba(255, 255, 255, 0.08)',
  softWebBg: 'rgba(255, 255, 255, 0.1)',
  idleBg: 'rgba(255, 255, 255, 0.03)',
  activeBg: 'rgba(255, 255, 255, 0.24)',
  ghostBg: 'rgba(255, 255, 255, 0.02)',
  webIdleBg: 'rgba(255, 255, 255, 0.03)',
  webActiveBg: 'rgba(255, 255, 255, 0.26)',
  /** 세그먼트 트랙 / 선택 pill */
  segmentTrackBg: 'rgba(255, 255, 255, 0.05)',
  segmentActiveBg: 'rgba(255, 255, 255, 0.28)',
  segmentActiveBorder: 'rgba(255, 255, 255, 0.5)',
  /** 조회하기 등 CTA */
  primaryBg: 'rgba(15, 23, 42, 0.14)',
  primaryWebBg: 'rgba(15, 23, 42, 0.18)',
  destructiveBg: 'rgba(254, 226, 226, 0.1)',
  destructiveWebBg: 'rgba(254, 226, 226, 0.12)',
  activeGlow: 'rgba(94, 234, 212, 0.12)',
  textIdle: '#94a3b8',
  textActive: '#0c4a6e',
  textMutedIdle: '#94a3b8',
  textMutedActive: '#0369a1',
  accent: '#38bdf8',
  accentMint: '#5eead4',
  letterSpacing: 0.35,
  fontWeight: '600' as const,
  fontWeightEmphasis: '700' as const,
  blurIntensityIdle: 56,
  blurIntensityActive: 72,
} as const;

/** @deprecated GLASS_BUTTON.inputBg 사용 */
export const GLASS_BUTTON_INPUT_BG = GLASS_BUTTON.inputBg;
