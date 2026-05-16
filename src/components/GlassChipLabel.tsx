import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { GLASS_BUTTON } from '../theme/glassButton';
import { glassChipActiveTextStyle, glassChipIdleTextStyle } from './GoldGradientSurface';

type Props = {
  active: boolean;
  label: string;
  style?: StyleProp<TextStyle>;
  /** 다줄 칩 등 — 체크 아이콘을 텍스트 첫 줄에 맞춤 */
  children?: ReactNode;
};

/** 칩·리스트 선택 라벨 — 얇은 체크 + 글래스 타이포 */
export function GlassChipLabel({ active, label, style, children }: Props) {
  if (children) {
    return <View style={styles.row}>{children}</View>;
  }
  return (
    <View style={styles.row}>
      {active ? (
        <Ionicons
          name="checkmark"
          size={14}
          color={GLASS_BUTTON.accent}
          style={styles.check}
        />
      ) : (
        <View style={styles.checkPlaceholder} />
      )}
      <Text
        style={[styles.label, active ? glassChipActiveTextStyle() : glassChipIdleTextStyle(), style]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  check: {
    marginTop: 1,
  },
  checkPlaceholder: {
    width: 14,
    height: 14,
  },
  label: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
