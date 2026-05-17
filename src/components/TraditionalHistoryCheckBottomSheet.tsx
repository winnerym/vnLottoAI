import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { isoToDdMmYyyy } from '../lib/lotteryDateFormat';
import {
  buildQuickSearchDetailTiers,
  PRIZE_SHORT_LABEL,
  type QuickSearchListItem,
  type TraditionalDrawRecord,
} from '../lib/traditionalQuickSearch';
import { GLASS_PANEL, glassWebBackdropStyle } from '../theme/glassPanel';
import { MODERN_SPACE } from '../theme/modernLayout';
import { SEMI } from '../theme/semiDarkTheme';
import type { RegionKey } from '../lib/provinceMatch';
import { PrizeClaimDeadlineBadge } from './PrizeClaimDeadlineBadge';
import { PulsingPrizeHitNumber } from './PulsingPrizeHitNumber';
import { ResultAdBannerSlot, RESULT_AD_BANNER_HEIGHT } from './ResultAdBannerSlot';

function regionViLabel(regionKey: RegionKey): string {
  if (regionKey === 'north') return 'Miền Bắc';
  if (regionKey === 'central') return 'Miền Trung';
  return 'Miền Nam';
}

/**
 * 빠른검색 바텀 시트 화면 분기
 * - NONE: 결과 0건
 * - LIST: 결과 2건 이상 → 날짜 리스트 후 상세 진입
 * - DETAIL: 상세 테이블 (1건이면 리스트 생략 후 자동 진입)
 */
type QuickSearchViewState = 'NONE' | 'LIST' | 'DETAIL';

/** 조회 완료 후 결과 개수에 따라 viewState·선택 회차 자동 결정 */
function routeViewAfterSearch(listItems: QuickSearchListItem[]): {
  viewState: QuickSearchViewState;
  selectedDrawId: string | null;
} {
  const n = listItems.length;
  if (n === 0) {
    return { viewState: 'NONE', selectedDrawId: null };
  }
  if (n === 1) {
    return { viewState: 'DETAIL', selectedDrawId: listItems[0]!.drawId };
  }
  return { viewState: 'LIST', selectedDrawId: null };
}

type Props = {
  visible: boolean;
  isLoading: boolean;
  hasRun: boolean;
  error: string;
  queryDigits: string;
  listItems: QuickSearchListItem[];
  drawById: Record<string, TraditionalDrawRecord>;
  onClose: () => void;
};

export function TraditionalHistoryCheckBottomSheet({
  visible,
  isLoading,
  hasRun,
  error,
  queryDigits,
  listItems,
  drawById,
  onClose,
}: Props) {
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight = Math.round(windowHeight * 0.9);
  const contentHeight = sheetHeight - RESULT_AD_BANNER_HEIGHT - 88;
  const slideY = useRef(new Animated.Value(sheetHeight)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const [viewState, setViewState] = useState<QuickSearchViewState>('LIST');
  const [selectedDrawId, setSelectedDrawId] = useState<string | null>(null);

  /** 2건 이상일 때만 상세 → 리스트 복귀 가능 (1건 직행 시 뒤로가기는 시트 닫기) */
  const canReturnToList = listItems.length >= 2;

  useEffect(() => {
    if (!visible) {
      slideY.setValue(sheetHeight);
      setViewState('LIST');
      setSelectedDrawId(null);
      return;
    }
    slideY.setValue(sheetHeight);
    Animated.spring(slideY, {
      toValue: 0,
      useNativeDriver: true,
      damping: 22,
      stiffness: 200,
    }).start();
  }, [visible, sheetHeight, slideY]);

  /** 조회 완료 시 results.length 기준으로 NONE / LIST / DETAIL 자동 전환 */
  useEffect(() => {
    if (!visible || !hasRun || isLoading || error) return;
    const routed = routeViewAfterSearch(listItems);
    setViewState(routed.viewState);
    setSelectedDrawId(routed.selectedDrawId);
    if (routed.viewState === 'DETAIL') {
      fadeAnim.setValue(1);
    }
  }, [visible, hasRun, isLoading, error, listItems, fadeAnim]);

  const dismiss = () => {
    Animated.timing(slideY, {
      toValue: sheetHeight,
      duration: 220,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  };

  const openDetail = (drawId: string) => {
    setSelectedDrawId(drawId);
    fadeAnim.setValue(0);
    setViewState('DETAIL');
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 280,
      useNativeDriver: true,
    }).start();
  };

  const backToList = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setViewState('LIST');
        setSelectedDrawId(null);
        fadeAnim.setValue(1);
      }
    });
  };

  /** 상세 화면 뒤로: 2건 이상이면 리스트, 1건 직행·0건이면 시트 닫기 */
  const handleDetailBack = () => {
    if (canReturnToList) {
      backToList();
    } else {
      dismiss();
    }
  };

  const selectedDraw = selectedDrawId ? drawById[selectedDrawId] : undefined;
  const detailTiers =
    selectedDraw && queryDigits.length === 6
      ? buildQuickSearchDetailTiers(selectedDraw, queryDigits)
      : [];

  const showResults = hasRun && !isLoading;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={dismiss}
          accessibilityRole="button"
          accessibilityLabel="결과 닫기"
        />
        <Animated.View
          style={[styles.sheet, { height: sheetHeight, transform: [{ translateY: slideY }] }]}
        >
          {Platform.OS !== 'web' ? (
            <BlurView intensity={72} tint="light" style={StyleSheet.absoluteFillObject} pointerEvents="none" />
          ) : null}
          <View style={[styles.sheetSurface, Platform.OS === 'web' ? glassWebBackdropStyle : null]}>
            <View style={styles.grabberRail}>
              <View style={styles.grabber} />
            </View>

            <View style={styles.sheetHeader}>
              {viewState === 'DETAIL' ? (
                <Pressable
                  onPress={handleDetailBack}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={canReturnToList ? '목록으로' : '닫기'}
                  style={({ pressed }) => [styles.backLink, pressed && styles.backLinkPressed]}
                >
                  <Text style={styles.backLinkText}>
                    {canReturnToList ? '‹ 목록' : '‹ 닫기'}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.sheetTitle}>빠른검색 결과</Text>
              )}
              <Pressable
                onPress={dismiss}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="닫기"
                style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
              >
                <Text style={styles.closeBtnText}>닫기</Text>
              </Pressable>
            </View>

            <View style={[styles.contentZone, { height: contentHeight }]}>
              {isLoading ? (
                <View style={styles.loadingBlock}>
                  <ActivityIndicator size="large" color={SEMI.gold} />
                  <Text style={styles.loadingTitle}>역대 당첨 기록을 조회하고 있습니다…</Text>
                  <Text style={styles.loadingSub}>번호 {queryDigits || '------'}</Text>
                </View>
              ) : null}

              {showResults && !!error ? <Text style={styles.errorText}>{error}</Text> : null}

              {showResults && !error && viewState === 'NONE' ? (
                <View style={styles.emptyWrap}>
                  <Text style={styles.emptyText}>매치되는 당첨 정보가 없습니다.</Text>
                </View>
              ) : null}

              {showResults && !error && viewState === 'LIST' ? (
                <ScrollView
                  style={styles.scroll}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator
                  keyboardShouldPersistTaps="handled"
                >
                  <>
                    <Text style={styles.leadText}>여러 개의 당첨 정보가 있습니다.</Text>
                    <Text style={styles.leadSub}>
                      날짜를 선택하면 해당 회차의 상세 당첨 내역을 볼 수 있어요.
                    </Text>
                    {listItems.map((item) => (
                        <Pressable
                          key={item.drawId}
                          onPress={() => openDetail(item.drawId)}
                          style={({ pressed }) => [
                            styles.listCard,
                            pressed && styles.listCardPressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`${item.date} ${item.province} 상세 보기`}
                        >
                          <View style={styles.listCardMain}>
                            <Text style={styles.listDate}>
                              {isoToDdMmYyyy(item.date) || item.date}
                            </Text>
                            <Text style={styles.listMeta}>
                              {item.region} · {item.province}
                            </Text>
                          </View>
                          <View style={styles.rankPill}>
                            <Text style={styles.rankPillText}>{item.rankLabelKo}</Text>
                          </View>
                          <Text style={styles.chevron}>›</Text>
                        </Pressable>
                      ))}
                  </>
                </ScrollView>
              ) : null}

              {showResults && !error && viewState === 'DETAIL' && selectedDraw ? (
                <Animated.View style={[styles.detailWrap, { opacity: fadeAnim }]}>
                  <View style={styles.detailHero}>
                    <Text style={styles.detailInputNumber}>입력번호 {queryDigits}</Text>
                    <Text style={styles.detailMeta}>
                      {regionViLabel(selectedDraw.regionKey)} · {selectedDraw.province} · 추첨일자 :{' '}
                      {isoToDdMmYyyy(selectedDraw.date) || selectedDraw.date}
                    </Text>
                  </View>
                  <PrizeClaimDeadlineBadge drawDate={selectedDraw.date} />
                  <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.detailScrollContent}
                    showsVerticalScrollIndicator
                  >
                    <View style={styles.table}>
                      <View style={styles.tableHeaderRow}>
                        <Text style={[styles.tableHeaderCell, styles.tierCol, styles.tableHeaderCenter]}>
                          G
                        </Text>
                        <Text style={[styles.tableHeaderCell, styles.numCol, styles.tableHeaderCenter]}>
                          Số
                        </Text>
                      </View>
                      {detailTiers.map((tier) => (
                        <View key={tier.tierKey} style={styles.tableRow}>
                          <View style={styles.tierCol}>
                            <Text style={styles.tierShort}>
                              {PRIZE_SHORT_LABEL[tier.tierKey]}
                            </Text>
                          </View>
                          <View style={[styles.numCol, styles.numCellWrap]}>
                            {tier.numbers.map((num, ni) =>
                              num.highlighted ? (
                                <PulsingPrizeHitNumber key={`${tier.tierKey}-${ni}`}>
                                  {num.text}
                                </PulsingPrizeHitNumber>
                              ) : (
                                <Text key={`${tier.tierKey}-${ni}`} style={styles.numToken}>
                                  {num.text}
                                </Text>
                              ),
                            )}
                          </View>
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                </Animated.View>
              ) : null}
            </View>

            <ResultAdBannerSlot />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const NEON = '#5eead4';
const NEON_GLOW = 'rgba(94, 234, 212, 0.35)';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 8, 24, 0.58)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth + 0.5,
    borderBottomWidth: 0,
    borderColor: GLASS_PANEL.border,
  },
  sheetSurface: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
  },
  grabberRail: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(94, 234, 212, 0.55)',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: MODERN_SPACE.screenX,
    paddingBottom: 8,
    minHeight: 40,
  },
  sheetTitle: {
    color: '#f8fafc',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  backLink: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  backLinkPressed: {
    opacity: 0.7,
  },
  backLinkText: {
    color: NEON,
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.45)',
    backgroundColor: 'rgba(94, 234, 212, 0.12)',
  },
  closeBtnPressed: {
    opacity: 0.85,
  },
  closeBtnText: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '700',
  },
  contentZone: {
    paddingHorizontal: MODERN_SPACE.screenX,
  },
  loadingBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 8,
  },
  loadingSub: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 14,
    fontWeight: '700',
    paddingVertical: 12,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 12,
    gap: 10,
  },
  leadText: {
    color: '#cbd5e1',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    marginBottom: 4,
  },
  leadSub: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 20,
    marginBottom: 8,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.22)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  listCardPressed: {
    backgroundColor: 'rgba(94, 234, 212, 0.12)',
    borderColor: 'rgba(94, 234, 212, 0.45)',
  },
  listCardMain: {
    flex: 1,
    minWidth: 0,
  },
  listDate: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '800',
  },
  listMeta: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  rankPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(94, 234, 212, 0.18)',
    borderWidth: 1,
    borderColor: NEON_GLOW,
  },
  rankPillText: {
    color: NEON,
    fontSize: 12,
    fontWeight: '800',
  },
  chevron: {
    color: '#64748b',
    fontSize: 22,
    fontWeight: '600',
  },
  detailWrap: {
    flex: 1,
  },
  detailHero: {
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  detailInputNumber: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  detailMeta: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  detailScrollContent: {
    paddingBottom: 16,
  },
  table: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.2)',
    overflow: 'hidden',
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(94, 234, 212, 0.1)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(94, 234, 212, 0.2)',
  },
  tableHeaderCell: {
    color: NEON,
    fontSize: 12,
    fontWeight: '800',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  tableHeaderCenter: {
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148, 163, 184, 0.15)',
    alignItems: 'flex-start',
  },
  tierCol: {
    width: 48,
    paddingVertical: 10,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numCol: {
    flex: 1,
  },
  tierShort: {
    color: '#f1f5f9',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  numCellWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  numToken: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
