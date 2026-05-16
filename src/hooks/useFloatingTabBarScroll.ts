import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

/** 복권결과·히스토리와 동일 — 하단 탭 숨김 오프셋 */
export const FLOATING_TAB_BAR_OFF_Y = 118;

/**
 * 스크롤 방향에 따라 플로팅 탭 바 표시/숨김 (복권결과와 동일 동작).
 * `enabled`가 false면 탭 바는 항상 표시됩니다.
 */
export function useFloatingTabBarScroll(enabled: boolean) {
  const translateY = useRef(new Animated.Value(FLOATING_TAB_BAR_OFF_Y)).current;
  const lastScrollY = useRef(0);

  const opacity = useMemo(
    () =>
      translateY.interpolate({
        inputRange: [0, FLOATING_TAB_BAR_OFF_Y],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
    [translateY],
  );

  useEffect(() => {
    if (!enabled) {
      translateY.setValue(FLOATING_TAB_BAR_OFF_Y);
      lastScrollY.current = 0;
    }
  }, [enabled, translateY]);

  const springTabBar = useCallback(
    (to: number) => {
      Animated.spring(translateY, {
        toValue: to,
        useNativeDriver: true,
        friction: 9,
        tension: 68,
      }).start();
    },
    [translateY],
  );

  const showTabBar = useCallback(() => {
    springTabBar(FLOATING_TAB_BAR_OFF_Y);
  }, [springTabBar]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!enabled) return;
      const y = e.nativeEvent.contentOffset.y;
      const prev = lastScrollY.current;
      const dy = y - prev;
      lastScrollY.current = y;
      if (y < 18) {
        springTabBar(FLOATING_TAB_BAR_OFF_Y);
        return;
      }
      if (Math.abs(dy) < 8) return;
      if (dy > 0) {
        springTabBar(0);
      } else {
        springTabBar(FLOATING_TAB_BAR_OFF_Y);
      }
    },
    [enabled, springTabBar],
  );

  return { translateY, opacity, handleScroll, showTabBar };
}
