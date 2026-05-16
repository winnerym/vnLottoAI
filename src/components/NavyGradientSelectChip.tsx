import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  GoldGradientSurface,
  glassChipActiveMutedTextStyle,
  glassChipActiveTextStyle,
  glassChipIdleMutedTextStyle,
  glassChipIdleTextStyle,
  goldGradientActiveMutedTextStyle,
  goldGradientActiveTextStyle,
} from './GoldGradientSurface';

type Props = {
  active: boolean;
  onPress: () => void;
  children: ReactNode;
  borderRadius?: number;
  paddingVertical?: number;
  paddingHorizontal?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** 탭·칩형 단일 선택 — 글래스모피즘 */
export function NavyGradientSelectChip({
  active,
  onPress,
  children,
  borderRadius = 16,
  paddingVertical = 14,
  paddingHorizontal = 16,
  style,
  accessibilityLabel,
}: Props) {
  return (
    <GoldGradientSurface
      active={active}
      onPress={onPress}
      borderRadius={borderRadius}
      paddingVertical={paddingVertical}
      paddingHorizontal={paddingHorizontal}
      contentAlign="stretch"
      style={style}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
    >
      {children}
    </GoldGradientSurface>
  );
}

export {
  glassChipActiveMutedTextStyle,
  glassChipActiveTextStyle,
  glassChipIdleMutedTextStyle,
  glassChipIdleTextStyle,
  goldGradientActiveMutedTextStyle,
  goldGradientActiveTextStyle,
};
