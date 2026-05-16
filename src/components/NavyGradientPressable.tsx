import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { BUTTON_GRADIENT } from '../theme/buttonGradient';

type Variant = 'primary' | 'soft';

type Props = {
  children: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  variant?: Variant;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  borderRadius?: number;
};

export function NavyGradientPressable({
  children,
  onPress,
  disabled,
  variant = 'primary',
  style,
  contentStyle,
  borderRadius = 12,
}: Props) {
  const soft = variant === 'soft';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.hit,
        { borderRadius },
        style,
        disabled && styles.hitDisabled,
        pressed && !disabled && styles.hitPressed,
      ]}
    >
      <LinearGradient
        colors={soft ? ['rgba(30, 58, 95, 0.22)', 'rgba(10, 22, 40, 0.16)'] : [...BUTTON_GRADIENT.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.gradient,
          { borderRadius },
          soft && styles.gradientSoft,
          contentStyle,
        ]}
      >
        {children}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { overflow: 'hidden' },
  hitDisabled: { opacity: 0.45 },
  hitPressed: { opacity: 0.92 },
  gradient: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientSoft: {
    borderWidth: 1,
    borderColor: BUTTON_GRADIENT.softBorder,
  },
});
