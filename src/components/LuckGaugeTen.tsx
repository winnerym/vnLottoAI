import { Image, StyleSheet, Text, View } from 'react-native';
import { GlassPanel } from './ui/GlassPanel';
import { appStyles } from '../styles/appStyles';
import { SEMI } from '../theme/semiDarkTheme';

const TALISMAN_BELL = require('../../assets/luck-talisman-bell.png');

/** 기본 28px 대비 +20% */
const BELL_SIZE = Math.round(28 * 1.2);

const BELL_ROWS: readonly [number, number, number, number, number][] = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
];

type Props = {
  /** 0~10 — 저장된 AI 행운번호 기록 수(상한 10) */
  filledSteps: number;
};

export function LuckGaugeTen({ filledSteps }: Props) {
  const n = Math.min(10, Math.max(0, Math.floor(filledSteps)));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={`행운 게이지 ${n}칸 채움`}>
    <GlassPanel style={appStyles.resultSection}>
      <Text style={styles.label}>골든벨 · 10개 모으면 AI 부적 이미지</Text>
      <View style={styles.grid}>
        {BELL_ROWS.map((indices, rowIdx) => (
          <View key={`row-${rowIdx}`} style={styles.row}>
            {indices.map((i) => {
              const on = i < n;
              return (
                <View key={i} style={styles.cell}>
                  <Image
                    source={TALISMAN_BELL}
                    style={[
                      { width: BELL_SIZE, height: BELL_SIZE },
                      on ? styles.bellOn : styles.bellOff,
                    ]}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                    accessibilityLabel={on ? '부적 활성' : '부적 비활성'}
                  />
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </GlassPanel>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: SEMI.bodyMuted,
    textAlign: 'center',
    letterSpacing: 0.25,
    lineHeight: 18,
  },
  grid: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  cell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    backgroundColor: 'transparent',
  },
  bellOn: {
    opacity: 1,
  },
  bellOff: {
    opacity: 0.32,
  },
});
