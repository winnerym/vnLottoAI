import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BlurView } from 'expo-blur';
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { GLASS_PANEL, glassWebBackdropStyle } from '../theme/glassPanel';
import { semiBottomTabBarShadow } from '../theme/semiDarkTheme';

export type AppTabKey = 'home' | 'dream' | 'user';

const TAB_ORDER: AppTabKey[] = ['home', 'dream', 'user'];

const TAB_META: Record<
  AppTabKey,
  { label: string; Icon: (props: { color: string; size: number }) => ReactElement }
> = {
  home: {
    label: '결과',
    Icon: ({ color, size }) => (
      <MaterialCommunityIcons name="ticket-confirmation-outline" size={size} color={color} />
    ),
  },
  dream: {
    label: '꿈',
    Icon: ({ color, size }) => <Ionicons name="moon-outline" size={size} color={color} />,
  },
  user: {
    label: '계정',
    Icon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
  },
};

const BAR_H_PADDING = 6;
const INDICATOR_INSET = 5;
const ICON_SIZE = 22;

type Props = {
  activeTab: AppTabKey;
  onPressHome: () => void;
  onPressDream: () => void;
  onPressUser: () => void;
};

export function FloatingGlassTabBar({ activeTab, onPressHome, onPressDream, onPressUser }: Props) {
  const [barWidth, setBarWidth] = useState(0);
  const indicatorX = useRef(new Animated.Value(0)).current;

  const onBarLayout = useCallback((e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  }, []);

  const pressByTab: Record<AppTabKey, () => void> = {
    home: onPressHome,
    dream: onPressDream,
    user: onPressUser,
  };

  const slotWidth = barWidth > 0 ? (barWidth - BAR_H_PADDING * 2) / TAB_ORDER.length : 0;
  const indicatorWidth = Math.max(0, slotWidth - INDICATOR_INSET * 2);

  useEffect(() => {
    if (slotWidth <= 0) return;
    const index = TAB_ORDER.indexOf(activeTab);
    Animated.spring(indicatorX, {
      toValue: BAR_H_PADDING + index * slotWidth + INDICATOR_INSET,
      useNativeDriver: true,
      friction: 7,
      tension: 92,
    }).start();
  }, [activeTab, indicatorX, slotWidth]);

  return (
    <View style={styles.barOuter} onLayout={onBarLayout} accessibilityRole="tablist">
      <View style={styles.barClip}>
        {Platform.OS === 'web' ? (
          <View style={styles.webGlassFill} />
        ) : (
          <BlurView
            intensity={GLASS_PANEL.tabBarBlurIntensity}
            tint="light"
            style={StyleSheet.absoluteFillObject}
          />
        )}
        {indicatorWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              {
                width: indicatorWidth,
                transform: [{ translateX: indicatorX }],
              },
            ]}
          />
        ) : null}
        <View style={styles.tabRow}>
          {TAB_ORDER.map((id) => {
            const active = activeTab === id;
            const color = active ? '#1c1c1e' : '#8e8e93';
            const { label, Icon } = TAB_META[id];
            return (
              <Pressable
                key={id}
                onPress={pressByTab[id]}
                style={styles.tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={label}
              >
                <Icon color={color} size={ICON_SIZE} />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** 플로팅 독 바깥 여백 — TabNavigator·AppRoot 공통 */
export const floatingTabBarChromeStyles = StyleSheet.create({
  shell: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
});

const styles = StyleSheet.create({
  barOuter: {
    width: '100%',
    ...semiBottomTabBarShadow,
  },
  barClip: {
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    backgroundColor: Platform.select({
      web: GLASS_PANEL.tabBarTint,
      default: 'transparent',
    }),
    ...Platform.select({
      web: glassWebBackdropStyle,
      default: {},
    }),
    minHeight: 62,
    justifyContent: 'center',
  },
  webGlassFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: GLASS_PANEL.tabBarTint,
    ...glassWebBackdropStyle,
  },
  indicator: {
    position: 'absolute',
    top: BAR_H_PADDING,
    bottom: BAR_H_PADDING,
    borderRadius: 999,
    backgroundColor: 'rgba(120, 120, 128, 0.16)',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: BAR_H_PADDING,
    paddingVertical: BAR_H_PADDING,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 3,
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8e8e93',
    textAlign: 'center',
  },
  tabLabelActive: {
    color: '#1c1c1e',
    fontWeight: '800',
  },
});
