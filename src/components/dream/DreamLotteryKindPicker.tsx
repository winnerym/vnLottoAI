import { StyleSheet, Text, View } from 'react-native';
import type { DreamLotteryKind, DreamLotteryOptionRow } from '../../lib/dreamFortune';
import { DREAM_LOTTERY_OPTIONS } from '../../lib/dreamFortune';
import {
  NavyGradientSelectChip,
  glassChipActiveMutedTextStyle,
  glassChipActiveTextStyle,
  glassChipIdleMutedTextStyle,
  glassChipIdleTextStyle,
} from '../NavyGradientSelectChip';
import { SEMI } from '../../theme/semiDarkTheme';

type Props = {
  value: DreamLotteryKind;
  onChange: (kind: DreamLotteryKind) => void;
  /** 비우면 전체 목록(구독 연동 없음). 보통 구독 추첨식만 넘깁니다. */
  options?: DreamLotteryOptionRow[];
};

export function DreamLotteryKindPicker({ value, onChange, options }: Props) {
  const rows = options && options.length > 0 ? options : DREAM_LOTTERY_OPTIONS;
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>복권 종류 / Loai ve so</Text>
      <View style={styles.grid}>
        {rows.map((opt) => {
          const active = value === opt.kind;
          return (
            <NavyGradientSelectChip
              key={opt.kind}
              active={active}
              onPress={() => onChange(opt.kind)}
              style={styles.chip}
            >
              <Text
                style={[
                  styles.chipTitle,
                  active ? glassChipActiveTextStyle() : glassChipIdleTextStyle(),
                ]}
              >
                {opt.labelKo}
              </Text>
              <Text
                style={[
                  styles.chipSub,
                  active ? glassChipActiveMutedTextStyle() : glassChipIdleMutedTextStyle(),
                ]}
              >
                {opt.labelVi}
              </Text>
              <Text
                style={[
                  styles.chipHint,
                  active ? glassChipActiveMutedTextStyle() : glassChipIdleMutedTextStyle(),
                ]}
              >
                {opt.hint}
              </Text>
            </NavyGradientSelectChip>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 10, gap: 8 },
  label: {
    fontSize: 13,
    fontWeight: '800',
    color: SEMI.bodyText,
    letterSpacing: SEMI.letterSpacingBody,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexBasis: '47%',
    flexGrow: 1,
  },
  chipTitle: { fontSize: 14, lineHeight: 20 },
  chipSub: { fontSize: 11, marginTop: 4, lineHeight: 16 },
  chipHint: { fontSize: 10, marginTop: 6, lineHeight: 14 },
});
