/**
 * 세미 다크: 헤더만 다크 네이비, 본문 흰색 + 검정 글씨, 카드는 옅은 그림자.
 */
import { Platform } from 'react-native';
import { GLASS_PANEL } from './glassPanel';

export const SEMI = {
  /** 히어로 헤더 상단 밴드 (요청 색상) */
  headerHeroBg: '#000512',
  headerBg: '#000512',
  headerBgBottom: '#0a1628',
  /** 접이식 Sticky 헤더 배경 — 네이비 */
  collapsibleHeaderBg: '#0a1628',
  collapsibleHeaderBorder: 'rgba(248, 250, 252, 0.14)',
  /** 스크롤 본문 바탕 — 글래스 카드 뒤가 은은히 비치도록 톤 */
  bodyBg: '#dce6f4',
  bodyText: '#111827',
  bodyMuted: '#4b5563',
  /** 별칭 — 보조 설명용 */
  bodyTextMuted: '#4b5563',
  cardBg: GLASS_PANEL.bg,
  cardBgSolid: GLASS_PANEL.bgSolid,
  cardBorder: GLASS_PANEL.borderHairline,
  cardBorderStrong: 'rgba(15, 23, 42, 0.16)',
  /** 카드 위 그림자용 */
  shadowColor: '#0f172a',
  /** 행운·주요 CTA 골드 */
  gold: '#c5a000',
  goldStrong: '#b8860b',
  goldTextOnWhite: '#92400e',
  /** 긴급·행운 포인트 레드 */
  luckRed: '#dc2626',
  luckRedSoft: 'rgba(220, 38, 38, 0.12)',
  /** 헤더 안 텍스트 */
  onHeader: '#f8fafc',
  onHeaderMuted: 'rgba(248, 250, 252, 0.82)',
  /** 본문 가독성 */
  lineHeightBody: 24,
  lineHeightTitle: 30,
  letterSpacingBody: 0.15,
  letterSpacingTitle: 0.2,
} as const;

export const semiCardShadow = Platform.select({
  ios: {
    shadowColor: SEMI.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  android: { elevation: 4 },
  default: {},
});

/** 플로팅 하단 탭 바 — 본문 위에 떠 보이도록 조금 더 진한 그림자 */
export const semiBottomTabBarShadow = Platform.select({
  ios: {
    shadowColor: SEMI.shadowColor,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
  },
  android: { elevation: 12 },
  default: {},
});

/** 웹 전역 CSS 변수 (세미 다크) */
export function semiCssVariablesBlock(): string {
  const s = SEMI;
  return `:root {
  --header-bg: ${s.headerHeroBg};
  --body-bg: ${s.bodyBg};
  --body-text: ${s.bodyText};
  --body-muted: ${s.bodyMuted};
  --card-bg: ${s.cardBg};
  --card-border: ${s.cardBorder};
  --card-border-strong: ${s.cardBorderStrong};
  --glass-input-bg: ${GLASS_PANEL.bgInput};
  --glass-blur-px: ${GLASS_PANEL.webBackdropBlurPx};
  --gold: ${s.gold};
  --gold-strong: ${s.goldStrong};
  --gold-heading: ${s.goldTextOnWhite};
  --luck-red: ${s.luckRed};
}`;
}
