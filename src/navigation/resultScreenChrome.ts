import { COLLAPSIBLE_STICKY_BG_MAX_OPACITY_RESULT } from '../components/CollapsibleScrollHeader';

const collapsibleTopTitleChrome = (screenTitle: string) =>
  ({
    centerTitle: true as const,
    stickyBgMaxOpacity: COLLAPSIBLE_STICKY_BG_MAX_OPACITY_RESULT,
    fixedTopTitle: true as const,
    screenTitle,
  }) as const;

/** 복권결과 화면 기준 — 상단 고정 제목·마스코트 노출 */
export const RESULT_SCREEN_CHROME = collapsibleTopTitleChrome('복권 당첨 결과');

/** 구독 복권 설정 */
export const WELCOME_SCREEN_CHROME = collapsibleTopTitleChrome('구독 복권 설정');

/** 추첨식 복권 히스토리 */
export const HISTORY_SCREEN_CHROME = collapsibleTopTitleChrome('추첨식 복권 히스토리');

/** AI 추천 행운번호 */
export const DREAM_SCREEN_CHROME = collapsibleTopTitleChrome('AI 추천 행운번호');

/** 나의 행운번호 기록 */
export const JOURNAL_SCREEN_CHROME = collapsibleTopTitleChrome('나의 행운번호 기록');

/** 계정 */
export const ACCOUNT_SCREEN_CHROME = collapsibleTopTitleChrome('계정');
