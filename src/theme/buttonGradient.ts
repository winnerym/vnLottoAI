/** 앱 기본 버튼·활성 칩 — 네이비 그라데이션 */
export const BUTTON_GRADIENT = {
  /** 주 CTA (가로) */
  primary: ['#2d4a6f', '#0f2847', '#0a1628'] as const,
  /** 칩·세그먼트 활성 (대각) */
  active: ['#3d5a80', '#1a3354', '#0a1628'] as const,
  /** 보조 버튼 배경(단색에 가까운 옅은 네이비) */
  softBg: 'rgba(10, 22, 40, 0.14)',
  softBorder: 'rgba(15, 35, 65, 0.42)',
  /** 비활성 칩 */
  idle: ['#ffffff', '#f3f4f6'] as const,
} as const;

export const BUTTON_GRADIENT_TEXT = {
  onGradient: '#f8fafc',
  onSoft: '#0f2847',
} as const;
