import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import type { AppTabKey } from '../components/FloatingGlassTabBar';
import { AppFloatingTabDock } from './AppFloatingTabDock';

type Props = {
  resultTabBarOpacity: Animated.AnimatedInterpolation<number>;
  resultTabBarTranslateY: Animated.Value;
  activeTab: AppTabKey;
  onPressHome: () => void;
  onPressDream: () => void;
  onPressUser: () => void;
  shellStyle?: StyleProp<ViewStyle>;
};

export function ResultFloatingTabDock({
  resultTabBarOpacity,
  resultTabBarTranslateY,
  activeTab,
  onPressHome,
  onPressDream,
  onPressUser,
  shellStyle,
}: Props) {
  return (
    <AppFloatingTabDock
      activeTab={activeTab}
      onPressHome={onPressHome}
      onPressDream={onPressDream}
      onPressUser={onPressUser}
      shellStyle={shellStyle}
      opacity={resultTabBarOpacity}
      translateY={resultTabBarTranslateY}
    />
  );
}
