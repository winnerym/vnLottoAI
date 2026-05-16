/**
 * 결과 등 긴 스크롤 화면용 — scrollY(Animated.Value)에 연동해
 * 큰 제목 히어로 접힘 + 스크롤 시 상단에 고정(Sticky)되는 제목줄.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';

export const COLLAPSIBLE_HEADER_RANGE = 72;
export const COLLAPSIBLE_HEADER_HERO_MIN = 84;

function interpolates(scrollY: Animated.Value) {
  const r = COLLAPSIBLE_HEADER_RANGE;
  return {
    /** Sticky 바 배경·제목: 스크롤하면 상단에 붙으며 선명해짐 */
    stickyOpacity: scrollY.interpolate({
      inputRange: [0, r * 0.12, r * 0.4, r],
      outputRange: [0, 0.35, 0.88, 1],
      extrapolate: 'clamp',
    }),
    bigTitleOpacity: scrollY.interpolate({
      inputRange: [0, r * 0.45, r],
      outputRange: [1, 0.35, 0],
      extrapolate: 'clamp',
    }),
    bigTitleScale: scrollY.interpolate({
      inputRange: [0, r],
      outputRange: [1, 0.94],
      extrapolate: 'clamp',
    }),
    bigTitleTranslateY: scrollY.interpolate({
      inputRange: [0, r],
      outputRange: [0, -14],
      extrapolate: 'clamp',
    }),
  };
}

type CollapsibleStickyBarProps = {
  scrollY: Animated.Value;
  title: string;
  /** true면 제목을 바 중앙에 배치(복권 결과 등) */
  centerTitle?: boolean;
  /** 좌측 뒤로가기 — 배경·제목과 달리 항상 보이게(스크롤 상단에서도 탭 가능) */
  onBackPress?: () => void;
  backAccessibilityLabel?: string;
};

export function CollapsibleStickyBar({
  scrollY,
  title,
  centerTitle = false,
  onBackPress,
  backAccessibilityLabel = '이전 화면으로 돌아가기',
}: CollapsibleStickyBarProps) {
  const i = interpolates(scrollY);
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.stickyShell, centerTitle && styles.stickyShellCentered]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.stickyBgLayer, { opacity: i.stickyOpacity }]}
      />
      <View style={[styles.stickyRow, centerTitle && !onBackPress && styles.stickyRowCentered]}>
        {onBackPress ? (
          <Pressable
            onPress={onBackPress}
            style={({ pressed }) => [styles.stickyBackHit, pressed && styles.stickyBackHitPressed]}
            accessibilityRole="button"
            accessibilityLabel={backAccessibilityLabel}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={24} color={SEMI.onHeader} />
          </Pressable>
        ) : null}
        <Animated.Text
          style={[
            styles.stickyTitle,
            { opacity: i.stickyOpacity },
            onBackPress && styles.stickyTitleWithBack,
            centerTitle && styles.stickyTitleCentered,
          ]}
          numberOfLines={1}
        >
          {title}
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

type CollapsibleHeroTitleProps = {
  scrollY: Animated.Value;
  title: string;
  subtitle: string;
  /** true면 큰 제목·부제를 가운데 정렬 */
  centerTitle?: boolean;
};

export function CollapsibleHeroTitle({
  scrollY,
  title,
  subtitle,
  centerTitle = false,
}: CollapsibleHeroTitleProps) {
  const i = interpolates(scrollY);
  return (
    <Animated.View
      style={[
        styles.hero,
        centerTitle && styles.heroCentered,
        { minHeight: COLLAPSIBLE_HEADER_HERO_MIN },
        {
          opacity: i.bigTitleOpacity,
          transform: [{ translateY: i.bigTitleTranslateY }, { scale: i.bigTitleScale }],
        },
      ]}
    >
      <Text style={[styles.heroTitle, centerTitle && styles.heroTitleCentered]}>{title}</Text>
      <Text style={[styles.heroSubtitle, centerTitle && styles.heroSubtitleCentered]}>{subtitle}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stickyShell: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    minHeight: 52,
    justifyContent: 'flex-end',
    paddingBottom: 8,
    paddingLeft: 4,
    paddingRight: 16,
  },
  stickyShellCentered: {
    paddingLeft: 16,
    paddingRight: 16,
  },
  stickyBgLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SEMI.collapsibleHeaderBg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: SEMI.collapsibleHeaderBorder,
  },
  stickyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stickyRowCentered: {
    justifyContent: 'center',
  },
  stickyBackHit: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 2,
  },
  stickyBackHitPressed: {
    opacity: 0.55,
  },
  stickyTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: SEMI.onHeader,
  },
  stickyTitleCentered: {
    flex: 0,
    width: '100%',
    textAlign: 'center',
  },
  stickyTitleWithBack: {
    paddingRight: 4,
  },
  hero: {
    marginBottom: 4,
    justifyContent: 'center',
  },
  heroCentered: {
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: SEMI.goldTextOnWhite,
    letterSpacing: 0.2,
  },
  heroTitleCentered: {
    textAlign: 'center',
  },
  heroSubtitle: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '600',
    color: SEMI.bodyMuted,
    lineHeight: 21,
  },
  heroSubtitleCentered: {
    textAlign: 'center',
  },
});
