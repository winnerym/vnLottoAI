import { StyleSheet, Text, View } from 'react-native';
import { SEMI, semiCardShadow } from '../theme/semiDarkTheme';

type Props = {
  /** 0~10 — 저장된 AI 행운번호 기록 수(상한 10) */
  filledSteps: number;
};

export function LuckGaugeTen({ filledSteps }: Props) {
  const n = Math.min(10, Math.max(0, Math.floor(filledSteps)));
  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel={`행운 게이지 ${n}칸 채움`}>
      <Text style={styles.label}>행운 게이지 · 10번 채우면 부적</Text>
      <View style={styles.row}>
        {Array.from({ length: 10 }, (_, i) => {
          const on = i < n;
          return (
            <View key={i} style={[styles.cell, on && styles.cellOn]}>
              <Text style={[styles.bag, on ? styles.bagOn : styles.bagOff]} accessibilityLabel={on ? '복주머니 활성' : '복주머니 비활성'}>
                🧧
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SEMI.cardBorder,
    backgroundColor: SEMI.cardBg,
    ...semiCardShadow,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: SEMI.bodyMuted,
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 0.25,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  cell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cellOn: {
    borderColor: SEMI.luckRed,
    backgroundColor: SEMI.luckRedSoft,
  },
  bag: {
    fontSize: 18,
    textAlign: 'center',
  },
  bagOn: {
    opacity: 1,
  },
  bagOff: {
    opacity: 0.35,
  },
});
