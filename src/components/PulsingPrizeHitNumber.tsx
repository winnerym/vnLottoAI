import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

/** 빨강·골드 혼합 — 당첨 일치 번호 강조 */
const HIT_GOLD = '#FFD54F';
const HIT_RED = '#FF4D4D';
const HIT_BLEND = '#FFAE3D';

type Props = {
  children: string;
  style?: StyleProp<TextStyle>;
};

/** 심장 박동처럼 커졌다 작아지는 당첨 일치 번호 */
export function PulsingPrizeHitNumber({ children, style }: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const lub = Animated.timing(scale, {
      toValue: 1.16,
      duration: 130,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const dub = Animated.timing(scale, {
      toValue: 1.22,
      duration: 110,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const rest = Animated.timing(scale, {
      toValue: 1,
      duration: 200,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    });
    const pause = Animated.delay(480);

    const loop = Animated.loop(Animated.sequence([lub, rest, dub, rest, pause]));
    loop.start();
    return () => loop.stop();
  }, [scale]);

  return (
    <Animated.View style={[styles.host, { transform: [{ scale }] }]}>
      <Text style={[styles.text, style]}>{children}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    alignSelf: 'flex-start',
  },
  text: {
    color: HIT_BLEND,
    fontSize: 17,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
    textShadowColor: HIT_RED,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
    ...Platform.select({
      web: {
        color: HIT_GOLD,
        textShadow: `0 0 6px ${HIT_RED}, 0 0 14px rgba(255, 180, 60, 0.85), 0 1px 0 ${HIT_RED}`,
      },
      default: {},
    }),
  },
});
