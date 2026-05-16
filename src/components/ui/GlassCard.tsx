import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { CARD_RADIUS, MODERN_SPACE } from '../../theme/modernLayout';
import { SEMI, semiCardShadow } from '../../theme/semiDarkTheme';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
};

/** 세미 다크 본문용 — 흰 카드 + 옅은 그림자 */
export function GlassCard({ children, style, padded = true }: Props) {
  const innerPad = padded ? { padding: MODERN_SPACE.cardPad } : undefined;
  return (
    <View style={[styles.shell, style]}>
      <View style={[styles.inner, innerPad]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    borderColor: SEMI.cardBorder,
    backgroundColor: SEMI.cardBg,
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
    ...semiCardShadow,
  },
  inner: {
    position: 'relative',
  },
});
