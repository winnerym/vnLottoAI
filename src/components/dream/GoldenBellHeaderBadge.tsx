import { StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Platform } from 'react-native';
import { GLASS_PANEL, glassWebBackdropStyle } from '../../theme/glassPanel';
import { MODERN_SPACE } from '../../theme/modernLayout';
import { SEMI } from '../../theme/semiDarkTheme';

type Props = {
  count: number;
};

/** Sticky 제목 아래 골든벨 진행 (0–10) */
export function GoldenBellHeaderBadge({ count }: Props) {
  const n = Math.min(10, Math.max(0, Math.floor(count)));
  return (
    <View style={styles.wrap} pointerEvents="none" accessibilityLabel={`골든벨 ${n}개`}>
      {Platform.OS !== 'web' ? (
        <BlurView intensity={48} tint="light" style={StyleSheet.absoluteFillObject} pointerEvents="none" />
      ) : null}
      <Text style={styles.glyph}>🔔</Text>
      <Text style={styles.count}>× {n}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 54,
    right: MODERN_SPACE.screenX,
    zIndex: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth + 0.5,
    borderColor: GLASS_PANEL.border,
    backgroundColor: GLASS_PANEL.bg,
    overflow: 'hidden',
    ...Platform.select({
      web: glassWebBackdropStyle,
      default: {},
    }),
  },
  glyph: {
    fontSize: 16,
  },
  count: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.35,
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
