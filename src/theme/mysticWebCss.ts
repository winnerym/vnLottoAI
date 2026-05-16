import { Platform } from 'react-native';
import { semiCssVariablesBlock } from './semiDarkTheme';

const STYLE_ID = 'vnlotto-theme-css-variables';

/** Expo Web에서 `:root` CSS 변수를 한 번 주입합니다. */
export function injectMysticCssVariables(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = semiCssVariablesBlock();
  document.head.appendChild(el);
}
