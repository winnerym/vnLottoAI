import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { createElement, useCallback, useMemo, useRef, type CSSProperties } from 'react';
import type { RefObject } from 'react';
import type { RegionKey } from '../lib/provinceMatch';
import type { PrizeDisplayMode } from '../lib/prizeTailFormat';
import { formatBallWithMode, formatPrizeValueWithMode } from '../lib/prizeTailFormat';
import {
  formatLocalIsoYmd,
  isoToDdMmYyyy,
  normalizeUserOrApiDateToIso,
  parseIsoToLocalDate,
} from '../lib/lotteryDateFormat';
import { getLuckyBallStyle } from '../lib/dreamFortune';
import { AppHeaderBrand, getAppHeaderScrollContentPaddingTop } from '../components/AppHeaderBrand';
import { CollapsibleStickyBar } from '../components/CollapsibleScrollHeader';
import { RESULT_SCREEN_CHROME } from '../navigation/resultScreenChrome';
import { AdmobTestBanner } from '../components/AdmobTestBanner';
import { LotteryResultBannerAd } from '../components/LotteryResultBannerAd';
import { ResultAdBannerSlot } from '../components/ResultAdBannerSlot';
import { SEMI } from '../theme/semiDarkTheme';
import { MODERN_SPACE } from '../theme/modernLayout';
import { appStyles as styles } from '../styles/appStyles';
import { FadeSlideIn } from '../components/ui/FadeSlideIn';
import { GlassCard } from '../components/ui/GlassCard';
import { GlassPanel } from '../components/ui/GlassPanel';
import { GlassButton } from '../components/GlassButton';
import { GoldGradientSurface, goldGradientActiveTextStyle } from '../components/GoldGradientSurface';
import { NavyGradientSegmentTabs } from '../components/NavyGradientSegmentTabs';
import { GLASS_BUTTON } from '../theme/glassButton';
import { GLASS_PANEL, glassWebBackdropStyle } from '../theme/glassPanel';
import { ResultFloatingTabDock } from '../navigation/TabNavigator';
import {
  DRAW_LOTTERY_RESULT_TYPES,
  LOTTERY_ICON_MAP,
  LOTTERY_TYPE_MAP,
  PRIZE_DISPLAY_SEGMENTS,
  PRIZE_FIELDS,
  PRIZE_SHORT_LABEL,
  PROVINCES,
  REGIONS,
  chunkPrizeTokens,
} from '../lib/vnLotteryCatalog';
import {
  formatDrawResultKy,
  getDrawDisplayParts,
  getKenoMeta,
  getMax3DSpecialNumbers,
} from '../lib/lotteryResultDisplay';
import type {
  LotteryResultRow,
  LotteryResultType,
  TraditionalBrowseScope,
} from '../types/lotteryResult';

const webDatePickerSheetInputStyle: CSSProperties = {
  width: '100%',
  minHeight: 48,
  fontSize: 18,
  fontWeight: 700,
  padding: '12px 14px',
  boxSizing: 'border-box',
  borderRadius: 12,
  border: `1px solid ${GLASS_PANEL.borderHairline}`,
  backgroundColor: GLASS_BUTTON.inputBg,
  color: SEMI.bodyText,
  ...glassWebBackdropStyle,
};

export type LotteryResultScreenProps = {
  resultMainScrollRef: RefObject<ScrollView | null>;
  /** Collapsible 헤더 scrollY — 미전달 시 화면 내부 Animated.Value 사용 */
  resultCollapsibleScrollY?: Animated.Value;
  handleResultMainScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  resultTabBarOpacity: Animated.AnimatedInterpolation<number>;
  resultTabBarTranslateY: Animated.Value;
  onResultTabHome: () => void;
  onResultTabDream: () => void;
  onResultTabUser: () => void;
  loginBottomSheet: React.ReactNode;

  onPressSubscribeChange: () => void;
  browseDisplayLabel: string;
  selectedDateInput: string;
  resultDatePickerOpen: boolean;
  provincePickerOpen: boolean;
  onOpenProvincePicker: () => void;
  onOpenResultDatePicker: () => void;
  onCloseResultDatePicker: () => void;
  onCloseProvincePicker: () => void;
  onChangeSelectedDateInput: (iso: string) => void;
  onPickBrowseRegion: (region: RegionKey) => void;
  onPickBrowseProvince: (region: RegionKey, province: string) => void;
  prizeDisplayMode: PrizeDisplayMode;
  onChangePrizeDisplayMode: (mode: PrizeDisplayMode) => void;
  isLoadingResults: boolean;
  traditionalRows: LotteryResultRow[];
  traditionalColumns: LotteryResultRow[];
  resultBrowseScope: TraditionalBrowseScope;
  resultBrowseRegion: RegionKey;
  resultBrowseProvince: string;
  resultBrowseRegionLabel: string;
  regionRankWidth: number;
  regionDataWidth: number;
  regionTableScrollContentStyle: { minWidth?: number; justifyContent?: 'center' };
  selectedLotteries: string[];
  drawRows: LotteryResultRow[];
  vietlottFallbackRows: Partial<Record<LotteryResultType, LotteryResultRow | null>>;
  onOpenVietlottHistory: (lotteryLabel: string) => void;
  resultError: string;
};

export function LotteryResultScreen({
  resultMainScrollRef,
  resultCollapsibleScrollY: resultCollapsibleScrollYProp,
  handleResultMainScroll,
  resultTabBarOpacity,
  resultTabBarTranslateY,
  onResultTabHome,
  onResultTabDream,
  onResultTabUser,
  loginBottomSheet,
  onPressSubscribeChange,
  browseDisplayLabel,
  selectedDateInput,
  resultDatePickerOpen,
  provincePickerOpen,
  onOpenProvincePicker,
  onOpenResultDatePicker,
  onCloseResultDatePicker,
  onCloseProvincePicker,
  onChangeSelectedDateInput,
  onPickBrowseRegion,
  onPickBrowseProvince,
  prizeDisplayMode,
  onChangePrizeDisplayMode,
  isLoadingResults,
  traditionalRows,
  traditionalColumns,
  resultBrowseScope,
  resultBrowseRegion,
  resultBrowseProvince,
  resultBrowseRegionLabel,
  regionRankWidth,
  regionDataWidth,
  regionTableScrollContentStyle,
  selectedLotteries,
  drawRows,
  vietlottFallbackRows,
  onOpenVietlottHistory,
  resultError,
}: LotteryResultScreenProps) {
  const { height: windowHeight } = useWindowDimensions();
  const internalCollapsibleScrollY = useRef(new Animated.Value(0)).current;
  const resultCollapsibleScrollY = resultCollapsibleScrollYProp ?? internalCollapsibleScrollY;
  const onResultMainScrollAnimated = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: resultCollapsibleScrollY } } }], {
        useNativeDriver: false,
        listener: handleResultMainScroll,
      }),
    [handleResultMainScroll, resultCollapsibleScrollY],
  );

  const prizeLinesForCell = useCallback(
    (value: unknown): string[] => {
      const rawLines = Array.isArray(value)
        ? value.map((v) => String(v ?? '').trim()).filter(Boolean)
        : String(value ?? '')
            .split(/\s+/)
            .map((v) => v.trim())
            .filter(Boolean);
      if (!rawLines.length) return ['-'];
      return rawLines.map((line) => formatPrizeValueWithMode(line, prizeDisplayMode));
    },
    [prizeDisplayMode],
  );

  const renderTraditionalPrizeCell = useCallback(
    (value: unknown, prizeKey: string) => {
      const highlightG8Db = prizeKey === 'giai8' || prizeKey === 'giaiDb';
      const tokens = prizeLinesForCell(value);
      if (!tokens.length || (tokens.length === 1 && tokens[0] === '-')) {
        return <Text style={styles.prizeGroupedSingle}>-</Text>;
      }
      if (resultBrowseScope === 'region') {
        return (
          <View style={[styles.prizeGroupedWrap, styles.prizeGroupedWrapStack]}>
            {tokens.map((t, ti) => (
              <Text
                key={ti}
                style={[
                  styles.prizeGroupedToken,
                  styles.prizeGroupedStackLine,
                  highlightG8Db && styles.prizeGroupedTokenG8Db,
                ]}
              >
                {t}
              </Text>
            ))}
          </View>
        );
      }
      const rows = chunkPrizeTokens(tokens);
      return (
        <View style={styles.prizeGroupedWrap}>
          {rows.map((row, ri) => (
            <View key={ri} style={styles.prizeGroupedRow}>
              {row.map((t, ti) => (
                <Text
                  key={`${ri}-${ti}`}
                  style={[styles.prizeGroupedToken, highlightG8Db && styles.prizeGroupedTokenG8Db]}
                >
                  {t}
                </Text>
              ))}
            </View>
          ))}
        </View>
      );
    },
    [prizeLinesForCell, resultBrowseScope],
  );

  return (
    <>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <View style={styles.mainShell}>
          <View style={styles.appHeaderFixedWrap} pointerEvents="box-none">
            <AppHeaderBrand showBranding={false} resultTopShade />
          </View>
          <CollapsibleStickyBar
            scrollY={resultCollapsibleScrollY}
            title={RESULT_SCREEN_CHROME.screenTitle}
            centerTitle={RESULT_SCREEN_CHROME.centerTitle}
            onEditPress={onPressSubscribeChange}
            editAccessibilityLabel="구독 설정 화면으로 이동"
            leftActionIcon="equalizer"
            stickyBgMaxOpacity={RESULT_SCREEN_CHROME.stickyBgMaxOpacity}
            fixedTopTitle={RESULT_SCREEN_CHROME.fixedTopTitle}
          />
          <Animated.ScrollView
            ref={resultMainScrollRef}
            style={[styles.mainScroll, styles.collapsibleScreenScrollHost]}
            keyboardShouldPersistTaps="handled"
            onScroll={onResultMainScrollAnimated}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.collapsibleScreenScrollContent,
              { paddingTop: getAppHeaderScrollContentPaddingTop(windowHeight) },
            ]}
          >
            <View style={[appStyles.collapsibleScrollBody, appStyles.resultScrollBody]}>
          <GlassPanel style={styles.resultSection}>
            <Text style={styles.resultSectionTitle}>표시 성·추첨일 / Tinh • Ngay</Text>
            <View style={styles.dateRow}>
              <Pressable
                onPress={onOpenProvincePicker}
                style={[
                  styles.dateInput,
                  styles.dateInputPressable,
                  styles.provinceComboFlex,
                  styles.provinceTriggerRow,
                ]}
                accessibilityRole="button"
                accessibilityLabel="전통복권 표시 지역 선택, 바텀시트에서 미 연과 성 선택"
              >
                <Text
                  style={[styles.dateInputDisplay, styles.provinceTriggerLabel]}
                  numberOfLines={2}
                >
                  {browseDisplayLabel}
                </Text>
                <Text style={styles.provinceFieldChevron}>▾</Text>
              </Pressable>
              <Pressable
                onPress={onOpenResultDatePicker}
                style={[styles.dateInput, styles.dateInputPressable, styles.provinceComboFlex]}
                accessibilityRole="button"
                accessibilityLabel="전통 복권 추첨일 선택"
              >
                <Text style={styles.dateInputDisplay}>
                  {selectedDateInput.trim()
                    ? isoToDdMmYyyy(selectedDateInput)
                    : '달력에서 날짜 선택'}
                </Text>
              </Pressable>
            </View>
            <Modal
              transparent
              animationType={Platform.OS === 'web' ? 'fade' : 'slide'}
              visible={resultDatePickerOpen}
              onRequestClose={onCloseResultDatePicker}
            >
              <View style={styles.provinceSheetRoot}>
                <Pressable
                  style={[StyleSheet.absoluteFill, styles.provinceSheetBackdrop]}
                  onPress={onCloseResultDatePicker}
                  accessibilityRole="button"
                  accessibilityLabel="닫기"
                />
                <View
                  style={[styles.provinceSheetCard, styles.datePickerBottomCard]}
                  pointerEvents="box-none"
                >
                  <View style={styles.provinceSheetGrabberRail}>
                    <View style={styles.provinceSheetGrabber} />
                  </View>
                  <Text style={styles.datePickerSheetTitle}>날짜 선택</Text>
                  {Platform.OS === 'web' ? (
                    <View style={styles.datePickerWebInputWrap}>
                      {createElement('input', {
                        type: 'date',
                        'aria-label': '전통 복권 추첨일 선택',
                        value: selectedDateInput.trim() ? selectedDateInput.trim().slice(0, 10) : '',
                        onChange: (e: { target?: { value?: string } }) => {
                          const v = e.target?.value;
                          const iso = normalizeUserOrApiDateToIso(v ?? '');
                          if (iso) onChangeSelectedDateInput(iso);
                        },
                        style: webDatePickerSheetInputStyle,
                      } as Record<string, unknown>)}
                    </View>
                  ) : (
                    <DateTimePicker
                      mode="date"
                      display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
                      value={parseIsoToLocalDate(selectedDateInput)}
                      onChange={(_, picked) => {
                        if (picked) onChangeSelectedDateInput(formatLocalIsoYmd(picked));
                      }}
                    />
                  )}
                  <GlassButton
                    label="완료"
                    onPress={onCloseResultDatePicker}
                    variant="secondary"
                    fullWidth
                    style={styles.datePickerDoneInSheet}
                  />
                </View>
              </View>
            </Modal>
            <Modal
              transparent
              animationType={Platform.OS === 'web' ? 'fade' : 'slide'}
              visible={provincePickerOpen}
              onRequestClose={onCloseProvincePicker}
            >
              <View style={styles.provinceSheetRoot}>
                <Pressable
                  style={[StyleSheet.absoluteFill, styles.provinceSheetBackdrop]}
                  onPress={onCloseProvincePicker}
                  accessibilityRole="button"
                  accessibilityLabel="닫기"
                />
                <View style={styles.provinceSheetCard}>
                  <View style={styles.provinceSheetGrabberRail}>
                    <View style={styles.provinceSheetGrabber} />
                  </View>
                  <Text style={styles.provinceSheetTitle}>표시 성 / Chọn tỉnh</Text>
                  <Text style={styles.provincePickerHint}>북부·중부·남부(miền)별 전통복권을 골라요</Text>
                  <ScrollView
                    style={styles.provincePickerScroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator
                  >
                    {REGIONS.map((region) => (
                      <View key={region.key} style={styles.provincePickerSection}>
                        <GoldGradientSurface
                          active={
                            resultBrowseScope === 'region' && resultBrowseRegion === region.key
                          }
                          onPress={() => onPickBrowseRegion(region.key)}
                          borderRadius={16}
                          paddingVertical={14}
                          paddingHorizontal={16}
                          style={styles.provincePickerRegionRow}
                        >
                          <Text
                            style={[
                              styles.provincePickerSectionTitle,
                              resultBrowseScope === 'region' &&
                                resultBrowseRegion === region.key &&
                                goldGradientActiveTextStyle(),
                            ]}
                          >
                            {region.ko}
                          </Text>
                        </GoldGradientSurface>
                        {PROVINCES[region.key].map((province) => {
                          const active =
                            resultBrowseScope === 'province' &&
                            resultBrowseRegion === region.key &&
                            resultBrowseProvince === province;
                          return (
                            <GoldGradientSurface
                              key={`${region.key}-${province}`}
                              active={active}
                              onPress={() => onPickBrowseProvince(region.key, province)}
                              borderRadius={14}
                              paddingVertical={14}
                              paddingHorizontal={16}
                              style={styles.provincePickerRow}
                            >
                              <Text
                                style={[
                                  styles.provincePickerRowText,
                                  active && goldGradientActiveTextStyle(),
                                ]}
                                numberOfLines={2}
                              >
                                {province}
                              </Text>
                            </GoldGradientSurface>
                          );
                        })}
                      </View>
                    ))}
                  </ScrollView>
                  <GlassButton
                    label="닫기"
                    onPress={onCloseProvincePicker}
                    variant="secondary"
                    fullWidth
                    style={styles.provinceSheetCloseBtn}
                  />
                </View>
              </View>
            </Modal>
          </GlassPanel>

          <View style={styles.resultTraditionalShell}>
            <GlassPanel style={[styles.resultSection, styles.resultTraditionalCard]}>
              <Text style={styles.resultSectionTitle}>전통 복권 / Xo so kien thiet</Text>
              {!isLoadingResults && traditionalRows.length > 0 ? (
                <NavyGradientSegmentTabs
                  tabs={PRIZE_DISPLAY_SEGMENTS.map((seg) => ({
                    key: seg.key,
                    label: seg.label,
                    accessibilityLabel: seg.label,
                  }))}
                  value={prizeDisplayMode}
                  onChange={onChangePrizeDisplayMode}
                />
              ) : null}
              {isLoadingResults ? (
                <ActivityIndicator size="large" color="#d1d5db" style={styles.loader} />
              ) : traditionalColumns.length === 0 ? (
                <Text style={styles.emptyLotteryText}>결과를 준비 중입니다.</Text>
              ) : null}
            {!isLoadingResults && traditionalColumns.length > 0 ? (
              <View style={styles.traditionalTableBleed}>
                {resultBrowseScope === 'province' ? (
                  <View style={styles.tableWrap}>
                    <View style={[styles.tableRow, styles.tableHeaderRow]}>
                      <Text style={[styles.tableHeaderCell, styles.tableRankCol, styles.tableCellCenter]}>G</Text>
                      <Text style={[styles.tableHeaderCell, styles.tableNumberCol, styles.tableCellCenter]}>
                        {traditionalColumns[0]?.province || resultBrowseProvince}
                      </Text>
                    </View>
                    {PRIZE_FIELDS.map((item, idx) => (
                      <View
                        key={`single-${item.key}`}
                        style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                      >
                        <Text style={[styles.tableCell, styles.tableRankCol, styles.tableCellCenter]}>
                          {PRIZE_SHORT_LABEL[item.key] || item.label}
                        </Text>
                        <View
                          style={[styles.tableCell, styles.tableNumberCol, styles.prizeCellContainer]}
                        >
                          {renderTraditionalPrizeCell(traditionalColumns[0]?.prizes?.[item.key], item.key)}
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.regionTableOuter}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator
                      style={styles.regionTableScroll}
                      contentContainerStyle={regionTableScrollContentStyle}
                    >
                      <View>
                        <View style={[styles.tableRow, styles.tableHeaderRow]}>
                          <View style={[styles.regionTableRankHead, { width: regionRankWidth }]}>
                            <Text style={[styles.tableHeaderCell, styles.tableCellCenter]}>G</Text>
                          </View>
                          {traditionalColumns.map((row, idx) => {
                            const province = String(row.province || '').trim() || resultBrowseRegionLabel;
                            return (
                              <Text
                                key={`head-${row.id}-${idx}`}
                                style={[
                                  styles.tableHeaderCell,
                                  styles.tableCellCenter,
                                  styles.regionTableDataCol,
                                  { width: regionDataWidth },
                                ]}
                                numberOfLines={2}
                              >
                                {province}
                              </Text>
                            );
                          })}
                        </View>
                        {PRIZE_FIELDS.map((item, idx) => (
                          <View
                            key={`line-${item.key}`}
                            style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                          >
                            <View
                              style={[styles.regionTableRankBody, styles.prizeCellContainer, { width: regionRankWidth }]}
                            >
                              <Text style={[styles.tableCell, styles.tableCellCenter]}>
                                {PRIZE_SHORT_LABEL[item.key] || item.label}
                              </Text>
                            </View>
                            {traditionalColumns.map((row, cidx) => (
                              <View
                                key={`cell-${row.id}-${item.key}-${cidx}`}
                                style={[
                                  styles.tableCell,
                                  styles.regionTableDataCol,
                                  { width: regionDataWidth },
                                  styles.prizeCellContainer,
                                ]}
                              >
                                {renderTraditionalPrizeCell(row.prizes?.[item.key], item.key)}
                              </View>
                            ))}
                          </View>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                )}
              </View>
            ) : null}
            </GlassPanel>
            <ResultAdBannerSlot />
          </View>

          <GlassPanel style={styles.resultSection}>
            <Text style={styles.resultSectionTitle}>추첨식 복권 / Vietlott</Text>
            {isLoadingResults ? (
              <ActivityIndicator size="large" color="#d1d5db" style={styles.loader} />
            ) : selectedLotteries.length === 0 ? (
              <Text style={styles.emptyLotteryText}>선택된 추첨식 복권이 없습니다.</Text>
            ) : (
              selectedLotteries.map((lottery) => {
                const rt = LOTTERY_TYPE_MAP[lottery];
                const fromToday = rt ? drawRows.find((row) => row.result_type === rt) : undefined;
                const waitingFallback = !!(rt && !fromToday && !(rt in vietlottFallbackRows));
                const fallbackResolved = rt && !fromToday ? vietlottFallbackRows[rt] : undefined;
                const displayRow: LotteryResultRow | undefined =
                  fromToday ?? (fallbackResolved === null ? undefined : fallbackResolved) ?? undefined;
                const showMeta = !!(displayRow && rt);
                return (
                  <View key={lottery} style={styles.lotteryResultCard}>
                    <View style={styles.lotteryTitleRow}>
                      <View style={styles.lotteryTitleLeft}>
                        {!!LOTTERY_ICON_MAP[lottery] && (
                          <Image
                            source={{ uri: LOTTERY_ICON_MAP[lottery] }}
                            style={styles.lotteryLogo}
                            resizeMode="contain"
                          />
                        )}
                        <View style={styles.lotteryNameMetaCol}>
                          <Text style={styles.lotteryResultTitle} numberOfLines={2}>
                            {lottery}
                          </Text>
                          {showMeta && displayRow ? (
                            <>
                              <Text style={styles.vietlottMetaLine}>
                                추첨일{' '}
                                {isoToDdMmYyyy(displayRow.draw_date) || displayRow.draw_date || '-'}
                              </Text>
                              <Text style={styles.vietlottMetaLine}>
                                회차 {formatDrawResultKy(displayRow.metadata)}
                              </Text>
                            </>
                          ) : null}
                          {waitingFallback ? (
                            <View style={styles.vietlottMetaLoadingRow}>
                              <ActivityIndicator size="small" color="#93c5fd" />
                              <Text style={styles.vietlottMetaLine}>최근 회차 조회 중…</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                      <Pressable
                        onPress={() => onOpenVietlottHistory(lottery)}
                        style={styles.lotteryHistoryLink}
                        hitSlop={6}
                      >
                        <Text style={styles.lotteryHistoryLinkText}>모두보기</Text>
                      </Pressable>
                    </View>
                    {showMeta && displayRow ? (
                      displayRow.result_type === 'keno' ? (
                        <View style={styles.kenoCardWrap}>
                          <View style={styles.kenoTagRow}>
                            {(() => {
                              const k = getKenoMeta(displayRow);
                              return (
                                <>
                                  <View style={[styles.kenoTag, styles.kenoTagBig]}>
                                    <Text style={styles.kenoTagText}>Big {k.big || '-'}</Text>
                                  </View>
                                  <View style={[styles.kenoTag, styles.kenoTagSmall]}>
                                    <Text style={styles.kenoTagText}>Small {k.small || '-'}</Text>
                                  </View>
                                </>
                              );
                            })()}
                          </View>
                          <View style={styles.kenoBallGrid}>
                            {getKenoMeta(displayRow).nums.map((num, idx) => {
                              const display = formatBallWithMode(num, prizeDisplayMode);
                              const palette = getLuckyBallStyle(idx, display);
                              return (
                                <View
                                  key={`${lottery}-keno-${num}-${idx}`}
                                  style={[
                                    styles.kenoMiniBall,
                                    { backgroundColor: palette.bg, borderColor: palette.border },
                                  ]}
                                >
                                  <Text style={[styles.kenoMiniBallText, { color: palette.text }]}>{display}</Text>
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      ) : displayRow.result_type === 'max3d' || displayRow.result_type === 'max3dpro' ? (
                        <View style={styles.max3dHighlightWrap}>
                          <Text style={styles.max3dHighlightLabel}>Giải Đặc Biệt</Text>
                          <Text style={styles.max3dHighlightNums}>
                            {getMax3DSpecialNumbers(displayRow).join('  ')}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.ballRow}>
                          {(() => {
                            const parts = getDrawDisplayParts(displayRow);
                            const pad =
                              parts.main.length >= 6
                                ? parts.main
                                : [...parts.main, ...Array.from({ length: 6 - parts.main.length }, () => '--')];
                            return { main: pad.slice(0, 6), bonus: parts.bonus || '--' };
                          })().main.map((num, index) => {
                            const display = formatBallWithMode(num, prizeDisplayMode);
                            const palette = getLuckyBallStyle(index, display);
                            return (
                              <View
                                key={`${lottery}-${num}-${index}`}
                                style={[
                                  styles.bigBall,
                                  {
                                    backgroundColor: palette.bg,
                                    borderColor: palette.border,
                                    shadowColor: palette.bg,
                                  },
                                ]}
                              >
                                <Text style={[styles.bigBallText, { color: palette.text }]}>{display}</Text>
                              </View>
                            );
                          })}
                          {displayRow.result_type === 'power655' ? (
                            <>
                              <Text style={styles.powerPlusMark}>+</Text>
                              {(() => {
                                const parts = getDrawDisplayParts(displayRow);
                                const bonusDisplay = formatBallWithMode(parts.bonus || '--', prizeDisplayMode);
                                const palette = getLuckyBallStyle(6, bonusDisplay);
                                return (
                                  <View
                                    style={[
                                      styles.bigBall,
                                      styles.powerBonusBall,
                                      {
                                        backgroundColor: palette.bg,
                                        borderColor: palette.border,
                                        shadowColor: palette.bg,
                                      },
                                    ]}
                                  >
                                    <Text style={[styles.bigBallText, { color: palette.text }]}>
                                      {bonusDisplay}
                                    </Text>
                                  </View>
                                );
                              })()}
                            </>
                          ) : null}
                        </View>
                      )
                    ) : null}
                  </View>
                );
              })
            )}
          </GlassPanel>

          <LotteryResultBannerAd />

          {!isLoadingResults && !!resultError && (
            <FadeSlideIn delay={120}>
              <GlassCard style={{ marginBottom: MODERN_SPACE.sectionGap }}>
              <Text style={styles.resultNoticeText}>데이터 조회 오류: {resultError}</Text>
              </GlassCard>
            </FadeSlideIn>
          )}

            </View>
        </Animated.ScrollView>
        <ResultFloatingTabDock
          resultTabBarOpacity={resultTabBarOpacity}
          resultTabBarTranslateY={resultTabBarTranslateY}
          activeTab="home"
          onPressHome={onResultTabHome}
          onPressDream={onResultTabDream}
          onPressUser={onResultTabUser}
        />
        <AdmobTestBanner />
        </View>
      </SafeAreaView>
      {loginBottomSheet}
    </>
  );
}
