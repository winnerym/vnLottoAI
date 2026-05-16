import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import {
  FloatingGlassTabBar,
  floatingTabBarChromeStyles,
  type AppTabKey,
} from '../components/FloatingGlassTabBar';
import { appStyles as styles } from '../styles/appStyles';

type Props = {
  activeTab: AppTabKey;
  onPressHome: () => void;
  onPressDream: () => void;
  onPressUser: () => void;
  shellStyle?: StyleProp<ViewStyle>;
  /** 스크롤 시 숨김(결과·히스토리). 미전달 시 항상 표시 */
  translateY?: Animated.Value;
  opacity?: Animated.AnimatedInterpolation<number>;
};

export function AppFloatingTabDock({
  activeTab,
  onPressHome,
  onPressDream,
  onPressUser,
  shellStyle,
  translateY,
  opacity,
}: Props) {
  const bar = (
    <FloatingGlassTabBar
      activeTab={activeTab}
      onPressHome={onPressHome}
      onPressDream={onPressDream}
      onPressUser={onPressUser}
    />
  );

  if (translateY != null && opacity != null) {
    return (
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.resultBottomTabDock,
          floatingTabBarChromeStyles.shell,
          shellStyle,
          { opacity, transform: [{ translateY }] },
        ]}
      >
        {bar}
      </Animated.View>
    );
  }

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.resultBottomTabDock, floatingTabBarChromeStyles.shell, shellStyle]}
    >
      {bar}
    </Animated.View>
  );
}
