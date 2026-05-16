import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { BUTTON_GRADIENT, BUTTON_GRADIENT_TEXT } from '../theme/buttonGradient';
import { SEMI } from '../theme/semiDarkTheme';

type Props = {
  active: boolean;
  onPress: () => void;
  borderRadius: number;
  paddingVertical: number;
  paddingHorizontal: number;
  /** 칩 가운데 정렬 등 */
  contentAlign?: 'center' | 'stretch';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'tab';
  accessibilityState?: { selected?: boolean };
};

export function GoldGradientSurface({
  active,
  onPress,
  borderRadius,
  paddingVertical,
  paddingHorizontal,
  contentAlign = 'stretch',
  style,
  children,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
}: Props) {
  const alignItems = contentAlign === 'center' ? 'center' : 'stretch';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState ?? { selected: active }}
      style={[{ borderRadius, overflow: 'hidden' }, style]}
    >
      <LinearGradient
        colors={active ? [...BUTTON_GRADIENT.active] : [...BUTTON_GRADIENT.idle]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius,
          paddingVertical,
          paddingHorizontal,
          alignItems,
          borderWidth: active ? 0 : 1,
          borderColor: SEMI.cardBorderStrong,
        }}
      >
        {children}
      </LinearGradient>
    </Pressable>
  );
}

/** 활성 칩 안 텍스트 — 네이비 그라데이션 위 대비 */
export function goldGradientActiveTextStyle() {
  return { color: BUTTON_GRADIENT_TEXT.onGradient, fontWeight: '800' as const };
}

/** 활성 칩 보조 텍스트 */
export function goldGradientActiveMutedTextStyle() {
  return { color: 'rgba(248, 250, 252, 0.82)', fontWeight: '600' as const };
}
