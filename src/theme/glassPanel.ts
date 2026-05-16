import { Platform, type ViewStyle } from 'react-native';

/** 본문 카드·시트·섹션 외곽 박스 — 복권결과 화면 기준 토큰 */
export const GLASS_PANEL = {
  /** 외곽 박스 배경 (기준 0.1) */
  bg: 'rgba(255, 255, 255, 0.1)',
  bgSolid: 'rgba(255, 255, 255, 0.14)',
  /** 입력·로고 백플레이트 — 버튼보다 더 투명 */
  bgInput: 'rgba(255, 255, 255, 0.03)',
  border: 'rgba(255, 255, 255, 0.38)',
  borderHairline: 'rgba(255, 255, 255, 0.32)',
  webPanelBg: 'rgba(255, 255, 255, 0.1)',
  webBackdropBlurPx: 36,
  blurIntensity: 80,
  tableHeaderBg: 'rgba(255, 255, 255, 0.12)',
  tableRowBg: 'rgba(255, 255, 255, 0.06)',
  tableRowAltBg: 'rgba(226, 232, 240, 0.1)',
  tabBarTint: 'rgba(255, 255, 255, 0.1)',
  tabBarBlurIntensity: 88,
} as const;

/** RN Web `backdrop-filter` */
export const glassWebBackdropStyle = Platform.select({
  web: {
    backdropFilter: `blur(${GLASS_PANEL.webBackdropBlurPx}px)`,
    // @ts-expect-error RN Web vendor prefix
    WebkitBackdropFilter: `blur(${GLASS_PANEL.webBackdropBlurPx}px)`,
  },
  default: {},
});

/** 외곽 글래스 박스 공통 배경 (GlassPanel·GlassCard·시트) */
export const glassPanelSurfaceStyle: ViewStyle = Platform.select({
  web: {
    backgroundColor: GLASS_PANEL.webPanelBg,
    ...glassWebBackdropStyle,
  },
  default: {
    backgroundColor: GLASS_PANEL.bg,
  },
}) as ViewStyle;
