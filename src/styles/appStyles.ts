import { Platform, StyleSheet } from 'react-native';
import { GLASS_BUTTON } from '../theme/glassButton';
import { glassFieldStyles } from '../theme/glassField';
import { GLASS_PANEL, glassWebBackdropStyle } from '../theme/glassPanel';
import { MODERN_SPACE } from '../theme/modernLayout';
import { SEMI, semiCardShadow } from '../theme/semiDarkTheme';

export const appStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: SEMI.bodyBg,
  },
  mainShell: {
    flex: 1,
    position: 'relative',
  },
  appHeaderFixedWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    /** 고양이·그라데이션은 최하층 — 스크롤 본문이 위로 올라오며 덮음 */
    zIndex: 0,
    ...Platform.select({ android: { elevation: 0 }, default: {} }),
  },
  mainScroll: {
    flex: 1,
    position: 'relative',
    zIndex: 1,
    backgroundColor: 'transparent',
    ...Platform.select({ android: { elevation: 4 }, default: {} }),
  },
  /** 결과 화면 하단 탭 — 플로팅(화면 가장자리·하단에서 띄움) */
  resultBottomTabDock: {
    position: 'absolute',
    left: MODERN_SPACE.screenX + 10,
    right: MODERN_SPACE.screenX + 10,
    bottom: Platform.select({ ios: 14, default: 12 }),
    zIndex: 12,
    backgroundColor: 'transparent',
  },
  resultScrollContent: {
    flexGrow: 1,
  },
  /** Collapsible 헤더(복권결과·추첨식 히스토리) — 스크롤 호스트 */
  collapsibleScreenScrollHost: {
    flex: 1,
    minHeight: 0,
  },
  /** Collapsible 헤더 — 스크롤 contentContainer (좌우 여백은 여기만) */
  collapsibleScreenScrollContent: {
    paddingHorizontal: MODERN_SPACE.screenX,
    paddingTop: 50,
    paddingBottom: 128,
    flexGrow: 1,
  },
  /** CollapsibleHeroTitle 래퍼 */
  collapsibleListHeaderRoot: {
    paddingBottom: 4,
  },
  /** Collapsible 스크롤 본문 — 좌우 여백은 `collapsibleScreenScrollContent`만 (중복 padding 금지) */
  collapsibleScrollBody: {
    paddingHorizontal: 0,
    paddingTop: 0,
    gap: MODERN_SPACE.sectionGap,
    zIndex: 3,
  },
  resultScrollBody: {
    paddingBottom: MODERN_SPACE.screenBottom,
  },
  welcomeScrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
  welcomeScrollBody: {
    paddingBottom: 12,
  },
  heroCard: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderColor: SEMI.cardBorder,
  },
  title: {
    color: SEMI.goldTextOnWhite,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    color: SEMI.bodyText,
    fontSize: 15,
    marginTop: 8,
    lineHeight: 21,
  },
  section: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderColor: SEMI.cardBorder,
  },
  sectionTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 10,
    letterSpacing: SEMI.letterSpacingTitle,
  },
  welcomeLead: {
    color: SEMI.bodyText,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 26,
    letterSpacing: SEMI.letterSpacingBody,
  },
  regionGrid: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 8,
  },
  regionChipSurface: {
    flex: 1,
    minWidth: 0,
  },
  regionChipLabel: {
    color: SEMI.bodyText,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.35,
    textAlign: 'center',
  },
  chipWrap: {
    width: '100%',
    alignSelf: 'stretch',
    gap: 10,
  },
  provinceChipRow: {
    flexDirection: 'row',
    width: '100%',
    alignSelf: 'stretch',
  },
  provinceChipCellFlex: {
    flex: 1,
    minWidth: 0,
  },
  chipText: {
    color: SEMI.bodyText,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.35,
    textAlign: 'center',
  },
  helperText: {
    color: SEMI.bodyMuted,
    fontSize: 14,
    marginBottom: 10,
    lineHeight: 22,
    letterSpacing: SEMI.letterSpacingBody,
  },
  lotteryWrap: {
    gap: 10,
  },
  lotteryOptionChip: {
    width: '100%',
  },
  lotteryChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  lotteryCheck: {
    marginTop: 1,
    flexShrink: 0,
  },
  lotteryCheckPlaceholder: {
    width: 14,
    height: 14,
    flexShrink: 0,
  },
  lotteryOptionLogo: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: GLASS_BUTTON.inputBg,
    flexShrink: 0,
  },
  lotteryText: {
    fontSize: 15,
    lineHeight: 22,
    flex: 1,
  },
  summaryCard: {
    borderRadius: 0,
    borderWidth: 0,
    borderBottomWidth: 1,
    borderColor: '#9ca3af',
    backgroundColor: 'transparent',
    paddingVertical: 14,
    paddingHorizontal: 4,
    gap: 4,
  },
  summaryTitle: {
    color: SEMI.bodyText,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  summaryText: {
    color: SEMI.bodyText,
    fontSize: 14,
  },
  welcomeGoldCtaWrap: {
    width: '100%',
    alignItems: 'center',
    marginTop: 8,
  },
  resultContainer: {
    paddingTop: MODERN_SPACE.screenTop,
    paddingBottom: 40,
    gap: MODERN_SPACE.sectionGap,
  },
  resultTitle: {
    color: SEMI.bodyText,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  resultNoticeCard: {
    borderRadius: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  resultNoticeText: {
    color: SEMI.bodyText,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 22,
    letterSpacing: SEMI.letterSpacingBody,
  },
  resultSection: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 4,
  },
  resultTraditionalShell: {
    marginBottom: 4,
  },
  resultTraditionalCard: {
    marginBottom: 0,
  },
  traditionalTableBleed: {
    marginTop: 10,
    alignSelf: 'stretch',
  },
  resultSectionTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
    lineHeight: 24,
    zIndex: 2,
  },
  resultSectionCaption: {
    color: SEMI.bodyMuted,
    fontSize: 14,
    lineHeight: 22,
    letterSpacing: SEMI.letterSpacingBody,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'stretch',
    flexWrap: 'wrap',
  },
  provinceComboFlex: {
    flex: 1,
    minWidth: 148,
  },
  provinceTriggerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  provinceTriggerLabel: {
    flex: 1,
    minWidth: 0,
  },
  provinceFieldChevron: {
    color: SEMI.bodyText,
    fontSize: 16,
    fontWeight: '800',
    opacity: 0.7,
    flexShrink: 0,
  },
  provinceSheetRoot: {
    flex: 1,
  },
  provinceSheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  provinceSheetCard: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: GLASS_PANEL.bg,
    ...Platform.select({
      web: glassWebBackdropStyle,
      default: {},
    }),
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: SEMI.cardBorder,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: Platform.select({ ios: 32, android: 22, default: 26 }),
    maxHeight: Platform.select({ web: '90%', default: '88%' }),
    width: '100%',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 24,
  },
  provinceSheetGrabberRail: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 2,
  },
  provinceSheetGrabber: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#b8995c',
  },
  provinceSheetTitle: {
    color: SEMI.bodyText,
    fontWeight: '800',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 2,
  },
  provinceSheetCloseBtn: {
    marginTop: 2,
    marginBottom: 4,
  },
  provincePickerHint: {
    color: SEMI.bodyText,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 6,
    marginBottom: 4,
  },
  provincePickerScroll: {
    flexGrow: 0,
    maxHeight: Platform.select({
      ios: 480,
      android: 440,
      default: 460,
    }),
  },
  provincePickerSection: {
    marginBottom: 10,
  },
  provincePickerRegionRow: {
    marginBottom: 6,
  },
  provincePickerSectionTitle: {
    color: SEMI.bodyText,
    fontWeight: '900',
    fontSize: 14,
    paddingHorizontal: 2,
  },
  provincePickerRow: {
    marginBottom: 4,
  },
  provincePickerRowText: {
    color: SEMI.bodyText,
    fontSize: 15,
    fontWeight: '600',
  },
  dateInput: {
    flex: 1,
    ...glassFieldStyles.input,
    color: SEMI.bodyText,
    fontWeight: '700',
    justifyContent: 'center',
  },
  dateInputWebOuter: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    overflow: 'hidden',
  },
  dateWebPickerShell: {
    position: 'relative',
    justifyContent: 'center',
  },
  dateWebPickerLabel: {
    paddingHorizontal: 12,
  },
  dateInputPressable: {
    paddingVertical: 10,
  },
  datePickerBottomCard: {
    maxHeight: Platform.select({ ios: 420, android: 400, web: 480, default: 420 }),
  },
  datePickerWebInputWrap: {
    width: '100%',
    paddingVertical: 4,
  },
  datePickerDoneInSheet: {
    alignSelf: 'stretch',
    marginTop: 4,
    marginBottom: 4,
  },
  dateInputDisplay: {
    color: SEMI.bodyText,
    fontWeight: '700',
  },
  datePickerSheetTitle: {
    color: SEMI.bodyText,
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'center',
  },
  tableWrap: {
    borderRadius: 0,
    overflow: 'hidden',
    borderWidth: 0,
    width: '100%',
    alignSelf: 'stretch',
  },
  tableHeaderRow: {
    backgroundColor: GLASS_PANEL.tableHeaderBg,
  },
  tableRow: {
    flexDirection: 'row',
    backgroundColor: GLASS_PANEL.tableRowBg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(15, 23, 42, 0.08)',
  },
  tableRowAlt: {
    backgroundColor: GLASS_PANEL.tableRowAltBg,
  },
  tableHeaderCell: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '800',
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  tableCell: {
    color: '#111827',
    fontSize: 12,
    fontWeight: '600',
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  prizeCellContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  prizeGroupedWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  prizeGroupedWrapStack: {
    flexDirection: 'column',
    gap: 6,
  },
  prizeGroupedStackLine: {
    textAlign: 'center',
    width: '100%',
  },
  prizeGroupedRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  prizeGroupedToken: {
    color: '#111827',
    fontSize: 12,
    fontWeight: '600',
  },
  /** G8·특등(GĐB) 당첨 숫자 강조 */
  prizeGroupedTokenG8Db: {
    color: SEMI.luckRed,
    fontSize: 13,
    fontWeight: '800',
  },
  prizeGroupedSingle: {
    color: '#111827',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  tableCellCenter: {
    textAlign: 'center',
  },
  tableRankCol: {
    width: '20%',
  },
  tableNumberCol: {
    width: '80%',
  },
  regionTableOuter: {
    borderRadius: 0,
    overflow: 'hidden',
    borderWidth: 0,
    backgroundColor: 'transparent',
    width: '100%',
    alignSelf: 'stretch',
  },
  regionTableScroll: {
    width: '100%',
    alignSelf: 'stretch',
  },
  regionTableRankHead: {
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  regionTableRankBody: {
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
    alignSelf: 'stretch',
  },
  regionTableDataCol: {
    flexShrink: 0,
  },
  lotteryResultCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth + 0.5,
    borderColor: GLASS_PANEL.border,
    backgroundColor: GLASS_PANEL.bg,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 10,
    marginBottom: 12,
  },
  lotteryHistoryLink: {
    flexShrink: 0,
    paddingVertical: 6,
    paddingHorizontal: 6,
    marginLeft: 8,
    justifyContent: 'center',
  },
  lotteryHistoryLinkText: {
    color: SEMI.bodyText,
    fontSize: 14,
    fontWeight: '800',
    textDecorationLine: 'underline',
    textDecorationColor: SEMI.luckRed,
  },
  lotteryResultTitle: {
    flex: 1,
    minWidth: 0,
    color: SEMI.bodyText,
    fontSize: 15,
    fontWeight: '800',
  },
  lotteryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  lotteryTitleLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  lotteryNameMetaCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  vietlottMetaLine: {
    fontSize: 13,
    fontWeight: '600',
    color: SEMI.bodyTextMuted,
  },
  vietlottMetaLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  lotteryLogo: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: GLASS_BUTTON.inputBg,
  },
  ballRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    gap: 8,
  },
  powerPlusMark: {
    color: SEMI.bodyText,
    fontSize: 18,
    fontWeight: '900',
    marginHorizontal: 2,
  },
  powerBonusBall: {
    flex: 0.86,
  },
  /** Mega/Power — 그라데이션 볼 호스트(기존 bigBall 레이아웃, 배경은 볼 내부) */
  vietlottMainBallHost: {
    flex: 1,
    minWidth: 34,
    maxWidth: 40,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vietlottBonusBallHost: {
    flex: 0.86,
    minWidth: 34,
    maxWidth: 40,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kenoCardWrap: {
    gap: 10,
  },
  kenoTagRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kenoTag: {
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
  },
  kenoTagBig: {
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
    borderColor: SEMI.goldStrong,
  },
  kenoTagSmall: {
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
    borderColor: SEMI.cardBorderStrong,
  },
  kenoTagText: {
    color: SEMI.bodyText,
    fontSize: 12,
    fontWeight: '800',
  },
  kenoBallGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  kenoMiniBall: {
    minWidth: 30,
    height: 30,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  kenoMiniBallText: {
    fontSize: 11,
    fontWeight: '900',
  },
  /** Max 3D/Pro — Mega645 `ballRow`와 동일 톤: 카드 배경 위에만 표시(별도 어두운 패널 없음) */
  max3dHighlightWrap: {
    width: '100%',
    gap: 4,
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  max3dHighlightLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: SEMI.bodyTextMuted,
  },
  max3dHighlightNums: {
    color: SEMI.bodyText,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  max3dLuckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 6,
    paddingHorizontal: 2,
    gap: 10,
  },
  max3dLuckGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  max3dLuckGap: {
    width: 18,
    flexShrink: 0,
  },
  bigBall: {
    flex: 1,
    // Mega/Power 결과용 원형 볼 크기 조정
    // (max3d의 특별상 텍스트 표시 크기와 비슷하게 보이도록)
    minWidth: 30,
    maxWidth: 44,
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1.5,
    borderColor: SEMI.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 6,
  },
  bigBallGlow: {
    position: 'absolute',
    // bigBall(min/max width)이 작아져서 glow도 같이 축소
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(253, 224, 71, 0.22)',
  },
  bigBallText: {
    color: SEMI.bodyText,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  emptyLotteryText: {
    color: SEMI.bodyText,
    fontSize: 14,
  },
  loader: {
    paddingVertical: 14,
  },
  traditionalHistoryCheckRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    alignSelf: 'stretch',
    gap: 10,
    marginTop: 8,
  },
  traditionalHistoryCheckTextInput: {
    flex: 7,
    minWidth: 0,
    ...glassFieldStyles.inputLg,
    color: '#111827',
    fontSize: 16,
    fontWeight: '700',
  },
  traditionalHistoryCheckCta: {
    flex: 3,
    minWidth: 0,
    alignSelf: 'stretch',
  },
  traditionalHistoryCheckCtaDisabled: {
    opacity: 0.42,
  },
  traditionalHistoryCheckSummary: {
    color: SEMI.goldTextOnWhite,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 24,
    marginTop: 4,
  },
  traditionalHistoryCheckBestRank: {
    color: SEMI.goldTextOnWhite,
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 26,
    marginTop: 8,
  },
  traditionalHistoryCheckList: {
    marginTop: 8,
    gap: 0,
    alignSelf: 'stretch',
  },
  traditionalHistoryCheckHitRow: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(212, 175, 55, 0.25)',
  },
  traditionalHistoryCheckHitDate: {
    color: SEMI.bodyText,
    fontSize: 14,
    fontWeight: '800',
  },
  traditionalHistoryCheckHitDetail: {
    color: SEMI.bodyMuted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 2,
  },
});
