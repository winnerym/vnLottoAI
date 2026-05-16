import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';

export type ScreenHeaderWithBackProps = {
  onBack: () => void;
  title: string;
  subtitle?: string;
  variant?: 'default' | 'mystic';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function ScreenHeaderWithBack({
  onBack,
  title,
  subtitle,
  variant = 'default',
  accessibilityLabel = '이전 화면으로 돌아가기',
  style,
}: ScreenHeaderWithBackProps) {
  const mystic = variant === 'mystic';
  const colors = mystic
    ? {
        back: '#e9d5ff',
        title: '#faf5ff',
        subtitle: 'rgba(233, 213, 255, 0.72)',
        border: 'rgba(196, 181, 253, 0.25)',
      }
    : {
        back: SEMI.bodyText,
        title: SEMI.bodyText,
        subtitle: SEMI.bodyMuted,
        border: SEMI.cardBorder,
      };

  return (
    <View
      style={[
        styles.row,
        mystic && styles.rowMystic,
        (mystic || colors.border !== 'transparent') && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      <Pressable
        onPress={onBack}
        style={({ pressed }) => [styles.backHit, pressed && styles.backHitPressed]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        <Text style={[styles.backGlyph, { color: colors.back }]}>{'<-'}</Text>
      </Pressable>
      {subtitle ? (
        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: colors.title }]} numberOfLines={2}>
            {title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.subtitle }]} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      ) : (
        <Text style={[styles.titleSingle, { color: colors.title }]} numberOfLines={2}>
          {title}
        </Text>
      )}
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 4,
  },
  rowMystic: {
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backHit: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  backHitPressed: {
    opacity: 0.55,
  },
  backGlyph: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -1,
  },
  titleCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  titleSingle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  spacer: {
    width: 44,
  },
});
