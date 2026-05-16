import type { ReactNode } from 'react';
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { CARD_RADIUS } from '../../theme/modernLayout';
import { GLASS_PANEL, glassPanelSurfaceStyle } from '../../theme/glassPanel';
import { semiCardShadow } from '../../theme/semiDarkTheme';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
};

/** 글래스 외곽 박스 — 복권결과 화면과 동일 토큰·블러 */
export function GlassPanel({ children, style, borderRadius = CARD_RADIUS }: Props) {
  return (
    <View style={[styles.panel, { borderRadius }]}>
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={GLASS_PANEL.blurIntensity}
          tint="light"
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      ) : null}
      <View style={[styles.children, style]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'relative',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth + 0.5,
    borderColor: GLASS_PANEL.border,
    ...semiCardShadow,
    ...glassPanelSurfaceStyle,
  },
  children: {
    position: 'relative',
    zIndex: 1,
    flexDirection: 'column',
  },
});
