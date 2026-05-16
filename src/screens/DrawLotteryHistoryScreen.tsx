import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { isoToDdMmYyyy, normalizeUserOrApiDateToIso } from '../lib/lotteryDateFormat';
import { buildDreamHitNumberSet, isDreamHitDisplay } from '../lib/drawResultDreamHits';
import type { LuckyNumberResponse } from '../lib/dreamFortune';
import { formatBallWithMode, type PrizeDisplayMode } from '../lib/prizeTailFormat';
import { supabase } from '../lib/supabase';
import { AppHeaderBrand } from '../components/AppHeaderBrand';
import { CollapsibleHeroTitle, CollapsibleStickyBar } from '../components/CollapsibleScrollHeader';
import { PremiumDrawBall } from '../components/PremiumDrawBall';
import { ResultBottomTabBar, resultBottomTabBarChromeStyles } from '../components/ResultBottomTabBar';
import { GlassCard } from '../components/ui/GlassCard';
import { appStyles } from '../styles/appStyles';
import { MODERN_SPACE } from '../theme/modernLayout';
import {
  NavyGradientSelectChip,
  goldGradientActiveTextStyle,
} from '../components/NavyGradientSelectChip';
import { BUTTON_GRADIENT, BUTTON_GRADIENT_TEXT } from '../theme/buttonGradient';
import { SEMI } from '../theme/semiDarkTheme';

type DrawLotteryResultType = 'mega645' | 'power655' | 'keno' | 'max3d' | 'max3dpro';

export type LotteryResultHistoryRow = {
  id: number;
  draw_date: string;
  result_type: DrawLotteryResultType;
  draw_numbers: string[];
  draw_number_sets?: unknown;
  metadata?: unknown;
};

const PAGE_SIZE = 15;
/** 복권 결과 화면 `RESULT_TAB_BAR_OFF_Y` 와 동기 */
const HISTORY_TAB_BAR_OFF_Y = 118;

/** DB metadata.ky (회차) — 없으면 표시용 '-' */
function formatKy(metadata: unknown): string {
  if (!metadata || typeof metadata !== 'object') return '-';
  const rec = metadata as Record<string, unknown>;
  const ky = rec.ky;
  if (typeof ky === 'number' && Number.isFinite(ky)) return String(ky);
  if (typeof ky === 'string' && ky.trim()) return ky.trim();
  return '-';
}

export const DRAW_LOTTERY_TABS: { label: string; resultType: DrawLotteryResultType }[] = [
  { label: 'Mega 6/45', resultType: 'mega645' },
  { label: 'Power 6/55', resultType: 'power655' },
  { label: 'Keno', resultType: 'keno' },
  { label: 'Max 3D', resultType: 'max3d' },
  { label: 'Max 3D Pro', resultType: 'max3dpro' },
];

function getPrimaryDrawNumbers(row: LotteryResultHistoryRow): string[] {
  const sets = row.draw_number_sets;
  if (Array.isArray(sets) && sets.length > 0) {
    const first = sets[0];
    if (Array.isArray(first) && first.every((x) => typeof x === 'string')) return first as string[];
  }
  return row.draw_numbers ?? [];
}

function getDrawDisplayParts(row: LotteryResultHistoryRow): { main: string[]; bonus: string } {
  const seq = getPrimaryDrawNumbers(row).map((x) => String(x).trim()).filter(Boolean);
  if (row.result_type !== 'power655') return { main: seq, bonus: '' };
  const rec = row.metadata && typeof row.metadata === 'object' ? (row.metadata as Record<string, unknown>) : null;
  const metaMain =
    rec && Array.isArray(rec.main_numbers)
      ? rec.main_numbers.map((x) => String(x ?? '').trim()).filter(Boolean)
      : [];
  const metaBonus = rec && typeof rec.bonus_number === 'string' ? rec.bonus_number.trim() : '';
  const baseMain = metaMain.length >= 6 ? metaMain.slice(0, 6) : seq.slice(0, 6);
  const seqBonus = seq.length > baseMain.length ? seq[baseMain.length] : '';
  const bonus = seqBonus || metaBonus;
  return { main: baseMain, bonus };
}

function getMax3DRankRows(metadata: unknown): Array<{ label: string; nums: string[] }> {
  const rec = metadata && typeof metadata === 'object' ? (metadata as Record<string, unknown>) : null;
  const rank = rec && typeof rec.rank_numbers === 'object' ? (rec.rank_numbers as Record<string, unknown>) : null;
  if (!rank) return [];

  const norm = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.map((x) => String(x ?? '').replace(/[^\d]/g, '').trim()).filter(Boolean)
      : [];

  return [
    { label: '특별상', nums: norm(rank.special) },
    { label: '1등', nums: norm(rank.first) },
    { label: '2등', nums: norm(rank.second) },
    { label: '3등', nums: norm(rank.third) },
  ].filter((r) => r.nums.length > 0);
}

type FeedState = {
  items: LotteryResultHistoryRow[];
  offset: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string;
  loadedOnce: boolean;
};

function emptyFeed(): FeedState {
  return {
    items: [],
    offset: 0,
    hasMore: true,
    loading: false,
    loadingMore: false,
    error: '',
    loadedOnce: false,
  };
}

type Props = {
  initialLotteryLabel: string;
  prizeDisplayMode: PrizeDisplayMode;
  onBack: () => void;
  luckyResult?: LuckyNumberResponse | null;
  onTabHome: () => void;
  onTabDream: () => void;
  onTabUser: () => void;
};

export function DrawLotteryHistoryScreen({
  initialLotteryLabel,
  prizeDisplayMode,
  onBack,
  luckyResult = null,
  onTabHome,
  onTabDream,
  onTabUser,
}: Props) {
  const historyCollapsibleScrollY = useRef(new Animated.Value(0)).current;
  const historyTabBarTranslateY = useRef(new Animated.Value(HISTORY_TAB_BAR_OFF_Y)).current;
  const lastHistoryScrollY = useRef(0);
  const listRef = useRef<FlatList<LotteryResultHistoryRow>>(null);

  const historyTabBarOpacity = useMemo(
    () =>
      historyTabBarTranslateY.interpolate({
        inputRange: [0, HISTORY_TAB_BAR_OFF_Y],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
    [historyTabBarTranslateY],
  );

  const springHistoryTabBar = useCallback(
    (to: number) => {
      Animated.spring(historyTabBarTranslateY, {
        toValue: to,
        useNativeDriver: true,
        friction: 9,
        tension: 68,
      }).start();
    },
    [historyTabBarTranslateY],
  );

  const handleHistoryMainScroll = useCallback(
    (e: { nativeEvent: { contentOffset: { y: number } } }) => {
      const y = e.nativeEvent.contentOffset.y;
      const prev = lastHistoryScrollY.current;
      const dy = y - prev;
      lastHistoryScrollY.current = y;
      if (y < 18) {
        springHistoryTabBar(HISTORY_TAB_BAR_OFF_Y);
        return;
      }
      if (Math.abs(dy) < 8) return;
      if (dy > 0) {
        springHistoryTabBar(0);
      } else {
        springHistoryTabBar(HISTORY_TAB_BAR_OFF_Y);
      }
    },
    [springHistoryTabBar],
  );

  const onHistoryScrollAnimated = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: historyCollapsibleScrollY } } }], {
        useNativeDriver: false,
        listener: handleHistoryMainScroll,
      }),
    [handleHistoryMainScroll, historyCollapsibleScrollY],
  );

  const handleTabHomePress = useCallback(() => {
    try {
      historyCollapsibleScrollY.setValue(0);
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
    } catch {
      /* noop */
    }
    lastHistoryScrollY.current = 0;
    springHistoryTabBar(HISTORY_TAB_BAR_OFF_Y);
    onTabHome();
  }, [historyCollapsibleScrollY, onTabHome, springHistoryTabBar]);

  const orderedTabs = useMemo(() => {
    const tabs = DRAW_LOTTERY_TABS;
    const idx = tabs.findIndex((t) => t.label === initialLotteryLabel);
    if (idx <= 0) return [...tabs];
    return [tabs[idx], ...tabs.filter((_, i) => i !== idx)];
  }, [initialLotteryLabel]);

  const [tabIndex, setTabIndex] = useState(0);
  const active = orderedTabs[tabIndex];

  const [feeds, setFeeds] = useState<Record<DrawLotteryResultType, FeedState>>(() => ({
    mega645: emptyFeed(),
    power655: emptyFeed(),
    keno: emptyFeed(),
    max3d: emptyFeed(),
    max3dpro: emptyFeed(),
  }));

  const feedsRef = useRef(feeds);
  feedsRef.current = feeds;

  const inFlightRef = useRef<Partial<Record<DrawLotteryResultType, boolean>>>({});

  const loadDrawHistory = useCallback(
    async (resultType: DrawLotteryResultType, mode: 'initial' | 'more', opts?: { force?: boolean }) => {
      const force = opts?.force === true;
      if (inFlightRef.current[resultType]) return;

      const snapshot = feedsRef.current[resultType];
      let rangeStart = 0;

      if (mode === 'initial') {
        if (snapshot.loadedOnce && !force) return;
        rangeStart = 0;
      } else {
        if (
          !snapshot.loadedOnce ||
          snapshot.loadingMore ||
          snapshot.loading ||
          !snapshot.hasMore ||
          snapshot.error
        ) {
          return;
        }
        rangeStart = snapshot.items.length;
      }

      inFlightRef.current[resultType] = true;
      if (mode === 'initial' && force) {
        setFeeds((prev) => ({
          ...prev,
          [resultType]: { ...emptyFeed(), loading: true, loadingMore: false, error: '' },
        }));
      } else {
        setFeeds((prev) => {
          const cur = prev[resultType];
          return {
            ...prev,
            [resultType]: {
              ...cur,
              error: '',
              loading: mode === 'initial',
              loadingMore: mode === 'more',
            },
          };
        });
      }

      try {
        const { data, error } = await supabase
          .from('lottery_results')
          .select('id, draw_date, result_type, draw_numbers, draw_number_sets, metadata')
          .eq('result_type', resultType)
          .eq('region_key', '')
          .eq('province', '')
          .order('draw_date', { ascending: false })
          .range(rangeStart, rangeStart + PAGE_SIZE - 1);

        if (error) throw error;

        const mapped =
          ((data ?? []) as LotteryResultHistoryRow[]).map((row) => ({
            ...row,
            draw_date: normalizeUserOrApiDateToIso(row.draw_date),
          })) ?? [];

        const nextLen = mapped.length;

        setFeeds((prev) => {
          const cur = prev[resultType];
          const baseItems = mode === 'more' && cur.loadedOnce ? cur.items : [];
          const merged =
            mode === 'more' && cur.loadedOnce
              ? [...baseItems, ...mapped.filter((row) => !baseItems.some((b) => b.id === row.id))]
              : mapped;
          const nextHasMore = nextLen >= PAGE_SIZE;
          return {
            ...prev,
            [resultType]: {
              ...cur,
              items: merged,
              offset: merged.length,
              hasMore: nextHasMore,
              loading: false,
              loadingMore: false,
              error: '',
              loadedOnce: true,
            },
          };
        });
      } catch (e) {
        const message = e instanceof Error ? e.message : '목록을 불러오지 못했습니다.';
        setFeeds((prev) => ({
          ...prev,
          [resultType]: {
            ...prev[resultType],
            loading: false,
            loadingMore: false,
            error: message,
          },
        }));
      } finally {
        inFlightRef.current[resultType] = false;
      }
    },
    [],
  );

  useEffect(() => {
    void loadDrawHistory(active.resultType, 'initial');
  }, [active.resultType, loadDrawHistory]);

  useLayoutEffect(() => {
    historyCollapsibleScrollY.setValue(0);
    lastHistoryScrollY.current = 0;
    try {
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    } catch {
      /* noop */
    }
    historyTabBarTranslateY.setValue(HISTORY_TAB_BAR_OFF_Y);
  }, [active.resultType, tabIndex, historyCollapsibleScrollY, historyTabBarTranslateY]);

  const feed = feeds[active.resultType];

  const gridHeader = useMemo(
    () => (
      <View style={[styles.gridRow, styles.gridHeaderRow]}>
        <View style={[styles.gridColDate, styles.gridColPad, styles.gridHeaderPad]}>
          <Text style={styles.gridHeaderText}>날짜</Text>
        </View>
        <View style={[styles.gridColKy, styles.gridColPad, styles.gridHeaderPad]}>
          <Text style={styles.gridHeaderText}>회차</Text>
        </View>
        <View style={[styles.gridColNums, styles.gridColPad, styles.gridHeaderPad]}>
          <Text style={styles.gridHeaderText}>당첨번호</Text>
        </View>
      </View>
    ),
    [],
  );

  const showHistoryList = !feed.error && !(feed.loading && !feed.loadedOnce);

  const listHeader = useMemo(
    () => (
      <View style={styles.listHeaderRoot}>
        <CollapsibleHeroTitle
          scrollY={historyCollapsibleScrollY}
          title="추첨식 복권 히스토리"
          subtitle="Vietlott · 모두보기"
        />
        <View style={styles.tabBarOuter}>
          <GlassCard padded={false} style={styles.tabGlass}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabBarContent}
              style={styles.tabBarScroll}
            >
              {orderedTabs.map((tab, idx) => {
                const sel = idx === tabIndex;
                return (
                  <NavyGradientSelectChip
                    key={tab.resultType}
                    active={sel}
                    onPress={() => setTabIndex(idx)}
                    borderRadius={12}
                    paddingVertical={10}
                    paddingHorizontal={14}
                    style={styles.tabChip}
                  >
                    <Text
                      style={[styles.tabChipText, sel && goldGradientActiveTextStyle()]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                  </NavyGradientSelectChip>
                );
              })}
            </ScrollView>
          </GlassCard>
        </View>
        {feed.error ? (
          <View style={styles.centerMsg}>
            <Text style={styles.errorText}>{feed.error}</Text>
            <Pressable
              style={styles.retryBtn}
              onPress={() => {
                inFlightRef.current[active.resultType] = false;
                void loadDrawHistory(active.resultType, 'initial', { force: true });
              }}
            >
              <Text style={styles.retryBtnText}>다시 시도</Text>
            </Pressable>
          </View>
        ) : null}
        {!feed.error && feed.loading && !feed.loadedOnce ? (
          <View style={styles.centerMsg}>
            <ActivityIndicator size="large" color={SEMI.gold} />
            <Text style={styles.loadingLabel}>불러오는 중…</Text>
          </View>
        ) : null}
        {showHistoryList ? gridHeader : null}
      </View>
    ),
    [
      active.resultType,
      feed.error,
      feed.loading,
      feed.loadedOnce,
      gridHeader,
      historyCollapsibleScrollY,
      loadDrawHistory,
      orderedTabs,
      showHistoryList,
      tabIndex,
    ],
  );

  const onEndReached = useCallback(() => {
    if (feed.error || (feed.loading && !feed.loadedOnce)) return;
    void loadDrawHistory(active.resultType, 'more');
  }, [active.resultType, feed.error, feed.loadedOnce, feed.loading, loadDrawHistory]);

  const renderHistoryRow = ({ item, index }: { item: LotteryResultHistoryRow; index: number }) => {
    const drawParts = getDrawDisplayParts(item);
    const seq = drawParts.main;
    const rankRows =
      item.result_type === 'max3d' || item.result_type === 'max3dpro'
        ? getMax3DRankRows(item.metadata)
        : [];
    const ddmmyyyy = isoToDdMmYyyy(item.draw_date);
    const kyLabel = formatKy(item.metadata);
    const dense = seq.length > 10;
    const dreamHitSet = buildDreamHitNumberSet(luckyResult, item.result_type);
    return (
      <View style={[styles.gridRow, index % 2 === 1 && styles.gridRowAlt]}>
        <View style={[styles.gridColDate, styles.gridColPad]}>
          <Text style={styles.gridCellText} numberOfLines={2}>
            {ddmmyyyy || item.draw_date}
          </Text>
        </View>
        <View style={[styles.gridColKy, styles.gridColPad]}>
          <Text style={[styles.gridCellText, styles.gridCellKy]} numberOfLines={1}>
            {kyLabel}
          </Text>
        </View>
        <View style={[styles.gridColNums, styles.gridNumsInner]}>
          {rankRows.length > 0 ? (
            <View style={styles.rankListWrap}>
              {rankRows.map((r) => (
                <View key={`${item.id}-${r.label}`} style={styles.rankRow}>
                  <Text style={styles.rankLabel}>{r.label}</Text>
                  <View style={styles.rankBallsRow}>
                    {r.nums.map((num, ni) => {
                      const display = formatBallWithMode(num, prizeDisplayMode);
                      return (
                        <PremiumDrawBall
                          key={`${item.id}-${r.label}-${ni}`}
                          display={display}
                          variant="small"
                          dreamHit={isDreamHitDisplay(display, dreamHitSet)}
                        />
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          ) : seq.length === 0 ? (
            <Text style={styles.noNums}>-</Text>
          ) : (
            <View style={[styles.ballWrap, dense && styles.ballWrapDense]}>
              {seq.map((num, i) => {
                const display = formatBallWithMode(num, prizeDisplayMode);
                return (
                  <PremiumDrawBall
                    key={`${item.id}-${i}`}
                    display={display}
                    variant="small"
                    dreamHit={isDreamHitDisplay(display, dreamHitSet)}
                  />
                );
              })}
              {item.result_type === 'power655' ? (
                <>
                  <Text style={styles.powerPlusMark}>+</Text>
                  {(() => {
                    const bonusDisplay = formatBallWithMode(drawParts.bonus || '--', prizeDisplayMode);
                    return (
                      <PremiumDrawBall
                        display={bonusDisplay}
                        variant="small"
                        dreamHit={isDreamHitDisplay(bonusDisplay, dreamHitSet)}
                      />
                    );
                  })()}
                </>
              ) : null}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.mainShell}>
        <View style={styles.appHeaderFixedWrap} pointerEvents="box-none">
          <AppHeaderBrand showBranding={false} />
        </View>
        <CollapsibleStickyBar
          scrollY={historyCollapsibleScrollY}
          title="추첨식 히스토리 · vnLottoAI"
          onBackPress={onBack}
          backAccessibilityLabel="당첨 결과 화면으로 돌아가기"
        />
        <Animated.FlatList
          ref={listRef}
          style={[appStyles.mainScroll, styles.historyListHost]}
          data={showHistoryList ? feed.items : []}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderHistoryRow}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={
            showHistoryList && feed.loadedOnce && !feed.loading ? (
              <Text style={styles.emptyText}>등록된 회차가 없습니다.</Text>
            ) : null
          }
          onScroll={onHistoryScrollAnimated}
          scrollEventThrottle={16}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.35}
          ListFooterComponent={
            feed.loadingMore ? (
              <ActivityIndicator style={styles.footerSpinner} color={SEMI.gold} />
            ) : null
          }
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.historyListContent}
        />
        <Animated.View
          pointerEvents="box-none"
          style={[
            appStyles.resultBottomTabDock,
            resultBottomTabBarChromeStyles.shell,
            {
              opacity: historyTabBarOpacity,
              transform: [{ translateY: historyTabBarTranslateY }],
            },
          ]}
        >
          <ResultBottomTabBar
            activeTab="home"
            onPressHome={handleTabHomePress}
            onPressDream={onTabDream}
            onPressUser={onTabUser}
          />
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: SEMI.bodyBg,
  },
  mainShell: {
    flex: 1,
    position: 'relative',
  },
  historyListHost: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: MODERN_SPACE.screenX,
  },
  listHeaderRoot: {
    paddingBottom: 4,
  },
  appHeaderFixedWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
    ...Platform.select({ android: { elevation: 0 }, default: {} }),
  },
  tabBarOuter: {
    marginBottom: MODERN_SPACE.sectionGap,
  },
  tabGlass: {
    overflow: 'hidden',
  },
  tabBarScroll: {
    flexGrow: 0,
  },
  tabBarContent: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
    flexDirection: 'row',
  },
  tabChip: {
    flexShrink: 0,
  },
  tabChipText: {
    color: SEMI.bodyText,
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
  historyListContent: {
    paddingHorizontal: 0,
    paddingTop: 50,
    paddingBottom: 128,
    flexGrow: 1,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  gridRowAlt: {
    backgroundColor: '#f1f5f9',
  },
  gridHeaderRow: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: SEMI.cardBorder,
    paddingVertical: 2,
  },
  gridHeaderPad: {
    alignItems: 'center',
  },
  gridHeaderText: {
    color: SEMI.goldTextOnWhite,
    fontSize: 12,
    fontWeight: '800',
    width: '100%',
    textAlign: 'center',
  },
  gridColPad: {
    paddingVertical: 10,
    paddingHorizontal: 6,
    justifyContent: 'center',
  },
  gridColDate: {
    flex: 2,
    minWidth: 0,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: '#e5e7eb',
  },
  gridColKy: {
    flex: 2,
    minWidth: 0,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: '#e5e7eb',
  },
  gridColNums: {
    flex: 6,
    minWidth: 0,
  },
  gridNumsInner: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  gridCellText: {
    color: SEMI.bodyText,
    fontSize: 13,
    fontWeight: '600',
  },
  gridCellKy: {
    fontWeight: '800',
    textAlign: 'center',
  },
  ballWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  ballWrapDense: {
    gap: 6,
  },
  powerPlusMark: {
    color: SEMI.bodyText,
    fontSize: 16,
    fontWeight: '900',
    marginHorizontal: 2,
    alignSelf: 'center',
  },
  rankListWrap: {
    width: '100%',
    gap: 6,
  },
  rankRow: {
    gap: 2,
  },
  rankBallsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
    marginTop: 2,
  },
  rankLabel: {
    color: SEMI.goldTextOnWhite,
    fontSize: 12,
    fontWeight: '800',
  },
  rankNumbers: {
    color: SEMI.bodyText,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  noNums: {
    color: SEMI.bodyMuted,
    fontSize: 14,
  },
  centerMsg: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: MODERN_SPACE.screenX,
  },
  loadingLabel: {
    color: SEMI.bodyText,
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    color: SEMI.bodyMuted,
    marginTop: 24,
    fontSize: 15,
  },
  errorText: {
    color: SEMI.luckRed,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  retryBtn: {
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: BUTTON_GRADIENT.softBg,
    borderWidth: 1,
    borderColor: BUTTON_GRADIENT.softBorder,
  },
  retryBtnText: {
    color: BUTTON_GRADIENT_TEXT.onSoft,
    fontWeight: '800',
  },
  footerSpinner: {
    marginVertical: 16,
  },
});
