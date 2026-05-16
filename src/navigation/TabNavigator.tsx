import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import { ResultBottomTabBar, resultBottomTabBarChromeStyles } from '../components/ResultBottomTabBar';
import { appStyles as styles } from '../styles/appStyles';

type Props = {
  resultTabBarOpacity: Animated.AnimatedInterpolation<number>;
  resultTabBarTranslateY: Animated.Value;
  activeTab: 'home' | 'dream' | 'user';
  onPressHome: () => void;
  onPressDream: () => void;
  onPressUser: () => void;
  /** 하단 독 전체에 추가 스타일 */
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
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.resultBottomTabDock,
        resultBottomTabBarChromeStyles.shell,
        shellStyle,
        {
          opacity: resultTabBarOpacity,
          transform: [{ translateY: resultTabBarTranslateY }],
        },
      ]}
    >
      <ResultBottomTabBar
        activeTab={activeTab}
        onPressHome={onPressHome}
        onPressDream={onPressDream}
        onPressUser={onPressUser}
      />
    </Animated.View>
  );
}
