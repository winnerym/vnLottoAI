import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { GLASS_BUTTON } from './glassButton';
import { GLASS_PANEL, glassWebBackdropStyle } from './glassPanel';

/**
 * 입력·드롭다운·보조 버튼 — 외곽 카드(0.1)보다 더 투명한 필드 토큰.
 * 복권결과 「빠른검색」「표시 성·추첨일」 화면이 기준.
 */
export const GLASS_FIELD = {
  radius: 12,
  radiusLg: 16,
  borderColor: GLASS_PANEL.borderHairline,
  borderColorFocus: 'rgba(255, 255, 255, 0.52)',
  inputBg: GLASS_BUTTON.inputBg,
  softBg: GLASS_BUTTON.softBg,
} as const;

const webBlur = Platform.select({
  web: glassWebBackdropStyle,
  default: {},
});

/** 입력·선택 필드 배경 (가장 투명) */
export const glassInputSurface: ViewStyle = {
  backgroundColor: GLASS_FIELD.inputBg,
  borderWidth: 1,
  borderColor: GLASS_FIELD.borderColor,
  ...webBlur,
};

/** 조회하기 등 — 입력보다 살짝만 진함 */
export const glassSoftButtonSurface: ViewStyle = {
  backgroundColor: GLASS_FIELD.softBg,
  borderWidth: 1,
  borderColor: GLASS_FIELD.borderColor,
  ...webBlur,
};

export const glassFieldText: TextStyle = {
  color: '#111827',
  fontWeight: '700',
};

export const glassFieldPlaceholder = 'rgba(75, 85, 99, 0.55)';

export const glassFieldStyles = StyleSheet.create({
  input: {
    ...glassInputSurface,
    borderRadius: GLASS_FIELD.radius,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputLg: {
    ...glassInputSurface,
    borderRadius: GLASS_FIELD.radius,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputMultiline: {
    ...glassInputSurface,
    borderRadius: GLASS_FIELD.radiusLg,
    minHeight: 120,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowField: {
    ...glassInputSurface,
    borderRadius: GLASS_FIELD.radiusLg,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  innerBlock: {
    ...glassInputSurface,
    borderRadius: GLASS_FIELD.radiusLg,
    paddingVertical: 16,
    paddingHorizontal: 14,
    gap: 12,
  },
});
