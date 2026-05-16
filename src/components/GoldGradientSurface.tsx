import type { ReactNode } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { GLASS_BUTTON } from '../theme/glassButton';
import { GlassSurface } from './GlassSurface';

type Props = {
  active: boolean;
  onPress: () => void;
  borderRadius: number;
  paddingVertical: number;
  paddingHorizontal: number;
  contentAlign?: 'center' | 'stretch';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'tab';
  accessibilityState?: { selected?: boolean };
};

/** 선택 칩·세그먼트 공통 — 글래스모피즘 서피스 */
export function GoldGradientSurface(props: Props) {
  return <GlassSurface {...props} />;
}

export function glassChipIdleTextStyle(): TextStyle {
  return {
    color: GLASS_BUTTON.textMutedIdle,
    fontWeight: '500',
    letterSpacing: GLASS_BUTTON.letterSpacing * 0.9,
    opacity: 0.92,
  };
}

export function glassChipActiveTextStyle(): TextStyle {
  return {
    color: GLASS_BUTTON.textActive,
    fontWeight: GLASS_BUTTON.fontWeightEmphasis,
    letterSpacing: GLASS_BUTTON.letterSpacing,
  };
}

export function glassChipActiveMutedTextStyle(): TextStyle {
  return {
    color: GLASS_BUTTON.textMutedActive,
    fontWeight: GLASS_BUTTON.fontWeight,
    letterSpacing: GLASS_BUTTON.letterSpacing * 0.85,
  };
}

export function glassChipIdleMutedTextStyle(): TextStyle {
  return {
    color: GLASS_BUTTON.textMutedIdle,
    fontWeight: GLASS_BUTTON.fontWeight,
    letterSpacing: GLASS_BUTTON.letterSpacing * 0.85,
  };
}

/** @deprecated `glassChipActiveTextStyle` 사용 */
export function goldGradientActiveTextStyle(): TextStyle {
  return glassChipActiveTextStyle();
}

/** @deprecated `glassChipActiveMutedTextStyle` 사용 */
export function goldGradientActiveMutedTextStyle(): TextStyle {
  return glassChipActiveMutedTextStyle();
}
