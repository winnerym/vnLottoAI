import { Pressable, StyleSheet, Text, View } from 'react-native';
import { VIETLOTT_SEARCH } from '../../theme/vietlottSearchTheme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;

type Props = {
  digits: string;
  slotCount: number;
  onChangeDigits: (next: string) => void;
};

export function VietlottMax3DKeypad({ digits, slotCount, onChangeDigits }: Props) {
  const chars = digits.replace(/\D/g, '').slice(0, slotCount).split('');
  while (chars.length < slotCount) chars.push('');

  const append = (d: string) => {
    const cur = digits.replace(/\D/g, '');
    if (cur.length >= slotCount) return;
    onChangeDigits(cur + d);
  };

  const backspace = () => {
    const cur = digits.replace(/\D/g, '');
    onChangeDigits(cur.slice(0, -1));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.slots}>
        {chars.map((ch, i) => (
          <View key={i} style={[styles.slot, ch ? styles.slotFilled : null]}>
            <Text style={styles.slotText}>{ch || '·'}</Text>
          </View>
        ))}
      </View>
      <View style={styles.keyGrid}>
        {KEYS.slice(0, 9).map((k) => (
          <Pressable
            key={k}
            onPress={() => append(k)}
            style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
            accessibilityRole="button"
            accessibilityLabel={`숫자 ${k}`}
          >
            <Text style={styles.keyText}>{k}</Text>
          </Pressable>
        ))}
        <View style={styles.keySpacer} />
        <Pressable
          onPress={() => append('0')}
          style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
          accessibilityRole="button"
          accessibilityLabel="숫자 0"
        >
          <Text style={styles.keyText}>0</Text>
        </Pressable>
        <Pressable
          onPress={backspace}
          style={({ pressed }) => [styles.key, styles.keyUtil, pressed && styles.keyPressed]}
          accessibilityRole="button"
          accessibilityLabel="지우기"
        >
          <Text style={styles.keyUtilText}>⌫</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 14,
  },
  slots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  slot: {
    width: 52,
    height: 58,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.border,
    backgroundColor: VIETLOTT_SEARCH.slotEmpty,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotFilled: {
    backgroundColor: VIETLOTT_SEARCH.goldMuted,
    borderColor: VIETLOTT_SEARCH.gold,
  },
  slotText: {
    color: VIETLOTT_SEARCH.text,
    fontSize: 26,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  keyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    maxWidth: 280,
    alignSelf: 'center',
  },
  key: {
    width: 72,
    height: 48,
    borderRadius: 12,
    backgroundColor: VIETLOTT_SEARCH.cell,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.borderMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyUtil: {
    backgroundColor: 'rgba(71, 85, 105, 0.5)',
  },
  keySpacer: {
    width: 72,
    height: 0,
  },
  keyPressed: {
    opacity: 0.8,
  },
  keyText: {
    color: VIETLOTT_SEARCH.text,
    fontSize: 20,
    fontWeight: '800',
  },
  keyUtilText: {
    color: VIETLOTT_SEARCH.accent,
    fontSize: 22,
    fontWeight: '700',
  },
});
