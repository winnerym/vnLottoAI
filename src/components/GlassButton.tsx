import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { GLASS_BUTTON } from '../theme/glassButton';
import { glassWebBackdropStyle } from '../theme/glassPanel';

export type GlassButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'destructive';
export type GlassButtonSize = 'md' | 'lg';

type Props = {
  onPress: () => void;
  disabled?: boolean;
  variant?: GlassButtonVariant;
  size?: GlassButtonSize;
  label?: string;
  children?: ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
};

const SIZE_PAD = {
  md: { vertical: 14, horizontal: 20, fontSize: 15 },
  lg: { vertical: 18, horizontal: 24, fontSize: 16 },
} as const;

function resolveRadius(variantRadius: number, contentStyle?: StyleProp<ViewStyle>): number {
  const flat = StyleSheet.flatten(contentStyle);
  const r = flat?.borderRadius;
  return typeof r === 'number' ? r : variantRadius;
}

const variantStyles = {
  primary: {
    radius: 16,
    blur: GLASS_BUTTON.blurIntensityActive,
    border: GLASS_BUTTON.border,
    textColor: '#f8fafc',
    fontWeight: GLASS_BUTTON.fontWeightEmphasis,
    surface: Platform.select({
      web: { backgroundColor: GLASS_BUTTON.primaryWebBg, ...glassWebBackdropStyle },
      default: { backgroundColor: GLASS_BUTTON.primaryBg },
    }),
  },
  secondary: {
    radius: 14,
    blur: GLASS_BUTTON.blurIntensityIdle,
    border: GLASS_BUTTON.border,
    textColor: GLASS_BUTTON.textActive,
    fontWeight: GLASS_BUTTON.fontWeight,
    surface: Platform.select({
      web: { backgroundColor: GLASS_BUTTON.softWebBg, ...glassWebBackdropStyle },
      default: { backgroundColor: GLASS_BUTTON.softBg },
    }),
  },
  soft: {
    radius: 14,
    blur: GLASS_BUTTON.blurIntensityIdle,
    border: GLASS_BUTTON.border,
    textColor: GLASS_BUTTON.textIdle,
    fontWeight: GLASS_BUTTON.fontWeight,
    surface: Platform.select({
      web: { backgroundColor: GLASS_BUTTON.softWebBg, ...glassWebBackdropStyle },
      default: { backgroundColor: GLASS_BUTTON.softBg },
    }),
  },
  ghost: {
    radius: 14,
    blur: 40,
    border: 'rgba(255, 255, 255, 0.16)',
    textColor: GLASS_BUTTON.textMutedIdle,
    fontWeight: GLASS_BUTTON.fontWeight,
    surface: Platform.select({
      web: { backgroundColor: GLASS_BUTTON.ghostBg, ...glassWebBackdropStyle },
      default: { backgroundColor: GLASS_BUTTON.ghostBg },
    }),
  },
  destructive: {
    radius: 14,
    blur: GLASS_BUTTON.blurIntensityIdle,
    border: 'rgba(248, 113, 113, 0.3)',
    textColor: '#b91c1c',
    fontWeight: GLASS_BUTTON.fontWeightEmphasis,
    surface: Platform.select({
      web: { backgroundColor: GLASS_BUTTON.destructiveWebBg, ...glassWebBackdropStyle },
      default: { backgroundColor: GLASS_BUTTON.destructiveBg },
    }),
  },
} as const;

export function GlassButton({
  onPress,
  disabled,
  variant = 'secondary',
  size = 'md',
  label,
  children,
  loading,
  fullWidth,
  style,
  contentStyle,
  textStyle,
  accessibilityLabel,
}: Props) {
  const pad = SIZE_PAD[size];
  const variantStyle = variantStyles[variant];
  const radius = resolveRadius(variantStyle.radius, contentStyle);
  const flatContent = StyleSheet.flatten(contentStyle);
  const { borderRadius: _ignored, ...contentLayout } = flatContent ?? {};

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading }}
      style={({ pressed }) => [
        styles.hit,
        variantStyle.surface,
        {
          borderRadius: radius,
          borderColor: variantStyle.border,
        },
        fullWidth && styles.hitFullWidth,
        style,
        (disabled || loading) && styles.hitDisabled,
        pressed && !disabled && !loading && styles.hitPressed,
      ]}
    >
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={variantStyle.blur}
          tint="light"
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      ) : null}
      <View
        style={[
          styles.inner,
          {
            paddingVertical: pad.vertical,
            paddingHorizontal: pad.horizontal,
          },
          contentLayout,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={variantStyle.textColor} />
        ) : children ? (
          children
        ) : (
          <Text
            style={[
              styles.label,
              {
                color: variantStyle.textColor,
                fontSize: pad.fontSize,
                fontWeight: variantStyle.fontWeight,
              },
              textStyle,
            ]}
          >
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    position: 'relative',
    overflow: 'hidden',
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth + 0.5,
    ...Platform.select({
      ios: {
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: { elevation: 2 },
      default: {},
    }),
  },
  hitFullWidth: {
    alignSelf: 'stretch',
    width: '100%',
  },
  hitDisabled: { opacity: 0.48 },
  hitPressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  inner: {
    position: 'relative',
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    backgroundColor: 'transparent',
  },
  label: {
    textAlign: 'center',
    letterSpacing: GLASS_BUTTON.letterSpacing,
  },
});
