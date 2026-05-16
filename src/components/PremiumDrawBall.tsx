import { StyleSheet, Text, View } from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';
import { LuckRedGradientBall } from './LuckRedGradientBall';

type Props = {
  display: string;
  variant?: 'small' | 'medium';
  dreamHit?: boolean;
};

export function PremiumDrawBall({ display, variant = 'medium', dreamHit }: Props) {
  const small = variant === 'small';
  if (!dreamHit) {
    return <LuckRedGradientBall size={small ? 'mini' : 'medium'}>{display}</LuckRedGradientBall>;
  }
  return (
    <View
      style={[
        styles.shell,
        small ? styles.shellSmall : styles.shellMedium,
        styles.shellDreamHit,
      ]}
    >
      <Text style={[styles.text, small && styles.textSmall, styles.textDreamHit]} numberOfLines={1}>
        {display}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shellSmall: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 4,
  },
  shellMedium: {
    minWidth: 40,
    height: 40,
    paddingHorizontal: 6,
  },
  shellDreamHit: {
    borderColor: SEMI.goldStrong,
    backgroundColor: 'rgba(197, 160, 0, 0.2)',
  },
  text: {
    fontWeight: '800',
    color: SEMI.onHeader,
  },
  textSmall: { fontSize: 11 },
  textDreamHit: { color: SEMI.goldTextOnWhite },
});
