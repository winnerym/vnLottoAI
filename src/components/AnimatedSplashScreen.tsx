import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const SPLASH_IMAGE = require('../../assets/splash-main.png');

/** 고정 노출 시간 */
const HOLD_MS = 1500;
/** 확대 + 페이드 아웃 */
const EXIT_MS = 600;
const SCALE_END = 3.2;

type Props = {
  onFinish: () => void;
};

/**
 * 앱 구동 스플래시 — 1.5초 정지 후 scale up + fade out → onFinish
 */
export function AnimatedSplashScreen({ onFinish }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const finishedRef = useRef(false);

  useEffect(() => {
    const holdTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(scale, {
          toValue: SCALE_END,
          duration: EXIT_MS,
          easing: Easing.out(Easing.back(1.12)),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: EXIT_MS,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished && !finishedRef.current) {
          finishedRef.current = true;
          onFinish();
        }
      });
    }, HOLD_MS);

    return () => {
      clearTimeout(holdTimer);
      scale.stopAnimation();
      opacity.stopAnimation();
    };
  }, [onFinish, opacity, scale]);

  return (
    <View style={styles.root} accessibilityLabel="앱 시작 화면">
      <StatusBar style="light" />
      <Animated.View
        style={[
          styles.imageWrap,
          {
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        <Image source={SPLASH_IMAGE} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000814',
    zIndex: 9999,
    elevation: 9999,
  },
  imageWrap: {
    flex: 1,
    width: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
