import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';

type BallSize = 'mini' | 'medium' | 'digit' | 'mega' | 'megaBonus';

const DIM: Record<BallSize, { wh: number; font: number }> = {
  mini: { wh: 30, font: 11 },
  medium: { wh: 40, font: 14 },
  /** Max 3D 특별상 6자리 — 기준 크기 */
  digit: { wh: 38, font: 17 },
  /** Mega 6/45 · Power 6/55 — digit 와 동일 */
  mega: { wh: 38, font: 17 },
  megaBonus: { wh: 38, font: 17 },
};

type Props = {
  children: string;
  size?: BallSize;
};

/** Vietlott 결과용 붉은 구슬 — 방사 그라데이션 + 하이라이트(광택) */
export function LuckRedGradientBall({ children, size = 'mini' }: Props) {
  const { wh, font } = DIM[size];
  const r = wh / 2;
  return (
    <View
      style={[
        styles.shell,
        {
          width: wh,
          height: wh,
          borderRadius: r,
          shadowColor: '#7f1d1d',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: Platform.OS === 'android' ? 0.4 : 0.45,
          shadowRadius: 6,
          ...(Platform.OS === 'android' ? { elevation: 6 } : {}),
        },
      ]}
    >
      <LinearGradient
        colors={['#fecdd3', '#fb7185', '#e11d48', '#9f1239']}
        locations={[0, 0.28, 0.62, 1]}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.88, y: 1 }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: r }]}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.12)']}
        locations={[0, 0.45, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.75, y: 0.95 }}
        style={[StyleSheet.absoluteFillObject, { borderRadius: r }]}
        pointerEvents="none"
      />
      <View
        pointerEvents="none"
        style={[
          styles.specular,
          {
            width: wh * 0.44,
            height: wh * 0.24,
            borderRadius: wh * 0.14,
            top: wh * 0.1,
            left: wh * 0.1,
            transform: [{ rotate: '-32deg' }],
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.rim,
          {
            borderRadius: r,
            top: 1,
            left: 1,
            right: 1,
            bottom: 1,
          },
        ]}
      />
      <View style={styles.labelWrap}>
        <Text style={[styles.label, { fontSize: font, lineHeight: font + 3 }]} numberOfLines={1}>
          {children}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(254, 202, 202, 0.95)',
  },
  specular: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.38)',
  },
  rim: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  labelWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  label: {
    fontWeight: '900',
    color: SEMI.onHeader,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
