/**
 * 결과 등 긴 스크롤 화면용 — scrollY(Animated.Value)에 연동해
 * 큰 제목 히어로 접힘 + 스크롤 시 상단에 고정(Sticky)되는 제목줄.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SEMI } from '../theme/semiDarkTheme';

const RESULT_TOP_TITLE_COLOR = '#FFFFFF';

export type CollapsibleLeftActionIcon = 'edit' | 'equalizer';

function CollapsibleLeftActionGlyph({
  icon,
  color,
  size,
}: {
  icon: CollapsibleLeftActionIcon;
  color: string;
  size: number;
}) {
  if (icon === 'equalizer') {
    return <SimpleLineIcons name="equalizer" size={size} color={color} />;
  }
  return <MaterialIcons name="edit" size={size} color={color} />;
}

const STICKY_SIDE_ACTION_W = 44;

export const COLLAPSIBLE_HEADER_RANGE = 72;
export const COLLAPSIBLE_HEADER_HERO_MIN = 84;
/** Sticky 네이비 배경 상한 — 0.3이면 스크롤 시 배경 콘텐츠 약 70% 노출 */
export const COLLAPSIBLE_STICKY_BG_MAX_OPACITY_RESULT = 0.3;

function interpolates(scrollY: Animated.Value, stickyBgMaxOpacity = 1) {
  const r = COLLAPSIBLE_HEADER_RANGE;
  const bgCap = Math.min(1, Math.max(0, stickyBgMaxOpacity));
  return {
    /** Sticky 바 네이비 배경 — bgCap 으로 상한(복권결과 0.3) */
    stickyBgOpacity: scrollY.interpolate({
      inputRange: [0, r * 0.12, r * 0.4, r],
      outputRange: [0, 0.35 * bgCap, 0.88 * bgCap, bgCap],
      extrapolate: 'clamp',
    }),
    /** Sticky 제목·아이콘 대비 — 배경보다 선명하게 유지 */
    stickyTitleOpacity: scrollY.interpolate({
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
  /** 좌측 편집(구독 설정 등) — 항상 보이며 centerTitle 과 함께 쓰면 제목 가운데 정렬 */
  onEditPress?: () => void;
  editAccessibilityLabel?: string;
  /** 좌측 액션 아이콘 — 기본 `edit` */
  leftActionIcon?: CollapsibleLeftActionIcon;
  /**
   * Sticky 네이비 배경 최대 불투명도(0–1).
   * 복권결과는 `COLLAPSIBLE_STICKY_BG_MAX_OPACITY_RESULT`(0.3) 권장.
   */
  stickyBgMaxOpacity?: number;
  /** 복권결과: 상단 고정 흰색 제목 + 상단 다크 그라데이션 */
  fixedTopTitle?: boolean;
};

export function CollapsibleStickyBar({
  scrollY,
  title,
  centerTitle = false,
  onBackPress,
  backAccessibilityLabel = '이전 화면으로 돌아가기',
  onEditPress,
  editAccessibilityLabel = '구독 설정 화면으로 이동',
  leftActionIcon = 'edit',
  stickyBgMaxOpacity = 1,
  fixedTopTitle = false,
}: CollapsibleStickyBarProps) {
  const i = interpolates(scrollY, stickyBgMaxOpacity);
  const stickyBgTranslucent = stickyBgMaxOpacity < 0.95;
  const titleCentered = centerTitle || !!onEditPress;
  const hasLeftAction = !!onBackPress || !!onEditPress;
  const headerIconColor = fixedTopTitle ? RESULT_TOP_TITLE_COLOR : SEMI.onHeader;
  const titleOpacity = fixedTopTitle ? 1 : i.stickyTitleOpacity;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.stickyShell,
        titleCentered && styles.stickyShellCentered,
        fixedTopTitle && styles.stickyShellFixedTop,
      ]}
    >
      {fixedTopTitle ? (
        <LinearGradient
          colors={[
            'rgba(0, 5, 18, 0.76)',
            'rgba(0, 5, 18, 0.68)',
            'rgba(0, 8, 24, 0.2)',
            'transparent',
          ]}
          locations={[0, 0.42, 0.72, 1]}
          style={styles.stickyTopGradient}
          pointerEvents="none"
        />
      ) : (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.stickyBgLayer,
            stickyBgTranslucent && styles.stickyBgLayerTranslucent,
            { opacity: i.stickyBgOpacity },
          ]}
        />
      )}
      <View style={[styles.stickyRow, titleCentered && styles.stickyRowTitleCentered]}>
        {onBackPress ? (
          <Pressable
            onPress={onBackPress}
            style={({ pressed }) => [styles.stickySideAction, pressed && styles.stickySideActionPressed]}
            accessibilityRole="button"
            accessibilityLabel={backAccessibilityLabel}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={24} color={headerIconColor} />
          </Pressable>
        ) : onEditPress ? (
          <Pressable
            onPress={onEditPress}
            style={({ pressed }) => [styles.stickySideAction, pressed && styles.stickySideActionPressed]}
            accessibilityRole="button"
            accessibilityLabel={editAccessibilityLabel}
            hitSlop={8}
          >
            <CollapsibleLeftActionGlyph icon={leftActionIcon} size={22} color={headerIconColor} />
          </Pressable>
        ) : null}
        {titleCentered && !hasLeftAction ? <View style={styles.stickySideSpacer} /> : null}
        {titleCentered ? (
          <View
            style={[
              styles.stickyTitleOverlayWrap,
              !hasLeftAction && styles.stickyTitleOverlayWrapBalanced,
            ]}
            pointerEvents="none"
          >
            <Animated.Text
              style={[
                styles.stickyTitleOverlay,
                fixedTopTitle && styles.stickyTitleOverlayFixed,
                { opacity: titleOpacity },
              ]}
              numberOfLines={1}
            >
              {title}
            </Animated.Text>
          </View>
        ) : (
          <Animated.Text
            style={[
              styles.stickyTitle,
              fixedTopTitle && styles.stickyTitleFixed,
              { opacity: titleOpacity },
              onBackPress && styles.stickyTitleWithBack,
            ]}
            numberOfLines={1}
          >
            {title}
          </Animated.Text>
        )}
        {titleCentered ? <View style={styles.stickySideSpacer} /> : null}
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
  /** 좌측 편집 — centerTitle 과 함께 사용 */
  onEditPress?: () => void;
  editAccessibilityLabel?: string;
  leftActionIcon?: CollapsibleLeftActionIcon;
};

export function CollapsibleHeroTitle({
  scrollY,
  title,
  subtitle,
  centerTitle = false,
  onEditPress,
  editAccessibilityLabel = '구독 설정 화면으로 이동',
  leftActionIcon = 'edit',
}: CollapsibleHeroTitleProps) {
  const i = interpolates(scrollY);
  const titleCentered = centerTitle || !!onEditPress;

  return (
    <View style={[styles.hero, { minHeight: COLLAPSIBLE_HEADER_HERO_MIN }]}>
      <View style={[styles.heroRow, titleCentered && styles.heroRowCentered]}>
        {onEditPress ? (
          <Pressable
            onPress={onEditPress}
            style={({ pressed }) => [styles.heroSideAction, pressed && styles.heroSideActionPressed]}
            accessibilityRole="button"
            accessibilityLabel={editAccessibilityLabel}
            hitSlop={8}
          >
            <CollapsibleLeftActionGlyph
              icon={leftActionIcon}
              size={24}
              color={SEMI.goldTextOnWhite}
            />
          </Pressable>
        ) : null}
        <Animated.View
          style={[
            styles.heroTextBlock,
            titleCentered && styles.heroTextBlockCentered,
            {
              opacity: i.bigTitleOpacity,
              transform: [{ translateY: i.bigTitleTranslateY }, { scale: i.bigTitleScale }],
            },
          ]}
        >
          <Text style={[styles.heroTitle, titleCentered && styles.heroTitleCentered]}>{title}</Text>
          <Text style={[styles.heroSubtitle, titleCentered && styles.heroSubtitleCentered]}>
            {subtitle}
          </Text>
        </Animated.View>
        {onEditPress ? <View style={styles.heroSideSpacer} /> : null}
      </View>
    </View>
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
  stickyShellFixedTop: {
    minHeight: 56,
    paddingBottom: 10,
  },
  stickyTopGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  stickyBgLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SEMI.collapsibleHeaderBg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: SEMI.collapsibleHeaderBorder,
  },
  stickyBgLayerTranslucent: {
    borderBottomColor: 'rgba(248, 250, 252, 0.08)',
  },
  stickyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stickyRowTitleCentered: {
    position: 'relative',
    minHeight: 44,
  },
  stickySideAction: {
    width: STICKY_SIDE_ACTION_W,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  stickySideActionPressed: {
    opacity: 0.55,
  },
  stickySideSpacer: {
    width: STICKY_SIDE_ACTION_W,
    minHeight: 44,
  },
  stickyTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: SEMI.onHeader,
  },
  stickyTitleOverlayWrap: {
    position: 'absolute',
    left: STICKY_SIDE_ACTION_W,
    right: STICKY_SIDE_ACTION_W,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stickyTitleOverlayWrapBalanced: {
    left: 16,
    right: 16,
  },
  stickyTitleOverlay: {
    width: '100%',
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
    color: SEMI.onHeader,
  },
  stickyTitleOverlayFixed: {
    fontSize: 18,
    fontWeight: 'bold',
    color: RESULT_TOP_TITLE_COLOR,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  stickyTitleFixed: {
    fontWeight: 'bold',
    color: RESULT_TOP_TITLE_COLOR,
  },
  stickyTitleWithBack: {
    paddingRight: 4,
  },
  hero: {
    marginBottom: 4,
    justifyContent: 'center',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroRowCentered: {
    alignItems: 'center',
  },
  heroSideAction: {
    width: STICKY_SIDE_ACTION_W,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSideActionPressed: {
    opacity: 0.55,
  },
  heroSideSpacer: {
    width: STICKY_SIDE_ACTION_W,
    minHeight: 44,
  },
  heroTextBlock: {
    flex: 1,
    justifyContent: 'center',
  },
  heroTextBlockCentered: {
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
