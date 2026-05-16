import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SEMI } from '../theme/semiDarkTheme';

/** 상단 대표 헤더 배너 — `assets/header-cat-bg.png` (AI 복권 마네키 고양이) */
const HEADER_CAT_BG = require('../../assets/header-cat-bg.png');

/** 헤더 영역 높이(스크롤 본문 겹침 계산과 동일해야 함) */
export function getAppHeaderHeight(screenHeight: number): number {
  return Math.max(168, Math.round(screenHeight * 0.26));
}

/**
 * 본문 블록을 헤더(고양이) 세로 중앙에 맞춰 겹쳐 보이게 할 픽셀 — `paddingTop = 높이 - lift` 로 첫 컨텐츠가 이미지 중간 부근에서 시작.
 */
export function getAppHeaderContentLift(screenHeight: number): number {
  return Math.round(getAppHeaderHeight(screenHeight) * 0.5);
}

/** 고정 헤더 + 스크롤 시 본문 `paddingTop` — 기존 `marginTop: -getAppHeaderContentLift` 와 동일 시각 */
export function getAppHeaderScrollContentPaddingTop(screenHeight: number): number {
  return getAppHeaderHeight(screenHeight) - getAppHeaderContentLift(screenHeight);
}

/** 구독 설정 화면: 스크롤 본문이 고양이 발밑(헤더 하단 ~82%)부터 시작 */
export function getAppHeaderScrollContentPaddingTopWelcome(screenHeight: number): number {
  return Math.round(getAppHeaderHeight(screenHeight) * 0.82);
}

type AppHeaderBrandProps = {
  /**
   * false면 배경 이미지·그라데이션만 표시 (vnLottoAI·태그라인 숨김).
   * 복권 결과 화면 등에서 사용.
   */
  showBranding?: boolean;
  /** 복권결과 — 상단 깊은 남색→투명 그라데이션(마스코트 얼굴 위 가독성) */
  resultTopShade?: boolean;
};

/**
 * 상단: 전체 배경 이미지 + 아래로 갈수록 흰색으로 옅어지는 그라데이션,
 * (선택) 그 위에 앱 타이틀·태그라인.
 */
export function AppHeaderBrand({ showBranding = true, resultTopShade = false }: AppHeaderBrandProps) {
  const { height } = useWindowDimensions();
  const headerH = getAppHeaderHeight(height);
  /** 타이틀·태그라인이 헤더 이미지 세로 중간쯤부터 보이도록 */
  const contentPadTop = Math.round(headerH * 0.05);

  return (
    <View style={[styles.shell, { height: headerH }]} accessibilityRole="header">
      <Image
        source={HEADER_CAT_BG}
        style={styles.bgImage}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      {resultTopShade ? (
        <LinearGradient
          colors={[
            'rgba(0, 5, 18, 0.78)',
            'rgba(0, 10, 24, 0.62)',
            'rgba(0, 8, 24, 0.42)',
            'transparent',
          ]}
          locations={[0, 0.32, 0.62, 1]}
          style={[styles.topDarkShade, { height: Math.round(headerH * 0.58) }]}
          pointerEvents="none"
        />
      ) : null}
      <LinearGradient
        colors={[
          'rgba(255,255,255,0)',
          'rgba(255,255,255,0.225)',
          'rgba(255,255,255,0.648)',
          SEMI.bodyBg,
        ]}
        locations={[0, 0.38, 0.74, 1]}
        style={styles.fadeOverlay}
        pointerEvents="none"
      />
      {showBranding ? (
        <View style={[styles.content, { paddingTop: contentPadTop }]} pointerEvents="box-none">
          <Text style={styles.appName}>vnLottoAI</Text>
          <Text style={styles.tagline}>베트남 로또 · AI 행운 번호</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
    zIndex: 0,
  },
  bgImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  fadeOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  topDarkShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
  },
  content: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    alignItems: 'center',
    zIndex: 4,
  },
  appName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: SEMI.letterSpacingTitle,
    textShadowColor: 'rgba(0, 0, 0, 0.42)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
  },
  tagline: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.96)',
    letterSpacing: SEMI.letterSpacingBody,
    lineHeight: 21,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
});
