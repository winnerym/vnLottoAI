import { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  SafeAreaView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { DreamLotteryKind, DreamLotteryOptionRow, LuckyNumberResponse } from '../lib/dreamFortune';
import { GoldGradientCtaButton } from '../components/GoldGradientCtaButton';
import { GlassButton } from '../components/GlassButton';
import { GlassPanel } from '../components/ui/GlassPanel';
import { AppHeaderBrand, getAppHeaderScrollContentPaddingTop } from '../components/AppHeaderBrand';
import { glassFieldPlaceholder, glassFieldStyles } from '../theme/glassField';
import { CollapsibleStickyBar } from '../components/CollapsibleScrollHeader';
import { appStyles } from '../styles/appStyles';
import { DREAM_SCREEN_CHROME } from '../navigation/resultScreenChrome';
import { DreamLotteryKindPicker } from '../components/dream/DreamLotteryKindPicker';
import { LuckGaugeTen } from '../components/LuckGaugeTen';
import { GoldenBellHeaderBadge } from '../components/dream/GoldenBellHeaderBadge';
import { DreamFortuneBottomSheet } from '../components/dream/DreamFortuneBottomSheet';
import { GLASS_BUTTON } from '../theme/glassButton';
import { SEMI } from '../theme/semiDarkTheme';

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
  dreamLotteryPickerOptions: DreamLotteryOptionRow[];
  dreamImageEnabled: boolean;
  onDreamImageEnabledChange: (enabled: boolean) => void;
  onPressGenerate: () => void;
  isGeneratingLucky: boolean;
  goldenBellCount: number;
  fortuneSheetVisible: boolean;
  fortuneSheetMilestone: boolean;
  onCloseFortuneSheet: () => void;
  luckyError: string;
  luckyResult: LuckyNumberResponse | null;
  revealedLuckyCount: number;
  luckyBallAnimations: Animated.Value[];
  luckyCardAnimation: Animated.Value;
  luckyGlowAnimation: Animated.Value;
  onBackToResult: () => void;
  onPressOpenDreamJournal: () => void;
  onMainScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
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
  goldenBellCount,
  fortuneSheetVisible,
  fortuneSheetMilestone,
  onCloseFortuneSheet,
  luckyError,
  luckyResult,
  revealedLuckyCount,
  luckyBallAnimations,
  luckyCardAnimation,
  luckyGlowAnimation,
  onBackToResult,
  onPressOpenDreamJournal,
  onMainScroll,
}: DreamAnalysisScreenProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [dreamInputFocused, setDreamInputFocused] = useState(false);
  const dreamCollapsibleScrollY = useRef(new Animated.Value(0)).current;
  const onDreamScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: dreamCollapsibleScrollY } } }], {
        useNativeDriver: false,
        listener: onMainScroll,
      }),
    [dreamCollapsibleScrollY, onMainScroll],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.shellRelative}>
        <View style={styles.appHeaderFixedWrap} pointerEvents="box-none">
          <AppHeaderBrand showBranding={false} resultTopShade />
        </View>
        <CollapsibleStickyBar
          scrollY={dreamCollapsibleScrollY}
          title={DREAM_SCREEN_CHROME.screenTitle}
          onBackPress={onBackToResult}
          backAccessibilityLabel="결과 화면으로 돌아가기"
          centerTitle={DREAM_SCREEN_CHROME.centerTitle}
          stickyBgMaxOpacity={DREAM_SCREEN_CHROME.stickyBgMaxOpacity}
          fixedTopTitle={DREAM_SCREEN_CHROME.fixedTopTitle}
        />
        <GoldenBellHeaderBadge count={goldenBellCount} />
        <Animated.ScrollView
          style={[styles.mainScroll, appStyles.collapsibleScreenScrollHost]}
          keyboardShouldPersistTaps="handled"
          onScroll={onDreamScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            appStyles.collapsibleScreenScrollContent,
            { paddingTop: getAppHeaderScrollContentPaddingTop(windowHeight) },
          ]}
        >
          <View style={[appStyles.collapsibleScrollBody, appStyles.resultScrollBody]}>
            <LuckGaugeTen filledSteps={goldenBellCount} />
            <GlassPanel style={appStyles.resultSection}>
              <Text style={appStyles.resultSectionTitle}>
                어제밤 꿈,오늘 있었던일, 희망사항 등을 적어 행운의 번호를 추천받으세요~
              </Text>
              <TextInput
                value={dreamInput}
                onChangeText={onDreamInputChange}
                placeholder={DREAM_STORY_PLACEHOLDER}
                placeholderTextColor={glassFieldPlaceholder}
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
                    켜면 로그인 시 Imagen 이미지를 만들고 저장해요. 10번 채우면 AI 부적 이미지를 드려요.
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
                    isGeneratingLucky
                      ? '분석 중... / Dang phan tich...'
                      : 'AI 행운 번호 생성 / Tao so may man AI'
                  }
                  onPress={onPressGenerate}
                  disabled={isGeneratingLucky}
                />
              </View>
            </GlassPanel>
            <GlassButton
              onPress={onPressOpenDreamJournal}
              variant="secondary"
              style={styles.dreamJournalButtonWrap}
              contentStyle={styles.dreamJournalButton}
            >
              <Text style={styles.dreamJournalButtonGlyph}>✦</Text>
              <View style={styles.dreamJournalButtonTextCol}>
                <Text style={styles.dreamJournalButtonTitle}>AI 행운번호 기록</Text>
                <Text style={styles.dreamJournalButtonSub}>Lich su so may man AI / AI lucky number history</Text>
              </View>
              <Text style={styles.dreamJournalChevron}>›</Text>
            </GlassButton>
          </View>
        </Animated.ScrollView>
      </View>

      <DreamFortuneBottomSheet
        visible={fortuneSheetVisible}
        isLoading={isGeneratingLucky}
        error={luckyError}
        luckyResult={luckyResult}
        showMilestoneReward={fortuneSheetMilestone}
        onClose={onCloseFortuneSheet}
        revealedLuckyCount={revealedLuckyCount}
        luckyBallAnimations={luckyBallAnimations}
        luckyGlowAnimation={luckyGlowAnimation}
        luckyCardAnimation={luckyCardAnimation}
      />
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
  dreamInput: {
    ...glassFieldStyles.inputMultiline,
    minHeight: 220,
    color: SEMI.bodyText,
    textAlignVertical: 'top',
    fontWeight: '600',
    lineHeight: SEMI.lineHeightBody,
    letterSpacing: SEMI.letterSpacingBody,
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
    ...glassFieldStyles.rowField,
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
  geminiCtaWrap: {
    width: '100%',
  },
  dreamJournalButtonWrap: {
    width: '100%',
  },
  dreamJournalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  dreamJournalButtonGlyph: {
    color: GLASS_BUTTON.accent,
    fontSize: 20,
    fontWeight: '600',
  },
  dreamJournalButtonTextCol: {
    flex: 1,
    gap: 4,
  },
  dreamJournalButtonTitle: {
    color: GLASS_BUTTON.textActive,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: GLASS_BUTTON.letterSpacing,
  },
  dreamJournalButtonSub: {
    color: GLASS_BUTTON.textMutedIdle,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  dreamJournalChevron: {
    color: GLASS_BUTTON.textMutedIdle,
    fontSize: 22,
    fontWeight: '600',
    opacity: 0.55,
  },
});
