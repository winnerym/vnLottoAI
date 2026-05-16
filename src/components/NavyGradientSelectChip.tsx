import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  GoldGradientSurface,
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

/** 탭·칩형 단일 선택 — 활성 시 네이비 그라데이션 */
export function NavyGradientSelectChip({
  active,
  onPress,
  children,
  borderRadius = 14,
  paddingVertical = 10,
  paddingHorizontal = 10,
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

export { goldGradientActiveTextStyle, goldGradientActiveMutedTextStyle };
