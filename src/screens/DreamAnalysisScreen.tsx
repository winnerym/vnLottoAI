import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { DreamLotteryKind, DreamLotteryOptionRow, LuckyNumberResponse } from '../lib/dreamFortune';
import { GoldGradientCtaButton } from '../components/GoldGradientCtaButton';
import { NavyGradientPressable } from '../components/NavyGradientPressable';
import { AppHeaderBrand } from '../components/AppHeaderBrand';
import { BUTTON_GRADIENT_TEXT } from '../theme/buttonGradient';
import { CollapsibleHeroTitle, CollapsibleStickyBar } from '../components/CollapsibleScrollHeader';
import { DreamFortuneResultNumbers } from '../components/dream/DreamFortuneResultNumbers';
import { DreamLotteryKindPicker } from '../components/dream/DreamLotteryKindPicker';
import { LuckGaugeTen } from '../components/LuckGaugeTen';
import { SEMI, semiCardShadow } from '../theme/semiDarkTheme';

const DREAM_STORY_PLACEHOLDER =
  '"단순한 번호 뽑기가 아닙니다. 당신의 오늘을 AI가 분석합니다!"\n\n' +
  '꿈: 어젯밤 신비로운 꿈을 꾸셨나요?\n\n' +
  '일상: 오늘 길에서 특별한 사건이 있었나요?\n\n' +
  '소망: 간절히 바라는 일이 있으신가요?\n\n' +
  '어떤 내용이든 좋습니다. 당신의 이야기 속에 숨겨진 행운의 기운을 AI가 분석하여 가장 완벽한 번호를 추천해 드립니다. 10번의 기록을 채우면 당신만을 위한 AI 행운 부적까지 선물해 드려요!';

export type DreamAnalysisScreenProps = {
  dreamInput: string;
  onDreamInputChange: (text: string) => void;
  dreamLotteryKind: DreamLotteryKind;
  onDreamLotteryKindChange: (kind: DreamLotteryKind) => void;
  /** 전통복권 항상 + 구독 추첨식(없으면 전통만) */
  dreamLotteryPickerOptions: DreamLotteryOptionRow[];
  dreamImageEnabled: boolean;
  onDreamImageEnabledChange: (enabled: boolean) => void;
  onPressGenerate: () => void;
  isGeneratingLucky: boolean;
  luckyError: string;
  luckyResult: LuckyNumberResponse | null;
  revealedLuckyCount: number;
  luckyBallAnimations: Animated.Value[];
  luckyCardAnimation: Animated.Value;
  luckyGlowAnimation: Animated.Value;
  /** 저장된 AI 행운번호 기록 수(상한 10) — 행운 게이지 */
  luckGaugeFilled: number;
  onBackToResult: () => void;
  onPressOpenDreamJournal: () => void;
};

export function DreamAnalysisScreen({
  dreamInput,
  onDreamInputChange,
  dreamLotteryKind,
  onDreamLotteryKindChange,
  dreamLotteryPickerOptions,
  dreamImageEnabled,
  onDreamImageEnabledChange,
  onPressGenerate,
  isGeneratingLucky,
  luckyError,
  luckyResult,
  revealedLuckyCount,
  luckyBallAnimations,
  luckyCardAnimation,
  luckyGlowAnimation,
  luckGaugeFilled,
  onBackToResult,
  onPressOpenDreamJournal,
}: DreamAnalysisScreenProps) {
  const [dreamInputFocused, setDreamInputFocused] = useState(false);
  const dreamCollapsibleScrollY = useRef(new Animated.Value(0)).current;
  const onDreamScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: dreamCollapsibleScrollY } } }], {
        useNativeDriver: false,
      }),
    [dreamCollapsibleScrollY],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.shellRelative}>
        <View style={styles.appHeaderFixedWrap} pointerEvents="box-none">
          <AppHeaderBrand showBranding={false} />
        </View>
        <CollapsibleStickyBar
          scrollY={dreamCollapsibleScrollY}
          title="AI 행운번호 · vnLottoAI"
          onBackPress={onBackToResult}
          backAccessibilityLabel="결과 화면으로 돌아가기"
        />
        <Animated.ScrollView
          style={styles.mainScroll}
          keyboardShouldPersistTaps="handled"
          onScroll={onDreamScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[styles.resultContainer, { paddingTop: 50, paddingBottom: 36 }]}
        >
          <View style={styles.dreamBodyBelowHeader}>
            <CollapsibleHeroTitle
              scrollY={dreamCollapsibleScrollY}
              title="AI 추천 행운번호"
              subtitle="꿈·일상 입력 후 AI 번호·해몽"
            />
            <LuckGaugeTen filledSteps={luckGaugeFilled} />
          <View style={styles.section}>
            <Text style={styles.helperText}>
              꿈 내용을 입력한 뒤 복권 종류를 고르면, 해당 규칙에 맞는 행운 번호·해몽을 받아요.
            </Text>
            <TextInput
              value={dreamInput}
              onChangeText={onDreamInputChange}
              placeholder={DREAM_STORY_PLACEHOLDER}
              placeholderTextColor="rgba(75, 85, 99, 0.55)"
              multiline
              onFocus={() => setDreamInputFocused(true)}
              onBlur={() => setDreamInputFocused(false)}
              style={[styles.dreamInput, dreamInputFocused && styles.dreamInputFocused]}
            />
            <DreamLotteryKindPicker
              value={dreamLotteryKind}
              onChange={onDreamLotteryKindChange}
              options={dreamLotteryPickerOptions}
            />
            <View style={styles.imageToggleRow}>
              <View style={styles.imageToggleTextCol}>
                <Text style={styles.imageToggleTitle}>이미지 생성 / Tao anh</Text>
                <Text style={styles.imageToggleSub}>
                  켜면 로그인 시 Imagen 이미지를 만들고 저장해요. 끄면 번호·해몽만 받습니다.
                </Text>
              </View>
              <Switch
                accessibilityLabel="이미지 생성"
                value={dreamImageEnabled}
                onValueChange={onDreamImageEnabledChange}
                trackColor={{ false: 'rgba(148,163,184,0.35)', true: 'rgba(15, 35, 65, 0.45)' }}
                thumbColor={dreamImageEnabled ? SEMI.headerBgBottom : '#e2e8f0'}
                ios_backgroundColor="rgba(148,163,184,0.35)"
              />
            </View>
            <View style={styles.geminiCtaWrap}>
              <GoldGradientCtaButton
                label={
                  isGeneratingLucky ? '분석 중... / Dang phan tich...' : 'AI 행운 번호 생성 / Tao so may man AI'
                }
                onPress={onPressGenerate}
                disabled={isGeneratingLucky}
              />
            </View>
            {isGeneratingLucky && (
              <ActivityIndicator size="small" color={SEMI.headerBgBottom} style={styles.loader} />
            )}
            {!!luckyError && <Text style={styles.geminiErrorText}>{luckyError}</Text>}
            {luckyResult && (
              <Animated.View
                style={[
                  styles.geminiResultCard,
                  {
                    opacity: luckyCardAnimation,
                    transform: [
                      {
                        translateY: luckyCardAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                      {
                        scale: luckyCardAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.96, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                {luckyResult.fortuneSource?.startsWith('local_') ? (
                  <View style={styles.fortuneSourceBanner}>
                    <Text style={styles.fortuneSourceBannerText}>
                      이번 결과는 클라우드 AI 대신 서버 로컬 추천(원인: {luckyResult.fortuneSource})으로
                      만들어졌어요. 쿼터(429)·일시 불가(503) 등일 수 있습니다. 잠시 후 다시 시도하거나
                      터미널 로그를 확인해 보세요.
                    </Text>
                  </View>
                ) : null}
                {luckyResult.fortuneSource === 'gemini_recovered' ? (
                  <View style={[styles.fortuneSourceBanner, styles.fortuneSourceBannerInfo]}>
                    <Text style={[styles.fortuneSourceBannerText, styles.fortuneSourceBannerInfoText]}>
                      이번 결과는 클라우드 AI로 생성됐고, 응답 JSON 일부만 서버에서 맞춤 보강했습니다.
                      추천 번호는 동일 요청 기준입니다.
                    </Text>
                  </View>
                ) : null}
                <View style={styles.dreamInterpretCard}>
                  <Text style={styles.dreamInterpretTitle}>꿈 해몽 / Giai ma giac mo</Text>
                  <Text style={styles.dreamInterpretText}>{luckyResult.dreamSummary}</Text>
                </View>
                <View style={styles.reasonCard}>
                  <Text style={styles.reasonTitle}>추천 근거 / Ly do goi y</Text>
                  <Text style={styles.reasonText}>{luckyResult.reasonKo}</Text>
                  <Text style={styles.reasonText}>{luckyResult.reasonVi}</Text>
                </View>
                <View style={styles.numberCard}>
                  <Text style={styles.numberCardTitle}>추천 번호 / So de xuat</Text>
                  <DreamFortuneResultNumbers
                    luckyResult={luckyResult}
                    revealedLuckyCount={revealedLuckyCount}
                    luckyBallAnimations={luckyBallAnimations}
                    luckyGlowAnimation={luckyGlowAnimation}
                  />
                </View>
              </Animated.View>
            )}
          </View>
          <NavyGradientPressable
            onPress={onPressOpenDreamJournal}
            variant="soft"
            borderRadius={16}
            style={styles.dreamJournalButtonWrap}
            contentStyle={styles.dreamJournalButton}
          >
            <Text style={styles.dreamJournalButtonGlyph}>✦</Text>
            <View style={styles.dreamJournalButtonTextCol}>
              <Text style={styles.dreamJournalButtonTitle}>AI 행운번호 기록</Text>
              <Text style={styles.dreamJournalButtonSub}>Lich su so may man AI / AI lucky number history</Text>
            </View>
            <Text style={styles.dreamJournalChevron}>›</Text>
          </NavyGradientPressable>
        </View>
        </Animated.ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: SEMI.bodyBg,
  },
  shellRelative: {
    flex: 1,
    position: 'relative',
  },
  appHeaderFixedWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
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
  dreamBodyBelowHeader: {
    zIndex: 3,
    gap: 22,
  },
  resultContainer: {
    paddingHorizontal: 20,
    paddingBottom: 36,
    gap: 22,
  },
  section: {
    backgroundColor: SEMI.cardBg,
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: SEMI.cardBorder,
    ...semiCardShadow,
  },
  sectionTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 10,
    letterSpacing: SEMI.letterSpacingTitle,
    lineHeight: SEMI.lineHeightTitle,
  },
  helperText: {
    color: SEMI.bodyMuted,
    fontSize: 14,
    marginBottom: 12,
    lineHeight: SEMI.lineHeightBody,
    letterSpacing: SEMI.letterSpacingBody,
  },
  dreamInput: {
    minHeight: 220,
    backgroundColor: SEMI.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SEMI.cardBorder,
    color: SEMI.bodyText,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
    fontWeight: '600',
    lineHeight: SEMI.lineHeightBody,
    letterSpacing: SEMI.letterSpacingBody,
    ...semiCardShadow,
  },
  dreamInputFocused: {
    borderColor: SEMI.gold,
    borderWidth: 1.5,
    shadowColor: SEMI.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  imageToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
    marginBottom: 6,
    paddingVertical: 14,
    paddingHorizontal: 14,
    backgroundColor: SEMI.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SEMI.cardBorder,
    ...semiCardShadow,
  },
  imageToggleTextCol: {
    flex: 1,
    minWidth: 0,
  },
  imageToggleTitle: {
    color: SEMI.bodyText,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingBody,
  },
  imageToggleSub: {
    color: SEMI.bodyMuted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
    lineHeight: 20,
    letterSpacing: SEMI.letterSpacingBody,
  },
  geminiResultCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: SEMI.cardBorder,
    backgroundColor: SEMI.cardBg,
    paddingVertical: 16,
    paddingHorizontal: 14,
    gap: 12,
    marginTop: 10,
    ...semiCardShadow,
  },
  fortuneSourceBanner: {
    backgroundColor: SEMI.luckRedSoft,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  fortuneSourceBannerText: {
    color: SEMI.luckRed,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: SEMI.letterSpacingBody,
  },
  fortuneSourceBannerInfo: {
    backgroundColor: 'rgba(197, 160, 0, 0.12)',
    borderColor: SEMI.gold,
  },
  fortuneSourceBannerInfoText: {
    color: SEMI.goldTextOnWhite,
  },
  dreamInterpretCard: {
    borderRadius: 0,
    borderWidth: 0,
    borderBottomWidth: 1,
    borderColor: SEMI.cardBorder,
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 2,
    gap: 6,
  },
  dreamInterpretTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  dreamInterpretText: {
    color: SEMI.bodyText,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: SEMI.letterSpacingBody,
  },
  reasonCard: {
    borderRadius: 0,
    borderWidth: 0,
    borderBottomWidth: 1,
    borderColor: SEMI.cardBorder,
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 2,
    gap: 8,
  },
  reasonTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  reasonText: {
    color: SEMI.bodyText,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: SEMI.letterSpacingBody,
  },
  numberCard: {
    borderRadius: 0,
    borderWidth: 0,
    borderBottomWidth: 0,
    borderColor: SEMI.cardBorder,
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 2,
    gap: 10,
  },
  numberCardTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  geminiErrorText: {
    color: SEMI.luckRed,
    fontWeight: '700',
    marginTop: 6,
    fontSize: 14,
    lineHeight: 22,
    letterSpacing: SEMI.letterSpacingBody,
  },
  loader: {
    paddingVertical: 14,
  },
  geminiCtaWrap: {
    marginTop: 10,
    width: '100%',
  },
  dreamJournalButtonWrap: {
    marginTop: 14,
    width: '100%',
  },
  dreamJournalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    width: '100%',
  },
  dreamJournalButtonGlyph: {
    color: BUTTON_GRADIENT_TEXT.onSoft,
    fontSize: 22,
    fontWeight: '700',
  },
  dreamJournalButtonTextCol: {
    flex: 1,
    gap: 4,
  },
  dreamJournalButtonTitle: {
    color: SEMI.bodyText,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  dreamJournalButtonSub: {
    color: SEMI.bodyMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
    letterSpacing: SEMI.letterSpacingBody,
  },
  dreamJournalChevron: {
    color: BUTTON_GRADIENT_TEXT.onSoft,
    fontSize: 22,
    fontWeight: '300',
  },
});
