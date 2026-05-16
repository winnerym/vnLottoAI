import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LUCKY_BALL_COLORS } from '../lib/dreamFortune';
import {
  type DreamJournalRow,
  getDreamJournalTexts,
  getJournalRecommendSnapshot,
} from '../lib/dreamsRepository';
import { ScreenHeaderWithBack } from '../components/ScreenHeaderWithBack';
import { MysticStarfieldBackground } from '../components/MysticStarfieldBackground';
import { MYSTIC } from '../theme/mysticTheme';

export type DreamDetailScreenProps = {
  row: DreamJournalRow;
  onBack: () => void;
};

function formatDreamDate(iso: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d);
  } catch {
    return iso;
  }
}

function HeroImageSkeleton() {
  const opacity = useRef(new Animated.Value(0.38)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.72,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.32,
          duration: 650,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View style={[styles.heroSkeletonFill, { opacity }]} pointerEvents="none">
      <View style={styles.heroSkeletonShine} />
    </Animated.View>
  );
}

export function DreamDetailScreen({ row, onBack }: DreamDetailScreenProps) {
  const imageUri = typeof row.image_url === 'string' ? row.image_url.trim() : '';
  const hasImage = imageUri.length > 0;
  const [heroLoaded, setHeroLoaded] = useState(false);
  const [heroError, setHeroError] = useState(false);

  useEffect(() => {
    setHeroLoaded(false);
    setHeroError(false);
  }, [row.id, imageUri]);

  const snap = getJournalRecommendSnapshot(row);
  const texts = getDreamJournalTexts(row);

  return (
    <SafeAreaView style={styles.root}>
      <MysticStarfieldBackground />
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {hasImage ? (
          <View style={styles.heroWrap}>
            {!heroLoaded && !heroError ? <HeroImageSkeleton /> : null}
            {!heroError ? (
              <Image
                source={{ uri: imageUri }}
                style={[styles.heroImage, heroLoaded && styles.heroImageVisible]}
                resizeMode="cover"
                accessibilityLabel="꿈 관련 이미지"
                onLoad={() => {
                  setHeroLoaded(true);
                  setHeroError(false);
                }}
                onError={() => {
                  setHeroError(true);
                  setHeroLoaded(true);
                }}
              />
            ) : (
              <View style={styles.heroErrorBox}>
                <Text style={styles.heroErrorText}>이미지를 불러오지 못했습니다.</Text>
              </View>
            )}
            <Pressable
              onPress={onBack}
              style={({ pressed }) => [styles.heroBackBtn, pressed && styles.heroBackBtnPressed]}
              accessibilityRole="button"
              accessibilityLabel="이전 화면으로 돌아가기"
            >
              <Text style={styles.heroBackGlyph}>{'<-'}</Text>
            </Pressable>
          </View>
        ) : (
          <ScreenHeaderWithBack
            variant="mystic"
            onBack={onBack}
            title="꿈 상세"
            subtitle="Chi tiet giac mo"
            accessibilityLabel="나의 행운번호 기록으로 돌아가기"
          />
        )}

        {hasImage ? (
          <View style={styles.heroTitleBar}>
            <Text style={styles.heroTitle}>꿈 상세</Text>
            <Text style={styles.heroTitleVi}>Chi tiet giac mo</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.cardAccent} />
          <View style={styles.cardInner}>
            <View style={styles.inputBlockTop}>
              <Text style={styles.blockLabelMuted}>입력한 꿈 / Nội dung</Text>
              <Text style={styles.dreamSnippetTop}>{row.dream_content.trim()}</Text>
            </View>
            <Text style={styles.dateText}>{formatDreamDate(row.created_at)}</Text>
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{snap.modeLabelKo}</Text>
              </View>
              <View style={[styles.badge, styles.badgeGold]}>
                <Text style={styles.badgeTextGold}>{snap.gameLabel}</Text>
              </View>
              <Text style={styles.badgeVi}>{snap.modeLabelVi}</Text>
            </View>
            {snap.lotteryKind === 'traditional' && snap.traditionalSix ? (
              <View style={styles.tradBlock}>
                <Text style={styles.tradLabel}>6 số / 여섯 자리</Text>
                <Text style={styles.tradDigits}>{snap.traditionalSix}</Text>
              </View>
            ) : snap.max3dSets && snap.max3dSets.length === 3 ? (
              <View style={styles.max3dRow}>
                {snap.max3dSets.map((s, idx) => (
                  <View key={`${row.id}-m3-${idx}`} style={styles.max3dChip}>
                    <Text style={styles.max3dChipText}>{s}</Text>
                  </View>
                ))}
              </View>
            ) : snap.drawNumbers ? (
              <View style={styles.numsRow}>
                {snap.drawNumbers.map((num, idx) => {
                  const c = LUCKY_BALL_COLORS[idx % LUCKY_BALL_COLORS.length];
                  return (
                    <View
                      key={`${row.id}-n-${idx}`}
                      style={[styles.miniBall, { borderColor: c.border, backgroundColor: c.bg }]}
                    >
                      <Text style={[styles.miniBallText, { color: c.text }]}>
                        {String(num).padStart(2, '0')}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
            <View style={styles.interpretBlock}>
              <Text style={styles.blockLabel}>해몽 / Giải mã</Text>
              <Text style={styles.blockBody}>{texts.summary}</Text>
            </View>
            <View style={styles.interpretBlock}>
              <Text style={styles.blockLabel}>추천 근거 / Lý do gợi ý</Text>
              <Text style={styles.blockBody}>{texts.reasonKo.trim() ? texts.reasonKo : '—'}</Text>
              {texts.reasonVi.trim() ? (
                <>
                  <Text style={styles.blockLabelVi}>Tiếng Việt</Text>
                  <Text style={styles.blockBodyVi}>{texts.reasonVi}</Text>
                </>
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MYSTIC.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  heroWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#1e1b4b',
    position: 'relative',
  },
  heroSkeletonFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#312e81',
    overflow: 'hidden',
  },
  heroSkeletonShine: {
    position: 'absolute',
    left: '-40%',
    top: 0,
    bottom: 0,
    width: '45%',
    backgroundColor: 'rgba(196, 181, 253, 0.22)',
    transform: [{ skewX: '-12deg' }],
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 0,
  },
  heroImageVisible: {
    opacity: 1,
  },
  heroErrorBox: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 27, 75, 0.95)',
    paddingHorizontal: 20,
  },
  heroErrorText: {
    color: 'rgba(250, 245, 255, 0.75)',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  heroBackBtn: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 4,
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15, 10, 30, 0.55)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(250, 245, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  heroBackBtnPressed: {
    opacity: 0.75,
  },
  heroBackGlyph: {
    color: '#faf5ff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -1,
  },
  heroTitleBar: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(196, 181, 253, 0.2)',
    gap: 4,
  },
  heroTitle: {
    color: '#faf5ff',
    fontSize: 20,
    fontWeight: '800',
  },
  heroTitleVi: {
    color: 'rgba(233, 213, 255, 0.65)',
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    marginHorizontal: 14,
    marginTop: 14,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(30, 27, 75, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.35)',
  },
  cardAccent: {
    height: 3,
    backgroundColor: '#d4af37',
    opacity: 0.85,
  },
  cardInner: {
    padding: 14,
    gap: 10,
  },
  inputBlockTop: {
    gap: 6,
    marginBottom: 6,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(167, 139, 250, 0.3)',
  },
  blockLabelMuted: {
    color: 'rgba(250, 245, 255, 0.55)',
    fontSize: 11,
    fontWeight: '700',
  },
  dreamSnippetTop: {
    color: '#faf5ff',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
  },
  dateText: {
    color: 'rgba(250, 245, 255, 0.65)',
    fontSize: 12,
    fontWeight: '700',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(196, 181, 253, 0.55)',
    backgroundColor: 'rgba(15, 10, 30, 0.55)',
  },
  badgeGold: {
    borderColor: 'rgba(212, 175, 55, 0.65)',
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
  },
  badgeText: {
    color: '#e9d5ff',
    fontSize: 11,
    fontWeight: '800',
  },
  badgeTextGold: {
    color: '#fde68a',
    fontSize: 11,
    fontWeight: '800',
  },
  badgeVi: {
    flexBasis: '100%',
    color: 'rgba(233, 213, 255, 0.55)',
    fontSize: 10,
    fontWeight: '600',
    marginTop: -2,
  },
  tradBlock: {
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(15, 10, 30, 0.65)',
    alignItems: 'center',
    gap: 4,
  },
  tradLabel: {
    color: 'rgba(250, 245, 255, 0.6)',
    fontSize: 11,
    fontWeight: '700',
  },
  tradDigits: {
    color: '#fef3c7',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 4,
  },
  max3dRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  max3dChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.7)',
    backgroundColor: 'rgba(14, 165, 233, 0.15)',
  },
  max3dChipText: {
    color: '#e0f2fe',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
  },
  numsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'flex-start',
  },
  miniBall: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBallText: {
    fontSize: 13,
    fontWeight: '900',
  },
  interpretBlock: {
    gap: 6,
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(167, 139, 250, 0.25)',
  },
  blockLabel: {
    color: '#fde68a',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  blockLabelVi: {
    color: 'rgba(167, 243, 208, 0.95)',
    fontSize: 11,
    fontWeight: '800',
    marginTop: 8,
  },
  blockBody: {
    color: '#faf5ff',
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '600',
  },
  blockBodyVi: {
    color: 'rgba(209, 250, 229, 0.92)',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
});
