import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { VIETLOTT_SEARCH } from '../../theme/vietlottSearchTheme';

type Props = {
  min: number;
  max: number;
  selected: Set<number>;
  onToggle: (n: number) => void;
  maxSelectable?: number;
  exactCount?: number;
};

export function VietlottLottoGridPad({
  min,
  max,
  selected,
  onToggle,
  maxSelectable,
  exactCount,
}: Props) {
  const numbers = useMemo(() => {
    const out: number[] = [];
    for (let n = min; n <= max; n++) out.push(n);
    return out;
  }, [min, max]);

  const atCap = maxSelectable != null && selected.size >= maxSelectable;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.grid}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {numbers.map((n) => {
        const isOn = selected.has(n);
        const disabled = !isOn && atCap;
        return (
          <Pressable
            key={n}
            onPress={() => !disabled && onToggle(n)}
            disabled={disabled}
            style={({ pressed }) => [
              styles.cell,
              isOn && styles.cellOn,
              disabled && styles.cellDisabled,
              pressed && !disabled && styles.cellPressed,
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn, disabled }}
            accessibilityLabel={`번호 ${n}`}
          >
            <Text style={[styles.cellText, isOn && styles.cellTextOn, disabled && styles.cellTextDisabled]}>
              {n}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const CELL = 36;

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 228,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingVertical: 4,
    justifyContent: 'center',
  },
  cell: {
    width: CELL,
    height: CELL,
    borderRadius: 10,
    backgroundColor: VIETLOTT_SEARCH.cell,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.borderMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellOn: {
    backgroundColor: VIETLOTT_SEARCH.cellSelected,
    borderColor: VIETLOTT_SEARCH.cellSelectedBorder,
  },
  cellDisabled: {
    opacity: 0.45,
  },
  cellPressed: {
    opacity: 0.85,
  },
  cellText: {
    color: VIETLOTT_SEARCH.textMuted,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  cellTextOn: {
    color: VIETLOTT_SEARCH.gold,
    fontWeight: '900',
  },
  cellTextDisabled: {
    color: '#64748b',
  },
});
