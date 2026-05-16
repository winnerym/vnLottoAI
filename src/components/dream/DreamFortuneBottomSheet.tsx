import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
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
import type { LuckyNumberResponse } from '../../lib/dreamFortune';
import { DreamFortuneResultNumbers } from './DreamFortuneResultNumbers';
import { GlassCard } from '../ui/GlassCard';
import { GlassPanel } from '../ui/GlassPanel';
import { GLASS_PANEL, glassWebBackdropStyle } from '../../theme/glassPanel';
import { MODERN_SPACE } from '../../theme/modernLayout';
import { SEMI } from '../../theme/semiDarkTheme';

const TALISMAN_BELL = require('../../../assets/luck-talisman-bell.png');

type Props = {
  visible: boolean;
  isLoading: boolean;
  error: string;
  luckyResult: LuckyNumberResponse | null;
  showMilestoneReward: boolean;
  onClose: () => void;
  revealedLuckyCount: number;
  luckyBallAnimations: Animated.Value[];
  luckyGlowAnimation: Animated.Value;
  luckyCardAnimation: Animated.Value;
};

export function DreamFortuneBottomSheet({
  visible,
  isLoading,
  error,
  luckyResult,
  showMilestoneReward,
  onClose,
  revealedLuckyCount,
  luckyBallAnimations,
  luckyGlowAnimation,
  luckyCardAnimation,
}: Props) {
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight = Math.round(windowHeight * 0.9);
  const slideY = useRef(new Animated.Value(sheetHeight)).current;
  const pulse = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    if (!visible) {
      slideY.setValue(sheetHeight);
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

  useEffect(() => {
    if (!visible || !isLoading) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.85, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, isLoading, pulse]);

  const dismiss = () => {
    if (isLoading) return;
    Animated.timing(slideY, {
      toValue: sheetHeight,
      duration: 220,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  };

  const imageUrl = luckyResult?.imageUrl?.trim() || null;
  const imageError = luckyResult?.dreamImageError?.trim() || null;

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
          accessibilityLabel="닫기"
          disabled={isLoading}
        />
        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              transform: [{ translateY: slideY }],
            },
          ]}
        >
          {Platform.OS !== 'web' ? (
            <BlurView intensity={72} tint="light" style={StyleSheet.absoluteFillObject} pointerEvents="none" />
          ) : null}
          <View style={[styles.sheetSurface, Platform.OS === 'web' ? glassWebBackdropStyle : null]}>
            <View style={styles.grabberRail}>
              <View style={styles.grabber} />
            </View>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {isLoading ? 'AI 행운 번호 생성' : 'AI 추천 결과'}
              </Text>
              {!isLoading ? (
                <Pressable
                  onPress={dismiss}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="결과 닫기"
                  style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
                >
                  <Text style={styles.closeBtnText}>닫기</Text>
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {isLoading ? (
                <View style={styles.loadingBlock}>
                  <Animated.Image
                    source={TALISMAN_BELL}
                    style={[styles.loadingBell, { opacity: pulse, transform: [{ scale: pulse }] }]}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                  <ActivityIndicator size="large" color={SEMI.gold} style={styles.loadingSpinner} />
                  <Text style={styles.loadingTitle}>AI가 행운의 번호를 조합하고 있습니다…</Text>
                  <Text style={styles.loadingSub}>
                    잠시만 기다려 주세요. 곧 맞춤 번호와 해몽을 보여 드릴게요.
                  </Text>
                </View>
              ) : (
                <>
                  {!!error && !luckyResult ? (
                    <GlassPanel style={styles.errorPanel}>
                      <Text style={styles.errorText}>{error}</Text>
                    </GlassPanel>
                  ) : null}

                  {luckyResult ? (
                    <Animated.View
                      style={{
                        opacity: luckyCardAnimation,
                        transform: [
                          {
                            translateY: luckyCardAnimation.interpolate({
                              inputRange: [0, 1],
                              outputRange: [16, 0],
                            }),
                          },
                        ],
                      }}
                    >
                      {showMilestoneReward ? (
                        <GlassCard style={styles.milestoneCard}>
                          <Text style={styles.milestoneTitle}>🎉 10번 달성! AI 행운 부적 이미지</Text>
                          <Text style={styles.milestoneSub}>
                            꿈 이야기를 바탕으로 AI가 그린 당신만의 행운 이미지예요.
                          </Text>
                          {imageUrl ? (
                            <Image
                              source={{ uri: imageUrl }}
                              style={styles.milestoneImage}
                              resizeMode="cover"
                              accessibilityIgnoresInvertColors
                            />
                          ) : (
                            <View style={styles.milestoneImagePlaceholder}>
                              <Text style={styles.milestonePlaceholderText}>
                                {imageError
                                  ? `이미지를 불러오지 못했어요. (${imageError})`
                                  : '이미지 생성이 꺼져 있거나 아직 준비 중이에요. 설정에서 이미지 생성을 켜고 다시 시도해 주세요.'}
                              </Text>
                            </View>
                          )}
                        </GlassCard>
                      ) : null}

                      {luckyResult.fortuneSource?.startsWith('local_') ? (
                        <GlassPanel style={styles.banner}>
                          <Text style={styles.bannerWarn}>
                            이번 결과는 클라우드 AI 대신 로컬 추천으로 만들어졌어요.
                          </Text>
                        </GlassPanel>
                      ) : null}

                      <GlassPanel style={styles.resultBlock}>
                        <Text style={styles.blockTitle}>꿈 해몽 / Giai ma giac mo</Text>
                        <Text style={styles.blockBody}>{luckyResult.dreamSummary}</Text>
                      </GlassPanel>

                      <GlassPanel style={styles.resultBlock}>
                        <Text style={styles.blockTitle}>추천 근거 / Ly do goi y</Text>
                        <Text style={styles.blockBody}>{luckyResult.reasonKo}</Text>
                        {!!luckyResult.reasonVi ? (
                          <Text style={styles.blockBody}>{luckyResult.reasonVi}</Text>
                        ) : null}
                      </GlassPanel>

                      <GlassPanel style={styles.resultBlock}>
                        <Text style={styles.blockTitle}>추천 번호 / So de xuat</Text>
                        <DreamFortuneResultNumbers
                          luckyResult={luckyResult}
                          revealedLuckyCount={revealedLuckyCount}
                          luckyBallAnimations={luckyBallAnimations}
                          luckyGlowAnimation={luckyGlowAnimation}
                        />
                      </GlassPanel>
                    </Animated.View>
                  ) : null}
                </>
              )}
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 8, 24, 0.52)',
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
    backgroundColor: GLASS_PANEL.bg,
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
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: MODERN_SPACE.screenX,
    paddingBottom: 8,
  },
  sheetTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  closeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  closeBtnPressed: {
    opacity: 0.85,
  },
  closeBtnText: {
    color: SEMI.bodyText,
    fontSize: 14,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: MODERN_SPACE.screenX,
    paddingBottom: 32,
    gap: 12,
  },
  loadingBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 48,
    paddingBottom: 40,
    gap: 12,
  },
  loadingBell: {
    width: 72,
    height: 72,
    marginBottom: 8,
  },
  loadingSpinner: {
    marginTop: 4,
  },
  loadingTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: SEMI.letterSpacingTitle,
    lineHeight: 24,
    marginTop: 8,
  },
  loadingSub: {
    color: SEMI.bodyMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 12,
  },
  errorPanel: {
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  errorText: {
    color: SEMI.luckRed,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 22,
  },
  milestoneCard: {
    gap: 10,
  },
  milestoneTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  milestoneSub: {
    color: SEMI.bodyMuted,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 20,
  },
  milestoneImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 16,
    marginTop: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
  },
  milestoneImagePlaceholder: {
    width: '100%',
    aspectRatio: 1.2,
    borderRadius: 16,
    marginTop: 4,
    borderWidth: 1,
    borderColor: GLASS_PANEL.borderHairline,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  milestonePlaceholderText: {
    color: SEMI.bodyMuted,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 20,
  },
  banner: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  bannerWarn: {
    color: SEMI.luckRed,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 20,
  },
  resultBlock: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 8,
  },
  blockTitle: {
    color: SEMI.goldTextOnWhite,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: SEMI.letterSpacingTitle,
  },
  blockBody: {
    color: SEMI.bodyText,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 22,
    letterSpacing: SEMI.letterSpacingBody,
  },
});
