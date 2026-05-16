import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { sanitizeStoredAuthSession, supabase } from '../lib/supabase';
import { LUCKY_BALL_COLORS } from '../lib/dreamFortune';
import {
  type DreamJournalRow,
  fetchDreamJournalForUser,
  getDreamJournalTexts,
  getJournalRecommendSnapshot,
} from '../lib/dreamsRepository';
import { AppHeaderBrand, getAppHeaderScrollContentPaddingTop } from '../components/AppHeaderBrand';
import { CollapsibleStickyBar } from '../components/CollapsibleScrollHeader';
import { JOURNAL_SCREEN_CHROME } from '../navigation/resultScreenChrome';
import { appStyles } from '../styles/appStyles';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GLASS_BUTTON } from '../theme/glassButton';
import { SEMI } from '../theme/semiDarkTheme';

export type MyDreamJournalScreenProps = {
  session: Session | null;
  onBack: () => void;
  onMainScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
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

export function MyDreamJournalScreen({ session, onBack, onMainScroll }: MyDreamJournalScreenProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [rows, setRows] = useState<DreamJournalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: false,
        listener: onMainScroll,
      }),
    [onMainScroll, scrollY],
  );

  const userId = session?.user?.id;

  const load = useCallback(async () => {
    if (!userId) {
      setRows([]);
      setError(null);
      setLoading(false);
      return;
    }
    const active = await sanitizeStoredAuthSession(supabase);
    const uid = active?.user?.id;
    if (!uid) {
      setRows([]);
      setError('세션이 만료되었습니다. 다시 로그인해 주세요.');
      setLoading(false);
      return;
    }
    const { data, error: fetchErr } = await fetchDreamJournalForUser(supabase, uid);
    setRows(data);
    setError(fetchErr);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load, userId]);

  const scrollRefresh =
    userId != null ? (
      <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={SEMI.gold} />
    ) : undefined;

  return (
      <View style={styles.shellRelative}>
        <View style={appStyles.appHeaderFixedWrap} pointerEvents="box-none">
          <AppHeaderBrand showBranding={false} resultTopShade />
        </View>
        <CollapsibleStickyBar
          scrollY={scrollY}
          title={JOURNAL_SCREEN_CHROME.screenTitle}
          onBackPress={onBack}
          backAccessibilityLabel="이전 화면으로 돌아가기"
          centerTitle={JOURNAL_SCREEN_CHROME.centerTitle}
          stickyBgMaxOpacity={JOURNAL_SCREEN_CHROME.stickyBgMaxOpacity}
          fixedTopTitle={JOURNAL_SCREEN_CHROME.fixedTopTitle}
        />
        <Animated.ScrollView
          style={[appStyles.mainScroll, appStyles.collapsibleScreenScrollHost]}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            appStyles.collapsibleScreenScrollContent,
            { paddingTop: getAppHeaderScrollContentPaddingTop(windowHeight) },
          ]}
          refreshControl={scrollRefresh}
        >
          <View style={[appStyles.collapsibleScrollBody, appStyles.resultScrollBody]}>
          {!session?.user ? (
            <View style={styles.centerBox}>
              <Text style={styles.emptyGlyph}>✦</Text>
              <Text style={styles.emptyTitle}>Lich su so may man</Text>
              <Text style={styles.emptySub}>로그인하면 과거 꿈 기록을 볼 수 있어요.</Text>
            </View>
          ) : loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={SEMI.gold} />
              <Text style={styles.loadingText}>Dang tai…</Text>
            </View>
          ) : (
            <>
              {error ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {rows.length === 0 ? (
                <View style={styles.centerBox}>
                  <Text style={styles.emptyGlyph}>☽</Text>
                  <Text style={styles.emptyTitle}>Chua co giac mo</Text>
                  <Text style={styles.emptySub}>꿈해몽을 저장하면 여기에 쌓여요.</Text>
                </View>
              ) : (
                rows.map((row) => {
                  const snap = getJournalRecommendSnapshot(row);
                  const texts = getDreamJournalTexts(row);
                  return (
                    <GlassPanel key={row.id} style={appStyles.resultSection}>
                      <View style={styles.cardAccent} />
                      {row.image_url ? (
                        <View style={styles.cardHeroBleed}>
                          <Image
                            source={{ uri: row.image_url }}
                            style={styles.cardHeroImage}
                            resizeMode="cover"
                          />
                        </View>
                      ) : null}
                      <View style={styles.cardContent}>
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
                          <Text style={styles.blockBody}>
                            {texts.reasonKo.trim() ? texts.reasonKo : '—'}
                          </Text>
                          {texts.reasonVi.trim() ? (
                            <>
                              <Text style={styles.blockLabelVi}>Tiếng Việt</Text>
                              <Text style={styles.blockBodyVi}>{texts.reasonVi}</Text>
                            </>
                          ) : null}
                        </View>
                      </View>
                    </GlassPanel>
                  );
                })
              )}
            </>
          )}
        </View>
        </Animated.ScrollView>
      </View>
  );
}

const styles = StyleSheet.create({
  shellRelative: {
    flex: 1,
    position: 'relative',
  },
  centerBox: {
    minHeight: 200,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
    paddingVertical: 32,
    gap: 10,
  },
  emptyGlyph: {
    color: SEMI.goldTextOnWhite,
    fontSize: 42,
    fontWeight: '300',
    opacity: 0.9,
  },
  emptyTitle: {
    color: SEMI.bodyText,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  emptySub: {
    color: SEMI.bodyMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: SEMI.letterSpacingBody,
  },
  loadingText: {
    color: SEMI.bodyMuted,
    fontSize: 13,
    marginTop: 8,
    fontWeight: '600',
  },
  errorBanner: {
    backgroundColor: SEMI.luckRedSoft,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.35)',
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    color: SEMI.luckRed,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: SEMI.letterSpacingBody,
  },
  cardAccent: {
    height: 3,
    marginHorizontal: -16,
    marginTop: -16,
    marginBottom: 12,
    backgroundColor: SEMI.gold,
    opacity: 0.9,
  },
  cardContent: {
    gap: 10,
  },
  /** resultSection 패딩 안쪽 — 이미지는 카드 가로 전체(복권결과 섹션과 동일 외곽선) */
  cardHeroBleed: {
    marginHorizontal: -16,
    marginBottom: 12,
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    backgroundColor: GLASS_BUTTON.inputBg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: SEMI.cardBorder,
  },
  cardHeroImage: {
    width: '100%',
    height: '100%',
  },
  dateText: {
    color: SEMI.bodyMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  interpretBlock: {
    gap: 6,
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: SEMI.cardBorder,
  },
  inputBlockTop: {
    gap: 6,
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: SEMI.cardBorder,
  },
  blockLabel: {
    color: SEMI.goldTextOnWhite,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  blockLabelMuted: {
    color: SEMI.bodyMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  blockLabelVi: {
    color: SEMI.goldTextOnWhite,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 8,
    opacity: 0.95,
  },
  blockBody: {
    color: SEMI.bodyText,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: SEMI.letterSpacingBody,
  },
  blockBodyVi: {
    color: SEMI.bodyMuted,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: SEMI.letterSpacingBody,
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
    borderColor: SEMI.cardBorderStrong,
    backgroundColor: SEMI.bodyBg,
  },
  badgeGold: {
    borderColor: 'rgba(212, 175, 55, 0.55)',
    backgroundColor: 'rgba(197, 160, 0, 0.1)',
  },
  badgeText: {
    color: SEMI.bodyText,
    fontSize: 11,
    fontWeight: '800',
  },
  badgeTextGold: {
    color: SEMI.goldTextOnWhite,
    fontSize: 11,
    fontWeight: '800',
  },
  badgeVi: {
    flexBasis: '100%',
    color: SEMI.bodyMuted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: -2,
  },
  tradBlock: {
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(197, 160, 0, 0.08)',
    alignItems: 'center',
    gap: 4,
  },
  tradLabel: {
    color: SEMI.bodyMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  tradDigits: {
    color: SEMI.goldTextOnWhite,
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
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: SEMI.cardBorderStrong,
    backgroundColor: SEMI.bodyBg,
  },
  max3dChipText: {
    color: SEMI.bodyText,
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
  dreamSnippetTop: {
    color: SEMI.bodyText,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: SEMI.letterSpacingBody,
  },
});
