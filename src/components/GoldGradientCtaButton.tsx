import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text } from 'react-native';
import { BUTTON_GRADIENT, BUTTON_GRADIENT_TEXT } from '../theme/buttonGradient';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function GoldGradientCtaButton({ label, onPress, disabled }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.hit, disabled && styles.hitDisabled, pressed && !disabled && styles.hitPressed]}
    >
      <LinearGradient
        colors={[...BUTTON_GRADIENT.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <Text style={styles.label}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  hitDisabled: { opacity: 0.55 },
  hitPressed: { opacity: 0.9 },
  gradient: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: BUTTON_GRADIENT_TEXT.onGradient,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
});
