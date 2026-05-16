/**
 * 황금 AI 마네키·네온 사이언 이미지 기반 — 다크 네이비 & 메탈릭 골드
 * RN StyleSheet용 토큰. 웹 `:root` 변수는 `mysticCssVariablesBlock()` / `mysticCssVariables.css`와 동기화.
 */
export const MYSTIC = {
  /** 가장자리 딥 네이비 (이미지 배경 에지) */
  bgNavyDeep: '#000814',
  /** 살짝 밝은 네이비 (그라데이션 중간 톤) */
  bgNavyMid: '#000b2e',
  /** 별 뒤 은은한 글로우 중심 */
  bgRadialCenter: '#001233',
  /** 앱 기본 배경 */
  bg: '#000814',
  bgElevated: '#001122',
  surface: 'rgba(0, 14, 36, 0.92)',
  surfaceSoft: 'rgba(0, 18, 52, 0.55)',
  borderGold: 'rgba(255, 215, 0, 0.45)',
  borderGoldStrong: '#ffd700',
  text: '#f4f8ff',
  textMuted: 'rgba(226, 232, 255, 0.72)',
  /** 메탈릭 골드 본색 */
  gold: '#ffd700',
  goldBright: '#fff4a3',
  goldDeep: '#8b5e00',
  /** 회로·HUD 사이언 */
  cyan: '#00f0ff',
  neonBlue: '#38bdf8',
  neonGlow: 'rgba(0, 240, 255, 0.55)',
  /** 오라 링 */
  auraBlue: 'rgba(56, 189, 248, 0.35)',
  star: 'rgba(255, 255, 255, 0.55)',
  starCyan: 'rgba(0, 240, 255, 0.42)',
  /** 목줄 포인트 레드 */
  collarRed: '#c41e3a',
  luckRed: '#dc2626',
  luckRedDim: 'rgba(220, 38, 38, 0.28)',
} as const;

/** 웹 `document.documentElement`에 주입할 `:root` CSS 변수 블록 (본문만, `<style>` 래퍼 없음) */
export function mysticCssVariablesBlock(): string {
  const m = MYSTIC;
  return `:root {
  --bg-dark-navy: ${m.bgNavyDeep};
  --bg-navy-mid: ${m.bgNavyMid};
  --bg-radial-center: ${m.bgRadialCenter};
  --bg-app: ${m.bg};
  --bg-elevated: ${m.bgElevated};
  --surface: ${m.surface};
  --surface-soft: ${m.surfaceSoft};
  --border-gold: ${m.borderGold};
  --border-gold-strong: ${m.borderGoldStrong};
  --text: ${m.text};
  --text-muted: ${m.textMuted};
  --gold-primary: ${m.gold};
  --gold-light: ${m.goldBright};
  --gold-shadow: ${m.goldDeep};
  --neon-cyan: ${m.cyan};
  --neon-blue: ${m.neonBlue};
  --neon-glow: ${m.neonGlow};
  --aura-blue: ${m.auraBlue};
  --star: ${m.star};
  --star-cyan: ${m.starCyan};
  --collar-red: ${m.collarRed};
  --luck-red: ${m.luckRed};
  --luck-red-dim: ${m.luckRedDim};
}`;
}
