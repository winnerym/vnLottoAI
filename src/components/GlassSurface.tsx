import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GLASS_BUTTON } from '../theme/glassButton';
import { glassWebBackdropStyle } from '../theme/glassPanel';

type Props = {
  active: boolean;
  onPress: () => void;
  borderRadius: number;
  paddingVertical: number;
  paddingHorizontal: number;
  contentAlign?: 'center' | 'stretch';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'tab';
  accessibilityState?: { selected?: boolean };
};

export function GlassSurface({
  active,
  onPress,
  borderRadius,
  paddingVertical,
  paddingHorizontal,
  contentAlign = 'stretch',
  style,
  children,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
}: Props) {
  const alignItems = contentAlign === 'center' ? 'center' : 'stretch';
  const surface = active ? surfaces.active : surfaces.idle;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState ?? { selected: active }}
      style={({ pressed }) => [
        styles.shell,
        active && styles.shellActive,
        surface,
        { borderRadius },
        style,
        pressed && styles.shellPressed,
      ]}
    >
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={active ? GLASS_BUTTON.blurIntensityActive : GLASS_BUTTON.blurIntensityIdle}
          tint="light"
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      ) : null}
      <View
        style={[
          styles.inner,
          {
            paddingVertical,
            paddingHorizontal,
            alignItems,
          },
        ]}
      >
        {children}
      </View>
    </Pressable>
  );
}

const surfaces = {
  idle: Platform.select({
    web: {
      backgroundColor: GLASS_BUTTON.webIdleBg,
      borderColor: GLASS_BUTTON.border,
      ...glassWebBackdropStyle,
    },
    default: {
      backgroundColor: GLASS_BUTTON.idleBg,
      borderColor: GLASS_BUTTON.border,
    },
  }),
  active: Platform.select({
    web: {
      backgroundColor: GLASS_BUTTON.webActiveBg,
      borderColor: GLASS_BUTTON.borderActive,
      ...glassWebBackdropStyle,
    },
    default: {
      backgroundColor: GLASS_BUTTON.activeBg,
      borderColor: GLASS_BUTTON.borderActive,
    },
  }),
} as const;

const styles = StyleSheet.create({
  shell: {
    position: 'relative',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth + 0.5,
  },
  shellActive: {
    ...Platform.select({
      ios: {
        shadowColor: GLASS_BUTTON.accent,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.18,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
      web: {
        boxShadow: '0 2px 8px rgba(14, 165, 233, 0.15)',
      },
      default: {},
    }),
  },
  shellPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  inner: {
    position: 'relative',
    zIndex: 1,
    backgroundColor: 'transparent',
  },
});
