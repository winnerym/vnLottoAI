import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { GlassButton, type GlassButtonVariant } from './GlassButton';

type Props = {
  children: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'soft';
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
  borderRadius,
}: Props) {
  const glassVariant: GlassButtonVariant = variant === 'soft' ? 'soft' : 'primary';

  return (
    <GlassButton
      onPress={onPress}
      disabled={disabled}
      variant={glassVariant}
      size="md"
      style={style}
      contentStyle={[{ borderRadius: borderRadius ?? 14 }, contentStyle]}
    >
      {children}
    </GlassButton>
  );
}
