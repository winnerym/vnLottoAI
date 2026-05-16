import type { AppTabKey } from '../components/FloatingGlassTabBar';

export type AppRootScreen =
  | 'welcome'
  | 'result'
  | 'dream'
  | 'dreamJournal'
  | 'vietlottHistory'
  | 'user';

export function activeTabForScreen(screen: AppRootScreen): AppTabKey {
  if (screen === 'dream' || screen === 'dreamJournal') return 'dream';
  if (screen === 'user') return 'user';
  return 'home';
}
